/* The way on foot from one place to another (0.7), for whoever is walked by hand (walk.js): over the steps the world
   allows (/api/walkmap), so round water, steep faces, walls and houses, and in a straight line wherever the ground
   between is free. Sums only: nothing of the page, nothing that is drawn. */
export const STEPS8 = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];      // the eight steps, in the order /api/walkmap gives them
const dirOf = (dx, dy) => STEPS8.findIndex(([a, b]) => a === dx && b === dy);
export const tileOf = p => [Math.round(p[0]), Math.round(p[1])];
export const apart = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));      // in steps, over open ground

/* The ground round the walked one, as the world gave it, with what is asked of it: at (which of its tiles; -1: outside
   the window), cost (what a step takes, in tenths of a minute; 0: there is none; -1: not known), wall (a building
   stands there). */
export function makeMap(v) {
  const walls = new Set(v.walls.map(p => p[1] * 4096 + p[0]));
  const at = (x, y) => (x < v.x || y < v.y || x >= v.x + v.w || y >= v.y + v.h ? -1 : (y - v.y) * v.w + x - v.x);
  return {x: v.x, y: v.y, w: v.w, h: v.h, t: v.t, steps: v.steps, at, wall: (x, y) => walls.has(y * 4096 + x),
    cost(x, y, dx, dy) { const i = at(x, y), d = dirOf(dx, dy); return i < 0 || d < 0 ? -1 : v.steps[i * 8 + d]; }};
}

/* How far every tile of the window is from one of them, by the cheapest way: far (tenths of a minute; Infinity: no way
   there), steps (how many), way (the tiles on it, without the first). `closed(x, y)`: tiles nobody goes over. */
export function reach(map, from, closed = null) {
  const n = map.w * map.h, i0 = map.at(from[0], from[1]);
  if (i0 < 0) return null;
  const far = new Float64Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1), count = new Int16Array(n).fill(-1);
  const heap = [[0, i0]];                                          // (the nearest first)
  far[i0] = 0; count[i0] = 0;
  while (heap.length) {
    const top = heap[0], last = heap.pop();
    if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= last[0]) break; heap[i] = heap[c]; i = c; } heap[i] = last; }
    const [d, i] = top;
    if (d > far[i]) continue;
    const x = map.x + i % map.w, y = map.y + Math.floor(i / map.w);
    for (let k = 0; k < 8; k++) {
      const c = map.steps[i * 8 + k];
      if (!(c > 0)) continue;
      const nx = x + STEPS8[k][0], ny = y + STEPS8[k][1], j = map.at(nx, ny);
      if (j < 0 || d + c >= far[j] || (closed && closed(nx, ny))) continue;
      far[j] = d + c; prev[j] = i; count[j] = count[i] + 1;
      let q = heap.length; heap.push(null);
      while (q > 0) { const p = (q - 1) >> 1; if (heap[p][0] <= d + c) break; heap[q] = heap[p]; q = p; }
      heap[q] = [d + c, j];
    }
  }
  const idx = t => map.at(t[0], t[1]);
  return {far: t => { const i = idx(t); return i < 0 ? Infinity : far[i]; }, steps: t => { const i = idx(t); return i < 0 ? -1 : count[i]; },
    way(t) { const out = []; for (let i = idx(t); i >= 0 && i !== i0; i = prev[i]) out.push([map.x + i % map.w, map.y + Math.floor(i / map.w)]); return out.reverse(); },
    /* The tile one can come to that is nearest to a place (tiles, not whole ones), and among those as near the one with the shorter way. */
    nearest(p) {
      let best = null;
      for (let i = 0; i < n; i++) {
        if (far[i] === Infinity) continue;
        const x = map.x + i % map.w, y = map.y + Math.floor(i / map.w), m = Math.hypot(x - p[0], y - p[1]) + far[i] * 0.002;
        if (!best || m < best[0]) best = [m, x, y];
      }
      return best ? [best[1], best[2]] : null;
    }};
}

/* (0.9) The floor of a room, and the way over it round what stands there: a net of points a hand's breadth apart, in the
   building's own measure (metres). a, c: half the room's width and depth, within its walls; boxes: what stands in it
   [x0, x1, z0, z1]; doors: a place inside each of its doors. `r`: how much room whoever walks takes to each side: less
   in a room so full that from its door one would else not get about in it. */
const CELL = 0.12;
export function floorNet(a, c, boxes, doors, wall = 0.2) {
  let net = null;
  for (const r of [0.24, 0.17, 0.1]) {
    const nx = Math.max(2, Math.round((2 * a - 2 * wall) / CELL)), nz = Math.max(2, Math.round((2 * c - 2 * wall) / CELL)), dx = (2 * a - 2 * wall) / nx, dz = (2 * c - 2 * wall) / nz, free = new Uint8Array((nx + 1) * (nz + 1));
    const at = (i, j) => [-a + wall + i * dx, -c + wall + j * dz], cell = p => [held(Math.round((p[0] + a - wall) / dx), 0, nx), held(Math.round((p[1] + c - wall) / dz), 0, nz)];
    let open = 0;
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const p = at(i, j); if (!boxes.some(q => inBox(p, q, r))) { free[j * (nx + 1) + i] = 1; open++; } }
    net = {a, c, r, nx, nz, at, cell, free, boxes};
    // from the first door: how much of what is free does one get to?
    const start = doors.length ? nearestFree(net, cell(doors[0])) : null; if (!start) continue;
    const far = flood(net, start), got = far.dist.reduce((n, v) => n + (v < Infinity ? 1 : 0), 0);
    net.got = got / Math.max(1, open);
    if (got > open * 0.8 && doors.every(d => { const q = nearestFree(net, cell(d)); return q && far.dist[q[1] * (nx + 1) + q[0]] < Infinity; })) return net;
  }
  return net;
}
const held = (v, a, b) => Math.max(a, Math.min(b, v));
export const inBox = (p, q, r) => p[0] > q[0] - r && p[0] < q[1] + r && p[1] > q[2] - r && p[1] < q[3] + r;
function nearestFree(net, [i0, j0]) {
  for (let R = 0; R <= Math.max(net.nx, net.nz); R++) {
    let best = null;
    for (let j = Math.max(0, j0 - R); j <= Math.min(net.nz, j0 + R); j++) for (let i = Math.max(0, i0 - R); i <= Math.min(net.nx, i0 + R); i++) if (Math.max(Math.abs(i - i0), Math.abs(j - j0)) === R && net.free[j * (net.nx + 1) + i]) { const d = Math.hypot(i - i0, j - j0); if (!best || d < best[0]) best = [d, i, j]; }
    if (best) return [best[1], best[2]];
  }
  return null;
}
function flood(net, [i0, j0]) {                    // how far every point of the net is from one of them (in steps of the net)
  const w = net.nx + 1, n = w * (net.nz + 1), dist = new Float32Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1), rings = [[j0 * w + i0]];
  dist[j0 * w + i0] = 0;
  for (let k = 0; k < rings.length; k++) for (const at of rings[k] || []) {      // (the points by how far they are, in fifths of a step)
    if (Math.round(dist[at] * 5) !== k) continue;
    const i = at % w, j = Math.floor(at / w);
    for (const [dx, dy] of STEPS8) {
      const x = i + dx, y = j + dy, to = y * w + x; if (x < 0 || y < 0 || x > net.nx || y > net.nz || !net.free[to]) continue;
      if (dx && dy && !(net.free[j * w + x] && net.free[y * w + i])) continue;      // (not across a corner)
      const d = dist[at] + (dx && dy ? 1.4 : 1); if (d >= dist[to] - 1e-4) continue;
      dist[to] = d; prev[to] = at; const q = Math.round(d * 5); (rings[q] = rings[q] || []).push(to);
    }
  }
  return {dist, prev};
}
/* The way from one place in a room to another: places to walk to one after another, the last the one asked for, or as near to it as one gets. */
export function across(net, from, to) {
  const s = nearestFree(net, net.cell(from)), e0 = net.cell(to); if (!s) return [to];
  const {dist, prev} = flood(net, s), w = net.nx + 1; let end = null;
  for (let j = 0; j <= net.nz; j++) for (let i = 0; i <= net.nx; i++) if (dist[j * w + i] < Infinity) { const d = Math.hypot(i - e0[0], j - e0[1]) + dist[j * w + i] * 0.002; if (!end || d < end[0]) end = [d, i, j]; }
  if (!end) return [to];
  const cells = []; for (let q = end[2] * w + end[1]; q >= 0; q = prev[q]) cells.push([q % w, Math.floor(q / w)]);
  cells.reverse();
  const clearLine = (p, q) => { const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) * 3); for (let k = 0; k <= n; k++) if (!net.free[Math.round(p[1] + (q[1] - p[1]) * k / n) * w + Math.round(p[0] + (q[0] - p[0]) * k / n)]) return false; return true; };
  const out = []; let at = 0;
  while (at < cells.length - 1) { let k = cells.length - 1; while (k > at + 1 && !clearLine(cells[at], cells[k])) k--; out.push(net.at(...cells[k])); at = k; }
  if (!out.length) out.push(net.at(...cells[cells.length - 1]));
  if (end[0] < 1) out[out.length - 1] = to.slice();                       // (it is free itself: there exactly)
  return out;
}

/* Is the straight line between two places (tiles) free to walk: every step it takes is one the world allows, over no
   closed tile, and with `wide` tiles to spare on both sides? */
export function free(map, a, b, closed = null, wide = 0.05) {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy);
  if (d < 1e-6) return true;
  const nx = -dy / d * wide, ny = dx / d * wide, n = Math.ceil(d / 0.06);
  for (const side of wide ? [-1, 1] : [0]) {
    let was = null;
    for (let i = 0; i <= n; i++) {
      const t = [Math.round(a[0] + dx * i / n + nx * side), Math.round(a[1] + dy * i / n + ny * side)];
      if (was && t[0] === was[0] && t[1] === was[1]) continue;
      if (was && !(map.cost(was[0], was[1], t[0] - was[0], t[1] - was[1]) > 0)) return false;
      if (was && closed && closed(t[0], t[1])) return false;
      was = t;
    }
  }
  return true;
}
