// SPDX-License-Identifier: Apache-2.0

const DIRECTIONS = [
  { dx: 0, dy: -1, name: '北' },
  { dx: 1, dy: 0, name: '东' },
  { dx: 0, dy: 1, name: '南' },
  { dx: -1, dy: 0, name: '西' }
];

export function findCompassRoute({ x, y }, { cols, rows, tileSize }, targets, canStand) {
  if (!targets.length) return undefined;

  const col = Math.floor(x / tileSize);
  const row = Math.floor(y / tileSize);
  const withinMap = (c, r) => c >= 0 && c < cols && r >= 0 && r < rows;
  if (!withinMap(col, row)) return undefined;

  const center = index => (index + 0.5) * tileSize;
  const targetAt = (px, py) => targets.find(target => Math.hypot(px - target.x, py - target.y) <= target.radius);
  const nearby = targetAt(x, y);
  if (nearby) {
    return {
      target: nearby,
      steps: 0,
      direction: undefined,
      path: [{ x: nearby.x, y: nearby.y }]
    };
  }

  if (!canStand(center(col), center(row))) return undefined;

  const firstDirection = move => {
    if (move.dx !== 0 && !canStand(center(col + move.dx), y)) {
      return y < center(row) ? '南' : '北';
    }
    if (move.dy !== 0 && !canStand(x, center(row + move.dy))) {
      return x < center(col) ? '东' : '西';
    }
    return move.name;
  };

  const reconstructPath = (nodes, endIndex, target) => {
    const coords = [];
    let cursor = endIndex;
    while (cursor >= 0) {
      const n = nodes[cursor];
      coords.push({ x: center(n.col), y: center(n.row) });
      cursor = n.parent;
    }
    coords.reverse();
    if (coords.length > 0 && target) {
      const last = coords[coords.length - 1];
      if (Math.hypot(last.x - target.x, last.y - target.y) > 4) {
        coords.push({ x: target.x, y: target.y });
      }
    }
    return coords;
  };

  const visited = new Uint8Array(cols * rows);
  visited[row * cols + col] = 1;
  const queue = [{ col, row, steps: 0, direction: undefined, parent: -1 }];
  for (let i = 0; i < queue.length; i += 1) {
    const node = queue[i];
    const px = center(node.col);
    const py = center(node.row);
    const target = targetAt(px, py);
    if (target) {
      const path = reconstructPath(queue, i, target);
      if (node.steps > 0) return { target, steps: node.steps, direction: node.direction, path };

      // The player is in this tile, but needs to move toward its center to reach the target.
      const dx = px - x;
      const dy = py - y;
      const direction = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? '东' : '西') : (dy > 0 ? '南' : '北');
      return { target, steps: 1, direction, path };
    }

    for (const move of DIRECTIONS) {
      const { dx, dy } = move;
      const nextCol = node.col + dx;
      const nextRow = node.row + dy;
      if (!withinMap(nextCol, nextRow)) continue;
      const index = nextRow * cols + nextCol;
      if (visited[index]) continue;
      visited[index] = 1;
      if (!canStand(center(nextCol), center(nextRow))) continue;
      const direction = node.direction ?? firstDirection(move);
      queue.push({ col: nextCol, row: nextRow, steps: node.steps + 1, direction, parent: i });
    }
  }
  return undefined;
}
