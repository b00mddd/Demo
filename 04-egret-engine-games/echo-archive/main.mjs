// SPDX-License-Identifier: Apache-2.0
// 《回声考古 · 新王国残卷》主入口（五幕史诗 + 隐藏终章 + 出证质问 + 多周目破封）。
import { play } from '@egret/engine/play';
import { createParagraphCache } from '@egret/engine/paragraph';
import { createCanvasParagraphProvider } from '@egret/engine/web/paragraph';
import { ROOMS, TOOLS, TOTAL_MAIN_ARTIFACTS, TOTAL_OBSERVATION_STEPS, TOTAL_SECRETS } from './rooms.mjs';
import { findCompassRoute } from './navigation.mjs';
import { createAudioController } from './audio.mjs';
import { createTileArtRenderer } from './tilesRenderer.mjs';
import { ACT_INTROS, ARTIFACT_ECHOES, DEBATES, ENDINGS, EVIDENCE, PROLOGUE_LINES, SECRET_BEATS, getNpcDialogue } from './story.mjs';
import {
  clearRun,
  loadMeta,
  loadRun,
  loadSettings,
  saveMeta,
  saveRun,
  saveSettings
} from './storage.mjs';

const TILE = 32;
const SPEED = 126;
const PLAYER_SIZE = 32;
const PLAYER_ASSET = './assets/player.png';
const DESIGN_WIDTH = 320;
const DESIGN_HEIGHT = 180;
const SOLID_CHARS = '#DS~B';

const MINI_GAME_NAMES = {
  myth: '神话考据',
  history: '史册勘误',
  ritual: '冥界礼律'
};

const BAG_CATEGORIES = [
  { id: 'artifacts', label: '文物' },
  { id: 'people', label: '人物' },
  { id: 'puzzles', label: '证物' },
  { id: 'chronology', label: '王表' }
];

const EGYPT_SKIN = {
  text: 0xf5e6c4,
  panel: 0x161221,
  panelAlpha: 0.95,
  button: 0x264e5e,
  buttonText: 0xfbf3df,
  disabled: 0x383242,
  accent: 0xffd36a,
  track: 0x261f33,
  radius: 4,
  size: 9,
  dim: 0.66
};

const PAPYRUS_SKIN = {
  text: 0xf6e6c2,
  panel: 0x261c15,
  panelAlpha: 0.96,
  button: 0x453121,
  buttonText: 0xfaeac7,
  disabled: 0x362a23,
  accent: 0xe8b84e,
  track: 0x1f1610,
  radius: 4,
  size: 9,
  dim: 0.66
};

const TOOL_ASSETS = {
  brush: './assets/tool-brush.png',
  ruler: './assets/tool-ruler.png',
  lamp: './assets/tool-lamp.png',
  compass: './assets/tool-compass.png',
  book: './assets/tool-papyrus.png'
};

const GLYPH_ASSETS = {
  ankh: './assets/glyph-ankh.png',
  eye: './assets/glyph-eye.png',
  scarab: './assets/glyph-scarab.png',
  lotus: './assets/glyph-lotus.png',
  crook: './assets/glyph-crook.png'
};

const ARTIFACT_GLYPHS = {
  'punt-stele': 'lotus',
  'red-pillars': 'crook',
  'maat-law': 'ankh',
  'aten-hymn': 'eye',
  'amarna-border': 'scarab',
  'blue-crown': 'ankh',
  'restore-stele': 'crook',
  'mentor-note': 'eye',
  'kadesh-draft': 'scarab',
  'black-book': 'ankh',
  'abu-simbel': 'eye',
  'core-r': 'scarab',
  'core-t': 'lotus',
  'core-e': 'ankh'
};

const ALL_PRELOAD_ASSETS = [
  './assets/title-cover.png',
  './assets/title-cover-loop2.png',
  './assets/player.png',
  './assets/nefertari-hero.png',
  './assets/tutankhamun-hero.png',
  './assets/scribe-meri-hero.png',
  './assets/anubis-hero.png',
  './assets/nefertari-portrait.png',
  './assets/tutankhamun-portrait.png',
  './assets/scribe-meri-portrait.png',
  './assets/anubis-portrait.png',
  './assets/egypt-dusk.png',
  './assets/egypt-night.png',
  './assets/amarna-courtyard.png',
  './assets/kv-tomb.png',
  './assets/archive-room.png',
  './assets/sun-terrace.png',
  './assets/nameless-gallery.png',
  './assets/artifact-sealed.png',
  './assets/artifact-cracked.png',
  './assets/artifact-revealed.png',
  './assets/artifact-orb-sealed.png',
  './assets/artifact-orb-cracked.png',
  './assets/artifact-orb-revealed.png',
  './assets/tool-brush.png',
  './assets/tool-ruler.png',
  './assets/tool-lamp.png',
  './assets/tool-compass.png',
  './assets/tool-papyrus.png',
  './assets/glyph-ankh.png',
  './assets/glyph-eye.png',
  './assets/glyph-scarab.png',
  './assets/glyph-lotus.png',
  './assets/glyph-crook.png',
  './assets/gate-signal.png',
  './assets/gate-return.png',
  './assets/gate-false.png',
  './assets/sunstone-dark.png',
  './assets/sunstone-lit.png',
  './assets/prop-observatory.png',
  './assets/prop-secret.png',
  './assets/prop-brazier.png',
  './assets/prop-tablet.png',
  './assets/prop-rift.png',
  './assets/ornament-scarab.png',
  './assets/ornament-lotus.png'
];

const MUSIC_VOL_STEPS = [0, 0.3, 0.55, 0.85];
const SFX_VOL_STEPS = [0, 0.4, 0.7, 1.0];
const ROOM_INDEX_SANCTUM = ROOMS.findIndex(r => r.id === 'sanctum');
const ROOM_INDEX_VALLEY = ROOMS.findIndex(r => r.id === 'valley');
const ROOM_INDEX_RAMSES = ROOMS.findIndex(r => r.id === 'ramses');
const ROOM_INDEX_NAMELESS = ROOMS.findIndex(r => r.id === 'nameless');

const playerStatus = document.querySelector('#player-status');
const stageCanvas = document.querySelector('#stage');

let paragraphCache;
function viewParagraphCache(game) {
  if (!paragraphCache) {
    paragraphCache = createParagraphCache(game.engine.assets, { provider: createCanvasParagraphProvider() });
  }
  return paragraphCache;
}

const retainedTextures = new Map();
let texturesPreloadPromise;
function preloadAllTextures(game) {
  if (!game?.browser?.loadTexture) return Promise.resolve();
  if (!texturesPreloadPromise) {
    texturesPreloadPromise = Promise.allSettled(
      ALL_PRELOAD_ASSETS.map(async url => {
        if (retainedTextures.has(url)) return;
        const lease = await game.browser.loadTexture(url);
        retainedTextures.set(url, lease);
      })
    );
  }
  return texturesPreloadPromise;
}

function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
function pressed(game, name) { return game.keys.pressed(name); }
function focusStage() { try { stageCanvas?.focus({ preventScroll: true }); } catch {} }

function notify(game, text, opts = {}) {
  return game.toast(text, {
    seconds: 2.0,
    background: 0x161121,
    backgroundAlpha: 0.93,
    borderColor: 0xd9a84e,
    placement: { anchor: 'bottom', offsetY: 48, fontSize: 6.8 },
    ...opts
  });
}

// ---------------------------------------------------------------------------
// 跨周目 & 跨房间持久状态
// ---------------------------------------------------------------------------
let appMode = 'title'; // 'title' | 'play'
let settings = { muted: false, musicVolume: 0.45, sfxVolume: 0.72, reducedMotion: false };
let meta = {
  loopCount: 1, endingsSeen: [], unlockedEye: false, hasMentorPage: false, hasScribeSeal: false,
  mentorNotes: [], clears: 0, bestScore: 0, bestEvidence: 0, bestRewindSeconds: null, bestGrade: '', bestErrors: null
};
let audio;

let roomIndex = 0;
let phase = 'forward'; // 'forward' | 'return' | 'epilogue'
let state = 'title';   // title | explore | inspect | dialogue | puzzle | debate | pause | transition | rewind | ending
let worldWidth = 640;
let worldHeight = 352;
let spawnX = 48;
let spawnY = 208;
let transitionPending = false;
let openingShown = false;
let worldRewritten = false;
let toolIndex = 0;
let noise = 0;
let coherence = 0;
let bestCoherence = 0;
let errors = 0;
let surveyScore = 0;
let rewindSeconds = 0;
let litStones = [];
let ritualSunDone = false;
let ritualOrderDone = false;
let hiddenMeriDialog = false;
let finalChoice = '';
let wrongByRoom = ROOMS.map(() => 0);
let recentWrongByRoom = ROOMS.map(() => 0);
let solvedArtifacts = ROOMS.map(() => new Set());
let observations = ROOMS.map(() => new Map());
let secretsFound = ROOMS.map(() => new Set());
let pointsDone = ROOMS.map(() => new Set());
let debatesCleared = new Set();
let evidenceIds = new Set();
let roomFlags = ROOMS.map(() => ({}));
let notebook = { artifacts: [], people: [], puzzles: [], chronology: [] };
let bagCategory = 'artifacts';
let bagPage = 0;

// ---------------------------------------------------------------------------
// 运行时节点（每次 setup 重建）
// ---------------------------------------------------------------------------
let player, playerShadow, playerTool, playerToolToken = 0;
let facingSide = 1, walkPhase = 0, stepTimer = 0, toolSwing = 0;
let npcSprite, npcShadow, npcLabel, npcBaseY = 0;
let roomMap, tileArt, exitGateSprite, exitGateGlow, exitGateLabel, goalBeacon;
let artifacts = [], pointsRuntime = [], stonesRuntime = [], braziersRuntime = [], dustMotes = [], compassNodes = [];
let noiseVisuals = { fakeClues: [], phantoms: [], gate: undefined };
let interactBadge, riftNode;
let lastInfoText = '', lastHint = '';
let titleView, bagView, inspectView, puzzleView, puzzleState, debateView, pauseView, settingsView, helpView, endingView, choiceView;
let hudTopLeft, hudTitle, hudPhase, hudInfo, hudTopRight, hudProgress, hudCoherence, hudNoiseLabel, noiseBar;
let muteButton, pauseButton, rewindPill, rewindTimerText, hudHintBg, hudHint, hotbarGroup;
let hotbarSlots = [], hotbarIconsToken = 0;

function currentRoom() { return ROOMS[roomIndex]; }
function hasMentorPage() { return evidenceIds.has('mentor-page'); }
function hasEyeUnlocked() { return meta.loopCount >= 2 || meta.unlockedEye; }

function obsSet(idx, id) {
  const map = observations[idx];
  let set = map.get(id);
  if (!set) { set = new Set(); map.set(id, set); }
  return set;
}
function solvedMainCount(room, idx = roomIndex) {
  const set = solvedArtifacts[idx];
  return room.artifacts.filter(item => set.has(item.id)).length;
}
function totalSolvedCount() {
  return ROOMS.reduce((sum, room, idx) => sum + room.artifacts.filter(item => solvedArtifacts[idx].has(item.id)).length, 0);
}
function observationsDoneCount() {
  let c = 0;
  for (const map of observations) for (const set of map.values()) c += set.size;
  return c;
}
function secretsCount() { return secretsFound.reduce((sum, set) => sum + set.size, 0); }
function evidencePercent() {
  const total = Math.max(1, TOTAL_OBSERVATION_STEPS + TOTAL_SECRETS);
  return Math.min(100, Math.round((100 * (observationsDoneCount() + secretsCount())) / total));
}
function totalNotes() { return BAG_CATEGORIES.reduce((sum, c) => sum + notebook[c.id].length, 0); }

function recordNote(category, title, text, roomNumber = roomIndex + 1) {
  const list = notebook[category];
  if (!list) return;
  if (list.some(entry => entry.title === title && entry.text === text)) return;
  list.push({ title, text, room: roomNumber });
}

function addEvidence(id) {
  if (!id || !EVIDENCE[id] || evidenceIds.has(id)) return;
  evidenceIds.add(id);
  const ev = EVIDENCE[id];
  recordNote('puzzles', ev.title + ' · ' + ev.era, ev.summary);
}

function resetRun(startRoom = 0, startPhase = 'forward') {
  roomIndex = startRoom;
  phase = startPhase;
  state = startPhase === 'epilogue' ? 'explore' : 'explore';
  const sp = ROOMS[startRoom].spawn[startPhase === 'return' ? 'rewind' : 'forward'];
  spawnX = sp.x; spawnY = sp.y;
  transitionPending = false;
  openingShown = startRoom !== 0;
  worldRewritten = false;
  toolIndex = 0;
  noise = 0;
  coherence = 0;
  bestCoherence = 0;
  errors = 0;
  surveyScore = 0;
  rewindSeconds = 0;
  litStones = [];
  ritualSunDone = false;
  ritualOrderDone = false;
  hiddenMeriDialog = false;
  finalChoice = '';
  wrongByRoom = ROOMS.map(() => 0);
  recentWrongByRoom = ROOMS.map(() => 0);
  solvedArtifacts = ROOMS.map(() => new Set());
  observations = ROOMS.map(() => new Map());
  secretsFound = ROOMS.map(() => new Set());
  pointsDone = ROOMS.map(() => new Set());
  debatesCleared = new Set();
  evidenceIds = new Set();
  roomFlags = ROOMS.map(() => ({}));
  notebook = { artifacts: [], people: [], puzzles: [], chronology: [] };
  bagCategory = 'artifacts';
  bagPage = 0;
  lastInfoText = '';
  lastHint = '';

  // 跨周目继承恩师朱砂批注与书吏印泥
  if (meta.loopCount >= 2 || meta.mentorNotes.length > 0) {
    for (const note of meta.mentorNotes) recordNote('chronology', '朱砂批注', note.text, 0);
  }
  if (meta.hasScribeSeal) addEvidence('scribe-seal');
}

function persistRun(game) {
  if (appMode !== 'play' || state === 'ending' || phase === 'epilogue') return;
  saveRun(game, {
    roomIndex, phase,
    playerX: player && !player.isDisposed ? player.x : spawnX,
    playerY: player && !player.isDisposed ? player.y : spawnY,
    openingShown, worldRewritten, toolIndex, noise, coherence, bestCoherence, errors, surveyScore,
    rewindSeconds, litStones, ritualSunDone, ritualOrderDone, hiddenMeriDialog, finalChoice,
    wrongByRoom, recentWrongByRoom, solvedArtifacts, observations, secretsFound, pointsDone,
    debatesCleared, evidenceIds, roomFlags, notebook
  });
}

function restoreRun(saved) {
  roomIndex = saved.roomIndex;
  phase = saved.phase;
  const fallback = ROOMS[roomIndex].spawn[phase === 'return' ? 'rewind' : 'forward'];
  spawnX = saved.playerX ?? fallback.x;
  spawnY = saved.playerY ?? fallback.y;
  openingShown = saved.openingShown;
  worldRewritten = saved.worldRewritten;
  toolIndex = clamp(saved.toolIndex, 0, TOOLS.length - 1);
  noise = saved.noise;
  coherence = saved.coherence;
  bestCoherence = saved.bestCoherence;
  errors = saved.errors;
  surveyScore = saved.surveyScore;
  rewindSeconds = saved.rewindSeconds;
  litStones = saved.litStones;
  ritualSunDone = saved.ritualSunDone;
  ritualOrderDone = saved.ritualOrderDone;
  hiddenMeriDialog = saved.hiddenMeriDialog;
  finalChoice = saved.finalChoice || '';
  wrongByRoom = saved.wrongByRoom;
  recentWrongByRoom = saved.recentWrongByRoom;
  solvedArtifacts = saved.solvedArtifacts;
  observations = saved.observations;
  secretsFound = saved.secretsFound;
  pointsDone = saved.pointsDone;
  debatesCleared = saved.debatesCleared || new Set();
  evidenceIds = saved.evidenceIds || new Set();
  roomFlags = saved.roomFlags;
  notebook = saved.notebook;
}

function modalOpen() {
  return Boolean(titleView || bagView || inspectView || puzzleView || debateView || pauseView || settingsView || helpView || endingView || choiceView);
}
function canUseHudAction() {
  return appMode === 'play' && (state === 'explore' || state === 'rewind') && !modalOpen() && !transitionPending;
}
function noiseBarColor(v) { return v >= 80 ? 0xff5a5a : v >= 60 ? 0xff9b42 : v >= 30 ? 0xffd36a : 0x4ad4c4; }
function rewindEfficiency(s) { return s <= 55 ? '迅捷' : s <= 115 ? '稳健' : '迟缓'; }
function loopLabel(n) { return n <= 1 ? '周目 Ⅰ' : n === 2 ? '周目 Ⅱ · 凯布利之印' : '周目 ' + n + ' · 破晓行者'; }

function currentMusicSpec() {
  const room = currentRoom();
  if (appMode === 'title') {
    return meta.loopCount >= 2
      ? { spec: { mood: 'mystery', seed: 'nk-title-loop2', tempo: 68, bars: 8 }, intensity: 0.48 }
      : { spec: { mood: 'mystery', seed: 'nk-title-loop1', tempo: 72, bars: 8 }, intensity: 0.35 };
  }
  if (phase === 'epilogue') return { spec: room.music.forward, intensity: 0.65 };
  if (phase === 'return') return { spec: room.music.rewind, intensity: clamp(0.68 + noise / 250, 0.55, 0.96) };
  const ratio = room.artifacts.length ? solvedMainCount(room) / room.artifacts.length : 0.4;
  return { spec: room.music.forward, intensity: clamp(0.32 + ratio * 0.38 + noise / 300, 0.28, 0.9) };
}

function syncMusicIntensity() {
  if (audio && appMode === 'play') audio.setIntensity(currentMusicSpec().intensity);
}

// ---------------------------------------------------------------------------
// HUD / 五格工具栏
// ---------------------------------------------------------------------------
function setInfo(text) {
  if (hudInfo && !hudInfo.isDisposed && lastInfoText !== text) {
    lastInfoText = text;
    hudInfo.text = text.length > 22 ? text.slice(0, 22) + '…' : text;
  }
}

function updateHotbarVisuals() {
  for (let i = 0; i < hotbarSlots.length; i += 1) {
    const slot = hotbarSlots[i];
    if (!slot || slot.bg.isDisposed) continue;
    const active = i === toolIndex;
    const eyeGlow = i === 2 && hasEyeUnlocked();
    const g = slot.bg.graphics.clear();
    g.beginFill(active ? 0x3b2c1a : 0x161221, active ? 0.95 : 0.85)
      .drawRoundRect(-11, -11, 22, 22, 4).endFill();
    g.lineStyle(active ? 1.5 : 0.9, active ? 0xffd36a : eyeGlow ? 0x7ef2e2 : 0x6e5942, active ? 1 : 0.72)
      .drawRoundRect(-11, -11, 22, 22, 4);
    if (slot.keyLabel && !slot.keyLabel.isDisposed) slot.keyLabel.color = active ? 0xffd36a : eyeGlow ? 0x7ef2e2 : 0xc2b293;
  }
}

function updateHud() {
  if (!hudProgress || hudProgress.isDisposed) return;
  hudProgress.text = '文物 ' + totalSolvedCount() + '/' + TOTAL_MAIN_ARTIFACTS + ' · 证物 ' + evidenceIds.size;
  if (hudCoherence && !hudCoherence.isDisposed) {
    hudCoherence.text = '脉络 ×' + coherence + ' · 考据 ' + surveyScore;
    hudCoherence.color = coherence >= 2 ? 0xffd36a : 0xb9e9e2;
  }
  if (hudNoiseLabel && !hudNoiseLabel.isDisposed) {
    hudNoiseLabel.text = '扰动 ' + noise;
    hudNoiseLabel.color = noise >= 60 ? 0xff9b7a : noise >= 30 ? 0xffd36a : 0x9be8dc;
  }
  if (noiseBar && !noiseBar.isDisposed) { noiseBar.value = noise; noiseBar.color = noiseBarColor(noise); }
  if (hudPhase && !hudPhase.isDisposed) {
    hudPhase.text = phase === 'epilogue' ? '终章' : phase === 'return' ? '夜航返阳' : loopLabel(meta.loopCount).slice(0, 4);
    hudPhase.color = phase === 'return' ? 0x7ef2e2 : meta.loopCount >= 2 ? 0x9efcf0 : 0xffd36a;
  }
  if (muteButton && !muteButton.isDisposed) muteButton.label.text = settings.muted ? '静音' : '音效';
  if (hotbarSlots[4]?.badge && !hotbarSlots[4].badge.isDisposed) {
    const n = totalNotes();
    hotbarSlots[4].badge.text = n > 0 ? String(n) : '';
  }
  if (rewindPill && !rewindPill.isDisposed) rewindPill.visible = phase === 'return';
  if (rewindTimerText && !rewindTimerText.isDisposed) {
    rewindTimerText.visible = phase === 'return';
    const sec = Math.round(rewindSeconds * 10) / 10;
    rewindTimerText.text = '夜航 ' + sec.toFixed(1) + 's · ' + rewindEfficiency(sec);
  }
  updateHotbarVisuals();
}

function positionPlayerTool() {
  if (!playerTool || playerTool.isDisposed || !player || player.isDisposed) return;
  const swing = toolSwing > 0 ? Math.sin(toolSwing * Math.PI) * 5 : 0;
  playerTool.x = player.x + facingSide * (12 + swing);
  playerTool.y = player.y + 3 - swing * 0.4;
  playerTool.rotation = toolSwing > 0 ? facingSide * Math.sin(toolSwing * Math.PI) * 42 : 0;
  playerTool.scaleX = facingSide;
}

async function updatePlayerTool(game) {
  const token = ++playerToolToken;
  if (playerTool && !playerTool.isDisposed) game.remove(playerTool);
  playerTool = undefined;
  const url = TOOL_ASSETS[TOOLS[toolIndex].id];
  if (!url || !player || player.isDisposed) return;
  try {
    const icon = await game.image(url, { x: player.x + facingSide * 12, y: player.y + 3, width: 15, height: 15, smooth: false, layer: 'world' });
    if (token !== playerToolToken || icon.isDisposed || !player || player.isDisposed) {
      if (!icon.isDisposed) game.remove(icon);
      return;
    }
    playerTool = icon;
    positionPlayerTool();
    game.toFront(playerTool);
  } catch {}
}

function selectTool(game, index, triggerOnClick = false) {
  if (!canUseHudAction()) return;
  const prev = toolIndex;
  toolIndex = clamp(index, 0, TOOLS.length - 1);
  if (toolIndex !== prev) {
    audio?.playSfx('ui_click', { volume: 0.4 });
    updateHud();
    void updatePlayerTool(game);
    const t = TOOLS[toolIndex];
    const suffix = t.id === 'lamp' && hasEyeUnlocked() ? ' · 显影之眼' : '';
    setInfo('手持：' + t.name + suffix + '（' + t.verb + '）');
  }
  if (triggerOnClick) {
    if (TOOLS[toolIndex].id === 'book') openNotebook(game);
    else if (TOOLS[toolIndex].id === 'compass' && prev === toolIndex) useCompass(game);
  }
}

// ---------------------------------------------------------------------------
// 噪声视觉与环境氛围
// ---------------------------------------------------------------------------
function refreshNoiseVisuals() {
  for (const fake of noiseVisuals.fakeClues) {
    if (!fake.sprite || fake.sprite.isDisposed) continue;
    fake.sprite.visible = noise >= 30 && !solvedArtifacts[roomIndex].has(fake.artifactId);
  }
  for (const phantom of noiseVisuals.phantoms) {
    if (!phantom.sprite || phantom.sprite.isDisposed) continue;
    phantom.sprite.visible = noise >= 60;
  }
  if (noiseVisuals.gate) {
    const visible = noise >= 80;
    if (noiseVisuals.gate.sprite && !noiseVisuals.gate.sprite.isDisposed) noiseVisuals.gate.sprite.visible = visible;
    if (noiseVisuals.gate.label && !noiseVisuals.gate.label.isDisposed) noiseVisuals.gate.label.visible = visible;
  }
}

function addNoise(amount, game) {
  const before = noise;
  noise = clamp(noise + amount, 0, 100);
  refreshNoiseVisuals();
  syncMusicIntensity();
  if (before < 30 && noise >= 30) notify(game, '扰动升高：赝造的墨迹浮现在石碑旁。', { color: 0xffd36a });
  if (before < 60 && noise >= 60) notify(game, '扰动升高：廊间映出游移的幻象。', { color: 0xff9b42 });
  if (before < 80 && noise >= 80) notify(game, '扰动过盛：扭曲的虚门显形了！', { color: 0xff6b6b });
}

async function loadPropSprite(game, url, x, y, w, h, fallback) {
  try { return await game.image(url, { x, y, width: w, height: h, smooth: false, layer: 'world' }); }
  catch { return fallback(); }
}

function bindWorldTap(game, node, action, isNear) {
  if (!node || node.isDisposed) return;
  game.onTap(node, () => {
    if (!canUseHudAction()) return;
    if (!isNear || isNear()) action();
    else notify(game, '再靠近一些即可查验。', { seconds: 1.1 });
  });
}

function createNoiseVisuals(game, room) {
  noiseVisuals = { fakeClues: [], phantoms: [], gate: undefined };
  const unsolved = artifacts.filter(record => !solvedArtifacts[roomIndex].has(record.id));
  unsolved.forEach((record, index) => {
    const wrongChoices = record.choices.filter(choice => String(choice) !== String(record.answer));
    if (!wrongChoices.length) return;
    const fake = wrongChoices[(index + roomIndex) % wrongChoices.length];
    const sprite = game.text('伪证：' + fake + ' ?', { x: record.x, y: record.y + 28, size: 6, color: 0xff8c8c, align: 'center', layer: 'world' });
    sprite.visible = false;
    noiseVisuals.fakeClues.push({ sprite, artifactId: record.id, seed: index * 0.9 });
  });
  [{ rx: 0.24, ry: 0.34 }, { rx: 0.74, ry: 0.62 }, { rx: 0.46, ry: 0.78 }].forEach((spot, index) => {
    const x = Math.round(worldWidth * spot.rx), y = Math.round(worldHeight * spot.ry);
    const sprite = game.sprite(g => {
      g.beginFill(0xd7a6ff, 0.35).drawCircle(0, 0, index % 2 === 0 ? 10 : 7).endFill();
      g.beginFill(0x7ef2e2, 0.5).drawCircle(0, 0, 3).endFill();
    }, game.world);
    sprite.x = x; sprite.y = y; sprite.alpha = 0; sprite.visible = false;
    noiseVisuals.phantoms.push({ sprite, x, y, seed: index * 1.7 });
  });
  if (room.noiseGate) {
    const gate = room.noiseGate;
    const placeholder = game.rect(gate.x, gate.y, 18, 48, 0xff7059);
    const label = game.text('FALSE', { x: gate.x, y: gate.y - 36, size: 6, color: 0xff9b85, align: 'center', layer: 'world' });
    placeholder.visible = false; label.visible = false;
    noiseVisuals.gate = { sprite: placeholder, label };
    const rIdx = roomIndex;
    void loadPropSprite(game, './assets/gate-false.png', gate.x, gate.y, 26, 52, () => placeholder).then(art => {
      if (art === placeholder || rIdx !== roomIndex) { if (art !== placeholder && !art.isDisposed) game.remove(art); return; }
      if (!placeholder.isDisposed) game.remove(placeholder);
      noiseVisuals.gate.sprite = art;
      bindWorldTap(game, art, () => useGate(game, gate), () => nearPoint(gate.x, gate.y, 64));
      refreshNoiseVisuals();
      if (player && !player.isDisposed) game.toFront(player);
    });
  }
  refreshNoiseVisuals();
}

function animateNoiseVisuals(dt) {
  for (const f of noiseVisuals.fakeClues) {
    if (f.sprite?.visible && !f.sprite.isDisposed) { f.seed += dt * 2.4; f.sprite.alpha = 0.5 + Math.sin(f.seed) * 0.28; }
  }
  for (const p of noiseVisuals.phantoms) {
    if (p.sprite?.visible && !p.sprite.isDisposed) {
      p.seed += dt * 1.3;
      p.sprite.alpha = 0.2 + (Math.sin(p.seed) + 1) * 0.16;
      p.sprite.x = p.x + Math.sin(p.seed * 0.8) * 14;
      p.sprite.y = p.y + Math.cos(p.seed * 0.6) * 8;
    }
  }
}

function drawDustMotes(game, count = 26, width = worldWidth, height = worldHeight, layer = game.world) {
  dustMotes = [];
  const returning = phase === 'return' && appMode === 'play';
  const epilogue = phase === 'epilogue';
  for (let i = 0; i < count; i += 1) {
    const x = 12 + ((i * 83 + roomIndex * 47) % Math.max(24, width - 24));
    const y = 12 + ((i * 37) % Math.max(24, height - 24));
    const col = epilogue ? 0xfff0a8 : returning ? 0x7ef2e2 : 0xffdf8a;
    const mote = game.circle(x, y, i % 3 === 0 ? 1.4 : 0.9, col, layer);
    mote.alpha = returning ? 0.22 : 0.24;
    dustMotes.push({ sprite: mote, baseX: x, maxH: height, phase: i * 0.7, speed: 3 + (i % 4) });
  }
}

function animateDustMotes(dt) {
  for (const m of dustMotes) {
    if (!m.sprite || m.sprite.isDisposed) continue;
    m.phase += dt * m.speed;
    m.sprite.x = m.baseX + Math.sin(m.phase) * 4;
    m.sprite.y -= dt * (2.2 + (m.speed % 3) * 0.45);
    if (m.sprite.y < 6) m.sprite.y = m.maxH - 10;
    m.sprite.alpha = 0.14 + (Math.sin(m.phase * 0.8) + 1) * 0.08;
  }
}

async function createBraziers(game, room) {
  braziersRuntime = [];
  const activeRoom = roomIndex;
  (room.braziers || []).forEach((pos, i) => {
    const glow = game.sprite(g => {
      g.beginRadialGradientFill(0, 0, 32, [
        { offset: 0, color: phase === 'return' ? 0x5eece0 : 0xffb84d, alpha: 0.26 },
        { offset: 0.6, color: phase === 'return' ? 0x36b5a9 : 0xff8030, alpha: 0.08 },
        { offset: 1, color: 0x000000, alpha: 0 }
      ]).drawCircle(0, 0, 32).endFill();
    }, game.world);
    glow.x = pos.x; glow.y = pos.y - 4;
    braziersRuntime.push({ glow, seed: i * 1.4 });
    void loadPropSprite(game, './assets/prop-brazier.png', pos.x, pos.y, 18, 24, () => game.rect(pos.x, pos.y, 10, 14, 0xffaa42)).then(art => {
      if (activeRoom !== roomIndex || appMode !== 'play') { if (!art.isDisposed) game.remove(art); return; }
      if (player && !player.isDisposed) game.toFront(player);
    });
  });
}

function animateBraziers(time) {
  for (const b of braziersRuntime) {
    if (!b.glow || b.glow.isDisposed) continue;
    const flick = 0.85 + Math.sin(time * 7 + b.seed) * 0.1 + Math.sin(time * 13 + b.seed * 2) * 0.05;
    b.glow.scaleX = flick; b.glow.scaleY = flick;
    b.glow.alpha = 0.72 + Math.sin(time * 9 + b.seed) * 0.14;
  }
}

function drawLightOverlay(game, room) {
  if (room.decor !== 'hatshepsut') return;
  game.sprite(g => {
    g.beginFill(0xffe7a0, 0.14).drawCircle(304, 26, 22).endFill();
    g.beginFill(0xffe7a0, 0.06).drawRect(32, 32, 576, 96).endFill();
    g.beginFill(0x9be8dc, 0.06).drawRect(32, 160, 576, 128).endFill();
    g.beginFill(0xffb86a, 0.06).drawRect(32, 320, 576, 128).endFill();
  }, game.world);
}

function clearCompassSonar(game) {
  for (const node of compassNodes) if (node && !node.isDisposed) game.remove(node);
  compassNodes = [];
}

function spawnCompassSonar(game, route) {
  clearCompassSonar(game);
  if (!route?.path?.length) return;
  const maxDots = Math.min(route.path.length, 10);
  for (let i = 0; i < maxDots; i += 1) {
    const pt = route.path[i], isEnd = i === maxDots - 1;
    const dot = game.sprite(g => {
      g.beginFill(isEnd ? 0xffd36a : 0xff9de0, isEnd ? 0.9 : 0.72).drawCircle(0, 0, isEnd ? 5 : 3).endFill();
      if (isEnd) g.lineStyle(1.2, 0xfff5c4, 0.9).drawCircle(0, 0, 8);
    }, game.world);
    dot.x = pt.x; dot.y = pt.y; dot.alpha = 0;
    compassNodes.push(dot);
    void game.tween(dot).wait(i * 0.08).to({ alpha: 1, scaleX: 1.25, scaleY: 1.25 }, 0.22).wait(1.5).to({ alpha: 0, scaleX: 0.6, scaleY: 0.6 }, 0.5).call(() => {
      if (!dot.isDisposed) game.remove(dot);
    });
  }
}

function showChapterBanner(game, room) {
  const subtitle = phase === 'return' ? room.rewindSubtitle : room.subtitle;
  const banner = game.sprite(g => {
    g.beginFill(0x130e1d, 0.92).drawRoundRect(-114, -22, 228, 44, 5).endFill();
    g.lineStyle(1.3, phase === 'return' ? 0x7ef2e2 : 0xe8b84e, 0.92).drawRoundRect(-114, -22, 228, 44, 5);
    g.lineStyle(0.8, 0x2f5e6e, 0.65).drawRoundRect(-111, -19, 222, 38, 4);
  }, game.ui);
  if (room.era) game.text(room.era, { x: 0, y: -17, size: 5.5, color: phase === 'return' ? 0x9be8dc : 0xcfb27a, align: 'center', layer: banner });
  game.text(room.chapter + ' · ' + room.title.replace(/^第.幕\s*·\s*|^隐藏终章\s*·\s*/, ''), {
    x: 0, y: -8, size: 9.5, color: phase === 'return' ? 0x7ef2e2 : 0xffd36a, bold: true, align: 'center', layer: banner
  });
  game.text(subtitle || '', { x: 0, y: 6, size: 6.1, color: 0xf3e4c2, align: 'center', layer: banner });
  game.pin(banner, { centerX: 0, centerY: -4 });
  banner.alpha = 0;
  void game.tween(banner).to({ alpha: 1 }, 0.25).wait(2.0).to({ alpha: 0 }, 0.45).call(() => {
    if (!banner.isDisposed) game.remove(banner);
  });
}

async function drawBackdrop(game, room) {
  const returning = phase === 'return';
  game.rect(worldWidth / 2, worldHeight / 2, worldWidth, worldHeight, room.ground[returning ? 'rewind' : 'forward']);
  const url = room.background?.[returning ? 'rewind' : 'forward'];
  if (url) {
    try { await game.image(url, { x: worldWidth / 2, y: worldHeight / 2, width: worldWidth, height: worldHeight, smooth: false, layer: 'world' }); }
    catch {}
  }
}

// ---------------------------------------------------------------------------
// 地图动态状态
// ---------------------------------------------------------------------------
function setTiles(list, ch, dramatic = false, game = undefined) {
  let changed = false;
  for (const [col, row] of list) {
    if (roomMap.at(col, row) !== ch) {
      roomMap.set(col, row, ch);
      changed = true;
      if (dramatic && game) {
        game.burst((col + 0.5) * TILE, (row + 0.5) * TILE, { color: ch === '.' ? 0xf2cf8a : 0x7ef2e2, count: 10, speed: 48, life: 0.48, size: 1.6, gravity: 28 });
      }
    }
  }
  if (changed && tileArt) tileArt.redraw();
  if (changed && dramatic && game) { game.shake(3, 0.22); audio?.playSfx('door', { volume: 0.55 }); }
}

function applyRoomStateToMap() {
  const room = currentRoom();
  if (room.id === 'karnak') {
    if (solvedMainCount(room) >= (room.secret?.revealAtSolved || 2)) {
      for (let c = 8; c <= 11; c += 1) if (roomMap.at(c, 9) === 'S') roomMap.set(c, 9, '.');
    }
  } else if (room.id === 'valley') {
    if (hasMentorPage()) roomMap.set(3, 4, '.');
  } else if (room.id === 'ramses') {
    if (phase === 'return') {
      setTiles([[12, 11], [13, 11], [3, 10]], '.');
      setTiles([[3, 5], [3, 8], [6, 5], [7, 5], [10, 8], [11, 8], [14, 8]], 'D');
    } else {
      if (solvedArtifacts[ROOM_INDEX_RAMSES].has('kadesh-draft')) setTiles([[6, 5], [7, 5]], '.');
      if (solvedArtifacts[ROOM_INDEX_RAMSES].has('black-book')) setTiles([[10, 8], [11, 8]], '.');
      if (solvedArtifacts[ROOM_INDEX_RAMSES].has('abu-simbel')) setTiles([[14, 8]], '.');
      if (roomFlags[ROOM_INDEX_RAMSES].ramsesOrderSolved) {
        setTiles([[12, 11], [13, 11]], '.');
        setTiles([[6, 5], [7, 5], [10, 8], [11, 8]], 'D');
      }
    }
  } else if (room.id === 'sanctum') {
    if (phase === 'return') {
      setTiles([[5, 4], [6, 4], [8, 9], [9, 9]], '#');
      setTiles([[12, 4], [13, 4], [3, 9], [4, 9]], '.');
    }
  }
  if (tileArt) tileArt.redraw();
}

// ---------------------------------------------------------------------------
// 文物三层查验
// ---------------------------------------------------------------------------
function makeObjectSprite(game, item) {
  return item.kind === 'orb' ? game.circle(item.x, item.y, 12, 0xd9a84e) : game.rect(item.x, item.y, 24, 24, 0xb66e4c);
}
function artifactVisualState(rec) {
  const n = obsSet(rec.roomIndex, rec.id).size;
  return n <= 0 ? 'sealed' : n < rec.steps.length ? 'cracked' : 'revealed';
}
function artifactAssetUrl(rec, st) {
  return rec.kind === 'orb' ? './assets/artifact-orb-' + st + '.png' : './assets/artifact-' + st + '.png';
}
function refreshArtifactVisual(rec) {
  if (!rec || rec.roomIndex !== roomIndex || solvedArtifacts[rec.roomIndex].has(rec.id)) return;
  const done = obsSet(rec.roomIndex, rec.id);
  if (rec.sprite && !rec.sprite.isDisposed) rec.sprite.alpha = done.size === 0 ? 0.86 : done.size < rec.steps.length ? 0.96 : 1;
  if (rec.marker && !rec.marker.isDisposed) rec.marker.color = done.size >= rec.steps.length ? 0xffdf7a : 0xfff4c2;
  if (rec.aura && !rec.aura.isDisposed) rec.aura.visible = done.size >= rec.steps.length;
  if (rec.pips && !rec.pips.isDisposed) {
    const g = rec.pips.graphics.clear();
    for (let i = 0; i < rec.steps.length; i += 1) {
      const px = (i - 1) * 7, toolDef = TOOLS.find(t => t.id === rec.steps[i].tool);
      g.beginFill(0x140e1c, 0.85).drawCircle(px, 0, 3.2).endFill();
      g.beginFill(done.has(i) ? (toolDef?.color || 0xffd36a) : 0x4b4359, done.has(i) ? 1 : 0.8).drawCircle(px, 0, 2.2).endFill();
    }
  }
}

async function loadRelicArt(game, rec) {
  if (!rec || rec.roomIndex !== roomIndex || solvedArtifacts[rec.roomIndex].has(rec.id) || !rec.sprite) return;
  const st = artifactVisualState(rec);
  if (rec.artState === st && rec.artLoaded) return;
  rec.artState = st; rec.artLoaded = false;
  const rev = (rec.artRevision || 0) + 1;
  rec.artRevision = rev;
  try {
    const art = await game.image(artifactAssetUrl(rec, st), { x: rec.x, y: rec.y, width: 36, height: 36, smooth: false, layer: 'world' });
    if (rev !== rec.artRevision || solvedArtifacts[rec.roomIndex].has(rec.id) || !rec.sprite || rec.sprite.isDisposed || rec.roomIndex !== roomIndex) {
      game.remove(art); return;
    }
    const old = rec.sprite; rec.sprite = art; rec.artLoaded = true;
    if (!old.isDisposed) game.remove(old);
    bindWorldTap(game, art, () => useToolOnArtifact(game, rec, TOOLS[toolIndex]), () => nearPoint(rec.x, rec.y, (rec.radius || 44) + 16));
    if (rec.aura && !rec.aura.isDisposed) game.toFront(rec.aura);
    game.toFront(art);
    if (rec.marker && !rec.marker.isDisposed) game.toFront(rec.marker);
    if (rec.pips && !rec.pips.isDisposed) game.toFront(rec.pips);
    if (rec.glyphSprite && !rec.glyphSprite.isDisposed) game.toFront(rec.glyphSprite);
    if (player && !player.isDisposed) game.toFront(player);
    refreshArtifactVisual(rec);
  } catch { rec.artLoaded = true; }
}

async function loadArtifactGlyph(game, rec) {
  const url = GLYPH_ASSETS[ARTIFACT_GLYPHS[rec.id]];
  if (!url || rec.glyphSprite) return;
  try {
    const sp = await game.image(url, { x: rec.x, y: rec.y - 25, width: 15, height: 15, smooth: false, layer: 'world' });
    if (solvedArtifacts[rec.roomIndex].has(rec.id) || rec.roomIndex !== roomIndex) { game.remove(sp); return; }
    rec.glyphSprite = sp; rec.glyphBaseY = rec.y - 25;
    if (player && !player.isDisposed) game.toFront(player);
  } catch {}
}

function drawArtifact(game, item) {
  if (solvedArtifacts[roomIndex].has(item.id)) return;
  const shadow = game.sprite(g => { g.beginFill(0x100b18, 0.36).drawEllipse(-13, -5, 26, 10).endFill(); }, game.world);
  shadow.x = item.x; shadow.y = item.y + 15;
  const aura = game.sprite(g => {
    g.beginRadialGradientFill(0, 0, 26, [{ offset: 0, color: 0xffd36a, alpha: 0.45 }, { offset: 1, color: 0xffd36a, alpha: 0 }]).drawCircle(0, 0, 26).endFill();
  }, game.world);
  aura.x = item.x; aura.y = item.y; aura.visible = false;
  const sprite = makeObjectSprite(game, item);
  const marker = game.text(item.symbol, { x: item.x, y: item.y - 6, size: 11, color: 0xfff4c2, align: 'center', layer: 'world' });
  const pips = game.sprite(() => {}, game.world);
  pips.x = item.x; pips.y = item.y + 20;
  const rec = { ...item, roomIndex, sprite, shadow, aura, marker, pips, glyphBaseY: item.y - 25 };
  artifacts.push(rec);
  bindWorldTap(game, sprite, () => useToolOnArtifact(game, rec, TOOLS[toolIndex]), () => nearPoint(rec.x, rec.y, (rec.radius || 44) + 16));
  refreshArtifactVisual(rec);
  void loadRelicArt(game, rec);
  void loadArtifactGlyph(game, rec);
}

function useToolOnArtifact(game, rec, tool) {
  toolSwing = 1;
  const done = obsSet(roomIndex, rec.id);
  if (done.size >= rec.steps.length) { openInspect(game, rec); return; }
  const stepIndex = rec.steps.findIndex((s, i) => !done.has(i) && s.tool === tool.id);
  if (stepIndex === -1) {
    const first = rec.steps.findIndex((_, i) => !done.has(i));
    const need = TOOLS.find(t => t.id === rec.steps[first].tool);
    notify(game, '「' + rec.name + '」须用 ' + need.name + '（' + need.key + '）查验。', { color: need.color });
    audio?.playSfx('gate_locked', { volume: 0.3 });
    return;
  }
  done.add(stepIndex);
  const step = rec.steps[stepIndex];
  recordNote('artifacts', rec.name + ' · ' + tool.verb, step.text);
  setInfo(step.text);
  notify(game, step.text, { seconds: 2.2, color: tool.color });
  if (tool.id === 'brush') { audio?.playSfx('brush', { volume: 0.55 }); game.burst(rec.x, rec.y, { color: 0xe6b67a, count: 14, speed: 52, life: 0.48, size: 1.8 }); }
  else if (tool.id === 'ruler') { audio?.playSfx('ruler', { volume: 0.55 }); game.burst(rec.x, rec.y, { color: 0x7ef2e2, count: 12, speed: 46, life: 0.42, size: 1.4 }); }
  else { audio?.playSfx('lamp', { volume: 0.55 }); game.flash(0xffe68a, 0.08); game.burst(rec.x, rec.y, { color: 0xffe27a, count: 16, speed: 58, life: 0.52, size: 1.6 }); }
  refreshArtifactVisual(rec);
  void loadRelicArt(game, rec);
  updateHud();
  persistRun(game);
  if (done.size >= rec.steps.length) {
    notify(game, '三层证词齐备，开始释读「' + rec.name + '」。', { color: 0xffd36a });
    openInspect(game, rec);
  }
}

// ---------------------------------------------------------------------------
// 弹窗：观察记录 / 谜题 / 出证质问 / 终局抉择 / 纸草手札 / 暂停 / 设置 / 指南
// ---------------------------------------------------------------------------
function paragraphStyle(maxLines, lineHeight) {
  return { fontFamilies: ['sans-serif'], maxLines, lineHeight, density: renderPixelRatio };
}
function closeInspectViewOnly() { if (inspectView) inspectView.close(); inspectView = undefined; }
function closeInspect() { closeInspectViewOnly(); if (state === 'inspect') state = phase === 'return' ? 'rewind' : 'explore'; focusStage(); }

function openInspect(game, rec) {
  if (inspectView) return;
  const done = obsSet(roomIndex, rec.id);
  const summary = rec.steps.map((s, i) => (done.has(i) ? '✓ ' : '○ ') + TOOLS.find(t => t.id === s.tool).verb + '：' + s.text).join('\n');
  const glyphUrl = GLYPH_ASSETS[ARTIFACT_GLYPHS[rec.id]];
  state = 'inspect';
  try {
    inspectView = game.show({
      label: rec.name, modal: true, skin: EGYPT_SKIN,
      root: {
        type: 'panel', anchor: 'center', card: true, width: 304, height: 160, padding: 8, gap: 3,
        layout: 'column', align: 'center', justify: 'center', border: { color: 0xe8b84e, width: 1.3 },
        children: [
          { type: 'panel', width: 'fill', height: 22, gap: 6, layout: 'row', align: 'center', justify: 'center', children: [
            ...(glyphUrl ? [{ type: 'image', src: glyphUrl, width: 18, height: 18 }] : []),
            { type: 'text', name: 'title', text: rec.name, width: 210, height: 18, size: 11, color: 0xffd36a, bold: true, align: 'center' }
          ] },
          ...(rec.source ? [{ type: 'text', text: rec.source, width: 'fill', height: 10, size: 6.2, color: 0x7ef2e2, align: 'center' }] : []),
          { type: 'image', src: './assets/ornament-lotus.png', width: 96, height: 9 },
          { type: 'text', name: 'body', text: summary, width: 'fill', height: 48, size: 7, color: 0xf5e6c4, align: 'left', paragraph: paragraphStyle(4, 11) },
          { type: 'text', text: '三层读史已完。妄断会惊扰回声并打断脉络。', width: 'fill', height: 12, size: 6.5, color: 0xcfb27a, align: 'center' },
          { type: 'panel', width: 'fill', height: 24, gap: 8, layout: 'row', align: 'center', justify: 'center', children: [
            { type: 'button', name: 'leave', text: '再察一番', width: 88, height: 22, size: 9, color: 0x3b3646 },
            { type: 'button', name: 'start', text: '释读铭文', width: 92, height: 22, size: 9, color: 0xffd36a, textColor: 0x1a1324 }
          ] }
        ]
      }
    }, {
      initialFocus: 'start', paragraphCache: viewParagraphCache(game),
      dismiss: () => closeInspect(), state: () => ({ ok: true }),
      bind: {
        body: { text: () => summary },
        start: { tap: () => { audio?.playSfx('ui_click', { volume: 0.45 }); closeInspectViewOnly(); openArtifactPuzzle(game, rec); } },
        leave: { tap: () => { audio?.playSfx('ui_click', { volume: 0.35 }); closeInspect(); } }
      }
    });
  } catch { inspectView = undefined; state = phase === 'return' ? 'rewind' : 'explore'; }
}

function closePuzzle() {
  if (puzzleView) puzzleView.close();
  puzzleView = undefined; puzzleState = undefined;
  if (state === 'puzzle') state = phase === 'return' ? 'rewind' : 'explore';
  focusStage();
}

function openPuzzle(game, config) {
  if (puzzleView) { puzzleView.close(); puzzleView = undefined; }
  const ordering = config.order !== undefined;
  puzzleState = {
    selected: undefined, placed: [], attempts: 0, ordering, choiceCount: config.choices.length,
    message: ordering ? '按顺序点选三项（Backspace 撤回）。' : '细读题面，可按 1-4 选定、Enter 勘定。',
    choose: null, undo: null, confirm: null
  };
  state = 'puzzle';
  const refresh = () => puzzleView && puzzleView.refresh();
  const choiceText = i => String(config.choices[i]);
  const hintText = () => typeof config.hint === 'function' ? config.hint() : config.hint;
  const fakeHint = () => {
    if (ordering || noise < 30) return '';
    const wrong = config.choices.findIndex((_, i) => !config.isCorrect(i));
    return wrong < 0 ? '' : ' 沙间低语：或许该选「' + choiceText(wrong) + '」……';
  };
  const choose = i => {
    if (i < 0 || i >= config.choices.length) return;
    if (ordering) {
      if (puzzleState.placed.includes(i)) return;
      puzzleState.placed.push(i);
      puzzleState.message = puzzleState.placed.length === config.order.length ? '三项已就位，确认提交。' : '已置入「' + choiceText(i) + '」。';
    } else {
      puzzleState.selected = i;
      puzzleState.message = '已选定「' + choiceText(i) + '」，确认勘定。';
    }
    audio?.playSfx('ui_click', { volume: 0.36 });
    refresh();
  };
  const undo = () => {
    if (!ordering) return;
    const rm = puzzleState.placed.pop();
    if (rm !== undefined) { audio?.playSfx('ui_click', { volume: 0.3 }); puzzleState.message = '已撤回「' + choiceText(rm) + '」。'; refresh(); }
  };
  const confirm = () => {
    const ready = ordering ? puzzleState.placed.length === config.order.length : puzzleState.selected !== undefined;
    if (!ready) { puzzleState.message = ordering ? '请先填满三个位置。' : '请先选定一项。'; refresh(); return; }
    puzzleState.attempts += 1;
    const ok = ordering ? config.order.every((l, i) => l === choiceText(puzzleState.placed[i])) : config.isCorrect(puzzleState.selected);
    if (ok) { closePuzzle(); config.onSolved(game); return; }
    errors += 1; wrongByRoom[roomIndex] += 1; recentWrongByRoom[roomIndex] += 1; coherence = 0;
    const prev = noise; addNoise(15, game);
    game.shake(4, 0.2); game.flash(0xff5a5a, 0.14); audio?.playSfx('error', { volume: 0.65 });
    puzzleState.message = (ordering ? '次序不对' : '勘定有误') + '（扰动 +' + (noise - prev) + '）。' + (puzzleState.attempts >= 2 ? hintText() : '再细读铭文证词。');
    updateHud(); persistRun(game); refresh();
  };
  puzzleState.choose = choose; puzzleState.undo = undo; puzzleState.confirm = confirm;

  const bind = {
    prompt: { text: () => config.prompt },
    message: { text: () => puzzleState.message },
    hint: { tap: () => { audio?.playSfx('ui_click', { volume: 0.35 }); puzzleState.message = hintText() + fakeHint(); refresh(); } },
    confirm: { tap: confirm },
    cancel: { tap: () => { audio?.playSfx('ui_click', { volume: 0.3 }); closePuzzle(); } }
  };
  if (ordering) {
    bind.order = { text: () => config.order.map((_, i) => puzzleState.placed[i] === undefined ? '〔空位〕' : choiceText(puzzleState.placed[i])).join(' → ') };
    bind.undo = { disabled: () => puzzleState.placed.length === 0, tap: undo };
  } else {
    bind.selection = { text: () => puzzleState.selected === undefined ? '尚未选定' : '当前选定：' + choiceText(puzzleState.selected) };
  }
  config.choices.forEach((_, i) => {
    bind['choice' + i] = {
      tap: () => choose(i),
      color: () => ordering ? (puzzleState.placed.includes(i) ? 0x3b3646 : 0x264e5e) : (puzzleState.selected === i ? 0xd9a84e : 0x264e5e)
    };
    if (ordering) bind['choice' + i].disabled = () => puzzleState.placed.includes(i);
  });

  const choiceButtons = config.choices.map((c, i) => ({ type: 'button', name: 'choice' + i, text: String(c), width: ordering ? 90 : 69, height: 22, size: 7.0, color: 0x264e5e }));
  const actions = [
    ...(ordering ? [{ type: 'button', name: 'undo', text: '撤回', width: 48, height: 20, size: 8, color: 0x3b3646 }] : []),
    { type: 'button', name: 'hint', text: ordering ? '线索' : '提示', width: ordering ? 56 : 50, height: 20, size: 8, color: 0x3b3646 },
    { type: 'button', name: 'confirm', text: ordering ? '提交顺序' : '提交勘定', width: 78, height: 20, size: 8, color: 0xffd36a, textColor: 0x1a1324 },
    { type: 'button', name: 'cancel', text: '离开', width: 48, height: 20, size: 8, color: 0x3b3646 }
  ];
  try {
    puzzleView = game.show({
      label: config.title, modal: true, skin: EGYPT_SKIN,
      root: {
        type: 'panel', anchor: 'center', card: true, width: 304, height: 172, padding: 7, gap: 3,
        layout: 'column', align: 'center', justify: 'center', border: { color: 0xe8b84e, width: 1.3 },
        children: [
          { type: 'text', name: 'title', text: config.title, width: 'fill', height: 15, size: 10.5, color: 0xffd36a, bold: true, align: 'center' },
          ...(config.source ? [{ type: 'text', text: config.source, width: 'fill', height: 10, size: 6.2, color: 0x7ef2e2, align: 'center' }] : []),
          { type: 'text', name: 'prompt', text: config.prompt, width: 'fill', height: 34, size: 7, color: 0xfbf3df, align: 'center', paragraph: paragraphStyle(3, 10) },
          ...(ordering ? [{ type: 'text', name: 'order', text: '', width: 'fill', height: 15, size: 8.5, color: 0xffd36a, align: 'center' }] : []),
          { type: 'panel', name: 'choices', width: 'fill', height: 25, gap: 4, layout: 'row', align: 'center', justify: 'center', children: choiceButtons },
          ...(!ordering ? [{ type: 'text', name: 'selection', text: '', width: 'fill', height: 12, size: 7.5, color: 0xffd36a, align: 'center' }] : []),
          { type: 'text', name: 'message', text: '', width: 'fill', height: 22, size: 6.6, color: 0x9be8dc, align: 'center', paragraph: paragraphStyle(2, 9) },
          { type: 'panel', name: 'actions', width: 'fill', height: 21, gap: 5, layout: 'row', align: 'center', justify: 'center', children: actions }
        ]
      }
    }, {
      state: () => puzzleState, bind, initialFocus: 'confirm', paragraphCache: viewParagraphCache(game),
      dismiss: () => closePuzzle()
    });
  } catch { puzzleView = undefined; puzzleState = undefined; state = phase === 'return' ? 'rewind' : 'explore'; }
}

function openArtifactPuzzle(game, rec) {
  openPuzzle(game, {
    title: rec.name + ' · ' + (MINI_GAME_NAMES[rec.mini] || '铭文释读'),
    source: rec.source, prompt: rec.clue, choices: rec.choices, hint: rec.hint,
    isCorrect: i => String(rec.choices[i]) === String(rec.answer),
    onSolved: g => finishArtifact(g, rec)
  });
}

// ---------------------------------------------------------------------------
// 轻量化《逆转裁判》式【出证质问】系统
// ---------------------------------------------------------------------------
function closeDebate() {
  if (debateView) debateView.close();
  debateView = undefined;
  if (state === 'debate') state = phase === 'return' ? 'rewind' : 'explore';
  focusStage();
}

function openDebate(game, debateId) {
  const def = DEBATES[debateId];
  if (!def || debateView || debatesCleared.has(debateId)) return;
  const available = [...evidenceIds].filter(id => EVIDENCE[id]).slice(-4);
  // 保证本场质问所需证物始终在候选列表中
  for (const r of def.rounds) {
    if (evidenceIds.has(r.answer) && !available.includes(r.answer)) {
      available.shift();
      available.push(r.answer);
    }
  }
  if (available.length === 0) {
    notify(game, '手札中尚无证物，请先查验廊内圣碑！');
    return;
  }

  let roundIdx = 0;
  let picked = available[0];
  let statusMsg = '选择要出示的证物，戳破对方的辩护！';
  state = 'debate';
  audio?.playSfx('objection', { volume: 0.45 });

  const refresh = () => debateView && debateView.refresh();
  const present = () => {
    const round = def.rounds[roundIdx];
    if (picked === round.answer) {
      audio?.playSfx('objection', { volume: 0.72 });
      game.flash(0xffd36a, 0.16);
      game.shake(4, 0.2);
      surveyScore += 160;
      coherence += 1;
      bestCoherence = Math.max(bestCoherence, coherence);
      notify(game, '证词成立！「' + EVIDENCE[picked].title + '」', { color: 0xffd36a });
      roundIdx += 1;
      if (roundIdx >= def.rounds.length) {
        debatesCleared.add(debateId);
        closeDebate();
        void playDebateOutro(game, def);
        return;
      }
      statusMsg = '✓ ' + (round.rebuttal || round.react);
      refresh();
    } else {
      errors += 1; coherence = 0;
      addNoise(10, game);
      game.shake(4, 0.2); game.flash(0xff5a5a, 0.14);
      audio?.playSfx('error', { volume: 0.65 });
      statusMsg = '此证物尚不足以反驳。提示：' + round.hint;
      updateHud(); persistRun(game); refresh();
    }
  };

  const evButtons = available.map((id, i) => ({
    type: 'button', name: 'ev' + i, text: EVIDENCE[id].title.slice(0, 7),
    width: available.length >= 4 ? 69 : 88, height: 22, size: 6.8, color: 0x264e5e
  }));
  const bind = {
    claim: { text: () => def.rounds[roundIdx].claim },
    header: { text: () => def.title + '（' + (roundIdx + 1) + '/' + def.rounds.length + '）' },
    status: { text: () => statusMsg },
    presentBtn: { tap: present },
    leaveBtn: { tap: () => { audio?.playSfx('ui_click', { volume: 0.35 }); closeDebate(); } }
  };
  available.forEach((id, i) => {
    bind['ev' + i] = {
      tap: () => { picked = id; audio?.playSfx('ui_click', { volume: 0.32 }); statusMsg = '备选：' + EVIDENCE[id].summary; refresh(); },
      color: () => picked === id ? 0xd9a84e : 0x264e5e
    };
  });

  try {
    debateView = game.show({
      label: def.title, modal: true, skin: PAPYRUS_SKIN,
      root: {
        type: 'panel', anchor: 'center', card: true, width: 306, height: 174, padding: 7, gap: 3,
        layout: 'column', align: 'center', justify: 'center', border: { color: 0xffd36a, width: 1.5 },
        children: [
          { type: 'text', name: 'header', text: def.title, width: 'fill', height: 14, size: 9.5, color: 0xffd36a, bold: true, align: 'center' },
          { type: 'image', src: './assets/ornament-lotus.png', width: 96, height: 8 },
          { type: 'text', name: 'claim', text: def.rounds[0].claim, width: 'fill', height: 34, size: 7.2, color: 0xfff3d6, align: 'center', paragraph: paragraphStyle(3, 10.5) },
          { type: 'text', name: 'status', text: statusMsg, width: 'fill', height: 24, size: 6.4, color: 0x7ef2e2, align: 'center', paragraph: paragraphStyle(2, 9.5) },
          { type: 'panel', width: 'fill', height: 25, gap: 4, layout: 'row', align: 'center', justify: 'center', children: evButtons },
          { type: 'panel', width: 'fill', height: 22, gap: 10, layout: 'row', align: 'center', justify: 'center', children: [
            { type: 'button', name: 'leaveBtn', text: '暂缓质证', width: 78, height: 20, size: 8, color: 0x3b3646 },
            { type: 'button', name: 'presentBtn', text: '出示证物！', width: 104, height: 21, size: 8.5, color: 0xffd36a, textColor: 0x1a1324 }
          ] }
        ]
      }
    }, {
      initialFocus: 'presentBtn', paragraphCache: viewParagraphCache(game),
      dismiss: () => closeDebate(), state: () => ({ roundIdx, picked }), bind
    });
  } catch { debateView = undefined; state = 'explore'; }
}

async function playStoryBeat(game, lines, portraitKind = undefined, onDone = undefined) {
  if (!lines || !lines.length || modalOpen() || state === 'dialogue' || state === 'ending' || state === 'transition') {
    onDone?.();
    return;
  }
  const prevState = state;
  state = 'dialogue';
  let portrait;
  try {
    if (portraitKind) portrait = await drawPortrait(game, portraitKind);
    for (const line of lines) {
      const who = line.who || '考据手记';
      const color = who.includes('二周目') || who.includes('显影') ? 0x7ef2e2 : who.includes('师父') || who.includes('恩师') ? 0xfff0a8 : 0xffd36a;
      await game.say(line.text, { who, color, speed: 30 });
    }
  } finally {
    if (portrait && !portrait.isDisposed) game.remove(portrait);
    if (state === 'dialogue') state = prevState === 'rewind' || phase === 'return' ? 'rewind' : 'explore';
    focusStage();
    onDone?.();
  }
}

async function playActIntro(game, room) {
  if (appMode !== 'play' || phase === 'return' || roomFlags[roomIndex].introShown) return;
  const entry = ACT_INTROS[room.id];
  roomFlags[roomIndex].introShown = true;
  if (!entry) { persistRun(game); return; }
  if (entry.noteTitle && entry.noteText) recordNote('chronology', entry.noteTitle, entry.noteText);
  const lines = meta.loopCount >= 2 && entry.loop2 ? entry.loop2 : entry.lines;
  await playStoryBeat(game, lines, entry.portrait);
  updateHud();
  persistRun(game);
}

async function playDebateIntro(game, def) {
  if (!def?.introLines?.length) { openDebate(game, def.id); return; }
  await playStoryBeat(game, def.introLines.map(text => ({ who: def.who, text })), def.portrait, () => openDebate(game, def.id));
}

async function playDebateOutro(game, def) {
  state = 'dialogue';
  let portrait;
  try {
    portrait = await drawPortrait(game, def.portrait);
    for (const r of def.rounds) {
      if (r.rebuttal) await game.say(r.rebuttal, { who: '我（出证反驳）', color: 0x7ef2e2, speed: 32 });
      await game.say(r.react, { who: def.who, color: 0xffd36a, speed: 30 });
    }
    await game.say(def.outro, { who: '考据手记', color: 0x7ef2e2, speed: 30 });
  } finally {
    if (portrait && !portrait.isDisposed) game.remove(portrait);
    state = 'explore';
    focusStage();
  }
  audio?.playSfx('solve', { volume: 0.72 });
  if (def.id === 'meri_debate') {
    roomFlags[ROOM_INDEX_RAMSES].ramsesOrderSolved = true;
    setTiles([[12, 11], [13, 11]], '.', true, game);
    setTiles([[6, 5], [7, 5], [10, 8], [11, 8]], 'D', false, game);
    for (const p of pointsRuntime) {
      if (p.kind === 'order') { p.done = true; p.active = false; p.label.text = '密室已启'; p.label.color = 0x7ef2e2; }
    }
    updateSecretVisibility();
  }
  updateHud();
  persistRun(game);
}

// ---------------------------------------------------------------------------
// 纸草手札（暖棕卷轴风）
// ---------------------------------------------------------------------------
function closeNotebook() { if (bagView) bagView.close(); bagView = undefined; focusStage(); }

function openNotebook(game) {
  if (bagView || modalOpen()) return;
  audio?.playSfx('page', { volume: 0.5 });
  bagPage = 0;
  const entries = () => notebook[bagCategory] || [];
  const pageCount = () => Math.max(1, Math.ceil(entries().length / 2));
  const emptyHint = {
    artifacts: '尚未录得查验笔记。靠近圣碑使用 1/2/3 工具。',
    people: '尚未记录人物供词。前去与回廊守望者交谈。',
    puzzles: '尚未收入可出示证物。完成释读即可收录。',
    chronology: '尚未发现王表真史。留意隐藏通道与双生秘室。'
  };
  const pageText = idx => {
    const list = entries();
    if (list.length === 0 && idx === 0) return emptyHint[bagCategory];
    const e = list[bagPage * 2 + idx];
    return e ? '【' + e.title + '】' + e.text : '';
  };
  const refresh = () => bagView && bagView.refresh();
  const switchCat = id => { if (bagCategory !== id) { audio?.playSfx('page', { volume: 0.35 }); bagCategory = id; bagPage = 0; refresh(); } };
  const tabColor = id => bagCategory === id ? 0xe8b84e : 0x453121;
  try {
    bagView = game.show({
      label: '纸草手札', modal: true, skin: PAPYRUS_SKIN,
      root: {
        type: 'panel', anchor: 'center', card: true, width: 304, height: 172, padding: 6, gap: 3,
        layout: 'column', align: 'center', justify: 'center', border: { color: 0xe8b84e, width: 1.4 },
        children: [
          { type: 'panel', width: 'fill', height: 18, gap: 6, layout: 'row', align: 'center', justify: 'center', children: [
            { type: 'image', src: './assets/ornament-scarab.png', width: 28, height: 13 },
            { type: 'text', name: 'title', text: '纸草手札', width: 210, height: 14, size: 9.5, color: 0xffd36a, bold: true, align: 'center' },
            { type: 'image', src: './assets/ornament-scarab.png', width: 28, height: 13 }
          ] },
          { type: 'panel', width: 'fill', height: 18, gap: 4, layout: 'row', align: 'center', justify: 'center', children: BAG_CATEGORIES.map(c => ({
            type: 'button', name: 'tab_' + c.id, text: c.label, width: 64, height: 18, size: 8, color: 0x453121
          })) },
          { type: 'image', src: './assets/ornament-lotus.png', width: 112, height: 9 },
          { type: 'text', name: 'note0', text: '', width: 'fill', height: 30, size: 7, color: 0xf6e6c2, align: 'left', paragraph: paragraphStyle(3, 10) },
          { type: 'text', name: 'note1', text: '', width: 'fill', height: 30, size: 7, color: 0xf6e6c2, align: 'left', paragraph: paragraphStyle(3, 10) },
          { type: 'text', name: 'page', text: '', width: 'fill', height: 11, size: 7.5, color: 0x9be8dc, align: 'center' },
          { type: 'panel', width: 'fill', height: 20, gap: 6, layout: 'row', align: 'center', justify: 'center', children: [
            { type: 'button', name: 'prev', text: '上一页', width: 58, height: 20, size: 8, color: 0x453121 },
            { type: 'button', name: 'close', text: '合上手札', width: 86, height: 20, size: 8, color: 0xffd36a, textColor: 0x1a1324 },
            { type: 'button', name: 'next', text: '下一页', width: 58, height: 20, size: 8, color: 0x453121 }
          ] }
        ]
      }
    }, {
      initialFocus: 'close', paragraphCache: viewParagraphCache(game),
      dismiss: () => closeNotebook(), state: () => ({ bagCategory, bagPage }),
      bind: {
        title: { text: () => '纸草手札 · ' + totalNotes() + ' 条（' + loopLabel(meta.loopCount).slice(0, 4) + '）' },
        tab_artifacts: { text: () => '文物(' + notebook.artifacts.length + ')', color: () => tabColor('artifacts'), tap: () => switchCat('artifacts') },
        tab_people: { text: () => '人物(' + notebook.people.length + ')', color: () => tabColor('people'), tap: () => switchCat('people') },
        tab_puzzles: { text: () => '证物(' + notebook.puzzles.length + ')', color: () => tabColor('puzzles'), tap: () => switchCat('puzzles') },
        tab_chronology: { text: () => '王表(' + notebook.chronology.length + ')', color: () => tabColor('chronology'), tap: () => switchCat('chronology') },
        note0: { text: () => pageText(0) }, note1: { text: () => pageText(1) },
        page: { text: () => '第 ' + (bagPage + 1) + ' / ' + pageCount() + ' 页' },
        close: { tap: () => { audio?.playSfx('page', { volume: 0.35 }); closeNotebook(); } },
        prev: { disabled: () => bagPage <= 0, tap: () => { audio?.playSfx('page', { volume: 0.35 }); bagPage = Math.max(0, bagPage - 1); refresh(); } },
        next: { disabled: () => bagPage >= pageCount() - 1, tap: () => { audio?.playSfx('page', { volume: 0.35 }); bagPage = Math.min(pageCount() - 1, bagPage + 1); refresh(); } }
      }
    });
  } catch { bagView = undefined; }
}

function handleBagKeys(game) {
  if (pressed(game, 'i') || pressed(game, 'escape')) { audio?.playSfx('page', { volume: 0.3 }); closeNotebook(); return; }
  BAG_CATEGORIES.forEach((c, i) => { if (pressed(game, String(i + 1)) && bagCategory !== c.id) { audio?.playSfx('page', { volume: 0.3 }); bagCategory = c.id; bagPage = 0; bagView?.refresh(); } });
  const count = Math.max(1, Math.ceil((notebook[bagCategory]?.length || 0) / 2));
  if (pressed(game, 'left') && bagPage > 0) { bagPage -= 1; audio?.playSfx('page', { volume: 0.3 }); bagView?.refresh(); }
  if (pressed(game, 'right') && bagPage < count - 1) { bagPage += 1; audio?.playSfx('page', { volume: 0.3 }); bagView?.refresh(); }
}

// ---------------------------------------------------------------------------
// 暂停 / 设置 / 指南 / 动态标题页
// ---------------------------------------------------------------------------
function closePauseMenu() {
  if (pauseView) pauseView.close();
  pauseView = undefined;
  if (state === 'pause' && !settingsView && !helpView) state = phase === 'return' ? 'rewind' : 'explore';
  focusStage();
}

function openSettings(game, onClose) {
  if (settingsView) return;
  const cycle = (arr, cur) => arr[(arr.findIndex(v => Math.abs(v - cur) < 0.08) + 1) % arr.length];
  const applyAndSave = () => { audio?.applySettings(settings); saveSettings(game, settings); updateHud(); settingsView?.refresh(); };
  try {
    settingsView = game.show({
      label: '声音与设置', modal: true, skin: EGYPT_SKIN,
      root: {
        type: 'panel', anchor: 'center', card: true, width: 256, height: 152, padding: 8, gap: 5,
        layout: 'column', align: 'center', justify: 'center', border: { color: 0xe8b84e, width: 1.2 },
        children: [
          { type: 'text', text: '声音与设置', width: 'fill', height: 16, size: 11, color: 0xffd36a, bold: true, align: 'center' },
          { type: 'button', name: 'muteBtn', text: '', width: 180, height: 22, size: 9, color: 0x264e5e },
          { type: 'button', name: 'musicBtn', text: '', width: 180, height: 22, size: 9, color: 0x264e5e },
          { type: 'button', name: 'sfxBtn', text: '', width: 180, height: 22, size: 9, color: 0x264e5e },
          { type: 'button', name: 'motionBtn', text: '', width: 180, height: 22, size: 9, color: 0x264e5e },
          { type: 'button', name: 'backBtn', text: '返回', width: 92, height: 22, size: 9, color: 0xffd36a, textColor: 0x1a1324 }
        ]
      }
    }, {
      initialFocus: 'backBtn', dismiss: v => { v.close(); settingsView = undefined; onClose?.(); }, state: () => settings,
      bind: {
        muteBtn: { text: () => '总音频：' + (settings.muted ? '已静音' : '开启'), color: () => settings.muted ? 0x6b3a3a : 0x264e5e, tap: () => { settings.muted = !settings.muted; applyAndSave(); } },
        musicBtn: { text: () => '背景配乐：' + Math.round(settings.musicVolume * 100) + '%', tap: () => { settings.musicVolume = cycle(MUSIC_VOL_STEPS, settings.musicVolume); applyAndSave(); audio?.playSfx('ui_click', { volume: 0.4 }); } },
        sfxBtn: { text: () => '交互音效：' + Math.round(settings.sfxVolume * 100) + '%', tap: () => { settings.sfxVolume = cycle(SFX_VOL_STEPS, settings.sfxVolume); applyAndSave(); audio?.playSfx('ui_click', { volume: 0.4 }); } },
        motionBtn: { text: () => '减少动效：' + (settings.reducedMotion ? '开启' : '关闭'), tap: () => { settings.reducedMotion = !settings.reducedMotion; applyAndSave(); } },
        backBtn: { tap: () => { audio?.playSfx('ui_click', { volume: 0.35 }); settingsView?.close(); settingsView = undefined; onClose?.(); } }
      }
    });
  } catch { settingsView = undefined; }
}

function openHelp(game, onClose) {
  if (helpView) return;
  const text =
    '移动：WASD / 方向键（触屏自动浮现摇杆）\n' +
    '读史三器：1 毛刷(正史) · 2 测绘尺(凿痕) · 3 圣油灯(遗愿)\n' +
    '辅助：4 回声罗盘(声呐寻迹) · 5 / I 纸草手札\n' +
    '质证：集齐证物后与奈芙蒂蒂、梅里交谈，出示证物击破辩护！\n' +
    '多周目：一周目结局固定并解锁【显影之眼】，二周目可击碎黄金封印。';
  try {
    helpView = game.show({
      label: '考古守则', modal: true, skin: EGYPT_SKIN,
      root: {
        type: 'panel', anchor: 'center', card: true, width: 300, height: 158, padding: 8, gap: 5,
        layout: 'column', align: 'center', justify: 'center', border: { color: 0xe8b84e, width: 1.2 },
        children: [
          { type: 'text', text: '考古守则 · 玛阿特之秤', width: 'fill', height: 16, size: 11, color: 0xffd36a, bold: true, align: 'center' },
          { type: 'text', text, width: 'fill', height: 84, size: 7, color: 0xf5e6c4, align: 'left', paragraph: paragraphStyle(7, 11.5) },
          { type: 'button', name: 'backBtn', text: '知道了', width: 92, height: 22, size: 9, color: 0xffd36a, textColor: 0x1a1324 }
        ]
      }
    }, {
      initialFocus: 'backBtn', paragraphCache: viewParagraphCache(game),
      dismiss: v => { v.close(); helpView = undefined; onClose?.(); }, state: () => ({ ok: true }),
      bind: { backBtn: { tap: () => { audio?.playSfx('ui_click', { volume: 0.35 }); helpView?.close(); helpView = undefined; onClose?.(); } } }
    });
  } catch { helpView = undefined; }
}

function openPauseMenu(game) {
  if (pauseView || modalOpen()) return;
  audio?.playSfx('ui_click', { volume: 0.4 });
  persistRun(game);
  state = 'pause';
  try {
    pauseView = game.show({
      label: '暂歇 · 考据手札', modal: true, skin: EGYPT_SKIN,
      root: {
        type: 'panel', anchor: 'center', card: true, width: 244, height: 162, padding: 8, gap: 4,
        layout: 'column', align: 'center', justify: 'center', border: { color: 0xe8b84e, width: 1.3 },
        children: [
          { type: 'text', text: '暂歇 · 考据手札', width: 'fill', height: 16, size: 11.5, color: 0xffd36a, bold: true, align: 'center' },
          { type: 'button', name: 'resumeBtn', text: '继续调查', width: 168, height: 22, size: 9, color: 0xffd36a, textColor: 0x1a1324 },
          { type: 'button', name: 'helpBtn', text: '考古守则', width: 168, height: 20, size: 8, color: 0x264e5e },
          { type: 'button', name: 'settingsBtn', text: '声音与设置', width: 168, height: 20, size: 8, color: 0x264e5e },
          { type: 'button', name: 'titleBtn', text: '保存并返回标题', width: 168, height: 20, size: 8, color: 0x264e5e },
          { type: 'button', name: 'restartBtn', text: '重开本局', width: 168, height: 20, size: 8, color: 0x6b3a3a }
        ]
      }
    }, {
      initialFocus: 'resumeBtn', dismiss: () => closePauseMenu(), state: () => ({ ok: true }),
      bind: {
        resumeBtn: { tap: () => { audio?.playSfx('ui_click', { volume: 0.35 }); closePauseMenu(); } },
        helpBtn: { tap: () => { pauseView?.close(); pauseView = undefined; openHelp(game, () => { state = phase === 'return' ? 'rewind' : 'explore'; openPauseMenu(game); }); } },
        settingsBtn: { tap: () => { pauseView?.close(); pauseView = undefined; openSettings(game, () => { state = phase === 'return' ? 'rewind' : 'explore'; openPauseMenu(game); }); } },
        titleBtn: { tap: () => { persistRun(game); pauseView?.close(); pauseView = undefined; appMode = 'title'; void game.restart(); } },
        restartBtn: { tap: () => {
          void game.confirm('清除本局进度并从第一幕重新开始？\n（已解锁的周目印记会保留）', { yes: '确认重开', no: '取消' }).then(ok => {
            if (!ok) return;
            clearRun(game); resetRun(); pauseView?.close(); pauseView = undefined; void game.restart();
          });
        } }
      }
    });
  } catch { pauseView = undefined; state = 'explore'; }
}

function openTitleOverlay(game) {
  const saved = loadRun(game, ROOMS.length);
  const hasSave = saved !== null;
  const epilogueUnlocked = meta.endingsSeen.includes('true_dawn') || meta.hasScribeSeal;
  const savedSolved = hasSave
    ? ROOMS.reduce((s, r, i) => s + r.artifacts.filter(a => saved.solvedArtifacts[i].has(a.id)).length, 0) : 0;
  const subText = meta.loopCount >= 2
    ? loopLabel(meta.loopCount) + ' · 结局 ' + meta.endingsSeen.length + '/5'
    : '新王国残卷 · 五幕史诗 · 玛阿特之秤';
  const recText = meta.clears > 0
    ? '已鉴结局 ' + meta.endingsSeen.length + '/5 · 最佳考据分 ' + meta.bestScore
    : '第十八至十九王朝 · 拂尘、摹刻、映照、质证';

  try {
    titleView = game.show({
      label: '回声考古 · 新王国残卷', modal: true,
      skin: { ...EGYPT_SKIN, panelAlpha: 0.8, dim: 0 },
      root: {
        type: 'panel', anchor: 'center', card: true, width: 256, height: epilogueUnlocked ? 172 : 158, padding: 7, gap: 3,
        layout: 'column', align: 'center', justify: 'center', border: { color: 0xe8b84e, width: 1.5 },
        children: [
          { type: 'image', src: './assets/ornament-scarab.png', width: 44, height: 20 },
          { type: 'text', text: '回声考古', width: 'fill', height: 20, size: 16, color: 0xffd36a, bold: true, align: 'center' },
          { type: 'text', text: subText, width: 'fill', height: 11, size: 6.7, color: meta.loopCount >= 2 ? 0x9efcf0 : 0x7ef2e2, align: 'center' },
          { type: 'image', src: './assets/ornament-lotus.png', width: 96, height: 8 },
          ...(hasSave ? [{
            type: 'button', name: 'continueBtn',
            text: '继续调查（第' + (saved.roomIndex + 1) + '幕 · ' + savedSolved + '/' + TOTAL_MAIN_ARTIFACTS + '）',
            width: 196, height: 21, size: 8.5, color: 0xffd36a, textColor: 0x1a1324
          }] : []),
          {
            type: 'button', name: 'startBtn',
            text: meta.loopCount >= 2 ? '开启第 ' + meta.loopCount + ' 周目' : '开始新的调查',
            width: 196, height: 21, size: 8.5, color: hasSave ? 0x264e5e : 0xffd36a, textColor: hasSave ? 0xfbf3df : 0x1a1324
          },
          ...(epilogueUnlocked ? [{
            type: 'button', name: 'epiBtn', text: '★ 隐藏终章 · 无名者壁廊',
            width: 196, height: 19, size: 7.5, color: 0x5c3e6b, textColor: 0xfff0a8
          }] : []),
          { type: 'panel', width: 'fill', height: 19, gap: 8, layout: 'row', align: 'center', justify: 'center', children: [
            { type: 'button', name: 'helpBtn', text: '考古守则', width: 94, height: 19, size: 7.8, color: 0x26354d },
            { type: 'button', name: 'settingsBtn', text: '声音设置', width: 94, height: 19, size: 7.8, color: 0x26354d }
          ] },
          { type: 'text', text: recText, width: 'fill', height: 11, size: 6.1, color: 0xd9c7a0, align: 'center' }
        ]
      }
    }, {
      initialFocus: hasSave ? 'continueBtn' : 'startBtn', state: () => ({ hasSave }),
      bind: {
        ...(hasSave ? { continueBtn: { tap: () => { audio?.playSfx('ui_click', { volume: 0.5 }); titleView?.close(); titleView = undefined; restoreRun(saved); appMode = 'play'; void game.restart(); } } } : {}),
        startBtn: { tap: () => {
          audio?.playSfx('ui_click', { volume: 0.5 });
          const launch = () => { titleView?.close(); titleView = undefined; clearRun(game); resetRun(0, 'forward'); appMode = 'play'; void game.restart(); };
          if (hasSave) void game.confirm('开始新一局将覆盖当前进度，是否继续？\n（已解锁周目印记保留）', { yes: '覆盖开始', no: '取消' }).then(ok => { if (ok) launch(); });
          else launch();
        } },
        ...(epilogueUnlocked ? { epiBtn: { tap: () => {
          audio?.playSfx('harp', { volume: 0.65 }); titleView?.close(); titleView = undefined;
          resetRun(ROOM_INDEX_NAMELESS, 'epilogue'); appMode = 'play'; void game.restart();
        } } } : {}),
        helpBtn: { tap: () => { titleView?.close(); titleView = undefined; openHelp(game, () => openTitleOverlay(game)); } },
        settingsBtn: { tap: () => { titleView?.close(); titleView = undefined; openSettings(game, () => openTitleOverlay(game)); } }
      }
    });
  } catch { appMode = 'play'; resetRun(); void game.restart(); }
}

// ---------------------------------------------------------------------------
// 完成文物 / 太阳石 / 终局黄金封印审判 / 多周目抉择
// ---------------------------------------------------------------------------
function updateSecretVisibility() {
  const room = currentRoom();
  for (const p of pointsRuntime) {
    if (p.kind !== 'secret') continue;
    const found = secretsFound[roomIndex].has(p.def.id);
    let visible = false;
    if (!found) {
      if (room.id === 'karnak') visible = solvedMainCount(room) >= (room.secret.revealAtSolved || 2);
      else if (room.id === 'ramses') visible = phase === 'forward' && (debatesCleared.has('meri_debate') || solvedArtifacts[ROOM_INDEX_RAMSES].has('abu-simbel'));
    }
    p.active = visible; p.done = found;
    if (p.sprite && !p.sprite.isDisposed) p.sprite.visible = visible;
    if (p.label && !p.label.isDisposed) p.label.visible = visible;
  }
}

function applySolveEffects(game, room, rec) {
  if (room.id === 'karnak' && solvedMainCount(room) >= (room.secret?.revealAtSolved || 2)) {
    const sandTiles = [[8, 9], [9, 9], [10, 9], [11, 9]];
    if (sandTiles.some(([c, r]) => roomMap.at(c, r) === 'S')) {
      setTiles(sandTiles, '.', true, game);
      game.flash(0xffe7a6, 0.16);
      notify(game, '沙层退去！底层露出半截青铜凿断尖。', { color: 0xffd36a });
    }
  } else if (room.id === 'amarna' && solvedMainCount(room) >= room.artifacts.length && !debatesCleared.has('nefertiti_debate')) {
    notify(game, '三件证物齐备！去与奈芙蒂蒂对话展开【孤日之辩】！', { seconds: 2.6, color: 0x7ef2e2 });
  } else if (room.id === 'ramses') {
    if (rec.id === 'kadesh-draft') setTiles([[6, 5], [7, 5]], '.', true, game);
    if (rec.id === 'black-book') setTiles([[10, 8], [11, 8]], '.', true, game);
    if (rec.id === 'abu-simbel') setTiles([[14, 8]], '.', true, game);
    if (solvedMainCount(room) >= room.artifacts.length) {
      notify(game, '三廊泥板复原！去质问书记官梅里，或直推密室石门。', { seconds: 2.5, color: 0xffd36a });
    }
  }
}

function finishArtifact(game, rec) {
  const room = currentRoom();
  solvedArtifacts[roomIndex].add(rec.id);
  if (rec.evidenceId) addEvidence(rec.evidenceId);
  coherence += 1; bestCoherence = Math.max(bestCoherence, coherence);
  recentWrongByRoom[roomIndex] = 0;
  const reward = 120 + coherence * 25;
  surveyScore += reward; noise = Math.max(0, noise - 10);
  if (rec.marker && !rec.marker.isDisposed) game.remove(rec.marker);
  if (rec.glyphSprite && !rec.glyphSprite.isDisposed) game.remove(rec.glyphSprite);
  if (rec.pips && !rec.pips.isDisposed) game.remove(rec.pips);
  if (rec.shadow && !rec.shadow.isDisposed) game.remove(rec.shadow);
  if (rec.aura && !rec.aura.isDisposed) game.remove(rec.aura);
  const doomed = rec.sprite;
  if (doomed && !doomed.isDisposed) {
    void game.tween(doomed).to({ alpha: 0, scaleX: 1.5, scaleY: 1.5, rotation: 18 }, 0.28).done.then(() => { if (!doomed.isDisposed) game.remove(doomed); });
  }
  artifacts = artifacts.filter(x => x !== rec);
  game.burst(rec.x, rec.y, { color: 0xffd36a, count: 24, speed: 78, life: 0.7, size: 1.8, gravity: 24 });
  audio?.playSfx('solve', { volume: 0.65 }); game.flash(0xffd36a, 0.1);
  notify(game, '铭文归真！+' + reward + ' 考据分（已收录证物）', { color: 0xffd36a });
  setInfo(rec.info);
  applySolveEffects(game, room, rec);
  updateSecretVisibility(); refreshNoiseVisuals(); syncMusicIntensity(); updateHud(); persistRun(game);
  const echo = ARTIFACT_ECHOES[rec.id];
  if (echo) {
    if (echo.noteTitle && echo.noteText) recordNote('chronology', echo.noteTitle, echo.noteText);
    void playStoryBeat(game, echo.lines, room.npc?.portrait);
  }
}

function openOrderPuzzle(game) {
  const room = currentRoom(), def = room.orderPuzzle;
  if (!def) return;
  if (solvedMainCount(room) < room.artifacts.length) {
    notify(game, def.lockedText); audio?.playSfx('gate_locked', { volume: 0.35 }); return;
  }
  openPuzzle(game, { ...def, onSolved: g => {
    roomFlags[ROOM_INDEX_RAMSES].ramsesOrderSolved = true;
    debatesCleared.add('meri_debate');
    coherence += 1; bestCoherence = Math.max(bestCoherence, coherence);
    surveyScore += 180; noise = Math.max(0, noise - 10);
    setTiles([[12, 11], [13, 11]], '.', true, g);
    setTiles([[6, 5], [7, 5], [10, 8], [11, 8]], 'D', false, g);
    for (const p of pointsRuntime) if (p.kind === 'order') { p.done = true; p.active = false; p.label.text = '密室已启'; p.label.color = 0x7ef2e2; }
    updateSecretVisibility(); updateHud(); persistRun(g);
    notify(g, def.info, { color: 0x7ef2e2 });
  } });
}

function refreshStoneVisual(s) {
  if (!s) return;
  if (s.litSprite && !s.litSprite.isDisposed) s.litSprite.visible = s.lit;
  if (s.darkSprite && !s.darkSprite.isDisposed) s.darkSprite.visible = !s.lit;
  if (s.glow && !s.glow.isDisposed) s.glow.visible = s.lit;
  if (s.label && !s.label.isDisposed) s.label.color = s.lit ? 0xffe27a : 0xd8d2c0;
}

function interactSunStone(game, stone) {
  const room = currentRoom();
  if (phase !== 'forward') return;
  if (solvedMainCount(room) < room.artifacts.length) {
    notify(game, '圣石沉默着：请先释读三阶圣坛的全部塔芯。');
    audio?.playSfx('gate_locked', { volume: 0.35 }); return;
  }
  if (ritualSunDone) { openRitualPuzzle(game); return; }
  if (stone.lit) { notify(game, '此圣石已燃。请依晨 → 午 → 昏次序续燃。'); return; }
  stone.lit = true; litStones.push(stone.def.id); refreshStoneVisual(stone);
  game.burst(stone.def.x, stone.def.y, { color: 0xffd36a, count: 16, speed: 56, life: 0.55, size: 1.7 });
  audio?.playSfx('sunstone', { volume: 0.62 });
  if (litStones.length < 3) {
    notify(game, '第 ' + litStones.length + ' 枚圣石燃起：' + stone.def.label, { color: 0xffd36a });
    updateHud(); persistRun(game); return;
  }
  if (litStones.join(',') === room.sunOrder.join(',')) {
    ritualSunDone = true; coherence += 1; bestCoherence = Math.max(bestCoherence, coherence);
    surveyScore += 200; noise = Math.max(0, noise - 10);
    game.flash(0xffd36a, 0.22); audio?.playSfx('solve', { volume: 0.72 });
    notify(game, '三重显圣圆满！玛阿特之秤降临。', { color: 0xffd36a });
    updateHud(); persistRun(game); openRitualPuzzle(game);
  } else {
    litStones = [];
    for (const s of stonesRuntime) { s.lit = false; refreshStoneVisual(s); }
    errors += 1; wrongByRoom[roomIndex] += 1; coherence = 0; addNoise(10, game);
    game.shake(4, 0.22); game.flash(0xff5a5a, 0.18); audio?.playSfx('error', { volume: 0.65 });
    notify(game, '圣石熄灭：应依 凯布利（晨）→ 拉（午）→ 阿图姆（昏）。', { color: 0xff9b7a });
    updateHud(); persistRun(game);
  }
}

function openRitualPuzzle(game) {
  const def = currentRoom().ritualPuzzle;
  if (!def) return;
  if (ritualOrderDone) { void triggerFinalJudgment(game); return; }
  openPuzzle(game, {
    ...def,
    hint: () => {
      const hasLetters = evidenceIds.has('amarna-letters');
      return hasLetters ? '阿玛尔纳原档记载：哈特谢普苏特 → 阿肯那顿 → 拉美西斯二世。' : def.hint;
    },
    onSolved: g => { ritualOrderDone = true; coherence += 1; surveyScore += 220; void triggerFinalJudgment(g); }
  });
}

async function triggerFinalJudgment(game) {
  state = 'dialogue';
  let portrait;
  try {
    portrait = await drawPortrait(game, 'Anubis');
    // 第一周目强制固定结局：正统黄金封印锁死天平！
    if (meta.loopCount <= 1 || !hasMentorPage()) {
      audio?.playSfx('seal_lock', { volume: 0.78 });
      game.shake(6, 0.35);
      game.flash(0xd99b38, 0.36);
      await game.say('【正统黄金封印】强行压下天平左盘！', { who: '玛阿特之秤', color: 0xffd36a, speed: 30 });
      await game.say('你的证词足以动摇众神，却缺最后一名见证者。', { who: '阿努比斯', color: 0xffd36a, speed: 28 });
      await game.say('缺了属于你自己时代的那一页末纸。', { who: '阿努比斯', color: 0xffd36a, speed: 28 });
      await game.say('且归阳世，铭记今日的沉默。', { who: '阿努比斯', color: 0xffd36a, speed: 28 });
      finalChoice = 'static_peace';
      if (portrait && !portrait.isDisposed) game.remove(portrait);
      beginRewind(game);
      return;
    }

    // 扰动过高或证据严重残缺 → 坠入失衡结局
    if (noise >= 80 || evidencePercent() < 55) {
      audio?.playSfx('error', { volume: 0.72 });
      game.flash(0xff4a4a, 0.32);
      await game.say('扰动遮蔽真声，玛阿特天平轰然倾覆。', { who: '阿努比斯', color: 0xff8c8c, speed: 28 });
      finalChoice = 'hour_eleven';
      if (portrait && !portrait.isDisposed) game.remove(portrait);
      showEnding(game, 'hour_eleven');
      return;
    }

    // 二周目+ 古今双证齐聚：击碎黄金封印！
    audio?.playSfx('seal_break', { volume: 0.8 });
    game.shake(6, 0.4);
    game.flash(0x7ef2e2, 0.42);
    await game.say('现代见证者之页化作光羽，击碎了黄金封印！', { who: '玛阿特之秤', color: 0x7ef2e2, speed: 30 });
    await game.say('你竟以一页未干的纸草，替两个时代作证。', { who: '阿努比斯', color: 0xffd36a, speed: 28 });
    await game.say('现在，做出最后的裁决吧。', { who: '阿努比斯', color: 0xffd36a, speed: 28 });
  } finally {
    if (portrait && !portrait.isDisposed) game.remove(portrait);
  }
  openFinalChoiceModal(game);
}

function openFinalChoiceModal(game) {
  if (choiceView) return;
  state = 'debate';
  try {
    choiceView = game.show({
      label: '玛阿特的最终裁决', modal: true, skin: EGYPT_SKIN,
      root: {
        type: 'panel', anchor: 'center', card: true, width: 296, height: 152, padding: 8, gap: 6,
        layout: 'column', align: 'center', justify: 'center', border: { color: 0x7ef2e2, width: 1.5 },
        children: [
          { type: 'image', src: './assets/ornament-scarab.png', width: 38, height: 17 },
          { type: 'text', text: '黄金封印已碎 · 玛阿特之秤', width: 'fill', height: 16, size: 11, color: 0xffd36a, bold: true, align: 'center' },
          { type: 'text', text: '将此信公之于众，三百年的荣光将染上裂痕；若隐守阴影，唯有你铭记真名。', width: 'fill', height: 28, size: 7, color: 0xf5e6c4, align: 'center', paragraph: paragraphStyle(2, 10) },
          { type: 'button', name: 'truthBtn', text: '将完整真史公之于众（黎明归位）', width: 232, height: 22, size: 8.2, color: 0x7ef2e2, textColor: 0x101824 },
          { type: 'button', name: 'scribeBtn', text: '接过芦苇笔，留守阴影（执灯者）', width: 232, height: 22, size: 8.2, color: 0xd9a84e, textColor: 0x1a1324 }
        ]
      }
    }, {
      initialFocus: 'truthBtn', paragraphCache: viewParagraphCache(game), state: () => ({ ok: true }),
      bind: {
        truthBtn: { tap: () => { audio?.playSfx('seal_break', { volume: 0.7 }); choiceView?.close(); choiceView = undefined; finalChoice = 'true_dawn'; beginRewind(game); } },
        scribeBtn: { tap: () => { audio?.playSfx('harp', { volume: 0.7 }); choiceView?.close(); choiceView = undefined; finalChoice = 'new_scribe'; beginRewind(game); } }
      }
    });
  } catch { choiceView = undefined; finalChoice = 'true_dawn'; beginRewind(game); }
}

function beginRewind(game) {
  phase = 'return'; worldRewritten = true; rewindSeconds = 0;
  game.flash(0x1f3552, 0.45); audio?.playSfx('rewind', { volume: 0.72 });
  notify(game, '太阳舟启航！沿崩落的回廊冲回第一幕玛阿特原点！', { seconds: 2.5, color: 0x7ef2e2 });
  goToRoom(game, ROOM_INDEX_SANCTUM, 'return');
}

// ---------------------------------------------------------------------------
// NPC 对话 & 质证入口
// ---------------------------------------------------------------------------
async function drawPortrait(game, kind) {
  const n = String(kind || '').toLowerCase();
  const url = n.includes('anubis') ? './assets/anubis-portrait.png'
    : n.includes('meri') ? './assets/scribe-meri-portrait.png'
    : n.includes('tut') ? './assets/tutankhamun-portrait.png'
    : './assets/nefertari-portrait.png';
  try {
    const p = await game.image(url, { x: 0, y: 0, width: 60, height: 90, smooth: false, layer: game.ui });
    game.pin(p, { left: 8, bottom: 52 });
    return p;
  } catch { return undefined; }
}

async function talkNpc(game) {
  if (state === 'dialogue' || state === 'transition' || state === 'ending' || modalOpen()) return;
  const prevState = state;
  const room = currentRoom(), npc = room.npc;

  // 若在第二幕/第四幕已备齐三件证物且尚未质证 → 直接触发质证选择
  if (phase === 'forward' && npc.debateId && !debatesCleared.has(npc.debateId) && solvedMainCount(room) >= room.artifacts.length) {
    if (npc.id === 'meri' && meta.loopCount >= 2 && !meta.hasScribeSeal) {
      meta.hasScribeSeal = true; addEvidence('scribe-seal'); saveMeta(game, meta);
      notify(game, '梅里赠予你【无名书吏印泥】（开启无名者壁廊）！', { color: 0xfff0a8 });
    }
    void playDebateIntro(game, DEBATES[npc.debateId]);
    return;
  }

  state = 'dialogue';
  const lines = getNpcDialogue(npc.id, {
    roomIndex, phase, loopCount: meta.loopCount,
    solvedCount: solvedMainCount(room), totalCount: room.artifacts.length,
    coherence, debatesCleared, evidenceCount: evidencePercent(),
    hasMentorPage: hasMentorPage(), ritualSunDone, hasScribeSeal: meta.hasScribeSeal
  });
  let portrait;
  try {
    portrait = await drawPortrait(game, npc.portrait);
    for (const line of lines) await game.say(line, { who: npc.name, color: 0xffd36a, speed: 32 });
  } finally {
    if (portrait && !portrait.isDisposed) game.remove(portrait);
    if (state === 'dialogue') state = prevState === 'rewind' || phase === 'return' ? 'rewind' : 'explore';
    focusStage();
  }
  if (npc.id === 'meri' && meta.loopCount >= 2 && !meta.hasScribeSeal) {
    meta.hasScribeSeal = true; addEvidence('scribe-seal'); saveMeta(game, meta);
    notify(game, '获得跨周目信物【无名书吏印泥】！', { color: 0xfff0a8 });
  }
  recordNote('people', npc.name, lines[0]);
  updateHud(); persistRun(game);
}

async function openingPrologue(game) {
  if (appMode !== 'play') return;
  state = 'dialogue';
  let portrait;
  try {
    if (meta.loopCount >= 2) {
      portrait = await drawPortrait(game, 'Nefertiti');
      await game.say('你带着重生的朱砂末页，再次跌入回声殿。', { who: '二周目 · 凯布利之印', color: 0x7ef2e2, speed: 32 });
      await game.say('圣油灯已觉醒【显影之眼】，可照穿时空裂隙！', { who: '考据手记', color: 0xffd36a, speed: 32 });
      await game.say('这一次，去帝王谷取回师父留下的末页。', { who: '考据手记', color: 0xfff0a8, speed: 32 });
    } else {
      for (const item of PROLOGUE_LINES) {
        const c = item.who.includes('师父') ? 0xfff0a8 : item.who.includes('回声殿') ? 0x7ef2e2 : 0xffd36a;
        await game.say(item.text, { who: item.who, color: c, speed: 30 });
      }
    }
  } finally {
    if (portrait && !portrait.isDisposed) game.remove(portrait);
    if (state === 'dialogue') state = 'explore';
    focusStage();
    if (appMode === 'play') {
      showChapterBanner(game, currentRoom());
      game.after(1.2, () => { void playActIntro(game, currentRoom()); });
    }
  }
  persistRun(game);
}

// ---------------------------------------------------------------------------
// 交互点 / 裂隙 / 门 / 罗盘
// ---------------------------------------------------------------------------
function nearPoint(x, y, radius = 46) { return player && !player.isDisposed && Math.hypot(player.x - x, player.y - y) <= radius; }
function activePoints() { return pointsRuntime.filter(p => p.active && !p.done); }
function progressGate(room) { return phase === 'forward' ? room.forwardGate : room.rewindGoal || room.rewindExit; }

function nearbyInteraction() {
  if (!player || player.isDisposed) return undefined;
  const tool = TOOLS[toolIndex];
  if (tool.id === 'compass' || tool.id === 'book') return { kind: tool.id };
  const room = currentRoom();
  let best, bestDist = Infinity;
  const consider = (kind, def, target = def, r = def.radius ?? 46) => {
    const d = Math.hypot(player.x - def.x, player.y - def.y);
    if (d <= r && d < bestDist) { best = { kind, target }; bestDist = d; }
  };
  for (const a of artifacts) consider('artifact', a);
  for (const p of activePoints()) consider('point', p.def, p);
  if (room.npc) consider('npc', room.npc);
  const gate = progressGate(room);
  if (gate) consider('gate', gate, gate, 56);
  if (room.noiseGate && noise >= 80) consider('gate', room.noiseGate, room.noiseGate, 48);
  return best;
}

function createPoints(game, room) {
  pointsRuntime = [];
  riftNode = undefined;
  const rIdx = roomIndex;
  for (const def of room.points || []) {
    const done = pointsDone[roomIndex].has(def.id);
    const ph = def.id === 'false-gate' ? game.rect(def.x, def.y, 16, 44, 0xff7059) : game.rect(def.x, def.y, 26, 18, 0xd9c48a);
    ph.alpha = done ? 0.48 : 1;
    const rt = { kind: 'point', def, sprite: ph, active: true, done };
    pointsRuntime.push(rt);
    bindWorldTap(game, ph, () => usePoint(game, rt, TOOLS[toolIndex]), () => nearPoint(def.x, def.y, (def.radius || 46) + 16));
    const url = def.id === 'false-gate' ? './assets/gate-false.png' : def.id === 'observatory' ? './assets/prop-observatory.png' : './assets/prop-tablet.png';
    const [w, h] = def.id === 'false-gate' ? [26, 52] : def.id === 'observatory' ? [42, 24] : [26, 26];
    void loadPropSprite(game, url, def.x, def.y, w, h, () => ph).then(art => {
      if (art === ph || rIdx !== roomIndex) { if (art !== ph && !art.isDisposed) game.remove(art); return; }
      if (!ph.isDisposed) game.remove(ph);
      rt.sprite = art; art.alpha = rt.done ? 0.48 : 1;
      bindWorldTap(game, art, () => usePoint(game, rt, TOOLS[toolIndex]), () => nearPoint(def.x, def.y, (def.radius || 46) + 16));
      if (player && !player.isDisposed) game.toFront(player);
    });
  }

  if (room.secret) {
    const def = room.secret;
    const ph = game.rect(def.x, def.y, 18, 22, 0x9b7bb8);
    const label = game.text('秘物', { x: def.x, y: def.y - 22, size: 6.5, color: 0xe6c7ff, align: 'center', layer: 'world' });
    ph.visible = false; label.visible = false;
    const rt = { kind: 'secret', def, sprite: ph, label, active: false, done: secretsFound[roomIndex].has(def.id) };
    pointsRuntime.push(rt);
    void loadPropSprite(game, './assets/prop-secret.png', def.x, def.y, 26, 26, () => ph).then(art => {
      if (art === ph || rIdx !== roomIndex) { if (art !== ph && !art.isDisposed) game.remove(art); return; }
      if (!ph.isDisposed) game.remove(ph);
      rt.sprite = art;
      bindWorldTap(game, art, () => usePoint(game, rt, TOOLS[toolIndex]), () => nearPoint(def.x, def.y, (def.radius || 46) + 16));
      updateSecretVisibility();
    });
  }

  // 第三幕二周目专属时空裂隙（显影之眼可见）
  if (room.rift && hasEyeUnlocked() && !hasMentorPage()) {
    const def = room.rift;
    const ph = game.circle(def.x, def.y, 12, 0x7ef2e2);
    const label = game.text('裂隙·显影', { x: def.x, y: def.y - 24, size: 6.2, color: 0x9efcf0, align: 'center', layer: 'world' });
    const rt = { kind: 'rift', def, sprite: ph, label, active: true, done: false };
    pointsRuntime.push(rt);
    riftNode = rt;
    void loadPropSprite(game, './assets/prop-rift.png', def.x, def.y, 28, 28, () => ph).then(art => {
      if (art === ph || rIdx !== roomIndex) { if (art !== ph && !art.isDisposed) game.remove(art); return; }
      if (!ph.isDisposed) game.remove(ph);
      rt.sprite = art;
      bindWorldTap(game, art, () => usePoint(game, rt, TOOLS[toolIndex]), () => nearPoint(def.x, def.y, 62));
    });
  }

  if (room.orderPuzzle && phase === 'forward') {
    const def = room.orderPuzzle, done = !!roomFlags[ROOM_INDEX_RAMSES].ramsesOrderSolved;
    const label = game.text(done ? '密室已启' : '王室密室', { x: def.x, y: def.y - 16, size: 7.2, color: done ? 0x7ef2e2 : 0xffd36a, align: 'center', layer: 'world' });
    const rt = { kind: 'order', def, label, active: !done, done };
    pointsRuntime.push(rt);
    bindWorldTap(game, label, () => openOrderPuzzle(game), () => nearPoint(def.x, def.y, 68));
  }

  if (room.sunStones) {
    stonesRuntime = [];
    for (const def of room.sunStones) {
      const glow = game.sprite(g => {
        g.beginRadialGradientFill(0, 0, 22, [{ offset: 0, color: 0xffd36a, alpha: 0.55 }, { offset: 1, color: 0xffd36a, alpha: 0 }]).drawCircle(0, 0, 22).endFill();
      }, game.world);
      glow.x = def.x; glow.y = def.y;
      const dark = game.circle(def.x, def.y, 10, 0x6f7a86), lit = game.circle(def.x, def.y, 11, 0xffd36a);
      const label = game.text(def.label, { x: def.x, y: def.y - 24, size: 6.5, color: 0xd8d2c0, align: 'center', layer: 'world' });
      const rt = { kind: 'sunstone', def, glow, darkSprite: dark, litSprite: lit, label, lit: ritualSunDone || litStones.includes(def.id), active: phase === 'forward', done: false };
      stonesRuntime.push(rt); pointsRuntime.push(rt); refreshStoneVisual(rt);
      void Promise.all([
        loadPropSprite(game, './assets/sunstone-dark.png', def.x, def.y, 26, 26, () => dark),
        loadPropSprite(game, './assets/sunstone-lit.png', def.x, def.y, 26, 26, () => lit)
      ]).then(([da, la]) => {
        if (rIdx !== roomIndex) return;
        if (da !== dark && !dark.isDisposed) { game.remove(dark); rt.darkSprite = da; bindWorldTap(game, da, () => interactSunStone(game, rt), () => nearPoint(def.x, def.y, 58)); }
        if (la !== lit && !lit.isDisposed) { game.remove(lit); rt.litSprite = la; bindWorldTap(game, la, () => interactSunStone(game, rt), () => nearPoint(def.x, def.y, 58)); }
        refreshStoneVisual(rt);
      });
    }
  }
}

function usePoint(game, pt, tool) {
  const def = pt.def; toolSwing = 1;
  if (pt.kind === 'point') {
    if (def.tool && def.tool !== tool.id) {
      const need = TOOLS.find(t => t.id === def.tool);
      notify(game, def.needText || ('需要 ' + need.name + '（' + need.key + '）。'), { color: need.color });
      audio?.playSfx('gate_locked', { volume: 0.3 }); return;
    }
    pt.done = true; pointsDone[roomIndex].add(def.id);
    if (pt.sprite && !pt.sprite.isDisposed) pt.sprite.alpha = 0.48;
    if (def.note) recordNote(def.note.category, def.note.title, def.note.text);
    notify(game, def.text, { seconds: 2.6, color: 0x7ef2e2 }); setInfo(def.text);
    audio?.playSfx(def.tool === 'ruler' ? 'ruler' : 'harp', { volume: 0.55 });
    updateHud(); persistRun(game);
    if (SECRET_BEATS[def.id]) void playStoryBeat(game, SECRET_BEATS[def.id]);
    return;
  }
  if (pt.kind === 'secret') {
    pt.done = true; pt.active = false; secretsFound[roomIndex].add(def.id);
    if (def.evidenceId) addEvidence(def.evidenceId);
    if (pt.sprite && !pt.sprite.isDisposed) pt.sprite.visible = false;
    if (pt.label && !pt.label.isDisposed) pt.label.visible = false;
    if (def.note) recordNote(def.note.category, def.note.title, def.note.text);
    game.burst(def.x, def.y, { color: 0xd9a6ff, count: 18, speed: 60, life: 0.65, size: 1.6 });
    notify(game, def.text, { seconds: 2.6, color: 0xd9a6ff }); setInfo(def.text);
    audio?.playSfx('secret', { volume: 0.65 });
    updateHud(); persistRun(game);
    if (SECRET_BEATS[def.id]) void playStoryBeat(game, SECRET_BEATS[def.id]);
    return;
  }
  if (pt.kind === 'rift') {
    pt.done = true; pt.active = false;
    if (def.evidenceId) addEvidence(def.evidenceId);
    if (def.note) recordNote(def.note.category, def.note.title, def.note.text);
    if (def.openDoorTiles) setTiles(def.openDoorTiles, '.', true, game);
    if (pt.sprite && !pt.sprite.isDisposed) pt.sprite.visible = false;
    if (pt.label && !pt.label.isDisposed) pt.label.visible = false;
    game.flash(0x7ef2e2, 0.32); game.burst(def.x, def.y, { color: 0x7ef2e2, count: 26, speed: 78, life: 0.8, size: 1.8 });
    audio?.playSfx('rift', { volume: 0.72 });
    notify(game, def.text, { seconds: 3.0, color: 0x9efcf0 });
    updateHud(); persistRun(game);
    if (SECRET_BEATS[def.id]) void playStoryBeat(game, SECRET_BEATS[def.id]);
    return;
  }
  if (pt.kind === 'order') openOrderPuzzle(game);
  if (pt.kind === 'sunstone') interactSunStone(game, pt);
}

function useGate(game, gate) {
  const room = currentRoom();
  if (gate === room.noiseGate) { notify(game, '虚门：扰动折射的幻象，门后无路。', { color: 0xff8c8c }); audio?.playSfx('error', { volume: 0.4 }); return; }
  if (room.id === 'nameless') { showEnding(game, 'nameless_epilogue'); return; }
  if (gate === room.rewindGoal) { showEnding(game, finalChoice || 'static_peace'); return; }
  if (gate === room.rewindExit) { audio?.playSfx('rewind', { volume: 0.45 }); goToRoom(game, roomIndex - 1, 'return'); return; }
  if (solvedMainCount(room) < room.artifacts.length) {
    notify(game, '塔门封印：请先释读本幕全部 ' + room.artifacts.length + ' 件圣物。');
    audio?.playSfx('gate_locked', { volume: 0.4 }); return;
  }
  if (room.id === 'amarna' && !debatesCleared.has('nefertiti_debate')) {
    notify(game, '请先与奈芙蒂蒂对话，完成【孤日之辩】！', { color: 0x7ef2e2 });
    audio?.playSfx('gate_locked', { volume: 0.4 }); return;
  }
  if (room.id === 'ramses' && !roomFlags[ROOM_INDEX_RAMSES].ramsesOrderSolved && !debatesCleared.has('meri_debate')) {
    notify(game, '密室未启：请先质问梅里或解开石门三廊归序。');
    audio?.playSfx('gate_locked', { volume: 0.4 }); return;
  }
  surveyScore += 250; coherence = 0; game.flash(0xffdf82, 0.14); audio?.playSfx('solve', { volume: 0.6 });
  notify(game, room.chapter + '封卷  +250 考据分', { color: 0xffd36a });
  goToRoom(game, roomIndex + 1, 'forward');
}

function compassTargets(room) {
  const gate = progressGate(room);
  const exit = gate ? [{ ...gate, name: gate.label, radius: 56 }] : [];
  if (phase === 'return') return exit;
  if (artifacts.length > 0) return artifacts;
  if (room.id === 'amarna' && !debatesCleared.has('nefertiti_debate')) return [{ ...room.npc, radius: 52 }];
  if (room.rift && hasEyeUnlocked() && !hasMentorPage()) return [room.rift];
  if (room.orderPuzzle && !roomFlags[ROOM_INDEX_RAMSES].ramsesOrderSolved) return [room.orderPuzzle];
  if (ritualSunDone && room.ritualPuzzle) return room.sunStones.map(s => ({ ...s, name: '王名归位', radius: 46 }));
  if (room.sunStones) {
    const next = room.sunOrder[litStones.length];
    const st = room.sunStones.find(s => s.id === next) || room.sunStones[0];
    return st ? [{ ...st, name: '圣石·' + st.label, radius: 46 }] : [];
  }
  const secrets = activePoints().filter(p => p.kind === 'secret').map(p => p.def);
  return [...secrets, ...exit];
}

function useCompass(game) {
  const route = findCompassRoute(player, currentRoom(), compassTargets(currentRoom()), canStand);
  toolSwing = 1;
  let text = '罗盘：未感应到新的回声。';
  if (route) {
    text = route.direction ? '罗盘：向' + route.direction + ' · ' + route.target.name + '（约 ' + route.steps + ' 格）' : '罗盘：已靠近「' + route.target.name + '」。';
    spawnCompassSonar(game, route);
  }
  notify(game, text + (noise >= 60 ? '（扰动令指针微颤）' : ''), { color: 0xff9de0 });
  setInfo(text); audio?.playSfx('compass', { volume: 0.55 });
}

function useActiveTool(game, interaction) {
  const tool = TOOLS[toolIndex];
  switch (interaction?.kind) {
    case 'book': openNotebook(game); break;
    case 'compass': useCompass(game); break;
    case 'npc': void talkNpc(game); break;
    case 'artifact': useToolOnArtifact(game, interaction.target, tool); break;
    case 'point': usePoint(game, interaction.target, tool); break;
    case 'gate': useGate(game, interaction.target); break;
    default:
      toolSwing = 0.6;
      notify(game, tool.id === 'brush' ? '近处没有可拂拭的尘沙。' : tool.id === 'ruler' ? '测绘尺未触及可摹刻之痕。' : '灯光掠过石壁，未见暗铭。', { seconds: 1.2 });
  }
}

function goToRoom(game, nextIndex, nextPhase) {
  if (transitionPending) return;
  transitionPending = true; state = 'transition';
  roomIndex = clamp(nextIndex, 0, ROOMS.length - 1);
  phase = nextPhase;
  const sp = currentRoom().spawn[nextPhase === 'return' ? 'rewind' : 'forward'];
  spawnX = sp.x; spawnY = sp.y; lastHint = '';
  persistRun(game);
  void game.restart().catch(() => { transitionPending = false; state = 'explore'; });
}

function showEnding(game, endingId) {
  if (state === 'ending') return;
  state = 'ending';
  const def = ENDINGS[endingId] || ENDINGS.static_peace;
  clearRun(game);
  game.pause();
  audio?.playMusic({ mood: endingId === 'hour_eleven' ? 'tense' : 'triumph', seed: 'nk-end-' + endingId, tempo: endingId === 'hour_eleven' ? 92 : 98, bars: 8 }, 0.85);

  const solved = totalSolvedCount(), evidence = evidencePercent(), sec = Math.round(rewindSeconds * 10) / 10;
  const grade = evidence >= 85 && errors <= 3 ? '甲等 S' : evidence >= 60 ? '乙等 A' : '丙等 B';
  if (!meta.endingsSeen.includes(endingId)) meta.endingsSeen.push(endingId);
  meta.clears += 1;
  meta.bestScore = Math.max(meta.bestScore, surveyScore);
  meta.bestEvidence = Math.max(meta.bestEvidence, evidence);
  meta.bestRewindSeconds = meta.bestRewindSeconds === null ? sec : Math.min(meta.bestRewindSeconds, sec);
  meta.bestGrade = grade;
  if (endingId === 'static_peace' && meta.loopCount < 2) {
    meta.loopCount = 2;
    meta.unlockedEye = true;
    meta.mentorNotes.push({ text: '末页朱砂字：第二次点灯时，去帝王谷找那扇从未敞开的门。' });
  } else if (endingId === 'true_dawn' && meta.loopCount < 3) {
    meta.loopCount = 3;
  }
  saveMeta(game, meta);

  const body = def.lines.join('\n');
  try {
    endingView = game.show({
      label: def.title, modal: true, skin: PAPYRUS_SKIN,
      root: {
        type: 'panel', anchor: 'center', card: true, width: 306, height: 174, padding: 8, gap: 3,
        layout: 'column', align: 'center', justify: 'center', border: { color: def.color, width: 1.5 },
        children: [
          { type: 'image', src: './assets/ornament-scarab.png', width: 40, height: 18 },
          { type: 'text', text: def.title, width: 'fill', height: 16, size: 11.5, color: def.color, bold: true, align: 'center' },
          { type: 'text', text: def.era, width: 'fill', height: 10, size: 6.2, color: 0x9be8dc, align: 'center' },
          { type: 'text', text: body, width: 'fill', height: 60, size: 6.9, color: 0xf6e6c2, align: 'center', paragraph: paragraphStyle(5, 11) },
          { type: 'text', text: def.unlockText, width: 'fill', height: 12, size: 6.5, color: 0xffd36a, align: 'center' },
          { type: 'text', text: '文物 ' + solved + '/' + TOTAL_MAIN_ARTIFACTS + ' · 考据分 ' + surveyScore + ' · 评级 ' + grade, width: 'fill', height: 11, size: 6.3, color: 0xd9c7a0, align: 'center' },
          { type: 'panel', width: 'fill', height: 21, gap: 8, layout: 'row', align: 'center', justify: 'center', children: [
            { type: 'button', name: 'nextBtn', text: endingId === 'static_peace' ? '开启二周目' : '返回标题', width: 112, height: 20, size: 8.5, color: 0xffd36a, textColor: 0x1a1324 },
            ...(endingId === 'true_dawn' ? [{ type: 'button', name: 'epiBtn', text: '进入无名者壁廊', width: 112, height: 20, size: 8.5, color: 0x5c3e6b, textColor: 0xfff0a8 }] : [])
          ] }
        ]
      }
    }, {
      initialFocus: 'nextBtn', paragraphCache: viewParagraphCache(game), state: () => ({ ok: true }),
      bind: {
        nextBtn: { tap: () => {
          endingView = undefined;
          if (endingId === 'static_peace') { resetRun(0, 'forward'); appMode = 'play'; }
          else { resetRun(0, 'forward'); appMode = 'title'; }
          void game.restart();
        } },
        ...(endingId === 'true_dawn' ? { epiBtn: { tap: () => {
          endingView = undefined; resetRun(ROOM_INDEX_NAMELESS, 'epilogue'); appMode = 'play'; void game.restart();
        } } } : {})
      }
    });
  } catch { game.resume(); state = 'rewind'; }
}

// ---------------------------------------------------------------------------
// 移动、相机、HUD 创建与主循环
// ---------------------------------------------------------------------------
function pointBlocked(px, py) {
  if (px < 0 || py < 0 || px >= worldWidth || py >= worldHeight) return true;
  const ch = roomMap.at(Math.floor(px / TILE), Math.floor(py / TILE));
  return ch !== '' && SOLID_CHARS.includes(ch);
}
function canStand(px, py) {
  const h = PLAYER_SIZE / 2 - 2;
  return !pointBlocked(px - h, py - h) && !pointBlocked(px + h, py - h) && !pointBlocked(px - h, py + h) && !pointBlocked(px + h, py + h);
}
function movePlayer(dt, game) {
  const dir = game.keys.axis(), mag = Math.hypot(dir.x, dir.y);
  if (mag < 0.05) { if (player && !player.isDisposed) { player.scaleY = 1 + Math.sin(game.time * 3.2) * 0.025; player.rotation = 0; } stepTimer = 0.08; return; }
  const sc = mag > 1 ? 1 / mag : 1;
  if (Math.abs(dir.x) > 0.08) facingSide = dir.x < 0 ? -1 : 1;
  const half = PLAYER_SIZE / 2;
  const nx = clamp(player.x + dir.x * sc * SPEED * dt, half, worldWidth - half);
  if (canStand(nx, player.y)) player.x = nx;
  const ny = clamp(player.y + dir.y * sc * SPEED * dt, half, worldHeight - half);
  if (canStand(player.x, ny)) player.y = ny;
  walkPhase += dt * 11;
  player.scaleX = facingSide; player.scaleY = 1 + Math.abs(Math.sin(walkPhase)) * 0.06 - 0.02; player.rotation = Math.sin(walkPhase) * 4;
  if (playerShadow && !playerShadow.isDisposed) { playerShadow.x = player.x; playerShadow.y = player.y + 13; }
  stepTimer -= dt;
  if (stepTimer <= 0) { stepTimer = 0.27; audio?.playSfx('step', { volume: 0.25, pitch: 0.9 + Math.random() * 0.2 }); game.burst(player.x, player.y + 13, { color: 0xdcb472, count: 2, speed: 12, life: 0.24, size: 1.3 }); }
}
function updateCamera(game, dt = 1, snap = false) {
  if (!player || player.isDisposed) return;
  const tx = clamp(player.x - game.screen.width / 2, 0, Math.max(0, worldWidth - game.screen.width));
  const ty = clamp(player.y - game.screen.height / 2, 0, Math.max(0, worldHeight - game.screen.height));
  if (snap) { game.view.x = tx; game.view.y = ty; } else { const k = Math.min(1, dt * 8); game.view.x += (tx - game.view.x) * k; game.view.y += (ty - game.view.y) * k; }
}

function createHud(game, room) {
  playerToolToken += 1; playerTool = undefined; hotbarIconsToken += 1;
  const itok = hotbarIconsToken;

  hudTopLeft = game.sprite(g => {
    g.beginFill(0x140f1e, 0.85).drawRoundRect(0, 0, 158, 32, 4).endFill();
    g.lineStyle(1, 0xd9a84e, 0.78).drawRoundRect(0, 0, 158, 32, 4);
  }, game.ui);
  hudTitle = game.text(room.chapter + ' · ' + room.title.replace(/^第.幕\s*·\s*|^隐藏终章\s*·\s*/, ''), { x: 6, y: 3, size: 7.2, color: 0xffdf82, bold: true, layer: hudTopLeft });
  hudPhase = game.text('', { x: 152, y: 3, size: 6.2, color: 0xffd36a, align: 'right', layer: hudTopLeft });
  hudInfo = game.text(room.subtitle || '', { x: 6, y: 17, size: 6.0, color: 0xe6d4b3, layer: hudTopLeft });
  game.pin(hudTopLeft, { left: 6, top: 5 });

  hudTopRight = game.sprite(g => {
    g.beginFill(0x140f1e, 0.85).drawRoundRect(0, 0, 128, 34, 4).endFill();
    g.lineStyle(1, 0xd9a84e, 0.78).drawRoundRect(0, 0, 128, 34, 4);
  }, game.ui);
  hudProgress = game.text('', { x: 6, y: 3, size: 6.7, color: 0xfbf3df, bold: true, layer: hudTopRight });
  hudCoherence = game.text('', { x: 6, y: 12.5, size: 6, color: 0x9be8dc, layer: hudTopRight });
  hudNoiseLabel = game.text('扰动 0', { x: 6, y: 22, size: 6, color: 0x9be8dc, layer: hudTopRight });
  noiseBar = game.bar({ x: 42, y: 24, width: 78, height: 5, value: noise, max: 100, color: noiseBarColor(noise), back: 0x2c2438, layer: hudTopRight });
  game.pin(hudTopRight, { right: 6, top: 5 });

  muteButton = game.button(settings.muted ? '静音' : '音效', { x: 0, y: 0, width: 28, height: 15, size: 6.5, color: 0x26354d, textColor: 0xfbf3df }, () => {
    if (appMode !== 'play') return;
    settings.muted = !settings.muted; audio?.applySettings(settings); saveSettings(game, settings); updateHud();
  });
  game.pin(muteButton, { right: 38, top: 41 });
  pauseButton = game.button('菜单', { x: 0, y: 0, width: 28, height: 15, size: 6.5, color: 0x3b3145, textColor: 0xffd36a }, () => { if (canUseHudAction()) openPauseMenu(game); });
  game.pin(pauseButton, { right: 6, top: 41 });

  rewindPill = game.sprite(g => {
    g.beginFill(0x111f2b, 0.9).drawRoundRect(-46, -8, 92, 16, 4).endFill();
    g.lineStyle(1, 0x5eece0, 0.9).drawRoundRect(-46, -8, 92, 16, 4);
  }, game.ui);
  rewindTimerText = game.text('夜航 0.0s', { x: 0, y: -4.5, size: 6.8, color: 0x7ef2e2, bold: true, align: 'center', layer: rewindPill });
  rewindPill.visible = phase === 'return';
  game.pin(rewindPill, { centerX: 0, top: 41 });

  hudHintBg = game.sprite(g => {
    g.beginFill(0x140f1e, 0.8).drawRoundRect(-122, -7, 244, 14, 4).endFill();
    g.lineStyle(0.8, 0x8f744c, 0.6).drawRoundRect(-122, -7, 244, 14, 4);
  }, game.ui);
  hudHint = game.text('', { x: 0, y: -4, size: 6.3, color: 0xdff5ef, align: 'center', layer: hudHintBg });
  game.pin(hudHintBg, { centerX: 0, bottom: 30 });

  hotbarGroup = game.sprite(() => {}, game.ui);
  hotbarSlots = [];
  for (let i = 0; i < TOOLS.length; i += 1) {
    const t = TOOLS[i], node = game.sprite(() => {}, hotbarGroup);
    node.x = (i - 2) * 26;
    const bg = game.sprite(() => {}, node);
    const keyLabel = game.text(t.key, { x: -8, y: -10, size: 5.5, color: 0xc2b293, layer: node });
    const badge = i === 4 ? game.text('', { x: 8, y: -10, size: 5.5, color: 0xffd36a, align: 'right', layer: node }) : undefined;
    hotbarSlots.push({ node, bg, keyLabel, badge });
    game.onTap(node, () => selectTool(game, i, true));
    void game.image(TOOL_ASSETS[t.id], { x: 0, y: 1, width: 15, height: 15, smooth: false, layer: node }).then(icon => {
      if (itok !== hotbarIconsToken || node.isDisposed) { if (!icon.isDisposed) game.remove(icon); return; }
      game.toFront(keyLabel); if (badge) game.toFront(badge);
    }).catch(() => {});
  }
  game.pin(hotbarGroup, { centerX: 0, bottom: 4 });

  try {
    game.touchStick({ radius: 22, floating: { area: () => ({ x: game.safe.x, y: game.safe.y + 44, width: game.safe.width * 0.5, height: Math.max(40, game.safe.height - 76) }) } });
    game.touchButton('交互', { x: 288, y: 128, key: 'e', radius: 17, color: 0xffd36a });
  } catch {}

  interactBadge = game.sprite(g => {
    g.beginFill(0x181322, 0.92).drawRoundRect(-11, -8, 22, 14, 4).endFill();
    g.lineStyle(1, 0xffd36a, 0.95).drawRoundRect(-11, -8, 22, 14, 4);
  }, game.world);
  game.text('E', { x: 0, y: -5.5, size: 7.5, color: 0xffd36a, bold: true, align: 'center', layer: interactBadge });
  interactBadge.visible = false;

  lastInfoText = ''; lastHint = ''; updateHud(); void updatePlayerTool(game);
}

function updateHint(interaction, time) {
  if (!hudHint || hudHint.isDisposed) return;
  const room = currentRoom(), tool = TOOLS[toolIndex], target = interaction?.target;
  let text = '', bp;
  if (interaction?.kind === 'artifact') {
    const d = obsSet(roomIndex, target.id); bp = { x: target.x, y: target.y - 36 };
    if (d.size >= target.steps.length) text = '证词齐备：E 释读「' + target.name + '」';
    else { const n = TOOLS.find(t => t.id === target.steps[target.steps.findIndex((_, i) => !d.has(i))].tool); text = '「' + target.name + '」需 ' + n.name + '[' + n.key + ']'; }
  } else if (interaction?.kind === 'npc') {
    bp = { x: target.x, y: target.y - 34 };
    text = (phase === 'forward' && target.debateId && !debatesCleared.has(target.debateId) && solvedMainCount(room) >= room.artifacts.length)
      ? 'E 出证质问 · ' + target.name : 'E 与 ' + target.name + ' 对话';
  } else if (interaction?.kind === 'point') {
    bp = { x: target.def.x, y: target.def.y - 26 };
    text = target.kind === 'rift' ? 'E 映照时空裂隙【现代末页】'
      : target.kind === 'sunstone' ? (ritualSunDone ? 'E 秤心审判 · 归位王名' : target.lit ? '已燃「' + target.def.label + '」' : 'E 燃起圣石「' + target.def.label + '」')
      : target.kind === 'order' ? 'E 开启王室密室石门' : 'E 查验 ' + target.def.name;
  } else if (interaction?.kind === 'gate') {
    bp = { x: target.x, y: target.y - 38 };
    text = room.id === 'nameless' ? 'E 迈向黎明之门' : target === room.rewindGoal ? 'E 抵达玛阿特原点，完成闭环' : 'E 前往 ' + (target.label || '下一幕');
  } else if (interaction?.kind === 'compass') text = 'E 摇响回声罗盘';
  else if (interaction?.kind === 'book') text = 'E 翻阅纸草手札';

  if (interactBadge && !interactBadge.isDisposed) {
    interactBadge.visible = Boolean(bp);
    if (bp) { interactBadge.x = bp.x; interactBadge.y = bp.y + Math.sin(time * 5) * 2.2; }
  }
  if (!text) text = 'WASD 移动 · 1-5 切工具 · E 交互 · I 手札 · ESC 菜单';
  if (text !== lastHint) { lastHint = text; hudHint.text = text; }
}

const renderPixelRatio = (() => {
  const dpr = window.devicePixelRatio || 1;
  const sw = window.screen?.availWidth || window.innerWidth || 960;
  return clamp(Math.ceil((Math.max(stageCanvas?.getBoundingClientRect().width || 0, Math.min(960, sw * 0.96)) * dpr) / DESIGN_WIDTH), 2, 3);
})();

await play({
  canvas: stageCanvas, width: DESIGN_WIDTH, height: DESIGN_HEIGHT, fit: 'expand', background: 0x130e1c, pixelRatio: renderPixelRatio,
  onError(error) { console.error('回声考古运行错误：', error); if (playerStatus) playerStatus.textContent = '运行异常，请刷新重试。'; },

  async setup(game) {
    settings = loadSettings(game);
    meta = loadMeta(game);
    audio = createAudioController(game, () => settings);
    await preloadAllTextures(game);

    titleView = bagView = inspectView = puzzleView = puzzleState = debateView = pauseView = settingsView = helpView = endingView = choiceView = undefined;
    artifacts = []; pointsRuntime = []; stonesRuntime = []; braziersRuntime = []; dustMotes = []; compassNodes = [];
    noiseVisuals = { fakeClues: [], phantoms: [], gate: undefined };
    tileArt = exitGateSprite = exitGateGlow = exitGateLabel = goalBeacon = interactBadge = noiseBar = riftNode = undefined;
    hotbarSlots = [];

    if (appMode === 'title') {
      state = 'title'; worldWidth = DESIGN_WIDTH; worldHeight = DESIGN_HEIGHT;
      game.view.x = 0; game.view.y = 0;
      const coverUrl = meta.loopCount >= 2 ? './assets/title-cover-loop2.png' : './assets/title-cover.png';
      try { await game.image(coverUrl, { x: DESIGN_WIDTH / 2, y: DESIGN_HEIGHT / 2, width: DESIGN_WIDTH, height: DESIGN_HEIGHT, smooth: false, layer: 'world' }); }
      catch { game.rect(DESIGN_WIDTH / 2, DESIGN_HEIGHT / 2, DESIGN_WIDTH, DESIGN_HEIGHT, 0x181322); }
      drawDustMotes(game, 30, DESIGN_WIDTH, DESIGN_HEIGHT, game.world);
      const { spec, intensity } = currentMusicSpec();
      audio.playMusic(spec, intensity);
      transitionPending = false;
      if (playerStatus) playerStatus.textContent = meta.loopCount >= 2 ? '二周目已解锁 · 日食十二门已显现' : '点击开始新的调查 · 探索新王国三百年悬案';
      openTitleOverlay(game);
      return;
    }

    const room = currentRoom();
    worldWidth = room.cols * room.tileSize; worldHeight = room.rows * room.tileSize;
    state = phase === 'return' ? 'rewind' : 'explore';
    await drawBackdrop(game, room);
    roomMap = game.tiles(room.map, { x: 0, y: 0, size: room.tileSize, solid: room.solid, colors: room.colors });
    applyRoomStateToMap();
    tileArt = createTileArtRenderer(game, room, roomMap, phase === 'return');
    drawLightOverlay(game, room);
    void createBraziers(game, room);
    drawDustMotes(game, 26, worldWidth, worldHeight, game.world);

    npcBaseY = room.npc.y;
    npcShadow = game.sprite(g => { g.beginFill(0x0d0914, 0.36).drawEllipse(-12, -5, 24, 9).endFill(); }, game.world);
    npcShadow.x = room.npc.x; npcShadow.y = room.npc.y + 22;
    playerShadow = game.sprite(g => { g.beginFill(0x0d0914, 0.38).drawEllipse(-11, -4, 22, 8).endFill(); }, game.world);
    playerShadow.x = spawnX; playerShadow.y = spawnY + 13;
    npcLabel = game.text(room.npc.name, { x: room.npc.x, y: room.npc.y + 32, size: 7, color: 0xffe2a3, align: 'center', layer: 'world' });

    const npcAsset = room.npc.id === 'tutankhamun' ? './assets/tutankhamun-hero.png'
      : room.npc.id === 'meri' ? './assets/scribe-meri-hero.png'
      : room.npc.id === 'anubis' ? './assets/anubis-hero.png' : './assets/nefertari-hero.png';
    const [npcImg, pImg] = await Promise.all([
      loadPropSprite(game, npcAsset, room.npc.x, room.npc.y, 32, 48, () => game.rect(room.npc.x, room.npc.y, 20, 32, 0xe0b85c)),
      loadPropSprite(game, PLAYER_ASSET, spawnX, spawnY, PLAYER_SIZE, PLAYER_SIZE, () => game.rect(spawnX, spawnY, PLAYER_SIZE, PLAYER_SIZE, 0xe5b878))
    ]);
    npcSprite = npcImg; player = pImg;
    bindWorldTap(game, npcSprite, () => void talkNpc(game), () => nearPoint(room.npc.x, room.npc.y, room.npc.radius + 16));

    for (const item of room.artifacts) drawArtifact(game, item);
    createPoints(game, room);
    updateSecretVisibility();
    createNoiseVisuals(game, room);

    const rIdx = roomIndex;
    if (phase !== 'return' && room.forwardGate && room.id !== 'sanctum') {
      const gate = room.forwardGate;
      exitGateGlow = game.sprite(g => { g.beginRadialGradientFill(0, 0, 32, [{ offset: 0, color: 0xffd36a, alpha: 0.42 }, { offset: 1, color: 0xffd36a, alpha: 0 }]).drawCircle(0, 0, 32).endFill(); }, game.world);
      exitGateGlow.x = gate.x; exitGateGlow.y = gate.y;
      const ph = game.rect(gate.x, gate.y, 18, 56, 0xf0b34e); exitGateSprite = ph;
      exitGateLabel = game.text(room.id === 'nameless' ? 'DAWN' : 'NEXT', { x: gate.x, y: gate.y - 38, size: 6.2, color: 0xfff0b5, align: 'center', layer: 'world' });
      void loadPropSprite(game, './assets/gate-signal.png', gate.x, gate.y, 28, 56, () => ph).then(art => {
        if (art === ph || rIdx !== roomIndex) { if (art !== ph && !art.isDisposed) game.remove(art); return; }
        if (!ph.isDisposed) game.remove(ph); exitGateSprite = art;
        bindWorldTap(game, art, () => useGate(game, gate), () => nearPoint(gate.x, gate.y, 70));
      });
    } else if (phase === 'return') {
      if (room.rewindGoal) {
        const goal = room.rewindGoal;
        goalBeacon = game.sprite(g => {
          g.beginRadialGradientFill(0, 0, 26, [{ offset: 0, color: 0x7ef2e2, alpha: 0.55 }, { offset: 1, color: 0x7ef2e2, alpha: 0 }]).drawCircle(0, 0, 26).endFill();
          g.lineStyle(1.6, 0xbefaf0, 0.95).drawCircle(0, 0, 11);
        }, game.world);
        goalBeacon.x = goal.x; goalBeacon.y = goal.y;
        game.text('ORIGIN', { x: goal.x, y: goal.y - 24, size: 6.5, color: 0x7ef2e2, align: 'center', layer: 'world' });
        bindWorldTap(game, goalBeacon, () => useGate(game, goal), () => nearPoint(goal.x, goal.y, 68));
      }
      if (room.rewindExit) {
        const gate = room.rewindExit;
        exitGateGlow = game.sprite(g => { g.beginRadialGradientFill(0, 0, 32, [{ offset: 0, color: 0x5eece0, alpha: 0.44 }, { offset: 1, color: 0x5eece0, alpha: 0 }]).drawCircle(0, 0, 32).endFill(); }, game.world);
        exitGateGlow.x = gate.x; exitGateGlow.y = gate.y;
        const ph = game.rect(gate.x, gate.y, 16, 54, 0x5eece0); exitGateSprite = ph;
        exitGateLabel = game.text('RETURN', { x: gate.x, y: gate.y - 38, size: 6.2, color: 0x7ef2e2, align: 'center', layer: 'world' });
        void loadPropSprite(game, './assets/gate-return.png', gate.x, gate.y, 28, 56, () => ph).then(art => {
          if (art === ph || rIdx !== roomIndex) { if (art !== ph && !art.isDisposed) game.remove(art); return; }
          if (!ph.isDisposed) game.remove(ph); exitGateSprite = art;
          bindWorldTap(game, art, () => useGate(game, gate), () => nearPoint(gate.x, gate.y, 70));
        });
      }
    }

    createHud(game, room);
    if (player && !player.isDisposed) game.toFront(player);
    if (interactBadge && !interactBadge.isDisposed) game.toFront(interactBadge);
    updateCamera(game, 1, true);
    transitionPending = false;
    updateHud();
    const { spec, intensity } = currentMusicSpec();
    audio.playMusic(spec, intensity);

    if (roomIndex === 0 && phase === 'forward' && !openingShown) {
      openingShown = true; state = 'dialogue';
      game.after(0.5, () => { void openingPrologue(game); });
    } else {
      showChapterBanner(game, room);
      if (phase !== 'return' && !roomFlags[roomIndex].introShown) {
        game.after(1.3, () => { void playActIntro(game, room); });
      }
    }
    focusStage();
    if (playerStatus) playerStatus.textContent = 'WASD 移动 · 1-5 切工具 · E 交互/质证 · I 纸草手札 · ESC 菜单';
  },

  update(dt, game) {
    animateDustMotes(dt);
    if (appMode === 'title') return;
    animateBraziers(game.time);
    animateNoiseVisuals(dt);
    if (noiseBar && !noiseBar.isDisposed) noiseBar.step(dt);
    if (npcSprite && !npcSprite.isDisposed) {
      npcSprite.y = npcBaseY + Math.sin(game.time * 2.1) * 1.4;
      if (roomIndex === 0) npcSprite.alpha = 0.86 + Math.sin(game.time * 2.8) * 0.1;
    }
    for (const r of artifacts) {
      if (r.glyphSprite && !r.glyphSprite.isDisposed) r.glyphSprite.y = r.glyphBaseY + Math.sin(game.time * 3 + r.x * 0.05) * 1.6;
      if (r.aura?.visible && !r.aura.isDisposed) { const p = 0.9 + Math.sin(game.time * 4.5 + r.x) * 0.16; r.aura.scaleX = p; r.aura.scaleY = p; }
    }
    if (riftNode?.sprite?.visible && !riftNode.sprite.isDisposed) {
      riftNode.sprite.alpha = 0.72 + Math.sin(game.time * 6) * 0.28;
    }

    if (transitionPending || state === 'ending' || state === 'transition' || !player || player.isDisposed) return;
    if (state === 'dialogue') return;
    if (bagView) { handleBagKeys(game); return; }
    if (settingsView || helpView || debateView || choiceView) return;
    if (pauseView) { if (pressed(game, 'escape')) closePauseMenu(); return; }
    if (state === 'inspect') { if (pressed(game, 'escape')) closeInspect(); return; }
    if (state === 'puzzle') {
      if (pressed(game, 'escape')) { closePuzzle(); return; }
      if (puzzleState) {
        for (let i = 0; i < (puzzleState.choiceCount || 0); i += 1) if (pressed(game, String(i + 1))) puzzleState.choose?.(i);
        if (pressed(game, 'enter')) puzzleState.confirm?.();
        if (pressed(game, 'backspace')) puzzleState.undo?.();
      }
      return;
    }
    if (state !== 'explore' && state !== 'rewind') return;

    if (phase === 'return') {
      rewindSeconds += dt;
      if (rewindTimerText && !rewindTimerText.isDisposed) {
        const s = Math.round(rewindSeconds * 10) / 10;
        rewindTimerText.text = '夜航 ' + s.toFixed(1) + 's · ' + rewindEfficiency(s);
      }
    }
    if (toolSwing > 0) toolSwing = Math.max(0, toolSwing - dt * 5);
    if (pressed(game, 'escape')) { openPauseMenu(game); return; }
    if (pressed(game, 'i')) { openNotebook(game); return; }

    let switched = false;
    for (let i = 0; i < TOOLS.length; i += 1) if (pressed(game, String(i + 1)) && toolIndex !== i) { toolIndex = i; switched = true; }
    if (pressed(game, 'q')) { toolIndex = (toolIndex + 1) % TOOLS.length; switched = true; }
    if (Math.abs(game.pointer.wheel) > 0.5) { toolIndex = (toolIndex + (game.pointer.wheel > 0 ? 1 : -1) + TOOLS.length) % TOOLS.length; switched = true; }
    if (switched) {
      audio?.playSfx('ui_click', { volume: 0.36 }); updateHud(); void updatePlayerTool(game);
      setInfo('手持：' + TOOLS[toolIndex].name + (toolIndex === 2 && hasEyeUnlocked() ? '·显影' : ''));
    }

    movePlayer(dt, game); positionPlayerTool(); updateCamera(game, dt, false);
    const interaction = nearbyInteraction(); updateHint(interaction, game.time);
    if (exitGateGlow && !exitGateGlow.isDisposed) { const s = 0.92 + Math.sin(game.time * 3.5) * 0.12; exitGateGlow.scaleX = s; exitGateGlow.scaleY = s; }
    if (goalBeacon && !goalBeacon.isDisposed) { goalBeacon.rotation += dt * 36; goalBeacon.alpha = 0.82 + Math.sin(game.time * 4) * 0.16; }
    if (pressed(game, 'e') || pressed(game, 'space')) useActiveTool(game, interaction);
  }
});
