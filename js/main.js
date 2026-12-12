// Einstieg: Startbildschirm, Profile, Menüs und Rundenverwaltung.
// Die Spiel-Engine wird erst beim Tippen auf "Spielen" nachgeladen – so startet die App schneller.
import * as store from './storage.js';
import * as P from './profiles.js';
import { GAME, AVATARS, AVATAR_COLORS, SKINS, WORLDS, DIFFICULTY, POWERUPS, COOP_TIME, CUSTOM, DEFAULT_CUSTOM, ACC_NAMES, customSkin, skinById, worldById, seasonRange, worldOpen, xpForLevel, VERSION } from './config.js';
import * as A from './achievements.js';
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
let swReg = null;          // Service Worker (Offline-Modus)
let updateReady = false;   // neue Version geladen und bereit
let updating = 0;         // 1 = Update angefordert, 2 = lädt neu
const standalone = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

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
  setupSW();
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
  $('#upd').hidden = !updateReady || name === 'game';
  $('#btn-install').hidden = standalone;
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
      <small>⭐ Level ${p.progress.level} · 💎 ${p.progress.gems}</small>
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

// Schlange zu einer ID – 'custom' ist die selbst gebaute Schlange aus der Werkstatt
const skinOf = (id, p = current) => (id === 'custom' && p?.progress.custom ? customSkin(p.progress.custom, p.id) : skinById(id));

// ---------- Level & Welten-Freischaltung ----------
const fmtDay = (d) => d.toLocaleDateString('de-DE', { day: 'numeric', month: 'long' });
const isOpen = (w, p = current) => worldOpen(w, p.progress.level);
// gewählte Welt – oder die Blumenwiese, wenn sie (noch / gerade) nicht spielbar ist
const playableWorld = (p = current) => { const w = worldById(p.progress.selectedWorld); return isOpen(w, p) ? w : WORLDS[0]; };
function lockText(w) {
  if (w.when) {
    const r = seasonRange(w);
    return r ? `Nur vom ${fmtDay(r[0])} bis ${fmtDay(r[1])}` : 'Kommt bald';
  }
  return `Ab Level ${w.level}`;
}
function xpHtml(p) {
  const pr = p.progress, lo = xpForLevel(pr.level), hi = xpForLevel(pr.level + 1);
  // Punkte einer gespeicherten, noch nicht beendeten Runde zählen in der Anzeige schon mit
  const xp = Math.max(lo, pr.xp + (p === current && savedRound ? +savedRound.stats?.score || 0 : 0));
  const pct = Math.max(0, Math.min(100, Math.floor((xp - lo) / (hi - lo) * 100)));
  return `<div class="bar"><i style="width:${pct}%"></i><span>⭐ Level ${pr.level} · noch ${Math.max(0, hi - xp)} Punkte bis Level ${pr.level + 1}</span></div>`;
}

// ---------- Hauptmenü ----------
const TILES = [
  { id: 'profiles', ic: '👥', t: 'Spieler wechseln', c: '#3a86ff' },
  { id: 'manage', ic: '🛠️', t: 'Profile verwalten', c: '#14b8a6' },
  { id: 'shop', ic: '🛒', t: 'Schlangen-Shop', c: '#ff9f1c' },
  { id: 'mysnakes', ic: '🐍', t: 'Meine Schlangen', c: '#2fb84f' },
  { id: 'worlds', ic: '🌍', t: 'Welten', c: '#8e6cff' },
  { id: 'rewards', ic: '🎁', t: 'Belohnungen', c: '#f0569e' },
  { id: 'achievements', ic: '🏆', t: 'Erfolge', c: '#e8a400' },
  { id: 'settings', ic: '⚙️', t: 'Einstellungen', c: '#5c6cfa' },
];

function renderMenu() {
  const p = current;
  $('#m-avatar').outerHTML = `<span class="avatar" id="m-avatar" style="--c:${esc(p.color)}">${esc(p.avatar)}</span>`;
  $('#m-name').textContent = p.name;
  $('#m-level').textContent = `⭐ Level ${p.progress.level}`;
  $('#m-xp').innerHTML = xpHtml(p);
  $('#m-gems').textContent = p.progress.gems;
  const sr = savedRound;
  $('#btn-play').textContent = sr ? '▶ Weiterspielen' : '▶ Spielen';
  $('#btn-new').hidden = !sr;
  $('#m-world').textContent = '🌍 ' + (sr ? worldById(sr.world) : playableWorld(p)).name;
  $('#m-best').textContent = sr
    ? `Deine Runde ist gespeichert: Länge ${sr.player.g.length / 2} · ${sr.stats.score} Punkte`
    : p.progress.highscore ? `Dein Rekord: ${p.progress.highscore} Punkte` : 'Friss Kugeln und werde die längste Schlange!';
  const daily = A.ensureDaily(p);
  const badge = {
    rewards: `${daily.goals.filter((g) => g.done).length}/3 ✔`,
    achievements: `${Object.keys(p.progress.achievements).length}/${A.ACHIEVEMENTS.length}`,
  };
  $('#tiles').innerHTML = TILES.map((t) => `
    <button class="tile" style="--c:${t.c}" data-tile="${t.id}">
      <span class="ic">${t.ic}</span><span>${t.t}</span>${badge[t.id] ? `<span class="soon">${badge[t.id]}</span>` : ''}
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
  achievements: { title: 'Erfolge', html: achievementsHtml, bind: drawPreviews },
  backup: { title: 'Spielstände sichern', html: backupHtml, bind: bindBackup },
  workshop: { title: 'Schlangen-Werkstatt', html: workshopHtml, bind: bindWorkshop },
  install: { title: 'Als App installieren', html: installHtml, bind: bindInstall },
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
  ['difficulty', 'Gegner', Object.entries(DIFFICULTY).map(([k, d]) => [k, d.icon + ' ' + d.name])],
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
    <p><b>Zu zweit:</b> Jeder steuert auf seiner Bildschirmhälfte. Mit Tastatur: Spieler 1 W A S D + Leertaste, Spieler 2 Pfeiltasten + Enter.</p>
  </div>
  <div class="panel"><h3>📲 App</h3>
    <p>${standalone ? 'Du spielst als App vom Home-Bildschirm – sie startet schnell und funktioniert auch ohne Internet. ✔' : 'Installiere das Spiel auf dem Home-Bildschirm: Dann startet es wie eine richtige App und läuft auch ohne Internet.'}</p>
    <div class="btn-row"><button class="btn blue" data-page="install">📲 ${standalone ? 'Infos zur App' : 'So geht’s'}</button>
    ${updateReady ? '<button class="btn" id="set-upd">✨ Neue Version installieren</button>' : ''}</div></div>
  <div class="panel"><h3>Spielstände</h3>
    <p>Sichere deine Spielstände als Datei – zum Beispiel für ein neues iPad.</p>
    <button class="btn blue" data-page="backup">💾 Spielstände sichern</button></div>
  <p class="note">Version ${VERSION} · Speicher: ${store.storageMode() === 'indexeddb' ? 'IndexedDB' : store.storageMode() === 'localstorage' ? 'lokaler Speicher' : 'nur vorübergehend – diese Vorschau erlaubt kein dauerhaftes Speichern'}<span id="persist"></span></p>`;
}

function bindSettings() {
  $('#set-upd')?.addEventListener('click', applyUpdate);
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
  else if (s.level && !owned) action = `<span class="tag lock">🔒 Wird mit Level ${s.level} freigeschaltet (du bist Level ${pr.level})</span>`;
  else if (s.reward && !owned) action = `<span class="tag reward">🏆 Belohnung für den Erfolg „${esc(A.achById(s.reward)?.name || '')}“</span>`;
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
  const special = (s) => (s.reward || s.level ? 1 : 0);
  const sorted = [...SKINS].sort((a, b) => (special(a) - special(b)) || (a.price - b.price));
  return `<p class="note">Sammle 💎 Edelsteine im Spiel und schalte neue Schlangen frei. Jede hat eigene Farben, Effekte und ein Accessoire!</p>
  <div class="cards">${sorted.map(shopCard).join('')}</div>`;
}

function bindShop() {
  $$('[data-use]').forEach((b) => b.onclick = () => useSkin(b.dataset.use, 'shop'));
  $$('[data-buy]').forEach((b) => b.onclick = () => confirmBuy(skinById(b.dataset.buy)));
}

function useSkin(id, page) {
  if (id === 'ws') { audio.play('click'); openWorkshop(); return; }
  if (!current.progress.unlockedSkins.includes(id) && !(id === 'custom' && current.progress.custom)) return;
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
    if (skin.reward || skin.level || pr.unlockedSkins.includes(skin.id) || pr.gems < skin.price) { closeModal(); openPage('shop'); return; }
    pr.gems -= skin.price;
    pr.unlockedSkins.push(skin.id);
    pr.selectedSkin = skin.id;
    const got = A.check(current);
    await P.save(current);
    audio.play('win');
    const mm = openModal(`
      <div class="dialog celebrate">
        <h3>🎉 Freigeschaltet! 🎉</h3>
        <canvas width="300" height="150" data-skin="${skin.id}" class="big-prev"></canvas>
        <p><b>${esc(skin.name)}</b> gehört jetzt dir und ist ausgewählt.</p>
        ${earnedHtml(got)}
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
  const open = pr.level >= CUSTOM.level;
  const ws = `<div class="scard ws-card" data-skin-card="ws"><span class="big-ic">🎨</span><b>Schlangen-Werkstatt</b>
      <small class="desc">${open ? 'Baue deine eigene Schlange: Farben, Kopf, Form, Augen …' : 'Baue deine eigene Schlange – ab Level ' + CUSTOM.level + '.'}</small>
      <span class="tag ${open ? 'ok' : 'lock'}">${open ? (pr.custom ? '✏️ Bearbeiten' : '✨ Jetzt bauen') : `🔒 Ab Level ${CUSTOM.level} (du: ${pr.level})`}</span></div>`;
  const own = pr.custom ? `<div class="scard ${pr.selectedSkin === 'custom' ? 'sel' : ''}" data-skin-card="custom">
      <canvas width="300" height="150" data-skin="custom"></canvas><b>🎨 ${esc(pr.custom.name)}</b>
      ${pr.selectedSkin === 'custom' ? '<span class="tag ok">✔ Ausgewählt</span>' : '<span class="tag">Antippen zum Wählen</span>'}</div>` : '';
  return `<div class="cards">${ws}${own}${mine.map((s) => `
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

function worldCard(w, sel) {
  const open = isOpen(w);
  let tag;
  if (!open) tag = `<span class="tag ${w.when ? 'soon2' : 'lock'}">🔒 ${esc(lockText(w))}</span>`;
  else if (w.id === sel) tag = '<span class="tag ok">✔ Ausgewählt</span>';
  else tag = '<span class="tag">Antippen zum Wählen</span>';
  return `<div class="scard world ${w.id === sel && open ? 'sel' : ''} ${open ? '' : 'locked'}" data-world="${w.id}">
      ${w.when && open ? `<span class="season">Nur jetzt – bis ${esc(fmtDay(seasonRange(w)[1]))}!</span>` : ''}
      <canvas width="360" height="180" data-wprev="${w.id}"></canvas>
      <b>${open ? '' : '🔒 '}${esc(w.name)}</b>${w.continent ? `<small class="cont">${esc(w.continent)}</small>` : ''}<small class="desc">${esc(w.desc)}</small>${tag}</div>`;
}

function worldsHtml() {
  const sel = playableWorld().id;
  return `<div class="panel" style="margin-bottom:14px">${xpHtml(current)}
    <p class="note" style="margin:10px 0 0">Jeder Punkt im Spiel ist Erfahrung. Neue Level schalten neue Welten frei.</p></div>
  <h3 class="world-group">🗺️ Abenteuer-Welten</h3>
  <div class="cards worlds">${WORLDS.filter((w) => !w.when && !w.continent).map((w) => worldCard(w, sel)).join('')}</div>
  <h3 class="world-group">✈️ Weltreise – ein Kontinent nach dem anderen</h3>
  <div class="cards worlds">${WORLDS.filter((w) => w.continent).map((w) => worldCard(w, sel)).join('')}</div>
  <h3 class="world-group">🎉 Feiertags-Welten – nur zur passenden Jahreszeit</h3>
  <div class="cards worlds">${WORLDS.filter((w) => w.when).map((w) => worldCard(w, sel)).join('')}</div>
  <p class="note" style="margin-top:16px">Jede Welt hat eigene Deko, eigenes Futter, eigenes Wetter und eigene Musik.</p>`;
}

function bindWorlds() {
  $$('[data-world]').forEach((c) => c.onclick = () => {
    const w = worldById(c.dataset.world);
    if (!isOpen(w)) { audio.play('click'); c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake'); return; }
    current.progress.selectedWorld = w.id;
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
    <div class="stat"><b>${pr.totalGems}</b><small>Edelsteine gesammelt</small></div>
    <div class="stat"><b>${pr.powerups}</b><small>Power-ups</small></div>
    <div class="stat"><b>${pr.coopRounds}</b><small>Runden zu zweit</small></div>
  </div>`;
}

function dailyHtml(p) {
  const d = A.ensureDaily(p);
  return `<div class="goals">${d.goals.map((g, i) => {
    const t = A.DAILY_TYPES[g.type], have = Math.min(g.goal, g.have);
    return `<div class="goal ${g.done ? 'done' : ''}"><span class="gi">${g.done ? '✅' : t.icon}</span>
      <div class="gt"><b>${esc(t.text(g.goal))}</b>
        <div class="bar"><i style="width:${Math.floor(have / g.goal * 100)}%"></i><span>${have} / ${g.goal}</span></div></div>
      <span class="gr">+${A.DAILY_REWARDS[i]} 💎</span></div>`;
  }).join('')}
  <p class="note">${d.bonus ? '🎁 Alle Tagesziele geschafft – super! Morgen gibt es neue.' : `🎁 Schaffst du alle drei, gibt es <b>+${A.DAILY_BONUS} 💎</b> extra.`}</p></div>`;
}

function rewardsHtml() {
  return `<div class="panel"><h3>📅 Tagesziele</h3>
    <p>Jeden Tag gibt es drei neue Ziele. Fortschritt zählt in allen Runden des Tages.</p>${dailyHtml(current)}</div>
  <div class="panel"><h3>💎 ${current.progress.gems} Edelsteine</h3>
    <p>So bekommst du Edelsteine:</p>
    <p>• Funkelnde Edelsteine im Spielfeld einsammeln: <b>+1</b></p>
    <p>• Am Ende jeder Runde: <b>+1 für je 50 Punkte</b></p>
    <p>• Große Schlangen besiegen: sie lassen <b>1–3 Edelsteine</b> fallen</p>
    <p>• Tagesziele und 🏆 Erfolge schaffen</p>
    <p>Mit Edelsteinen kaufst du im <b>Schlangen-Shop</b> neue Schlangen.</p></div>
  <div class="panel"><h3>✨ Power-ups im Spiel</h3>
    <p>Schwebende Blasen im Spielfeld – einfach durchschwimmen!</p>
    ${Object.values(POWERUPS).map((q) => `<p>${q.icon} <b>${esc(q.name)}:</b> ${esc(q.text)}${q.dur ? ` (${q.dur} Sekunden)` : ''}</p>`).join('')}</div>
  <div class="panel"><h3>Deine Statistik</h3>${statsHtml()}</div>`;
}

function achievementsHtml() {
  const pr = current.progress;
  const n = Object.keys(pr.achievements).length;
  return `<p class="note">Du hast <b>${n} von ${A.ACHIEVEMENTS.length}</b> Erfolgen geschafft.</p>
  <div class="badges">${A.ACHIEVEMENTS.map((a) => {
    const done = !!pr.achievements[a.id], have = A.achProgress(current, a);
    const skin = a.skin ? skinById(a.skin) : null;
    return `<div class="badge ${done ? 'done' : ''}"><span class="bi">${a.icon}</span><b>${esc(a.name)}</b><small>${esc(a.text)}</small>
      ${done ? `<span class="tag ok">✔ Geschafft</span>` : `<div class="bar"><i style="width:${Math.floor(have / a.goal * 100)}%"></i><span>${have} / ${a.goal}</span></div>`}
      <small class="rw">+${a.gems} 💎${skin ? ` + Schlange „${esc(skin.name)}“` : ''}</small>
      ${skin ? `<canvas width="300" height="150" data-skin="${skin.id}"></canvas>` : ''}</div>`;
  }).join('')}</div>
  <div class="panel" style="margin-top:16px"><h3>Deine Statistik</h3>${statsHtml()}</div>`;
}

// Liste neu geschaffter Erfolge / Tagesziele (Rundenende, Kauf)
function earnedHtml(list) {
  if (!list || !list.length) return '';
  return `<div class="earned">${list.map((g) => `<div><span>${g.icon}</span><b>${esc(g.name)}</b>
    <small>${esc(g.text)}${g.skin ? ` · Neue Schlange: <b>${esc(g.skin.name)}</b>!` : ''}</small><em>+${g.gems} 💎</em></div>`).join('')}</div>`;
}

// ---------- Schlangen-Werkstatt (ab Level 10) ----------
let draft = null;      // Entwurf, der gerade bearbeitet wird
let wsSlot = 0;        // welche Körperfarbe gerade gewählt wird
let wsGrow = 1;        // Vorschaugröße: 0 klein, 1 mittel, 2 groß
const WS_GROW = [{ n: 10, r: 13, len: 150, amp: 16 }, { n: 22, r: 18, len: 360, amp: 26 }, { n: 40, r: 25, len: 470, amp: 34 }];
const WS_RANDOM_NAMES = ['Blitzi', 'Zackenzahn', 'Glitzerzunge', 'Kringelkönig', 'Funkelwurm', 'Schuppi', 'Turbo-Tom', 'Sternchen'];

function openWorkshop() {
  draft = JSON.parse(JSON.stringify(current.progress.custom || DEFAULT_CUSTOM));
  wsSlot = 0;
  openPage('workshop');
}

function ownedAccs() {
  const set = new Set();
  for (const s of SKINS) if (s.acc && current.progress.unlockedSkins.includes(s.id)) set.add(s.acc);
  return [...set];
}

function workshopHtml() {
  const pr = current.progress;
  if (pr.level < CUSTOM.level) {
    return `<div class="panel" style="text-align:center"><span style="font-size:60px">🔒🎨</span>
      <h3>Die Werkstatt öffnet bei Level ${CUSTOM.level}</h3>
      <p>Hier kannst du bald deine ganz eigene Schlange bauen: Kopf-Farbe, Körper-Farben, runde, eckige oder
         Drachen-Schuppen, Sterne oder Herzen, verschiedene Augen und Hüte.</p>${xpHtml(current)}</div>`;
  }
  if (!draft) draft = JSON.parse(JSON.stringify(pr.custom || DEFAULT_CUSTOM));
  return `<div class="workshop"><div class="panel ws-prev"><canvas id="ws-canvas" width="560" height="200"></canvas>
      <div class="row2"><input id="ws-name" maxlength="14" value="${esc(draft.name)}" placeholder="Name" autocomplete="off" autocorrect="off" spellcheck="false">
        <div class="seg" id="ws-grow">${['Klein', 'Mittel', 'Groß'].map((t, i) => `<button data-grow="${i}" class="${wsGrow === i ? 'sel' : ''}">${t}</button>`).join('')}</div></div></div>
    <div class="panel" id="ws-ctrl">${wsControls()}</div></div>`;
}

function wsControls() {
  const d = draft;
  const pal = (key, cur) => `<div class="pal">${CUSTOM.palette.map((c) => `<button data-${key}="${c}" style="--c:${c}" class="${cur === c ? 'sel' : ''}" aria-label="Farbe"></button>`).join('')}</div>`;
  const opts = (key, list, cur) => `<div class="opts">${list.map(([v, t, ic]) => `<button data-o="${key}" data-v="${v}" class="${cur === v ? 'sel' : ''}"><span>${ic}</span>${t}</button>`).join('')}</div>`;
  const accs = [['', 'Keins', '🚫'], ...ownedAccs().map((a) => [a, ACC_NAMES[a].slice(ACC_NAMES[a].indexOf(' ') + 1), ACC_NAMES[a].split(' ')[0]])];
  return `<h4>🙂 Kopf-Farbe</h4>${pal('head', d.head)}
    <h4>🎨 Körper-Farben</h4>
    <div class="slots">${[0, 1, 2].map((i) => {
      const c = d.colors[i];
      return `<button data-slot="${i}" class="${wsSlot === i ? 'sel' : ''} ${c ? '' : 'off'}"><i style="--c:${c || '#fff'}"></i>Farbe ${i + 1}</button>`;
    }).join('')}${d.colors.length > 1 ? '<button data-slotdel>✕ Letzte Farbe weg</button>' : ''}</div>
    ${pal('col', d.colors[wsSlot])}
    <h4>〰️ Streifen-Breite</h4>${opts('stripe', [[1, 'Ganz schmal', '▫️'], [2, 'Schmal', '◽'], [3, 'Mittel', '◻️'], [4, 'Breit', '⬜']], d.stripe)}
    <h4>🧩 Form der Körperteile</h4>${opts('shape', CUSTOM.shapes, d.shape)}
    <h4>👀 Augen</h4>${opts('eyes', CUSTOM.eyes, d.eyes)}
    <h4>🎩 Hut &amp; Accessoire <small style="font-weight:600">(von deinen Schlangen)</small></h4>${opts('acc', accs, d.acc)}
    <h4>✨ Effekt</h4>${opts('fx', CUSTOM.fx, d.fx)}
    <h4>📏 Dicke</h4>${opts('size', CUSTOM.sizes.map(([v, t]) => [v, t, v === 'thick' ? '🟢' : '🟩']), d.size)}
    <div class="row" style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin-top:22px">
      <button class="btn" id="ws-rnd">🎲 Zufall</button>
      <button class="btn green" id="ws-save">✔ Speichern &amp; benutzen</button></div>`;
}

function bindWorkshop() {
  if (!$('#ws-canvas')) return;
  $('#ws-name').oninput = (e) => { draft.name = e.target.value.slice(0, 14); };
  $$('[data-grow]').forEach((b) => b.onclick = () => {
    wsGrow = +b.dataset.grow; $$('[data-grow]').forEach((x) => x.classList.toggle('sel', x === b)); audio.play('eat');
  });
  bindWsControls();
  // Live-Vorschau
  let last = 0;
  const loop = (ts) => {
    const c = $('#ws-canvas');
    if (!c || !c.isConnected || document.hidden) return;
    if (ts - last > 33) { last = ts; drawPreview(c, customSkin(draft, current.id), ts / 1000, { ...WS_GROW[wsGrow], cx: 280, cy: 100 }); }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

function bindWsControls() {
  const box = $('#ws-ctrl');
  const redraw = () => { box.innerHTML = wsControls(); bindWsControls(); audio.play('click'); };
  $$('[data-head]', box).forEach((b) => b.onclick = () => { draft.head = b.dataset.head; redraw(); });
  $$('[data-col]', box).forEach((b) => b.onclick = () => {
    if (wsSlot > draft.colors.length) wsSlot = draft.colors.length;
    draft.colors[wsSlot] = b.dataset.col; redraw();
  });
  $$('[data-slot]', box).forEach((b) => b.onclick = () => { wsSlot = Math.min(+b.dataset.slot, draft.colors.length); redraw(); });
  $('[data-slotdel]', box)?.addEventListener('click', () => { draft.colors.pop(); wsSlot = Math.min(wsSlot, draft.colors.length - 1); redraw(); });
  $$('[data-o]', box).forEach((b) => b.onclick = () => {
    const k = b.dataset.o, v = b.dataset.v;
    draft[k] = k === 'stripe' ? +v : v; redraw();
  });
  $('#ws-rnd', box).onclick = () => {
    const r = (a) => a[Math.floor(Math.random() * a.length)];
    const n = 1 + Math.floor(Math.random() * 3);
    draft = { ...draft, head: r(CUSTOM.palette), colors: Array.from({ length: n }, () => r(CUSTOM.palette)), stripe: 1 + Math.floor(Math.random() * 4),
      shape: r(CUSTOM.shapes)[0], eyes: r(CUSTOM.eyes)[0], fx: r(CUSTOM.fx)[0], acc: r(['', ...ownedAccs()]),
      name: draft.name === DEFAULT_CUSTOM.name || WS_RANDOM_NAMES.includes(draft.name) ? r(WS_RANDOM_NAMES) : draft.name };
    wsSlot = 0; $('#ws-name').value = draft.name; redraw();
  };
  $('#ws-save', box).onclick = async () => {
    draft.name = ($('#ws-name').value.trim().replace(/\s+/g, ' ') || 'Meine Schlange').slice(0, 14);
    current.progress.custom = JSON.parse(JSON.stringify(draft));
    current.progress.selectedSkin = 'custom';
    await P.save(current);
    audio.play('win');
    const m = openModal(`<div class="dialog celebrate"><h3>🎉 ${esc(draft.name)} ist fertig!</h3>
      <canvas width="300" height="150" data-skin="custom" class="big-prev"></canvas>
      <p>Deine eigene Schlange ist gespeichert und ausgewählt. Du kannst sie jederzeit in der Werkstatt ändern.</p>
      <div class="row"><button class="btn" data-x>Weiter basteln</button><button class="btn green" id="ws-play">▶ Losspielen</button></div></div>`);
    drawPreviews();
    $('[data-x]', m).onclick = closeModal;
    $('#ws-play', m).onclick = () => startGame(!!savedRound);
  };
}

// Animierte Schlangenvorschau (Shop, Meine Schlangen, Kauf-Dialog). Läuft nur, solange sie sichtbar ist.
let previewRaf = 0;
function drawPreviews() {
  cancelAnimationFrame(previewRaf);
  const items = $$('canvas[data-skin]').map((c) => [c, skinOf(c.dataset.skin)]);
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
let lastSetup = null; // letzte Auswahl im Start-Dialog (für "Nochmal")
const DIFF_TEXT = {
  sehrleicht: 'Gegner sind klein, langsam und jagen dich nie.',
  leicht: 'Gegner sind meist kleiner und selten frech.',
  normal: 'Ein fairer Kampf.',
  schwer: 'Große, schnelle Gegner, die dich jagen!',
};

function guestProfile() {
  const g = P.normalize({ id: 'guest', name: 'Gast', avatar: AVATARS[AVATARS.length - 1] });
  g.isGuest = true;
  return g;
}

// Start-Dialog: Wie viele Spieler? Mitspieler? Schwierigkeit? Welt?
function openSetup() {
  const others = profiles.filter((p) => p.id !== current.id);
  // Spieleranzahl/Mitspieler merken wir pro Profil; Schwierigkeit und Welt stehen im Profil selbst
  const st = lastSetup?.owner === current.id ? { ...lastSetup } : { players: 1, partner: null };
  st.difficulty = current.settings.difficulty;
  st.world = playableWorld().id;
  if (st.partner !== 'guest' && !others.some((p) => p.id === st.partner)) st.partner = others[0]?.id || 'guest';
  const worlds = WORLDS.filter((w) => isOpen(w));
  const html = () => `
    <div class="dialog wide setup"><h3>Neue Runde</h3>
      <h4>Wer spielt?</h4>
      <div class="choices two-col">
        <button data-pl="1" class="${st.players === 1 ? 'sel' : ''}"><span>${esc(current.avatar)}</span><b>Allein</b><small>Werde die längste Schlange</small></button>
        <button data-pl="2" class="${st.players === 2 ? 'sel' : ''}"><span>👥</span><b>Zu zweit</b><small>Im Team auf einem iPad</small></button>
      </div>
      ${st.players === 2 ? `<h4>Mitspieler</h4>
      <div class="mates">${others.map((p) => `<button data-mate="${esc(p.id)}" class="${st.partner === p.id ? 'sel' : ''}">${avatarHtml(p, 'small')}<b>${esc(p.name)}</b></button>`).join('')}
        <button data-mate="guest" class="${st.partner === 'guest' ? 'sel' : ''}"><span class="avatar small" style="--c:#b8c4d0">🙂</span><b>Gast</b></button></div>
      <p class="note">Ihr spielt zusammen gegen die Computer-Schlangen – jeder auf seiner Bildschirmhälfte. Eine Runde dauert ${COOP_TIME / 60} Minuten.
        Wer zusammenstößt, ist nach 3 Sekunden wieder da. ${st.partner === 'guest' ? 'Ein Gast sammelt nichts für ein Profil.' : 'Jeder bekommt seine Edelsteine aufs eigene Profil.'}</p>` : ''}
      <h4>Wie stark sind die Gegner?</h4>
      <div class="choices diffs">${Object.entries(DIFFICULTY).map(([k, d]) => `
        <button data-diff="${k}" class="${st.difficulty === k ? 'sel' : ''}"><span>${d.icon}</span><b>${d.name}</b><small>${DIFF_TEXT[k]}</small></button>`).join('')}</div>
      <h4>Welt</h4>
      <div class="seg">${worlds.map((w) => `<button data-w="${w.id}" class="${st.world === w.id ? 'sel' : ''}">${esc(w.name)}</button>`).join('')}</div>
      <div class="row"><button class="btn" data-x>Zurück</button><button class="btn green" id="su-go">▶ Los geht’s!</button></div>
    </div>`;
  const m = openModal(html());
  const bind = () => {
    const upd = (fn) => (e) => { fn(e.currentTarget.dataset); audio.play('click'); openModal(html()); bind(); };
    $$('[data-pl]', m).forEach((b) => b.onclick = upd((d) => (st.players = +d.pl)));
    $$('[data-mate]', m).forEach((b) => b.onclick = upd((d) => (st.partner = d.mate)));
    $$('[data-diff]', m).forEach((b) => b.onclick = upd((d) => (st.difficulty = d.diff)));
    $$('[data-w]', m).forEach((b) => b.onclick = upd((d) => (st.world = d.w)));
    $('[data-x]', m).onclick = closeModal;
    $('#su-go', m).onclick = () => {
      lastSetup = { ...st, owner: current.id };
      current.settings.difficulty = st.difficulty;
      current.progress.selectedWorld = st.world;
      startGame(false, st);
    };
  };
  bind();
}

const statEls = (i) => {
  const r = $(`#hs-${i}`);
  return { score: $('[data-s=score]', r), length: $('[data-s=length]', r), gems: $('[data-s=gems]', r), pow: $('[data-s=pow]', r) };
};

// resume = gespeicherte Runde fortsetzen; setup = Auswahl aus dem Start-Dialog
async function startGame(resume = false, setup = null) {
  if (!current || starting) return;
  if (!(resume && savedRound) && !setup) { openSetup(); return; }
  starting = true;
  try {
    audio.unlock();
    applySound();
    if (!gameModule) gameModule = await import('./game/game.js');
    const snap = resume && savedRound ? savedRound : null;
    if (!snap && savedRound) {
      // Eine neue Runde ersetzt die gespeicherte: deren Ergebnis wird jetzt gutgeschrieben.
      creditRound(current, savedRound.stats, false);
      await P.saveWithRound(current, null);
    }
    savedRound = null;
    if (snap) setup = { players: 1, difficulty: DIFFICULTY[snap.difficulty] ? snap.difficulty : current.settings.difficulty, world: snap.world };
    const multi = setup.players === 2;
    const mate = multi ? (profiles.find((p) => p.id === setup.partner && p.id !== current.id) || guestProfile()) : null;
    const members = mate ? [current, mate] : [current];
    let world = worldById(setup.world || current.progress.selectedWorld);
    if (!snap && !isOpen(world)) world = WORLDS[0];
    closeModal();
    show('game');
    const hud = $('#s-game .hud');
    hud.classList.toggle('two', multi);
    hud.classList.toggle('left-boost', !multi && current.settings.boostSide === 'left');
    $('#hs-1').hidden = !multi; $('#btn-boost2').hidden = !multi; $('#h-timer').hidden = !multi; $('#h-finale').hidden = true;
    round = {
      finalized: false, multi, setup,
      members: members.map((p, i) => ({
        profile: p, prevBest: i === 0 && snap ? Math.min(+snap.prevBest || 0, p.progress.highscore) : p.progress.highscore,
        // Startlevel + bisherige Belohnungen überleben das Unterbrechen einer Runde (für die Belohnungsseite)
        startLevel: i === 0 && snap ? Math.max(1, Math.min(p.progress.level, Math.floor(+snap.startLevel) || p.progress.level)) : p.progress.level,
        earned: i === 0 && snap ? cleanEarned(snap.earned) : [],
      })),
    };
    for (const p of members) if (!p.isGuest && !p.progress.worldsPlayed.includes(world.id)) p.progress.worldsPlayed.push(world.id);
    const skins = members.map((p) => skinOf(p.progress.selectedSkin, p));
    // Gleiche Schlange bei beiden? Dann bekommt Spieler 2 für diese Runde andere Farben, damit man sich unterscheiden kann.
    if (mate && (mate.isGuest || skins[1].id === skins[0].id)) skins[1] = skinById(skins[0].id === 'ocean' ? 'berry' : 'ocean');
    game = new gameModule.Game({
      canvas: $('#game'),
      hud: { root: hud, stats: [statEls(0), statEls(1)], board: $('#h-board'), mini: $('#h-mini'), boosts: [$('#btn-boost'), $('#btn-boost2')], timer: $('#h-timer'), finale: $('#h-finale') },
      players: members.map((p, i) => ({ profile: p, skin: skins[i] })),
      world,
      settings: current.settings,
      difficulty: setup.difficulty,
      timeLimit: COOP_TIME,
      audio,
      music,
      onGem: (pi) => {
        members[pi].progress.gems++;
        if (performance.now() - lastGemSave > 1500) { lastGemSave = performance.now(); saveLive(); }
      },
      onProgress: () => saveLive(),
      onTick: () => liveCheck(),
      onFinale: () => saveLive(),
      onEnd: (res) => { finishRound(); if (res.completed) showReward(res); else showGameOver(res); },
    });
    game.start(snap);
    saveLive();
  } finally {
    starting = false;
  }
}

// Erfolge und Tagesziele schon während der Runde prüfen (alle 0,25 s, sehr günstig)
function liveCheck() {
  if (!game || !round || round.finalized) return;
  round.members.forEach((m, i) => {
    if (m.profile.isGuest) return;
    const got = A.check(m.profile, game.pstats[i]);
    if (!got.length) return;
    m.earned.push(...got);
    got.forEach((g, k) => game.notify(i, `${g.icon} ${g.name} +${g.gems} 💎`, '#ffe14d', k));
    audio.play('win');
    if (round.multi) P.save(m.profile); else saveLive();
  });
}

// Rundenergebnis dem dauerhaften Fortschritt gutschreiben.
function creditRound(p, st, coop) {
  const pr = p.progress;
  const bonus = Math.floor((+st.score || 0) / 50);
  pr.gems += bonus;
  pr.gamesPlayed++;
  pr.totalFood += Math.round(+st.food || 0);
  pr.totalKills += +st.kills || 0;
  pr.totalGems += +st.gems || 0;
  pr.xp += Math.round(+st.score || 0);
  pr.powerups += +st.powerups || 0;
  pr.playSeconds += Math.round(+st.seconds || 0);
  pr.highscore = Math.max(pr.highscore, +st.score || 0);
  pr.bestLength = Math.max(pr.bestLength, +st.maxLength || 0);
  if (coop) pr.coopRounds++;
  A.commitDaily(p, st);
  return { bonus, earned: A.check(p) };
}

function bumpRecords(p, st) {
  const pr = p.progress;
  pr.highscore = Math.max(pr.highscore, st.score);
  pr.bestLength = Math.max(pr.bestLength, st.maxLength);
}

function liveSnapshot() {
  const snap = game.snapshot();
  if (snap) {
    const m = round.members[0];
    snap.prevBest = m.prevBest;
    snap.startLevel = m.startLevel;
    snap.earned = m.earned.slice(-30).map((g) => ({ kind: g.kind, icon: g.icon, name: g.name, text: g.text, gems: g.gems, skin: g.skin ? g.skin.id : null }));
  }
  return snap;
}

// Zwischenspeichern: Profil + Rundenstand in einem Schritt.
// Läuft alle 10 s, beim Einsammeln von Edelsteinen und sobald die App in den Hintergrund geht.
// Zwei-Spieler-Runden werden nicht fortgesetzt – gesammelte Edelsteine und Erfolge bleiben aber gespeichert.
function saveLive() {
  if (!current) return;
  if (!game || !round || round.finalized) return P.save(current);
  if (game.over) { finishRound(); return; }
  round.members.forEach((m, i) => { if (!m.profile.isGuest) bumpRecords(m.profile, game.pstats[i]); });
  if (round.multi) { round.members.forEach((m) => { if (!m.profile.isGuest) P.save(m.profile); }); return; }
  return P.saveWithRound(current, liveSnapshot());
}

function finishRound() {
  if (!round || round.finalized || !game) return;
  round.finalized = true;
  round.completed = game.completed;
  round.world = game.world;
  round.members.forEach((m, i) => {
    const st = game.pstats[i];
    m.bonus = Math.floor(st.score / 50);
    m.finishGems = 0;
    if (m.profile.isGuest) return;
    m.newBest = st.score > m.prevBest && st.score > 0;
    if (round.completed) {
      // Ziel erreicht (Maximallänge): Zähler + Extra-Edelsteine für jeden im Team
      m.profile.progress.roundsCompleted++;
      m.profile.progress.gems += GAME.finishGems;
      m.finishGems = GAME.finishGems;
    }
    const r = creditRound(m.profile, st, round.multi);
    m.earned.push(...r.earned);
    if (round.multi) P.save(m.profile); else P.saveWithRound(m.profile, null);
  });
}

// Zurück ins Menü: Eine laufende Ein-Spieler-Runde bleibt gespeichert und kann fortgesetzt werden.
function leaveGame() {
  if (game) {
    if (!round.multi && !game.over && !round.finalized) {
      bumpRecords(current, game.stats);
      savedRound = liveSnapshot();
      P.saveWithRound(current, savedRound);
    } else finishRound();
    game.destroy(); game = null;
  }
  closeModal();
  renderMenu();
  show('menu');
}

function again() { const s = round?.setup; game?.destroy(); game = null; startGame(false, s); }

function showGameOver(res) {
  if (round.multi) return showTeamResult(res);
  const st = res.players[0], me = round.members[0];
  const who = res.killerName;
  const m = openModal(`
    <div class="dialog">
      <h3>${st.score >= 100 ? 'Super gespielt!' : 'Gut gemacht!'}</h3>
      <p>${who ? `Die größere Schlange <b>${esc(who)}</b> hat deinen Kopf erwischt.` : 'Deine Runde ist vorbei.'}</p>
      <div class="big-score">${st.score}</div><small>Punkte</small><br>
      ${me.newBest ? '<span class="newbest">⭐ Neuer Rekord! ⭐</span>' : ''}
      <div class="res-grid">
        <div><b>${st.maxLength}</b><small>Länge</small></div>
        <div><b>${st.kills}</b><small>Schlangen gefuttert</small></div>
        <div><b>+${st.gems + me.bonus}</b><small>💎 Edelsteine</small></div>
      </div>
      ${earnedHtml(me.earned)}
      <div class="row"><button class="btn" id="go-menu">Menü</button><button class="btn green" id="go-again">▶ Nochmal</button></div>
    </div>`);
  if (me.newBest || me.earned.length) audio.play('win');
  $('#go-again', m).onclick = again;
  $('#go-menu', m).onclick = leaveGame;
}

// ---------- Belohnungsseite: Runde geschafft (Maximallänge erreicht) ----------
// Das Spiel ist schon gespeichert und beendet – wir sind zurück im Menü, darüber liegt die Belohnung.
// Belohnungsliste aus einem gespeicherten Rundenstand prüfen (nur einfache Werte)
function cleanEarned(list) {
  if (!Array.isArray(list)) return [];
  const str = (v) => String(v ?? '').slice(0, 80);
  return list.slice(0, 30).filter((g) => g && typeof g === 'object').map((g) => ({
    kind: str(g.kind), icon: str(g.icon).slice(0, 8), name: str(g.name), text: str(g.text),
    gems: Math.max(0, Math.min(500, Math.floor(+g.gems) || 0)), skin: SKINS.find((k) => k.id === g.skin) || null,
  }));
}
// Was ist in dieser Runde neu dazugekommen? Level-Freischaltungen über den Levelbereich, Belohnungs-Schlangen aus den Erfolgen.
function rewardUnlocks(mb) {
  const from = mb.startLevel || mb.profile.progress.level, to = mb.profile.progress.level;
  const inRange = (l) => l > from && l <= to;
  const worlds = WORLDS.filter((w) => !w.when && inRange(w.level || 1));
  const skins = SKINS.filter((k) => k.level && inRange(k.level));
  for (const g of mb.earned) if (g.skin && !skins.includes(g.skin)) skins.push(g.skin);
  return { worlds, skins, workshop: inRange(CUSTOM.level) };
}
function unlocksHtml(u) {
  if (!u.worlds.length && !u.skins.length && !u.workshop) return '';
  return `<h4 class="rw-h">🎉 Neu freigeschaltet</h4><div class="unlocks">
    ${u.worlds.map((w) => `<div class="unl"><canvas width="360" height="180" data-wprev="${w.id}"></canvas><b>🌍 ${esc(w.name)}</b><small>${esc(w.continent || 'Neue Welt')}</small></div>`).join('')}
    ${u.skins.map((sk) => `<div class="unl"><canvas width="300" height="150" data-skin="${sk.id}"></canvas><b>🐍 ${esc(sk.name)}</b><small>Neue Schlange</small></div>`).join('')}
    ${u.workshop ? '<div class="unl"><span class="unl-ic">🛠️</span><b>Schlangen-Werkstatt</b><small>Baue deine eigene Schlange!</small></div>' : ''}
  </div>`;
}
function nextWorldHtml(p) {
  const next = WORLDS.filter((w) => !w.when && (w.level || 1) > p.progress.level).sort((a, b) => a.level - b.level)[0];
  return next ? `<p class="note">Nächste Welt: <b>${esc(next.name)}</b> ${next.continent ? `(${esc(next.continent)})` : ''} ab Level ${next.level}</p>`
    : '<p class="note">🌍 Du hast alle Welten freigeschaltet – Weltmeister!</p>';
}
function gemRows(st, mb) {
  const extra = mb.earned.reduce((a, g) => a + (g.gems || 0), 0);
  const rows = [['💎 Eingesammelt', st.gems], ['⭐ Rundenbonus (je 50 Punkte)', mb.bonus], ['🏆 Ziel-Bonus', mb.finishGems], ['🎖️ Erfolge, Ziele & Level', extra]];
  const sum = rows.reduce((a, r) => a + r[1], 0);
  return `<div class="gemrows">${rows.filter((r) => r[1] > 0).map(([t, n]) => `<div><span>${t}</span><b>+${n} 💎</b></div>`).join('')}
    <div class="sum"><span>Zusammen</span><b>+${sum} 💎</b></div></div>`;
}

function showReward(res) {
  // Spiel beenden, alles ist gespeichert → zurück ins Menü, Belohnung obendrauf
  game?.destroy(); game = null;
  renderMenu();
  show('menu');
  if (round.multi) return showTeamResult(res);
  const st = res.players[0], me = round.members[0], p = me.profile;
  const u = rewardUnlocks(me);
  const lvlUp = p.progress.level > me.startLevel;
  const m = openModal(`
    <div class="dialog wide reward">
      <div class="trophy">🏆</div>
      <h3>Level geschafft!</h3>
      <p>Du bist die <b>größte Schlange</b> in der Welt <b>${esc(round.world.name)}</b> geworden. Alles ist gespeichert ✔</p>
      <div class="big-score">${st.score}</div><small>Punkte (inkl. +${GAME.finishBonus} Riesen-Bonus)</small><br>
      ${me.newBest ? '<span class="newbest">⭐ Neuer Rekord! ⭐</span>' : ''}
      <div class="res-grid">
        <div><b>${st.maxLength}</b><small>Länge</small></div>
        <div><b>${st.kills}</b><small>Schlangen gefuttert</small></div>
        <div><b>${Math.round(st.seconds / 60)}</b><small>Minuten</small></div>
      </div>
      <h4 class="rw-h">💎 Deine Edelsteine</h4>${gemRows(st, me)}
      <h4 class="rw-h">${lvlUp ? `⬆️ Aufgestiegen auf Level ${p.progress.level}!` : '⭐ Dein Level'}</h4>${xpHtml(p)}
      ${unlocksHtml(u)}
      ${nextWorldHtml(p)}
      ${earnedHtml(me.earned)}
      <div class="row wrap">
        <button class="btn" id="rw-worlds">🌍 Welt wählen</button>
        <button class="btn" id="rw-snakes">🐍 Schlangen</button>
        <button class="btn" id="rw-menu">Menü</button>
        <button class="btn green" id="rw-new">▶ Neue Runde</button>
      </div>
    </div>`);
  audio.play('win');
  $$('canvas[data-wprev]', m).forEach((c) => drawWorldPreview(c, worldById(c.dataset.wprev)));
  drawPreviews();
  $('#rw-worlds', m).onclick = () => { closeModal(); openPage('worlds'); };
  $('#rw-snakes', m).onclick = () => { closeModal(); openPage('mysnakes'); };
  $('#rw-menu', m).onclick = () => { closeModal(); renderMenu(); };
  $('#rw-new', m).onclick = () => { closeModal(); openSetup(); };
}

function showTeamResult(res) {
  const team = res.players.reduce((a, p) => a + p.score, 0);
  const done = !!res.completed;
  const m = openModal(`
    <div class="dialog wide ${done ? 'reward' : ''}">
      ${done ? '<div class="trophy">🏆</div>' : ''}
      <h3>${done ? 'Level geschafft – zusammen!' : '🤝 Tolles Team!'}</h3>
      <p>${done ? `Ihr habt die volle Länge geschafft! Jeder bekommt <b>+${GAME.finishGems} 💎</b> Ziel-Bonus. ` : ''}Zusammen habt ihr <b>${team}</b> Punkte geschafft.</p>
      <div class="team">${round.members.map((mb, i) => {
        const st = res.players[i];
        return `<div class="tcol">${avatarHtml(mb.profile)}<b class="tn">${esc(mb.profile.name)}</b>
          <div class="big-score">${st.score}</div><small>Punkte</small>
          ${mb.newBest ? '<span class="newbest">⭐ Neuer Rekord!</span>' : ''}
          <div class="res-grid">
            <div><b>${st.maxLength}</b><small>Länge</small></div>
            <div><b>${st.kills}</b><small>gefuttert</small></div>
            <div><b>+${mb.profile.isGuest ? 0 : st.gems + mb.bonus + mb.finishGems}</b><small>💎</small></div>
          </div>
          ${mb.profile.isGuest ? '<small>Gäste sammeln nichts fürs Profil.</small>' : unlocksHtml(rewardUnlocks(mb)) + earnedHtml(mb.earned)}</div>`;
      }).join('')}</div>
      <div class="row"><button class="btn" id="go-menu">Menü</button><button class="btn green" id="go-again">▶ Nochmal</button></div>
    </div>`);
  audio.play('win');
  $$('canvas[data-wprev]', m).forEach((c) => drawWorldPreview(c, worldById(c.dataset.wprev)));
  drawPreviews();
  $('#go-again', m).onclick = again;
  $('#go-menu', m).onclick = leaveGame;
}

function showPause() {
  if (!game || game.over) return;
  game.pause();
  const multi = round.multi;
  const info = multi
    ? round.members.map((mb, i) => `${esc(mb.profile.name)}: <b>${game.pstats[i].score}</b>`).join(' · ')
    : `Punkte: <b>${game.stats.score}</b> · Länge: <b>${game.player.length}</b>`;
  const m = openModal(`
    <div class="dialog"><h3>Pause</h3><p>${info}</p>
      <div class="row" style="flex-direction:column;align-items:stretch">
        <button class="btn green" id="pz-go">▶ Weiterspielen</button>
        <button class="btn" id="pz-menu">${multi ? 'Runde beenden <small>(Edelsteine bleiben)</small>' : 'Zum Menü <small>(Runde bleibt gespeichert)</small>'}</button>
        <button class="btn" id="pz-new">↻ Neue Runde</button>
      </div></div>`);
  $('#pz-go', m).onclick = () => { closeModal(); game.resume(); };
  $('#pz-new', m).onclick = () => { finishRound(); again(); };
  $('#pz-menu', m).onclick = leaveGame;
}

// ---------- App: Offline-Modus, Updates, Installation (Phase 6) ----------
function installHtml() {
  if (standalone) {
    return `<div class="panel"><h3>✔ Du spielst als App</h3>
      <p>Snake Adventure ist auf deinem Home-Bildschirm installiert. Das Spiel ist komplett auf dem iPad gespeichert
         und funktioniert auch im Flugmodus oder ohne WLAN.</p>
      <p>Neue Versionen werden automatisch im Hintergrund geladen, wenn Internet da ist. Sie werden beim nächsten
         Start aktiv – oder sofort über den gelben Knopf „Neue Version“. Spielstände bleiben dabei erhalten.</p></div>
    <div class="panel"><h3>💾 Tipp</h3><p>Sichere ab und zu eure Spielstände als Datei (z. B. in iCloud Drive).
      Dann ist nichts verloren, falls das iPad einmal neu eingerichtet wird.</p>
      <button class="btn blue" data-page="backup">💾 Spielstände sichern</button></div>`;
  }
  return `<div class="panel"><h3>📲 So kommt das Spiel auf den Home-Bildschirm</h3>
    <p>Danach startet es wie eine richtige App: ohne Adressleiste, schneller und auch ohne Internet.</p>
    <div class="steps">
      <div><p><b>Erst die Spielstände mitnehmen:</b> Die App auf dem Home-Bildschirm hat ihren <b>eigenen Speicher</b>.
        Tippe hier auf den Knopf und wähle <b>„In Dateien sichern“</b>.<br><br>
        <button class="btn green" id="in-export">💾 Spielstände für die App sichern</button></p></div>
      <div><p>In Safari oben rechts auf <span class="share-ic">⬆︎</span> <b>Teilen</b> tippen.</p></div>
      <div><p>Nach unten scrollen und <b>„Zum Home-Bildschirm“</b> wählen, dann <b>„Hinzufügen“</b>.</p></div>
      <div><p>Das neue Symbol 🐍 auf dem Home-Bildschirm öffnen. Beim ersten Start <b>„📂 Spielstand laden“</b> tippen und die
        gesicherte Datei auswählen – fertig!</p></div>
    </div></div>
  <div class="panel"><h3>Warum als App?</h3>
    <p>• Startet sofort, auch ohne Internet (Auto, Urlaub, Flugmodus)</p>
    <p>• Mehr Platz zum Spielen – keine Adressleiste</p>
    <p>• Safari löscht Daten von Webseiten, die man 7 Tage nicht öffnet. Bei Apps auf dem Home-Bildschirm passiert das nicht.</p></div>`;
}
function bindInstall() { $('#in-export')?.addEventListener('click', () => exportProfiles(profiles)); }

async function setupSW() {
  if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
  try { swReg = await navigator.serviceWorker.register('./sw.js'); }
  catch (e) { console.warn('Offline-Modus hier nicht verfügbar:', e.message); return; }
  const ready = () => {
    if (!navigator.serviceWorker.controller) return; // allererste Installation: nichts zu aktualisieren
    updateReady = true;
    // Gleich beim Start (noch keine Runde begonnen): neue Version sofort aktivieren – einmal pro Sitzung
    if (!game && !round && !sessionStorage.getItem('sa-updated')) { sessionStorage.setItem('sa-updated', '1'); applyUpdate(); return; }
    if (!$('#s-game').classList.contains('on')) $('#upd').hidden = false;
  };
  if (swReg.waiting) ready();
  swReg.addEventListener('updatefound', () => {
    const nw = swReg.installing;
    nw?.addEventListener('statechange', () => { if (nw.state === 'installed') ready(); });
  });
  // Nur neu laden, wenn wir selbst das Update ausgelöst haben (nicht bei der allerersten Installation)
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (updating === 1) { updating = 2; location.reload(); } });
}

// Neue Version aktivieren: erst speichern, dann neu laden. Mitten in einer Runde wird das nie automatisch gemacht.
async function applyUpdate() {
  if (!swReg?.waiting) return;
  try { if (game && round && !round.finalized) leaveGame(); await saveLive(); } catch { /* weiter */ }
  updating = 1;
  swReg.waiting.postMessage('SKIP_WAITING');
}

$('#upd').onclick = applyUpdate;
document.addEventListener('visibilitychange', () => { if (!document.hidden) swReg?.update().catch(() => {}); });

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
