// Einstieg: Startbildschirm, Profile, Menüs und Rundenverwaltung.
// Die Spiel-Engine wird erst beim Tippen auf "Spielen" nachgeladen – so startet die App schneller.
import * as store from './storage.js';
import * as P from './profiles.js';
import { AVATARS, AVATAR_COLORS, SKINS, WORLDS, skinById, worldById, VERSION } from './config.js';
import { Audio } from './audio.js';
import { ball } from './game/sprites.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MAX_PROFILES = 8;

const audio = new Audio();
let profiles = [];
let current = null;
let game = null;
let round = null;
let gameModule = null;

// ---------- Start ----------
async function boot() {
  const t0 = performance.now();
  cloneLogos();
  await store.init();
  profiles = await P.loadAll();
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
  audio.enabled = current.settings.sound;
  audio.play('click');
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
        ${profiles.length || !isNew ? '<button class="btn" data-x>Abbrechen</button>' : ''}
        <button class="btn green" id="pf-ok">${isNew ? 'Los geht’s!' : 'Speichern'}</button>
      </div>
    </div>`);
  const pickGroup = (id, set) => $$(`#${id} button`, m).forEach((b) => b.onclick = () => {
    $$(`#${id} button`, m).forEach((x) => x.classList.toggle('sel', x === b)); set(b.dataset.v); audio.play('click');
  });
  pickGroup('pf-av', (v) => (avatar = v));
  pickGroup('pf-col', (v) => (color = v));
  $('[data-x]', m)?.addEventListener('click', closeModal);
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
    await P.remove(p.id);
    profiles = profiles.filter((x) => x.id !== p.id);
    if (current?.id === p.id) current = null;
    closeModal();
    renderProfiles();
    if (!current) show('profiles'); else openPage('manage');
  };
}

// ---------- Hauptmenü ----------
const TILES = [
  { id: 'profiles', ic: '👥', t: 'Spieler wechseln', c: '#3a86ff' },
  { id: 'manage', ic: '🛠️', t: 'Profile verwalten', c: '#14b8a6' },
  { id: 'shop', ic: '🛒', t: 'Schlangen-Shop', c: '#ff9f1c', soon: 'Phase 3' },
  { id: 'mysnakes', ic: '🐍', t: 'Meine Schlangen', c: '#2fb84f' },
  { id: 'worlds', ic: '🌍', t: 'Welten', c: '#8e6cff', soon: 'mehr bald' },
  { id: 'rewards', ic: '🎁', t: 'Belohnungen', c: '#f0569e' },
  { id: 'achievements', ic: '🏆', t: 'Erfolge', c: '#e8a400', soon: 'Phase 5' },
  { id: 'settings', ic: '⚙️', t: 'Einstellungen', c: '#5c6cfa' },
];

function renderMenu() {
  const p = current;
  $('#m-avatar').outerHTML = `<span class="avatar" id="m-avatar" style="--c:${esc(p.color)}">${esc(p.avatar)}</span>`;
  $('#m-name').textContent = p.name;
  $('#m-gems').textContent = p.progress.gems;
  $('#m-best').textContent = p.progress.highscore ? `Dein Rekord: ${p.progress.highscore} Punkte` : 'Friss Kugeln und werde die längste Schlange!';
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
  shop: { title: 'Schlangen-Shop', html: shopHtml },
  mysnakes: { title: 'Meine Schlangen', html: mySnakesHtml, bind: bindMySnakes },
  worlds: { title: 'Welten', html: worldsHtml },
  rewards: { title: 'Belohnungen', html: rewardsHtml },
  achievements: { title: 'Erfolge', html: achievementsHtml },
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
  <p class="note">Version ${VERSION} · Speicher: ${store.storageMode() === 'indexeddb' ? 'IndexedDB (dauerhaft)' : store.storageMode() === 'localstorage' ? 'lokaler Speicher' : 'nur vorübergehend – diese Vorschau erlaubt kein dauerhaftes Speichern'}</p>`;
}

function bindSettings() {
  $$('#page-body [data-k]').forEach((b) => b.onclick = () => {
    const k = b.dataset.k, raw = b.dataset.v;
    current.settings[k] = raw === 'true' ? true : raw === 'false' ? false : raw;
    audio.enabled = current.settings.sound;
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

function shopHtml() {
  const pr = current.progress;
  return `<p class="note">Der Shop öffnet in Phase 3. Sammle schon jetzt Edelsteine – sie bleiben in deinem Profil gespeichert!</p>
  <div class="cards">${SKINS.map((s) => snakeCard(s,
    pr.unlockedSkins.includes(s.id) ? '<span class="tag ok">Freigeschaltet</span>' : `<span class="tag">💎 ${s.price}</span>`,
    pr.unlockedSkins.includes(s.id) ? '' : 'locked')).join('')}</div>`;
}

function mySnakesHtml() {
  const pr = current.progress;
  return `<div class="cards">${SKINS.filter((s) => pr.unlockedSkins.includes(s.id)).map((s) => snakeCard(s,
    s.id === pr.selectedSkin ? '<span class="tag ok">Ausgewählt</span>' : '<span class="tag">Antippen zum Wählen</span>',
    s.id === pr.selectedSkin ? 'sel' : '')).join('')}</div>
  <p class="note" style="margin-top:16px">Neue Schlangen kannst du bald im Shop mit Edelsteinen freischalten.</p>`;
}

function bindMySnakes() {
  $$('[data-skin-card]').forEach((c) => c.onclick = () => {
    current.progress.selectedSkin = c.dataset.skinCard; P.save(current); audio.play('click'); openPage('mysnakes');
  });
}

const WORLD_LOOK = {
  meadow: 'linear-gradient(135deg,#7fd45c,#3fae45)', halloween: 'linear-gradient(135deg,#ff8a1f,#45305c)',
  xmas: 'linear-gradient(135deg,#9fdcff,#e8343b)', easter: 'linear-gradient(135deg,#ffb3d9,#b3e6ff)',
};
function worldsHtml() {
  return `<div class="cards">${WORLDS.map((w) => `
    <div class="world-card ${w.id === current.progress.selectedWorld ? 'sel' : ''}" style="background:${WORLD_LOOK[w.id]}">
      ${esc(w.name)}<small>${w.available ? (w.id === current.progress.selectedWorld ? 'Ausgewählt' : 'Verfügbar') : 'Kommt bald'}</small>
    </div>`).join('')}</div>`;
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
    <p>Bald dazu: tägliche Ziele und Herausforderungen.</p></div>
  <div class="panel"><h3>Deine Statistik</h3>${statsHtml()}</div>`;
}

function achievementsHtml() {
  return `<p class="note">Erfolge mit Abzeichen kommen in Phase 5. Deine bisherigen Leistungen werden schon gezählt.</p>
  <div class="panel">${statsHtml()}</div>`;
}

// Kleine Schlangenvorschau für Karten
function drawPreviews() {
  $$('canvas[data-skin]').forEach((c) => {
    const skin = skinById(c.dataset.skin), x = c.getContext('2d');
    x.clearRect(0, 0, c.width, c.height);
    const n = 16, r = 17;
    const pts = [];
    for (let i = 0; i < n; i++) { const t = i / (n - 1); pts.push([40 + t * 210, 78 + Math.sin(t * 5.2) * 30]); }
    for (let i = 0; i < n; i++) {
      const [px, py] = pts[i];
      const k = i / n, sz = r * 2 * (k < 0.3 ? 0.6 + k * 1.33 : 1);
      x.drawImage(ball(skin.colors[Math.floor((n - 1 - i) / skin.stripe) % skin.colors.length]), px - sz / 2, py - sz / 2, sz, sz);
    }
    const [hx, hy] = pts[n - 1];
    for (const s of [-1, 1]) {
      x.fillStyle = '#fff'; x.beginPath(); x.arc(hx + 6, hy + s * 7, 6.5, 0, 7); x.fill();
      x.fillStyle = '#1d1d2b'; x.beginPath(); x.arc(hx + 8, hy + s * 7, 3.3, 0, 7); x.fill();
    }
  });
}

// ---------- Dialoge ----------
function openModal(html) {
  const m = $('#modal');
  m.innerHTML = html;
  m.hidden = false;
  return m;
}
function closeModal() { const m = $('#modal'); m.hidden = true; m.innerHTML = ''; }

// ---------- Spielrunde ----------
async function startGame() {
  if (!current) return;
  audio.unlock();
  audio.enabled = current.settings.sound;
  if (!gameModule) gameModule = await import('./game/game.js');
  closeModal();
  show('game');
  const hud = $('#s-game .hud');
  hud.classList.toggle('left-boost', current.settings.boostSide === 'left');
  const pr = current.progress;
  round = { finalized: false, prevBest: pr.highscore };
  game = new gameModule.Game({
    canvas: $('#game'),
    hud: { score: $('#h-score'), length: $('#h-length'), gems: $('#h-gems'), board: $('#h-board'), mini: $('#h-mini'), boost: $('#btn-boost') },
    profile: current,
    skin: skinById(pr.selectedSkin),
    world: worldById(pr.selectedWorld),
    settings: current.settings,
    audio,
    onGem: () => { pr.gems++; },
    onProgress: (st) => commitLive(st),
    onEnd: (st) => { finishRound(st); showGameOver(st); },
  });
  game.start();
}

// Zwischenspeichern während der Runde: Edelsteine und Rekorde gehen nie verloren.
function commitLive(st) {
  if (!current) return;
  const pr = current.progress;
  pr.highscore = Math.max(pr.highscore, st.score);
  pr.bestLength = Math.max(pr.bestLength, st.maxLength);
  return P.save(current);
}

function finishRound(st) {
  if (!round || round.finalized) return;
  round.finalized = true;
  const pr = current.progress;
  round.bonus = Math.floor(st.score / 50);
  pr.gems += round.bonus;
  pr.gamesPlayed++;
  pr.totalFood += st.food;
  pr.totalKills += st.kills;
  pr.playSeconds += Math.round(st.seconds);
  round.newBest = st.score > round.prevBest && st.score > 0;
  commitLive(st);
}

function leaveGame() {
  if (game) { finishRound(game.stats); game.destroy(); game = null; }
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
  $('#go-again', m).onclick = () => { game?.destroy(); game = null; startGame(); };
  $('#go-menu', m).onclick = leaveGame;
}

function showPause() {
  if (!game || game.over) return;
  game.pause();
  const m = openModal(`
    <div class="dialog"><h3>Pause</h3><p>Punkte: <b>${game.stats.score}</b> · Länge: <b>${game.player.length}</b></p>
      <div class="row" style="flex-direction:column;align-items:stretch">
        <button class="btn green" id="pz-go">▶ Weiterspielen</button>
        <button class="btn" id="pz-new">↻ Neue Runde</button>
        <button class="btn" id="pz-menu">Zum Menü</button>
      </div></div>`);
  $('#pz-go', m).onclick = () => { closeModal(); game.resume(); };
  $('#pz-new', m).onclick = () => { finishRound(game.stats); game.destroy(); game = null; startGame(); };
  $('#pz-menu', m).onclick = leaveGame;
}

// ---------- Globale Ereignisse ----------
$('#btn-play').onclick = startGame;
$('#btn-pause').onclick = showPause;
document.addEventListener('click', (e) => {
  const go = e.target.closest('[data-go]');
  if (!go) return;
  audio.play('click');
  if (go.dataset.go === 'profiles') { renderProfiles(current?.id); show('profiles'); }
  if (go.dataset.go === 'menu') { renderMenu(); show('menu'); }
});
document.addEventListener('pointerdown', () => audio.unlock(), { passive: true });
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault());
window.addEventListener('keydown', (e) => { if ((e.code === 'Escape' || e.code === 'KeyP') && game && game.running) showPause(); });

// App geht in den Hintergrund (Home-Taste, Hülle zu): sofort pausieren und speichern
document.addEventListener('visibilitychange', () => {
  if (document.hidden && game) {
    if (game.running && !game.over) showPause();
    commitLive(game.stats);
  } else if (document.hidden && current) P.save(current);
});
window.addEventListener('pagehide', () => { if (game) commitLive(game.stats); });

boot().catch((e) => {
  console.error(e);
  $('#splash')?.classList.add('out');
  show('profiles');
});

// Test-Zugang (nur zum Ausprobieren in der Entwicklerkonsole)
window.__snake = { get game() { return game; }, get profile() { return current; } };
