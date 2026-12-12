// Einstieg: Startbildschirm, Profile, Menüs und Rundenverwaltung.
// Die Spiel-Engine wird erst beim Tippen auf "Spielen" nachgeladen – so startet die App schneller.
import * as store from './storage.js';
import * as P from './profiles.js';
import { AVATARS, AVATAR_COLORS, SKINS, WORLDS, skinById, worldById, seasonalWorld, VERSION } from './config.js';
import { Audio } from './audio.js';
import { Music } from './music.js';
import * as SP from './game/sprites.js';
import { drawPreview } from './game/skinfx.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const { MAX_PROFILES } = P;

const audio = new Audio();
const music = new Music(audio);
const applySound = () => { audio.enabled = current.settings.sound; music.enabled = current.settings.music; };
let profiles = [];
let current = null;
let game = null;
let round = null;        // Verwaltung der laufenden Runde (Rekord vorher, abgeschlossen?)
let savedRound = null;   // gespeicherte, unterbrochene Runde des aktuellen Profils
let gameModule = null;
let starting = false;
let lastGemSave = 0;

// ---------- Start ----------
async function boot() {
  const t0 = performance.now();
  cloneLogos();
  await store.init();
  profiles = await P.loadAll();
  P.dailyBackup(profiles);
  const last = await P.getLastId().catch(() => null);
  renderProfiles(last);
  show('profiles');
  // Spielmodul schon im Hintergrund vorladen
  import('./game/game.js').then((m) => (gameModule = m)).catch(() => {});
  const wait = Math.max(0, 450 - (performance.now() - t0));
  setTimeout(() => {
    $('#splash').classList.add('out');
    setTimeout(() => $('#splash')?.remove(), 400);
    if (!profiles.length) editProfile(null, true);
  }, wait);
}

function cloneLogos() {
  const src = $('#logo-src').innerHTML;
  $$('[data-logo]').forEach((el, i) => { el.innerHTML = src.replace(/lg-(body|text)/g, `lg-$1-${i}`); });
}

function show(name) {
  $$('.screen').forEach((s) => s.classList.toggle('on', s.id === 's-' + name));
}

// ---------- Profilauswahl ----------
function avatarHtml(p, cls = '') {
  return `<span class="avatar ${cls}" style="--c:${esc(p.color)}">${esc(p.avatar)}</span>`;
}

function renderProfiles(lastId) {
  const list = $('#profile-list');
  list.innerHTML = profiles.map((p) => `
    <button class="pcard ${p.id === lastId ? 'last' : ''}" data-pid="${esc(p.id)}">
      ${avatarHtml(p)}<b>${esc(p.name)}</b>
      <small>💎 ${p.progress.gems} · Rekord ${p.progress.highscore}</small>
    </button>`).join('') +
    (profiles.length < MAX_PROFILES ? `<button class="pcard add" data-add><span class="plus">+</span><b>Neuer Spieler</b></button>` : '');
  $$('[data-pid]', list).forEach((b) => b.onclick = () => selectProfile(b.dataset.pid));
  $('[data-add]', list)?.addEventListener('click', () => editProfile(null, true));
}

async function selectProfile(id) {
  current = profiles.find((p) => p.id === id);
  if (!current) return;
  applySound();
  audio.play('click');
  savedRound = await P.loadRound(id);
  P.setLastId(id).catch(() => {});
  renderMenu();
  show('menu');
}

// ---------- Profil anlegen/bearbeiten ----------
function editProfile(p, selectAfter) {
  const isNew = !p;
  const used = new Set(profiles.map((x) => x.avatar));
  let avatar = p?.avatar || AVATARS.find((a) => !used.has(a)) || AVATARS[0];
  let color = p?.color || AVATAR_COLORS[profiles.length % AVATAR_COLORS.length];
  const m = openModal(`
    <div class="dialog">
      <h3>${isNew ? (profiles.length ? 'Neuer Spieler' : 'Hallo! Wie heißt du?') : 'Profil bearbeiten'}</h3>
      <input type="text" id="pf-name" maxlength="14" placeholder="Dein Name" value="${esc(p?.name || '')}" autocomplete="off" autocorrect="off" spellcheck="false">
      <p id="pf-err" style="color:#d6334f;min-height:1.4em;margin:8px 0 0"></p>
      <div class="pick" id="pf-av">${AVATARS.map((a) => `<button data-v="${a}" class="${a === avatar ? 'sel' : ''}">${a}</button>`).join('')}</div>
      <div class="pick colors" id="pf-col">${AVATAR_COLORS.map((c) => `<button data-v="${c}" style="--c:${c}" class="${c === color ? 'sel' : ''}" aria-label="Farbe"></button>`).join('')}</div>
      <div class="row">
        ${profiles.length || !isNew ? '<button class="btn" data-x>Abbrechen</button>' : '<button class="btn" id="pf-load">📂 Spielstand laden</button>'}
        <button class="btn green" id="pf-ok">${isNew ? 'Los geht’s!' : 'Speichern'}</button>
      </div>
    </div>`);
  const pickGroup = (id, set) => $$(`#${id} button`, m).forEach((b) => b.onclick = () => {
    $$(`#${id} button`, m).forEach((x) => x.classList.toggle('sel', x === b)); set(b.dataset.v); audio.play('click');
  });
  pickGroup('pf-av', (v) => (avatar = v));
  pickGroup('pf-col', (v) => (color = v));
  $('[data-x]', m)?.addEventListener('click', closeModal);
  $('#pf-load', m)?.addEventListener('click', () => $('#load-file').click());
  $('#pf-ok', m).onclick = async () => {
    const name = $('#pf-name', m).value.trim().replace(/\s+/g, ' ');
    const err = $('#pf-err', m);
    if (!name) { err.textContent = 'Bitte gib einen Namen ein.'; return; }
    if (profiles.some((x) => x !== p && x.name.toLowerCase() === name.toLowerCase())) { err.textContent = 'Diesen Namen gibt es schon.'; return; }
    let target = p;
    if (isNew) { target = P.newProfile(name, avatar, color); profiles.push(target); }
    else Object.assign(target, { name, avatar, color });
    await P.save(target);
    closeModal();
    renderProfiles(target.id);
    if (selectAfter) selectProfile(target.id);
    else if ($('#s-page').classList.contains('on')) openPage('manage');
  };
}

function confirmDelete(p) {
  const m = openModal(`
    <div class="dialog">
      <h3>${esc(p.name)} löschen?</h3>
      ${avatarHtml(p)}
      <p style="margin-top:12px">Alle Edelsteine, Schlangen und Rekorde von <b>${esc(p.name)}</b> gehen dann verloren.</p>
      <div class="row"><button class="btn green" data-x>Nein, behalten</button><button class="btn red" id="del-ok">Ja, löschen</button></div>
    </div>`);
  $('[data-x]', m).onclick = closeModal;
  $('#del-ok', m).onclick = async () => {
    await P.autoBackup(`Vor dem Löschen von ${p.name}`, profiles);
    await P.remove(p.id);
    profiles = profiles.filter((x) => x.id !== p.id);
    if (current?.id === p.id) { current = null; savedRound = null; }
    closeModal();
    renderProfiles();
    if (!current) show('profiles'); else openPage('manage');
  };
}

// ---------- Hauptmenü ----------
const TILES = [
  { id: 'profiles', ic: '👥', t: 'Spieler wechseln', c: '#3a86ff' },
  { id: 'manage', ic: '🛠️', t: 'Profile verwalten', c: '#14b8a6' },
  { id: 'shop', ic: '🛒', t: 'Schlangen-Shop', c: '#ff9f1c' },
  { id: 'mysnakes', ic: '🐍', t: 'Meine Schlangen', c: '#2fb84f' },
  { id: 'worlds', ic: '🌍', t: 'Welten', c: '#8e6cff' },
  { id: 'rewards', ic: '🎁', t: 'Belohnungen', c: '#f0569e' },
  { id: 'achievements', ic: '🏆', t: 'Erfolge', c: '#e8a400', soon: 'Phase 5' },
  { id: 'settings', ic: '⚙️', t: 'Einstellungen', c: '#5c6cfa' },
];

function renderMenu() {
  const p = current;
  $('#m-avatar').outerHTML = `<span class="avatar" id="m-avatar" style="--c:${esc(p.color)}">${esc(p.avatar)}</span>`;
  $('#m-name').textContent = p.name;
  $('#m-gems').textContent = p.progress.gems;
  const sr = savedRound;
  $('#btn-play').textContent = sr ? '▶ Weiterspielen' : '▶ Spielen';
  $('#btn-new').hidden = !sr;
  $('#m-world').textContent = '🌍 ' + worldById(sr?.world || p.progress.selectedWorld).name;
  $('#m-best').textContent = sr
    ? `Deine Runde ist gespeichert: Länge ${sr.player.g.length / 2} · ${sr.stats.score} Punkte`
    : p.progress.highscore ? `Dein Rekord: ${p.progress.highscore} Punkte` : 'Friss Kugeln und werde die längste Schlange!';
  $('#tiles').innerHTML = TILES.map((t) => `
    <button class="tile" style="--c:${t.c}" data-tile="${t.id}">
      <span class="ic">${t.ic}</span><span>${t.t}</span>${t.soon ? `<span class="soon">${t.soon}</span>` : ''}
    </button>`).join('');
  $$('[data-tile]').forEach((b) => b.onclick = () => {
    audio.play('click');
    if (b.dataset.tile === 'profiles') { renderProfiles(current.id); show('profiles'); } else openPage(b.dataset.tile);
  });
}

// ---------- Unterseiten ----------
const PAGES = {
  settings: { title: 'Einstellungen', html: settingsHtml, bind: bindSettings },
  manage: { title: 'Profile verwalten', html: manageHtml, bind: bindManage },
  shop: { title: 'Schlangen-Shop', html: shopHtml, bind: bindShop },
  mysnakes: { title: 'Meine Schlangen', html: mySnakesHtml, bind: bindMySnakes },
  worlds: { title: 'Welten', html: worldsHtml, bind: bindWorlds },
  rewards: { title: 'Belohnungen', html: rewardsHtml },
  achievements: { title: 'Erfolge', html: achievementsHtml },
  backup: { title: 'Spielstände sichern', html: backupHtml, bind: bindBackup },
};

function openPage(id) {
  const pg = PAGES[id];
  $('#page-title').textContent = pg.title;
  $('#p-gems').textContent = current.progress.gems;
  $('#page-body').innerHTML = pg.html();
  pg.bind?.();
  drawPreviews();
  show('page');
}

const SETTINGS_UI = [
  ['sound', 'Ton', [[true, 'An'], [false, 'Aus']]],
  ['music', 'Musik', [[true, 'An'], [false, 'Aus']]],
  ['control', 'Steuerung', [['joystick', 'Joystick'], ['finger', 'Finger folgen']]],
  ['boostSide', 'Sprint-Knopf', [['left', 'Links'], ['right', 'Rechts']]],
  ['difficulty', 'Gegner', [['leicht', 'Leicht'], ['normal', 'Normal'], ['schwer', 'Schwer']]],
  ['quality', 'Grafik', [['auto', 'Automatisch'], ['hoch', 'Schön'], ['sparsam', 'Sparsam']]],
  ['showNames', 'Namen anzeigen', [[true, 'An'], [false, 'Aus']]],
];

function settingsHtml() {
  const s = current.settings;
  return `<div class="panel"><h3>Einstellungen von ${esc(current.name)}</h3>${SETTINGS_UI.map(([k, label, opts]) => `
    <div class="set-row"><span>${label}</span><div class="seg">${opts.map(([v, t]) =>
      `<button data-k="${k}" data-v="${v}" class="${s[k] === v ? 'sel' : ''}">${t}</button>`).join('')}</div></div>`).join('')}
  </div>
  <div class="panel"><h3>Steuerung</h3>
    <p><b>Joystick:</b> Finger irgendwo auf das Spielfeld legen und in die Richtung ziehen, in die die Schlange schwimmen soll.</p>
    <p><b>Finger folgen:</b> Die Schlange schwimmt dorthin, wo dein Finger ist.</p>
    <p><b>⚡ Sprint:</b> Gedrückt halten, um schneller zu sein. Der gelbe Ring zeigt deine Energie.</p>
  </div>
  <div class="panel"><h3>Spielstände</h3>
    <p>Sichere deine Spielstände als Datei – zum Beispiel für ein neues iPad.</p>
    <button class="btn blue" data-page="backup">💾 Spielstände sichern</button></div>
  <p class="note">Version ${VERSION} · Speicher: ${store.storageMode() === 'indexeddb' ? 'IndexedDB' : store.storageMode() === 'localstorage' ? 'lokaler Speicher' : 'nur vorübergehend – diese Vorschau erlaubt kein dauerhaftes Speichern'}<span id="persist"></span></p>`;
}

function bindSettings() {
  store.isPersisted().then((ok) => { const el = $('#persist'); if (el) el.textContent = ok ? ' · vor automatischem Löschen geschützt ✔' : ''; });
  $$('#page-body [data-k]').forEach((b) => b.onclick = () => {
    const k = b.dataset.k, raw = b.dataset.v;
    current.settings[k] = raw === 'true' ? true : raw === 'false' ? false : raw;
    applySound();
    audio.play('click');
    P.save(current);
    openPage('settings');
  });
}

function manageHtml() {
  return `<div class="panel"><div class="plist">${profiles.map((p) => `
    <div class="prow">${avatarHtml(p)}
      <div class="info"><b>${esc(p.name)}</b><small>💎 ${p.progress.gems} · Rekord ${p.progress.highscore} · ${p.progress.gamesPlayed} Runden</small></div>
      <button class="btn" data-edit="${esc(p.id)}">✏️ Ändern</button>
      <button class="btn red" data-del="${esc(p.id)}">🗑️</button>
    </div>`).join('')}</div>
    ${profiles.length < MAX_PROFILES ? '<div class="row" style="display:flex;justify-content:center;margin-top:16px"><button class="btn green" id="add-p">+ Neuer Spieler</button></div>' : ''}
  </div>
  <div class="panel"><h3>Sichern & Wiederherstellen</h3>
    <p>Spielstände als Datei sichern, auf ein anderes Gerät übertragen oder eine automatische Sicherung zurückholen.</p>
    <button class="btn blue" data-page="backup">💾 Spielstände sichern</button></div>
  <p class="note">Jedes Kind hat ein eigenes Profil mit eigenem Spielstand. Profile werden nur auf diesem Gerät gespeichert.</p>`;
}

function bindManage() {
  $$('[data-edit]').forEach((b) => b.onclick = () => editProfile(profiles.find((p) => p.id === b.dataset.edit), false));
  $$('[data-del]').forEach((b) => b.onclick = () => confirmDelete(profiles.find((p) => p.id === b.dataset.del)));
  $('#add-p')?.addEventListener('click', () => editProfile(null, false));
}

function snakeCard(s, extra, cls = '') {
  return `<div class="scard ${cls}" data-skin-card="${s.id}"><canvas width="300" height="150" data-skin="${s.id}"></canvas><b>${esc(s.name)}</b>${extra}</div>`;
}

function shopCard(s) {
  const pr = current.progress;
  const owned = pr.unlockedSkins.includes(s.id), sel = pr.selectedSkin === s.id;
  let action;
  if (sel) action = '<span class="tag ok">✔ Ausgewählt</span>';
  else if (owned) action = `<button class="btn small green" data-use="${s.id}">Benutzen</button>`;
  else if (pr.gems >= s.price) action = `<button class="btn small buy" data-buy="${s.id}">💎 ${s.price} · Kaufen</button>`;
  else {
    const pct = Math.floor((pr.gems / s.price) * 100);
    action = `<div class="need"><div class="bar"><i style="width:${pct}%"></i><span>💎 ${pr.gems} / ${s.price}</span></div><small>Noch ${s.price - pr.gems} Edelsteine</small></div>`;
  }
  return `<div class="scard ${owned ? '' : 'locked'} ${sel ? 'sel' : ''}">
    <canvas width="300" height="150" data-skin="${s.id}"></canvas>
    <b>${esc(s.name)}</b><small class="desc">${esc(s.desc || '')}</small>${action}</div>`;
}

function shopHtml() {
  const sorted = [...SKINS].sort((a, b) => a.price - b.price);
  return `<p class="note">Sammle 💎 Edelsteine im Spiel und schalte neue Schlangen frei. Jede hat eigene Farben, Effekte und ein Accessoire!</p>
  <div class="cards">${sorted.map(shopCard).join('')}</div>`;
}

function bindShop() {
  $$('[data-use]').forEach((b) => b.onclick = () => useSkin(b.dataset.use, 'shop'));
  $$('[data-buy]').forEach((b) => b.onclick = () => confirmBuy(skinById(b.dataset.buy)));
}

function useSkin(id, page) {
  if (!current.progress.unlockedSkins.includes(id)) return;
  current.progress.selectedSkin = id;
  P.save(current);
  audio.play('click');
  openPage(page);
}

function confirmBuy(skin) {
  const m = openModal(`
    <div class="dialog"><h3>${esc(skin.name)} kaufen?</h3>
      <canvas width="300" height="150" data-skin="${skin.id}" class="big-prev"></canvas>
      <p>Das kostet <b>💎 ${skin.price}</b>. Danach hast du noch <b>💎 ${current.progress.gems - skin.price}</b>.</p>
      <div class="row"><button class="btn" data-x>Lieber nicht</button><button class="btn green" id="buy-ok">Ja, kaufen!</button></div>
    </div>`);
  drawPreviews();
  $('[data-x]', m).onclick = () => { closeModal(); openPage('shop'); };
  $('#buy-ok', m).onclick = async () => {
    const pr = current.progress;
    // nochmal prüfen – doppeltes Tippen darf nicht zweimal abbuchen
    if (pr.unlockedSkins.includes(skin.id) || pr.gems < skin.price) { closeModal(); openPage('shop'); return; }
    pr.gems -= skin.price;
    pr.unlockedSkins.push(skin.id);
    pr.selectedSkin = skin.id;
    await P.save(current);
    audio.play('win');
    const mm = openModal(`
      <div class="dialog celebrate">
        <h3>🎉 Freigeschaltet! 🎉</h3>
        <canvas width="300" height="150" data-skin="${skin.id}" class="big-prev"></canvas>
        <p><b>${esc(skin.name)}</b> gehört jetzt dir und ist ausgewählt.</p>
        <div class="row"><button class="btn" data-x>Zum Shop</button><button class="btn green" id="try">▶ Gleich ausprobieren</button></div>
      </div>`);
    drawPreviews();
    $('[data-x]', mm).onclick = () => { closeModal(); openPage('shop'); };
    $('#try', mm).onclick = () => startGame(!!savedRound);
  };
}

function mySnakesHtml() {
  const pr = current.progress;
  const mine = SKINS.filter((s) => pr.unlockedSkins.includes(s.id));
  return `<div class="cards">${mine.map((s) => `
    <div class="scard ${s.id === pr.selectedSkin ? 'sel' : ''}" data-skin-card="${s.id}">
      <canvas width="300" height="150" data-skin="${s.id}"></canvas><b>${esc(s.name)}</b>
      ${s.id === pr.selectedSkin ? '<span class="tag ok">✔ Ausgewählt</span>' : '<span class="tag">Antippen zum Wählen</span>'}
    </div>`).join('')}</div>
  <p class="note" style="margin-top:16px">Du hast ${mine.length} von ${SKINS.length} Schlangen. Weitere gibt es im Shop!
    <button class="btn small" data-page="shop" style="margin-left:8px">🛒 Zum Shop</button></p>`;
}

function bindMySnakes() {
  $$('[data-skin-card]').forEach((c) => c.onclick = () => useSkin(c.dataset.skinCard, 'mysnakes'));
}

function worldsHtml() {
  const sel = current.progress.selectedWorld, season = seasonalWorld();
  return `<div class="cards worlds">${WORLDS.filter((w) => w.available).map((w) => `
    <div class="scard world ${w.id === sel ? 'sel' : ''}" data-world="${w.id}">
      ${season?.id === w.id ? '<span class="season">Passt zur Jahreszeit!</span>' : ''}
      <canvas width="360" height="180" data-wprev="${w.id}"></canvas>
      <b>${esc(w.name)}</b><small class="desc">${esc(w.desc)}</small>
      ${w.id === sel ? '<span class="tag ok">✔ Ausgewählt</span>' : '<span class="tag">Antippen zum Wählen</span>'}
    </div>`).join('')}</div>
  <p class="note" style="margin-top:16px">Jede Welt hat eigene Deko, eigenes Futter, eigenes Wetter und eigene Musik.</p>`;
}

function bindWorlds() {
  $$('[data-world]').forEach((c) => c.onclick = () => {
    current.progress.selectedWorld = c.dataset.world;
    P.save(current); audio.play('click'); openPage('worlds');
  });
  $$('canvas[data-wprev]').forEach((c) => drawWorldPreview(c, worldById(c.dataset.wprev)));
}

// Kleines Standbild einer Welt
function drawWorldPreview(c, w) {
  const x = c.getContext('2d'), W = c.width, H = c.height;
  x.save(); x.scale(0.6, 0.6);
  x.fillStyle = x.createPattern(SP.groundTile(w, 'hoch'), 'repeat'); x.fillRect(0, 0, W / 0.6, H / 0.6);
  x.restore();
  x.fillStyle = w.fence; x.fillRect(0, H - 14, W, 14);
  x.fillStyle = w.fenceDash; for (let i = 6; i < W; i += 22) x.fillRect(i, H - 9, 12, 4);
  [[w.decor[0], 50, 70, 90], [w.decor[1], 300, 60, 80], [w.decor[2], 200, 120, 70], [w.decor[3], 120, 135, 64]]
    .forEach(([t, px, py, sz]) => x.drawImage(SP.decor(t, w), px - sz / 2, py - sz / 2, sz, sz));
  w.food.forEach((col, i) => x.drawImage(SP.orb(col), 150 + (i % 3) * 32 - 12, 40 + Math.floor(i / 3) * 30 - 12, 24, 24));
  if (w.bigFood) x.drawImage(SP.bigFood(w.bigFood), 236, 30, 44, 44);
  if (w.ambient === 'snow') { x.fillStyle = '#fff'; for (let i = 0; i < 40; i++) { x.beginPath(); x.arc((i * 73) % W, (i * 41) % H, 2 + (i % 3), 0, 7); x.fill(); } }
  if (w.ambient === 'fireflies') for (let i = 0; i < 10; i++) x.drawImage(SP.orb('#d9ff6b', 32), (i * 97) % W - 8, (i * 53) % H - 8, 16, 16);
  if (w.vignette) x.drawImage(SP.vignette(w.vignette), 0, 0, W, H);
}

function statsHtml() {
  const pr = current.progress;
  const mins = Math.round(pr.playSeconds / 60);
  return `<div class="stat-grid">
    <div class="stat"><b>${pr.highscore}</b><small>Rekord-Punkte</small></div>
    <div class="stat"><b>${pr.bestLength}</b><small>Längste Schlange</small></div>
    <div class="stat"><b>${pr.gamesPlayed}</b><small>Runden</small></div>
    <div class="stat"><b>${pr.totalKills}</b><small>Schlangen besiegt</small></div>
    <div class="stat"><b>${Math.round(pr.totalFood)}</b><small>Kugeln gefressen</small></div>
    <div class="stat"><b>${mins}</b><small>Minuten gespielt</small></div>
  </div>`;
}

function rewardsHtml() {
  return `<div class="panel"><h3>💎 ${current.progress.gems} Edelsteine</h3>
    <p>So bekommst du Edelsteine:</p>
    <p>• Funkelnde Edelsteine im Spielfeld einsammeln: <b>+1</b></p>
    <p>• Am Ende jeder Runde: <b>+1 für je 50 Punkte</b></p>
    <p>• Große Schlangen besiegen: sie lassen <b>1–3 Edelsteine</b> fallen</p>
    <p>Mit Edelsteinen kaufst du im <b>Schlangen-Shop</b> neue Schlangen.</p>
    <p>Bald dazu: tägliche Ziele und Herausforderungen.</p></div>
  <div class="panel"><h3>Deine Statistik</h3>${statsHtml()}</div>`;
}

function achievementsHtml() {
  return `<p class="note">Erfolge mit Abzeichen kommen in Phase 5. Deine bisherigen Leistungen werden schon gezählt.</p>
  <div class="panel">${statsHtml()}</div>`;
}

// Animierte Schlangenvorschau (Shop, Meine Schlangen, Kauf-Dialog). Läuft nur, solange sie sichtbar ist.
let previewRaf = 0;
function drawPreviews() {
  cancelAnimationFrame(previewRaf);
  const items = $$('canvas[data-skin]').map((c) => [c, skinById(c.dataset.skin)]);
  if (!items.length) return;
  let last = 0;
  const loop = (ts) => {
    const vis = items.filter(([c]) => c.isConnected && c.offsetParent !== null);
    if (!vis.length || document.hidden) return;
    if (ts - last > 33) { last = ts; for (const [c, sk] of vis) drawPreview(c, sk, ts / 1000); }
    previewRaf = requestAnimationFrame(loop);
  };
  for (const [c, sk] of items) drawPreview(c, sk, 0);
  previewRaf = requestAnimationFrame(loop);
}

// ---------- Dialoge ----------
function openModal(html) {
  const m = $('#modal');
  m.innerHTML = html;
  m.hidden = false;
  return m;
}
function closeModal() { const m = $('#modal'); m.hidden = true; m.innerHTML = ''; }

// ---------- Spielstände sichern (Export / Import / automatische Sicherungen) ----------
const fmtDate = (t) => new Date(t).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

function backupHtml() {
  return `
  <div class="panel"><h3>💾 Sichern (Export)</h3>
    <p>Speichert Spielstände als kleine Datei. Auf dem iPad danach <b>„In Dateien sichern“</b> wählen
       oder per AirDrop an ein anderes Gerät schicken.</p>
    <div class="btn-row">
      <button class="btn blue" id="ex-all">Alle Profile sichern</button>
      ${profiles.map((p) => `<button class="btn" data-ex="${esc(p.id)}">${esc(p.avatar)} Nur ${esc(p.name)}</button>`).join('')}
    </div></div>
  <div class="panel"><h3>📂 Wiederherstellen (Import)</h3>
    <p>Wähle eine Sicherungsdatei aus. Du siehst vorher genau, welche Profile übernommen werden.</p>
    <div class="btn-row"><label class="btn green">Datei auswählen<input type="file" id="im-file" accept="application/json,.json,text/plain" hidden></label></div>
    <details><summary>Sicherung als Text einfügen</summary>
      <textarea id="im-text" rows="4" placeholder="Hier den Sicherungstext einfügen"></textarea>
      <button class="btn" id="im-paste">Text importieren</button>
    </details>
    <p class="err" id="im-err"></p></div>
  <div class="panel"><h3>🕒 Automatische Sicherungen</h3>
    <p>Das Spiel sichert alle Profile einmal am Tag sowie vor dem Löschen und vor jedem Import.</p>
    <div id="bk-list"><p>Wird geladen …</p></div></div>`;
}

function bindBackup() {
  $('#ex-all').onclick = () => exportProfiles(profiles);
  $$('[data-ex]').forEach((b) => b.onclick = () => exportProfiles(profiles.filter((p) => p.id === b.dataset.ex)));
  const err = $('#im-err');
  const readText = (text) => {
    try { const data = P.parseBackup(text); err.textContent = ''; openImport(data.profiles, data.exportedAt ? `Sicherung vom ${fmtDate(data.exportedAt)}` : 'Sicherung'); }
    catch (e) { err.textContent = e.message; }
  };
  $('#im-file').onchange = async (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    if (f.size > 5e6) { err.textContent = 'Die Datei ist zu groß für eine Sicherung.'; return; }
    readText(await f.text());
  };
  $('#im-paste').onclick = () => readText($('#im-text').value);
  P.listBackups().then((list) => {
    const el = $('#bk-list');
    if (!el) return;
    el.innerHTML = list.length ? list.map((b, i) => `
      <div class="prow"><div class="info"><b>${fmtDate(b.createdAt)}</b>
        <small>${esc(b.reason)} · ${b.profiles.map((p) => esc(p.avatar) + ' ' + esc(p.name)).join(', ')}</small></div>
        <button class="btn" data-bk="${i}">Ansehen</button></div>`).join('') : '<p>Noch keine automatische Sicherung vorhanden.</p>';
    $$('[data-bk]', el).forEach((b) => b.onclick = () => {
      const bk = list[+b.dataset.bk];
      openImport(bk.profiles.map(P.normalize), `Automatische Sicherung vom ${fmtDate(bk.createdAt)}`);
    });
  });
}

function exportProfiles(list) {
  if (!list.length) return;
  const json = JSON.stringify(P.makeBackupFile(list));
  const d = new Date(), pad = (n) => String(n).padStart(2, '0');
  const who = list.length === 1 ? list[0].name.replace(/[^\wäöüÄÖÜß-]+/g, '') || 'profil' : 'alle';
  const fname = `snake-adventure-${who}-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.json`;
  // iPad: Teilen-Menü (In Dateien sichern, AirDrop …); sonst normaler Download
  let file = null;
  try { file = new File([json], fname, { type: 'application/json' }); } catch { /* alter Browser */ }
  if (file && navigator.canShare?.({ files: [file] })) {
    navigator.share({ files: [file], title: 'Snake Adventure Spielstand' }).catch(() => {});
  } else {
    try {
      const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
      const a = document.createElement('a');
      a.href = url; a.download = fname; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch { /* Download nicht möglich – Text-Kopie unten */ }
  }
  const m = openModal(`
    <div class="dialog"><h3>Sicherung erstellt ✔</h3>
      <p>${list.length === 1 ? `Profil <b>${esc(list[0].name)}</b>` : `${list.length} Profile`} · Datei <b>${esc(fname)}</b></p>
      <p>Falls kein Speichern-Fenster erschienen ist, kannst du die Sicherung auch als Text kopieren
         und z. B. in einer Notiz aufheben.</p>
      <p class="err" id="cp-msg"></p>
      <div class="row"><button class="btn" id="cp">📋 Als Text kopieren</button><button class="btn green" data-x>Fertig</button></div>
    </div>`);
  $('[data-x]', m).onclick = closeModal;
  $('#cp', m).onclick = async () => {
    try { await navigator.clipboard.writeText(json); $('#cp-msg', m).textContent = 'Kopiert!'; }
    catch { $('#cp-msg', m).textContent = 'Kopieren wird hier leider nicht unterstützt.'; }
  };
}

function uniqueName(name) {
  const taken = (n) => profiles.some((p) => p.name.toLowerCase() === n.toLowerCase());
  if (!taken(name)) return name;
  for (let i = 2; i < 99; i++) { const n = `${name.slice(0, 11)} ${i}`; if (!taken(n)) return n; }
  return name;
}

// Vorschau vor dem Import: pro Profil wählen, was passieren soll.
function openImport(list, source) {
  const choices = list.map((p) => {
    const ex = profiles.find((x) => x.id === p.id);
    return ex ? (p.updatedAt > ex.updatedAt ? 'replace' : 'skip') : 'add';
  });
  const render = () => list.map((p, i) => {
    const ex = profiles.find((x) => x.id === p.id);
    const opts = ex ? [['replace', 'Ersetzen'], ['copy', 'Als Kopie'], ['skip', 'Nicht']] : [['add', 'Übernehmen'], ['skip', 'Nicht']];
    return `<div class="prow">${avatarHtml(p)}<div class="info"><b>${esc(p.name)}</b>
      <small>💎 ${p.progress.gems} · Rekord ${p.progress.highscore} · Stand ${fmtDate(p.updatedAt)}</small>
      ${ex ? `<small class="warn">Schon vorhanden – auf diesem iPad: 💎 ${ex.progress.gems} · Rekord ${ex.progress.highscore}</small>` : ''}</div>
      <div class="seg">${opts.map(([v, t]) => `<button data-i="${i}" data-c="${v}" class="${choices[i] === v ? 'sel' : ''}">${t}</button>`).join('')}</div></div>`;
  }).join('');
  const m = openModal(`
    <div class="dialog wide"><h3>Spielstände übernehmen</h3><p>${esc(source)}</p>
      <div class="plist" id="im-rows">${render()}</div>
      <p class="err" id="im-msg"></p>
      <div class="row"><button class="btn" data-x>Abbrechen</button><button class="btn green" id="im-ok">Übernehmen</button></div>
    </div>`);
  const bind = () => $$('[data-c]', m).forEach((b) => b.onclick = () => {
    choices[+b.dataset.i] = b.dataset.c; $('#im-rows', m).innerHTML = render(); bind();
  });
  bind();
  $('[data-x]', m).onclick = closeModal;
  $('#im-ok', m).onclick = async () => {
    if (choices.every((c) => c === 'skip')) { $('#im-msg', m).textContent = 'Du hast nichts ausgewählt.'; return; }
    $('#im-ok', m).disabled = true;
    const res = await doImport(list, choices);
    const mm = openModal(`<div class="dialog"><h3>Fertig ✔</h3>
      <p>${res.added} übernommen · ${res.replaced} ersetzt${res.full ? ` · ${res.full} übersprungen (maximal ${MAX_PROFILES} Profile)` : ''}</p>
      <div class="row"><button class="btn green" data-x>OK</button></div></div>`);
    $('[data-x]', mm).onclick = () => { closeModal(); if (current) openPage('backup'); else { renderProfiles(); show('profiles'); } };
  };
}

async function doImport(list, choices) {
  const res = { added: 0, replaced: 0, full: 0 };
  // Sicherheitskopie, bevor etwas überschrieben wird
  if (profiles.length) await P.autoBackup('Vor dem Import', profiles);
  for (let i = 0; i < list.length; i++) {
    const c = choices[i];
    if (c === 'skip') continue;
    const p = P.normalize(list[i]);
    if (c === 'replace') {
      const idx = profiles.findIndex((x) => x.id === p.id);
      if (idx < 0) continue;
      profiles[idx] = p;
      if (current?.id === p.id) { current = p; savedRound = null; }
      await P.saveWithRound(p, null); // alte, unterbrochene Runde gehört nicht mehr dazu
      res.replaced++;
      continue;
    }
    if (profiles.length >= MAX_PROFILES) { res.full++; continue; }
    if (c === 'copy' || profiles.some((x) => x.id === p.id)) { p.id = P.newId(); }
    p.name = uniqueName(p.name);
    profiles.push(p);
    await P.save(p);
    res.added++;
  }
  profiles.sort((a, b) => a.createdAt - b.createdAt);
  return res;
}

// ---------- Spielrunde ----------
async function startGame(resume = false) {
  if (!current || starting) return;
  starting = true;
  try {
    audio.unlock();
    applySound();
    if (!gameModule) gameModule = await import('./game/game.js');
    const pr = current.progress;
    let snap = null;
    if (resume && savedRound) snap = savedRound;
    else if (savedRound) {
      // Eine neue Runde ersetzt die gespeicherte: deren Ergebnis wird jetzt gutgeschrieben.
      addRoundTotals(savedRound.stats);
      await P.saveWithRound(current, null);
    }
    savedRound = null;
    closeModal();
    show('game');
    $('#s-game .hud').classList.toggle('left-boost', current.settings.boostSide === 'left');
    round = { finalized: false, prevBest: snap ? Math.min(+snap.prevBest || 0, pr.highscore) : pr.highscore };
    game = new gameModule.Game({
      canvas: $('#game'),
      hud: { score: $('#h-score'), length: $('#h-length'), gems: $('#h-gems'), board: $('#h-board'), mini: $('#h-mini'), boost: $('#btn-boost') },
      profile: current,
      skin: skinById(pr.selectedSkin),
      world: worldById(snap?.world || pr.selectedWorld),
      settings: current.settings,
      audio,
      music,
      onGem: () => {
        pr.gems++;
        if (performance.now() - lastGemSave > 1500) { lastGemSave = performance.now(); saveLive(); }
      },
      onProgress: () => saveLive(),
      onEnd: (st) => { finishRound(st); showGameOver(st); },
    });
    game.start(snap);
    saveLive();
  } finally {
    starting = false;
  }
}

// Rundenergebnis dem dauerhaften Fortschritt gutschreiben. Gibt den Rundenbonus zurück.
function addRoundTotals(st) {
  const pr = current.progress;
  const bonus = Math.floor((+st.score || 0) / 50);
  pr.gems += bonus;
  pr.gamesPlayed++;
  pr.totalFood += Math.round(+st.food || 0);
  pr.totalKills += +st.kills || 0;
  pr.playSeconds += Math.round(+st.seconds || 0);
  pr.highscore = Math.max(pr.highscore, +st.score || 0);
  pr.bestLength = Math.max(pr.bestLength, +st.maxLength || 0);
  return bonus;
}

function bumpRecords(st) {
  const pr = current.progress;
  pr.highscore = Math.max(pr.highscore, st.score);
  pr.bestLength = Math.max(pr.bestLength, st.maxLength);
}

function liveSnapshot() {
  const snap = game.snapshot();
  if (snap) snap.prevBest = round.prevBest;
  return snap;
}

// Zwischenspeichern: Profil + Rundenstand in einem Schritt.
// Läuft alle 10 s, beim Einsammeln von Edelsteinen und sobald die App in den Hintergrund geht.
function saveLive() {
  if (!current) return;
  if (!game || !round) return P.save(current);
  if (round.finalized) return P.save(current);
  if (game.over) { finishRound(game.stats); return; }
  bumpRecords(game.stats);
  return P.saveWithRound(current, liveSnapshot());
}

function finishRound(st) {
  if (!round || round.finalized) return;
  round.finalized = true;
  round.bonus = addRoundTotals(st);
  round.newBest = st.score > round.prevBest && st.score > 0;
  P.saveWithRound(current, null);
}

// Zurück ins Menü: Eine laufende Runde bleibt gespeichert und kann fortgesetzt werden.
function leaveGame() {
  if (game) {
    if (!game.over && round && !round.finalized) {
      bumpRecords(game.stats);
      savedRound = liveSnapshot();
      P.saveWithRound(current, savedRound);
    } else finishRound(game.stats);
    game.destroy(); game = null;
  }
  closeModal();
  renderMenu();
  show('menu');
}

function showGameOver(st) {
  const who = game?.killerName;
  const m = openModal(`
    <div class="dialog">
      <h3>${st.score >= 100 ? 'Super gespielt!' : 'Gut gemacht!'}</h3>
      <p>${who ? `Du bist mit der größeren Schlange <b>${esc(who)}</b> zusammengestoßen.` : 'Deine Runde ist vorbei.'}</p>
      <div class="big-score">${st.score}</div><small>Punkte</small><br>
      ${round.newBest ? '<span class="newbest">⭐ Neuer Rekord! ⭐</span>' : ''}
      <div class="res-grid">
        <div><b>${st.maxLength}</b><small>Länge</small></div>
        <div><b>${st.kills}</b><small>Schlangen gefuttert</small></div>
        <div><b>+${st.gems + round.bonus}</b><small>💎 Edelsteine</small></div>
      </div>
      <div class="row"><button class="btn" id="go-menu">Menü</button><button class="btn green" id="go-again">▶ Nochmal</button></div>
    </div>`);
  if (round.newBest) audio.play('win');
  $('#go-again', m).onclick = () => { game?.destroy(); game = null; startGame(false); };
  $('#go-menu', m).onclick = leaveGame;
}

function showPause() {
  if (!game || game.over) return;
  game.pause();
  const m = openModal(`
    <div class="dialog"><h3>Pause</h3><p>Punkte: <b>${game.stats.score}</b> · Länge: <b>${game.player.length}</b></p>
      <div class="row" style="flex-direction:column;align-items:stretch">
        <button class="btn green" id="pz-go">▶ Weiterspielen</button>
        <button class="btn" id="pz-menu">Zum Menü <small>(Runde bleibt gespeichert)</small></button>
        <button class="btn" id="pz-new">↻ Neue Runde</button>
      </div></div>`);
  $('#pz-go', m).onclick = () => { closeModal(); game.resume(); };
  $('#pz-new', m).onclick = () => { finishRound(game.stats); game.destroy(); game = null; startGame(false); };
  $('#pz-menu', m).onclick = leaveGame;
}

// ---------- Globale Ereignisse ----------
$('#btn-play').onclick = () => startGame(!!savedRound);
$('#btn-new').onclick = () => startGame(false);
$('#btn-load').onclick = () => $('#load-file').click();
$('#load-file').onchange = async (e) => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  try { const d = P.parseBackup(await f.text()); openImport(d.profiles, 'Sicherungsdatei'); }
  catch (err) { const m = openModal(`<div class="dialog"><h3>Hoppla</h3><p>${esc(err.message)}</p><div class="row"><button class="btn green" data-x>OK</button></div></div>`); $('[data-x]', m).onclick = closeModal; }
};
$('#btn-pause').onclick = showPause;
document.addEventListener('click', (e) => {
  const go = e.target.closest('[data-go]');
  if (!go) return;
  audio.play('click');
  if (go.dataset.go === 'profiles') { renderProfiles(current?.id); show('profiles'); }
  if (go.dataset.go === 'menu') { renderMenu(); show('menu'); }
});
document.addEventListener('click', (e) => {
  const pg = e.target.closest('[data-page]');
  if (pg && current) { audio.play('click'); openPage(pg.dataset.page); }
});
document.addEventListener('pointerdown', () => audio.unlock(), { passive: true });
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault());
window.addEventListener('keydown', (e) => { if ((e.code === 'Escape' || e.code === 'KeyP') && game && game.running) showPause(); });

// App geht in den Hintergrund (Home-Taste, Hülle zu): sofort pausieren und speichern
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return;
  if (game && game.running && !game.over) showPause();
  saveLive();
});
window.addEventListener('pagehide', () => saveLive());

boot().catch((e) => {
  console.error(e);
  $('#splash')?.classList.add('out');
  show('profiles');
});

// Test-Zugang (nur zum Ausprobieren in der Entwicklerkonsole)
window.__snake = { get game() { return game; }, get profile() { return current; } };
