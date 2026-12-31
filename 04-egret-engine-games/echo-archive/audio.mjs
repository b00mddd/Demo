// SPDX-License-Identifier: Apache-2.0
// 程序化音效与动态配乐控制器（基于 @egret/engine/play 内置 Web Audio 合成器）。

const SFX_RECIPES = {
  brush: [
    { wave: 'noise', from: 1100, to: 420, seconds: 0.14, volume: 0.35, decay: 6 },
    { wave: 'noise', from: 760, to: 1400, seconds: 0.1, volume: 0.22, decay: 8 }
  ],
  ruler: [
    { wave: 'triangle', from: 980, to: 1240, seconds: 0.06, volume: 0.3, decay: 10 },
    { wave: 'sine', from: 1480, to: 1480, seconds: 0.08, volume: 0.22, decay: 9 }
  ],
  lamp: [
    { wave: 'sine', from: 520, to: 880, seconds: 0.22, volume: 0.3, decay: 4, noise: 0.05 },
    { wave: 'triangle', from: 1040, to: 1320, seconds: 0.28, volume: 0.2, decay: 5 }
  ],
  compass: [
    { wave: 'sine', from: 660, to: 990, seconds: 0.16, volume: 0.32, decay: 6 },
    { wave: 'sine', from: 990, to: 1320, seconds: 0.26, volume: 0.2, decay: 4 }
  ],
  door: [
    { wave: 'noise', from: 180, to: 90, seconds: 0.42, volume: 0.48, decay: 3 },
    { wave: 'saw', from: 95, to: 52, seconds: 0.38, volume: 0.25, decay: 4 }
  ],
  solve: [
    { wave: 'triangle', from: 523.25, to: 523.25, seconds: 0.11, volume: 0.35, decay: 5 },
    { wave: 'triangle', from: 659.25, to: 659.25, seconds: 0.11, volume: 0.35, decay: 5 },
    { wave: 'triangle', from: 783.99, to: 783.99, seconds: 0.12, volume: 0.35, decay: 4 },
    { wave: 'sine', from: 1046.5, to: 1046.5, seconds: 0.34, volume: 0.38, decay: 3 }
  ],
  error: [
    { wave: 'saw', from: 190, to: 135, seconds: 0.16, volume: 0.36, decay: 5 },
    { wave: 'square', from: 145, to: 98, seconds: 0.22, volume: 0.25, decay: 6 }
  ],
  step: { wave: 'noise', from: 420, to: 180, seconds: 0.055, volume: 0.14, decay: 11 },
  page: [
    { wave: 'noise', from: 2100, to: 900, seconds: 0.08, volume: 0.22, decay: 9 },
    { wave: 'sine', from: 480, to: 620, seconds: 0.05, volume: 0.1, decay: 10 }
  ],
  sunstone: [
    { wave: 'sine', from: 440, to: 660, seconds: 0.18, volume: 0.34, decay: 4 },
    { wave: 'triangle', from: 880, to: 1320, seconds: 0.32, volume: 0.28, decay: 3 }
  ],
  rewind: [
    { wave: 'saw', from: 880, to: 220, seconds: 0.32, volume: 0.25, decay: 3, noise: 0.08 },
    { wave: 'sine', from: 220, to: 520, seconds: 0.38, volume: 0.28, decay: 3 }
  ],
  ui_click: { wave: 'triangle', from: 720, to: 960, seconds: 0.05, volume: 0.22, decay: 12 },
  secret: [
    { wave: 'sine', from: 587.33, to: 587.33, seconds: 0.12, volume: 0.32, decay: 4 },
    { wave: 'sine', from: 783.99, to: 783.99, seconds: 0.12, volume: 0.32, decay: 4 },
    { wave: 'sine', from: 1174.66, to: 1174.66, seconds: 0.4, volume: 0.32, decay: 3 }
  ],
  gate_locked: [
    { wave: 'square', from: 160, to: 120, seconds: 0.09, volume: 0.22, decay: 9 },
    { wave: 'square', from: 140, to: 100, seconds: 0.12, volume: 0.18, decay: 8 }
  ],
  harp: [
    { wave: 'triangle', from: 440, to: 438, seconds: 0.16, volume: 0.26, decay: 4 },
    { wave: 'sine', from: 554.37, to: 552, seconds: 0.22, volume: 0.22, decay: 3.5 },
    { wave: 'triangle', from: 659.25, to: 657, seconds: 0.34, volume: 0.24, decay: 3 }
  ],
  objection: [
    { wave: 'saw', from: 196, to: 196, seconds: 0.08, volume: 0.42, decay: 6, noise: 0.1 },
    { wave: 'triangle', from: 587.33, to: 587.33, seconds: 0.16, volume: 0.4, decay: 4 },
    { wave: 'sine', from: 880, to: 880, seconds: 0.28, volume: 0.38, decay: 3 }
  ],
  seal_lock: [
    { wave: 'saw', from: 110, to: 72, seconds: 0.48, volume: 0.46, decay: 2.5, noise: 0.12 },
    { wave: 'square', from: 146, to: 98, seconds: 0.32, volume: 0.28, decay: 4 }
  ],
  seal_break: [
    { wave: 'noise', from: 1800, to: 600, seconds: 0.22, volume: 0.38, decay: 5 },
    { wave: 'triangle', from: 523.25, to: 523.25, seconds: 0.12, volume: 0.38, decay: 4 },
    { wave: 'triangle', from: 659.25, to: 659.25, seconds: 0.12, volume: 0.38, decay: 4 },
    { wave: 'sine', from: 1046.5, to: 1046.5, seconds: 0.48, volume: 0.44, decay: 2.4 }
  ],
  rift: [
    { wave: 'sine', from: 740, to: 1180, seconds: 0.28, volume: 0.24, decay: 3.5 },
    { wave: 'triangle', from: 1480, to: 990, seconds: 0.36, volume: 0.18, decay: 3 }
  ]
};

const registeredEngines = new WeakSet();

export function createAudioController(game, getSettings) {
  const registerSfx = () => {
    if (!game?.sfx || !game?.engine || registeredEngines.has(game.engine)) return;
    registeredEngines.add(game.engine);
    for (const [name, recipe] of Object.entries(SFX_RECIPES)) {
      try {
        game.sfx.define(name, recipe);
      } catch (error) {
        console.warn('音效注册失败：', name, error);
      }
    }
  };

  const applySettings = (settings = getSettings()) => {
    if (!game) return;
    try {
      game.sfx.muted = !!settings.muted;
      game.sfx.volume = settings.muted ? 0 : settings.sfxVolume;
      game.music.volume = settings.muted ? 0 : settings.musicVolume;
      game.reducedMotion = !!settings.reducedMotion;
    } catch (error) {
      console.warn('应用音频设置失败：', error);
    }
  };

  const playSfx = (name, options = {}) => {
    const settings = getSettings();
    if (!game?.sfx || settings.muted || settings.sfxVolume <= 0) return;
    try {
      const volume = Math.max(0, Math.min(1, options.volume ?? 0.65));
      game.sfx.play(name, {
        volume,
        pitch: options.pitch ?? 1,
        pan: options.pan ?? 0
      });
    } catch {
      // 忽略首次手势前或关闭音频时的异常
    }
  };

  const playMusic = (spec, intensity = 0.45) => {
    const settings = getSettings();
    if (!game?.music) return;
    try {
      game.music.volume = settings.muted ? 0 : settings.musicVolume;
      game.music.intensity = Math.max(0, Math.min(1, intensity));
      void game.music.play(spec).catch(() => {});
    } catch {
      // 无音频环境静默降级
    }
  };

  const setIntensity = (value) => {
    if (!game?.music) return;
    try {
      game.music.intensity = Math.max(0, Math.min(1, value));
    } catch {
      // 忽略
    }
  };

  registerSfx();
  applySettings();

  return { playSfx, playMusic, setIntensity, applySettings };
}
