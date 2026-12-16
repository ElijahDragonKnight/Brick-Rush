import { CIRCUITS, DIFFICULTIES, SURFACES, HINTS, PACE_BENCHMARK, clamp, sectorName, SKINS, UPGRADES, MAX_UPGRADE, MARS_STUDS_REQUIRED } from './course.js';
import { Race, FIXED_STEP } from './physics.js';
import { StageView } from './scene.js';

const abort = new AbortController();
const { signal } = abort;
let stopped = false;
const byId = id => document.getElementById(id);
const game = byId('game');
const menu = byId('menu');
const hud = byId('hud');
const panel = byId('panel');
const timer = byId('timer');
const countdown = byId('countdown');
const play = byId('play');
const panelPrimary = byId('panel-primary');
const panelRetry = byId('panel-retry');
const panelHome = byId('panel-home');
const victoryConfetti = byId('victory-confetti');

const paths = {
  run: '<circle cx="17" cy="4.5" r="2"/><path d="m12 21 3-6-4-2 2-5 4 4 4-1M3 17h5l3-4m-5-2 3-3h4"/>',
  bike: '<circle cx="5" cy="17" r="3"/><circle cx="19" cy="17" r="3"/><path d="m5 17 5-8 4 8H5m14 0-4-11h3M7 9h4"/>',
  truck: '<path d="M2 15V9h11l3 4h4l2 3v2H2zM9 9V6h6l3 7M3 12h8"/><circle cx="6" cy="18" r="3" fill="currentColor"/><circle cx="18" cy="18" r="3" fill="currentColor"/>',
  plane: '<path d="M22 2 15 22l-4-9-9-4 20-7ZM11 13 22 2"/>',
  boat: '<path d="m2 12 3 5h12l5-5-9-2-2-4H7v4l-5 2Zm0 8c2-2 4 2 6 0s4 2 6 0 4 2 6 0"/>' ,
  swim: '<circle cx="16" cy="6" r="2.2"/><path d="m3 13 6-4 5 4m-5-4 3-4M2 17c2 0 3-2 5-2s3 2 5 2 3-2 5-2 3 2 5 2M2 21c2 0 3-2 5-2s3 2 5 2 3-2 5-2 3 2 5 2"/>',
  play: '<path d="m8 5 12 7-12 7z" fill="currentColor" stroke-width="1"/>',
  lock: '<rect x="6" y="10" width="12" height="11" rx="2"/><path d="M9 10V7a3 3 0 0 1 6 0v3"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  pause: '<path d="M9 5v14m6-14v14" stroke-width="3"/>',
  sound: '<path d="M4 10v4h4l5 4V6L8 10zm12-1c2 2 2 4 0 6m3-9c3 3 3 9 0 12"/>',
  mute: '<path d="M4 10v4h4l5 4V6L8 10zm13 0 5 5m0-5-5 5"/>',
  full: '<path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/>',
  shrink: '<path d="M4 9h5V4m11 5h-5V4M9 20v-5H4m11 5v-5h5"/>',
  flag: '<path d="M5 21V4m0 0c5-4 9 4 15 0v11c-6 4-10-4-15 0"/>',
  time: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  bolt: '<path d="m13 2-8 12h6l-1 8 9-12h-6l1-8z"/>',
  jump: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  duck: '<path d="M12 5v14m-6-6 6 6 6-6"/>',
  dodge: '<path d="M3 12h18M8 7l-5 5 5 5m8-10 5 5-5 5"/>',
  wildlife: '<path d="M7 17c1-3 2-5 5-5s4 2 5 5c.7 2-1 3-2.5 2.5L12 18l-2.5 1.5C8 20 6.3 19 7 17Z"/><circle cx="5" cy="10" r="1.6"/><circle cx="9" cy="6.5" r="1.7"/><circle cx="15" cy="6.5" r="1.7"/><circle cx="19" cy="10" r="1.6"/>',
  medal: '<circle cx="12" cy="15" r="5"/><path d="M9 11 5 3h5l3 7m2 1 4-8h-5l-2 5"/>',
  trophy: '<path d="M7 4h10v5a5 5 0 0 1-10 0V4Zm0 2H4v2a4 4 0 0 0 4 4m9-6h3v2a4 4 0 0 1-4 4m-4 2v4m-4 2h8m-7-2h6"/>'
};
const icon = name => '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">' + paths[name] + '</svg>';
const stageNumber = index => String(index + 1).padStart(2, '0');
const SAVE_KEY = 'brick-rush.circuit.v2';
const distanceFormatter = new Intl.NumberFormat('en-AU');

function emptyProgress() {
  return { current: 0, unlocked: 0, started: false, cleared: [], records: {} };
}

function normalizeProgress(profile, migrate = false) {
  if (!profile) return emptyProgress();
  const limit = CIRCUITS.medium.length - 1;
  let unlocked = clamp(Number.isInteger(profile.unlocked) ? profile.unlocked : 0, 0, limit);
  let current = clamp(Number.isInteger(profile.current) ? profile.current : 0, 0, unlocked);
  const cleared = new Set(Array.isArray(profile.cleared) ? profile.cleared.filter(index =>
    Number.isInteger(index) && index >= 0 && index <= limit) : []);
  const records = {};
  for (let index = 0; index <= limit; index++) {
    const item = profile.records?.[index];
    if (index < unlocked || item) cleared.add(index);
    if (!migrate && item && Number.isFinite(item.time) && item.time > 0 && Number.isInteger(item.studs)) {
      records[index] = { time: item.time, studs: item.studs };
    }
  }
  // Open the next stage for players who finished an earlier edition of the circuit.
  for (const previousFinal of [6, 8]) {
    if (unlocked === previousFinal && cleared.has(previousFinal)) {
      unlocked = previousFinal + 1;
      if (current === previousFinal) current = unlocked;
    }
  }
  return { current, unlocked, started: !!profile.started, cleared: [...cleared], records };
}

function readSave() {
  const blank = { difficulty: 'medium', world: 1, muted: false, wallet: 0, earned: 0, owned: ['classic'], equipped: 'classic',
    upgrades: {}, profiles: {} };
  for (const key of Object.keys(CIRCUITS)) blank.profiles[key] = emptyProgress();
  for (const item of UPGRADES) blank.upgrades[item.id] = 0;
  try {
    const data = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (data) {
      blank.difficulty = Object.hasOwn(DIFFICULTIES, data.difficulty) ? data.difficulty : 'medium';
      for (const key of Object.keys(CIRCUITS)) blank.profiles[key] = normalizeProgress(data.profiles?.[key]);
      blank.muted = !!data.muted;
      blank.world = data.world === 2 ? 2 : 1;
      blank.wallet = Math.max(0, Math.floor(Number(data.wallet) || 0));
      blank.earned = Math.max(0, Math.floor(Number(data.earned) || 0));
      const skinIds = SKINS.map(skin => skin.id);
      blank.owned = ['classic', ...(Array.isArray(data.owned) ? data.owned.filter(id => skinIds.includes(id) && id !== 'classic') : [])];
      blank.equipped = blank.owned.includes(data.equipped) ? data.equipped : 'classic';
      for (const item of UPGRADES) blank.upgrades[item.id] = clamp(Math.floor(Number(data.upgrades?.[item.id]) || 0), 0, MAX_UPGRADE);
      return blank;
    }
    const legacy = JSON.parse(localStorage.getItem('brick-rush.circuit.v1'));
    if (legacy) {
      blank.profiles.medium = normalizeProgress(legacy, true);
      blank.muted = !!legacy.muted;
    }
  } catch {}
  return blank;
}

const save = readSave();
const profileKey = () => (save.world === 2 ? 'mars-' : '') + save.difficulty;
const marsUnlocked = () => save.profiles.hard.cleared.length >= CIRCUITS.hard.length && save.earned >= MARS_STUDS_REQUIRED;
if (save.world === 2 && !marsUnlocked()) save.world = 1;
let stages = CIRCUITS[profileKey()];
let progress = save.profiles[profileKey()];
const currentSkin = () => SKINS.find(skin => skin.id === save.equipped) || SKINS[0];
const writeSave = () => {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch {}
};

let view;
let race;
let chosen = progress.current;
let status = 'menu';
let pausedStatus = 'playing';
let elapsedAnimation = 0;
let lastFrame = performance.now();
let accumulator = 0;
let readyTime = 0;
let shownCount = 0;
let goTime = 0;
let toastTimeout;
let bonusTimeout;
let currentHint = '';
let lastHud = {};
const keys = new Set();
const fingers = new Map();
const bindings = {
  left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'],
  up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'], space: ['Space']
};
let jumpQueued = false;
let audio;
let engine;
let engineGain;

function audioReady() {
  if (save.muted || !window.AudioContext) return;
  if (!audio) {
    try {
      audio = new AudioContext();
      engine = audio.createOscillator();
      engineGain = audio.createGain();
      const lowpass = audio.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 180;
      engine.type = 'triangle';
      engine.frequency.value = 38;
      engineGain.gain.value = 0;
      engine.connect(lowpass).connect(engineGain).connect(audio.destination);
      engine.start();
    } catch { return; }
  }
  if (audio.state === 'suspended') audio.resume().catch(() => {});
}

function tone(from, to, duration, volume, type = 'sine', offset = 0) {
  if (save.muted || !audio || audio.state !== 'running') return;
  const start = audio.currentTime + offset;
  const wave = audio.createOscillator();
  const gain = Math.round(race.studs * ({ easy: 1, medium: 1.5, hard: 2 }[stage.key] || 1));
  wave.type = type;
  wave.frequency.setValueAtTime(from, start);
  wave.frequency.exponentialRampToValueAtTime(to, start + duration);
  gain.gain.setValueAtTime(0.001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  wave.connect(gain).connect(audio.destination);
  wave.start(start);
  wave.stop(start + duration + 0.01);
}

function notification(message, duration = 1900) {
  clearTimeout(toastTimeout);
  const toast = byId('toast');
  toast.textContent = message;
  toast.hidden = false;
  toastTimeout = setTimeout(() => { toast.hidden = true; }, duration);
}

function updateTools() {
  const fullscreen = !!document.fullscreenElement;
  byId('fullscreen').innerHTML = icon(fullscreen ? 'shrink' : 'full');
  byId('fullscreen').setAttribute('aria-label', fullscreen ? 'Exit fullscreen' : 'Enter fullscreen');
  byId('sound').innerHTML = icon(save.muted ? 'mute' : 'sound');
  byId('sound').setAttribute('aria-label', save.muted ? 'Unmute sound' : 'Mute sound');
}

async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await game.requestFullscreen();
  } catch {
    notification('Fullscreen is unavailable in this view. Open the game in its own browser tab.');
  }
}

function changeStatus(next) {
  if (panel.hasAttribute('data-finale')) {
    panel.removeAttribute('data-finale');
    victoryConfetti.replaceChildren();
  }
  status = next;
  menu.hidden = status !== 'menu' && status !== 'error';
  hud.hidden = status === 'menu' || status === 'error';
  hud.inert = status === 'pause' || status === 'result';
  panel.hidden = status !== 'pause' && status !== 'result';
  byId('pause').hidden = status !== 'playing' && status !== 'countdown';
  game.dataset.view = hud.hidden ? 'menu' : 'race';
  if (status !== 'countdown' && status !== 'playing') countdown.hidden = true;
}

function updateMenu() {
  const stage = stages[chosen];
  const difficulty = DIFFICULTIES[save.difficulty];
  for (const button of byId('difficulty-options').querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button.dataset.difficulty === save.difficulty));
  }
  byId('difficulty-note').textContent = difficulty.detail;
  const unlocked = marsUnlocked();
  const hardCleared = save.profiles.hard.cleared.length;
  for (const button of byId('world-options').querySelectorAll('button')) {
    const world = Number(button.dataset.world);
    button.setAttribute('aria-pressed', String(world === save.world));
    button.textContent = world === 2 && !unlocked ? '2 · Mars 🔒' : button.textContent.replace(' 🔒', '');
  }
  byId('world-note').textContent = save.world === 2 ? 'Mars: faster, harder-edged versions of every stage'
    : unlocked ? 'Mars is unlocked. Good luck.' : 'Unlock Mars: clear all ' + CIRCUITS.hard.length + ' Hard stages ('
      + hardCleared + '/' + CIRCUITS.hard.length + ') and earn ' + distanceFormatter.format(MARS_STUDS_REQUIRED) + ' studs ('
      + distanceFormatter.format(Math.min(save.earned, MARS_STUDS_REQUIRED)) + ')';
  byId('tag-text').textContent = save.world === 2 ? 'WORLD 2 · MARS · 11 STAGES' : 'THE 11-STAGE STUNT CIRCUIT';
  byId('menu-wallet').textContent = distanceFormatter.format(save.wallet);
  game.dataset.world = String(save.world);
  byId('preview-number').textContent = 'STAGE ' + stageNumber(chosen);
  byId('preview-title').textContent = stage.name.toUpperCase();
  const action = !progress.started ? 'START RACE' : progress.cleared.includes(chosen) ? 'REPLAY STAGE ' + stageNumber(chosen)
    : chosen === progress.current ? 'CONTINUE STAGE ' + stageNumber(chosen) : 'PLAY STAGE ' + stageNumber(chosen);
  byId('play-label').textContent = action;
  byId('restart').hidden = !progress.started;
  byId('start-meta').innerHTML = '<b>STAGE ' + stageNumber(chosen) + '</b> &nbsp; / &nbsp; ' + stage.label
    + ' &nbsp; / &nbsp; ' + distanceFormatter.format(stage.length) + ' M &nbsp; / &nbsp; ' + stage.time + ' SEC';
  byId('circuit-progress').textContent = progress.cleared.length + ' / ' + stages.length + ' CLEARED';

  const cards = stages.map(item => {
    const button = document.createElement('button');
    const locked = item.index > progress.unlocked;
    const best = progress.records[item.index];
    const cleared = progress.cleared.includes(item.index);
    button.type = 'button';
    button.className = 'stage' + (item.index === chosen ? ' is-current' : '') + (cleared ? ' cleared' : '');
    button.style.setProperty('--stage-color', item.color);
    button.disabled = locked;
    button.setAttribute('aria-pressed', String(item.index === chosen));
    button.setAttribute('aria-label', 'Stage ' + (item.index + 1) + ', ' + item.name + ', ' + sectorName(item)
      + (locked ? ', locked' : best ? ', best ' + best.time.toFixed(1) + ' seconds' : cleared ? ', cleared' : ''));
    button.title = locked ? 'Clear the previous stage to unlock ' + item.name : best ? 'Best time: ' + best.time.toFixed(1) + ' s' : item.name;
    button.innerHTML = '<span class="stage-icon">' + icon(item.mode) + '</span><span class="stage-copy"><small><span>STAGE </span>'
      + stageNumber(item.index) + '</small><strong>' + item.name + '</strong></span>'
      + (locked || cleared ? '<span class="stage-state">' + icon(locked ? 'lock' : 'check') + '</span>' : '');
    button.addEventListener('click', () => {
      if (chosen === item.index) {
        play.focus();
        return;
      }
      chosen = item.index;
      loadRace(chosen);
      updateMenu();
      byId('stage-grid').children[chosen]?.focus();
    });
    return button;
  });
  byId('stage-grid').replaceChildren(...cards);
}

function chooseDifficulty(key) {
  if (!view || status !== 'menu' || key === save.difficulty || !Object.hasOwn(DIFFICULTIES, key)) return;
  save.difficulty = key;
  syncProfile();
}

function syncProfile() {
  stages = CIRCUITS[profileKey()];
  progress = save.profiles[profileKey()];
  chosen = progress.current;
  writeSave();
  loadRace(chosen);
  updateMenu();
}

function chooseWorld(world) {
  if (!view || status !== 'menu' || world === save.world) return;
  if (world === 2 && !marsUnlocked()) {
    notification('Mars is locked: clear all Hard stages and earn ' + distanceFormatter.format(MARS_STUDS_REQUIRED) + ' studs.', 4200);
    return;
  }
  save.world = world;
  syncProfile();
}

function loadRace(index) {
  const stage = stages[index];
  if (race?.stage === stage && !race.elapsed) return;
  race = new Race(stage, save.upgrades);
  view.load(race);
}

function renderShop() {
  byId('wallet').textContent = distanceFormatter.format(save.wallet);
  byId('menu-wallet').textContent = distanceFormatter.format(save.wallet);
  const tab = byId('shop').dataset.tab || 'skins';
  for (const button of byId('shop').querySelectorAll('[data-tab]')) button.setAttribute('aria-pressed', String(button.dataset.tab === tab));
  const body = byId('shop-body');
  if (tab === 'skins') {
    body.innerHTML = SKINS.map(skin => {
      const owned = save.owned.includes(skin.id);
      const equipped = save.equipped === skin.id;
      const label = equipped ? 'Equipped' : owned ? 'Equip' : distanceFormatter.format(skin.price) + ' studs';
      const disabled = equipped || (!owned && save.wallet < skin.price);
      return '<div class="shop-item' + (equipped ? ' is-equipped' : '') + '"><span class="swatch" style="background:' + skin.swatch + '"></span>'
        + '<div><strong>' + skin.name + '</strong><small>' + (owned ? 'Owned' : 'Skin') + '</small></div>'
        + '<button type="button" class="button ' + (owned ? 'secondary' : 'primary') + '" data-skin="' + skin.id + '"' + (disabled ? ' disabled' : '') + '>' + label + '</button></div>';
    }).join('');
  } else {
    body.innerHTML = UPGRADES.map(item => {
      const level = save.upgrades[item.id];
      const maxed = level >= MAX_UPGRADE;
      const cost = item.costs[level];
      const pips = Array.from({ length: MAX_UPGRADE }, (_, i) => '<i' + (i < level ? ' class="on"' : '') + '></i>').join('');
      return '<div class="shop-item"><div class="pips">' + pips + '</div><div><strong>' + item.name + '</strong><small>' + item.desc + '</small></div>'
        + '<button type="button" class="button primary" data-upgrade="' + item.id + '"' + (maxed || save.wallet < cost ? ' disabled' : '') + '>'
        + (maxed ? 'Maxed' : distanceFormatter.format(cost) + ' studs') + '</button></div>';
    }).join('');
  }
}

function openShop() {
  if (status !== 'menu') return;
  byId('shop').hidden = false;
  renderShop();
  byId('shop-close').focus();
}

function closeShop() {
  byId('shop').hidden = true;
  view.skin = currentSkin();
  race = null;
  loadRace(chosen);
  updateMenu();
  play.focus({ preventScroll: true });
}

function shopClick(event) {
  const target = event.target.closest('button');
  if (!target) return;
  if (target.dataset.tab) byId('shop').dataset.tab = target.dataset.tab;
  if (target.dataset.skin) {
    const skin = SKINS.find(item => item.id === target.dataset.skin);
    if (!save.owned.includes(skin.id) && save.wallet >= skin.price) {
      save.wallet -= skin.price;
      save.owned.push(skin.id);
    }
    if (save.owned.includes(skin.id)) save.equipped = skin.id;
  }
  if (target.dataset.upgrade) {
    const item = UPGRADES.find(entry => entry.id === target.dataset.upgrade);
    const level = save.upgrades[item.id];
    if (level < MAX_UPGRADE && save.wallet >= item.costs[level]) {
      save.wallet -= item.costs[level];
      save.upgrades[item.id] = level + 1;
    }
  }
  writeSave();
  renderShop();
}

function clearInput() {
  keys.clear();
  fingers.clear();
  jumpQueued = false;
  for (const button of byId('touch-controls').querySelectorAll('button')) button.dataset.pressed = 'false';
}

function showMenu() {
  if (!view) return;
  clearInput();
  chosen = progress.current;
  loadRace(chosen);
  updateMenu();
  changeStatus('menu');
  play.focus({ preventScroll: true });
}

function configureControls(stage) {
  const mode = stage.mode;
  const descriptions = mode === 'run' ? [['A D / ← →', 'Steer'], ['SPACE', 'Jump'], ['W / ↑', 'Sprint'], ['S / ↓', 'Slide']]
    : mode === 'plane' ? [['A D / ← →', 'Bank'], ['W / ↑', 'Climb'], ['S / ↓', 'Descend']]
      : mode === 'swim' ? [['A D / ← →', 'Steer'], ['W / ↑', 'Rise'], ['S / ↓', 'Dive']]
        : mode === 'boat' ? [['A D / ← →', 'Steer'], ['S / ↓', 'Slow down']]
        : [['A D / ← →', 'Steer'], ['W / ↑', 'Accelerate'], ['S / ↓', 'Brake']];
  byId('controls').innerHTML = descriptions.map(([key, label]) => '<span><kbd>' + key + '</kbd>' + label + '</span>').join('');
  const actions = mode === 'run' ? [['down', 'Slide'], ['up', 'Sprint'], ['space', 'Jump']]
    : mode === 'plane' ? [['down', 'Descend'], ['up', 'Climb']]
      : mode === 'swim' ? [['down', 'Dive'], ['up', 'Rise']]
        : mode === 'boat' ? [['down', 'Slow']] : [['down', 'Brake'], ['up', 'Gas']];
  const touch = byId('touch-controls');
  touch.innerHTML = '<div><button type="button" data-control="left" aria-label="Steer left">◀</button>'
    + '<button type="button" data-control="right" aria-label="Steer right">▶</button></div><div>'
    + actions.map(([action, label]) => '<button type="button" data-control="' + action + '">' + label + '</button>').join('') + '</div>';
  for (const button of touch.querySelectorAll('button')) {
    button.addEventListener('pointerdown', event => {
      if (status !== 'countdown' && status !== 'playing') return;
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      const action = button.dataset.control;
      fingers.set(event.pointerId, action);
      button.dataset.pressed = 'true';
      if (action === 'space') jumpQueued = true;
    });
    const release = event => {
      fingers.delete(event.pointerId);
      button.dataset.pressed = String([...fingers.values()].includes(button.dataset.control));
    };
    button.addEventListener('pointerup', release);
    button.addEventListener('pointercancel', release);
    button.addEventListener('lostpointercapture', release);
  }
}

function start(index) {
  if (!view) return;
  audioReady();
  clearInput();
  chosen = index;
  progress.current = index;
  progress.started = true;
  writeSave();
  loadRace(index);
  const stage = race.stage;
  byId('race-stage').textContent = 'STAGE ' + stageNumber(index) + ' / ' + (stage.world === 2 ? 'MARS · ' : '') + DIFFICULTIES[stage.key].label.toUpperCase();
  byId('finish-distance').textContent = distanceFormatter.format(stage.length) + ' M';
  byId('race-name').textContent = stage.name;
  byId('race-icon').innerHTML = icon(stage.mode);
  byId('race-icon').style.background = stage.color;
  byId('countdown-sub').textContent = stage.label + ' · ' + DIFFICULTIES[stage.key].label.toUpperCase();
  byId('toast').hidden = true;
  configureControls(stage);
  accumulator = 0;
  goTime = 0;
  shownCount = 0;
  readyTime = 2.55;
  currentHint = '';
  lastHud = {};
  byId('prompt').hidden = true;
  clearTimeout(bonusTimeout);
  byId('time-gain').classList.remove('gained');
  byId('time-gain').textContent = '';
  byId('time-card').classList.remove('bonus');
  updateHud();
  changeStatus('countdown');
  updateCountdown(0);
  document.activeElement?.blur();
}

function readyDigit(value) {
  countdown.classList.remove('pop');
  byId('countdown-num').textContent = value;
  countdown.hidden = false;
  void countdown.offsetWidth;
  countdown.classList.add('pop');
}

function updateCountdown(dt) {
  readyTime -= dt;
  if (readyTime > 0) {
    const count = Math.ceil(readyTime / 0.85);
    if (count !== shownCount) {
      shownCount = count;
      readyDigit(count);
      tone(350, 340, 0.105, 0.065, 'triangle');
    }
  } else {
    changeStatus('playing');
    goTime = 0.55;
    readyDigit('GO!');
    tone(485, 835, 0.20, 0.08, 'triangle');
  }
}

function pressed(action) {
  return bindings[action].some(key => keys.has(key)) || [...fingers.values()].includes(action);
}

function gather() {
  const run = race.stage.mode === 'run';
  const up = pressed('up');
  const input = {
    left: pressed('left'), right: pressed('right'), up, down: pressed('down'),
    jump: run && jumpQueued, brake: !run && race.stage.mode !== 'plane' && race.stage.mode !== 'swim' && pressed('space')
  };
  jumpQueued = false;
  return input;
}

function updateHint() {
  const { stage, s } = race;
  const nearest = stage.obstacles.find(item => item.s >= s - (item.type === 'duck' ? 1 : 0)
    && item.s - s < (item.type === 'ramp' ? (stage.mode === 'truck' ? 33 : 24) : stage.mode === 'run' ? 13.0 : 18));
  let type = nearest?.type;
  const clock = race.clockList.find(item => !item.collected && !item.missed && item.s >= s - 1.35
    && item.s - s < (stage.mode === 'run' ? 21 : 33));
  const animal = stage.crossings.find(item => item.s >= s - 1 && item.s - s < (stage.mode === 'run' ? 11.5 : 18));
  if (animal && (!nearest || animal.s < nearest.s)) type = 'animal';
  else if (clock && (!nearest || clock.s < nearest.s - 3)) type = 'clock';
  if (type === 'gap' && nearest.pair === 1) type = 'doubleGap';
  if (stage.mode === 'truck') {
    const patch = stage.mudPatches.find(item => item.width < stage.width && item.start - s < 13 && item.end >= s);
    if (patch && (!nearest || patch.start < nearest.s)) type = 'mud';
    if (type === 'ramp') {
      const ramp = stage.ramps.find(item => item.end === nearest.s);
      type = ramp.offset < 0 ? 'rampLeft' : 'rampRight';
    }
    if (race.surface === 'deepMud') type = 'bogged';
  }
  if (stage.mode === 'plane') {
    const gate = stage.gates[race.gateIndex];
    if (gate && gate.s - s < 46) type = clock ? 'clock' : 'gate';
    else if (!gate && s > stage.length - 70) type = 'land';
  }
  if (stage.mode === 'swim' && !clock && stage.gates[race.gateIndex]?.s - s < 49) type = 'swimGate';
  const hintKey = type === 'clock' ? 'clock:' + clock.s : type || '';
  if (currentHint === hintKey) return;
  currentHint = hintKey;
  const card = byId('prompt');
  card.hidden = !type;
  card.dataset.kind = type || '';
  if (type) {
    const hint = type === 'clock' ? ['COLLECT +' + clock.seconds + ' SEC', stage.mode === 'swim' ? 'Swim through the blue clock'
      : stage.mode === 'plane' ? 'Aim through the blue clock' : 'Steer into the blue clock']
      : HINTS[type];
    const touchInput = matchMedia('(pointer: coarse), (max-width: 650px)').matches;
    byId('hint-icon').innerHTML = icon(({ gap: 'jump', doubleGap: 'jump', duck: 'duck', dodge: 'dodge', split: 'dodge', slider: 'dodge',
      mud: 'dodge', rampLeft: 'jump', rampRight: 'jump',
      gate: 'plane', swimGate: 'swim', land: 'duck', jump: 'jump', animal: 'wildlife', clock: 'time' })[type] || 'bolt');
    byId('hint-text').textContent = hint[0];
    const touchHints = { jump: 'Jump', gap: 'Jump', duck: 'Hold Slide', dodge: 'Steer', split: 'Steer', slider: 'Steer',
      ramp: 'Gas', crates: 'Gas', ice: 'Steer early', wake: 'Steer early', gate: 'Climb / Descend', swimGate: 'Rise / Dive', land: 'Descend' };
    byId('hint-key').textContent = touchInput && touchHints[type] ? touchHints[type] : hint[1];
  }
}

function updateHud() {
  const time = race.remaining.toFixed(1);
  if (lastHud.time !== time) {
    const [seconds, tenth] = time.split('.');
    timer.innerHTML = seconds.padStart(2, '0') + '<span>.' + tenth + '</span>';
    byId('time-card').classList.toggle('urgent', race.remaining <= 6);
  }
  if (lastHud.studs !== race.studs) byId('stud-count').textContent = race.studs;
  if (lastHud.bonus !== race.timeEarned) byId('time-earned').textContent = '+' + race.timeEarned + ' s';
  const percent = Math.floor(clamp(race.s / race.stage.length, 0, 1) * 100);
  const metres = Math.floor(clamp(race.s, 0, race.stage.length));
  if (lastHud.percent !== percent) {
    const rail = byId('course-progress');
    rail.setAttribute('aria-valuenow', percent);
    rail.firstElementChild.style.width = percent + '%';
  }
  if (lastHud.metres !== metres) byId('distance').textContent = distanceFormatter.format(metres) + ' M';
  const surface = race.stage.mode === 'swim' ? (-race.player.position.y).toFixed(1) + ' m deep'
    : race.stage.mode === 'plane' && !race.grounded && race.s > 26 && race.s < race.stage.landingStart ? 'In Flight' : SURFACES[race.surface].name;
  if (lastHud.surface !== surface) byId('surface-readout').textContent = surface;
  if (lastHud.gates !== race.gateIndex) {
    byId('gate-count').textContent = race.stage.gates.length ? 'GATES ' + race.gateIndex + ' / ' + race.stage.gates.length : '';
  }
  lastHud = { time, studs: race.studs, bonus: race.timeEarned, percent, metres, surface, gates: race.gateIndex };
}

function emitRaceEvents() {
  for (const event of race.events) {
    if (event.type === 'jump') {
      view.showJumpDust(event);
      tone(290, 540, 0.13, 0.056, 'triangle');
    }
    if (event.type === 'stud') tone(900, 1490, 0.14, 0.065, 'sine');
    if (event.type === 'launch') tone(150, 370, 0.25, 0.071, 'triangle');
    if (event.type === 'smash') tone(155, 63, 0.17, 0.06, 'triangle');
    if (event.type === 'gate') tone(480, 820, 0.18, 0.05, 'triangle');
    if (event.type === 'clock-missed') {
      notification('Clock missed · no time added');
      tone(390, 240, 0.16, 0.06, 'triangle');
    }
    if (event.type === 'clock') {
      const gain = byId('time-gain');
      const timeCard = byId('time-card');
      gain.textContent = 'CLOCK +' + event.seconds + ' SEC';
      gain.classList.remove('gained');
      void gain.offsetWidth;
      gain.classList.add('gained');
      timeCard.classList.add('bonus');
      clearTimeout(bonusTimeout);
      bonusTimeout = setTimeout(() => timeCard.classList.remove('bonus'), 1000);
      tone(550, 830, 0.15, 0.07, 'triangle');
      tone(830, 1220, 0.19, 0.064, 'sine', 0.09);
    }
    if (['hit', 'animal', 'fall', 'miss', 'landing'].includes(event.type)) {
      const flash = byId('flash');
      flash.classList.remove('hit');
      void flash.offsetWidth;
      flash.classList.add('hit');
      tone(107, 49, 0.24, 0.085, 'triangle');
      const messages = {
        hit: 'Impact · time penalty',
        animal: 'Wildlife collision · −1.6 s',
        fall: 'Back at the checkpoint · −2.4 s',
        miss: 'Gate missed · line up for another pass',
        landing: 'Touch down on the runway to finish'
      };
      notification(messages[event.type]);
    }
  }
  race.events.length = 0;
}

function openPanel({ symbol, kicker, title, message, primary, action, retry = true, retryLabel = 'Retry stage', home = true, stats }) {
  byId('panel-icon').innerHTML = icon(symbol);
  byId('panel-kicker').textContent = kicker;
  byId('panel-title').textContent = title;
  byId('panel-text').textContent = message;
  panelPrimary.textContent = primary;
  panelPrimary.onclick = action;
  panelPrimary.classList.toggle('wide', !retry);
  panelRetry.hidden = !retry;
  panelRetry.textContent = retryLabel;
  panelHome.hidden = !home;
  const results = byId('results');
  results.hidden = !stats;
  results.innerHTML = stats ? stats.map(([label, value]) => '<div><small>' + label + '</small><strong>' + value + '</strong></div>').join('') : '';
  panelPrimary.focus({ preventScroll: true });
}

function pause() {
  if (status !== 'countdown' && status !== 'playing') return;
  pausedStatus = status;
  clearInput();
  changeStatus('pause');
  openPanel({
    symbol: 'pause', kicker: race.stage.name, title: 'PAUSED',
    message: 'The clock is stopped.', primary: 'Resume race', action: resume
  });
}

function resume() {
  if (status !== 'pause') return;
  audioReady();
  changeStatus(pausedStatus);
  if (pausedStatus === 'countdown') countdown.hidden = false;
  document.activeElement?.blur();
}

function celebrateCircuit() {
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  view.celebrate(elapsedAnimation, reduceMotion);
  panel.dataset.finale = '';
  hud.hidden = true;
  byId('toast').hidden = true;

  if (!reduceMotion) {
    const colors = ['#ffd45b', '#fff2b0', '#e66c55', '#69e3ee', '#fa977d', '#f9f4e4'];
    const pieces = document.createDocumentFragment();
    for (let i = 0; i < 68; i++) {
      const piece = document.createElement('span');
      piece.style.setProperty('--left', (2 + Math.random() * 96) + '%');
      piece.style.setProperty('--drift', (Math.random() * 40 - 20) + 'vw');
      piece.style.setProperty('--turn', (Math.random() * 940 - 470) + 'deg');
      piece.style.setProperty('--duration', (2.45 + Math.random() * 2.25) + 's');
      piece.style.setProperty('--delay', (Math.random() * 0.72) + 's');
      piece.style.setProperty('--size', (4 + Math.random() * 8) + 'px');
      piece.style.setProperty('--color', colors[i % colors.length]);
      pieces.append(piece);
    }
    victoryConfetti.replaceChildren(pieces);
  }

  const fanfare = [[392, 0, 0.21], [523, 0.14, 0.22], [659, 0.29, 0.22], [784, 0.44, 0.35],
    [523, 0.76, 0.68], [659, 0.76, 0.68], [784, 0.76, 0.68], [1046, 0.83, 0.58]];
  for (const [note, delay, length] of fanfare) tone(note, note, length, delay >= 0.76 ? 0.046 : 0.084, 'triangle', delay);
}

function finish() {
  clearInput();
  changeStatus('result');
  const { stage } = race;
  const done = race.result === 'complete';
  const finalStage = stage.index === stages.length - 1;
  const wasUnlocked = marsUnlocked();
  const gain = race.studs * ({ easy: 1, medium: 2, hard: 3 }[stage.key] || 1);
  save.wallet += gain;
  save.earned += gain;
  const marsNow = () => !wasUnlocked && marsUnlocked();
  if (!done) {
    writeSave();
    tone(280, 100, 0.42, 0.08, 'triangle');
    openPanel({
      symbol: 'time', kicker: stage.name, title: 'TIME’S UP',
      message: 'You reached ' + Math.floor(clamp(race.s / stage.length, 0, 0.99) * 100) + '%. Blue clocks along the route add time. Studs banked: +'
        + distanceFormatter.format(gain) + '.' + (marsNow() ? ' WORLD 2 · MARS UNLOCKED!' : ''),
      primary: 'Try again', action: () => start(stage.index), retry: false
    });
    return;
  }

  const time = race.timeSpent;
  const best = progress.records[stage.index];
  const record = !best || time < best.time;
  if (record) progress.records[stage.index] = { time, studs: race.studs };
  if (!progress.cleared.includes(stage.index)) progress.cleared.push(stage.index);
  if (!finalStage) progress.unlocked = Math.max(progress.unlocked, stage.index + 1);
  progress.current = Math.min(stages.length - 1, stage.index + 1);
  writeSave();
  const benchmark = stage.length / PACE_BENCHMARK[stage.mode];
  const grade = time <= benchmark * 1.08 ? 'GOLD' : time <= benchmark * 1.24 ? 'SILVER' : 'BRONZE';
  if (finalStage) celebrateCircuit();
  else [392, 523, 659, 784].forEach((note, i) => tone(note, note * 1.008, 0.24, 0.075, 'triangle', i * 0.09));
  openPanel({
    symbol: finalStage ? 'trophy' : 'medal', kicker: finalStage ? stages.length + ' / ' + stages.length + ' STAGES CLEARED' : record ? 'PERSONAL BEST' : stage.name,
    title: finalStage ? 'CIRCUIT COMPLETE' : 'STAGE CLEAR',
    message: (finalStage ? 'You completed ' + (stage.world === 2 ? 'Mars' : 'Brick Rush') + ' on ' + DIFFICULTIES[stage.key].label + '.'
      : 'Next up is ' + stages[stage.index + 1].name + '.') + (marsNow() ? ' WORLD 2 · MARS UNLOCKED!' : ''),
    primary: finalStage ? 'Back to circuit' : 'Next stage',
    action: finalStage ? showMenu : () => start(stage.index + 1), home: !finalStage,
    retryLabel: finalStage ? 'Replay finale' : 'Retry stage',
    stats: [[finalStage ? 'FINAL TIME' : 'TIME', time.toFixed(1) + ' s'], ['TIME FOUND', '+' + race.timeEarned + ' s'], ['STUDS', '+' + distanceFormatter.format(gain)], ['MEDAL', grade]]
  });
}

function frame(now) {
  if (stopped) return;
  const delta = Math.min(0.45, Math.max(0, (now - lastFrame) / 1000));
  lastFrame = now;
  elapsedAnimation += delta;
  if (status === 'countdown') updateCountdown(delta);
  else if (status === 'playing') {
    accumulator += delta;
    while (accumulator >= FIXED_STEP && !race.result) {
      race.step(gather());
      accumulator -= FIXED_STEP;
    }
    emitRaceEvents();
    updateHud();
    updateHint();
    if (goTime > 0) {
      goTime -= delta;
      if (goTime <= 0) countdown.hidden = true;
    }
    if (race.result) finish();
  }
  if (engine && audio?.state === 'running') {
    const audible = !save.muted && status === 'playing' && race.stage.mode !== 'run' && race.stage.mode !== 'swim';
    engineGain.gain.setTargetAtTime(audible ? 0.045 : 0, audio.currentTime, 0.08);
    engine.frequency.setTargetAtTime(33 + race.speed * (race.stage.mode === 'plane' ? 2.4 : 1.6), audio.currentTime, 0.11);
  }
  view.draw(status, elapsedAnimation, delta);
  requestAnimationFrame(frame);
}

const actionKeys = new Set(Object.values(bindings).flat());
window.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const key = event.code;
  if ((status === 'playing' || status === 'countdown') && actionKeys.has(key)) {
    event.preventDefault();
    keys.add(key);
    if (!event.repeat && key === 'Space') jumpQueued = true;
  }
  if (event.repeat) return;
  if (key === 'Escape' && !byId('shop').hidden) {
    closeShop();
    return;
  }
  if (key === 'KeyF') {
    event.preventDefault();
    toggleFullscreen();
  }
  if (key === 'Escape' || key === 'KeyP') {
    if (status === 'pause') resume();
    else if (status === 'playing' || status === 'countdown') pause();
  }
  if (key === 'KeyR' && ['playing', 'pause', 'result'].includes(status)) start(race.stage.index);
  if (key === 'Enter' && status === 'menu' && byId('shop').hidden && document.activeElement === document.body) start(chosen);
  if (key === 'Tab' && !panel.hidden) {
    const focusable = [...panel.querySelectorAll('button:not([hidden])')];
    const target = document.activeElement;
    if ((event.shiftKey && target === focusable[0]) || (!event.shiftKey && target === focusable.at(-1))) {
      event.preventDefault();
      (event.shiftKey ? focusable.at(-1) : focusable[0]).focus();
    }
  }
}, { signal });
window.addEventListener('keyup', event => keys.delete(event.code), { signal });
window.addEventListener('blur', clearInput, { signal });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); }, { signal });
document.addEventListener('fullscreenchange', () => { updateTools(); view?.resize(); }, { signal });
window.addEventListener('resize', () => view?.resize(), { signal });

byId('play-icon').innerHTML = icon('play');
byId('pause').innerHTML = icon('pause');
byId('pause').addEventListener('click', pause);
byId('fullscreen').addEventListener('click', toggleFullscreen);
byId('brand').addEventListener('click', showMenu);
byId('sound').addEventListener('click', () => {
  save.muted = !save.muted;
  if (!save.muted) audioReady();
  writeSave();
  updateTools();
});
for (const button of byId('difficulty-options').querySelectorAll('button')) {
  button.addEventListener('click', () => chooseDifficulty(button.dataset.difficulty));
}
for (const button of byId('world-options').querySelectorAll('button')) {
  button.addEventListener('click', () => chooseWorld(Number(button.dataset.world)));
}
byId('shop-open').addEventListener('click', openShop);
byId('shop-close').addEventListener('click', closeShop);
byId('shop').addEventListener('click', shopClick);
play.addEventListener('click', () => start(chosen));
byId('restart').addEventListener('click', () => start(0));
panelRetry.addEventListener('click', () => start(race.stage.index));
panelHome.addEventListener('click', showMenu);
updateTools();
updateMenu();

try {
  view = new StageView(byId('world'));
  view.skin = currentSkin();
  loadRace(chosen);
  changeStatus('menu');
  play.disabled = false;
  requestAnimationFrame(frame);
  Object.defineProperty(window, 'brickRush', {
    configurable: true,
    value: Object.freeze({ get state() {
      return {
        status, stage: race.stage.index + 1, timeLeft: Number(race.remaining.toFixed(2)), distance: race.s,
        offset: race.player.position.x, height: race.player.position.y, grounded: race.grounded,
        speed: race.speed, ducking: race.sliding, studs: race.studs, gates: race.gateIndex,
        timeEarned: race.timeEarned, clocksCollected: race.clocksCollected, clocksMissed: race.clocksMissed,
        difficulty: save.difficulty, courseLength: race.stage.length, surface: race.surface,
        unlocked: progress.unlocked + 1, savedStage: progress.current + 1
      };
    } })
  });
} catch (error) {
  console.error(error);
  changeStatus('error');
  notification('Brick Rush needs WebGL 2. Try a browser with graphics acceleration enabled.', 12000);
}

export function stopGame() {
  stopped = true;
  abort.abort();
}
