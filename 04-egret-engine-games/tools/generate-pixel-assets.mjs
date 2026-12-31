// SPDX-License-Identifier: Apache-2.0
// 16-bit 风格埃及考古主题像素素材生成器（纯 Node + node:zlib，零外部依赖）。
// 注意：刻意不覆盖 player.png（保留手工精绘的主角像素图）。
import { deflateSync } from 'node:zlib';
import { mkdir, writeFile } from 'node:fs/promises';

const out = new URL('../assets/', import.meta.url);

// ---------------------------------------------------------------------------
// PNG 编码与绘图基元
// ---------------------------------------------------------------------------
function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const name = Buffer.from(type);
  const body = Buffer.concat([name, data]);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(body));
  const size = Buffer.alloc(4);
  size.writeUInt32BE(data.length);
  return Buffer.concat([size, body, checksum]);
}

function unpack(c) {
  return [(c >>> 24) & 255, (c >>> 16) & 255, (c >>> 8) & 255, c & 255];
}

function pack(r, g, b, a = 255) {
  return (((r & 255) << 24) | ((g & 255) << 16) | ((b & 255) << 8) | (a & 255)) >>> 0;
}

function mixColor(c1, c2, t) {
  const k = Math.max(0, Math.min(1, t));
  const [r1, g1, b1, a1] = unpack(c1);
  const [r2, g2, b2, a2] = unpack(c2);
  return pack(
    Math.round(r1 + (r2 - r1) * k),
    Math.round(g1 + (g2 - g1) * k),
    Math.round(b1 + (b2 - b1) * k),
    Math.round(a1 + (a2 - a1) * k)
  );
}

function hash2d(x, y, seed = 1) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

const BAYER4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5]
];

function createCanvas(width, height) {
  const pixels = new Uint8Array(width * height * 4);

  const inBounds = (x, y) => x >= 0 && y >= 0 && x < width && y < height;

  const get = (x, y) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    if (!inBounds(xi, yi)) return 0;
    const i = (yi * width + xi) * 4;
    return pack(pixels[i], pixels[i + 1], pixels[i + 2], pixels[i + 3]);
  };

  const px = (x, y, color) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    if (!inBounds(xi, yi)) return;
    const [r, g, b, a] = unpack(color);
    const i = (yi * width + xi) * 4;
    if (a === 255) {
      pixels[i] = r;
      pixels[i + 1] = g;
      pixels[i + 2] = b;
      pixels[i + 3] = 255;
      return;
    }
    if (a === 0) return;
    const sa = a / 255;
    const da = pixels[i + 3] / 255;
    const oa = sa + da * (1 - sa);
    if (oa <= 0) return;
    pixels[i] = Math.round((r * sa + pixels[i] * da * (1 - sa)) / oa);
    pixels[i + 1] = Math.round((g * sa + pixels[i + 1] * da * (1 - sa)) / oa);
    pixels[i + 2] = Math.round((b * sa + pixels[i + 2] * da * (1 - sa)) / oa);
    pixels[i + 3] = Math.round(oa * 255);
  };

  const raw = (x, y, color) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    if (!inBounds(xi, yi)) return;
    const [r, g, b, a] = unpack(color);
    const i = (yi * width + xi) * 4;
    pixels[i] = r;
    pixels[i + 1] = g;
    pixels[i + 2] = b;
    pixels[i + 3] = a;
  };

  const rect = (x, y, w, h, color) => {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const x1 = Math.floor(x + w);
    const y1 = Math.floor(y + h);
    for (let yy = y0; yy < y1; yy += 1) {
      for (let xx = x0; xx < x1; xx += 1) px(xx, yy, color);
    }
  };

  const rectOutline = (x, y, w, h, color) => {
    rect(x, y, w, 1, color);
    rect(x, y + h - 1, w, 1, color);
    rect(x, y, 1, h, color);
    rect(x + w - 1, y, 1, h, color);
  };

  const shadedRect = (x, y, w, h, base, hi, lo) => {
    rect(x, y, w, h, base);
    rect(x, y, w, 1, hi);
    rect(x, y, 1, h, hi);
    rect(x, y + h - 1, w, 1, lo);
    rect(x + w - 1, y, 1, h, lo);
  };

  const line = (x0, y0, x1, y1, color, thickness = 1) => {
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    const half = Math.floor(thickness / 2);
    for (let i = 0; i <= steps; i += 1) {
      const lx = Math.round(x0 + ((x1 - x0) * i) / steps);
      const ly = Math.round(y0 + ((y1 - y0) * i) / steps);
      if (thickness <= 1) px(lx, ly, color);
      else rect(lx - half, ly - half, thickness, thickness, color);
    }
  };

  const circle = (cx, cy, r, color) => {
    const r2 = r * r;
    for (let yy = Math.floor(cy - r); yy <= Math.ceil(cy + r); yy += 1) {
      for (let xx = Math.floor(cx - r); xx <= Math.ceil(cx + r); xx += 1) {
        const dx = xx - cx;
        const dy = yy - cy;
        if (dx * dx + dy * dy <= r2) px(xx, yy, color);
      }
    }
  };

  const circleRing = (cx, cy, rOuter, rInner, color) => {
    const o2 = rOuter * rOuter;
    const i2 = rInner * rInner;
    for (let yy = Math.floor(cy - rOuter); yy <= Math.ceil(cy + rOuter); yy += 1) {
      for (let xx = Math.floor(cx - rOuter); xx <= Math.ceil(cx + rOuter); xx += 1) {
        const d2 = (xx - cx) * (xx - cx) + (yy - cy) * (yy - cy);
        if (d2 <= o2 && d2 >= i2) px(xx, yy, color);
      }
    }
  };

  const ellipse = (cx, cy, rx, ry, color) => {
    for (let yy = Math.floor(cy - ry); yy <= Math.ceil(cy + ry); yy += 1) {
      for (let xx = Math.floor(cx - rx); xx <= Math.ceil(cx + rx); xx += 1) {
        const dx = (xx - cx) / rx;
        const dy = (yy - cy) / ry;
        if (dx * dx + dy * dy <= 1) px(xx, yy, color);
      }
    }
  };

  const poly = (pts, color) => {
    let minY = height;
    let maxY = 0;
    for (const [, y] of pts) {
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    for (let y = Math.max(0, Math.floor(minY)); y <= Math.min(height - 1, Math.ceil(maxY)); y += 1) {
      const xs = [];
      for (let i = 0; i < pts.length; i += 1) {
        const [x1, y1] = pts[i];
        const [x2, y2] = pts[(i + 1) % pts.length];
        if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) {
          xs.push(x1 + ((y - y1) * (x2 - x1)) / (y2 - y1));
        }
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        const x0 = Math.max(0, Math.floor(xs[i]));
        const x1 = Math.min(width - 1, Math.ceil(xs[i + 1]));
        for (let x = x0; x <= x1; x += 1) px(x, y, color);
      }
    }
  };

  const gradRect = (x, y, w, h, topColor, bottomColor) => {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const hMax = Math.max(1, h - 1);
    for (let yy = 0; yy < h; yy += 1) {
      const c = mixColor(topColor, bottomColor, yy / hMax);
      for (let xx = 0; xx < w; xx += 1) px(x0 + xx, y0 + yy, c);
    }
  };

  const ditherGrad = (x, y, w, h, stops) => {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const denom = Math.max(1, h - 1);
    for (let yy = 0; yy < h; yy += 1) {
      const t = (yy / denom) * (stops.length - 1);
      const idx = Math.min(stops.length - 2, Math.floor(t));
      const frac = t - idx;
      const c1 = stops[idx];
      const c2 = stops[idx + 1];
      for (let xx = 0; xx < w; xx += 1) {
        const b = (BAYER4[(y0 + yy) & 3][(x0 + xx) & 3] + 0.5) / 16;
        px(x0 + xx, y0 + yy, frac > b ? c2 : c1);
      }
    }
  };

  const radialGlow = (cx, cy, radius, color, maxAlpha = 0.65) => {
    const [r, g, b] = unpack(color);
    for (let yy = Math.max(0, Math.floor(cy - radius)); yy <= Math.min(height - 1, Math.ceil(cy + radius)); yy += 1) {
      for (let xx = Math.max(0, Math.floor(cx - radius)); xx <= Math.min(width - 1, Math.ceil(cx + radius)); xx += 1) {
        const d = Math.hypot(xx - cx, yy - cy) / radius;
        if (d < 1) {
          const a = Math.round(((1 - d) * (1 - d)) * maxAlpha * 255);
          if (a > 0) px(xx, yy, pack(r, g, b, a));
        }
      }
    }
  };

  const noiseGrain = (x, y, w, h, dark, light, amount = 0.14, seed = 7) => {
    for (let yy = y; yy < y + h; yy += 1) {
      for (let xx = x; xx < x + w; xx += 1) {
        const v = hash2d(xx, yy, seed);
        if (v < amount * 0.5) px(xx, yy, dark);
        else if (v > 1 - amount * 0.5) px(xx, yy, light);
      }
    }
  };

  const outline = (color = 0x1b1421ff, alphaThreshold = 120) => {
    const snapshot = new Uint8Array(pixels);
    const alphaAt = (x, y) => {
      if (!inBounds(x, y)) return 0;
      return snapshot[(y * width + x) * 4 + 3];
    };
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        if (alphaAt(x, y) > alphaThreshold) continue;
        if (alphaAt(x - 1, y) > alphaThreshold || alphaAt(x + 1, y) > alphaThreshold || alphaAt(x, y - 1) > alphaThreshold || alphaAt(x, y + 1) > alphaThreshold) {
          raw(x, y, color);
        }
      }
    }
  };

  const vignette = (strength = 0.55) => {
    const cx = width / 2;
    const cy = height / 2;
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const dx = (x - cx) / cx;
        const dy = (y - cy) / cy;
        const d = Math.hypot(dx, dy);
        if (d > 0.55) {
          const a = Math.min(255, Math.round(((d - 0.55) / 0.9) ** 1.6 * strength * 255));
          px(x, y, pack(14, 9, 24, a));
        }
      }
    }
  };

  const toPng = () => {
    const rows = Buffer.alloc((width * 4 + 1) * height);
    for (let y = 0; y < height; y += 1) {
      rows[y * (width * 4 + 1)] = 0;
      Buffer.from(pixels.buffer, pixels.byteOffset + y * width * 4, width * 4).copy(rows, y * (width * 4 + 1) + 1);
    }
    const header = Buffer.alloc(13);
    header.writeUInt32BE(width, 0);
    header.writeUInt32BE(height, 4);
    header[8] = 8;
    header[9] = 6;
    return Buffer.concat([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      chunk('IHDR', header),
      chunk('IDAT', deflateSync(rows, { level: 9 })),
      chunk('IEND', Buffer.alloc(0))
    ]);
  };

  return { width, height, px, raw, get, rect, rectOutline, shadedRect, line, circle, circleRing, ellipse, poly, gradRect, ditherGrad, radialGlow, noiseGrain, outline, vignette, toPng };
}

function png(width, height, paint) {
  const c = createCanvas(width, height);
  paint(c);
  return c.toPng();
}

// ---------------------------------------------------------------------------
// 统一古埃及暖金与青金石配色
// ---------------------------------------------------------------------------
const INK = 0x1b1421ff;
const GOLD_HI = 0xfff0a8ff;
const GOLD = 0xe8b84eff;
const GOLD_MID = 0xc99335ff;
const GOLD_LO = 0x8a5b24ff;
const TEAL_HI = 0x7ef2e2ff;
const TEAL = 0x36b5a9ff;
const TEAL_MID = 0x267978ff;
const TEAL_LO = 0x18484eff;
const LAPIS_HI = 0x4b77b5ff;
const LAPIS = 0x274c82ff;
const LAPIS_LO = 0x162b4fff;
const SAND_HI = 0xf2cfa0ff;
const SAND = 0xd6a66aff;
const SAND_MID = 0xb5804cff;
const SAND_LO = 0x7a4e32ff;
const SKIN_HI = 0xf0be86ff;
const SKIN = 0xd5965eff;
const SKIN_LO = 0x9b603eff;

// ---------------------------------------------------------------------------
// 1. 标题封面 title-cover.png (320×180)
// ---------------------------------------------------------------------------
function titleCover() {
  return png(320, 180, c => {
    // 暮色靛蓝到琥珀流金的抖动渐变天空
    c.ditherGrad(0, 0, 320, 122, [
      0x0d0b1dff,
      0x151433ff,
      0x1f254dff,
      0x34315eff,
      0x6b4059ff,
      0xb05b4aff,
      0xdf8f48ff,
      0xf4c46dff
    ]);

    // 繁星
    for (let i = 0; i < 65; i += 1) {
      const sx = Math.floor(hash2d(i, 3, 19) * 320);
      const sy = Math.floor(hash2d(i, 11, 23) * 76);
      const bright = hash2d(i, 7, 31);
      if (bright > 0.72) {
        c.px(sx, sy, 0xfff5ccff);
        c.px(sx - 1, sy, 0xfff5cc66);
        c.px(sx + 1, sy, 0xfff5cc66);
        c.px(sx, sy - 1, 0xfff5cc66);
        c.px(sx, sy + 1, 0xfff5cc66);
      } else if (bright > 0.35) {
        c.px(sx, sy, 0xcadbf2bb);
      } else {
        c.px(sx, sy, 0x8ea6cc88);
      }
    }

    // 弦月与柔光（用双圆差值绘制，避免底色圆斑）
    c.radialGlow(58, 34, 28, 0x74d4d8ff, 0.22);
    for (let yy = 22; yy <= 46; yy += 1) {
      for (let xx = 46; xx <= 70; xx += 1) {
        const d1 = (xx - 58) ** 2 + (yy - 34) ** 2;
        const d2 = (xx - 63) ** 2 + (yy - 31) ** 2;
        if (d1 <= 100 && d2 > 81) c.px(xx, yy, 0xf6eac2ff);
      }
    }

    // 落日辉光
    c.radialGlow(222, 108, 72, 0xffc864ff, 0.38);
    c.circle(222, 108, 17, 0xffe89eff);
    c.circle(222, 108, 12, 0xfff7d4ff);

    // 远景沙丘地平线
    c.poly([[0, 120], [50, 110], [115, 116], [190, 104], [260, 113], [320, 108], [320, 180], [0, 180]], 0x613838ff);

    // 三座吉萨金字塔（明暗分面 + 金顶）
    const pyramid = (cx, topY, baseY, halfW, lit, dark) => {
      c.poly([[cx, topY], [cx - halfW, baseY], [cx + halfW * 0.22, baseY]], lit);
      c.poly([[cx, topY], [cx + halfW * 0.22, baseY], [cx + halfW, baseY]], dark);
      // 水平石层纹理
      for (let y = topY + 6; y < baseY; y += 5) {
        const t = (y - topY) / (baseY - topY);
        const lx = cx - halfW * t;
        const rx = cx + halfW * t;
        c.line(lx, y, rx, y, 0x26152233);
      }
      // 金字塔顶帽反光
      c.poly([[cx, topY], [cx - Math.max(3, halfW * 0.14), topY + Math.max(4, (baseY - topY) * 0.14)], [cx + Math.max(2, halfW * 0.06), topY + Math.max(4, (baseY - topY) * 0.14)]], 0xffdc80cc);
      c.poly([[cx, topY], [cx + Math.max(2, halfW * 0.06), topY + Math.max(4, (baseY - topY) * 0.14)], [cx + Math.max(3, halfW * 0.14), topY + Math.max(4, (baseY - topY) * 0.14)]], 0xc98b34cc);
    };
    pyramid(138, 66, 126, 48, 0x9b5d44ff, 0x3b2434ff);
    pyramid(206, 48, 126, 62, 0xc77b4aff, 0x43283aff);
    pyramid(274, 78, 126, 36, 0xa86445ff, 0x321f31ff);

    // 塔顶微光回声
    c.radialGlow(206, 49, 26, 0x52e0d4ff, 0.24);
    c.radialGlow(206, 49, 6, 0xbefaf0ff, 0.7);

    // 远方方尖碑剪影
    c.poly([[76, 82], [79, 75], [82, 82], [84, 124], [74, 124]], 0x2b1e2eff);
    c.line(79, 75, 82, 82, 0xedb85bff);

    // 中景金色沙丘
    c.poly([[0, 130], [72, 122], [156, 132], [240, 118], [320, 126], [320, 180], [0, 180]], 0x4a2c33ff);
    c.ditherGrad(0, 130, 320, 50, [0x4b2f35ff, 0x36212eff, 0x221627ff, 0x160f1eff]);
    // 沙脊高光
    c.line(0, 130, 72, 122, 0xc7894faa);
    c.line(72, 122, 156, 132, 0x9c644088);
    c.line(156, 132, 240, 118, 0xe8a85abb);
    c.line(240, 118, 320, 126, 0xc9894f99);

    // 近景左侧与右侧古神殿石门框（发光青绿铭文）
    const drawPillar = (x, w) => {
      c.rect(x, 0, w, 180, 0x16101eff);
      c.rect(x + (x === 0 ? w - 4 : 0), 0, 4, 180, 0x2a1f32ff);
      c.rect(x + (x === 0 ? w - 2 : 0), 0, 1, 180, 0x6f4e39aa);
      // 横向石缝
      for (let y = 16; y < 180; y += 22) c.line(x, y, x + w - 1, y, 0x0b0812ff);
    };
    drawPillar(0, 26);
    drawPillar(294, 26);
    // 顶部残缺石楣
    c.rect(0, 0, 320, 8, 0x140f1cff);
    c.rect(0, 8, 320, 2, 0x5c3f32bb);
    // 发光铭文符号（左右柱面）
    const drawRuneStrip = (rx) => {
      for (let i = 0; i < 6; i += 1) {
        const ry = 26 + i * 24;
        c.radialGlow(rx + 4, ry + 5, 11, 0x3ed9ccff, 0.25);
        c.rect(rx + 2, ry, 4, 2, TEAL_HI);
        c.rect(rx + 3, ry + 2, 2, 7, TEAL);
        if (i % 2 === 0) c.rect(rx + 1, ry + 4, 6, 1, TEAL_HI);
        else { c.rect(rx + 1, ry + 2, 1, 4, TEAL_HI); c.rect(rx + 6, ry + 2, 1, 4, TEAL_HI); }
      }
    };
    drawRuneStrip(9);
    drawRuneStrip(303);

    // 漂浮的金色沙尘与青绿时间回声微粒
    for (let i = 0; i < 36; i += 1) {
      const mx = Math.floor(hash2d(i, 5, 91) * 268) + 26;
      const my = Math.floor(hash2d(i, 13, 97) * 150) + 12;
      const cyan = i % 4 === 0;
      const col = cyan ? 0x8ef5e9cc : 0xffdf8acc;
      c.px(mx, my, col);
      if (i % 3 === 0) c.radialGlow(mx, my, 4, cyan ? 0x36d6caff : 0xffd066ff, 0.26);
    }

    // 右下角剪影：手持提灯的考古学家（小比例增强史诗感）
    const ax = 250;
    const ay = 132;
    c.radialGlow(ax + 7, ay + 6, 16, 0xffc85eff, 0.35);
    c.rect(ax, ay, 4, 2, 0x16101eff); // 帽檐
    c.rect(ax + 1, ay - 2, 2, 2, 0x16101eff);
    c.rect(ax, ay + 2, 4, 6, 0x16101eff); // 斗篷
    c.rect(ax + 4, ay + 4, 3, 1, 0x16101eff); // 手臂
    c.rect(ax + 6, ay + 5, 2, 2, 0xffe48cff); // 提灯
    c.rect(ax + 1, ay + 8, 1, 4, 0x16101eff);
    c.rect(ax + 3, ay + 8, 1, 4, 0x16101eff);

    // 柔和暗角便于文字清晰可读
    c.vignette(0.5);
    // 左中略压暗以衬托标题 UI
    c.radialGlow(160, 88, 130, 0x120d1fff, 0.32);
  });
}

// 1b. 二周目蜕变标题封面 title-cover-loop2.png (320×180)：日食微光下的十二门
function titleCoverLoop2() {
  return png(320, 180, c => {
    c.ditherGrad(0, 0, 320, 132, [
      0x060714ff,
      0x0d1026ff,
      0x151e3dff,
      0x1f2d52ff,
      0x2e2a4fff,
      0x5c3650ff,
      0x99584dff
    ]);
    // 星辰更密更冷冽
    for (let i = 0; i < 90; i += 1) {
      const sx = Math.floor(hash2d(i, 7, 103) * 320);
      const sy = Math.floor(hash2d(i, 13, 107) * 95);
      const cyan = i % 3 === 0;
      c.px(sx, sy, cyan ? 0x9efcf0cc : 0xffecc2bb);
      if (i % 7 === 0) c.radialGlow(sx, sy, 3, cyan ? 0x45e0d4ff : 0xffd36aff, 0.32);
    }

    // 中央日食太阳盘与金青日冕（象征二周目破封）
    c.radialGlow(160, 62, 68, 0x3ed6d0ff, 0.24);
    c.radialGlow(160, 62, 42, 0xffd36aff, 0.34);
    c.circle(160, 62, 24, 0xffe28aff);
    c.circle(160, 62, 20, 0x090a18ff);
    c.circleRing(160, 62, 22, 20, 0x7ef2e2cc);
    // 两侧日冕射线
    for (let i = 0; i < 12; i += 1) {
      const ang = (i * Math.PI * 2) / 12;
      c.line(
        160 + Math.cos(ang) * 24,
        62 + Math.sin(ang) * 24,
        160 + Math.cos(ang) * (i % 2 === 0 ? 44 : 34),
        62 + Math.sin(ang) * (i % 2 === 0 ? 44 : 34),
        i % 2 === 0 ? 0xffd36a88 : 0x7ef2e266,
        1
      );
    }

    // 远景十二门剪影弧列（对称神殿门廊）
    for (let i = 0; i < 6; i += 1) {
      const lx = 26 + i * 21;
      const rx = 282 - i * 21;
      const h = 34 + i * 5;
      c.rect(lx, 128 - h, 12, h, 0x15182eff);
      c.rect(lx + 4, 134 - h, 4, h - 8, 0x3de0d244);
      c.rect(rx, 128 - h, 12, h, 0x15182eff);
      c.rect(rx + 4, 134 - h, 4, h - 8, 0x3de0d244);
    }

    // 冥河水面与金色倒影
    c.ditherGrad(0, 124, 320, 56, [0x14243dff, 0x101c33ff, 0x0a1224ff, 0x070b17ff]);
    for (let y = 128; y < 176; y += 6) {
      const w = 16 + ((y - 128) * 1.4);
      c.line(160 - w, y, 160 + w, y, y % 12 === 0 ? 0x7ef2e244 : 0xffd36a55);
    }

    // 太阳舟剪影驶向中央第十二门
    c.poly([[128, 136], [192, 136], [182, 142], [138, 142]], 0x080a16ff);
    c.line(126, 134, 134, 136, 0xffd36aff);
    c.line(194, 134, 186, 136, 0xffd36aff);
    c.rect(158, 128, 4, 8, 0x080a16ff);
    c.radialGlow(160, 127, 9, 0xffe48cff, 0.45);
    c.px(160, 127, 0xffffffff);

    // 飘浮时空裂隙粒子
    for (let i = 0; i < 42; i += 1) {
      const mx = Math.floor(hash2d(i, 19, 211) * 300) + 10;
      const my = Math.floor(hash2d(i, 23, 223) * 155) + 10;
      c.px(mx, my, i % 3 === 0 ? 0x8ef5e9dd : 0xffdf8abb);
    }
    c.vignette(0.48);
  });
}

// ---------------------------------------------------------------------------
// 2. 高精细像素对话肖像 (64×96，带金框与主题氛围背景)
// ---------------------------------------------------------------------------
function drawPortraitFrame(c, innerTop, innerBot, glowX, glowY, glowCol, accent) {
  c.ditherGrad(2, 2, 60, 92, [innerTop, mixColor(innerTop, innerBot, 0.5), innerBot]);
  c.radialGlow(glowX, glowY, 34, glowCol, 0.36);
  // 细微边框
  c.rectOutline(0, 0, 64, 96, INK);
  c.rectOutline(1, 1, 62, 94, GOLD_LO);
  c.rectOutline(2, 2, 60, 92, GOLD);
  c.rectOutline(3, 3, 58, 90, GOLD_HI);
  c.rectOutline(4, 4, 56, 90 - 2, 0x1a1324aa);
  // 四角青金石宝石装饰
  for (const [qx, qy] of [[2, 2], [58, 2], [2, 90], [58, 90]]) {
    c.rect(qx, qy, 4, 4, GOLD_LO);
    c.rect(qx + 1, qy + 1, 2, 2, accent);
  }
}

function nefertariPortrait() {
  return png(64, 96, c => {
    drawPortraitFrame(c, 0x111530ff, 0x26214aff, 32, 38, 0x3ed6d0ff, TEAL_HI);
    // 星点
    for (let i = 0; i < 18; i += 1) {
      const sx = 6 + Math.floor(hash2d(i, 2, 5) * 52);
      const sy = 6 + Math.floor(hash2d(i, 9, 11) * 44);
      c.px(sx, sy, i % 3 === 0 ? 0xa3fff4cc : 0xffeeb8aa);
    }
    // 背后时间回声光环
    c.circleRing(32, 36, 22, 20, 0x4de6dc44);
    c.circleRing(32, 36, 17, 16, 0xffdc7d33);

    // 蓝冠后侧飘带
    c.poly([[20, 26], [14, 56], [19, 58], [24, 30]], LAPIS_LO);
    c.poly([[44, 26], [50, 56], [45, 58], [40, 30]], LAPIS_LO);

    // 脖子与肩部轮廓
    c.rect(26, 46, 12, 10, SKIN);
    c.rect(26, 46, 3, 10, SKIN_LO);
    c.rect(26, 46, 12, 2, SKIN_LO);

    // 紫色皇室长裙肩部
    c.poly([[9, 91], [13, 60], [24, 54], [40, 54], [51, 60], [55, 91]], 0x4d2d59ff);
    c.poly([[12, 91], [16, 63], [26, 56], [38, 56], [48, 63], [52, 91]], 0x6f3e78ff);
    c.poly([[19, 91], [22, 68], [32, 66], [32, 91]], 0x874e8aff);
    // 衣褶高光
    c.line(22, 72, 20, 90, 0x9b5d96ff);
    c.line(42, 72, 44, 90, 0x3b2147ff);

    // 多层宽大项圈（黄金 + 绿松石 + 红玉髓）
    c.ellipse(32, 59, 19, 11, INK);
    c.ellipse(32, 59, 18, 10, GOLD);
    c.ellipse(32, 58, 16, 8, TEAL);
    c.ellipse(32, 57, 13, 6, GOLD_HI);
    c.ellipse(32, 56, 10, 5, 0xb84845ff);
    c.ellipse(32, 55, 7, 4, LAPIS);
    c.ellipse(32, 54, 4, 2, SKIN);
    // 项圈珠饰刻度
    for (let x = 16; x <= 48; x += 4) c.px(x, 65 - Math.abs(x - 32) / 5, GOLD_HI);
    for (let x = 18; x <= 46; x += 4) c.px(x, 62 - Math.abs(x - 32) / 6, INK);
    // 底部金腰饰
    c.rect(11, 86, 42, 5, GOLD_MID);
    c.rect(11, 86, 42, 1, GOLD_HI);
    c.rect(11, 90, 42, 1, GOLD_LO);
    for (let x = 16; x < 50; x += 6) c.rect(x, 87, 3, 3, TEAL_HI);

    // 脸型（柔和立体肤色明暗）
    c.ellipse(32, 36, 10, 12, INK);
    c.ellipse(32, 36, 9, 11, SKIN);
    c.ellipse(30, 35, 6, 8, SKIN_HI);
    // 下颌与右侧阴影
    c.poly([[36, 29], [41, 35], [39, 44], [33, 47], [37, 40]], SKIN_LO);
    // 腮红与唇彩
    c.rect(25, 39, 3, 1, 0xc9745cff);
    c.rect(36, 39, 3, 1, 0xb3624eff);
    c.rect(29, 42, 6, 2, 0x993f41ff);
    c.rect(30, 42, 4, 1, 0xc45a5aff);
    // 眼线、眉毛、瞳孔
    c.rect(25, 32, 5, 1, INK);
    c.rect(34, 32, 5, 1, INK);
    c.line(23, 34, 29, 34, INK);
    c.line(35, 34, 41, 34, INK);
    c.rect(25, 35, 4, 2, 0xfff8e6ff);
    c.rect(35, 35, 4, 2, 0xfff8e6ff);
    c.rect(26, 35, 2, 2, INK);
    c.rect(36, 35, 2, 2, INK);
    c.px(27, 35, TEAL_HI);
    c.px(37, 35, TEAL_HI);
    // 鼻子
    c.rect(31, 36, 1, 4, SKIN_LO);
    c.px(32, 40, SKIN_LO);
    // 耳环
    c.rect(21, 39, 2, 4, GOLD_HI);
    c.rect(41, 39, 2, 4, GOLD_HI);

    // 标志性平顶青金石高冠
    c.poly([[21, 29], [16, 10], [48, 10], [43, 29]], INK);
    c.poly([[22, 28], [18, 11], [46, 11], [42, 28]], LAPIS);
    c.poly([[22, 28], [18, 11], [30, 11], [29, 28]], LAPIS_HI);
    c.poly([[36, 28], [38, 11], [46, 11], [42, 28]], LAPIS_LO);
    // 冠上彩带（红、金、青）
    c.rect(21, 22, 22, 2, GOLD);
    c.rect(21, 24, 22, 1, TEAL_HI);
    c.rect(22, 25, 20, 1, 0xc24844ff);
    c.rect(22, 26, 20, 2, GOLD_HI);
    // 金色圣蛇乌赖厄斯
    c.rect(31, 14, 2, 13, GOLD_MID);
    c.rect(30, 16, 4, 3, GOLD_HI);
    c.px(31, 17, 0xc24844ff);

    // 右侧时间回声青金粒子 shimmer
    for (const [ex, ey] of [[49, 22], [52, 32], [47, 41], [54, 48], [12, 35], [14, 20]]) {
      c.px(ex, ey, TEAL_HI);
      c.radialGlow(ex, ey, 4, 0x45e8dcff, 0.3);
    }
  });
}

function scribeMeriPortrait() {
  return png(64, 96, c => {
    drawPortraitFrame(c, 0x261a18ff, 0x3b2822ff, 44, 28, 0xffb85cff, GOLD_HI);
    // 档案架背景纹理
    for (let y = 12; y < 56; y += 14) {
      c.rect(5, y, 54, 2, 0x1c1212ff);
      for (let x = 7; x < 54; x += 8) {
        c.rect(x, y - 5, 6, 4, y % 28 === 12 ? 0x6e4b36aa : 0x2b5c60aa);
      }
    }
    // 温暖火把高光
    c.circle(50, 20, 3, 0xffdc7aff);
    c.px(50, 19, 0xfff8d6ff);

    // 肩部与深青金边亚麻长袍
    c.poly([[9, 91], [12, 57], [24, 52], [40, 52], [52, 57], [55, 91]], 0x1c3d45ff);
    c.poly([[12, 91], [15, 59], [25, 54], [39, 54], [49, 59], [52, 91]], 0x2d646eff);
    c.poly([[23, 54], [32, 72], [41, 54]], 0xe5d3a8ff);
    c.poly([[26, 54], [32, 67], [38, 54]], 0xc7af81ff);
    // 金色镶边与斜跨绶带
    c.line(23, 54, 32, 72, GOLD_HI, 2);
    c.line(41, 54, 32, 72, GOLD_HI, 2);
    c.ellipse(32, 57, 15, 7, GOLD);
    c.ellipse(32, 56, 12, 5, TEAL_LO);
    c.ellipse(32, 55, 9, 4, SKIN_LO);

    // 颈部
    c.rect(26, 44, 12, 11, 0x9f6443ff);
    c.rect(26, 44, 12, 3, 0x73442eff);

    // 黑色百褶假发
    c.poly([[16, 50], [15, 24], [24, 13], [40, 13], [49, 24], [48, 50]], INK);
    c.poly([[17, 48], [16, 25], [25, 14], [39, 14], [48, 25], [47, 48]], 0x282136ff);
    for (let y = 18; y < 48; y += 3) {
      c.line(17, y, 22, y, 0x3f3454ff);
      c.line(42, y, 47, y, 0x3f3454ff);
    }
    // 金额带
    c.rect(20, 21, 24, 3, GOLD);
    c.rect(20, 21, 24, 1, GOLD_HI);
    c.rect(29, 20, 6, 4, TEAL_HI);

    // 脸部（古铜暖肤）
    c.ellipse(32, 34, 10, 11, INK);
    c.ellipse(32, 34, 9, 10, 0xb87650ff);
    c.ellipse(30, 32, 6, 7, 0xd49266ff);
    c.poly([[36, 27], [41, 34], [38, 42], [32, 45], [37, 37]], 0x874e35ff);
    // 眉毛与睿智双眼
    c.rect(24, 30, 6, 1, INK);
    c.rect(34, 30, 6, 1, INK);
    c.rect(25, 32, 4, 2, 0xfff3dbff);
    c.rect(35, 32, 4, 2, 0xfff3dbff);
    c.rect(26, 32, 2, 2, INK);
    c.rect(36, 32, 2, 2, INK);
    c.px(27, 32, GOLD_HI);
    c.px(37, 32, GOLD_HI);
    // 鼻与法令纹、口
    c.rect(31, 33, 2, 4, 0x874e35ff);
    c.rect(28, 40, 8, 1, 0x6b352bff);
    c.px(26, 38, 0x874e35ff);
    c.px(37, 38, 0x874e35ff);
    // 礼仪胡须
    c.rect(30, 44, 4, 6, 0x261f33ff);
    c.rect(31, 46, 2, 4, 0x3b304dff);
    c.rect(30, 49, 4, 1, GOLD_HI);

    // 手持纸草卷轴与芦苇笔
    c.rect(12, 72, 28, 14, INK);
    c.rect(13, 73, 26, 12, 0xf2d99aff);
    c.rect(13, 73, 26, 2, 0xfff1c4ff);
    c.rect(13, 83, 26, 2, 0xc7a05cff);
    // 卷轴两端木轴
    c.rect(10, 71, 4, 16, GOLD_LO);
    c.rect(11, 72, 2, 14, GOLD_HI);
    c.rect(38, 71, 4, 16, GOLD_LO);
    c.rect(39, 72, 2, 14, GOLD_HI);
    // 卷轴上墨迹横线
    c.rect(17, 76, 18, 1, 0x3b5860ff);
    c.rect(17, 79, 14, 1, 0x3b5860ff);
    c.rect(17, 81, 16, 1, 0x8a4332ff);
    // 芦苇笔
    c.line(44, 83, 52, 54, GOLD_HI, 2);
    c.line(43, 83, 51, 54, 0x8f5b28ff, 1);
    c.rect(42, 81, 3, 4, INK);
    c.px(43, 83, TEAL_HI);
    // 握卷轴的手
    c.rect(34, 77, 8, 7, 0xb87650ff);
    c.rect(35, 78, 6, 2, 0xd49266ff);
  });
}

function anubisPortrait() {
  return png(64, 96, c => {
    drawPortraitFrame(c, 0x0e0c18ff, 0x261a36ff, 32, 42, 0xffc94dff, GOLD_HI);
    // 天平光环背景
    c.circleRing(32, 38, 25, 23, 0xffd36a38);
    c.circleRing(32, 38, 20, 19, 0xffd36a55);
    c.line(10, 38, 54, 38, 0xffd36a33);
    c.line(14, 38, 11, 46, 0xffd36a33);
    c.line(14, 38, 17, 46, 0xffd36a33);
    c.line(50, 38, 47, 46, 0xffd36a33);
    c.line(50, 38, 53, 46, 0xffd36a33);

    // 尼美斯条纹肩布
    c.poly([[12, 62], [18, 26], [46, 26], [52, 62]], INK);
    c.poly([[14, 60], [19, 28], [45, 28], [50, 60]], LAPIS_LO);
    for (let y = 30; y < 60; y += 5) {
      c.line(16, y, 24, y, GOLD);
      c.line(40, y, 48, y, GOLD);
    }

    // 强壮肩胸与金色项圈
    c.poly([[8, 91], [12, 57], [24, 52], [40, 52], [52, 57], [56, 91]], 0x161826ff);
    c.poly([[12, 91], [16, 59], [48, 59], [52, 91]], 0x22263bff);
    c.poly([[23, 91], [27, 66], [37, 66], [41, 91]], 0x313854ff);
    c.ellipse(32, 60, 20, 10, INK);
    c.ellipse(32, 60, 19, 9, GOLD);
    c.ellipse(32, 59, 16, 7, LAPIS);
    c.ellipse(32, 58, 13, 5, GOLD_HI);
    c.ellipse(32, 57, 10, 4, TEAL_MID);
    c.ellipse(32, 56, 7, 3, 0x1b1e2eff);
    // 胸前生命符护符
    c.rect(30, 71, 4, 14, GOLD_MID);
    c.rect(27, 74, 10, 3, GOLD_HI);
    c.circleRing(32, 69, 3, 2, GOLD_HI);

    // 标志性高耸豺狼双耳
    // 左耳
    c.poly([[16, 30], [15, 6], [26, 20]], INK);
    c.poly([[17, 29], [16, 8], [25, 20]], 0x191d2bff);
    c.poly([[18, 26], [17, 12], [23, 21]], 0x3a324aff);
    c.line(17, 9, 17, 27, 0x524c6bff);
    // 右耳
    c.poly([[48, 30], [49, 6], [38, 20]], INK);
    c.poly([[47, 29], [48, 8], [39, 20]], 0x191d2bff);
    c.poly([[46, 26], [47, 12], [41, 21]], 0x3a324aff);
    c.line(47, 9, 47, 27, 0x524c6bff);
    // 耳环金饰
    c.rect(18, 22, 3, 2, GOLD_HI);
    c.rect(43, 22, 3, 2, GOLD_HI);

    // 黑曜石豺狼头颅与修长吻部
    c.ellipse(32, 34, 12, 13, INK);
    c.ellipse(32, 34, 11, 12, 0x1a1e2eff);
    c.ellipse(29, 30, 7, 7, 0x2c344dff);
    // 额头金冠饰
    c.rect(24, 24, 16, 3, GOLD);
    c.rect(29, 22, 6, 4, GOLD_HI);
    c.px(31, 23, TEAL_HI);
    // 修长吻部（前伸立体感）
    c.poly([[25, 36], [39, 36], [37, 50], [27, 50]], INK);
    c.poly([[26, 36], [38, 36], [36, 49], [28, 49]], 0x171a29ff);
    c.poly([[27, 36], [33, 36], [32, 48], [28, 48]], 0x29314aff);
    // 鼻尖高光
    c.rect(29, 46, 6, 3, 0x0c0d17ff);
    c.rect(30, 46, 3, 1, 0x5c688cff);
    // 燃烧的黄金双眼
    c.radialGlow(26, 33, 7, 0xffd35cff, 0.55);
    c.radialGlow(38, 33, 7, 0xffd35cff, 0.55);
    c.poly([[22, 32], [29, 33], [28, 35], [23, 34]], GOLD_HI);
    c.poly([[42, 32], [35, 33], [36, 35], [41, 34]], GOLD_HI);
    c.px(25, 33, 0xffffffff);
    c.px(37, 33, 0xffffffff);
  });
}

// ---------------------------------------------------------------------------
// 3. 世界角色精灵 (32×48 透明底 + 深色像素描边)
// ---------------------------------------------------------------------------
function worldCharacter(kind) {
  const h = kind === 'player' ? 32 : 48;
  return png(32, h, c => {
    if (kind === 'player') {
      // 备用玩家像素精灵
      c.rect(10, 4, 12, 4, 0xd99e52ff);
      c.rect(7, 7, 18, 2, 0xf2c97dff);
      c.rect(10, 9, 12, 8, SKIN);
      c.rect(11, 11, 2, 2, INK);
      c.rect(19, 11, 2, 2, INK);
      c.rect(9, 17, 14, 2, 0xb8423bff);
      c.rect(8, 19, 16, 7, TEAL_MID);
      c.rect(10, 20, 12, 4, TEAL);
      c.rect(14, 22, 4, 2, GOLD_HI);
      c.rect(9, 26, 5, 4, 0x613b2eff);
      c.rect(18, 26, 5, 4, 0x613b2eff);
      c.outline(INK);
      return;
    }

    if (kind === 'nefertari') {
      // 蓝冠
      c.poly([[11, 11], [9, 3], [23, 3], [21, 11]], LAPIS);
      c.rect(10, 4, 6, 7, LAPIS_HI);
      c.rect(11, 9, 10, 2, GOLD_HI);
      c.rect(15, 5, 2, 4, GOLD_HI);
      // 脸部
      c.rect(10, 11, 12, 10, SKIN);
      c.rect(10, 11, 7, 8, SKIN_HI);
      c.rect(11, 14, 3, 2, INK);
      c.rect(18, 14, 3, 2, INK);
      c.px(12, 14, TEAL_HI);
      c.px(19, 14, TEAL_HI);
      c.rect(14, 18, 4, 1, 0xa84846ff);
      // 颈肩与宽项圈
      c.rect(13, 21, 6, 2, SKIN);
      c.rect(8, 22, 16, 4, GOLD_HI);
      c.rect(9, 23, 14, 2, TEAL);
      // 紫色长裙与裙摆
      c.poly([[7, 26], [25, 26], [27, 43], [5, 43]], 0x5c3466ff);
      c.rect(10, 26, 12, 16, 0x7b4785ff);
      c.rect(14, 26, 4, 16, 0x995fa3ff);
      c.rect(5, 41, 22, 2, GOLD);
      // 手臂与回声微粒
      c.rect(5, 26, 3, 10, SKIN);
      c.rect(24, 26, 3, 10, SKIN);
      c.rect(9, 43, 5, 3, 0x34233bff);
      c.rect(18, 43, 5, 3, 0x34233bff);
      c.outline(INK);
      c.px(4, 15, TEAL_HI);
      c.px(27, 20, TEAL_HI);
      c.px(28, 36, 0xa2fff4ff);
      return;
    }

    if (kind === 'meri') {
      // 黑色假发与金额带
      c.poly([[9, 22], [8, 7], [24, 7], [23, 22]], 0x261f33ff);
      c.rect(10, 9, 12, 2, GOLD);
      c.rect(14, 8, 4, 3, TEAL_HI);
      // 脸与胡须
      c.rect(10, 11, 12, 10, 0xb87650ff);
      c.rect(11, 12, 6, 7, 0xd49266ff);
      c.rect(12, 14, 2, 2, INK);
      c.rect(18, 14, 2, 2, INK);
      c.rect(14, 18, 4, 1, 0x6b352bff);
      c.rect(15, 20, 2, 3, 0x261f33ff);
      // 青色长袍与白领
      c.rect(8, 22, 16, 4, GOLD);
      c.rect(12, 22, 8, 4, 0xf0dfba99);
      c.poly([[7, 26], [25, 26], [26, 43], [6, 43]], 0x204d57ff);
      c.rect(10, 26, 12, 16, 0x31707aff);
      c.rect(13, 26, 6, 15, 0xf0dfbaff);
      c.rect(7, 41, 18, 2, GOLD_MID);
      // 纸草卷轴与芦苇笔
      c.rect(4, 26, 4, 8, 0xb87650ff);
      c.rect(2, 31, 8, 5, 0xf5dc9aff);
      c.rect(2, 31, 2, 5, GOLD_LO);
      c.rect(9, 31, 2, 5, GOLD_LO);
      c.rect(24, 26, 4, 9, 0xb87650ff);
      c.line(27, 34, 29, 17, GOLD_HI, 1);
      c.rect(10, 43, 5, 3, 0x3a262bff);
      c.rect(17, 43, 5, 3, 0x3a262bff);
      c.outline(INK);
      return;
    }

    // Anubis
    c.poly([[8, 12], [7, 1], [13, 8]], 0x161926ff);
    c.poly([[24, 12], [25, 1], [19, 8]], 0x161926ff);
    c.rect(9, 4, 2, 5, 0x3b3552ff);
    c.rect(21, 4, 2, 5, 0x3b3552ff);
    c.rect(9, 9, 14, 12, 0x1a1e2eff);
    c.rect(11, 13, 3, 2, GOLD_HI);
    c.rect(18, 13, 3, 2, GOLD_HI);
    c.rect(13, 17, 6, 5, 0x141724ff);
    c.rect(14, 19, 4, 2, 0x2c354fff);
    // 项圈与护肩
    c.rect(7, 22, 18, 4, GOLD_HI);
    c.rect(8, 23, 16, 2, LAPIS);
    // 暗蓝裙袍
    c.poly([[7, 26], [25, 26], [26, 43], [6, 43]], 0x1d2336ff);
    c.rect(11, 26, 10, 17, 0x2a3550ff);
    c.rect(14, 26, 4, 17, GOLD_MID);
    c.rect(13, 27, 6, 2, TEAL_HI);
    // 双臂与金色权杖
    c.rect(4, 26, 4, 11, 0x1a1e2eff);
    c.rect(24, 26, 4, 11, 0x1a1e2eff);
    c.line(27, 10, 27, 45, GOLD, 2);
    c.rect(24, 10, 5, 2, GOLD_HI);
    c.rect(9, 43, 5, 3, 0x11131dff);
    c.rect(18, 43, 5, 3, 0x11131dff);
    c.outline(INK);
  });
}

// ---------------------------------------------------------------------------
// 4. 文物三阶段（石碑 panel 与 圣球 orb，64×64 透明底）
// ---------------------------------------------------------------------------
function artifactStele(stage) {
  return png(64, 64, c => {
    const stone = stage === 'sealed' ? 0x5c5048ff : stage === 'cracked' ? 0x99785aff : 0xdcb472ff;
    const stoneHi = stage === 'sealed' ? 0x7d6c5eff : stage === 'cracked' ? 0xc49c76ff : 0xf7dca2ff;
    const stoneLo = stage === 'sealed' ? 0x3b3233ff : stage === 'cracked' ? 0x634839ff : 0x9e713cff;

    // 底座
    c.shadedRect(9, 50, 46, 8, stoneLo, stone, 0x261d24ff);
    // 圆拱形石碑主体
    c.ellipse(32, 22, 19, 13, stone);
    c.rect(13, 21, 38, 30, stone);
    // 顶部高光与侧面阴影
    c.ellipse(32, 21, 16, 10, stoneHi);
    c.rect(15, 21, 34, 28, stone);
    c.rect(13, 21, 3, 30, stoneHi);
    c.rect(48, 21, 3, 30, stoneLo);
    c.noiseGrain(14, 18, 36, 32, stoneLo, stoneHi, 0.16, 41);

    if (stage === 'sealed') {
      // 被风沙封印的灰暗凹槽与斜沙堆
      c.shadedRect(20, 22, 24, 22, 0x362d33ff, 0x241d24ff, 0x66584eff);
      c.rect(25, 26, 14, 14, 0x473d40ff);
      c.poly([[10, 52], [22, 41], [42, 44], [54, 52], [54, 58], [10, 58]], SAND_MID);
      c.line(14, 49, 46, 46, SAND_HI);
    } else if (stage === 'cracked') {
      // 青色发光裂纹与初露金框
      c.shadedRect(20, 21, 24, 23, 0x523c33ff, GOLD_MID, 0x2d2122ff);
      c.rect(23, 24, 18, 17, 0x1d4d54ff);
      c.line(19, 14, 29, 28, INK, 2);
      c.line(29, 28, 24, 48, INK, 2);
      c.line(44, 16, 35, 31, INK, 2);
      c.line(35, 31, 46, 46, INK, 2);
      c.line(20, 15, 29, 28, TEAL_HI, 1);
      c.line(29, 28, 25, 47, TEAL, 1);
      c.line(43, 17, 35, 31, TEAL_HI, 1);
    } else {
      // 完整复原的黄金青金石圣碑
      c.rectOutline(17, 17, 30, 31, GOLD_LO);
      c.rectOutline(18, 18, 28, 29, GOLD_HI);
      c.shadedRect(20, 20, 24, 25, LAPIS, LAPIS_HI, LAPIS_LO);
      c.rect(23, 23, 18, 19, TEAL_MID);
      c.rect(25, 25, 14, 15, TEAL);
      // 圣日纹章
      c.circle(32, 32, 5, GOLD_HI);
      c.circle(32, 32, 3, 0xfff8d9ff);
      c.rect(18, 46, 28, 3, GOLD_HI);
    }

    c.outline(INK);
  });
}

function artifactOrb(stage) {
  return png(64, 64, c => {
    // 祭坛底座
    c.shadedRect(14, 48, 36, 9, 0x7a573aff, 0xb58657ff, 0x3b2824ff);
    c.shadedRect(20, 41, 24, 8, 0x996e46ff, 0xd4a66eff, 0x4a3126ff);
    // 莲花托翼
    c.poly([[16, 40], [22, 32], [26, 42]], GOLD_MID);
    c.poly([[48, 40], [42, 32], [38, 42]], GOLD_MID);
    c.rect(23, 39, 18, 3, GOLD_HI);

    // 球体主体
    const r = 16;
    const cx = 32;
    const cy = 26;
    if (stage === 'sealed') {
      c.circle(cx, cy, r, 0x4a4042ff);
      c.circle(cx - 3, cy - 4, 11, 0x695a55ff);
      c.circle(cx - 6, cy - 7, 4, 0x8f7d72ff);
      c.poly([[18, 44], [28, 37], [46, 42], [46, 49], [18, 49]], SAND_MID);
    } else if (stage === 'cracked') {
      c.circle(cx, cy, r, 0x805d47ff);
      c.circle(cx - 3, cy - 3, 12, 0xad7f59ff);
      c.circle(cx - 6, cy - 6, 4, 0xd4a87aff);
      // 发光裂纹
      c.line(23, 17, 33, 27, TEAL_HI, 2);
      c.line(33, 27, 29, 40, TEAL, 2);
      c.line(33, 27, 44, 24, TEAL_HI, 1);
    } else {
      c.circle(cx, cy, r, GOLD_LO);
      c.circle(cx, cy, r - 2, GOLD);
      c.circle(cx - 2, cy - 2, r - 4, GOLD_HI);
      c.circle(cx, cy, 8, TEAL_MID);
      c.circle(cx, cy, 6, TEAL);
      c.circle(cx - 2, cy - 2, 3, TEAL_HI);
      c.px(cx - 3, cy - 3, 0xffffffff);
      // 顶部太阳翼圈
      c.circleRing(cx, cy, r + 2, r, GOLD_HI);
    }

    c.outline(INK);
  });
}

// ---------------------------------------------------------------------------
// 5. 工具图标 (32×32) 与 象形符号 (32×32)
// ---------------------------------------------------------------------------
function toolIcon(kind) {
  return png(32, 32, c => {
    if (kind === 'brush') {
      // 斜置考古刷
      c.line(9, 25, 19, 13, 0x73422aff, 4);
      c.line(9, 25, 18, 14, 0xb56d42ff, 2);
      c.poly([[16, 11], [21, 16], [26, 10], [20, 5]], GOLD);
      c.line(18, 12, 22, 8, GOLD_HI, 2);
      c.poly([[14, 13], [19, 18], [21, 16], [16, 11]], GOLD_LO);
      c.line(21, 7, 24, 10, 0xfff3c4ff, 1);
      c.outline(INK);
      return;
    }
    if (kind === 'ruler') {
      c.rect(3, 12, 26, 9, GOLD_MID);
      c.rect(3, 12, 26, 2, GOLD_HI);
      c.rect(3, 19, 26, 2, GOLD_LO);
      for (let x = 6; x <= 26; x += 4) c.rect(x, 12, 1, x % 8 === 6 ? 5 : 3, INK);
      c.rect(5, 14, 2, 2, TEAL_HI);
      c.rect(25, 14, 2, 2, TEAL_HI);
      c.outline(INK);
      return;
    }
    if (kind === 'lamp') {
      c.radialGlow(23, 11, 10, 0xffe47aff, 0.55);
      // 底座与支架
      c.rect(8, 24, 13, 3, GOLD_MID);
      c.rect(12, 18, 5, 6, 0x5c3e32ff);
      // 黄铜灯体
      c.ellipse(14, 14, 8, 5, 0xc47e3bff);
      c.ellipse(14, 13, 6, 3, GOLD);
      c.rect(19, 11, 5, 3, GOLD_HI);
      // 火焰
      c.ellipse(25, 10, 3, 5, 0xffaa3bff);
      c.ellipse(25, 11, 2, 3, 0xfff3a3ff);
      c.px(25, 11, 0xffffffff);
      c.outline(INK);
      return;
    }
    if (kind === 'compass') {
      c.radialGlow(16, 16, 12, 0xff8cd6ff, 0.3);
      c.circle(16, 16, 11, GOLD_MID);
      c.circle(16, 16, 9, LAPIS_LO);
      c.circleRing(16, 16, 11, 9, GOLD_HI);
      // 罗盘指针
      c.poly([[16, 7], [13, 16], [19, 16]], 0xff7096ff);
      c.poly([[16, 25], [13, 16], [19, 16]], TEAL_HI);
      c.circle(16, 16, 2, GOLD_HI);
      // 顶环
      c.circleRing(16, 4, 2, 1, GOLD_HI);
      c.outline(INK);
      return;
    }
    // papyrus
    c.shadedRect(6, 5, 20, 22, 0xf2d99aff, 0xfff4c9ff, 0xc49c5aff);
    c.rect(4, 4, 4, 24, GOLD_LO);
    c.rect(5, 5, 2, 22, GOLD_HI);
    c.rect(24, 4, 4, 24, GOLD_LO);
    c.rect(25, 5, 2, 22, GOLD_HI);
    c.rect(10, 9, 12, 2, TEAL_MID);
    c.rect(10, 14, 9, 2, TEAL_MID);
    c.rect(10, 19, 11, 2, 0x8f3f36ff);
    c.rect(20, 14, 2, 2, GOLD_MID);
    c.outline(INK);
  });
}

function glyphIcon(kind) {
  return png(32, 32, c => {
    c.radialGlow(16, 16, 13, 0xffd36aff, 0.25);
    if (kind === 'ankh') {
      c.circleRing(16, 9, 6, 3, GOLD_HI);
      c.rect(14, 14, 4, 14, GOLD);
      c.rect(15, 14, 1, 13, GOLD_HI);
      c.rect(8, 15, 16, 4, GOLD);
      c.rect(8, 15, 16, 1, GOLD_HI);
      c.outline(INK);
      return;
    }
    if (kind === 'eye') {
      c.line(4, 11, 26, 9, GOLD_HI, 2);
      c.ellipse(16, 16, 10, 5, GOLD_HI);
      c.ellipse(16, 16, 8, 3, 0xfff5d4ff);
      c.circle(16, 16, 3, LAPIS);
      c.circle(16, 16, 1.5, INK);
      c.line(16, 20, 16, 27, GOLD, 2);
      c.line(12, 20, 9, 26, GOLD_HI, 2);
      c.outline(INK);
      return;
    }
    if (kind === 'scarab') {
      c.ellipse(16, 16, 8, 10, TEAL_MID);
      c.ellipse(16, 15, 6, 8, TEAL);
      c.line(16, 8, 16, 24, GOLD_HI, 1);
      c.circle(16, 6, 3, GOLD_HI);
      c.rect(11, 12, 10, 2, GOLD_HI);
      c.line(6, 12, 10, 14, GOLD, 2);
      c.line(26, 12, 22, 14, GOLD, 2);
      c.line(5, 18, 10, 18, GOLD, 2);
      c.line(27, 18, 22, 18, GOLD, 2);
      c.line(7, 24, 11, 21, GOLD, 2);
      c.line(25, 24, 21, 21, GOLD, 2);
      c.outline(INK);
      return;
    }
    if (kind === 'lotus') {
      c.poly([[16, 5], [11, 18], [21, 18]], TEAL_HI);
      c.poly([[7, 10], [10, 21], [16, 19]], TEAL);
      c.poly([[25, 10], [22, 21], [16, 19]], TEAL);
      c.poly([[4, 16], [9, 24], [14, 22]], LAPIS_HI);
      c.poly([[28, 16], [23, 24], [18, 22]], LAPIS_HI);
      c.rect(12, 23, 8, 3, GOLD_HI);
      c.outline(INK);
      return;
    }
    // crook
    c.circleRing(14, 9, 5, 2, GOLD_HI);
    c.rect(16, 9, 3, 18, GOLD);
    c.rect(17, 10, 1, 16, GOLD_HI);
    c.rect(12, 16, 11, 3, LAPIS_HI);
    c.rect(12, 21, 11, 2, GOLD_HI);
    c.outline(INK);
  });
}

// ---------------------------------------------------------------------------
// 6. 世界互动道具精灵（门 / 太阳石 / 观测台 / 秘密卷轴 / 火盆）
// ---------------------------------------------------------------------------
function gateSprite(kind) {
  return png(32, 64, c => {
    const isReturn = kind === 'return';
    const isFalse = kind === 'false';
    const energy = isReturn ? 0x5eece0ff : isFalse ? 0xff7059ff : 0xffd564ff;
    const energyCore = isReturn ? 0xd9fffaff : isFalse ? 0xffe4a3ff : 0xfff8d1ff;

    // 埃及梯形塔门柱
    const stone = isReturn ? 0x45536bff : isFalse ? 0x633b42ff : 0xba8d56ff;
    const stoneHi = isReturn ? 0x6e84a3ff : isFalse ? 0x8f555aff : 0xe8c484ff;
    const stoneLo = isReturn ? 0x262e40ff : isFalse ? 0x3b2229ff : 0x734f2eff;

    // 顶楣与翼日圆盘
    c.shadedRect(1, 4, 30, 8, stone, stoneHi, stoneLo);
    c.circle(16, 8, 4, energy);
    c.circle(16, 8, 2, energyCore);
    c.line(4, 8, 12, 8, GOLD_HI, 1);
    c.line(20, 8, 28, 8, GOLD_HI, 1);

    // 左右石柱
    c.shadedRect(2, 12, 7, 48, stone, stoneHi, stoneLo);
    c.shadedRect(23, 12, 7, 48, stone, stoneHi, stoneLo);
    for (let y = 20; y < 56; y += 10) {
      c.line(3, y, 8, y, stoneLo);
      c.line(24, y, 29, y, stoneLo);
      c.px(5, y - 4, energy);
      c.px(26, y - 4, energy);
    }

    // 门内能量光幕
    c.rect(9, 13, 14, 46, mixColor(energy, 0x161224ff, 0.45));
    c.rect(12, 16, 8, 40, energy);
    c.rect(14, 20, 4, 32, energyCore);
    // 横向时间波纹
    for (let y = 18; y < 56; y += 6) {
      c.line(10, y, 22, y, isFalse ? 0x291119aa : energyCore);
    }

    // 底座
    c.shadedRect(0, 58, 32, 5, stoneLo, stone, 0x1c141dff);
    c.outline(INK);
  });
}

function sunstoneSprite(lit) {
  return png(32, 32, c => {
    c.circle(16, 16, 12, lit ? GOLD_LO : 0x3b404fff);
    c.circle(16, 16, 10, lit ? GOLD : 0x565d6eff);
    c.circle(16, 16, 8, lit ? GOLD_HI : 0x6f7687ff);
    c.circle(16, 16, 4, lit ? 0xfffce0ff : 0x434857ff);
    // 八向太阳刻纹
    for (let a = 0; a < 8; a += 1) {
      const rad = (a * Math.PI) / 4;
      c.line(
        16 + Math.cos(rad) * 5,
        16 + Math.sin(rad) * 5,
        16 + Math.cos(rad) * 10,
        16 + Math.sin(rad) * 10,
        lit ? 0xfff8c7ff : 0x343947ff,
        1
      );
    }
    c.outline(INK);
  });
}

function observatoryProp() {
  return png(48, 28, c => {
    c.shadedRect(4, 18, 40, 8, 0x8f6b48ff, 0xc9a06eff, 0x4f382aff);
    c.shadedRect(8, 12, 32, 7, 0xba9160ff, 0xe8c892ff, 0x664732ff);
    // 刻度盘
    c.ellipse(24, 14, 12, 5, GOLD_MID);
    c.ellipse(24, 13, 10, 4, 0xf2dbb0ff);
    for (let x = 16; x <= 32; x += 4) c.px(x, 14, INK);
    // 日晷指针
    c.poly([[24, 3], [21, 13], [27, 13]], GOLD_HI);
    c.line(24, 3, 27, 13, GOLD_LO, 1);
    c.px(24, 3, TEAL_HI);
    c.outline(INK);
  });
}

function secretProp() {
  return png(28, 28, c => {
    c.shadedRect(4, 9, 20, 14, 0x5c3775ff, 0x9964b8ff, 0x311c45ff);
    c.rect(4, 14, 20, 2, GOLD_HI);
    c.rect(12, 12, 4, 6, GOLD_HI);
    c.rect(13, 14, 2, 2, TEAL_HI);
    c.rect(5, 6, 18, 4, 0x7a4b96ff);
    c.rect(6, 7, 16, 1, 0xd0a2ebff);
    c.outline(INK);
  });
}

function brazierProp() {
  return png(24, 32, c => {
    // 三足支架
    c.line(6, 29, 10, 17, 0x4f3526ff, 2);
    c.line(18, 29, 14, 17, 0x4f3526ff, 2);
    c.line(12, 29, 12, 17, 0x7a5235ff, 2);
    c.rect(5, 28, 14, 2, 0x38241cff);
    // 铜盆
    c.poly([[4, 13], [20, 13], [17, 19], [7, 19]], 0x8f5d32ff);
    c.rect(5, 13, 14, 2, GOLD_HI);
    // 火焰
    c.ellipse(12, 10, 5, 5, 0xe86b2cff);
    c.ellipse(12, 9, 3, 4, 0xffba42ff);
    c.ellipse(12, 10, 2, 2, 0xfff8c4ff);
    c.outline(INK);
  });
}

// ---------------------------------------------------------------------------
// 7. 顶视角质感背景 (640×360) 与 古埃及像素 UI 装饰纹章
// ---------------------------------------------------------------------------
function ornamentScarab() {
  return png(48, 22, c => {
    // 对称展翼圣甲虫太阳盘（用于标题、手札与终局顶部金徽）
    // 左右圣翼（青金石 + 绿松石 + 黄金羽缘）
    for (const dir of [-1, 1]) {
      const cx = 24;
      c.poly([[cx + dir * 4, 11], [cx + dir * 12, 5], [cx + dir * 23, 6], [cx + dir * 19, 13], [cx + dir * 7, 15]], GOLD_MID);
      c.poly([[cx + dir * 5, 11], [cx + dir * 12, 6], [cx + dir * 21, 7], [cx + dir * 18, 11], [cx + dir * 6, 13]], TEAL);
      c.poly([[cx + dir * 6, 10], [cx + dir * 13, 7], [cx + dir * 19, 8], [cx + dir * 16, 10]], LAPIS_HI);
      c.line(cx + dir * 5, 6, cx + dir * 22, 6, GOLD_HI, 1);
      c.line(cx + dir * 7, 13, cx + dir * 19, 12, GOLD_HI, 1);
      for (const ox of [9, 13, 17]) c.line(cx + dir * ox, 7, cx + dir * (ox - 1), 13, INK, 1);
    }
    // 中央圣日盘与圣甲虫
    c.circle(24, 6, 4, GOLD_HI);
    c.circle(24, 6, 2, 0xfff8d9ff);
    c.ellipse(24, 13, 4.5, 5.5, LAPIS_LO);
    c.ellipse(24, 13, 3.5, 4.5, TEAL_HI);
    c.line(24, 9, 24, 17, GOLD_HI, 1);
    c.rect(20, 12, 8, 2, GOLD_HI);
    c.outline(INK);
  });
}

function ornamentLotus() {
  return png(64, 12, c => {
    // 纸草莲花金线分隔饰
    c.line(4, 6, 60, 6, GOLD_MID, 1);
    c.line(6, 5, 58, 5, GOLD_HI, 1);
    c.rect(2, 4, 4, 4, TEAL);
    c.rect(58, 4, 4, 4, TEAL);
    c.poly([[32, 1], [27, 6], [32, 11], [37, 6]], GOLD_HI);
    c.poly([[32, 3], [29, 6], [32, 9], [35, 6]], TEAL_HI);
    for (const dx of [-14, 14]) {
      c.poly([[32 + dx, 3], [29 + dx, 6], [32 + dx, 9], [35 + dx, 6]], LAPIS_HI);
      c.px(32 + dx, 6, GOLD_HI);
    }
    c.outline(INK);
  });
}

function tutankhamunHero() {
  return png(32, 48, c => {
    // 黄金青金石尼美斯头巾与少年法老立绘
    c.poly([[8, 22], [7, 7], [25, 7], [24, 22]], LAPIS);
    for (let y = 9; y < 22; y += 3) c.rect(8, y, 16, 1, GOLD_HI);
    // 顶部眼镜蛇与兀鹰徽
    c.rect(14, 4, 4, 4, GOLD_HI);
    c.px(15, 5, 0xc9423dff);
    // 黄金面具脸庞与眼线
    c.rect(11, 10, 10, 10, GOLD);
    c.rect(11, 10, 6, 8, GOLD_HI);
    c.rect(12, 13, 3, 2, INK);
    c.rect(17, 13, 3, 2, INK);
    c.px(13, 13, TEAL_HI);
    c.px(18, 13, TEAL_HI);
    c.rect(14, 17, 4, 1, GOLD_LO);
    // 礼仪弯须
    c.rect(15, 20, 2, 4, LAPIS_LO);
    c.px(15, 23, GOLD_HI);
    // 宽大宝石项圈与白金亚麻袍
    c.rect(7, 22, 18, 5, GOLD_HI);
    c.rect(8, 23, 16, 2, TEAL);
    c.poly([[8, 27], [24, 27], [25, 43], [7, 43]], 0xeee0beff);
    c.rect(12, 27, 8, 15, GOLD_MID);
    c.rect(14, 27, 4, 15, LAPIS);
    c.rect(7, 41, 18, 2, GOLD_HI);
    // 手臂与交叉连枷/权杖
    c.rect(5, 27, 3, 9, GOLD);
    c.rect(24, 27, 3, 9, GOLD);
    c.line(10, 35, 22, 26, GOLD_HI, 1);
    c.line(22, 35, 10, 26, TEAL_HI, 1);
    c.rect(10, 43, 5, 3, 0x3b2c2bff);
    c.rect(17, 43, 5, 3, 0x3b2c2bff);
    c.outline(INK);
    c.px(4, 14, 0x8ef5e9ff);
    c.px(27, 18, 0xffe48cff);
  });
}

function tutankhamunPortrait() {
  return png(64, 96, c => {
    drawPortraitFrame(c, 0x101324ff, 0x261d2fff, 32, 38, 0xffd052ff, GOLD_HI);
    for (let i = 0; i < 20; i += 1) {
      const sx = 6 + Math.floor(hash2d(i, 5, 73) * 52);
      const sy = 6 + Math.floor(hash2d(i, 11, 79) * 44);
      c.px(sx, sy, i % 2 === 0 ? 0xffefbdcc : 0x8ef5e9aa);
    }
    // 尼美斯条纹头巾
    c.poly([[11, 64], [15, 16], [49, 16], [53, 64]], INK);
    c.poly([[13, 62], [17, 18], [47, 18], [51, 62]], GOLD_MID);
    for (let y = 20; y < 60; y += 5) {
      c.rect(14, y, 36, 2, LAPIS);
    }
    // 额前圣蛇与秃鹫双徽
    c.rect(28, 12, 8, 9, GOLD_HI);
    c.rect(30, 14, 4, 4, 0xc9423dff);
    c.px(26, 15, TEAL_HI);
    c.px(38, 15, TEAL_HI);
    // 宽项圈与胸肩
    c.poly([[9, 91], [13, 58], [51, 58], [55, 91]], 0x2b2333ff);
    c.ellipse(32, 62, 21, 11, INK);
    c.ellipse(32, 62, 20, 10, GOLD);
    c.ellipse(32, 61, 17, 8, TEAL);
    c.ellipse(32, 60, 14, 6, 0xc24844ff);
    c.ellipse(32, 59, 11, 4, LAPIS);
    c.ellipse(32, 58, 7, 3, GOLD_HI);
    c.rect(29, 73, 6, 15, GOLD_MID);
    c.rect(30, 74, 4, 13, TEAL_HI);
    // 黄金面具面庞（沉静庄严）
    c.ellipse(32, 36, 11, 13, INK);
    c.ellipse(32, 36, 10, 12, GOLD);
    c.ellipse(30, 34, 7, 9, GOLD_HI);
    c.poly([[36, 28], [42, 36], [39, 45], [33, 48], [37, 39]], GOLD_LO);
    // 经典青金石浓眉眼线
    c.rect(23, 30, 7, 2, LAPIS);
    c.rect(34, 30, 7, 2, LAPIS);
    c.line(21, 33, 29, 33, LAPIS_LO, 1);
    c.line(35, 33, 43, 33, LAPIS_LO, 1);
    c.rect(24, 34, 5, 2, 0xfff8e6ff);
    c.rect(35, 34, 5, 2, 0xfff8e6ff);
    c.rect(26, 34, 2, 2, INK);
    c.rect(36, 34, 2, 2, INK);
    c.px(27, 34, TEAL_HI);
    c.px(37, 34, TEAL_HI);
    // 鼻、唇、法老弯须
    c.rect(31, 35, 2, 4, GOLD_LO);
    c.rect(29, 42, 6, 2, GOLD_LO);
    c.rect(30, 46, 4, 10, LAPIS_LO);
    c.rect(31, 46, 2, 9, GOLD_HI);
    c.line(30, 56, 34, 56, GOLD_HI, 1);
  });
}

function propSeal() {
  return png(32, 32, c => {
    // 正统黄金封印（一周目锁死天平的圣印）
    c.circle(16, 16, 12, GOLD_LO);
    c.circle(16, 16, 10, GOLD);
    c.circle(16, 16, 8, GOLD_HI);
    c.circle(16, 16, 5, 0x99352eff);
    c.rect(14, 12, 4, 8, GOLD_HI);
    c.rect(12, 14, 8, 4, GOLD_HI);
    c.outline(INK);
  });
}

function propPen() {
  return png(28, 28, c => {
    // 恩师遗留的现代纸页与断裂钢笔
    c.shadedRect(5, 6, 18, 18, 0xf2e4c2ff, 0xfff7e2ff, 0xb89f72ff);
    c.line(8, 10, 19, 10, 0x3b4863ff, 1);
    c.line(8, 13, 17, 13, 0x9e322cff, 1);
    c.line(8, 16, 18, 16, 0x3b4863ff, 1);
    c.line(10, 22, 22, 8, 0x262c3bff, 2);
    c.line(21, 9, 23, 6, GOLD_HI, 1);
    c.outline(INK);
  });
}

function propRift() {
  return png(32, 32, c => {
    // 时空裂隙铭文（仅二周目显影之眼可见）
    c.poly([[16, 2], [22, 12], [18, 30], [10, 18]], LAPIS_HI);
    c.poly([[16, 5], [20, 14], [17, 26], [12, 17]], TEAL_HI);
    c.line(16, 6, 16, 26, 0xffffffff, 1);
    c.px(10, 10, GOLD_HI);
    c.px(23, 19, TEAL_HI);
    c.outline(INK);
  });
}

function propTablet() {
  return png(32, 32, c => {
    // 环境铭文残柱（可查阅的历史壁画/信札石柱）
    c.shadedRect(6, 24, 20, 5, 0x6b4b32ff, 0xba8d56ff, 0x36241cff);
    c.poly([[9, 24], [10, 8], [16, 4], [22, 8], [23, 24]], 0xba8d56ff);
    c.poly([[11, 24], [12, 9], [16, 6], [20, 9], [21, 24]], 0xe0ba7aff);
    c.rect(11, 10, 10, 11, 0x52392dff);
    c.rect(13, 12, 6, 1, TEAL_HI);
    c.rect(13, 15, 6, 1, GOLD_HI);
    c.rect(13, 18, 4, 1, TEAL_HI);
    c.px(16, 6, GOLD_HI);
    c.outline(INK);
  });
}

function backdrop(kind) {
  return png(640, 360, c => {
    const palettes = {
      dusk: [0xd4a465ff, 0xc29055ff, 0xa87643ff, 0xe8be82ff, 0x2f5e6eff, 11],
      night: [0x2a364eff, 0x202b40ff, 0x171f30ff, 0x466380ff, 0x3ecfc4ff, 23],
      archive: [0x3d3647ff, 0x312a3bff, 0x231d2bff, 0x5c4b59ff, 0xc99335ff, 37],
      terrace: [0x283447ff, 0x1f2a3bff, 0x151d2bff, 0x446375ff, 0xe8b84eff, 53],
      amarna: [0xe0be82ff, 0xcfa465ff, 0xa67a48ff, 0xf7e3b2ff, 0x3da89eff, 67],
      tomb: [0x232536ff, 0x1b1c2bff, 0x12121eff, 0x424a6eff, 0xd4a84eff, 79],
      nameless: [0x464a5eff, 0x383c52ff, 0x282b3dff, 0x8799b5ff, 0xf2d38aff, 97]
    };
    const [base, mid, dark, hi, inlay, seed] = palettes[kind] || palettes.dusk;
    c.rect(0, 0, 640, 360, base);

    // 错缝古石板底纹与风化裂纹
    for (let y = 0; y < 360; y += 32) {
      const rowOffset = ((y / 32) % 2) * 16;
      c.line(0, y, 640, y, mixColor(dark, base, 0.35));
      for (let x = -16; x < 640; x += 32) {
        const bx = x + rowOffset;
        const h = hash2d(bx, y, seed);
        if (h > 0.55) c.rect(bx + 1, y + 1, 30, 30, mixColor(base, mid, 0.65));
        else if (h < 0.2) c.rect(bx + 1, y + 1, 30, 30, mixColor(base, hi, 0.16));
        c.line(bx, y, bx, y + 31, mixColor(dark, base, 0.38));
        c.rect(bx + 1, y + 1, 29, 1, mixColor(hi, base, 0.55));
        if (h > 0.82) {
          c.line(bx + 6, y + 8, bx + 15, y + 14, mixColor(dark, base, 0.45));
          c.line(bx + 15, y + 14, bx + 12, y + 23, mixColor(dark, base, 0.5));
        }
        // 微小风沙细砾
        if (h > 0.3 && h < 0.42) {
          c.px(bx + 9, y + 18, mixColor(hi, base, 0.35));
          c.px(bx + 21, y + 11, mixColor(dark, base, 0.25));
        }
      }
    }

    // 外围刻纹石带边框（呼应埃及神庙地坪）
    c.rectOutline(28, 28, 584, 304, mixColor(inlay, base, 0.45));
    c.rectOutline(34, 34, 572, 292, mixColor(dark, base, 0.25));
    for (let x = 44; x < 596; x += 24) {
      c.rect(x, 29, 10, 4, mixColor(inlay, base, 0.52));
      c.rect(x, 327, 10, 4, mixColor(inlay, base, 0.52));
    }

    // 柔和环境光池
    if (kind === 'dusk') {
      c.radialGlow(320, 176, 170, 0xffe49eff, 0.14);
      c.radialGlow(96, 160, 90, 0xffc66eff, 0.1);
    } else if (kind === 'night') {
      c.radialGlow(320, 176, 180, 0x4ad6ceff, 0.12);
    } else if (kind === 'archive') {
      c.radialGlow(304, 180, 160, 0xffb85cff, 0.1);
    } else {
      c.radialGlow(304, 120, 150, 0x7ef2e2ff, 0.12);
    }

    c.noiseGrain(0, 0, 640, 360, dark, hi, 0.09, seed);
    c.vignette(0.3);
  });
}

// ---------------------------------------------------------------------------
// 8. 保留并升级旧素材名（兼容备用路径）
// ---------------------------------------------------------------------------
function legacyArchitecture(kind) {
  return png(286, 112, c => {
    const stone = kind === 'hatshepsut' ? 0xc08a54ff : 0xd6ae6dff;
    const hi = kind === 'hatshepsut' ? 0xf2cfa0ff : 0xf7e0a8ff;
    const lo = kind === 'hatshepsut' ? 0x704a38ff : 0x875839ff;
    if (kind === 'giza') {
      c.poly([[88, 12], [20, 96], [108, 96]], stone);
      c.poly([[88, 12], [108, 96], [156, 96]], lo);
      c.poly([[198, 26], [140, 96], [214, 96]], hi);
      c.poly([[198, 26], [214, 96], [258, 96]], lo);
      c.rect(12, 96, 262, 6, GOLD_MID);
      return;
    }
    if (kind === 'ramses') {
      c.shadedRect(16, 48, 254, 48, lo, stone, 0x3b2a24ff);
      for (let x = 28; x < 260; x += 32) {
        c.shadedRect(x, 18, 14, 72, stone, hi, lo);
      }
      c.shadedRect(108, 28, 70, 66, 0x3b2d3dff, GOLD_MID, INK);
      return;
    }
    c.shadedRect(24, 62, 238, 30, stone, hi, lo);
    c.shadedRect(52, 38, 182, 24, hi, 0xfff0b8ff, stone);
    c.shadedRect(88, 16, 110, 22, stone, hi, lo);
    for (let x = 62; x <= 214; x += 26) c.rect(x, 42, 8, 18, lo);
  });
}

function legacyRelic(kind) {
  if (kind === 'panel') return artifactStele('revealed');
  if (kind === 'orb') return artifactOrb('revealed');
  return png(24, 224, c => {
    c.shadedRect(0, 0, 24, 224, 0x45353bff, 0x735952ff, 0x261c24ff);
    for (let y = 16; y < 224; y += 32) c.rect(2, y, 20, 2, GOLD_MID);
  });
}

function walkSheet() {
  return png(128, 32, c => {
    for (let frame = 0; frame < 4; frame += 1) {
      const ox = frame * 32;
      const step = frame % 2 === 0 ? 0 : 1;
      c.rect(ox + 10, 4 - step, 12, 4, 0xd99e52ff);
      c.rect(ox + 7, 7 - step, 18, 2, 0xf2c97dff);
      c.rect(ox + 10, 9 - step, 12, 8, SKIN);
      c.rect(ox + 11, 11 - step, 2, 2, INK);
      c.rect(ox + 19, 11 - step, 2, 2, INK);
      c.rect(ox + 8, 18 - step, 16, 8, TEAL_MID);
      c.rect(ox + 10, 19 - step, 12, 5, TEAL);
      const lx = frame === 1 ? -2 : frame === 3 ? 2 : 0;
      c.rect(ox + 9 + lx, 26, 5, 4, 0x613b2eff);
      c.rect(ox + 18 - lx, 26, 5, 4, 0x613b2eff);
    }
    c.outline(INK);
  });
}

await mkdir(out, { recursive: true });
const files = {
  // 全新封面与精绘肖像
  'title-cover.png': titleCover(),
  'title-cover-loop2.png': titleCoverLoop2(),
  'nefertari-portrait.png': nefertariPortrait(),
  'scribe-meri-portrait.png': scribeMeriPortrait(),
  'anubis-portrait.png': anubisPortrait(),
  'tutankhamun-portrait.png': tutankhamunPortrait(),

  // 角色
  'player-hero.png': worldCharacter('player'),
  'player-walk-sheet.png': walkSheet(),
  'nefertari-hero.png': worldCharacter('nefertari'),
  'scribe-meri-hero.png': worldCharacter('meri'),
  'anubis-hero.png': worldCharacter('anubis'),
  'tutankhamun-hero.png': tutankhamunHero(),

  // 文物三阶段（石碑 & 圣球）
  'artifact-sealed.png': artifactStele('sealed'),
  'artifact-cracked.png': artifactStele('cracked'),
  'artifact-revealed.png': artifactStele('revealed'),
  'artifact-orb-sealed.png': artifactOrb('sealed'),
  'artifact-orb-cracked.png': artifactOrb('cracked'),
  'artifact-orb-revealed.png': artifactOrb('revealed'),

  // 工具与符号
  'tool-brush.png': toolIcon('brush'),
  'tool-ruler.png': toolIcon('ruler'),
  'tool-lamp.png': toolIcon('lamp'),
  'tool-compass.png': toolIcon('compass'),
  'tool-papyrus.png': toolIcon('papyrus'),
  'glyph-ankh.png': glyphIcon('ankh'),
  'glyph-eye.png': glyphIcon('eye'),
  'glyph-scarab.png': glyphIcon('scarab'),
  'glyph-lotus.png': glyphIcon('lotus'),
  'glyph-crook.png': glyphIcon('crook'),

  // 互动场景道具
  'gate-signal.png': gateSprite('signal'),
  'gate-return.png': gateSprite('return'),
  'gate-false.png': gateSprite('false'),
  'sunstone-dark.png': sunstoneSprite(false),
  'sunstone-lit.png': sunstoneSprite(true),
  'prop-observatory.png': observatoryProp(),
  'prop-secret.png': secretProp(),
  'prop-brazier.png': brazierProp(),
  'prop-tablet.png': propTablet(),
  'prop-seal.png': propSeal(),
  'prop-pen.png': propPen(),
  'prop-rift.png': propRift(),
  'ornament-scarab.png': ornamentScarab(),
  'ornament-lotus.png': ornamentLotus(),

  // 顶视角氛围背景
  'egypt-dusk.png': backdrop('dusk'),
  'egypt-night.png': backdrop('night'),
  'archive-room.png': backdrop('archive'),
  'sun-terrace.png': backdrop('terrace'),
  'amarna-courtyard.png': backdrop('amarna'),
  'kv-tomb.png': backdrop('tomb'),
  'nameless-gallery.png': backdrop('nameless'),

  // 兼容旧路径
  'giza-pyramid.png': legacyArchitecture('giza'),
  'ramses-temple.png': legacyArchitecture('ramses'),
  'hatshepsut-temple.png': legacyArchitecture('hatshepsut'),
  'relic-panel.png': legacyRelic('panel'),
  'relic-orb.png': legacyRelic('orb'),
  'relic-barrier.png': legacyRelic('barrier')
};

for (const [name, data] of Object.entries(files)) {
  await writeFile(new URL(name, out), data);
}
console.log('Generated ' + Object.keys(files).length + ' upgraded pixel-art PNG assets (player.png preserved).');
