// SPDX-License-Identifier: Apache-2.0
// 2.5D 顶视角埃及神殿砖石地图渲染器。
// 隐藏 game.tiles() 的纯色方块，但保持 roomMap.at()/set() 作为唯一碰撞数据源。

function hash(c, r, salt = 1) {
  let n = Math.imul(c + 11, 374761393) + Math.imul(r + 17, 668265263) + Math.imul(salt, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  return ((Math.imul(n, 1274126177) >>> 0) ^ (n >>> 16)) >>> 0;
}

export function createTileArtRenderer(game, room, roomMap, returning) {
  // 隐藏引擎原生纯色瓦片，只保留它的碰撞与数据网格
  if (roomMap?.sprite) roomMap.sprite.visible = false;

  const sprite = game.sprite(() => {}, game.world);
  const T = room.tileSize;
  const cols = room.cols;
  const rows = room.rows;
  const pal = room.tilePalette?.[returning ? 'rewind' : 'forward'] || {
    wallTop: 0xb3864f, wallFace: 0x7d5834, wallTrim: 0xe3be7c, wallShadow: 0x16101c,
    floorA: 0xd2a765, floorB: 0xc59a58, floorAccent: 0xab7d42,
    door: 0x6b6073, doorGlow: 0xffd36a, sand: 0xd8b06a, sandLine: 0xb38948, pillar: 0x8f7a5c
  };

  const isWall = (c, r) => roomMap.at(c, r) === '#';

  const drawFloorTile = (g, c, r, ch) => {
    const x = c * T;
    const y = r * T;
    const checker = (c + r) % 2 === 0;
    let base = checker ? pal.floorA : pal.floorB;

    if (ch === 'a' && pal.terraceA) base = checker ? pal.terraceA : pal.terraceAAlt;
    else if (ch === 'b' && pal.terraceB) base = checker ? pal.terraceB : pal.terraceBAlt;
    else if (ch === 'c' && pal.terraceC) base = checker ? pal.terraceC : pal.terraceCAlt;

    g.beginFill(base, ch === '.' ? 0.46 : 0.92).drawRect(x, y, T, T).endFill();

    // 石板细缝
    g.beginFill(pal.floorAccent, ch === '.' ? 0.28 : 0.34);
    g.drawRect(x, y, T, 1);
    g.drawRect(x, y, 1, T);
    g.endFill();

    // 偶尔的裂纹、鹅卵石或阶梯装饰纹
    const h = hash(c, r, room.id === 'giza' ? 3 : room.id === 'ramses' ? 7 : 13) % 100;
    if (h < 14) {
      g.beginFill(pal.floorAccent, 0.32);
      g.drawRect(x + 6 + (h % 8), y + 8 + (h % 10), 8, 1);
      g.drawRect(x + 12 + (h % 5), y + 9 + (h % 10), 1, 5);
      g.endFill();
    } else if (h > 86) {
      g.beginFill(pal.wallTrim, 0.2);
      g.drawRect(x + 4, y + 4, T - 8, 2);
      g.endFill();
    }

    // 哈特谢普苏特阶梯层间金边
    if (ch === 'a' || ch === 'b' || ch === 'c') {
      const above = roomMap.at(c, r - 1);
      if (above === '#' || above === '.') {
        g.beginFill(pal.wallTrim, 0.35).drawRect(x, y, T, 2).endFill();
      }
      const below = roomMap.at(c, r + 1);
      if (below === '#') {
        g.beginFill(pal.wallShadow, 0.2).drawRect(x, y + T - 3, T, 3).endFill();
      }
    }

    // 若上方是墙体，在地板上部投下柔和阴影
    if (r > 0 && isWall(c, r - 1)) {
      g.beginFill(pal.wallShadow, 0.3).drawRect(x, y, T, 7).endFill();
      g.beginFill(pal.wallShadow, 0.14).drawRect(x, y + 7, T, 5).endFill();
    }
  };

  const drawWallTile = (g, c, r) => {
    const x = c * T;
    const y = r * T;
    const openBelow = r + 1 < rows && !isWall(c, r + 1);
    const openAbove = r - 1 >= 0 && !isWall(c, r - 1);
    const openLeft = c - 1 >= 0 && !isWall(c - 1, r);
    const openRight = c + 1 < cols && !isWall(c + 1, r);

    // 顶面石块
    const faceH = openBelow ? 12 : 0;
    const topH = T - faceH;
    g.beginFill(pal.wallTop).drawRect(x, y, T, topH).endFill();

    // 顶面砖缝纹理
    g.beginFill(pal.wallFace, 0.35);
    g.drawRect(x, y + Math.floor(topH * 0.5), T, 1);
    g.drawRect(x + ((r % 2) * 10 + 8), y, 1, Math.floor(topH * 0.5));
    g.drawRect(x + ((r % 2) * 10 + 20) % T, y + Math.floor(topH * 0.5), 1, topH - Math.floor(topH * 0.5));
    g.endFill();

    // 边沿高光
    g.beginFill(pal.wallTrim, 0.65);
    if (openAbove) g.drawRect(x, y, T, 2);
    if (openLeft) g.drawRect(x, y, 2, topH);
    g.endFill();
    if (openRight) g.beginFill(pal.wallShadow, 0.35).drawRect(x + T - 2, y, 2, topH).endFill();

    // 2.5D 立面墙身（当下方是可走空间时显示立体正面）
    if (openBelow) {
      const fy = y + topH;
      g.beginFill(pal.wallTrim, 0.85).drawRect(x, fy - 2, T, 2).endFill();
      g.beginFill(pal.wallFace).drawRect(x, fy, T, faceH).endFill();
      // 砌砖水平与错缝线
      g.beginFill(pal.wallShadow, 0.45);
      g.drawRect(x, fy + 5, T, 1);
      g.drawRect(x + (c % 2 === 0 ? 15 : 8), fy, 1, 5);
      g.drawRect(x + (c % 2 === 0 ? 7 : 21), fy + 6, 1, faceH - 6);
      g.drawRect(x, y + T - 2, T, 2);
      g.endFill();
      // 偶尔在墙面刻入微小金纹装饰
      if ((hash(c, r, 91) % 7) === 0) {
        g.beginFill(pal.doorGlow, 0.32).drawRect(x + 12, fy + 2, 8, 2).endFill();
      }
    }
  };

  const drawDoorTile = (g, c, r) => {
    const x = c * T;
    const y = r * T;
    drawFloorTile(g, c, r, '.');
    // 厚重石门边框
    g.beginFill(pal.wallShadow, 0.6).drawRect(x + 1, y + 1, T - 2, T - 2).endFill();
    g.beginFill(pal.door).drawRect(x + 2, y + 2, T - 4, T - 4).endFill();
    g.beginFill(pal.wallTrim, 0.55);
    g.drawRect(x + 2, y + 2, T - 4, 2);
    g.drawRect(x + 2, y + 2, 2, T - 4);
    g.endFill();
    // 门缝与青金/金光封印纹
    g.beginFill(pal.wallShadow, 0.65).drawRect(x + 15, y + 3, 2, T - 6).endFill();
    g.beginFill(pal.doorGlow, 0.78).drawRect(x + 11, y + 12, 10, 8).endFill();
    g.beginFill(pal.wallShadow, 0.55).drawRect(x + 14, y + 14, 4, 4).endFill();
    g.beginFill(pal.doorGlow, 0.9).drawRect(x + 15, y + 15, 2, 2).endFill();
  };

  const drawSandTile = (g, c, r) => {
    const x = c * T;
    const y = r * T;
    g.beginFill(pal.sand).drawRect(x, y, T, T).endFill();
    g.beginFill(pal.sandLine, 0.65);
    g.drawRect(x + 2, y + 7, T - 4, 2);
    g.drawRect(x + 4, y + 16, T - 6, 2);
    g.drawRect(x + 1, y + 25, T - 3, 2);
    g.endFill();
    g.beginFill(pal.wallTrim, 0.45);
    g.drawRect(x + 3, y + 5, T - 8, 1);
    g.drawRect(x + 5, y + 14, T - 9, 1);
    g.drawRect(x + 2, y + 23, T - 6, 1);
    g.endFill();
  };

  const drawPillarTile = (g, c, r) => {
    const x = c * T;
    const y = r * T;
    drawFloorTile(g, c, r, 'b');
    // 地面投影
    g.beginFill(pal.wallShadow, 0.42).drawEllipse(x + 3, y + 19, 26, 12).endFill();
    // 圆柱基座与凹槽柱身
    g.beginFill(pal.wallFace).drawRect(x + 5, y + 18, 22, 10).endFill();
    g.beginFill(pal.pillar).drawRect(x + 7, y + 6, 18, 20).endFill();
    g.beginFill(pal.wallTrim, 0.72).drawRect(x + 9, y + 6, 4, 20).endFill();
    g.beginFill(pal.wallShadow, 0.35).drawRect(x + 20, y + 6, 4, 20).endFill();
    // 莲花金饰柱头
    g.beginFill(pal.doorGlow, 0.85).drawRect(x + 4, y + 3, 24, 5).endFill();
    g.beginFill(pal.wallFace, 0.85).drawRect(x + 5, y + 7, 22, 2).endFill();
    g.beginFill(0xfff3c4, 0.65).drawRect(x + 6, y + 3, 12, 1).endFill();
  };

  const drawRoomInlays = (g) => {
    if (room.id === 'karnak' || room.id === 'giza') {
      // 卡纳克内殿太阳罗盘马赛克徽章
      const cx = 320;
      const cy = 190;
      g.beginFill(pal.floorAccent, 0.25).drawCircle(cx, cy, 56).endFill();
      g.lineStyle(2, pal.doorGlow, 0.48).drawCircle(cx, cy, 52);
      g.lineStyle(1, returning ? 0x7ef2e2 : 0x2f5e6e, 0.52).drawCircle(cx, cy, 42);
      g.beginFill(returning ? 0x2b506e : 0x2c5664, 0.34).drawCircle(cx, cy, 34).endFill();
      g.beginFill(pal.doorGlow, 0.36).drawCircle(cx, cy, 12).endFill();
      g.lineStyle(1.4, pal.doorGlow, 0.5);
      for (let i = 0; i < 8; i += 1) {
        const ang = (i * Math.PI) / 4;
        g.moveTo(cx + Math.cos(ang) * 16, cy + Math.sin(ang) * 16);
        g.lineTo(cx + Math.cos(ang) * 48, cy + Math.sin(ang) * 48);
      }
      g.lineStyle(0);
      for (const [sx, sy] of [[34, 34], [586, 34], [34, 302], [586, 302]]) {
        g.beginFill(pal.sand, 0.28).drawEllipse(sx, sy, 22, 12).endFill();
      }
    } else if (room.id === 'amarna') {
      // 阿玛尔纳中央阿顿孤日放射纹
      const cx = 320;
      const cy = 192;
      g.beginFill(pal.doorGlow, 0.16).drawCircle(cx, cy, 88).endFill();
      g.lineStyle(2, pal.doorGlow, 0.52).drawCircle(cx, cy, 42);
      g.lineStyle(1.2, returning ? 0x7ef2e2 : 0xc47e3b, 0.42);
      for (let i = 0; i < 14; i += 1) {
        const ang = (i * Math.PI * 2) / 14;
        g.moveTo(cx + Math.cos(ang) * 44, cy + Math.sin(ang) * 44);
        g.lineTo(cx + Math.cos(ang) * 126, cy + Math.sin(ang) * 126);
      }
      g.lineStyle(0);
    } else if (room.id === 'valley') {
      // 帝王谷星穹倒影与石棺台座
      g.lineStyle(1.4, pal.doorGlow, 0.42).drawRect(228, 126, 184, 124);
      g.beginFill(pal.doorGlow, 0.16).drawRect(268, 146, 104, 48).endFill();
      g.lineStyle(0);
    } else if (room.id === 'ramses') {
      // 三条纵向档案走廊的织金长毯
      const runnerCol = returning ? 0x314a6b : 0x6b2f38;
      const trimCol = returning ? 0x7ef2e2 : 0xe8b84e;
      for (const cx of [144, 272, 400]) {
        g.beginFill(runnerCol, 0.42).drawRect(cx, 120, 32, 210).endFill();
        g.lineStyle(1, trimCol, 0.52).drawRect(cx + 3, 120, 26, 210);
        g.lineStyle(0);
        for (let y = 136; y < 320; y += 28) {
          g.beginFill(trimCol, 0.35).drawRect(cx + 12, y, 8, 8).endFill();
          g.beginFill(runnerCol, 0.55).drawRect(cx + 14, y + 2, 4, 4).endFill();
        }
      }
      g.lineStyle(1.2, trimCol, 0.42).drawRect(140, 44, 300, 42);
      g.drawRect(140, 392, 300, 46);
      g.lineStyle(0);
    } else if (room.id === 'sanctum' || room.id === 'hatshepsut') {
      // 顶部太阳石祭坛圆阵与十二时辰光阶刻度
      const cx = 304;
      const cy = 108;
      g.beginFill(pal.floorShadow || pal.wallShadow, 0.2).drawEllipse(cx - 170, cy - 26, 340, 52).endFill();
      g.lineStyle(1.6, pal.doorGlow, 0.56).drawEllipse(cx - 170, cy - 26, 340, 52);
      g.lineStyle(1, returning ? 0x7ef2e2 : 0xffe49c, 0.45).drawCircle(cx, cy, 26);
      g.lineStyle(1.2, pal.doorGlow, 0.4);
      for (let i = 0; i < 12; i += 1) {
        const ang = (i * Math.PI * 2) / 12;
        g.moveTo(cx + Math.cos(ang) * 20, cy + Math.sin(ang) * 20);
        g.lineTo(cx + Math.cos(ang) * 26, cy + Math.sin(ang) * 26);
      }
      g.lineStyle(0);
      for (const [col, row] of [[5, 4], [6, 4], [12, 4], [13, 4], [8, 9], [9, 9]]) {
        if (roomMap.at(col, row) === '.') {
          const sx = col * T;
          const sy = row * T;
          g.beginFill(pal.wallTrim, 0.42);
          g.drawRect(sx, sy + 4, T, 3);
          g.drawRect(sx, sy + 14, T, 3);
          g.drawRect(sx, sy + 24, T, 3);
          g.endFill();
        }
      }
    } else if (room.id === 'nameless') {
      // 无名者壁廊中央金色星河长毯
      g.beginFill(0xf2d38a, 0.16).drawRect(36, 128, 568, 32).endFill();
      g.lineStyle(1.2, 0xfff0a8, 0.45).drawRect(36, 128, 568, 32);
      g.lineStyle(0);
    }
  };

  const redraw = () => {
    if (sprite.isDisposed) return;
    const g = sprite.graphics.clear();
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const ch = roomMap.at(c, r);
        if (ch === '#') drawWallTile(g, c, r);
        else if (ch === 'D') drawDoorTile(g, c, r);
        else if (ch === 'S') drawSandTile(g, c, r);
        else if (ch === 'B') drawPillarTile(g, c, r);
        else if (ch === '~') {
          g.beginFill(0x2f5b6b).drawRect(c * T, r * T, T, T).endFill();
          g.beginFill(0x5ec6d9, 0.35).drawRect(c * T + 4, r * T + 10, T - 8, 2).endFill();
        } else {
          drawFloorTile(g, c, r, ch);
        }
      }
    }
    drawRoomInlays(g);
  };

  redraw();
  return { sprite, redraw };
}
