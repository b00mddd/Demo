// SPDX-License-Identifier: Apache-2.0
// 《回声考古 · 新王国残卷》多周目元存档（Meta）与单局存档（Run）管理。

export const SAVE_VERSION = 3;
export const SAVE_KEY = 'echo-archive-nk-v3';
const SETTINGS_KEY = SAVE_KEY + ':settings';
const META_KEY = SAVE_KEY + ':meta';
const RUN_KEY = SAVE_KEY + ':run';

export const DEFAULT_SETTINGS = {
  muted: false,
  musicVolume: 0.45,
  sfxVolume: 0.72,
  reducedMotion: false
};

export const DEFAULT_META = {
  loopCount: 1,
  endingsSeen: [],
  unlockedEye: false,
  hasMentorPage: false,
  hasScribeSeal: false,
  mentorNotes: [],
  clears: 0,
  bestScore: 0,
  bestEvidence: 0,
  bestRewindSeconds: null,
  bestGrade: '',
  bestErrors: null
};

const clampNum = (value, min, max, fallback) => {
  const n = Number(value);
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
};

export function loadSettings(game) {
  try {
    const raw = game.load(SETTINGS_KEY, null);
    if (!raw || typeof raw !== 'object') return { ...DEFAULT_SETTINGS };
    return {
      muted: Boolean(raw.muted),
      musicVolume: clampNum(raw.musicVolume, 0, 1, DEFAULT_SETTINGS.musicVolume),
      sfxVolume: clampNum(raw.sfxVolume, 0, 1, DEFAULT_SETTINGS.sfxVolume),
      reducedMotion: Boolean(raw.reducedMotion)
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(game, settings) {
  try {
    game.save(SETTINGS_KEY, {
      muted: Boolean(settings.muted),
      musicVolume: clampNum(settings.musicVolume, 0, 1, DEFAULT_SETTINGS.musicVolume),
      sfxVolume: clampNum(settings.sfxVolume, 0, 1, DEFAULT_SETTINGS.sfxVolume),
      reducedMotion: Boolean(settings.reducedMotion)
    });
  } catch {
    // 忽略受限存储异常
  }
}

export function loadMeta(game) {
  try {
    const raw = game.load(META_KEY, null);
    if (!raw || typeof raw !== 'object') return { ...DEFAULT_META, endingsSeen: [], mentorNotes: [] };
    return {
      loopCount: Math.max(1, Math.floor(Number(raw.loopCount) || 1)),
      endingsSeen: Array.isArray(raw.endingsSeen) ? [...new Set(raw.endingsSeen.map(String))] : [],
      unlockedEye: Boolean(raw.unlockedEye),
      hasMentorPage: Boolean(raw.hasMentorPage),
      hasScribeSeal: Boolean(raw.hasScribeSeal),
      mentorNotes: Array.isArray(raw.mentorNotes) ? raw.mentorNotes.filter(x => x && typeof x.text === 'string') : [],
      clears: Math.max(0, Math.floor(Number(raw.clears) || 0)),
      bestScore: Math.max(0, Math.floor(Number(raw.bestScore) || 0)),
      bestEvidence: clampNum(raw.bestEvidence, 0, 100, 0),
      bestRewindSeconds: Number.isFinite(Number(raw.bestRewindSeconds)) ? Number(raw.bestRewindSeconds) : null,
      bestGrade: typeof raw.bestGrade === 'string' ? raw.bestGrade : '',
      bestErrors: Number.isFinite(Number(raw.bestErrors)) ? Number(raw.bestErrors) : null
    };
  } catch {
    return { ...DEFAULT_META, endingsSeen: [], mentorNotes: [] };
  }
}

export function saveMeta(game, meta) {
  try {
    game.save(META_KEY, {
      ...meta,
      endingsSeen: [...new Set(meta.endingsSeen || [])],
      mentorNotes: [...(meta.mentorNotes || [])]
    });
  } catch {
    // 忽略
  }
}

export function serializeRunState(stateObj) {
  return {
    version: SAVE_VERSION,
    savedAt: Date.now(),
    roomIndex: stateObj.roomIndex,
    phase: stateObj.phase === 'return' ? 'return' : stateObj.phase === 'epilogue' ? 'epilogue' : 'forward',
    playerX: Math.round(stateObj.playerX),
    playerY: Math.round(stateObj.playerY),
    openingShown: Boolean(stateObj.openingShown),
    worldRewritten: Boolean(stateObj.worldRewritten),
    toolIndex: stateObj.toolIndex,
    noise: stateObj.noise,
    coherence: stateObj.coherence,
    bestCoherence: stateObj.bestCoherence,
    errors: stateObj.errors,
    surveyScore: stateObj.surveyScore,
    rewindSeconds: Math.round((stateObj.rewindSeconds || 0) * 10) / 10,
    litStones: Array.isArray(stateObj.litStones) ? [...stateObj.litStones] : [],
    ritualSunDone: Boolean(stateObj.ritualSunDone),
    ritualOrderDone: Boolean(stateObj.ritualOrderDone),
    hiddenMeriDialog: Boolean(stateObj.hiddenMeriDialog),
    finalChoice: typeof stateObj.finalChoice === 'string' ? stateObj.finalChoice : '',
    wrongByRoom: Array.isArray(stateObj.wrongByRoom) ? [...stateObj.wrongByRoom] : [],
    recentWrongByRoom: Array.isArray(stateObj.recentWrongByRoom) ? [...stateObj.recentWrongByRoom] : [],
    solvedArtifacts: stateObj.solvedArtifacts.map(set => Array.from(set)),
    observations: stateObj.observations.map(map => {
      const out = {};
      for (const [id, set] of map.entries()) out[id] = Array.from(set);
      return out;
    }),
    secretsFound: stateObj.secretsFound.map(set => Array.from(set)),
    pointsDone: (stateObj.pointsDone || []).map(set => Array.from(set)),
    debatesCleared: Array.from(stateObj.debatesCleared || []),
    evidenceIds: Array.from(stateObj.evidenceIds || []),
    roomFlags: stateObj.roomFlags.map(flags => ({ ...(flags || {}) })),
    notebook: {
      artifacts: [...(stateObj.notebook?.artifacts || [])],
      people: [...(stateObj.notebook?.people || [])],
      puzzles: [...(stateObj.notebook?.puzzles || [])],
      chronology: [...(stateObj.notebook?.chronology || [])]
    }
  };
}

export function deserializeRunState(raw, roomCount = 6) {
  if (!raw || typeof raw !== 'object' || raw.version !== SAVE_VERSION) return null;
  const roomIndex = Math.floor(Number(raw.roomIndex));
  if (!Number.isFinite(roomIndex) || roomIndex < 0 || roomIndex >= roomCount) return null;
  if (!Array.isArray(raw.solvedArtifacts) || raw.solvedArtifacts.length !== roomCount) return null;
  if (!Array.isArray(raw.observations) || raw.observations.length !== roomCount) return null;

  const toSetArray = (arr) => Array.from({ length: roomCount }, (_, idx) => {
    const items = Array.isArray(arr?.[idx]) ? arr[idx] : [];
    return new Set(items.map(String));
  });

  const observations = Array.from({ length: roomCount }, (_, idx) => {
    const map = new Map();
    const record = raw.observations[idx];
    if (record && typeof record === 'object') {
      for (const [id, steps] of Object.entries(record)) {
        if (Array.isArray(steps)) {
          map.set(id, new Set(steps.map(Number).filter(n => Number.isInteger(n) && n >= 0)));
        }
      }
    }
    return map;
  });

  const nb = raw.notebook && typeof raw.notebook === 'object' ? raw.notebook : {};
  const cleanNotes = (list) => Array.isArray(list)
    ? list.filter(item => item && typeof item.title === 'string' && typeof item.text === 'string')
    : [];

  return {
    savedAt: Number(raw.savedAt) || 0,
    roomIndex,
    phase: raw.phase === 'return' ? 'return' : raw.phase === 'epilogue' ? 'epilogue' : 'forward',
    playerX: Number.isFinite(Number(raw.playerX)) ? Number(raw.playerX) : null,
    playerY: Number.isFinite(Number(raw.playerY)) ? Number(raw.playerY) : null,
    openingShown: Boolean(raw.openingShown),
    worldRewritten: Boolean(raw.worldRewritten),
    toolIndex: clampNum(raw.toolIndex, 0, 4, 0),
    noise: clampNum(raw.noise, 0, 100, 0),
    coherence: Math.max(0, Math.floor(Number(raw.coherence) || 0)),
    bestCoherence: Math.max(0, Math.floor(Number(raw.bestCoherence) || 0)),
    errors: Math.max(0, Math.floor(Number(raw.errors) || 0)),
    surveyScore: Math.max(0, Math.floor(Number(raw.surveyScore) || 0)),
    rewindSeconds: Math.max(0, Number(raw.rewindSeconds) || 0),
    litStones: Array.isArray(raw.litStones) ? raw.litStones.map(String) : [],
    ritualSunDone: Boolean(raw.ritualSunDone),
    ritualOrderDone: Boolean(raw.ritualOrderDone),
    hiddenMeriDialog: Boolean(raw.hiddenMeriDialog),
    finalChoice: typeof raw.finalChoice === 'string' ? raw.finalChoice : '',
    wrongByRoom: Array.from({ length: roomCount }, (_, i) => Math.max(0, Math.floor(Number(raw.wrongByRoom?.[i]) || 0))),
    recentWrongByRoom: Array.from({ length: roomCount }, (_, i) => Math.max(0, Math.floor(Number(raw.recentWrongByRoom?.[i]) || 0))),
    solvedArtifacts: toSetArray(raw.solvedArtifacts),
    observations,
    secretsFound: toSetArray(raw.secretsFound),
    pointsDone: toSetArray(raw.pointsDone),
    debatesCleared: new Set(Array.isArray(raw.debatesCleared) ? raw.debatesCleared.map(String) : []),
    evidenceIds: new Set(Array.isArray(raw.evidenceIds) ? raw.evidenceIds.map(String) : []),
    roomFlags: Array.from({ length: roomCount }, (_, i) => ({ ...(raw.roomFlags?.[i] || {}) })),
    notebook: {
      artifacts: cleanNotes(nb.artifacts),
      people: cleanNotes(nb.people),
      puzzles: cleanNotes(nb.puzzles),
      chronology: cleanNotes(nb.chronology)
    }
  };
}

export function loadRun(game, roomCount = 6) {
  try {
    return deserializeRunState(game.load(RUN_KEY, null), roomCount);
  } catch {
    return null;
  }
}

export function saveRun(game, stateObj) {
  try {
    game.save(RUN_KEY, serializeRunState(stateObj));
  } catch {
    // 忽略
  }
}

export function clearRun(game) {
  try {
    game.save(RUN_KEY, null);
  } catch {
    // 忽略
  }
}

export function hasSavedRun(game, roomCount = 6) {
  return loadRun(game, roomCount) !== null;
}
