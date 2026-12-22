/* Every kind of building: what it is put together from, as far as it is built. A house is of timber, then of brick
   with a chimney, then of two floors with a garden, and no two houses have the same shape; a great work rises in its
   three stages; a site shows its marked-out ground, what has been brought, its walls going up, its rafters and its
   scaffold. With the years moss comes onto a roof, damp to the foot of a wall and ivy up a corner; a trade hangs out
   its sign; round a home gather a woodpile, a bench, flowers, pumpkins, a snowman.

   Everything is measured in metres, in the building's own measure: x to its right, z to its front (where the door
   is), y up from its floor. buildings.js sets what is made here into the land. */
import { THREE, place, rough, MADE, mix3, lying } from './kit.js';
import { chip } from './stones.js';
import { cobble, sawn } from './gear.js';
import { fruitTree, climber } from './trees.js';

const {bricks: BRICKS, boards: BOARDS, logs: LOGS, thatch: THATCH, tiles: TILES, blocks: BLOCKS, rock: ROCKY, plaster: PLASTER, timber: TIMBERED, cloth: CLOTH, roundBlocks: ROUND, roundPlaster: ROUNDED} = MADE;
/* A colour that also says what the thing is made of (more: see kit.js merge). */
export const as = (kind, col, more) => { const o = typeof col === 'function' ? (x, y, z) => col(x, y, z) : col.slice(); o.kind = kind; if (more != null) o.more = more; return o; };
/* … unless it says so already. */
const asIf = (kind, col, more) => { const o = as(col.kind || kind, col, more); return o; };
export const LOG = [128, 92, 60], PLANK = [164, 128, 84], STONE = [170, 163, 149], DARKSTONE = [124, 118, 110], IRON = [62, 60, 62], WHITE = [236, 230, 216], EARTH = [123, 90, 54], SOOT = [44, 38, 34],
  BRASS = [217, 184, 74], BRICK = [185, 111, 82], CREAM = [244, 234, 210], SOIL = [109, 84, 56], LEAF = [86, 150, 72], SNOW = [240, 243, 247];
export const PAINT = {red: [[168, 58, 50], [207, 93, 80]], blue: [[51, 96, 156], [95, 143, 208]], green: [[58, 122, 72], [98, 168, 108]], yellow: [[201, 154, 34], [236, 199, 88]], white: [[230, 223, 204], [251, 247, 234]]};      // a door, and the trim round a window
export const FLAG = {red: [210, 71, 60], blue: [63, 120, 200], green: [63, 154, 87], yellow: [234, 191, 58], white: [246, 242, 230]};
export const BLOOM = [[242, 201, 76], [232, 106, 138], [255, 255, 255], [192, 132, 232], [240, 138, 75]];
export const ROOFS = [[164, 80, 60], [138, 106, 58], [95, 127, 88], [176, 104, 58]];      // (a world without a look of its own)
export const numberOf = s => { let h = 7; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
export const clamp = v => Math.max(0, Math.min(1, v));
const wallsUp = k => clamp(k / 0.7), roofOn = k => clamp((k - 0.75) / 0.25);       // (a site: its walls first, then the roof from one end)
export const hsl = (h, s, l) => { const f = n => { const k = (n + h / 30) % 12; return 255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return [f(0), f(8), f(4)]; };
export const shadeOf = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const aged = (c, e) => shadeOf(c, 1 - 0.14 * clamp(e.age / 40));                  // a roof darkens with the years

const UP = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1), OTHER = {s: 'n', n: 's', e: 'w', w: 'e'};
export const boxG = (w, h, d) => new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0);
export const at = (x, y, z, turn = 0, sx = 1, sy = 1, sz = 1) => place(x, y, z, sx, sy, sz, turn);
export const move = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z), tiltX = a => new THREE.Matrix4().makeRotationX(a);
/* A place on one of a building's four walls ('s': its front, 'n': its back, 'e', 'w'), `u` along the wall as someone
   sees it who stands before it, `y` up, `d` out from it: what is set there looks out from the wall. */
const faceAt = (side, a, c, u, y, d = 0) => (side === 's' ? at(u, y, c + d, 0) : side === 'n' ? at(-u, y, -c - d, Math.PI) : side === 'e' ? at(a + d, y, -u, Math.PI / 2) : at(-a - d, y, u, -Math.PI / 2));
/* A roof that falls to all four sides, to a short ridge along x (or to a point), with its underside. */
function hipG(A, B, rise) {
  const r = Math.max(0, A - B), g = new THREE.BufferGeometry();
  const P = [[-A, 0, B], [A, 0, B], [r, rise, 0], [-r, rise, 0], [A, 0, -B], [-A, 0, -B], [-r, rise, 0], [r, rise, 0], [-A, 0, -B], [-A, 0, B], [-r, rise, 0], [A, 0, B], [A, 0, -B], [r, rise, 0], [-A, 0, -B], [A, 0, -B], [A, 0, B], [-A, 0, B]];
  g.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3)); g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 14, 16, 17]);
  return g;
}

/* Which way a beam runs as it lies there (0: up, 1: along x, 2: along z). */
const E = new THREE.Vector3(), O3 = new THREE.Vector3();
function longWay(g, m) {
  if (!g.boundingBox) g.computeBoundingBox();
  const s = g.boundingBox.getSize(E), long = s.y >= s.x && s.y >= s.z ? [0, 1, 0] : s.x >= s.z ? [1, 0, 0] : [0, 0, 1];
  if (!m) return long[1] ? 0 : long[0] ? 1 : 2;
  const d = O3.set(...long).transformDirection(m), x = Math.abs(d.x), y = Math.abs(d.y), z = Math.abs(d.z);
  return y >= x && y >= z ? 0 : x >= z ? 1 : 2;
}
/* A shape whose own normals hold: its roundness shows no edges. In how many faces it is made: the larger, the more. */
const rounded = g => { g.userData.own = true; return g; };
function turnedIn(g) {                            // a shape that is looked at from within: its faces and its light the other way round
  const i = g.index.array, n = g.attributes.normal; if (g.attributes.position.getX(1) !== undefined) for (let k = 0; k < i.length; k += 3) { const v = i[k]; i[k] = i[k]; i[k + 1] = i[k + 1]; i[k] = v; }
  for (let k = 0; k < n.count; k++) n.setXYZ(k, -n.getX(k), n.getY(k), -n.getZ(k));
  return rounded(g);
}
const many = (n, r) => (n <= 4 ? n : Math.max(n, r > 1.2 ? 36 : r > 0.5 ? 22 : r > 0.16 ? 14 : 8));
const lumps = new Map();
function lump(r, seed) {                          // a ball that is not quite one
  const key = seed % 5 + ':' + (r > 0.3 ? 2 : r > 0.12 ? 1 : 0); let g = lumps.get(key);
  if (!g) { const [w, h] = r > 0.3 ? [16, 11] : r > 0.12 ? [12, 8] : [8, 6]; g = rough(new THREE.SphereGeometry(1, w, h), 0.12, seed % 5 + 1); smoothSeam(g, w, h); lumps.set(key, g); }
  const out = g.clone().scale(r, r, r); return rounded(out);
}
function smoothSeam(g, w, h) {                    // (a ball's first and last column of points are the same places: one normal for both)
  const q = g.attributes.normal, p = g.attributes.position;
  for (let j = 0; j <= h; j++) { const a = j * (w + 1), b = a + w; p.setXYZ(b, p.getX(a), p.getY(a), p.getZ(a)); const v = new THREE.Vector3(q.getX(a) + q.getX(b), q.getY(a) + q.getY(b), q.getZ(a) + q.getZ(b)).normalize(); q.setXYZ(a, v.x, v.y, v.z); q.setXYZ(b, v.x, v.y, v.z); }
}

/* How much moss a roof has on it: none on a new one, none to be seen under snow. */
const mossOf = e => (!e.look || !(e.age >= 10) || e.white ? 0 : Math.min(0.9, 0.16 + (e.age - 10) / 80));
/* A ridge roof as one builds it, its ridge along x (see K.roof): boards under it and boards along its edges, the ends of
   the rafters under the eaves, and on it tiles with round ones along the ridge, slabs of stone, or thatch. */
function roofed(K, {A, B, rise, drop, len, x0, run, tilt, col, cap, part, small, wood}) {
  const stone = col.kind === BLOCKS, straw = col.kind === THATCH, timber = as(TIMBERED, wood || [116, 84, 54]), under = as(BOARDS, [150, 114, 76]), sin = Math.sin(tilt), cos = Math.cos(tilt), mid = (rise - drop) / 2;
  const slope = (s, along, over, out = 0) => move(x0 + along, mid - s * 0 + cos * over - sin * out, s * (B / 2 + sin * over + cos * out)).multiply(tiltX(s * tilt));      // (a place on one of its two slopes: so far along it, over it, and down from its middle)
  if (straw) thatched(K, {A, B, rise, drop, len, x0, sin, cos, tilt, run, col, timber});
  for (const s of [1, -1]) {
    if (!straw) K.put(new THREE.BoxGeometry(len, 0.10, run + 0.03), slope(s, 0, 0.09), col);
    if (!stone) K.put(new THREE.BoxGeometry(len - 0.04, 0.045, run + 0.08), slope(s, 0, 0.021, -0.05), under);      // (the two of them cross at the ridge: no gap between them)
    if (small || stone) continue;
    const n = Math.max(2, Math.round(len / 0.66));
    for (let i = 0; i < n; i++) K.put(new THREE.BoxGeometry(0.09, 0.11, 0.62), slope(s, -len / 2 + 0.2 + (len - 0.4) * i / (n - 1), -0.053, run / 2 - 0.36), timber);      // the rafters' ends
    if (straw) continue;
    for (const end of [-1, 1]) K.put(new THREE.BoxGeometry(0.05, 0.24, run + 0.06), slope(s, end * (len / 2 + 0.024), 0.055, 0.015), timber);      // the boards along its edges
    K.put(new THREE.BoxGeometry(len, 0.13, 0.035), slope(s, 0, 0.03, run / 2 + 0.022), timber);
  }
  if (straw) return;
  const y = rise + 0.10 / cos + 0.035, r = small ? 0.10 : 0.145, n = Math.max(1, Math.round(len / 0.40)), d = len / n, tone = cap || shadeOf(typeof col === 'function' ? col(0, 0, 0) : col, 0.80), cap0 = as(stone ? BLOCKS : PLASTER, tone, 0);
  if (stone) { K.put(new THREE.BoxGeometry(len + 0.06, 0.16, 0.36), move(x0, rise + 0.13, 0), cap0); return; }
  for (let i = 0; i < n; i++) K.put(rounded(new THREE.CylinderGeometry(r, r * 0.90, d * 1.10, 8, 1, false, 0, Math.PI).rotateZ(Math.PI / 2)), move(x0 - len / 2 + d * (i + 0.5), y - 0.03 - r * 0.35, 0), as(PLASTER, shadeOf(tone, 0.90 + 0.2 * (((i * 37 + Math.round(len * 10)) % 11) / 11))));      // the round tiles along the ridge
}
/* Thatch: as thick as two hands, round over the ridge and at the eaves, its lower edge cut; a second layer over the ridge,
   held down by rods. It lies on its boards as the hands put it: nowhere quite straight. */
function thatched(K, {A, B, rise, drop, len, x0, sin, cos, tilt, run, col, timber}) {
  const T0 = 0.27, wave = (x, z) => 0.030 * Math.sin(x * 1.9 + z * 0.7 + len) + 0.018 * Math.sin(x * 4.3 - z * 1.9), nx = Math.max(4, Math.round(len / 0.55));
  const layer = (S, thick, end, more) => {                       // S: how far down the slope it goes (0 the ridge, 1 the eaves), on both sides
    const prof = []; for (const t of S) prof.push(t);
    const line = [], k = prof.length;
    for (const s of [-1, 1]) for (let j = 0; j < k; j++) { const t = s < 0 ? prof[k - 1 - j] : prof[j]; if (s > 0 && j === 0) continue; line.push([s, t]); }
    const pos = [], idx = [], rows = [];
    for (let i = 0; i <= nx; i++) {
      const x = -len / 2 + len * i / nx, row = [];
      const at0 = (s, t, h) => [x, rise - (rise + drop) * t + cos * h, s * (B * t + sin * h)];
      row.push(at0(-1, prof[k - 1] - 0.012, 0.015));
      for (const [s, t] of line) { const last = t === prof[k - 1], w = wave(x, t * B * s), h = (last ? thick * 0.42 : t > prof[k - 1] - 0.05 ? thick * 0.94 : thick) + w * (t < 0.02 ? 0.4 : 1); row.push(t < 0.001 ? [x, rise + thick / cos * 0.93 + w * 0.5, 0] : at0(s, t + (last ? 0.012 : 0), h)); }
      row.push(at0(1, prof[k - 1] - 0.012, 0.015));
      rows.push(row.length); for (const p of row) pos.push(...p);
    }
    const m = rows[0];
    for (let i = 0; i < nx; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + m; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    // (which way round its faces run follows from the first of them: they look outward)
    const q = g.attributes.normal; let up = 0; for (let i = 0; i < q.count; i++) up += q.getY(i); if (up < 0) { for (let i = 0; i < idx.length; i += 3) { const v = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = v; } g.setIndex(idx); g.computeVertexNormals(); }
    K.put(rounded(g), move(x0, 0, 0), more);
    for (const i of [0, nx]) {                                    // its two ends: one sees the ends of the layers
      const cp = [], ci = [], o0 = i * m, half = (m - 1) / 2; for (let j = 0; j < m; j++) cp.push(pos[3 * (o0 + j)], pos[3 * (o0 + j) + 1], pos[3 * (o0 + j) + 2]);
      for (let j = 0; j < m; j++) { const s = j < half ? -1 : 1, t = Math.min(1, Math.abs(pos[3 * (o0 + j) + 2]) / B); cp.push(pos[3 * o0], rise - (rise + drop) * t + 0.005, s * B * t); }
      for (let j = 0; j < m - 1; j++) { const a = j, b = j + 1, c = j + m, d = j + m + 1; ci.push(a, b, c, b, d, c, a, c, b, b, c, d); }
      const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3)); e.setIndex(ci); K.put(e, move(x0, 0, 0), as(THATCH, shadeOf(col, 0.72), 0));
    }
  };
  layer([0, 0.10, 0.24, 0.42, 0.60, 0.78, 0.90, 0.965, 1.0], T0, 1, col);
  const r1 = Math.min(0.24, 0.62 / run); layer([0, r1 * 0.45, r1 * 0.85, r1], T0 + 0.085, 0, as(THATCH, shadeOf(col, 1.06), 0));
  const rod = as(TIMBERED, [140, 108, 66]), hi = T0 + 0.105, onSlope = (x, t, s) => [x0 + x, rise - (rise + drop) * t + cos * hi, s * (B * t + sin * hi)];
  for (const s of [-1, 1]) {
    for (const t of [r1 * 0.40, r1 * 0.82]) K.bar(onSlope(-len / 2 + 0.03, t, s), onSlope(len / 2 - 0.03, t, s), 0.028, rod);
    const n = Math.round(len / 0.55); for (let i = 0; i < n; i++) { const x = -len / 2 + len * i / n; K.bar(onSlope(x + 0.03, r1 * 0.40, s), onSlope(x + len / n - 0.03, r1 * 0.82, s), 0.020, rod); K.bar(onSlope(x + 0.03, r1 * 0.82, s), onSlope(x + len / n - 0.03, r1 * 0.40, s), 0.020, rod); }
  }
}
/* A plant in flower, `s` high: leaves that bend outward, and over them its blossoms (tone; null: none just now). */
const posies = new Map();
function posyG(seed) {
  if (posies.has(seed)) return posies.get(seed);
  const leaf = [], nl = [], bloom = [], nb = [], r = i => { const v = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453; return v - Math.floor(v); };
  for (let i = 0; i < 9; i++) {                                    // each leaf: two faces wide, bent once; seen from both sides
    const a = i * 0.698 + r(i) * 0.5, up = 0.30 + 0.34 * r(i + 20), out = 0.16 + 0.24 * r(i + 40), w = 0.055 + 0.03 * r(i + 60), c = Math.cos(a), t = Math.sin(a), P = (o, y, side) => [c * o - t * side, y, t * o + c * side];
    const A = P(0.02, 0, -w * 0.4), B = P(0.02, 0, w * 0.4), C = P(out * 0.55, up * 0.80, -w), D = P(out * 0.55, up * 0.80, w), E1 = P(out, up * 0.92, 0);
    for (const tri of [[A, C, B], [B, C, D], [C, E1, D]]) for (const o of [[0, 1, 2], [0, 2, 1]]) for (const j of o) { leaf.push(...tri[j]); nl.push(c * 0.35, 0.94, t * 0.35); }
  }
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257 + r(i + 80), o = i ? 0.10 + 0.13 * r(i + 90) : 0.02, y = 0.66 + 0.34 * r(i + 100); for (const [w, d] of [[0.014, 0], [0, 0.014]]) for (const t of [1, -1]) { leaf.push(-w * t, 0.05, -d * t, w * t, 0.05, d * t, Math.cos(a) * o, y, Math.sin(a) * o); for (let k = 0; k < 3; k++) nl.push(Math.cos(a) * 0.4, 0.9, Math.sin(a) * 0.4); }      // (its stem)
    const R = 0.075 + 0.03 * r(i + 110), x = Math.cos(a) * o, z = Math.sin(a) * o, lx = Math.cos(a) * 0.45 * (i ? 1 : 0.2), lz = Math.sin(a) * 0.45 * (i ? 1 : 0.2);
    for (let p = 0; p < 6; p++) { const a0 = p * 1.0472, a1 = a0 + 1.0472, q = (b, k) => [x + Math.cos(b) * R * k, y - (Math.cos(b) * lx + Math.sin(b) * lz) * R * k + (k ? 0.012 : 0), z + Math.sin(b) * R * k]; for (const tri of [[q(0, 0), q(a1, 1), q(a0, 1)], [q(0, 0), q(a0, 1), q(a1, 1)]]) for (const v of tri) { bloom.push(...v); nb.push(lx, 0.89, lz); } }
  }
  const make = (p, q) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(q, 3)); return rounded(g); };
  const out = [make(leaf, nl), make(bloom, nb)]; posies.set(seed, out); return out;
}
export function posy(K, x, y, z, s, tone, seed, green = null) {
  const [leaf, bloom] = posyG(seed % 9), m = at(x, y, z, seed * 1.9, s, s, s), g = green || [84 + (seed % 3) * 12, 132 + (seed % 4) * 6, 62];
  K.put(leaf, m, g); if (tone) K.put(bloom, m, tone);
  return K;
}
/* What is made of wood by its colour alone: in the full picture it has a grain. */
const woody = c => { const a = c[0] - c[1], b = c[1] - c[2]; return c[0] < 222 && a >= 22 && a <= 50 && b >= 18 && b <= 54; };

/* A chimney from y0 up to top, w wide, a slab `wide` over it. In the full picture (0.9): courses that step out under its
   top, mortar sloped off over them, and its pots; without pots (a forge's) a slab on four feet, so that it does not rain in. */
function stackUp(K, x, y0, z, top, w, col, slab, wide, pots = 1, along = false) {
  if (!K.fine) { K.box(w, top - y0, w, col, x, y0, z); K.box(wide, w > 0.9 ? 0.16 : w < 0.61 ? 0.12 : 0.14, wide, slab, x, top, z); return; }
  K.box(w, top - 0.34 - y0, w, col, x, y0, z);
  for (const [y, h, out] of [[top - 0.34, 0.09, 0.05], [top - 0.25, 0.12, wide - w], [top - 0.13, 0.08, 0.07]]) K.box(w + out, h, w + out, col, x, y, z);
  const lead = [104, 106, 110]; K.box(w + 0.07, 0.05, w + 0.07, as(PLASTER, [156, 150, 140]), x, top - 0.05, z);
  if (!pots) { for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) K.box(0.13, 0.20, 0.13, col, x + i * (w / 2 - 0.10), top, z + j * (w / 2 - 0.10)); K.box(wide, 0.09, wide, as(PLASTER, slab), x, top + 0.20, z); K.box(w * 0.55, 0.03, w * 0.55, [26, 24, 23], x, top, z); return; }
  const pot = new THREE.LatheGeometry([[0.115, 0], [0.128, 0.03], [0.108, 0.07], [0.098, 0.30], [0.118, 0.33], [0.128, 0.37], [0.116, 0.40], [0.088, 0.395], [0.084, 0.20], [0, 0.19]].map(q => new THREE.Vector2(Math.max(q[0], 0.0001), q[1])), 12); pot.userData.own = true;
  for (let i = 0; i < pots; i++) { const off = pots > 1 ? (i - 0.5) * w * 0.48 : 0; K.put(i ? pot.clone() : pot, move(x + (along ? 0 : off), top - 0.01, z + (along ? off : 0)), i ? [168, 104, 78] : [182, 112, 80]); }
}
/* What a building is put together from. `solid`: its shape; `glass`: its window panes; `lamp`: its lanterns (lit
   whenever it is dark); `fire`: what always glows (a forge, a kiln's mouth). e: {ground(x, z): how high the land
   lies there, against its floor; fine: whether the small things are made too}.

   A building that is looked into (e.open: {cut: {s, n, e, w}: the walls that stand between the camera and its room,
   storey}) is put together in three: `top`, its roof and whatever else is over the ceiling of the room that is
   looked into (it fades away); `inner`, its walls a hand thick, its floor and what stands in the room; and `solid`,
   what is outside it as before. K.lv says which room is looked into: from `base` (its floor) up to `ceil`. A wall
   that is in the way is cut down to a knee over the floor; what hangs on it there is left out. */
export const TH = 0.18, KNEE = 0.34;      // how thick a wall is, and how much of one is left standing where it is cut away (metres)
const PLAIN = {glass: [111, 135, 153], lamp: [217, 207, 168], fire: [255, 154, 74]};
export function kit(e) {
  const solid = [], glass = [], lamp = [], fire = [], top = [], inner = [], leaves = [], lists = [solid, glass, lamp, fire, top, inner, leaves];
  let into = null;                 // where what is put goes just now: null (by its colour), 'top', 'inner'
  const put = (g, m, col) => {
    if (K.fine && Array.isArray(col) && m && (col.kind === TIMBERED || (!col.kind && woody(col)))) col = as(TIMBERED + longWay(g, m), col, col.more);
    const high = K.open && into !== 'inner' && m && m.elements[13] >= K.lv.ceil - 0.02;      // (what stands on the ceiling goes with the roof)
    if (into === 'top' || high) top.push([g, m, typeof col === 'string' ? PLAIN[col] : col]);
    else (col === 'glass' ? glass : col === 'lamp' ? lamp : col === 'fire' ? fire : into === 'inner' ? inner : solid).push([g, m, typeof col === 'string' ? null : col]);
    return K;
  };
  /* Does what hangs on a wall still hang there? 1: yes; 2: it goes with the roof; 0: that part of the wall is cut away. */
  const keep = (side, y, h) => (!K.open ? 1 : y >= K.lv.ceil - 0.02 ? 2 : K.open.cut[side] && y + h > K.lv.base + KNEE + 0.02 ? 0 : 1);
  const hung = (side, y, h, fn) => { const k = keep(side, y, h); if (k === 1) fn(); else if (k === 2) K.above(fn); return K; };
  const K = {solid, glass, lamp, fire, top, inner, leaves, smoke: [], flames: [], cloths: [], posts: [], wore: [], got: [], wins: [], doors: [], low: [], holes: [], tone: STONE, fine: e.fine !== false, put, keep,
    open: e.open || null, lv: {base: 0, ceil: Infinity},
    above(fn) { if (!K.open) { fn(); return K; } const was = into; into = 'top'; fn(); into = was; return K; },          // what fn sets is over the ceiling
    ember: (g, m) => put(g, m, 'fire'),                             // what glows of a fire in a hearth, a stove, a forge
    room(fn) { if (!K.open) { fn(); return K; } const was = into; into = 'inner'; fn(); into = was; return K; },         // what fn sets is of the room
    looks: side => !!K.open && !K.open.cut[side],            // is this wall looked at from inside (it stands behind the room)?
    box: (w, h, d, col, x = 0, y = 0, z = 0, turn = 0) => put(boxG(w, h, d), at(x, y, z, turn), col),
    cyl: (r0, r1, h, col, x = 0, y = 0, z = 0, n = 10) => put(K.fine ? rounded(new THREE.CylinderGeometry(r0, r1, h, many(n, Math.max(r0, r1)))).translate(0, h / 2, 0) : new THREE.CylinderGeometry(r0, r1, h, n).translate(0, h / 2, 0), at(x, y, z), col),
    cone: (r, h, col, x = 0, y = 0, z = 0, n = 8, turn = 0) => put(K.fine && n > 4 ? rounded(new THREE.ConeGeometry(r, h, many(n, r))).translate(0, h / 2, 0) : new THREE.ConeGeometry(r, h, n).translate(0, h / 2, 0), at(x, y, z, turn), col),
    ball: (r, col, x = 0, y = 0, z = 0, sy = 1, seed = 1, detail = 0) => put(K.fine ? lump(r, seed) : rough(new THREE.IcosahedronGeometry(r, detail), 0.14, seed), at(x, y, z, 0, 1, sy, 1), col),
    rock: (r, col, x = 0, y = 0, z = 0, sy = 0.8, seed = 1) => (K.fine ? put(chip(seed, [r * 1.12, r * sy, r], r > 0.6 ? 13 : 9), at(x, y, z, seed), as(ROCKY, col)) : put(rough(new THREE.IcosahedronGeometry(r, 0), 0.24, seed), at(x, y, z, seed, 1, sy, 1), col)),
    leafy: (g, m, col) => { if (into !== 'top') leaves.push([g, m, col]); return K; },      // something with leaves (trees.js)
    flame: (size, x, y, z) => { if (into !== 'top') K.flames.push([x, y, z, size]); return K; },      // a fire that burns there (fire.js)
    lie: (r, len, col, x, y, z, turn = 0, n = 7) => put(K.fine ? rounded(new THREE.CylinderGeometry(r, r, len, many(n, r))).rotateZ(Math.PI / 2) : new THREE.CylinderGeometry(r, r, len, n).rotateZ(Math.PI / 2), at(x, y + r, z, turn), col),      // a log, lying
    /* A log as it was felled: its bark round it, the wood at its sawn ends. */
    log(r, len, col, x, y, z, turn = 0) {
      if (!K.fine) return K.lie(r, len, col, x, y, z, turn);
      put(rounded(new THREE.CylinderGeometry(r, r * 0.95, len, 9, 1, true).rotateZ(Math.PI / 2)), at(x, y + r, z, turn), as(lying(turn), shadeOf(col, 0.86)));
      for (const s of [-1, 1]) { const m = at(x, y + r, z, turn).multiply(move(s * len / 2, 0, 0)).multiply(new THREE.Matrix4().makeRotationY(s * Math.PI / 2)); put(new THREE.CircleGeometry(r * 0.99, 9), m, as(TIMBERED, [208, 172, 124])); }
      return K;
    },
    bar(p0, p1, thick, col, n = 0) {                              // a beam from one point to another
      const A = new THREE.Vector3(...p0), B = new THREE.Vector3(...p1), d = B.clone().sub(A), len = d.length() || 0.001, q = new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize());
      return put(n ? (K.fine ? rounded(new THREE.CylinderGeometry(thick / 2, thick / 2, len, many(n, thick / 2))) : new THREE.CylinderGeometry(thick / 2, thick / 2, len, n)) : new THREE.BoxGeometry(thick, len, thick), new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), q, ONE), col);
    },
    within(M, fn) {                                               // what fn sets, moved and turned as a whole
      const marks = lists.map(l => l.length), s0 = K.smoke.length, f0 = K.flames.length, c0 = K.cloths.length, was = into;
      if (K.open && !into && M.elements[13] >= K.lv.ceil - 0.02) into = 'top';      // (set down over the ceiling: all of it goes with the roof)
      fn(); into = was;
      lists.forEach((l, i) => { for (let j = marks[i]; j < l.length; j++) l[j][1] = l[j][1] ? M.clone().multiply(l[j][1]) : M.clone(); });
      for (let j = s0; j < K.smoke.length; j++) { const v = new THREE.Vector3(K.smoke[j][0], K.smoke[j][1], K.smoke[j][2]).applyMatrix4(M); K.smoke[j][0] = v.x; K.smoke[j][1] = v.y; K.smoke[j][2] = v.z; }
      for (let j = c0; j < K.cloths.length; j++) { const v = new THREE.Vector3(K.cloths[j][0], K.cloths[j][1], K.cloths[j][2]).applyMatrix4(M); K.cloths[j] = [v.x, v.y, v.z, ...K.cloths[j].slice(3)]; }
      for (let j = f0; j < K.flames.length; j++) { const v = new THREE.Vector3(K.flames[j][0], K.flames[j][1], K.flames[j][2]).applyMatrix4(M); K.flames[j][0] = v.x; K.flames[j][1] = v.y; K.flames[j][2] = v.z; }
      return K;
    },
    /* Straw or earth (MADE) strewn over a patch of the ground, thin at its edge; in the lighter picture, and under snow, a plain patch. */
    strewn: (x0, z0, x1, z1, kind, col, lift, n, plain) => K.drape(x0, z0, x1, z1, K.fine && !plain ? as(kind, col, (x, y, z) => 1 + Math.min(x - x0, x1 - x, z - z0, z1 - z)) : plain || col, lift, n),
    drape(x0, z0, x1, z1, col, lift = 0.06, n = 4) {              // a patch that lies on the ground as the ground lies
      const pos = [], idx = [];
      for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * j / n; pos.push(x, e.ground(x, z) + lift, z); }
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const p = j * (n + 1) + i; idx.push(p, p + n + 1, p + 1, p + 1, p + n + 1, p + n + 2); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
      return put(g, null, col);
    },
    /* Something flat on a wall: `w` wide and `h` high from `y` up, `out` thick, `d` out from the wall. */
    on: (side, a, c, u, y, w, h, col, out = 0.07, d = 0) => hung(side, y, h, () => put(boxG(w, h, out).translate(0, 0, out / 2), faceAt(side, a, c, u, y, d), col)),
    onto: (side, a, c, u, y, d, g, col) => hung(side, y, 0.3, () => put(g, faceAt(side, a, c, u, y, d), col)),      // any shape, set against a wall
    /* The same, on the inner face of that wall: for whoever looks into the room. */
    inside: (side, a, c, u, y, w, h, col, out = 0.05, d = 0) => (K.looks(side) && y < K.lv.ceil && y + h > K.lv.base ? K.room(() => put(boxG(w, h, out).translate(0, 0, out / 2), faceAt(OTHER[side], TH - a, TH - c, -u, y, d), col)) : K),
    window(side, a, c, u, y, w, h, o = {}) {
      const trim = o.trim || [110, 84, 60], k = keep(side, y - 0.15, h + 0.3);
      if (!k) return K;
      const all = () => {
        const on = (du, dy, wide, high, col, out) => K.on(side, a, c, u + du, y + dy, wide, high, col, out);
        if (!K.fine || o.plain) {
          on(0, -0.08, w + 0.16, h + 0.16, trim, 0.05); on(0, 0, w, h, o.pane || 'glass', 0.075);
          if (o.shutters) for (const s of [-1, 1]) on(s * (w * 0.74 + 0.05), 0, w * 0.46, h, o.shutters, 0.045);
          return;
        }
        const v = 0.085, sash = shadeOf(trim, 0.92);              // its frame stands out from the wall, and the panes lie deep in it: two casements with a bar across each, that meet in the middle
        on(0, 0, w, h, o.pane || 'glass', 0.022);
        for (const s of [-1, 1]) { on(s * (w + v) / 2, -0.075, v, h + 0.075, trim, 0.072); on(s * (w / 2 - 0.02), 0, 0.04, h, sash, 0.047); }
        on(0, h, w + 2 * v + 0.05, 0.10, trim, 0.09); on(0, -0.15, w + 2 * v + 0.10, 0.075, trim, 0.16); on(0, -0.075, w, 0.075, trim, 0.056);
        on(0, 0, w, 0.04, sash, 0.044); on(0, h - 0.045, w, 0.045, sash, 0.044); on(0, 0, 0.056, h, sash, 0.052); on(0, h * 0.58, w, 0.028, sash, 0.039);
        if (o.shutters) for (const s of [-1, 1]) {
          const sw = w * 0.46 - 0.02, x = s * (w / 2 + v + 0.02 + sw / 2), slats = as(MADE.slats, shadeOf(o.shutters, 0.97));
          on(x, -0.03, sw, h + 0.06, o.shutters, 0.040); for (const [y0, hh] of [[0.04, h * 0.46 - 0.04], [h * 0.54, h * 0.46 - 0.04]]) on(x, y0, sw - 0.09, hh, slats, 0.049);
        }
      };
      if (k === 2) return K.above(all);
      all();
      if (o.box) K.wins.push([side, a, c, u, y, w]);
      if (K.looks(side)) {                                        // seen from inside the room: its frame, its panes, and a sill
        K.inside(side, a, c, u, y - 0.07, w + 0.14, h + 0.14, trim, 0.03); K.inside(side, a, c, u, y, w, h, o.pane || 'glass', 0.045);
        if (K.fine && !o.plain) { K.inside(side, a, c, u, y, 0.05, h, trim, 0.06); K.inside(side, a, c, u, y + h / 2 - 0.025, w, 0.05, trim, 0.06); K.inside(side, a, c, u, y - 0.12, w + 0.24, 0.05, trim, 0.13); }
      }
      return K;
    },
    door(side, a, c, u, w, h, col, o = {}) {
      if (!K.painted) K.painted = col.map(Math.round);          // (the colour its door was given, for whoever checks the picture)
      K.doors.push({side, a, c, u, w, h});
      if (K.open && K.open.walk && K.lv.base < 0.1) {           // (0.6) someone walks in: the door stands open, its leaf swung out against the wall, and its frame round the way in
        const trim = o.trim || shadeOf(col, 0.66);
        for (const s of [-1, 1]) K.on(side, a, c, u + s * (w / 2 + 0.055), 0, 0.11, h + 0.11, trim, 0.05);
        K.on(side, a, c, u, h, w + 0.22, 0.11, trim, 0.05);
        return hung(side, 0, h, () => put(boxG(0.07, h, w).translate(0, 0, w / 2 + 0.03), faceAt(side, a, c, u - w / 2 - 0.05, 0, 0), K.fine ? as(BOARDS, col) : col));
      }
      if (!K.fine) { K.on(side, a, c, u, 0, w + 0.22, h + 0.11, o.trim || shadeOf(col, 0.66), 0.05); K.on(side, a, c, u, 0, w, h, col, 0.085); }
      else {                                                      // its leaf lies back in its frame: boards, held together by the straps of its hinges, a ring to pull it by, and a stone to step on
        const trim = asIf(TIMBERED, o.trim || shadeOf(col, 0.66)), v = 0.12;
        for (const s of [-1, 1]) K.on(side, a, c, u + s * (w + v) / 2, 0, v, h, trim, 0.085);
        K.on(side, a, c, u, h, w + 2 * v + 0.12, 0.15, trim, 0.11); K.on(side, a, c, u, 0, w, h, as(BOARDS, col), 0.034);
        for (const f of [0.15, 0.76]) K.on(side, a, c, u - w * 0.10, h * f, w * 0.78, 0.055, IRON, 0.048);
        K.on(side, a, c, u + w * 0.36, h * 0.46, 0.075, 0.13, [70, 66, 64], 0.046); K.onto(side, a, c, u + w * 0.36, h * 0.46 + 0.035, 0.062, rounded(new THREE.TorusGeometry(0.042, 0.0095, 5, 12)).rotateX(-0.16), BRASS); K.on(side, a, c, u + w * 0.36, h * 0.46 + 0.065, 0.03, 0.03, BRASS, 0.068);
        K.on(side, a, c, u, -0.10, w + 0.2, 0.125, as(BLOCKS, STONE), 0.17);
      }
      if (K.looks(side) && K.lv.base < 0.1) { K.inside(side, a, c, u, 0, w + 0.18, h + 0.09, o.trim || shadeOf(col, 0.66), 0.03); K.inside(side, a, c, u, 0, w, h, shadeOf(col, 0.92), 0.05); }
      return K;
    },
    /* An opening right through a wall (an open front, a hatch): from inside one sees out through it. */
    hole: (side, a, c, u, w, y0, y1) => { K.holes.push({side, a, c, u, w, y0, y1}); return K; },
    /* The walls of the room that is looked into, set once everything else is (its doors and openings are known
       then): those in the way a knee high, with a gap where a door is; those behind it up to its ceiling, with their
       openings. */
    finish() {
      for (const [side, a, c, col, y0, up, standing] of K.low) {
        const len = side === 's' || side === 'n' ? 2 * a : 2 * c - 2 * TH, half = len / 2, way = side === 's' || side === 'w' ? 1 : -1;
        const mine = h => h.side === side && Math.abs(h.a - a) + Math.abs(h.c - c) < 0.01;
        const gaps = (standing ? K.holes.filter(mine).concat(K.open.walk && K.lv.base < 0.1 ? K.doors.filter(mine).map(d => ({u: d.u, w: d.w, y0: -1, y1: d.h})) : []) : K.lv.base < 0.1 ? K.doors.filter(mine).map(d => ({u: d.u, w: d.w, y0: -1, y1: 99})) : [])
          .map(h => [way * h.u - h.w / 2 - 0.02, way * h.u + h.w / 2 + 0.02, Math.max(y0, h.y0), Math.min(up, h.y1)]).filter(g => g[3] > g[2]).sort((p, q) => p[0] - q[0]);
        const piece = (t0, t1, b0, b1) => { if (t1 - t0 < 0.04 || b1 - b0 < 0.02) return; const mid = (t0 + t1) / 2; K.room(() => (side === 's' || side === 'n' ? K.box(t1 - t0, b1 - b0, TH, col, mid, b0, (side === 's' ? 1 : -1) * (c - TH / 2)) : K.box(TH, b1 - b0, t1 - t0, col, (side === 'e' ? 1 : -1) * (a - TH / 2), b0, mid))); };
        let from = -half;
        for (const [g0, g1, h0, h1] of gaps) { const p = Math.max(from, g0); piece(from, p, y0, up); piece(p, g1, y0, h0); piece(p, g1, h1, up); from = Math.max(from, g1); }
        piece(from, half, y0, up);
      }
      K.low.length = 0;
      return K;
    },
    /* Steps from a door down to the ground, where the ground lies lower than the floor. */
    stairs(side, a, c, u, w, col = as(BLOCKS, DARKSTONE)) {
      const p = new THREE.Vector3(0, 0, 0.9).applyMatrix4(faceAt(side, a, c, u, 0)), water = e.level ? e.level(p.x, p.z) : -Infinity, drop = Math.min(-e.ground(p.x, p.z), -water - 0.08);      // (down to the ground; where water lies before the door, to a step just over it)
      if (drop < 0.14) return K;
      const n = Math.min(14, Math.ceil(drop / 0.2)), r = drop / n;
      for (let i = 0; i < n; i++) K.on(side, a, c, u, -drop - 0.4, w, drop + 0.4 - i * r, col, 0.3, 0.15 + i * 0.3);
      return K;
    },
    /* Steps up to something that stands higher than the floor (a plinth, a basin's rim): `n` of them, `rise` in all. */
    stepsUp(side, a, c, u, w, rise, n = 3, col = STONE) { for (let i = 0; i < n; i++) K.on(side, a, c, u, -1.5, w, 1.5 + rise * (n - i) / n, col, 0.32, i * 0.32); return K; },
    /* A ridge roof of two slabs over walls 2a wide and 2c deep: its ridge along x, `rise` over the top of the walls
       (y), sticking out `over` all round. o: {z: its ridge runs front to back; part: how much of it is on yet}. */
    roof(a, c, rise, col, y, o = {}) {
      const A0 = o.z ? c : a, C0 = o.z ? a : c, over = o.over == null ? 0.35 : o.over, thick = 0.14, part = o.part == null ? 1 : o.part;
      const A = A0 + over, B = C0 + over, drop = rise * over / C0, run = Math.hypot(B, rise + drop), tilt = Math.atan2(rise + drop, B), len = 2 * A * part, x0 = -A + len / 2;
      if (K.fine) return K.above(() => K.within(at(0, y, 0, o.z ? Math.PI / 2 : 0), () => roofed(K, {A, B, rise, drop, len, x0, run, tilt, col: as(col.kind || TILES, col, mossOf(e)), cap: o.cap, part, small: A0 < 1.6 || C0 < 1.0, wood: o.wood})));
      return K.above(() => K.within(at(0, y, 0, o.z ? Math.PI / 2 : 0), () => {
        for (const s of [1, -1]) put(new THREE.BoxGeometry(len, thick, run + 0.03), move(x0, (rise - drop) / 2 + Math.cos(tilt) * thick / 2, s * (B / 2 + Math.sin(tilt) * thick / 2)).multiply(tiltX(s * tilt)), col);
        put(new THREE.BoxGeometry(len + 0.06, 0.16, 0.36), move(x0, rise + thick * 0.95, 0), o.cap || shadeOf(typeof col === 'function' ? col(0, 0, 0) : col, 0.74));      // the ridge
      }));
    },
    rafters(a, c, rise, y, z, col = LOG) {                        // rafters and the ridge beam, before the roof is on
      const A0 = z ? c : a, C0 = z ? a : c;
      return K.within(at(0, y, 0, z ? Math.PI / 2 : 0), () => { for (let i = 0; i <= 4; i++) { const x = -A0 + 0.1 + (2 * A0 - 0.2) * i / 4; K.bar([x, 0, C0], [x, rise, 0], 0.12, col); K.bar([x, 0, -C0], [x, rise, 0], 0.12, col); } K.bar([-A0, rise, 0], [A0, rise, 0], 0.14, col); });
    },
    gables(a, c, rise, y, z, col) {                               // the two walls under the ends of a ridge roof
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(z ? [-a, 0, c, a, 0, c, 0, rise, c, a, 0, -c, -a, 0, -c, 0, rise, -c] : [a, 0, c, a, 0, -c, a, rise, 0, -a, 0, -c, -a, 0, c, -a, rise, 0], 3));
      return put(g, at(0, y, 0), col);
    },
    hip: (a, c, rise, col, y, over = 0.3, x = 0, z = 0) => (a >= c ? put(hipG(a + over, c + over, rise), at(x, y, z), col) : put(hipG(c + over, a + over, rise), at(x, y, z, Math.PI / 2), col)),
    awning(side, a, c, u, y, w, depth, drop, cols) {              // cloth in stripes over a door or a counter
      const n = Math.max(3, Math.round(w / 0.45)), len = Math.hypot(depth, drop), tilt = Math.atan2(drop, depth);
      if (K.open && K.open.cut[side]) return K;
      for (let i = 0; i < n; i++) put(new THREE.BoxGeometry(w / n, 0.05, len), faceAt(side, a, c, u - w / 2 + (i + 0.5) * w / n, y).multiply(move(0, -drop / 2, depth / 2)).multiply(tiltX(tilt)), K.fine ? as(CLOTH, cols[i % cols.length]) : cols[i % cols.length]);
      if (K.fine) {                                               // its edge hangs down, cut in tongues; two arms hold it up
        const half = w / n / 2;
        for (let i = 0; i < n; i++) { const g = new THREE.BufferGeometry(), P = [[-half, 0], [half, 0], [half, -0.13], [half * 0.55, -0.20], [0, -0.225], [-half * 0.55, -0.20], [-half, -0.13]], pos = []; for (const f of [0.024, -0.004]) for (const [x, y1] of P) pos.push(x, y1, f); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); const fan = []; for (let j = 1; j < 6; j++) fan.push(0, j + 1, j, 7, 7 + j, 8 + j); g.setIndex(fan); put(g, faceAt(side, a, c, u - w / 2 + (i + 0.5) * w / n, y - drop + 0.02, depth - 0.02), as(CLOTH, shadeOf(cols[i % cols.length], 0.92))); }
        for (const s of [-1, 1]) K.on(side, a, c, u + s * (w / 2 - 0.06), y - drop - 0.05, 0.045, 0.045, IRON, depth - 0.05);
      }
      return K;
    },
    /* A crate, `s` wide: boards between posts, a slat across each side. */
    crate(s, x, y, z, turn = 0, col = [168, 128, 72]) {
      return K.within(at(x, y, z, turn), () => {
        const h = s * 0.94, post = as(TIMBERED, shadeOf(col, 0.80)); K.box(s - 0.05, h - 0.03, s - 0.05, as(TIMBERED, col), 0, 0.02, 0);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.box(0.075, h, 0.075, post, sx * (s / 2 - 0.035), 0, sz * (s / 2 - 0.035));
        for (const q of [0.03, h - 0.09]) for (const k of [0, 1]) for (const r of [-1, 1]) K.box(k ? 0.03 : s - 0.13, 0.075, k ? s - 0.13 : 0.03, post, k ? r * (s / 2 - 0.012) : 0, q, k ? 0 : r * (s / 2 - 0.012));
        for (const r of [-1, 1]) K.bar([-(s / 2 - 0.09), 0.10, r * (s / 2 - 0.013)], [s / 2 - 0.09, h - 0.10, r * (s / 2 - 0.013)], 0.05, post);
      });
    },
    /* A flag at its pole (x, z): its upper corner at the height y, `w` long and `h` high. In the full picture it flies as the
       wind goes; in the lighter one it is a board. */
    flag(x, y, z, w, h, col) { if (K.fine && into !== 'top') K.cloths.push([x, y, z, w, h, col]); else K.box(w, h, 0.04, col, x + w / 2 + 0.03, y - h, z); return K; },
    /* A lantern beside a door, in a town that has agreed on one at every door. */
    /* A lantern with its foot at m, `s` times as high as a hand and a half: a glass between six bars, under a cap with a ring. */
    lantern(m, s = 1) {
      const p = (g, y, col, x = 0, z = 0) => put(g.scale(s, s, s), m.clone().multiply(move(x * s, y * s, z * s)), col);
      p(new THREE.CylinderGeometry(0.058, 0.066, 0.20, 6), 0.125, 'lamp'); p(new THREE.CylinderGeometry(0.080, 0.092, 0.03, 6), 0.012, IRON); p(new THREE.ConeGeometry(0.118, 0.10, 6), 0.278, IRON); p(new THREE.CylinderGeometry(0.012, 0.012, 0.09, 5), 0.36, IRON);
      for (let i = 0; i < 6; i++) { const an = i * Math.PI / 3; p(new THREE.BoxGeometry(0.011, 0.22, 0.011), 0.13, IRON, 0.073 * Math.sin(an), 0.073 * Math.cos(an)); }
      return K;
    },
    /* The same, on an iron arm at a wall. */
    hungLamp: (side, a, c, u, y) => hung(side, y, 0.4, () => {
      const m = faceAt(side, a, c, u, y, 0.19), arm = (w, h, d, y1, z) => put(new THREE.BoxGeometry(w, h, d), m.clone().multiply(move(0, y1, z)), IRON);
      K.lantern(m); arm(0.022, 0.022, 0.24, 0.405, -0.09); arm(0.018, 0.018, 0.20, 0.33, -0.12); arm(0.075, 0.24, 0.02, 0.30, -0.18);
      return K;
    }),
    doorLamp(side, a, c, u, e2, y = 1.72) {
      if (!(e2.laws && e2.laws.lanterns)) return K;
      if (K.fine) return K.hungLamp(side, a, c, u, y);
      K.on(side, a, c, u, y + 0.36, 0.05, 0.05, IRON, 0.34); K.on(side, a, c, u, y, 0.2, 0.3, 'lamp', 0.2, 0.2); K.on(side, a, c, u, y + 0.3, 0.26, 0.05, IRON, 0.26, 0.17);
      return K;
    },
    /* A box of flowers under a window: in flower from spring to autumn, snow in it in winter. */
    flowerBox(side, a, c, u, y, w, e2, n) {
      if (keep(side, y - 0.3, 0.4) !== 1) return K;
      K.on(side, a, c, u, y - 0.3, w + 0.2, 0.17, [143, 106, 69], 0.22, 0.02);
      if (e2.white || e2.winter) return K.on(side, a, c, u, y - 0.14, w + 0.1, 0.05, SNOW, 0.18, 0.04);
      if (K.fine) { const m = Math.max(3, Math.round(w / 0.17)); for (let i = 0; i < m; i++) { const f = faceAt(side, a, c, u - w / 2 + (i + 0.5) * w / m, y - 0.16, 0.12 + 0.03 * (i % 2)).elements; posy(K, f[12], f[13], f[14], 0.27 + 0.05 * ((i * 5 + n) % 3), BLOOM[(n + (i % 3 === 1 ? 1 : 0)) % BLOOM.length], i + n % 7); } return K; }
      for (let i = 0; i < 4; i++) put(new THREE.IcosahedronGeometry(0.1, 0), faceAt(side, a, c, u - w / 2 + (i + 0.5) * w / 4, y - 0.06, 0.13), i % 2 ? [79, 148, 64] : BLOOM[(n + i) % BLOOM.length]);
      return K;
    },
    /* Moss on a roof that has stood a while: patches low on its slopes, more of them the older it is; none under snow. */
    moss(a, c, rise, over, H, z, b, e2) {
      if (!e2.look || e2.age < 10 || e2.white) return K;
      if (K.fine) { K.wore.push('roof moss'); return K; }        // (there it is part of the roof's own face: see mossOf)
      const n = numberOf(b.id + 'moss'), many = Math.min(5, 1 + Math.floor((e2.age - 10) / 8)), A0 = z ? c : a, C0 = z ? a : c, B = C0 + over, drop = rise * over / C0, tilt = Math.atan2(rise + drop, B);
      K.above(() => K.within(at(0, H, 0, z ? Math.PI / 2 : 0), () => { for (let i = 0; i < many; i++) {
        const f = ((n >>> (i * 3)) % 97) / 97, s = 0.6 + (((n >>> (i * 2 + 5)) % 31) / 31) * 0.3, along = -0.85 + 1.7 * ((f + i * 0.37) % 1), side = i % 2 ? 1 : -1;
        put(rough(new THREE.IcosahedronGeometry(0.26 + (i % 3) * 0.08, 1), 0.3, i + n % 7).scale(1.35, 0.06, 0.8), move((A0 + over) * along * 0.88, rise - (rise + drop) * s + 0.165 / Math.cos(tilt), side * B * s).multiply(tiltX(side * tilt)), i % 2 ? [92, 108, 62] : [78, 96, 56]);
      } }));
      K.wore.push('roof moss');
      return K;
    },
  };
  return K;
}

/* Walls and a ridge roof, as most of the town's buildings have them, as far as they stand. o: {a, c (half its width
   and its depth), h (how high its walls stand now), H (and when they are done), rise, wall, roof (colours), z (its
   ridge runs front to back), over, part (how much of the roof is on), rafters, frame (the colour of its timber frame,
   if it has one), gable}. */
/* A building's four walls. One that stands shut is a block. One that is looked into has walls a hand thick: all four
   up to the floor of the room that is looked at, the two behind it on up to its ceiling, the two in the way a knee
   high (set by K.finish, which knows where the doors are); what is over the ceiling is a block again, and goes with
   the roof. */
export function walls(K, a, c, h, col, y0 = 0) {
  if (!K.open) return K.box(2 * a, h, 2 * c, col, 0, y0, 0);
  const {base, ceil} = K.lv, end = y0 + h;
  if (end > ceil + 0.01) K.above(() => K.put(boxG(2 * a, end - Math.max(ceil, y0), 2 * c), at(0, Math.max(ceil, y0), 0), col));
  if (y0 < base - 0.01) K.box(2 * a, Math.min(end, base) - y0, 2 * c, col, 0, y0, 0);           // (the floors under the room: shut, as they were)
  const from = Math.max(y0, base), to = Math.min(end, ceil);
  if (to - from < 0.02) return K;
  for (const side of ['s', 'n', 'e', 'w']) K.low.push(K.open.cut[side] ? [side, a, c, col, from, Math.min(to, base + KNEE), false] : [side, a, c, col, from, to, true]);      // (built by K.finish)
  if (K.open.walk && !K.ceiled && Number.isFinite(ceil) && end >= ceil - 0.01) { K.ceiled = true; K.room(() => K.box(2 * a - 2 * TH + 0.02, 0.07, 2 * c - 2 * TH + 0.02, CEILING, 0, ceil - 0.07, 0)); }      // (0.6) walked into: boards over the room (from inside a roof's gables are open to the sky)
  return K;
}
const CEILING = [139, 106, 72];
/* Walls with an opening in the front that one looks into from the street (a forge, a shop's hatch): `w` wide, from its
   sill up to `high`, and `deep` metres of room behind it. */
function opened(K, a, c, h, col, {w, high, deep, sill = 0}) {
  const up = Math.min(h, high);
  const front = new THREE.Shape(), P = (x, y) => new THREE.Vector2(x, y); front.setFromPoints([P(-a, 0), P(a, 0), P(a, h), P(-a, h)]);      // (in one piece: no joints that a grazing light could catch)
  front.holes.push(new THREE.Path().setFromPoints([P(-w / 2, sill > 0 ? sill : 0.002), P(-w / 2, up - (h > high ? 0 : 0.002)), P(w / 2, up - (h > high ? 0 : 0.002)), P(w / 2, sill > 0 ? sill : 0.002)]));
  K.box(2 * a, h, 2 * c - deep, col, 0, 0, -deep / 2); K.put(new THREE.ExtrudeGeometry(front, {depth: deep, bevelEnabled: false}), at(0, 0, c - deep), col);
}
function shell(K, o) {
  const {a, c, h, H, rise} = o;
  K.tone = typeof o.wall === 'function' ? o.wall(0, 1, 0) : o.wall;
  if (K.fine) o = {...o, gable: asIf(PLASTER, o.gable || o.wall), wall: asIf(PLASTER, o.wall, o.part > 0.5 ? (x, y, z, nx, nz) => (Math.abs(o.z ? nz : nx) > 0.5 ? 5 : 10 - Math.max(0, H - y)) : null), frame: o.frame && asIf(TIMBERED, o.frame)};
  if (K.open && K.lv.ceil === Infinity) K.lv.ceil = H;            // (a building of one room: its ceiling is where its walls end)
  if (o.front && K.fine && !K.open) opened(K, a, c, h, o.wall, o.front); else walls(K, a, c, h, o.wall);
  if (o.frame && h > 0.3 && K.open) {                             // its timber frame, where a wall still stands to carry it
    const {base, ceil} = K.lv, cut = K.open.cut;
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const up = cut[x > 0 ? 'e' : 'w'] || cut[z > 0 ? 's' : 'n'] ? Math.min(h, base + KNEE + 0.04) : Math.min(h, ceil); K.room(() => K.box(0.24, up - base + 0.02, 0.24, o.frame, x * (a - 0.09), base, z * (c - 0.09))); }
  } else if (o.frame && h > 0.3) {
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) K.box(0.24, h + (h < H - 0.01 ? 0.12 : 0), 0.24, o.frame, x * (a - 0.09), 0, z * (c - 0.09));
    if (h >= H - 0.01) K.box(2 * a + 0.07, 0.2, 2 * c + 0.07, o.frame, 0, H - 0.2, 0);
  }
  if (K.fine && o.wall.kind === LOGS && h > 0.3 && !K.open) logEnds(K, a, c, h, o.wall);
  if (o.rafters) K.rafters(a, c, rise, H, o.z);
  if (o.part > 0) { K.roof(a, c, rise, o.roof, H, {z: o.z, over: o.over, part: o.part}); if (o.part > 0.5) K.above(() => K.gables(a, c, rise, H, o.z, o.gable || o.wall)); }
}
/* The ends of the logs where two walls of a cabin meet: every other one goes on past the corner. */
function logEnds(K, a, c, h, col) {
  const tone = shadeOf(col, 1.0), cut = [204, 168, 120];
  for (let y = 0.16, i = 0; y < h - 0.1; y += 0.32, i++) for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const along = i % 2, g = new THREE.CylinderGeometry(0.150, 0.150, 0.34, 9, 1, true), m = along ? new THREE.Matrix4().makeTranslation(sx * (a + 0.13), y, sz * (c - 0.15)).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2)) : new THREE.Matrix4().makeTranslation(sx * (a - 0.15), y, sz * (c + 0.13)).multiply(tiltX(Math.PI / 2));
    K.put(rounded(g), m, as(TIMBERED, tone));
    const end = new THREE.CircleGeometry(0.149, 9), e2 = along ? new THREE.Matrix4().makeTranslation(sx * (a + 0.30), y, sz * (c - 0.15)).multiply(new THREE.Matrix4().makeRotationY(sx * Math.PI / 2)) : new THREE.Matrix4().makeTranslation(sx * (a - 0.15), y, sz * (c + 0.30)).multiply(new THREE.Matrix4().makeRotationY(sz > 0 ? 0 : Math.PI));
    K.put(end, e2, as(TIMBERED, cut));
  }
}
/* A shop's shelves behind its hatch, and what stands on them: jars, loaves, cheeses, rolls of cloth, sacks; the more the store holds, the fuller they are. */
function shelves(K, c, goods, n) {
  const back = c - 1.0, wood = as(TIMBERED, [138, 102, 66]), many = goods ? Math.min(1, 0.35 + goods / 150) : 0, r = i => { const v = Math.sin(n * 0.017 + i * 78.233) * 43758.5453; return v - Math.floor(v); };
  K.box(3.0, 0.03, 0.98, as(BOARDS, [150, 114, 72]), 0, 0.90, c - 0.5);
  for (const y of [1.32, 1.74]) K.box(2.96, 0.04, 0.30, wood, 0, y, back + 0.16); for (const x of [-1.42, -0.48, 0.48, 1.42]) K.box(0.05, 1.22, 0.28, wood, x, 0.94, back + 0.15);
  const JAR = [[176, 104, 66], [206, 188, 150], [96, 122, 128], [148, 84, 58]], CLOTHS = [[178, 62, 56], [66, 108, 160], [222, 178, 80], [104, 140, 84]];
  for (let i = 0; i < 30; i++) {
    if (r(i) > many) continue;
    const row = i % 3, y = [0.94, 1.36, 1.78][row], x = -1.28 + (i - row) / 3 * 0.284 + 0.05 * (r(i + 40) - 0.5), z = back + 0.17, kind = Math.floor(r(i + 80) * 5);
    if (Math.abs(Math.abs(x) - 0.48) < 0.09) continue;
    if (kind < 2) { const q = 0.075 + 0.025 * r(i + 9), jar = new THREE.LatheGeometry([[0.001, 0], [0.7, 0], [1, 0.8], [0.92, 1.7], [0.55, 2.2], [0.62, 2.5], [0.001, 2.5]].map(v => new THREE.Vector2(v[0] * q, v[1] * q)), 9); jar.userData.own = true; K.put(jar, move(x, y, z), JAR[(i + n) % 4]); }
    else if (kind === 2) for (const d of [-0.06, 0.07]) K.ball(0.085, [214, 160, 88], x + d, y + 0.055, z + d * 0.6, 0.75, i, 1); else if (kind === 3) { K.cyl(0.115, 0.115, 0.085, [226, 190, 96], x, y, z, 12); K.cyl(0.10, 0.10, 0.075, [232, 204, 128], x, y + 0.085, z, 12); }
    else for (const [d, u] of [[-0.055, 0.05], [0.055, 0.05], [0, 0.145]]) K.put(new THREE.CylinderGeometry(0.052, 0.052, 0.26, 8).rotateX(Math.PI / 2), move(x + d, y + u, z), CLOTHS[(i + (u > 0.1 ? 1 : 0) + (d > 0 ? 2 : 0)) % 4]);
  }
  if (many) for (let i = 0; i < 3; i++) { const x = -1.12 + i * 0.36 + (i > 1 ? 1.3 : 0); K.ball(0.17, [204, 186, 150], x, 1.06, c - 0.42, 0.9, i + 3, 1); K.cone(0.055, 0.11, [176, 158, 124], x, 1.19, c - 0.42, 7); }
}
/* An arch of dressed stones in a wall, `R` half its width, `up` high before it begins to curve, on a sill; dark within. */
function arch(K, side, a, c, u, y, R, up, dark, tone = [176, 168, 152]) {
  const n = R > 0.45 ? 11 : 9, stone = i => as(PLASTER, shadeOf(tone, 0.88 + 0.05 * ((i * 5) % 6)));
  K.on(side, a, c, u, y, 2 * R, up, dark, 0.012); K.onto(side, a, c, u, y + up, 0.012, new THREE.CircleGeometry(R, 16, 0, Math.PI), dark);
  for (let i = 0; i < n; i++) { const an = (i + 0.5) * Math.PI / n; K.onto(side, a, c, u, y + up, 0, new THREE.BoxGeometry(Math.PI * (R + 0.08) / n * 1.02, 0.20, i === (n - 1) / 2 ? 0.16 : 0.12).translate(0, R + 0.10, 0.04).rotateZ(an - Math.PI / 2), stone(i)); }
  const rows = Math.max(1, Math.round(up / 0.33)); for (const s of [-1, 1]) for (let i = 0; i < rows; i++) K.on(side, a, c, u + s * (R + 0.10), y + i * up / rows, 0.20, up / rows - 0.012, stone(s + 3 + i), 0.10);
  K.on(side, a, c, u, y - 0.11, 2 * R + 0.56, 0.11, stone(2), 0.22);
}
/* The mouth of an oven in a wall: stones set round its arch, dark within, embers glowing low in it. */
function ovenMouth(K, side, a, c, u, y, lit) {
  arch(K, side, a, c, u, y, 0.40, 0.30, [30, 25, 22]);
  if (!lit) return;
  for (let i = 0; i < 6; i++) K.onto(side, a, c, u - 0.25 + 0.10 * i, y + 0.045, 0.05, new THREE.IcosahedronGeometry(0.05 + 0.012 * (i % 3), 0).scale(1.2, 0.8, 0.6), i % 2 ? 'fire' : as(MADE.coal, [58, 46, 42]));
  const p = faceAt(side, a, c, u + 0.04, y + 0.06, 0.07).elements; K.flame(0.20, p[12], p[13], p[14]);
}
/* A piece of cloth hung over a line that runs along z (m: its middle, at the line): it hangs in soft folds, fuller towards its foot. */
function hangs(K, m, w, h, col, seed) {
  const nx = 10, ny = 5, side = d => {
    const g = new THREE.BufferGeometry(), P = [], I = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = i / nx - 0.5, f = j / ny; P.push(d + (0.012 + 0.062 * f) * Math.sin(u * 15 + seed * 1.7) + 0.05 * f * f * Math.sin(seed * 2.3 + u * 3), -h * f - 0.02 * f * Math.cos(u * 9 + seed), w * u * (1 - 0.05 * f)); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; if (d > 0) I.push(a, a + 1, b, b, a + 1, b + 1); else I.push(a, b, a + 1, b, b + 1, a + 1); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    K.put(rounded(g), m.clone(), as(CLOTH, d > 0 ? col : shadeOf(col, 0.94)));
  };
  side(0.007); side(-0.007);
}
/* An anvil on its block. */
function anvil(K, x, y, z) {
  const iron = [92, 94, 100];
  K.cyl(0.24, 0.28, 0.50, as(TIMBERED, [122, 90, 60]), x, y, z, 12); K.box(0.26, 0.10, 0.20, iron, x, y + 0.50, z); K.box(0.15, 0.10, 0.13, iron, x, y + 0.60, z); K.box(0.46, 0.12, 0.19, iron, x, y + 0.70, z); K.put(new THREE.ConeGeometry(0.085, 0.26, 8).rotateZ(-Math.PI / 2), at(x + 0.35, y + 0.77, z), iron);
}
/* What one sees of the forge from the street: its floor, the hearth under its hood with coals that glow, the anvil on its
   block, and what hangs on the wall. (Whoever looks into it, or walks in, has the room itself: rooms.js.) */
function forge(K, a, c, lit) {
  const back = c - 2.6, stone = as(BLOCKS, [104, 98, 92]), x = -0.95, z = back + 0.52;
  K.box(3.4, 0.05, 2.6, as(BLOCKS, [112, 105, 96]), 0, 0, c - 1.3); K.box(4.0, 0.27, 0.34, as(TIMBERED, [104, 76, 50]), 0, 2.28, c - 0.10); K.box(3.4, 0.03, 2.4, as(BOARDS, [112, 84, 56]), 0, 2.27, c - 1.38);
  K.box(1.30, 0.78, 1.0, stone, x, 0.05, z); K.box(1.42, 0.09, 1.10, as(BLOCKS, [88, 83, 78]), x, 0.83, z);
  K.put(new THREE.CylinderGeometry(0.34, 0.92, 0.72, 4, 1).rotateY(Math.PI / 4).scale(0.98, 1, 0.74), at(x, 1.94, z - 0.08), stone);
  for (let i = 0; i < 11; i++) K.rock(0.085 + 0.02 * (i % 3), as(MADE.coal, [54, 44, 40]), x - 0.34 + (i % 6) * 0.135, 0.96, z - 0.14 + 0.20 * (i % 3), 0.7, i + 5);
  if (lit) { for (let i = 0; i < 7; i++) K.put(new THREE.IcosahedronGeometry(0.075, 0), at(x - 0.30 + 0.10 * i, 0.95, z - 0.06 + 0.11 * (i % 3), i), 'fire'); K.flame(0.40, x - 0.12, 0.98, z).flame(0.30, x + 0.20, 0.97, z + 0.06); }
  anvil(K, 0.62, 0.05, c - 1.05);
  K.box(1.5, 0.05, 0.05, as(TIMBERED, [110, 80, 52]), 0.75, 1.72, back + 0.05);
  for (let i = 0; i < 5; i++) { K.box(0.03, 0.42 - 0.05 * (i % 2), 0.03, IRON, 0.20 + 0.27 * i, 1.30 + 0.05 * (i % 2), back + 0.07); K.box(i % 2 ? 0.13 : 0.08, 0.07, 0.06, IRON, 0.20 + 0.27 * i, 1.26 + 0.05 * (i % 2), back + 0.07); }
  K.cyl(0.26, 0.22, 0.46, as(TIMBERED, [128, 96, 62]), -0.05, 0.05, back + 0.42, 12); K.cyl(0.215, 0.215, 0.02, [70, 98, 112], -0.05, 0.46, back + 0.42, 12);
}
/* The corners of a house of brick: dressed stones, a long one and a short one in turn. */
function quoins(K, a, c, H, floor) {
  for (let y = 0.02, i = 0; y < H - 0.12; y += 0.36, i++) {
    if (floor && y + 0.33 > floor - 0.12 && y < floor + 0.17) continue;      // (the band between two floors runs through)
    const l = i % 2 ? 0.44 : 0.26, d = i % 2 ? 0.26 : 0.44;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.box(l, 0.335, d, as(PLASTER, shadeOf([206, 196, 174], 0.90 + 0.16 * (((i * 5 + (sx + 1) * 3 + (sz + 1) * 7) % 9) / 9))), sx * (a + 0.028 - l / 2), y, sz * (c + 0.028 - d / 2));
  }
}
/* A house of beams with the walls set between them: a rail at the height of the sills, posts where no window is in the
   way, and in the gables a post, a tie and two struts. wins: {side: [[u, half its width], …]}. */
function framed(K, a, c, H, rise, z, col, wins, o = {}) {
  const {cut} = K.open || {cut: {}};
  for (const side of ['s', 'n', 'e', 'w']) {
    if (K.open && (cut[side] || K.lv.base > 0.1)) continue;
    const half = side === 's' || side === 'n' ? a : c, W = wins[side] || [], gaps = W.filter(w => w[2]).map(w => [w[0] - w[1], w[0] + w[1]]).sort((p, q) => p[0] - q[0]);
    let from = -half + 0.12;
    for (const [g0, g1] of [...gaps, [half - 0.12, half]]) { if (g0 - from > 0.1) K.on(side, a, c, (from + g0) / 2, 0.80, g0 - from, 0.13, col, 0.030); from = Math.max(from, g1); }
    for (const u of side === 's' || side === 'n' ? [-1.02, 1.02, 0, -1.55, 1.55] : [-1.75, -0.58, 0.58, 1.75]) if (Math.abs(u) < half - 0.4 && W.every(w => Math.abs(w[0] - u) > w[1] + 0.22) && !(o.brace && o.brace(side, u))) K.on(side, a, c, u, 0, 0.14, H - 0.18, col, 0.034);
  }
  if (rise > 0) K.above(() => { for (const s of [-1, 1]) {
    const side = z ? (s > 0 ? 's' : 'n') : s > 0 ? 'e' : 'w', half = z ? a : c, P = (u, y) => (z ? [u, H + y, s * (c + 0.012)] : [s * (a + 0.012), H + y, u]), at1 = y => half * (1 - y / rise);
    const tie = rise * 0.40; K.bar(P(-at1(tie) + 0.02, tie), P(at1(tie) - 0.02, tie), 0.12, col); K.bar(P(0, o.round === side ? rise * 0.62 : tie), P(0, rise - 0.10), 0.12, col);
    if (o.round !== side) for (const t of [-1, 1]) K.bar(P(t * half * 0.62, 0.03), P(t * half * 0.22, tie - 0.03), 0.11, col);
  } });
}
/* Poles, planks and a ladder round what is being built, as high as it is going to be. */
export function scaffold(K, a, c, H) {
  const A = a + 0.55, C = c + 0.55, top = H > 3.4 ? H * 0.45 : H * 0.75;
  for (const [x, z] of [[-A, -C], [A, -C], [-A, C], [A, C], [0, C], [0, -C], [A, 0], [-A, 0]]) K.cyl(0.055, 0.055, H + 2.1, LOG, x, -1.4, z, 5);
  for (const y of H > 3.4 ? [H * 0.45, H * 0.9] : [H * 0.75]) { K.box(2 * A + 0.3, 0.06, 0.45, PLANK, 0, y, C); K.box(2 * A + 0.3, 0.06, 0.45, PLANK, 0, y, -C); K.box(0.45, 0.06, 2 * C + 0.3, PLANK, A, y, 0); K.box(0.45, 0.06, 2 * C + 0.3, PLANK, -A, y, 0); }
  K.bar([-A, 0, C], [0, H * 0.75, C], 0.05, LOG); K.bar([A, 0, -C], [0, H * 0.75, -C], 0.05, LOG);
  for (const x of [A - 0.75, A - 0.3]) K.bar([x, -0.6, C + 0.75], [x, top + 0.5, C + 0.25], 0.05, LOG);      // the ladder
  if (K.fine) for (let y = 0.2; y < top + 0.3; y += 0.36) K.box(0.45, 0.03, 0.04, LOG, A - 0.525, y, C + 0.72 - 0.47 * (y + 0.6) / (top + 1.1));
}
/* A site before its walls go up: marked out with stakes and string, a flag in its founder's colour, and what has
   been brought so far lying beside it. */
export function marked(K, a, c, b, e) {
  const g = e.ground, cs = [[-a, -c], [a, -c], [a, c], [-a, c]];
  cs.forEach(([x, z], i) => { const [x1, z1] = cs[(i + 1) % 4]; K.cyl(0.05, 0.06, 1.3, [122, 90, 58], x, g(x, z) - 0.2, z, 5); K.bar([x, g(x, z) + 0.85, z], [x1, g(x1, z1) + 0.85, z1], 0.035, WHITE); });
  const y0 = g(-a, -c);
  K.cyl(0.035, 0.04, 2.9, [122, 90, 58], -a, y0, -c, 5); K.flag(-a, y0 + 2.85, -c, 0.95, 0.55, hsl(b.hue == null ? 40 : b.hue, 0.68, 0.56));
  const got = r => Math.max(0, ((e.cost || {})[r] || 0) - ((b.need || {})[r] || 0)), logs = Math.min(5, Math.ceil(got('wood') / 3)), stones = Math.min(5, Math.ceil(got('stone') / 3));
  for (let i = 0; i < logs; i++) { const x = a + 0.9 + (i >= 3 ? 0.18 : 0), z = c - 1.4 + (i % 3) * 0.4 + (i >= 3 ? 0.2 : 0); K.log(0.17, 1.7, [138, 93, 54], x, g(x, z) + (i >= 3 ? 0.3 : 0), z, 0.1 * i); }
  for (let i = 0; i < stones; i++) { const x = -a + 0.5 + (i % 3) * 0.75, z = c + 0.95 - (i >= 3 ? 0.4 : 0); K.rock(0.32 - (i >= 3 ? 0.05 : 0), i % 2 ? [150, 147, 139] : [185, 182, 173], x, g(x, z) + 0.18, z, 0.75, i + 2); }
}
/* A fence along a line on the ground: posts, and two rails from post to post. */
function fence(K, e, pts, h, col, o = {}) {
  const step = o.step || 1.5, g = e.ground, posts = [];
  for (let i = 0; i < pts.length - 1; i++) { const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / step)); for (let j = i ? 1 : 0; j <= n; j++) posts.push([x0 + (x1 - x0) * j / n, z0 + (z1 - z0) * j / n]); }
  posts.forEach(([x, z], i) => {
    K.box(o.thick || 0.1, h + 0.3, o.thick || 0.1, o.post || col, x, g(x, z) - 0.3, z);
    if (i) { const [px, pz] = posts[i - 1]; for (const y of o.rails || [h * 0.45, h * 0.88]) K.bar([px, g(px, pz) + y, pz], [x, g(x, z) + y, z], 0.06, col); }
  });
}
/* A small tree, as one stands in an orchard: its stem, and its crown where it is in leaf. */
function tree(K, x, y, z, s, leaf, seed, bare) {
  if (K.fine) {
    const t = fruitTree(), m = at(x, y - 0.05, z, seed * 1.7, s, s, s), brown = as(MADE.bark, [112, 92, 72]);
    K.put(t.wood, m, brown); K.leafy(bare ? t.bare : t.crown, m, bare ? [122, 100, 80] : shadeOf(leaf, 1.4).map(v => Math.min(255, v)));
    return;
  }
  K.cyl(0.08 * s, 0.13 * s, 1.5 * s, [107, 74, 43], x, y - 0.2, z, 5);
  if (bare) { for (let j = 0; j < 4; j++) K.bar([x, y + 1.2 * s, z], [x + Math.cos(j * 1.57 + seed) * 0.75 * s, y + 2.2 * s, z + Math.sin(j * 1.57 + seed) * 0.75 * s], 0.06 * s, [107, 74, 43]); return; }
  K.ball(1.05 * s, leaf, x, y + 2.15 * s, z, 0.85, seed, 1); K.ball(0.7 * s, shadeOf(leaf, 1.12), x - 0.3 * s, y + 2.75 * s, z + 0.2 * s, 0.85, seed + 3, 1);
}

export const WALLED = new Set(['house', 'shelter', 'store', 'workshop', 'weaver', 'smithy', 'healer', 'lodge', 'hut', 'tavern']);
const TIMBER = new Set(['shelter', 'lodge', 'hut', 'healer']);
const TRADE_SIGN = {workshop: [201, 204, 208], weaver: [79, 127, 201], smithy: [61, 61, 66], healer: [79, 143, 69], lodge: [150, 110, 70]};      // what hangs out on an iron arm, once the place has stood a while
export const GREAT = new Set(['lighthouse', 'mill', 'school', 'bathhouse']);
export const OPEN = new Set(['pen', 'garden', 'orchard', 'bench', 'cairn', 'quarry', 'meeting_place', 'lookout', 'jetty', 'bridge']);      // what stands on the ground as the ground lies, with no floor of its own
export const SCAFFOLDED = new Set([...WALLED, ...GREAT, 'shrine', 'monument', 'kiln']);
/* Wear: what the years do to a building that has walls, from the days it has stood and its own number. Damp darkens
   the foot of its walls and moss gathers there; on one in three, ivy (or a creeper, red in autumn and bare in winter)
   climbs a corner, higher every week; a timber wall gets a mended board; and a workshop that has stood a while hangs
   out a sign of what is made there. On the page only: nothing of it is kept with the world. */
export function wear(K, b, e, a, c, H) {
  if (!b.done || b.up || !e.look || !WALLED.has(b.kind)) return;
  const age = e.age, n = numberOf(b.id + 'wear'), wet = clamp((age - 3) / 30);
  if (wet > 0) {
    if (!K.open && !K.fine) K.box(2 * a + 0.05, 0.14 + 0.3 * wet, 2 * c + 0.05, mix3(K.tone, [46, 58, 34], 0.16 + 0.2 * wet));
    for (let i = 0, tufts = Math.round(6 * wet); i < tufts; i++) { const f = (((n >>> (i * 2)) % 89) / 89 + i * 0.29) % 1, cl = e.winter ? [70, 92, 58] : [84, 124, 58]; if (K.fine) { const s = 0.34 + 0.12 * (i % 3), side = i % 2 ? [a + 0.05, -c + 2 * c * f, 1, 0] : [-a + 2 * a * f, c + 0.05, 0, 1]; if (K.doors.some(d => d.side === (i % 2 ? 'e' : 's') && Math.abs(d.u - (i % 2 ? c - 2 * c * f : -a + 2 * a * f)) < d.w / 2 + 0.28)) continue; K.leafy(climber([0, 1, 2].map(j => [side[0] + side[3] * (j - 1) * 0.16, 0.10 + 0.06 * (j % 2), side[1] + side[2] * (j - 1) * 0.16, s * (0.8 + 0.2 * j), side[2], side[3]]), false, n % 97 + i), null, [cl[0] * 1.5, cl[1] * 1.5, cl[2] * 1.4]); } else if (i % 2) K.ball(0.16 + (i % 3) * 0.04, cl, a + 0.06, 0.1, -c + 2 * c * f, 0.6, i); else K.ball(0.16 + (i % 3) * 0.04, cl, -a + 2 * a * f, 0.1, c + 0.06, 0.6, i); }
    K.wore.push('damp');
  }
  if (n % 3 === 0 && age >= 6 && !(K.open && K.open.cut[(n >>> 4) % 2 === 0 ? 's' : 'e'])) {
    const creeper = (n >>> 3) % 2 === 1, top = Math.min(H * 0.92, 0.5 + (age - 6) * 0.09), front = (n >>> 4) % 2 === 0, bare = creeper && e.winter, red = creeper && e.autumn;
    const spot = (y, w) => (front ? [-a + 0.3 + w, y, c + 0.07] : [a + 0.07, y, -c + 0.3 + w]);
    for (let y = 0; y < top; y += 0.5) K.bar(spot(y, Math.sin(y * 3.4 + n % 7) * 0.09), spot(Math.min(top, y + 0.5), Math.sin((y + 0.5) * 3.4 + n % 7) * 0.09), 0.04, bare ? [106, 82, 64] : [77, 90, 50]);
    if (!bare && K.fine) {
      const at2 = [];
      for (let y = 0.1, i = 0; y <= top; y += 0.115, i++) {
        const spread = y > top * 0.5 ? 1 + (y - top * 0.5) / (top * 0.5 + 0.01) * 2.0 : 1, p = spot(y, Math.sin(i * 2.4) * 0.24 * spread + Math.sin(y * 3.4 + n % 7) * 0.09);
        at2.push([p[0], p[1], p[2], 0.30 + 0.05 * (i % 4), front ? 0 : 1, front ? 1 : 0]);
      }
      K.leafy(climber(at2, creeper, n % 89), null, red ? [230, 104, 62] : creeper ? [142, 190, 96] : [98, 138, 82]);
    }
    if (!bare && !K.fine) for (let y = 0.2, i = 0; y <= top; y += 0.26, i++) {
      const spread = y > top * 0.55 ? 1 + (y - top * 0.55) / (top * 0.45 + 0.01) * 1.6 : 1, p = spot(y, (i % 2 ? 1 : -1) * 0.13 * spread + Math.sin(y * 3.4 + n % 7) * 0.09);
      K.ball(0.15 + 0.03 * (i % 3), red ? (i % 3 ? [184, 74, 44] : [208, 112, 46]) : creeper ? (i % 2 ? [79, 138, 60] : [95, 154, 70]) : (i % 2 ? [47, 95, 50] : [62, 112, 56]), p[0], p[1], p[2], 0.8, i + n % 5);
    }
    K.wore.push(creeper ? 'creeper' : 'ivy');
  }
  if (TIMBER.has(b.kind) && age >= 15 && n % 4 === 1) { K.on('e', a, c, -1.2 + ((n >>> 6) % 5) * 0.4, 0.55 + (n % 3) * 0.2, 0.62, 0.46, K.fine ? as(BOARDS, [206, 172, 124]) : [201, 168, 120], 0.04); K.wore.push('mended'); }      // a board mended, lighter than the rest
  if (TRADE_SIGN[b.kind] && age >= 4) {
    const y = Math.min(H - 0.25, 2.45);
    K.on('s', a, c, a - 0.35, y, 0.05, 0.05, IRON, 1.05); K.on('s', a, c, a - 0.35, y - 0.72, 0.06, 0.66, [217, 185, 138], 0.74, 0.28); K.on('s', a, c, a - 0.35, y - 0.56, 0.075, 0.32, TRADE_SIGN[b.kind], 0.4, 0.45);
    K.wore.push('sign');
  }
}
/* What gathers round a home with time, and with who lives there: a woodpile (higher towards winter), a bench by the
   door, flower boxes while things are in flower, pumpkins in autumn, a snowman where a child lives, and something of
   the trade the one who lives there is known for. Which home gets what follows from its own number, the days it has
   stood and its people; nothing of it is kept with the world. */
const TRADE = {
  fish(K) { for (const x of [-0.45, 0.45]) K.cyl(0.04, 0.05, 1.9, [122, 90, 58], x, 0, 0, 5); for (let i = 0; i <= 4; i++) K.box(0.02, 1.0 - Math.abs(i - 2) * 0.16, 0.02, [235, 235, 225], -0.45 + i * 0.225, 0.9 + Math.abs(i - 2) * 0.16, 0); for (const y of [1.25, 1.6, 1.88]) K.box(0.9, 0.02, 0.02, [235, 235, 225], 0, y, 0); K.ball(0.14, [159, 180, 196], 0.45, 1.25, 0.1, 0.5, 2); },      // nets hung to dry, and a fish on a string
  smith(K) { if (K.fine) { anvil(K, 0, 0, 0); return; } K.box(0.4, 0.55, 0.36, [93, 74, 53]); K.box(0.66, 0.24, 0.26, [61, 61, 66], 0, 0.55, 0); },
  weave(K) { K.cyl(0.42, 0.34, 0.3, [160, 122, 60], 0, 0, 0, 8); [[217, 83, 79], [79, 143, 217], [227, 178, 60]].forEach((cl, i) => K.ball(0.15, cl, -0.15 + i * 0.15, 0.36, (i % 2) * 0.12 - 0.06, 1, i)); },      // a basket of yarn
  farm(K) { for (let i = 0; i < 5; i++) K.bar([(i - 2) * 0.05, 0, 0], [(i - 2) * 0.2, 1.4, (i % 2) * 0.1], 0.05, [217, 184, 74]); K.box(0.36, 0.06, 0.1, [138, 106, 42], 0, 0.6, 0); },      // a sheaf
  wood(K) { K.cyl(0.36, 0.4, 0.5, [122, 86, 54], 0, 0, 0, 8); K.bar([0.05, 0.5, 0], [0.5, 1.25, 0], 0.05, [107, 74, 43]); K.box(0.24, 0.16, 0.05, [143, 140, 133], 0.08, 0.5, 0, 0.5); },      // a chopping block, the axe in it
  stone(K) { K.box(0.62, 0.5, 0.48, [185, 182, 173]); K.rock(0.22, [150, 147, 139], 0.62, 0.1, 0.15, 0.7, 3); },      // a dressed stone
  build(K) { for (const x of [-0.5, 0.5]) { K.bar([x, 0, -0.22], [x, 0.75, 0], 0.06, [138, 106, 69]); K.bar([x, 0, 0.22], [x, 0.75, 0], 0.06, [138, 106, 69]); } K.box(1.5, 0.07, 0.3, [217, 185, 138], 0, 0.75, 0); },      // a sawhorse, a plank on it
  herd(K) { K.bar([0, 0, 0], [0.22, 1.7, 0], 0.05, [122, 90, 58], 5); K.bar([0.22, 1.7, 0], [0.42, 1.62, 0], 0.05, [122, 90, 58], 5); K.cone(0.13, 0.2, [201, 168, 74], -0.3, 0, 0.1, 6); },      // a crook and a bell
};
export function patina(K, b, e, a, c) {
  if (!b.done || (b.kind !== 'shelter' && b.kind !== 'house') || b.up) return;
  const n = e.n, age = e.age, home = e.home, g = e.ground, onto = (x, z, fn, turn = 0) => K.within(at(x, g(x, z), z, turn), fn);
  if (age >= 2 && e.green && n % 2 === 0 && !e.laws.flowers) { for (const [side, a2, c2, u, y, w] of K.wins) K.flowerBox(side, a2, c2, u, y, w, e, n + Math.round(u * 10)); K.got.push('flowers'); }
  if (age >= 1 && n % 4 !== 0) {                                // logs stacked against the wall, seen end-on
    const rows = e.more ? [[0, 1, 2, 3], [0.5, 1.5, 2.5], [1, 2]] : [[0, 1, 2], [0.5, 1.5]], last = rows[rows.length - 1];
    onto(-a - 0.72, -0.9, () => { rows.forEach((row, level) => row.forEach(i => K.log(0.19, 1.05 + (K.fine ? 0.08 * Math.sin(i * 5.1 + level * 3) : 0), level % 2 ? [150, 112, 74] : [122, 86, 54], 0, level * 0.33, i * 0.4))); if (e.white) K.box(1.1, 0.07, 0.4 * last.length, SNOW, 0, rows.length * 0.36, (last[0] + last[last.length - 1]) * 0.2); });
    K.got.push('woodpile');
  }
  if (age >= 3 && n % 3 !== 1) { onto(a - 0.55, c + 0.62, () => { K.box(1.25, 0.07, 0.36, [165, 124, 76], 0, 0.42, 0); for (const x of [-0.5, 0.5]) K.box(0.08, 0.42, 0.3, [107, 74, 43], x, 0, 0); if (e.white) K.box(1.2, 0.06, 0.32, SNOW, 0, 0.49, 0); }); K.got.push('bench'); }      // a bench by the door
  if (e.autumn && age >= 1 && (home.trade === 'farm' || n % 3 === 1)) { onto(-a + 0.5, c + 0.85, () => { for (const [x, z, r] of [[0, 0, 0.3], [0.55, 0.12, 0.23], [-0.4, 0.3, 0.2]]) { K.ball(r, [226, 129, 42], x, r * 0.8, z, 0.8, 2, 1); K.box(0.05, 0.12, 0.05, [90, 122, 58], x, r * 1.5, z); } }); K.got.push('pumpkins'); }
  if (e.winter && e.snowy && home.child) {                      // a snowman where a child lives
    onto(a + 0.95, c + 0.8, () => { K.ball(0.42, [243, 246, 250], 0, 0.36, 0, 0.9, 1, 1); K.ball(0.31, [247, 249, 252], 0, 0.95, 0, 0.9, 2, 1); K.ball(0.22, [251, 252, 254], 0, 1.4, 0, 1, 3, 1);
      K.put(new THREE.ConeGeometry(0.05, 0.22, 5), move(0, 1.4, 0.3).multiply(tiltX(Math.PI / 2)), [232, 132, 44]); for (const s of [-1, 1]) K.bar([s * 0.28, 1.0, 0], [s * 0.72, 1.3, 0.05], 0.04, [107, 74, 43]);
      K.box(0.5, 0.09, 0.5, hsl(b.hue == null ? 350 : b.hue, 0.62, 0.5), 0, 1.16, 0); });
    K.got.push('snowman');
  }
  if (home.trade && TRADE[home.trade] && age >= 1) { onto(-a - 0.75, c - 0.5, () => TRADE[home.trade](K), 0.4); K.got.push(home.trade); }
}

/* Every kind of building. b: the building as the page is told of it; e: {k (how far it is built, 0 to 1), G (a great
   work: 0 to 3, a stage each), age (days it has stood), n (its own number), look (the world has a look of its own),
   roofs, walls (the world's colours), door, trim (a town that has agreed on one colour), laws, season, green, autumn,
   winter, more, white, snowy, home: {trade, child}, hue, ground(x, z), water: [dx, dz, level] (a jetty), cost, T,
   deckAt(x, y)}. Each returns [half its width, half its depth, its height, what moves on it]. */
export const KINDS = {
  shelter(K, b, e) {
    const a = 2.4, c = 2.72, H = 2.5, rise = 2.1, k = e.k, h = H * wallsUp(k), trim = e.trim || [138, 98, 56];
    shell(K, {a, c, h, H, rise, wall: as(BOARDS, [185, 131, 82]), roof: as(TILES, aged(e.roofs[(b.x * 7 + b.y * 13) % e.roofs.length], e)), z: true, over: 0.4, part: roofOn(k), rafters: k >= 0.7 && k < 1});
    if (h > H * 0.84) {
      K.door('s', a, c, 0, 1.0, 1.95, e.door || [90, 59, 36]).stairs('s', a, c, 0, 1.5);
      K.window('e', a, c, 0.3, 1.05, 0.95, 0.85, {trim, box: true}); K.window('w', a, c, -0.3, 1.05, 0.95, 0.85, {trim, box: true}); K.window('n', a, c, 0, 1.15, 0.8, 0.75, {trim});
    }
    if (k >= 1) K.moss(a, c, rise, 0.4, H, true, b, e).doorLamp('s', a, c, 0.85, e);
    return [a, c, H + rise];
  },
  /* A house of someone's own, in its three kinds: of timber; of brick with a chimney; of two floors with a garden.
     Its door and shutters are in its builder's colour. What makes each its own comes from its number: which way its
     ridge runs, how steep its roof is, how many windows it has and where, a round window under the gable, a porch
     over the door, at which end the chimney stands, a stovepipe on a timber house. While it is being raised (b.up)
     the next kind grows over the old. */
  house(K, b, e) {
    const n = e.n, lv = b.level || 1, up = b.done && b.up ? b.up.p : -1, own = e.look;
    const ridgeX = own && n % 3 === 2, rise = own ? 1.8 + ((n >>> 2) % 5) * 0.16 : 2.1, porch = own && (n >>> 7) % 3 === 0, end = own && (n >>> 9) % 2 ? -1 : 1, pipe = own && (n >>> 10) % 3 !== 0, round = own && (n >>> 12) % 3 === 0;
    const SIDE = [[[-1.08, 1.04], [1.0, 1.04]], [[0, 1.04]], [[-1.44, 0.8], [0, 0.8], [1.44, 0.8]], [[-1.16, 1.04], [1.2, 0.8]], [[-0.76, 1.04], [1.12, 0.8]]][own ? (n >>> 4) % 5 : 0];
    const a = 2.3, c = 2.6, H1 = 2.6, H3 = 4.9, k = e.k, hue = b.hue == null ? 30 : b.hue, door = e.door || hsl(hue, 0.48, 0.38), trim = e.trim || hsl(hue, 0.55, 0.58);
    let H = lv >= 3 ? H3 : H1, part = roofOn(k), floors = lv >= 3 ? 2 : 1, rafters = k >= 0.7 && k < 1;
    if (up >= 0 && lv === 2) { H = H1 + (H3 - H1) * clamp(up / 0.7); part = clamp((up - 0.75) / 0.25); floors = up > 0.45 ? 2 : 1; rafters = up > 0.6 && part <= 0; }      // a second floor goes up: the roof is off until its walls stand
    const cut = K.open ? K.open.cut : {}, upper = !!K.open && lv >= 3 && K.open.storey === 1;
    if (K.open) K.lv = lv >= 3 ? (upper ? {base: H1, ceil: H3} : {base: 0, ceil: H1}) : {base: 0, ceil: H1};      // (looked into: its one room; of two floors, the one that was asked for)
    const h = H * wallsUp(k), frame = K.fine ? as(TIMBERED, [116, 82, 52]) : [122, 86, 54], roofC = aged(lv >= 2 ? shadeOf(e.roofs[(b.x * 7 + b.y * 13 + 1) % e.roofs.length], 0.92) : e.roofs[(b.x * 7 + b.y * 13) % e.roofs.length], e);
    shell(K, {a, c, h, H, rise, wall: lv >= 2 ? as(BRICKS, BRICK) : e.walls[(b.x * 5 + b.y * 3) % e.walls.length], roof: as(TILES, roofC), z: !ridgeX, over: 0.38, part, rafters, frame: lv === 1 ? frame : null});
    if (up >= 0 && lv === 1) K.box(2 * a + 0.1, H1 * clamp(up / 0.8), 2 * c + 0.1, as(BRICKS, BRICK));              // brick, course by course, in front of the timber
    if (lv === 1 && up < 0 && h >= H && K.fine) { if (!cut.s) K.bar([-a + 0.12, 0, c - 0.04], [-a + 0.98, H - 0.08, c - 0.04], 0.13, frame); if (!cut.n) for (const s of [-1, 1]) K.bar([s * (a - 0.12), 0, 0.04 - c], [s * (a - 0.98), H - 0.08, 0.04 - c], 0.13, frame); }      // the braces of its frame
    if (lv === 1 && up < 0 && k >= 1 && K.fine) framed(K, a, c, H, rise, !ridgeX, frame, {s: [[0, 0.68, 1], [1.42, 0.45]], n: [[0, 0.55]], e: SIDE.map(([u, wd]) => [u, wd * 0.4 + (e.door ? 0.42 : 0.12)]), w: SIDE.map(([u, wd]) => [-u, wd * 0.4 + (e.door ? 0.42 : 0.12)])}, {round: round ? (ridgeX ? 'e' : 's') : '', brace: (side, u) => (side === 's' ? u < -0.9 : side === 'n' && Math.abs(u) > 0.9)});
    if (lv >= 2 && k >= 1 && up < 0 && K.fine && !K.open) quoins(K, a, c, H, floors > 1 ? H1 : 0);
    if (h > H1 * 0.84) {
      const sh = lv >= 2 || e.door ? trim : null, w = {trim: CREAM, shutters: sh, box: true};
      K.door('s', a, c, 0, 1.0, 2.0, door, {trim: lv >= 2 ? CREAM : frame}).stairs('s', a, c, 0, 1.5);
      for (const [u, wd] of SIDE) { K.window('e', a, c, u, 1.0, wd * 0.8, 0.95, w); K.window('w', a, c, -u, 1.0, wd * 0.8, 0.95, w); }
      if (lv >= 2) for (const u of [-1.5, 1.5]) K.window('s', a, c, u, 1.0, 0.6, 0.95, {trim: CREAM, box: true}); else K.window('s', a, c, 1.42, 1.0, 0.66, 0.9, {trim: CREAM, box: true});
      K.window('n', a, c, 0, 1.0, 0.8, 0.95, {trim: CREAM, shutters: sh});
    }
    if (floors >= 2 && h > H3 * 0.93) {                           // the upper floor: a band between the floors, and windows of its own
      const w = {trim: CREAM, shutters: trim};
      if (!K.open) K.box(2 * a + 0.1, 0.26, 2 * c + 0.1, [142, 88, 70], 0, H1 - 0.1, 0);
      else if (upper) K.box(2 * a + 0.1, 0.1, 2 * c + 0.1, [142, 88, 70], 0, H1 - 0.1, 0);                         // (looked into from above: the band ends where the upper room's floor lies)
      else K.above(() => K.box(2 * a + 0.1, 0.26, 2 * c + 0.1, [142, 88, 70], 0, H1 - 0.1, 0));
      for (const [u, wd] of SIDE) { K.window('e', a, c, u, 3.45, wd * 0.8, 0.95, w); K.window('w', a, c, -u, 3.45, wd * 0.8, 0.95, w); }
      for (const u of [-1.2, 1.2]) K.window('s', a, c, u, 3.45, 0.7, 0.95, {trim: CREAM});
      K.window('n', a, c, 0, 3.45, 0.8, 0.95, w);
    }
    if (h > 2.2 && k >= 1 && porch) {                             // a little roof over the door, on two posts
      K.onto('s', a, c, 0, 2.5, 0, new THREE.BoxGeometry(1.9, 0.08, 1.02).applyMatrix4(move(0, -0.16, 0.48).multiply(tiltX(0.32))), lv >= 2 ? [142, 74, 58] : [122, 90, 58]);
      if (K.keep('s', 2.5, 0.3) === 1) for (const x of [-0.8, 0.8]) { const y = e.ground(x, c + 0.86); K.cyl(0.06, 0.06, 2.2 - y, [107, 74, 43], x, y, c + 0.86, 5); }
    }
    if (k >= 1 && part >= 1) K.moss(a, c, rise, 0.38, H, !ridgeX, b, e);
    if (k >= 1 && h > 2.2 && round && part >= 1) { const s = ridgeX ? 'e' : 's'; K.onto(s, a, c, 0, H + rise * 0.4, 0.02, new THREE.CylinderGeometry(0.4, 0.4, 0.04, 14).rotateX(Math.PI / 2), CREAM); K.onto(s, a, c, 0, H + rise * 0.4, 0.05, new THREE.CylinderGeometry(0.29, 0.29, 0.06, 14).rotateX(Math.PI / 2), 'glass'); }      // a round window under the gable
    const stack = lv >= 2 || (up > 0.8 && lv === 1), [cx, cz] = ridgeX ? [end * a * 0.55, -0.45] : [-0.45, end * c * 0.55];      // the chimney stands at one end of the ridge or the other
    if (stack && part >= 1 && k >= 1) {
      const y0 = H + rise * 0.45, top = H + rise + 0.95;
      stackUp(K, cx, y0, cz, top, 0.62, as(BRICKS, [150, 96, 78]), [122, 74, 60], 0.78, lv >= 3 ? 2 : 1, ridgeX); K.smoke.push([cx, top + (K.fine ? 0.5 : 0.3), cz, 1, 0.9, 'always']);
    } else if (lv === 1 && part >= 1 && k >= 1 && pipe) { const y0 = H + rise * 0.6; K.cyl(0.09, 0.09, 1.15, [77, 74, 72], cx, y0, cz, 6); K.cyl(0.15, 0.15, 0.07, [58, 56, 54], cx, y0 + 1.15, cz, 6); K.smoke.push([cx, y0 + 1.4, cz, 0.6, 0.88, 'home']); }      // a timber house: a stovepipe through the roof, and smoke from it while someone is up inside
    if (lv >= 3 && k >= 1) {                                      // the garden beside it: beds behind a low white fence
      const x0 = a + 0.4, x1 = a + 1.6, z0 = -c + 0.1, z1 = c - 0.3;
      K.strewn(x0, z0, x1, z1, MADE.earth, SOIL, 0.06, 4, e.white && SNOW);
      if (!e.white && K.fine) for (let i = 0; i < 3; i++) for (let j = 0; j < 7; j++) { const x = x0 + 0.22 + i * 0.38 + 0.05 * Math.sin(j * 2.3 + i), z = z0 + 0.3 + j * (z1 - z0 - 0.6) / 6; posy(K, x, e.ground(x, z) + 0.03, z, 0.40 + 0.07 * ((i * 3 + j) % 4), e.winter || e.autumn ? null : (i + j + b.x) % 4 === 3 ? trim : BLOOM[(i * 2 + b.x + (j > 3 ? 1 : 0)) % BLOOM.length], i * 7 + j, e.autumn ? [134, 122, 62] : e.winter ? [96, 98, 66] : null); }
      if (!e.white && !K.fine) for (let i = 0; i < 3; i++) for (let j = 0; j < 6; j++) { const x = x0 + 0.25 + i * 0.36, z = z0 + 0.4 + j * (z1 - z0 - 0.8) / 5; K.ball(0.13, (i + j + b.x) % 4 === 3 ? trim : [LEAF, BLOOM[0], BLOOM[1]][(i + j + b.x) % 4], x, e.ground(x, z) + 0.2, z, 0.9, i + j); }
      fence(K, e, [[x0 - 0.1, z0 - 0.1], [x1 + 0.1, z0 - 0.1], [x1 + 0.1, z1 + 0.1], [x0 - 0.1, z1 + 0.1]], 0.7, CREAM, {step: 0.5, thick: 0.07});
    }
    if (k >= 1 && h > 2.2) K.doorLamp('s', a, c, 0.85, e);
    return [a, c, H + rise + (stack && part >= 1 ? 0.95 : 0)];
  },
  store(K, b, e) {
    const a = 2.9, c = 2.9, H = 2.6, k = e.k, h = H * wallsUp(k), part = roofOn(k), stripes = [[201, 79, 67], [246, 234, 208]];
    if (K.open) K.lv = {base: 0, ceil: H};
    const boards = as(BOARDS, K.fine ? [202, 164, 96] : [210, 171, 88], K.fine && part > 0.5 ? (x, y) => 10 - Math.max(0, H - y) : null), shop = K.fine && !K.open && h > H * 0.84;
    K.tone = [210, 171, 88]; if (shop) opened(K, a, c, h, boards, {w: 3.0, high: 2.18, deep: 1.0, sill: 0.90}); else walls(K, a, c, h, boards);
    if (h > H * 0.84) {
      if (K.open) K.hole('s', a, c, 0, 3.0, 0.98, 2.18); else if (shop) shelves(K, c, k >= 1 ? Object.values(b.goods || {}).reduce((s, v) => s + v, 0) : 0, numberOf(b.id)); else K.on('s', a, c, 0, 0.98, 3.0, 1.2, [70, 52, 34], 0.04);      // the hatch over the counter (looked into: open to the street)
      K.on('s', a, c, 0, 0.88, 3.3, 0.12, [168, 121, 58], 0.55);                                                   // the counter
      K.door('e', a, c, 0.2, 1.0, 1.95, e.door || [107, 74, 43]).stairs('e', a, c, 0.2, 1.5);
      K.window('w', a, c, 0, 1.2, 0.8, 0.7, {trim: [138, 98, 56]});
    }
    if (part > 0) {
      if (!K.fine) K.box(2 * a + 0.5, 0.42 * part, 2 * c + 0.5, [168, 121, 58], 0, H, 0);
      else {
        const o = 0.42, up = 1.45 * part, tone = [150, 104, 62], beam = as(TIMBERED, [112, 80, 50]);
        K.box(2 * a + 2 * o - 0.06, 0.11, 2 * c + 2 * o - 0.06, beam, 0, H, 0); K.hip(a, c, up, as(TILES, tone, mossOf(e)), H + 0.10, o);
        for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) K.above(() => K.bar([x * (a + o), H + 0.13, z * (c + o)], [0, H + 0.13 + up, 0], 0.17, as(PLASTER, shadeOf(tone, 0.80)), 8));
        if (part >= 1) { K.above(() => { K.cyl(0.05, 0.05, 0.62, IRON, 0, H + up, 0, 6); K.ball(0.10, BRASS, 0, H + up + 0.42, 0, 1, 1); K.bar([-0.34, H + up + 0.62, 0], [0.34, H + up + 0.62, 0], 0.03, IRON); K.bar([0.18, H + up + 0.62, 0], [0.36, H + up + 0.74, 0], 0.03, IRON); K.bar([0.18, H + up + 0.62, 0], [0.36, H + up + 0.50, 0], 0.03, IRON); }); }      // a vane on its point
      }
      K.awning('s', a, c, 0, H - 0.1, 3.6, 1.15, 0.55, stripes).awning('e', a, c, 0.2, H - 0.1, 1.9, 0.9, 0.45, stripes);
    }
    if (k >= 1) {
      const full = Math.min(4, Math.ceil(Object.values(b.goods || {}).reduce((s, v) => s + v, 0) / 30));          // crates by the door: the fuller the store, the more
      [[a + 0.7, -1.4, 0], [a + 0.7, -2.15, 0], [a + 0.75, -1.75, 0.6], [-1.9, c + 0.7, 0]].slice(0, full).forEach(([x, z, y], i) => { const g = e.ground(x, z); if (K.fine) K.crate(0.62, x, g + y, z, 0.2 * i); else { K.box(0.62, 0.6, 0.62, [160, 122, 60], x, g + y, z, 0.2 * i); K.box(0.66, 0.06, 0.66, [122, 90, 42], x, g + y + 0.27, z, 0.2 * i); } });
      K.doorLamp('e', a, c, 1.05, e);
    }
    return [a, c, H + (K.fine ? 0.12 + 1.45 * Math.max(0.05, part) : 0.42)];
  },
  workshop(K, b, e) {
    const a = 2.55, c = 2.9, H = 2.9, rise = 1.6, k = e.k, h = H * wallsUp(k);
    shell(K, {a, c, h, H, rise, wall: as(BLOCKS, [143, 138, 129]), roof: as(TILES, aged([93, 101, 112], e)), z: true, over: 0.3, part: roofOn(k), rafters: k >= 0.7 && k < 1});
    if (h > H * 0.84) {
      const tone = e.door || [61, 56, 50], leaves = K.fine && !K.open; K.painted = tone.map(Math.round);
      if (!leaves) { K.on('s', a, c, 0, 0, 2.3, 2.42, [86, 82, 76], 0.05); K.on('s', a, c, 0, 0, 2.05, 2.3, tone, 0.08); }
      K.doors.push({side: 's', a, c, u: 0, w: 2.05, h: 2.3}); K.inside('s', a, c, 0, 0, 2.05, 2.3, shadeOf(e.door || [61, 56, 50], 0.9), 0.05);
      if (leaves) {                                               // two leaves of boards, a window in each
        const trim = as(TIMBERED, shadeOf(tone, 0.66));
        for (const s of [-1, 1]) {
          K.on('s', a, c, s * 1.10, 0, 0.15, 2.30, trim, 0.10); K.on('s', a, c, s * 0.512, 0, 1.01, 2.30, as(BOARDS, tone), 0.05); K.on('s', a, c, s * 0.52, 1.16, 0.66, 0.84, 'glass', 0.058);
          for (const [u, y, w1, h1] of [[0, 1.10, 0.80, 0.07], [0, 1.98, 0.80, 0.07], [-0.365, 1.17, 0.07, 0.81], [0.365, 1.17, 0.07, 0.81], [0, 1.17, 0.04, 0.81], [0, 1.55, 0.66, 0.04]]) K.on('s', a, c, s * 0.52 + u, y, w1, h1, trim, 0.085);
          for (const y of [0.30, 0.92]) K.on('s', a, c, s * 0.62, y, 0.74, 0.055, IRON, 0.066); K.on('s', a, c, s * 0.10, 1.02, 0.05, 0.16, IRON, 0.085);
        }
        K.on('s', a, c, 0, 2.30, 2.56, 0.18, trim, 0.14);
      } else K.on('s', a, c, 0, 0.05, 1.5, 1.5, 'glass', 0.1);
      K.stairs('s', a, c, 0, 2.5);                                // the wide door: a fire glows inside while someone works there at night
      K.window('e', a, c, 0.4, 1.25, 0.95, 0.9, {trim: [111, 106, 99]}); K.window('w', a, c, -0.4, 1.25, 0.95, 0.9, {trim: [111, 106, 99]});
    }
    if (k >= 1) {
      const x = -a * 0.5, z = -c * 0.35, y0 = H + rise * 0.3, top = H + rise + 1.25;                              // the chimney stands on the roof's slope
      stackUp(K, x, y0, z, top, 0.7, as(BLOCKS, [119, 114, 106]), DARKSTONE, 0.86); K.smoke.push([x, top + 0.3, z, 1, 0.92, 'work']);
      K.within(at(a + 1.0, e.ground(a + 1.0, 1.3), 1.3, Math.PI / 2), () => TRADE.build(K));
      K.doorLamp('s', a, c, 1.45, e);
    }
    K.dull = true;
    return [a, c, H + rise + 1.25];
  },
  weaver(K, b, e) {
    const a = 2.3, c = 2.65, H = 2.4, rise = 2.2, k = e.k, h = H * wallsUp(k), trim = e.trim || [138, 98, 56];
    shell(K, {a, c, h, H, rise, wall: [200, 173, 125], roof: as(THATCH, aged([203, 176, 97], e)), z: true, over: 0.6, part: roofOn(k), rafters: k >= 0.7 && k < 1});      // wattle and clay, thatched with reeds
    if (h > H * 0.84) { K.door('s', a, c, 0, 0.95, 1.9, e.door || [90, 59, 36]).stairs('s', a, c, 0, 1.4); K.window('e', a, c, 0.5, 1.0, 0.95, 0.8, {trim}); K.window('w', a, c, -0.5, 1.0, 0.95, 0.8, {trim}); }
    if (k >= 1) {                                                 // cloth on a line beside the hut, each piece dyed another colour
      const x = a + 1.15, g0 = e.ground(x, -2.2), g1 = e.ground(x, 2.2), top = Math.max(g0, g1) + 2.0;
      K.cyl(0.05, 0.06, top - g0, [122, 90, 58], x, g0, -2.2, 5); K.cyl(0.05, 0.06, top - g1, [122, 90, 58], x, g1, 2.2, 5); K.bar([x, top - 0.04, -2.2], [x, top - 0.04, 2.2], 0.03, [239, 230, 207]);
      [[217, 83, 79], [79, 143, 217], [227, 178, 60], [106, 179, 106]].forEach((cl, i) => K.fine ? hangs(K, move(x, top - 0.05, -1.55 + i * 1.03), 0.82, 1.02 + 0.09 * ((i * 3) % 4), cl, i) : K.box(0.035, 0.95, 0.78, cl, x, top - 1.0, -1.55 + i * 1.03));
      K.doorLamp('s', a, c, 0.85, e);
    }
    return [a, c, H + rise];
  },
  kiln(K, b, e) {
    const k = e.k, up = clamp((k - 0.15) / 0.75), rings = 7, top = Math.ceil(rings * up), foot = 0.8 * clamp(k / 0.15), r = f => 1.95 * Math.sqrt(Math.max(0.05, 1 - f * f * 0.92));
    K.box(4.3, foot, 4.3, as(BLOCKS, [156, 135, 118]));                                                          // a footing of stone
    if (K.fine && top > 0) K.put(rounded(new THREE.LatheGeometry(Array.from({length: top * 3 + 1}, (_, i) => new THREE.Vector2(r(i / 3 / rings), foot + i / rings)), 36)), move(0, 0, 0), as(MADE.roundBricks, [176, 100, 70]));
    else for (let i = 0; i < top; i++) K.put(new THREE.CylinderGeometry(r((i + 1) / rings), r(i / rings), 3.0 / rings, 12).translate(0, 1.5 / rings, 0), at(0, foot + 3.0 * i / rings, 0), as(BRICKS, i % 2 ? [184, 105, 75] : [165, 91, 64]));      // and on it the dome, course by course of brick
    if (top > 0) { K.cyl(r(top / rings) * 0.8, r(top / rings) * 0.8, 0.03, [58, 42, 34], 0, foot + 3.0 * top / rings, 0, 12);
      if (!K.fine) K.on('s', 1, 1.92, 0, foot, 0.95, 1.05, [46, 34, 29], 0.22, -0.1);
      else { K.on('s', 1, 1.92, 0, foot, 0.95, 0.62, [38, 28, 24], 0.22, -0.1); K.put(new THREE.CircleGeometry(0.475, 16, 0, Math.PI), at(0, foot + 0.62, 2.04), [38, 28, 24]); K.put(new THREE.CylinderGeometry(0.60, 0.60, 0.42, 20, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2), at(0, foot + 0.62, 1.80), as(PLASTER, [150, 90, 66])); for (let i = 0; i < 9; i++) { const an = (i + 0.5) * Math.PI / 9; K.put(new THREE.BoxGeometry(0.17, 0.20, 0.20), at(Math.cos(an) * 0.565, foot + 0.62 + Math.sin(an) * 0.565, 1.98).multiply(new THREE.Matrix4().makeRotationZ(an - Math.PI / 2)), as(PLASTER, i % 2 ? [190, 112, 82] : [168, 96, 70])); } for (const s2 of [-1, 1]) for (let j = 0; j < 3; j++) K.box(0.20, 0.195, 0.24, as(PLASTER, (j + (s2 > 0 ? 1 : 0)) % 2 ? [190, 112, 82] : [168, 96, 70]), s2 * 0.57, foot + j * 0.207, 1.98); } }      // still open on top; the fire mouth
    if (k >= 1) {
      if (!K.fine) K.on('s', 1, 1.92, 0, foot + 0.05, 0.62, 0.72, 'fire', 0.24, -0.09); else { for (let i = 0; i < 9; i++) K.rock(0.085, as(MADE.coal, [58, 46, 42]), -0.28 + (i % 5) * 0.14, foot + 0.05 + (i > 4 ? 0.10 : 0), 2.06 + 0.03 * (i % 3), 0.8, i + 3); K.flame(0.34, 0, foot + 0.12, 2.12).flame(0.24, -0.18, foot + 0.10, 2.12); } K.cyl(0.3, 0.42, 0.55, [120, 84, 60], 0, foot + 2.95, 0, 8); K.smoke.push([0, foot + 3.7, 0, 0.9, 0.88, 'always']);
      [[-2.6, 1.3, 0], [-2.6, 0.7, 0], [-2.6, 1.0, 0.24]].forEach(([x, z, y]) => K.box(0.7, 0.24, 0.45, [184, 105, 75], x, e.ground(x, z) + y, z));      // bricks, stacked to cool
    }
    return [2.15, 2.15, foot + 3.5];
  },
  smithy(K, b, e) {
    const a = 2.5, c = 2.9, H = 2.8, rise = 1.6, k = e.k, h = H * wallsUp(k);
    shell(K, {a, c, h, H, rise, wall: as(BLOCKS, [127, 121, 114]), roof: as(TILES, aged([68, 75, 87], e)), z: true, over: 0.3, part: roofOn(k), rafters: k >= 0.7 && k < 1, front: h > H * 0.84 && {w: 3.4, high: 2.3, deep: 2.6}});      // walls of stone
    if (h > H * 0.84) {
      if (K.open) K.hole('s', a, c, 0, 3.4, -1, 2.3); else if (K.fine) forge(K, a, c, k >= 1); else K.on('s', a, c, 0, 0, 3.4, 2.3, [44, 40, 37], 0.06);      // open to the front: the forge inside
      K.stairs('s', a, c, 0, 3.4); K.doors.push({side: 's', a, c, u: 0, w: 3.4, h: 2.3});
      if (k >= 1 && !K.open && !K.fine) { K.on('s', a, c, -0.35, 0.25, 1.3, 0.85, 'fire', 0.08); K.on('s', a, c, -0.35, 0.1, 1.6, 0.16, [70, 64, 60], 0.12); }
      K.window('e', a, c, 0.5, 1.25, 0.9, 0.9, {trim: [93, 88, 81]}); K.window('w', a, c, -0.5, 1.25, 0.9, 0.9, {trim: [93, 88, 81]});
    }
    if (k >= 1) {
      const x = -a * 0.55, z = -c * 0.45, y0 = H + rise * 0.2, top = H + rise + 2.1;                              // a big chimney
      stackUp(K, x, y0, z, top, 0.95, as(BLOCKS, [106, 100, 93]), [84, 80, 76], 1.12, 0); K.smoke.push([x, top + 0.3, z, 1.25, 0.5, 'work']);
      K.within(at(1.5, e.ground(1.5, c + 1.0), c + 1.0, 0.3), () => TRADE.smith(K));                              // the anvil before the door
      const tx = -1.6, tz = c + 0.8; K.cyl(0.42, 0.36, 0.6, [96, 78, 60], tx, e.ground(tx, tz), tz, 9); K.cyl(0.36, 0.36, 0.03, [70, 100, 120], tx, e.ground(tx, tz) + 0.56, tz, 9);      // and a tub of water to quench in
    }
    K.dull = true;
    return [a, c, H + rise + 2.1];
  },
  well(K, b, e) {
    const k = e.k, h = 1.0 * clamp(k / 0.6);
    if (K.fine) {                                               // laid round of stone, its rim wide enough to sit on, the water dark and deep in it
      const wall = (r0, r1, y0, y1, col) => K.put(rounded(new THREE.CylinderGeometry(r0, r1, y1 - y0, 36, 1, true).translate(0, (y0 + y1) / 2, 0)), move(0, 0, 0), col), ringG = (r0, r1, y, col) => K.put(new THREE.RingGeometry(r0, r1, 36).rotateX(-Math.PI / 2), move(0, y, 0), col);
      wall(1.0, 1.08, -0.6, h - 0.1, as(ROUND, [148, 144, 134])); if (h > 0.2) { wall(1.13, 1.13, h - 0.12, h + 0.02, as(ROUND, [178, 173, 160])); ringG(0.78, 1.13, h + 0.02, as(PLASTER, [186, 181, 168])); K.put(new THREE.RingGeometry(1.0, 1.13, 36).rotateX(Math.PI / 2), move(0, h - 0.12, 0), [120, 116, 108]); }
      const inner = new THREE.CylinderGeometry(0.78, 0.78, 0.9, 30, 1, true).scale(-1, 1, 1); inner.setIndex(Array.from(inner.index.array)); K.put(turnedIn(inner), move(0, h + 0.02 - 0.45, 0), as(PLASTER, [92, 90, 84])); K.put(new THREE.CircleGeometry(0.79, 30).rotateX(-Math.PI / 2), move(0, h - (k >= 1 ? 0.34 : 0.7), 0), k >= 1 ? [34, 62, 74] : [58, 54, 48]);
    } else { K.cyl(1.0, 1.08, h, as(BLOCKS, [141, 138, 130]), 0, 0, 0, 12); K.cyl(1.1, 1.1, 0.1, [185, 181, 171], 0, h - 0.06, 0, 12); K.cyl(0.78, 0.78, 0.03, k >= 1 ? [63, 127, 181] : [58, 54, 48], 0, h + 0.03, 0, 12); }
    if (k > 0.6) {
      const ph = 2.2 * clamp((k - 0.6) / 0.25);
      for (const x of [-1.2, 1.2]) K.cyl(0.08, 0.09, 1.0 + ph, [107, 74, 43], x, 0, 0, 6);
      if (k >= 0.9) {                                             // its roof, its windlass and crank, the rope and the bucket
        K.roof(1.45, 0.8, 0.7, as(TILES, [164, 80, 60]), 3.2, {over: 0.12}); K.lie(0.08, 2.4, [107, 74, 43], 0, 2.5, 0, 0, 6); K.box(0.03, 1.1, 0.03, [216, 205, 176], 0.25, 1.5, 0); K.cyl(0.2, 0.16, 0.3, [122, 90, 58], 0.25, 1.22, 0, 7);
        K.bar([1.28, 2.58, 0], [1.28, 2.58, 0.5], 0.05, IRON); K.bar([1.28, 2.58, 0.5], [1.28, 2.3, 0.5], 0.05, IRON);
      }
    }
    return [1.3, 1.3, k >= 0.9 ? 4.0 : 1.0 + 2.2 * clamp((k - 0.6) / 0.25)];
  },
  meeting_place(K, b, e) {
    const k = e.k, n = Math.round(8 * clamp(k / 0.6)), g = e.ground;
    K.posts.push([0, 0, 0.88]);                                   // (posts: what stands in the way of whoever walks there, on ground that is walked over: x, z, how wide)
    if (!K.fine) for (let i = 0; i < 7; i++) K.rock(0.2, [96, 92, 86], Math.cos(i * 0.9) * 0.72, g(0, 0) + 0.08, Math.sin(i * 0.9) * 0.72, 0.7, i);      // the stones round the fire
    else for (let i = 0; i < 10; i++) { const a = i * 0.6283 + 0.12 * Math.sin(i * 3.1), s = 0.85 + 0.25 * Math.sin(i * 2.3), x = Math.cos(a) * 0.70, z = Math.sin(a) * 0.70; K.put(cobble(i + 2, [0.20 * s, 0.15 * s, 0.155 * s]), at(x, g(x, z) + 0.07, z, -a + Math.PI / 2), as(ROCKY, i % 3 ? [98, 93, 87] : [82, 77, 72])); }
    for (let i = 0; i < n; i++) {                                 // and the stones to sit on, in a ring
      const an = i * Math.PI / 4 + 0.4, x = Math.cos(an) * 2.9, z = Math.sin(an) * 2.9, s = 0.94 + 0.12 * Math.sin(i * 2.7);
      K.posts.push([x, z, 0.40]);
      if (K.fine) K.put(cobble(i + 21, [0.46 * s, 0.30, 0.37 * s], 4), at(x, g(x, z) + 0.14, z, -an + Math.PI / 2 + 0.3 * Math.sin(i * 1.9)), as(ROCKY, i % 2 ? [176, 170, 156] : [158, 152, 140])); else K.rock(0.46, i % 2 ? [207, 200, 182] : [190, 184, 168], x, g(x, z) + 0.2, z, 0.7, i + 3);
    }
    if (k > 0.6) {
      [[-0.9, 1.6, 0.5], [1.5, -0.4, 1.9]].forEach(([x, z, t], i) => { for (const q of [-0.75, -0.25, 0.25, 0.75]) K.posts.push([x + Math.cos(t) * q, z - Math.sin(t) * q, 0.20]); if (!K.fine) K.lie(0.2, 2.2, [138, 93, 54], x, g(x, z), z, t); else for (const [shape, what] of sawn(i + 3, 0.21, 2.1, 0.70)) K.put(shape, at(x, g(x, z) + 0.15, z, t), what === 'bark' ? as(lying(t), [122, 96, 70]) : what === 'wood' ? [198, 162, 116] : [166, 124, 82]); });      // two trunks, hewn flat to sit on
      if (!K.fine) for (let i = 0; i < 3; i++) K.lie(0.07, 0.7, [60, 44, 34], 0, g(0, 0) + 0.02, 0, i * 1.05, 5);
      else for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.2, y = g(0, 0), r = 0.40 + 0.05 * Math.sin(i * 2.2); K.bar([Math.cos(a) * r, y + 0.02, Math.sin(a) * r], [-Math.cos(a) * 0.05, y + 0.42 + 0.05 * Math.sin(i * 1.7), -Math.sin(a) * 0.05], 0.085, as(MADE.ember, i % 2 ? [66, 48, 36] : [44, 35, 30]), 8); }      // the wood on the fire, leaning together
    }
    if (k >= 1) {
      const bx = -3.3, bz = -2.9, y = g(bx, bz);                  // the bell on its post
      K.cyl(0.09, 0.11, 3.0, LOG, bx, y - 0.2, bz, 6); K.bar([bx, y + 2.7, bz], [bx + 0.8, y + 2.7, bz], 0.09, LOG); if (K.fine) { K.put(new THREE.LatheGeometry([[0, 0.27], [0.10, 0.20], [0.13, 0.10], [0.185, 0], [0.205, 0], [0.198, 0.018], [0.150, 0.09], [0.128, 0.18], [0.117, 0.27], [0.095, 0.325], [0.045, 0.350], [0, 0.352]].map(q => new THREE.Vector2(Math.max(q[0], 0.0001), q[1])), 18), at(bx + 0.62, y + 2.26, bz), [176, 134, 62]); K.ball(0.035, IRON, bx + 0.62, y + 2.25, bz, 1, 1, 1); K.bar([bx + 0.62, y + 2.6, bz], [bx + 0.62, y + 2.72, bz], 0.04, IRON, 6); K.bar([bx + 0.03, y + 2.15, bz], [bx + 0.45, y + 2.68, bz], 0.07, LOG); } else K.cyl(0.12, 0.27, 0.36, BRASS, bx + 0.68, y + 2.26, bz, 8);
      if (e.laws && FLAG[e.laws.flag]) { const fx = 3.2, fz = -3.2, fy = g(fx, fz); K.flies = FLAG[e.laws.flag]; K.cyl(0.06, 0.08, 5.9, [107, 74, 43], fx, fy - 0.2, fz, 6); K.flag(fx, fy + 5.6, fz, 1.5, 0.9, FLAG[e.laws.flag]); K.ball(0.1, BRASS, fx, fy + 5.75, fz, 1, 1); }      // the town's flag, behind the fire
    }
    return [3.2, 3.2, 1.3];
  },
  /* The healer's hut: a low hut of timber under a green thatch, bunches of herbs drying under the eaves, a pot over a
     small fire by the door, and a bed of herbs. */
  healer(K, b, e) {
    const a = 2.15, c = 2.4, H = 2.4, rise = 1.9, k = e.k, h = H * wallsUp(k);
    shell(K, {a, c, h, H, rise, wall: as(LOGS, [168, 135, 90]), roof: as(THATCH, aged([111, 138, 74], e)), z: true, over: 0.45, part: roofOn(k), rafters: k >= 0.7 && k < 1});
    if (h > H * 0.84) { K.door('s', a, c, 0, 0.95, 1.9, e.door || [79, 58, 40]).stairs('s', a, c, 0, 1.4); K.window('e', a, c, 0.4, 1.0, 0.9, 0.8, {trim: [122, 90, 56]}); K.window('w', a, c, -0.4, 1.0, 0.9, 0.8, {trim: [122, 90, 56]}); }
    if (k >= 1) {
      [[-1.3, [94, 143, 62]], [-0.3, [138, 106, 168]], [0.7, [111, 154, 60]], [1.5, [94, 143, 62]]].forEach(([u, cl]) => { K.on('e', a, c, u, H - 0.5, 0.03, 0.42, [107, 74, 43], 0.03, 0.2); if (K.fine) { const f = faceAt('e', a, c, u, H - 0.36, 0.22).elements, [leaf, bloom] = posyG(Math.round(u * 3 + 9) % 9), m = at(f[12], f[13], f[14], u * 2, 0.62, 0.62, 0.62).multiply(new THREE.Matrix4().makeRotationX(Math.PI)); K.put(leaf, m, shadeOf(cl, 0.9)); if (u < 0.6 && u > -1) K.put(bloom, m, [150, 116, 178]); } else K.onto('e', a, c, u, H - 0.62, 0.22, new THREE.ConeGeometry(0.14, 0.42, 5), cl); });
      const px = 1.55, pz = c + 1.15, g = e.ground(px, pz);       // the pot over its fire, by the door
      for (const [dx, dz] of [[-0.42, -0.25], [0.42, -0.25], [0, 0.48]]) K.bar([px + dx, g, pz + dz], [px, g + 1.25, pz], 0.05, [90, 74, 58]);
      if (K.fine) {                                               // a kettle hung over it by a chain, with what cooks in it, and stones round the fire
        const kettle = new THREE.LatheGeometry([[0.0001, 0], [0.14, 0.005], [0.235, 0.07], [0.275, 0.18], [0.252, 0.30], [0.228, 0.345], [0.252, 0.375], [0.238, 0.382], [0.212, 0.345], [0.225, 0.27], [0.0001, 0.268]].map(q => new THREE.Vector2(q[0], q[1])), 18); kettle.userData.own = true; K.put(kettle, move(px, g + 0.42, pz), [66, 62, 60]);
        K.cyl(0.222, 0.222, 0.012, [138, 108, 58], px, g + 0.42 + 0.285, pz, 14); K.put(rounded(new THREE.TorusGeometry(0.225, 0.011, 5, 14, Math.PI)), move(px, g + 0.79, pz), IRON); K.box(0.018, 0.24, 0.018, IRON, px, g + 1.01, pz);
        for (let i = 0; i < 8; i++) K.rock(0.10 + 0.02 * (i % 3), [[132, 128, 120], [108, 104, 98]][i % 2], px + 0.36 * Math.cos(i * 0.785), g + 0.05, pz + 0.36 * Math.sin(i * 0.785), 0.8, i + 2);
        K.cyl(0.33, 0.35, 0.05, [52, 46, 42], px, g, pz, 12); K.bar([px - 0.2, g + 0.08, pz - 0.05], [px + 0.2, g + 0.10, pz + 0.07], 0.07, as(TIMBERED, [86, 60, 42])); K.bar([px - 0.05, g + 0.10, pz + 0.2], [px + 0.07, g + 0.12, pz - 0.2], 0.07, as(TIMBERED, [78, 54, 38]));
      } else K.ball(0.26, [61, 58, 54], px, g + 0.62, pz, 0.85, 1, 1);
      if (!e.winter) K.flame(0.3, px, g + (K.fine ? 0.09 : 0.02), pz); K.smoke.push([px, g + 0.95, pz, 0.35, 0.96, 'always']);
      const hx = -a - 1.0, hz = 0.3; K.strewn(hx - 0.75, hz - 1.05, hx + 0.75, hz + 1.05, MADE.earth, SOIL, 0.05, 3, e.white && SNOW);              // the bed of herbs
      if (!e.winter) for (let i = 0; i < 6; i++) { const x = hx - 0.3 + (i % 2) * 0.6, z = hz - 0.6 + Math.floor(i / 2) * 0.6; if (K.fine) { posy(K, x, e.ground(x, z) + 0.03, z, 0.50, [[181, 138, 216], [236, 226, 178], [120, 150, 220]][i % 3], i + 1); posy(K, x + 0.13, e.ground(x, z) + 0.03, z + 0.17, 0.36, i % 2 ? [181, 138, 216] : null, i + 4); } else { K.cone(0.13, 0.4, [79, 154, 74], x, e.ground(x, z) + 0.05, z, 5); K.ball(0.07, [181, 138, 216], x, e.ground(x, z) + 0.47, z, 1, i); } }
    }
    return [a, c, H + rise];
  },
  /* For whoever watches over the town: a small house of stone on a plinth, open towards the town, with a light in its
     niche by night, and a bowl before it in which a flame burns. */
  shrine(K, b, e) {
    const k = e.k, a = 1.1, c = 1.3, foot = 0.8 * clamp(k / 0.2), h = 2.6 * clamp((k - 0.2) / 0.5), rise = 1.4 * clamp((k - 0.75) / 0.2);
    K.box(3.7, foot, 3.9, as(BLOCKS, [165, 162, 153]));
    if (k > 0.2) K.box(2 * a, h, 2 * c, as(BLOCKS, [201, 197, 186]), 0, foot, 0);
    if (h > 1.9 && K.fine) {
      const y = foot + 0.50, z = c + 0.15, pale = [214, 209, 196]; arch(K, 's', a, c, 0, y, 0.50, 0.92, [66, 54, 44], [190, 184, 170]); K.box(1.3, 0.128, 0.42, as(PLASTER, [190, 184, 170]), 0, y - 0.12, c + 0.16);
      if (k >= 1) {
        const robe = new THREE.LatheGeometry([[0.0001, 0], [0.175, 0], [0.168, 0.05], [0.135, 0.34], [0.128, 0.56], [0.150, 0.70], [0.115, 0.79], [0.050, 0.83], [0.0001, 0.84]].map(q => new THREE.Vector2(q[0], q[1])), 14); robe.userData.own = true; K.put(robe, at(0, y, z - 0.02, 0, 1, 1, 0.8), as(PLASTER, pale));
        K.put(rounded(new THREE.IcosahedronGeometry(0.105, 2)), at(0, y + 0.92, z - 0.01, 0, 0.88, 1.12, 0.95), as(PLASTER, pale)); K.put(rounded(new THREE.SphereGeometry(0.13, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55)), at(0, y + 0.935, z - 0.03, 0, 0.95, 1.12, 1), as(PLASTER, shadeOf(pale, 0.90)));
        for (const s of [-1, 1]) K.bar([s * 0.155, y + 0.68, z], [s * 0.02, y + 0.50, z + 0.125], 0.075, as(PLASTER, shadeOf(pale, 0.97)));
        K.lantern(at(0.34, y, z + 0.06), 0.85); if (!e.white) { posy(K, -0.33, y, z + 0.05, 0.30, BLOOM[0], 2); posy(K, -0.20, y, z + 0.12, 0.24, BLOOM[1], 5); }
      }
      K.stepsUp('s', 1.85, 1.95, 0, 1.6, foot, undefined, as(BLOCKS, [165, 162, 153]));
    } else if (h > 1.9) { K.on('s', a, c, 0, foot + 0.45, 1.05, 1.65, [79, 74, 68], 0.05); if (k >= 1) K.on('s', a, c, 0, foot + 0.7, 0.3, 0.45, 'lamp', 0.08, 0.02); K.stepsUp('s', 1.85, 1.95, 0, 1.6, foot); }
    if (k >= 0.75) K.within(at(0, foot, 0), () => { K.roof(a, c, rise, as(BLOCKS, [143, 140, 132]), 2.6, {z: true, over: 0.25}); K.gables(a, c, rise, 2.6, true, as(BLOCKS, [201, 197, 186])); });
    if (k >= 1) { const z = 3.4, g = e.ground(0, z); if (K.fine) { K.box(0.82, 0.24, 0.82, as(BLOCKS, [160, 156, 146]), 0, g - 0.10, z); K.box(0.60, 0.70, 0.60, as(PLASTER, [186, 182, 170]), 0, g + 0.14, z); K.box(0.76, 0.12, 0.76, as(PLASTER, [196, 191, 178]), 0, g + 0.83, z); const bowl = new THREE.LatheGeometry([[0.0001, 0], [0.16, 0], [0.18, 0.05], [0.30, 0.11], [0.42, 0.20], [0.45, 0.235], [0.415, 0.235], [0.28, 0.15], [0.0001, 0.13]].map(q => new THREE.Vector2(q[0], q[1])), 20); bowl.userData.own = true; K.put(bowl, move(0, g + 0.95, z), [96, 82, 66]); } else { K.box(0.7, 0.95, 0.7, [179, 176, 166], 0, g, z); K.cyl(0.44, 0.3, 0.22, [111, 106, 98], 0, g + 0.95, z, 9); } K.flame(0.34, 0, g + 1.12, z); }
    return [1.85, 1.95, foot + 2.6 + 1.4];
  },
  /* The great works. Each is built in three stages: its first storey, its walls, and what makes it what it is. */
  lighthouse(K, b, e) {          // a plinth and the first ring of the tower; then the tower, white with red bands; then the gallery and the light, which goes round at night
    const G = e.G, Hf = 11, base = 1.0 * clamp(G / 0.4), top = 1.0 + 2.6 * clamp((G - 0.4) / 0.6) + 7.4 * clamp(G - 1), r = y => 1.95 - 0.5 * y / Hf, white = [241, 236, 224], red = [200, 71, 60];
    K.cyl(2.35, 2.5, base, as(K.fine ? ROUND : BLOCKS, [155, 151, 141]), 0, 0, 0, 14);
    [[1.0, 3.6, white], [3.6, 4.9, red], [4.9, 7.2, white], [7.2, 8.5, red], [8.5, Hf, white]].forEach(([y0, y1, cl]) => { if (top > y0) { const y = Math.min(y1, top); K.put(K.fine ? rounded(new THREE.CylinderGeometry(r(y), r(y0), y - y0, 44, 1, true)).translate(0, (y - y0) / 2, 0) : new THREE.CylinderGeometry(r(y), r(y0), y - y0, 14).translate(0, (y - y0) / 2, 0), at(0, y0, 0), K.fine ? as(ROUNDED, cl === red ? [178, 62, 52] : [232, 226, 212]) : cl); } });
    if (K.fine && top < Hf) K.put(new THREE.CircleGeometry(r(top), 44).rotateX(-Math.PI / 2), at(0, top, 0), [120, 112, 100]);      // (not built up yet: one looks down on its walls)
    if (G >= 0.9 && !K.fine) K.put(boxG(0.95, 1.9, 0.3), at(0, base, r(2) - 0.1), e.door || [90, 59, 36]);
    if (G >= 0.9 && K.fine) { K.tone = [232, 226, 212]; K.box(1.5, 2.35, 0.7, as(BLOCKS, [178, 172, 158]), 0, base, r(1.6) - 0.32); K.within(move(0, base, 0), () => K.door('s', 1, r(1.6) + 0.03, 0, 0.95, 1.9, e.door || [90, 59, 36], {trim: [150, 142, 126]})); K.box(1.7, 0.16, 0.9, as(PLASTER, [190, 184, 168]), 0, base + 2.35, r(1.6) - 0.32); }
    if (G >= 0.9) K.stepsUp('s', 2.5, 2.44, 0, 1.5, base, 4, K.fine ? as(BLOCKS, [168, 163, 150]) : STONE);
    if (top > 7.2 && !K.fine) K.put(boxG(0.5, 0.8, 0.3), at(0, 5.6, r(6) - 0.12), 'glass');
    if (K.fine) for (const [y, an] of [[4.0, 1.35], [5.7, 0.1], [7.6, -1.25], [9.4, 0.4]]) if (top > y + 1.1) K.within(new THREE.Matrix4().makeRotationY(an).multiply(move(0, 0, 0)), () => { const d = r(y + 0.4); K.put(boxG(0.66, 1.02, 0.22), move(0, y - 0.08, d - 0.055), as(PLASTER, [186, 180, 164])); K.put(boxG(0.44, 0.78, 0.22), move(0, y + 0.04, d - 0.04), 'glass'); K.put(boxG(0.045, 0.78, 0.03), move(0, y + 0.04, d + 0.075), [96, 72, 50]); K.put(boxG(0.44, 0.045, 0.03), move(0, y + 0.42, d + 0.075), [96, 72, 50]); K.put(boxG(0.76, 0.08, 0.30), move(0, y - 0.14, d - 0.03), as(PLASTER, [198, 192, 176])); });      // small deep windows, one higher than the other round the stair
    let moving = null;
    if (G > 2) {
      const f = clamp(G - 2), room = 1.5 * clamp((f - 0.3) / 0.4), y = Hf + 0.22;
      K.cyl(1.95, 1.95, 0.22, [93, 89, 82], 0, Hf, 0, 14);                                                       // the gallery
      if (K.fine) for (let i = 0; i < 16; i++) K.within(new THREE.Matrix4().makeRotationY(i * Math.PI / 8 + 0.2), () => { K.bar([0, Hf - 0.52, 1.44], [0, Hf - 0.02, 1.86], 0.11, as(PLASTER, [186, 180, 164])); K.box(0.12, 0.10, 0.46, as(PLASTER, [186, 180, 164]), 0, Hf - 0.10, 1.66); });      // … on its brackets
      for (let i = 0; i < 10; i++) { const an = i * 0.6283; K.cyl(0.035, 0.035, 0.85, IRON, Math.cos(an) * 1.82, y, Math.sin(an) * 1.82, 4); if (K.fine) K.bar([Math.cos(an) * 1.82, y + 0.85, Math.sin(an) * 1.82], [Math.cos(an + 0.6283) * 1.82, y + 0.85, Math.sin(an + 0.6283) * 1.82], 0.04, IRON); }
      if (room > 0) { K.put(new THREE.CylinderGeometry(1.0, 1.0, room, 10).translate(0, room / 2, 0), at(0, y, 0), G >= 3 ? 'lamp' : 'glass'); for (let i = 0; i < 5; i++) K.cyl(0.04, 0.04, room, [74, 68, 60], Math.cos(i * 1.2566) * 1.03, y, Math.sin(i * 1.2566) * 1.03, 4); }      // the room of the light
      if (f > 0.8) { K.cone(1.4, 1.2, [162, 58, 49], 0, y + 1.5, 0, 10); K.cyl(0.04, 0.04, 0.6, IRON, 0, y + 2.7, 0, 4); K.ball(0.1, BRASS, 0, y + 3.3, 0, 1, 1); }
      if (G >= 3) moving = {beam: [0, y + 0.75, 0]};
    }
    K.nightLit = G >= 3;
    return [2.5, 2.5, G > 2.8 ? Hf + 3.6 : G > 2 ? Hf + 0.3 + 1.5 * clamp((G - 2.3) / 0.4) : Math.max(base, top), moving];
  },
  mill(K, b, e) {                // the ground floor of stone, with the oven; then a storey of timber and the roof; then the sails, which turn, a chimney, and bread on a board by the door
    const G = e.G, a = 2.3, c = 2.5, H1 = 2.6, H2 = 5.4, rise = 2.3, h1 = H1 * clamp(G / 0.8), h2 = (H2 - H1) * clamp((G - 1) / 0.6), part = clamp((G - 1.6) / 0.4), trim = e.trim || [138, 98, 56];
    if (K.open) K.lv = {base: 0, ceil: H1 - 0.09};                // (looked into: its ground floor, with the stones and the oven)
    K.tone = [170, 165, 154]; walls(K, a, c, h1, as(BLOCKS, [170, 165, 154]));
    if (G <= 1 && h1 > 1) for (let i = 0; i < 5; i++) K.box(2 * a + 0.2, 0.14, 0.16, [122, 86, 54], 0, h1, -c + 0.3 + i * (2 * c - 0.6) / 4);      // the beams the next floor will lie on
    if (h1 > 1.9) {
      K.door('s', a, c, 0, 1.0, 1.95, e.door || [90, 59, 36]).stairs('s', a, c, 0, 1.5);
      if (K.fine) ovenMouth(K, 'e', a, c, -0.8, 0.72, G >= 3); else { K.on('e', a, c, -0.8, 0.6, 1.25, 0.95, [61, 56, 50], 0.08); if (G >= 3) K.on('e', a, c, -0.8, 0.68, 0.9, 0.62, 'fire', 0.1); }      // the mouth of the oven
    }
    if (G > 1) { walls(K, a, c, h2, as(BOARDS, [196, 154, 98]), H1); K.box(2 * a + 0.1, 0.18, 2 * c + 0.1, [122, 86, 54], 0, H1 - 0.09, 0); }
    if (h2 > 1.7) { K.window('e', a, c, 0.7, H1 + 0.75, 0.9, 0.9, {trim}); K.window('w', a, c, -0.7, H1 + 0.75, 0.9, 0.9, {trim}); K.window('n', a, c, 0, H1 + 0.75, 0.9, 0.9, {trim}); }
    if (G > 1.5 && part <= 0) K.rafters(a, c, rise, H2, true);
    if (part > 0) { K.roof(a, c, rise, as(TILES, aged([138, 90, 60], e)), H2, {z: true, over: 0.35, part}); if (part > 0.5) K.gables(a, c, rise, H2, true, as(BOARDS, [196, 154, 98])); }
    let moving = null;
    if (G > 2) { const f = clamp(G - 2), y = H2 + 0.55; K.bar([0, y, c - 0.3], [0, y, c + 0.85], 0.22, [93, 74, 53], 7); moving = {sails: [0, y, c + 0.8], grow: Math.max(0.05, clamp(f / 0.6)), cloth: f > 0.5, turns: G >= 3, top: true}; }      // the shaft out of the gable
    if (G >= 3) {
      const x = -a * 0.5, z = -c * 0.45, y0 = H2 + rise * 0.3, top = H2 + rise + 1.1;                             // the bakery's chimney, with its smoke
      stackUp(K, x, y0, z, top, 0.6, as(BLOCKS, [143, 138, 129]), DARKSTONE, 0.74); K.smoke.push([x, top + 0.3, z, 1, 0.92, 'always']);
      const bx = 1.6, bz = c + 0.75, g = e.ground(bx, bz);        // what came out of the oven, on a board by the door
      K.box(1.1, 0.06, 0.42, [138, 98, 56], bx, g + 0.8, bz); for (const dx of [-0.45, 0.45]) K.box(0.07, 0.8, 0.3, [107, 74, 43], bx + dx, g, bz); for (const dx of [-0.32, 0, 0.32]) K.ball(0.14, [217, 164, 90], bx + dx, g + 0.93, bz, 0.6, 2, 1);
    }
    return [a, c, G > 2 ? H2 + 0.55 + 4.3 * clamp((G - 2) / 0.6) : G > 1 ? H1 + h2 + rise * part : h1, moving];
  },
  school(K, b, e) {              // its floor and low walls; then the walls, a row of windows and the roof; then the bell in its little tower, and a board by the door
    const G = e.G, a = 2.5, c = 3.1, H = 3.0, rise = 1.9, h = 1.0 * clamp(G / 0.8) + (H - 1.0) * clamp((G - 1) / 0.6), part = clamp((G - 1.6) / 0.4), trim = e.trim || [246, 234, 208], roofC = aged([95, 127, 143], e);
    if (G <= 1) { K.tone = [216, 199, 160]; K.box(2 * a - 0.04, 0.14, 2 * c - 0.04, as(BOARDS, [160, 128, 92])); for (const s of [-1, 1]) { K.box(2 * a, h, 0.3, [216, 199, 160], 0, 0, s * (c - 0.15)); K.box(0.3, h, 2 * c, [216, 199, 160], s * (a - 0.15), 0, 0); } }      // its floor, and its walls as far as they stand
    else shell(K, {a, c, h, H, rise, wall: [216, 199, 160], roof: as(TILES, roofC), z: true, over: 0.35, part, rafters: G > 1.5 && part <= 0});
    if (h > 2.2) {
      K.door('s', a, c, 0, 1.2, 2.1, e.door || [93, 63, 110], {trim}).stairs('s', a, c, 0, 1.9);
      for (const u of [-1.9, 0, 1.9]) { K.window('e', a, c, u, 1.05, 0.95, 1.1, {trim}); K.window('w', a, c, u, 1.05, 0.95, 1.1, {trim}); }
      for (const u of [-1.1, 1.1]) K.window('n', a, c, u, 1.05, 0.85, 1.1, {trim});
    }
    if (G > 2) {                                                  // the bell tower, on the ridge
      const f = clamp(G - 2), th = 1.6 * clamp(f / 0.6), z = c * 0.5, y0 = H + rise - 0.2;
      for (const [x, dz] of [[-0.42, -0.42], [0.42, -0.42], [-0.42, 0.42], [0.42, 0.42]]) K.box(0.11, th + 0.6, 0.11, [138, 106, 69], x, y0 - 0.6, z + dz);
      if (f > 0.6) { K.hip(0.56, 0.56, 0.95, as(TILES, shadeOf(roofC, 0.85)), y0 + th, 0.14, 0, z); K.cyl(0.13, 0.3, 0.42, BRASS, 0, y0 + th - 0.62, z, 8); K.box(0.9, 0.08, 0.08, [107, 74, 43], 0, y0 + th - 0.2, z); }
    }
    if (G >= 3) {                                                 // the board by the door, with what was written on it today
      const x = 1.95, z = c + 1.2, g = e.ground(x, z);
      for (const dx of [-0.42, 0.42]) K.bar([x + dx, g, z + 0.2], [x + dx * 0.8, g + 1.55, z], 0.06, [107, 74, 43]);
      K.put(boxG(1.05, 0.75, 0.05), at(x, g + 0.75, z + 0.06).multiply(tiltX(-0.12)), [58, 74, 66]); if (K.fine) for (const [dy, w] of [[0.5, 0.6], [0.3, 0.75]]) K.put(boxG(w, 0.035, 0.02), at(x - 0.1, g + 0.75 + dy, z + 0.1 - dy * 0.12), WHITE);
    }
    return [a, c, G > 2.6 ? H + rise + 2.5 : G > 1 ? h + rise * part : h];
  },
  bathhouse(K, b, e) {           // out at the hot spring: a basin of stone; then pillars round it; then the roof, with steam drifting out from under it
    const G = e.G, a = 2.4, c = 2.9, rim = 0.7 * clamp(G / 0.5), ph = 2.2 * clamp((G - 1) / 0.8), part = clamp((G - 2) / 0.7);
    K.tone = [181, 177, 166]; K.box(2 * a, rim, 2 * c, as(BLOCKS, [181, 177, 166]));
    if (G > 0.5) { K.box(2 * a - 0.9, 0.05, 2 * c - 0.9, G >= 1 ? [87, 179, 192] : [111, 106, 98], 0, rim - 0.03, 0); K.stepsUp('s', a, c, 0, 1.7, rim); }      // the warm water in it; the steps up to its rim
    if (ph > 0) for (const [x, z] of [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]]) K.cyl(0.16, 0.2, ph, [220, 215, 202], x * (a - 0.24), rim, z * (c - 0.24), 8);
    if (part > 0) {
      const y = rim + 2.2;
      for (const s of [-1, 1]) { K.box(0.22, 0.2, 2 * c, [150, 120, 90], s * (a - 0.24), y - 0.2, 0); K.box(2 * a, 0.2, 0.22, [150, 120, 90], 0, y - 0.2, s * (c - 0.24)); }
      K.roof(a, c, 1.2, as(TILES, aged([143, 111, 90], e)), y, {z: true, over: 0.4, part}); if (part > 0.5) K.gables(a, c, 1.2, y, true, as(BOARDS, [176, 150, 120]));
    }
    if (G >= 3) { K.smoke.push([0, rim + 0.5, 0.6, 0.75, 0.97, 'always'], [0.4, rim + 0.5, -0.9, 0.75, 0.97, 'always']); if (K.fine) K.lantern(at(a - 0.24, rim + 1.55, c - 0.02)); else K.put(boxG(0.2, 0.3, 0.2), at(a - 0.24, rim + 1.55, c - 0.02), 'lamp'); }
    return [a, c, G > 2 ? rim + 2.2 + 1.3 * part : rim + ph];
  },
  monument(K, b, e) {
    const k = e.k, foot = 0.95 * clamp(k / 0.25), shaft = 5.1 * clamp((k - 0.25) / 0.65);
    K.box(3.2, foot, 3.2, as(BLOCKS, [165, 162, 153]));
    if (k > 0.25) K.box(1.45, shaft, 1.45, K.fine ? as(PLASTER, [197, 194, 184]) : [197, 194, 184], 0, foot, 0);
    if (K.fine && k > 0.3) { K.box(1.85, 0.34, 1.85, as(PLASTER, [186, 182, 170]), 0, foot, 0); if (k >= 0.9) K.box(1.62, 0.16, 1.62, as(PLASTER, [206, 203, 192]), 0, foot + shaft - 0.10, 0); }
    if (k >= 0.9) K.cone(1.02, 1.3, K.fine ? as(PLASTER, [210, 207, 197]) : [214, 211, 201], 0, foot + shaft, 0, 4, Math.PI / 4);
    if (k >= 1) { K.on('s', 0.725, 0.725, 0, foot + 0.7, 1.0, 1.7, [150, 146, 138], 0.05); if (K.fine) for (let i = 0; i < 5; i++) K.on('s', 0.725, 0.725, 0, foot + 2.1 - i * 0.26, 0.7 - (i === 4 ? 0.3 : 0), 0.05, [110, 106, 100], 0.065); }      // the slab its words are carved into
    return [1.6, 1.6, foot + shaft + (k >= 0.9 ? 1.3 : 0)];
  },
  /* A pen: a fence of posts and two rails round a patch of trodden straw, a gate in the side that faces the town, a
     lean-to for bad weather and a trough. Its sheep stand in it. */
  pen(K, b, e) {
    const a = 3.2, c = 3.2, k = e.k, g = e.ground, posts = 1.2 * clamp(k / 0.45), rails = clamp((k - 0.35) / 0.55), wood = [138, 102, 66], pale = [166, 124, 80];
    K.strewn(-a, -c, a, c, MADE.straw, K.fine ? [198, 168, 100] : [206, 178, 112], 0.05, 5, e.white && SNOW);
    const side = (x0, z0, x1, z1, gate) => {
      for (let i = 0; i <= 4; i++) { const x = x0 + (x1 - x0) * i / 4, z = z0 + (z1 - z0) * i / 4; K.cyl(0.07, 0.08, posts + 0.3, wood, x, g(x, z) - 0.3, z, 5); }
      for (let i = 0; i < 4; i++) {                                // the rails go on from one end of a side to the other
        const f0 = i / 4, f1 = Math.min((i + 1) / 4, rails);
        if ((gate && i === 2) || f1 <= f0) continue;
        const A = [x0 + (x1 - x0) * f0, z0 + (z1 - z0) * f0], B = [x0 + (x1 - x0) * f1, z0 + (z1 - z0) * f1];
        for (const y of [0.45, 0.95]) K.bar([A[0], g(A[0], A[1]) + y, A[1]], [B[0], g(B[0], B[1]) + y, B[1]], 0.07, pale);
      }
    };
    side(-a, -c, a, -c); side(-a, -c, -a, c); side(a, -c, a, c); side(-a, c, a, c, true);
    if (rails > 0.9) { const y = g(0, c); for (const dy of [0.45, 0.95]) K.bar([0, y + dy, c], [0.5, y + dy, c + 1.5], 0.07, pale); K.cyl(0.06, 0.06, 1.1, wood, 0.5, y, c + 1.5, 5); }      // the gate stands open
    if (k >= 0.8) {                                               // the lean-to in the far corner, and the trough
      const lx = -1.6, lz = -1.75, y = g(lx, lz);
      for (const [dx, dz, hh] of [[-1.05, -0.8, 1.95], [1.05, -0.8, 1.95], [-1.05, 0.9, 1.5], [1.05, 0.9, 1.5]]) K.cyl(0.07, 0.07, hh + 0.2, wood, lx + dx, y - 0.2, lz + dz, 5);
      K.put(new THREE.BoxGeometry(2.6, 0.08, 2.2), move(lx, y + 1.78, lz + 0.05).multiply(tiltX(0.26)), as(BOARDS, [154, 122, 74]));
      const tx = 1.9, tz = -2.2, ty = g(tx, tz); K.box(1.45, 0.42, 0.6, [122, 90, 58], tx, ty, tz); K.box(1.25, K.fine ? 0.012 : 0.04, 0.42, K.fine ? [74, 104, 116] : [106, 166, 208], tx, ty + (K.fine ? 0.415 : 0.4), tz);
    }
    return [a, c, 1.6];
  },
  garden(K, b, e) {
    const k = e.k, g = e.ground, green = e.season !== 'winter';
    [[-2.4, -2.1, -0.3, 2.1, [[232, 90, 122], [242, 201, 76]]], [0.3, -2.1, 2.4, -0.2, [[155, 111, 212], [246, 242, 232]]], [0.3, 0.3, 2.4, 2.1, [[79, 154, 74], [232, 131, 58]]]].forEach(([x0, z0, x1, z1, cols], i) => {
      if (k < i * 0.25) return;
      K.strewn(x0, z0, x1, z1, MADE.earth, SOIL, 0.06, 4, e.white && SNOW);
      if (green && k >= 0.7 && K.fine && !e.white) { const nx = Math.round((x1 - x0) / 0.46), nz = Math.round((z1 - z0) / 0.46); for (let p = 0; p < nx; p++) for (let q = 0; q < nz; q++) { const w = Math.sin(p * 12.7 + q * 4.1 + i) * 0.09, x = x0 + (p + 0.5) * (x1 - x0) / nx + w, z = z0 + (q + 0.5) * (z1 - z0) / nz - w; posy(K, x, g(x, z) + 0.04, z, 0.42 + 0.10 * ((p * 3 + q) % 4) / 3, e.autumn && (p + q) % 3 ? null : cols[(p + (q >> 1)) % 2], p * 5 + q + i, e.autumn ? [128, 122, 62] : null); } }
      if (green && k >= 0.7 && !K.fine) for (let j = 0; j < 6; j++) { const x = x0 + (x1 - x0) * ((j % 3) + 0.5) / 3, z = z0 + (z1 - z0) * ((j >> 1) % 2 ? 0.7 : 0.3); K.box(0.04, 0.34, 0.04, [59, 125, 60], x, g(x, z), z); K.ball(0.14, cols[j % 2], x, g(x, z) + 0.4, z, 0.9, j); }
    });
    if (k >= 0.5) fence(K, e, [[-0.6, 2.7], [-3.0, 2.7], [-3.0, -2.7], [3.0, -2.7], [3.0, 2.7], [0.6, 2.7]], 0.6, [138, 106, 69], {step: 1.2});
    return [3.0, 2.7, 0.9];
  },
  orchard(K, b, e) {             // it bears where it has fruit, and is bare in winter
    const k = e.k, g = e.ground, bare = e.season === 'winter', fruit = ((b.goods || {}).food || 0) > 0 && !bare;
    const leaf = K.fine ? (e.season === 'autumn' ? [178, 128, 58] : e.season === 'spring' ? [124, 156, 72] : [98, 134, 58]) : e.season === 'autumn' ? [176, 138, 44] : e.season === 'spring' ? [90, 164, 87] : [63, 138, 69];
    [[-1.9, -1.8], [1.0, -1.9], [-1.8, 1.1], [1.3, 1.3]].forEach(([x, z], i) => {
      const grow = clamp((k - i * 0.12) / 0.5), y = g(x, z); K.posts.push([x, z, 0.06 + 0.10 * grow]);
      if (grow <= 0) { K.cyl(0.04, 0.05, 0.7, [122, 90, 58], x, y, z, 5); return; }                              // a stake where a tree will go
      tree(K, x, y, z, 0.45 + 0.6 * grow, leaf, i + 3, bare);
      if (grow < 1 || bare) { if (bare && e.white && grow >= 1) K.ball(0.3, SNOW, x, y + 2.3, z, 0.4, i); return; }
      if (K.fine) {                                               // blossom and fruit, where they hang on the tree
        const s = 0.45 + 0.6 * grow, m = at(x, y - 0.05, z, (i + 3) * 1.7, s, s, s), v = new THREE.Vector3(), hang = fruitTree().fruit;
        if (e.season === 'spring') for (const [i2, p] of hang.concat(hang.map(([a, b2, c]) => [-a * 0.8, b2 + 0.34, c * 0.7])).entries()) { v.set(...p).applyMatrix4(m); K.ball(0.075, i2 % 3 ? [250, 214, 224] : [255, 240, 242], v.x, v.y, v.z, 0.8, i2); }
        else if (fruit) for (const p of hang) { v.set(...p).applyMatrix4(m); K.ball(0.062, e.season === 'autumn' ? [214, 120, 44] : [186, 44, 58], v.x, v.y - 0.05, v.z, 1, i, 1); }
        return;
      }
      if (e.season === 'spring') for (let j = 0; j < 6; j++) K.ball(0.1, [246, 196, 212], x + Math.cos(j * 1.1 + i) * 0.95, y + 2.0 + (j % 3) * 0.32, z + Math.sin(j * 1.1 + i) * 0.95, 1, j);      // in blossom
      if (fruit) for (let j = 0; j < 6; j++) K.ball(0.1, e.season === 'autumn' ? [217, 130, 43] : [194, 47, 75], x + Math.cos(j * 1.1 + i) * 0.98, y + 1.85 + (j % 3) * 0.32, z + Math.sin(j * 1.1 + i) * 0.98, 1, j);
    });
    return [3.3, 3.3, 3.6];
  },
  lookout(K, b, e) {
    const k = e.k, Hf = 7.0, H = Hf * clamp(k / 0.8), g = e.ground, w = y => 1.3 - 0.26 * y / Hf, wood = [122, 86, 54], brace = [138, 98, 64];
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) K.bar([sx * 1.3, g(sx * 1.3, sz * 1.3) - 0.3, sz * 1.3], [sx * w(H), H, sz * w(H)], 0.17, wood, 6);
    for (let y = 1.2; y < H - 1.2; y += 1.9) { K.bar([-w(y), y, w(y)], [w(y + 1), y + 1, w(y + 1)], 0.07, brace); K.bar([w(y), y, -w(y)], [w(y + 1), y + 1, w(y + 1)], 0.07, brace); K.bar([-w(y), y, -w(y)], [w(y + 1), y + 1, -w(y + 1)], 0.07, brace); K.bar([-w(y), y, w(y)], [-w(y + 1), y + 1, -w(y + 1)], 0.07, brace); }
    if (H > 1) { for (const x of [-0.25, 0.25]) K.bar([x, g(x, 1.6) - 0.1, 1.62], [x, H, w(H) + 0.1], 0.06, [160, 122, 74]); for (let y = 0.4; y < H - 0.1; y += 0.4) K.box(0.5, 0.04, 0.05, [160, 122, 74], 0, y, 1.6 - 0.36 * y / Hf); }      // the ladder
    if (k >= 0.8) {
      K.box(3.2, 0.16, 3.2, as(BOARDS, [143, 98, 56]), 0, H, 0);                                                 // the platform, with a rail
      for (const [x, z] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) K.box(0.1, k >= 0.95 ? 2.1 : 1.0, 0.1, wood, x, H + 0.16, z);
      for (const y of [0.55, 1.0]) { K.box(3.0, 0.07, 0.07, wood, 0, H + 0.16 + y, -1.5); K.box(0.07, 0.07, 3.0, wood, 1.5, H + 0.16 + y, 0); K.box(0.07, 0.07, 3.0, wood, -1.5, H + 0.16 + y, 0); for (const x of [-1.0, 1.0]) K.box(1.0, 0.07, 0.07, wood, x, H + 0.16 + y, 1.5); }
      if (k >= 0.95) K.hip(1.5, 1.5, 1.1, as(TILES, aged(e.roofs[0], e)), H + 2.26, 0.35);
    }
    return [1.7, 1.7, k >= 0.95 ? Hf + 3.4 : H + 1.2];
  },
  bench(K, b, e) {
    const k = e.k, wood = [143, 98, 56], g = e.ground(0, 0);
    if (k < 0.3) { K.lie(0.1, 1.9, [122, 90, 58], 0, g, 0); return [1.1, 0.5, 0.4]; }
    for (const x of [-0.8, 0.8]) { K.box(0.1, 0.45, 0.1, [107, 74, 43], x, g, 0.17); K.box(0.1, 0.45 + 0.6 * clamp((k - 0.5) / 0.4), 0.1, [107, 74, 43], x, g, -0.215); }
    K.box(2.0, 0.08, 0.5, wood, 0, g + 0.45, 0);
    if (k >= 0.8) for (const y of [0.68, 0.9]) K.box(2.0, 0.16, 0.06, shadeOf(wood, 0.88), 0, g + y, -0.2);
    if (e.white && k >= 1) K.box(1.9, 0.06, 0.44, SNOW, 0, g + 0.53, 0);
    return [1.1, 0.5, 1.15];
  },
  hut(K, b, e) {
    const a = 1.85, c = 2.15, H = 2.2, rise = 1.5, k = e.k, h = H * wallsUp(k);
    shell(K, {a, c, h, H, rise, wall: as(LOGS, [138, 98, 64]), roof: as(THATCH, aged([95, 122, 70], e)), z: true, over: 0.45, part: roofOn(k), rafters: k >= 0.7 && k < 1});      // a roof of turf and moss
    if (h > H * 0.84) { K.door('s', a, c, 0, 0.85, 1.7, [77, 54, 34]).stairs('s', a, c, 0, 1.3); K.window('e', a, c, 0.3, 0.95, 0.7, 0.65, {trim: [96, 68, 44]}); }
    if (k >= 1) K.smoke.push([-0.5, H + rise + 0.2, -0.3, 0.5, 0.9, 'always']);
    K.nightLit = true;
    return [a, c, H + rise];
  },
  cairn(K, b, e) {
    const layers = [[0.9, 0], [0.76, 0.42], [0.62, 0.84], [0.5, 1.24], [0.38, 1.6], [0.25, 1.92]], n = Math.ceil(layers.length * clamp(e.k)), g = e.ground(0, 0);
    layers.slice(0, n).forEach(([r, y], i) => { for (let j = 0; j < 3; j++) K.rock(r * 0.62, [[154, 150, 140], [170, 166, 156], [140, 136, 127]][(i + j) % 3], Math.cos(j * 2.09 + i) * r * 0.45, g + y + 0.22, Math.sin(j * 2.09 + i) * r * 0.45, 0.6, i * 3 + j); });
    if (e.k >= 1 && !e.white) [[-1.05, 0.3, BLOOM[0]], [-0.7, 0.9, BLOOM[1]], [1.0, 0.5, WHITE]].forEach(([x, z, cl], i) => { if (K.fine) { posy(K, x, e.ground(x, z), z, 0.36, cl, i + 2); posy(K, x + 0.16, e.ground(x + 0.16, z + 0.1), z + 0.1, 0.30, cl, i + 5); return; } K.box(0.03, 0.22, 0.03, [59, 125, 60], x, e.ground(x, z), z); K.ball(0.09, cl, x, e.ground(x, z) + 0.26, z, 1, i); });      // flowers laid at its foot
    if (e.white && n) K.ball(0.3, SNOW, 0, g + layers[n - 1][1] + 0.45, 0, 0.35, 2);
    return [1.0, 1.0, 2.4];
  },
  tavern(K, b, e) {
    const a = 2.7, c = 3.35, H = 4.9, rise = 2.3, k = e.k, h = H * wallsUp(k), frame = [107, 74, 43], w = {trim: CREAM};
    if (K.open) K.lv = {base: 0, ceil: 2.38};                     // (looked into: the room downstairs, where the town sits together)
    shell(K, {a, c, h, H, rise, wall: e.look ? e.walls[(b.x * 3 + b.y * 5) % e.walls.length] : [196, 154, 98], roof: as(TILES, aged(shadeOf(e.roofs[(b.x * 7 + b.y * 13 + 2) % e.roofs.length], 0.95), e)), z: true, over: 0.45, part: roofOn(k), rafters: k >= 0.7 && k < 1, frame});
    if (h > 2.3) {
      K.box(2 * a + 0.08, 0.2, 2 * c + 0.08, frame, 0, 2.38, 0);                                                 // the beam between its floors
      K.door('s', a, c, 0, 1.35, 2.1, [90, 61, 36], {trim: frame}).stairs('s', a, c, 0, 2.0);                   // the door, wide
      for (const u of [-2.1, 0, 2.1]) for (const s of ['e', 'w']) { K.window(s, a, c, u, 0.95, 0.95, 1.0, w); if (h > 4.4) K.window(s, a, c, u, 3.25, 0.95, 1.0, w); }
      for (const u of [-1.75, 1.75]) K.window('s', a, c, u, 0.95, 0.7, 1.0, w);
      if (h > 4.4) for (const u of [-1.6, 0, 1.6]) K.window('s', a, c, u, 3.25, 0.75, 1.0, w);
      for (const u of [-1.2, 1.2]) { K.window('n', a, c, u, 0.95, 0.8, 1.0, w); if (h > 4.4) K.window('n', a, c, u, 3.25, 0.8, 1.0, w); }
    }
    if (k >= 1) {
      K.above(() => { K.on('s', a, c, 2.05, 3.05, 0.06, 0.06, IRON, 1.15); K.on('s', a, c, 2.05, 2.2, 0.07, 0.8, [217, 185, 138], 0.8, 0.3); K.on('s', a, c, 2.05, 2.4, 0.09, 0.4, [138, 90, 42], 0.34, 0.5); K.on('s', a, c, 2.05, 2.5, 0.09, 0.2, [138, 90, 42], 0.12, 0.84); });      // its sign: a mug on a board
      if (K.fine) K.hungLamp('s', a, c, -1.05, 1.74); else { K.on('s', a, c, -1.05, 2.1, 0.05, 0.05, IRON, 0.34); K.on('s', a, c, -1.05, 1.74, 0.22, 0.32, 'lamp', 0.22, 0.2); }      // a lantern by the door
      for (const x of [-2.0, 2.0]) { const z = c + 1.7, g = e.ground(x, z); K.box(1.6, 0.08, 0.45, [165, 124, 76], x, g + 0.44, z); for (const dx of [-0.62, 0.62]) K.box(0.09, 0.44, 0.36, frame, x + dx, g, z); }      // benches before it
      const x = -a * 0.5, z = -c * 0.5, y0 = H + rise * 0.3, top = H + rise + 1.0; stackUp(K, x, y0, z, top, 0.8, as(BRICKS, [150, 96, 78]), [122, 74, 60], 0.96, 2); K.smoke.push([x, top + 0.3, z, 1, 0.9, 'night']);
    }
    K.nightLit = true;
    return [a, c, H + rise + 1.0];
  },
  /* A woodcutter's lodge: a cabin of logs under a green roof, trunks stacked beside it, an axe in the block. */
  lodge(K, b, e) {
    const a = 2.4, c = 2.7, H = 2.4, rise = 2.0, k = e.k, h = H * wallsUp(k);
    shell(K, {a, c, h, H, rise, wall: as(LOGS, [143, 98, 56]), roof: as(TILES, aged([79, 107, 69], e)), z: true, over: 0.42, part: roofOn(k), rafters: k >= 0.7 && k < 1});
    if (h > H * 0.84) { K.door('s', a, c, 0, 1.0, 1.9, [77, 51, 32]).stairs('s', a, c, 0, 1.5); K.window('e', a, c, 0.4, 1.0, 0.85, 0.8, {trim: [93, 63, 34]}); K.window('w', a, c, -0.4, 1.0, 0.85, 0.8, {trim: [93, 63, 34]}); }
    if (k >= 1) {
      K.within(at(-a - 0.95, e.ground(-a - 0.95, 0.2), 0.2, Math.PI / 2), () => { [[-0.5, 0], [0, 0], [0.5, 0], [-0.25, 0.42], [0.25, 0.42]].forEach(([z, y], i) => K.log(0.24, 2.6, i % 2 ? [150, 108, 66] : [128, 92, 56], 0, y, z)); if (e.white) K.box(2.5, 0.07, 0.9, SNOW, 0, 0.92, 0); });
      K.within(at(1.6, e.ground(1.6, c + 1.0), c + 1.0, 0), () => TRADE.wood(K));
    }
    return [a, c, H + rise];
  },
  /* A quarry: the rock cut back in steps, dressed blocks before it, and a crane of two timbers with a block on its rope. */
  quarry(K, b, e) {
    const k = e.k, g = e.ground, steps = Math.max(1, Math.round(3 * clamp(k / 0.75)));
    [[-0.25, -1.05, 5.3, 2.7, 0, 1.15, [142, 139, 131]], [-0.65, -1.5, 4.0, 1.8, 1.15, 1.0, [156, 153, 143]], [-1.05, -1.9, 2.6, 1.1, 2.15, 0.9, [168, 165, 156]]].slice(0, steps).forEach(([x, z, w, d, y, hh, cl], i) => {
      const y0 = g(x, z) + y - (i ? 0.1 : 1.6), tall = hh + (i ? 0.1 : 1.6);
      if (K.fine) for (let j = 0, n = 4 - i; j < n; j++) K.put(chip(i * 5 + j + 40, [w / n * 0.72, tall * 0.66, d * 0.62], 11, 0.86, 0.14), at(x + (j - (n - 1) / 2) * w / n, y0 + tall * 0.44, z + (j % 2 ? 0.12 : -0.1), (j % 2 ? 0.07 : -0.05)), as(ROCKY, shadeOf(cl, 1.12 - 0.06 * (j % 3))));      // (rock breaks into blocks of its own)
      else K.put(rough(boxG(w, tall, d), 0.025, i + 1), at(x, y0, z), cl);
      if (e.white && k >= 1) K.box(w * 0.96, 0.06, d * 0.6, SNOW, x, g(x, z) + y + hh, z + d * 0.18);
    });
    if (k >= 0.45) [[1.7, 1.6, 0, 0.2], [0.2, 2.2, 0, 0.5], [1.75, 1.65, 0.72, -0.1]].slice(0, k >= 1 ? 3 : 1).forEach(([x, z, y, t]) => K.box(1.05, 0.72, 0.8, [185, 182, 173], x, g(x, z) + y, z, t));      // dressed blocks, ready to be carried home
    if (k >= 0.75) {                                              // the crane
      const mx = 2.3, mz = -0.6, y = g(mx, mz);
      K.bar([mx, y - 0.2, mz], [mx, y + 4.0, mz], 0.16, [122, 90, 58], 6); K.bar([mx + 0.9, y - 0.1, mz - 0.9], [mx, y + 3.4, mz], 0.1, [122, 90, 58]); K.bar([mx, y + 3.9, mz], [0.2, y + 4.4, 0.8], 0.12, [138, 106, 69]);
      K.bar([0.2, y + 4.4, 0.8], [0.2, y + 2.4, 0.8], 0.03, [58, 51, 44]); K.box(0.7, 0.5, 0.55, [174, 171, 162], 0.2, y + 1.9, 0.8);
    }
    [[-2.6, 1.9, 0.42], [-1.6, 2.5, 0.32], [2.7, 0.9, 0.28]].forEach(([x, z, r], i) => K.rock(r, [150, 147, 139], x, g(x, z) + r * 0.4, z, 0.75, i + 5));
    return [3.0, 2.8, 4.4];
  },
  /* A jetty: planks on posts from the shore out over the water, a boat moored at its end, a rack of nets on the shore.
     Out on a lake it is six planks long; on a river it ends before the middle of the stream. */
  jetty(K, b, e) {
    const [wx, wz, level] = e.water, th = Math.atan2(wx, wz), ct = Math.cos(th), st = Math.sin(th), g = (x, z) => e.ground(x * ct + z * st, -x * st + z * ct), k = e.k;
    const wetAt = z => (e.level ? e.level(z * st, z * ct) : level) > g(0, z) + 0.1;
    let z0 = 0.6; while (z0 < 12 && !wetAt(z0)) z0 += 0.4;        // where the water begins, out from the shore, and how far it goes on
    let z1 = z0; while (z1 < 18 && wetAt(z1 + 0.4)) z1 += 0.4;
    const n = z1 >= 17.5 || z0 >= 12 ? 6 : Math.max(2, Math.min(6, Math.round((z0 + 0.5 * (z1 - z0) - 0.64) / 1.52))), laid = Math.max(1, Math.round(n * clamp(k / 0.85)));
    K.within(at(0, 0, 0, th), () => {
      if (k >= 0.5) { const rx = -1.5, rz = -1.4; K.within(at(rx, g(rx, rz), rz, 0.3), () => TRADE.fish(K)); }      // the nets, hung to dry on the shore
      let deck = 0, zEnd = 0;
      for (let i = 0; i < laid; i++) {                            // post by post, plank by plank, out from the shore
        const z = 0.64 + (i + 0.5) * 1.52, y = Math.max(g(0, z) + 0.1, level + 0.45);
        K.box(1.7, 0.12, 1.5, i % 2 ? [176, 138, 90] : [163, 125, 79], 0, y, z);
        if (i % 2 === 1 || i === laid - 1) for (const s of [-1, 1]) K.cyl(0.1, 0.1, 2.9, [93, 69, 44], s * 0.8, y - 2.7, z + 0.6, 6);
        deck = y; zEnd = z + 0.76;
      }
      if (k >= 1) {
        const bz = zEnd - 1.6;                                    // the boat, moored beside the end of it
        K.put(K.fine ? rounded(new THREE.SphereGeometry(1, 24, 9, 0, 6.2832, 1.5708, 1.5708)).scale(0.72, 0.55, 1.9) : new THREE.SphereGeometry(1, 10, 6, 0, 6.2832, 1.5708, 1.5708).scale(0.72, 0.55, 1.9), at(1.85, level + 0.2, bz, 0.14), [107, 74, 43]);
        K.put(new THREE.CylinderGeometry(1, 1, 0.06, 12).scale(0.7, 1, 1.86), at(1.85, level + 0.16, bz, 0.14), [165, 124, 76]); for (const dz of [-0.7, 0.7]) K.box(1.2, 0.06, 0.26, [201, 168, 120], 1.85 + dz * 0.14, level + 0.2, bz + dz, 0.14);
        if (e.white) K.put(new THREE.CylinderGeometry(1, 1, 0.05, 12).scale(0.6, 1, 1.6), at(1.85, level + 0.22, bz, 0.14), SNOW);
        K.cyl(0.07, 0.08, 1.9, [93, 69, 44], -0.8, deck, zEnd - 0.16, 6); if (K.fine) K.lantern(at(-0.8, deck + 1.9, zEnd - 0.16), 1.15); else K.box(0.22, 0.3, 0.22, 'lamp', -0.8, deck + 1.9, zEnd - 0.16);      // a lantern on the last post
      }
    });
    return [1.6, 4.6, 1.4];
  },
  /* A bridge: its planks from shore to shore, a hand over the water, on posts, with a rail on either side; at its
     head, on the town's own shore, two posts with a lantern each once it stands. */
  bridge(K, b, e) {
    const span = b.span || [], n = span.length, laid = b.done ? n : e.k * n, dx = n ? Math.sign(span[0][0] - b.x) : 1, dz = n ? Math.sign(span[0][1] - b.y) : 0, T = e.T;
    span.forEach(([x, y], i) => {
      const part = clamp(laid - i), top = e.deckAt(x, y), X0 = (x - b.x) * T, Z0 = (y - b.y) * T, posts = 3.4 * clamp(part / 0.4), planks = clamp((part - 0.4) / 0.6);
      if (posts > 0) for (const side of [-1, 1]) for (const s of [-T / 4, T / 4]) K.cyl(0.16, 0.18, posts, [93, 65, 39], X0 + dx * s + (dz ? side * 1.15 : 0), top - 3.3, Z0 + dz * s + (dx ? side * 1.15 : 0), 6);      // posts down into the water
      for (let j = 0; j < Math.round(8 * planks); j++) { const s = -T / 2 + (j + 0.5) * T / 8; K.box(dx ? T / 8 - 0.04 : 2.7, 0.16, dz ? T / 8 - 0.04 : 2.7, j % 2 ? [181, 141, 92] : [163, 127, 83], X0 + dx * s, top - 0.16, Z0 + dz * s); }
      if (planks >= 1) for (const side of [-1, 1]) {              // a rail on either side
        K.box(dx ? T : 0.1, 0.1, dz ? T : 0.1, [122, 86, 54], X0 + (dz ? side * 1.3 : 0), top + 0.85, Z0 + (dx ? side * 1.3 : 0));
        for (const s of [-T / 2 + 0.2, 0, T / 2 - 0.2]) K.cyl(0.07, 0.07, 0.95, [107, 74, 43], X0 + dx * s + (dz ? side * 1.3 : 0), top - 0.1, Z0 + dz * s + (dx ? side * 1.3 : 0), 5);
      }
    });
    const ramp = (i, way) => {                                    // boards from the end of the planks down to the bank (or up to it): nobody steps a metre up onto a bridge
      const [x, y] = span[i], top = e.deckAt(x, y), ax = (x - b.x) * T + way * dx * T / 2, az = (y - b.y) * T + way * dz * T / 2, bx = ax + way * dx * 2.3, bz = az + way * dz * 2.3, by = e.ground(bx, bz) + 0.04;
      const A = new THREE.Vector3(ax, top - 0.08, az), B = new THREE.Vector3(bx, by - 0.08, bz), X = A.clone().sub(B), len = X.length(); X.normalize();
      const Z = new THREE.Vector3(-dz, 0, dx), Y = new THREE.Vector3().crossVectors(Z, X);
      K.put(new THREE.BoxGeometry(len + 0.1, 0.14, 2.74), new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(A.add(B).multiplyScalar(0.5)), [172, 134, 88]);
    };
    if (n && clamp(laid) >= 1) ramp(0, -1);
    if (n && laid >= n) ramp(n - 1, 1);
    for (const side of [-1, 1]) {                                 // its head
      const x = dx * 3.4 + (dz ? side * 1.45 : 0), z = dz * 3.4 + (dx ? side * 1.45 : 0), y = e.ground(x, z), up = 2.0 * clamp(e.k / 0.3);
      if (up > 0) K.cyl(0.11, 0.13, up + 0.3, [107, 74, 43], x, y - 0.3, z, 6);
      if (e.k >= 1 && K.fine) K.lantern(at(x, y + 2.0, z), 1.2); else if (e.k >= 1) { K.box(0.24, 0.3, 0.24, 'lamp', x, y + 2.0, z); K.box(0.32, 0.05, 0.32, [74, 60, 46], x, y + 2.3, z); }
    }
    return [dz ? 1.5 : 4, dx ? 1.5 : 4, 1.3];
  },
};
/* Each kind's measure before it is shaped: half its width, half its depth, how high it stands when it is done. */
export const SIZE = {shelter: [2.4, 2.72, 4.6], house: [2.3, 2.6, 4.6], store: [2.9, 2.9, 3], workshop: [2.55, 2.9, 5.7], weaver: [2.3, 2.65, 4.6], smithy: [2.5, 2.9, 6.5], healer: [2.15, 2.4, 4.3], lodge: [2.4, 2.7, 4.4], hut: [1.85, 2.15, 3.7],
  tavern: [2.7, 3.35, 8.2], school: [2.5, 3.1, 7.4], bathhouse: [2.4, 2.9, 4.2], mill: [2.3, 2.5, 10.2], lighthouse: [2.5, 2.5, 14.6], kiln: [2.15, 2.15, 4.3], well: [1.3, 1.3, 4], meeting_place: [3.2, 3.2, 1.3], monument: [1.6, 1.6, 7.3],
  shrine: [1.85, 1.95, 4.8], pen: [3.2, 3.2, 1.6], garden: [3.0, 2.7, 0.9], orchard: [3.3, 3.3, 3.6], lookout: [1.7, 1.7, 10.4], bench: [1.1, 0.5, 1.15], cairn: [1.0, 1.0, 2.4], quarry: [3.0, 2.8, 4.4], jetty: [1.6, 4.6, 1.4],
  field: [3.7, 3.7, 0.6], bridge: [1.5, 4, 1.3]};
