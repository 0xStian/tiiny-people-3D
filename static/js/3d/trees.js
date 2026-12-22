/* The trees and the bushes as they are built up: a trunk that forks into limbs, and round them a crown of sprays of
   leaves. A spray is a small flat picture, painted here in code (no file is loaded), with nothing between its leaves:
   a few dozen of them, turned every way, make a crown one can see into, and its shadow lets the light through. The
   light falls on them as if the crown were one soft round thing, darker inside and underneath. In autumn the leaves
   come down one spray after another, and what is left are the twigs. */
import { THREE, lin, clamp01, smooth, MADE } from './kit.js';

/* Chance in a row, the same row every time. */
export const dice = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/* ---- the picture of the leaves: four by four fields ---- */
export const FIELD = {oak: [[0, 0], [1, 0], [2, 0]], dense: [[3, 0]], birch: [[0, 1], [1, 1], [2, 1]], bush: [[3, 1]], pine: [[0, 2], [1, 2]], hang: [[2, 2], [3, 2]], willow: [[0, 3], [1, 3]], twigs: [[2, 3]], frond: [[3, 3]]};
export const grey = (v, hue = 0) => { const c = k => Math.max(0, Math.min(255, Math.round(255 * v * k))); return `rgb(${c(1 + hue)},${c(1 + hue * 0.25)},${c(1 - hue)})`; };
export function leaf(g, x, y, a, len, wide, tone, hue, pointed = 0.5) {      // one leaf: from its stalk at (x, y) out in the direction a
  g.save(); g.translate(x, y); g.rotate(a);
  g.fillStyle = grey(tone, hue); g.beginPath(); g.moveTo(0, 0);
  g.bezierCurveTo(len * 0.15, -wide, len * (0.55 + 0.2 * (1 - pointed)), -wide, len, 0); g.bezierCurveTo(len * (0.55 + 0.2 * (1 - pointed)), wide, len * 0.15, wide, 0, 0); g.fill();
  g.fillStyle = grey(tone * 0.86, hue); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(len * 0.15, wide, len * (0.55 + 0.2 * (1 - pointed)), wide, len, 0); g.fill();      // (its other half lies a little in the shade)
  g.restore();
}
/* A twig that forks: calls at(x, y, direction, how far along 0..1, depth) for every point where a leaf could sit. */
function twig(g, r, x, y, a, len, depth, line, at, bend = 0.25, droop = 0) {
  const n = Math.max(3, Math.round(len / 11)), step = len / n;
  g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const f = i / n, x1 = x + Math.cos(a) * step, y1 = y + Math.sin(a) * step;
    if (line) { g.strokeStyle = line; g.lineWidth = Math.max(0.8, (1 - f * 0.7) * (depth * 1.5 + 0.9)); g.beginPath(); g.moveTo(x, y); g.lineTo(x1, y1); g.stroke(); }
    x = x1; y = y1; a += (r() - 0.5) * bend; if (droop) a += Math.sin(Math.PI / 2 - a) * droop;
    at(x, y, a, (i + 1) / n, depth);
    if (depth > 0 && i > 0 && i < n - 1 && r() < 0.62) twig(g, r, x, y, a + (i % 2 ? 1 : -1) * (0.55 + 0.5 * r()), len * (1 - f) * (0.42 + 0.3 * r()), depth - 1, line, at, bend, droop);
  }
}
/* Leaves on a twig, painted from the back to the front: the back ones dark, the front ones light. */
function spray(g, r, S, o) {
  const spots = [];
  g.save(); g.beginPath(); g.rect(2, 2, S - 4, S - 4); g.clip();
  for (let t = 0; t < o.twigs.length; t++) { const [x, y, a, len] = o.twigs[t]; twig(g, r, x * S, y * S, a, len * S, o.depth == null ? 2 : o.depth, grey(0.3, 0.2), (px, py, pa, f, d) => { for (let k = 0; k < o.each; k++) if (r() < 0.9) spots.push([px + (r() - 0.5) * 8, py + (r() - 0.5) * 8, pa + (r() - 0.5) * 2 * o.spread + (k % 2 ? 0.6 : -0.6), f, r()]); }, o.bend || 0.25, o.droop || 0); }
  spots.sort((p, q) => p[4] - q[4]);
  const M = 5;
  for (const [x, y, a, f, z] of spots) {
    const len = o.len * (0.72 + 0.5 * r()), ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len;
    if (Math.min(x, y, ex, ey) < M || Math.max(x, y, ex, ey) > S - M) continue;      // (no leaf is cut off by the edge of its field)
    leaf(g, x, y, a, len, len * o.wide * (0.85 + 0.3 * r()), 0.5 + 0.42 * z + 0.08 * r(), (r() - 0.45) * o.hue, o.pointed);
  }
  g.restore();
}
/* A bough of a fir seen from above (or, hanging, from the side): needles on every twig. */
function bough(g, r, S, hang) {
  const y0 = hang ? S * 0.1 : S * 0.5, reach = f => (hang ? 0.78 : 0.44) * S * Math.pow(Math.sin(Math.PI * Math.min(1, 0.16 + f * 0.86)), 0.8) * (1 - 0.35 * f), lines = [];
  g.lineCap = 'round';
  const needles = (x0, y1, a, len, tone) => {
    const n = Math.max(3, Math.round(len / 2.6));
    for (let i = 0; i <= n; i++) {
      const f = i / n, x = x0 + Math.cos(a) * len * f, y = y1 + Math.sin(a) * len * f, tip = Math.pow(f, 2) * 0.16;
      for (const s of [-1, 1]) { const b = a + s * (0.5 + 0.35 * r()), l = (8 + 5 * r()) * (1 - 0.35 * f); lines.push([x, y, x + Math.cos(b) * l, y + Math.sin(b) * l, tone + tip + (r() - 0.5) * 0.22, (r() - 0.4) * 0.16, r() + f * 0.5]); }
    }
    lines.push([x0, y1, x0 + Math.cos(a) * len, y1 + Math.sin(a) * len, 0.3, 0.25, -1]);
  };
  const N = 15;
  for (let i = 0; i < N; i++) {
    const f = i / (N - 1), x = S * (0.03 + 0.86 * f), len = Math.max(10, reach(f) * (0.82 + 0.3 * r()));
    if (hang) needles(x, y0 + Math.sin(f * 5) * 3, Math.PI / 2 - 0.42 - 0.3 * r(), len, 0.62);
    else for (const s of [-1, 1]) needles(x, y0, s * (0.72 + 0.3 * r()), len, 0.66);
  }
  needles(S * 0.03, y0, 0, S * 0.93, 0.7);
  lines.sort((p, q) => p[6] - q[6]);
  for (const [xa, ya, xb, yb, t, hue, z] of lines) { if (Math.min(xb, yb) < 3 || Math.max(xb, yb) > S - 3) continue; g.strokeStyle = grey(Math.min(1, t), hue); g.lineWidth = z < 0 ? 3 : 1.9; g.beginPath(); g.moveTo(xa, ya); g.lineTo(xb, yb); g.stroke(); }
}
function strands(g, r, S) {                       // what hangs from a willow: long thin twigs, long thin leaves
  for (let i = 0; i < 17; i++) {
    let x = S * (0.06 + 0.88 * (i + 0.5 * r()) / 17), y = S * (0.02 + 0.1 * r()), a = Math.PI / 2; const end = S * (0.62 + 0.35 * r()), tone = 0.58 + 0.34 * r();
    while (y < end) {
      const x1 = x + Math.cos(a) * 9, y1 = y + Math.sin(a) * 9;
      g.strokeStyle = grey(0.4, 0.2); g.lineWidth = 1.3; g.beginPath(); g.moveTo(x, y); g.lineTo(x1, y1); g.stroke();
      for (const s of [-1, 1]) if (x1 > 14 && x1 < S - 14 && y1 < S - 24) leaf(g, x1, y1, Math.PI / 2 + s * (0.35 + 0.4 * r()), 17 + 9 * r(), 2.6 + 1.1 * r(), tone + 0.14 * (r() - 0.5), (r() - 0.4) * 0.16, 1);
      x = x1; y = y1; a += (r() - 0.5) * 0.12; a += (Math.PI / 2 - a) * 0.2;
    }
  }
}
function bare(g, r, S) {                          // twigs without a leaf
  for (const [x, y, a, len] of [[0.5, 0.98, -1.57, 0.92], [0.5, 0.86, -2.1, 0.7], [0.5, 0.86, -1.05, 0.7], [0.5, 0.7, -1.8, 0.6]]) twig(g, r, x * S, y * S, a, len * S, 3, grey(0.9), () => {}, 0.3);
}
/* Two fronds of a fern side by side, from the foot of the picture up: a stem, and from it to both sides feathers that are feathers themselves. */
function fronds(g, r, S) {
  for (const k of [0, 1]) {
    const x0 = S * (0.25 + 0.5 * k), N = 23, bow = k ? -5 : 6, stem = f => [x0 + bow * Math.sin(f * 3.1), S * (0.985 - 0.96 * f)];
    for (let i = N - 1; i >= 0; i--) {
      const f = 0.10 + 0.88 * i / N, [x, y] = stem(f), len = S * 0.232 * Math.pow(1 - f, 0.62) * Math.min(1, 0.52 + f * 2.4) * (0.93 + 0.14 * r());
      for (const s of [-1, 1]) {
        const a = -Math.PI / 2 + s * (1.30 - 0.42 * f), tone = 0.70 + 0.22 * f + 0.10 * (r() - 0.5), n = Math.max(3, Math.round(len / 5.4));
        for (let j = n; j >= 0; j--) { const t = j / n, px = x + Math.cos(a) * len * t, py = y + Math.sin(a) * len * t, l = 8.6 * (1 - 0.72 * t) * Math.min(1, 0.55 + len / 60); for (const q of [-1, 1]) leaf(g, px, py, a + q * (0.95 - 0.35 * t), l, l * 0.34, tone + 0.08 * t + 0.10 * (r() - 0.5), 0.05 + 0.10 * r(), 0.5); }
        g.strokeStyle = grey(tone * 0.92, 0.12); g.lineWidth = 1.7; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len * 0.9, y + Math.sin(a) * len * 0.9); g.stroke();
      }
    }
    g.strokeStyle = grey(0.66, 0.22); g.lineCap = 'round'; for (let i = 0; i < 24; i++) { g.lineWidth = 4.4 - 3 * i / 24; g.beginPath(); g.moveTo(...stem(i / 24)); g.lineTo(...stem((i + 1) / 24)); g.stroke(); }
  }
}
/* All of it on one picture. Every size of it down to a point keeps as much leaf as the full one has (a picture made
   smaller the usual way loses its thin parts: woods far off would stand there half bare). */
function paint(size) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d', {willReadFrequently: true}), S = size / 4, k = S / 256, U = -Math.PI / 2;
  const field = ([x, y], fn, seed) => { g.save(); g.translate(x * S, y * S); g.beginPath(); g.rect(0, 0, S, S); g.clip(); g.scale(k, k); fn(g, dice(seed), 256); g.restore(); };
  FIELD.oak.forEach((f, i) => field(f, (h, r, s) => spray(h, r, s, {twigs: [[0.5, 0.93, U, 0.8], [0.5, 0.8, U - 0.75, 0.62], [0.5, 0.8, U + 0.75, 0.62], [0.48, 0.62, U - 0.4, 0.45], [0.52, 0.62, U + 0.4, 0.45]], each: 2, len: 27, wide: 0.27, spread: 0.8, hue: 0.22, pointed: 0.3}), 11 + i * 7));
  FIELD.birch.forEach((f, i) => field(f, (h, r, s) => spray(h, r, s, {twigs: [[0.5, 0.06, -U, 0.8], [0.45, 0.1, -U + 0.7, 0.7], [0.55, 0.1, -U - 0.7, 0.7], [0.4, 0.2, -U + 0.3, 0.6], [0.6, 0.2, -U - 0.3, 0.6]], each: 2, len: 18, wide: 0.3, spread: 0.9, hue: 0.2, pointed: 0.8, droop: 0.05}), 41 + i * 7));
  FIELD.bush.forEach(f => field(f, (h, r, s) => spray(h, r, s, {twigs: [[0.5, 0.95, U, 0.85], [0.5, 0.9, U - 0.6, 0.75], [0.5, 0.9, U + 0.6, 0.75], [0.5, 0.9, U - 1.1, 0.55], [0.5, 0.9, U + 1.1, 0.55]], each: 2, len: 21, wide: 0.34, spread: 1, hue: 0.2, pointed: 0.2}), 71));
  FIELD.dense.forEach(f => field(f, (h, r, s) => { h.fillStyle = grey(0.42, 0.04); h.fillRect(0, 0, s, s); for (let i = 0; i < 900; i++) leaf(h, r() * s, r() * s, r() * 6.283, 20 + 8 * r(), 6 + 2 * r(), 0.42 + 0.5 * i / 900 + 0.06 * r(), (r() - 0.45) * 0.2, 0.4); }, 83));
  FIELD.pine.forEach((f, i) => field(f, (h, r, s) => bough(h, r, s, false), 91 + i * 5));
  FIELD.hang.forEach((f, i) => field(f, (h, r, s) => bough(h, r, s, true), 101 + i * 5));
  FIELD.willow.forEach((f, i) => field(f, (h, r, s) => strands(h, r, s), 111 + i * 5));
  FIELD.twigs.forEach((f, i) => field(f, (h, r, s) => bare(h, r, s), 121 + i * 5));
  FIELD.frond.forEach((f, i) => field(f, (h, r, s) => fronds(h, r, s), 131 + i * 5));
  return g.getImageData(0, 0, size, size).data;
}
const CUT = 0.5;                                  // from how much of a leaf on a point of it a point counts as leaf
function smaller(src, n) {                        // half as wide: colours by how much leaf there is of them, so that no dark edge comes of the nothing between
  const m = n / 2, out = new Float32Array(m * m * 4);
  for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) {
    let r = 0, g = 0, b = 0, a = 0, r1 = 0, g1 = 0, b1 = 0;
    for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const q = ((2 * y + j) * n + 2 * x + i) * 4, w = src[q + 3]; r += src[q] * w; g += src[q + 1] * w; b += src[q + 2] * w; a += w; r1 += src[q]; g1 += src[q + 1]; b1 += src[q + 2]; }
    const o = (y * m + x) * 4; if (a > 0) { out[o] = r / a; out[o + 1] = g / a; out[o + 2] = b / a; } else { out[o] = r1 / 4; out[o + 1] = g1 / 4; out[o + 2] = b1 / 4; }
    out[o + 3] = a / 4;
  }
  return out;
}
let atlas = null;
export function leafPicture(size = 1024) {
  return atlas || (atlas = levelsOf(paint(size), size, 4));
}
/* A picture of n by n fields, made ready for the graphics card in every size (see paint). src: its points, `size` each way. */
export function levelsOf(src, size, N) {
  const full = new Float32Array(size * size * 4);
  for (let i = 0; i < size * size; i++) { const a = src[4 * i + 3]; if (a) { full[4 * i] = src[4 * i]; full[4 * i + 1] = src[4 * i + 1]; full[4 * i + 2] = src[4 * i + 2]; } else full[4 * i] = full[4 * i + 1] = full[4 * i + 2] = 150; full[4 * i + 3] = a; }
  const levels = [], share = (d, n, X, Y, k) => { let c = 0; const w = n / N; for (let y = Y * w; y < (Y + 1) * w; y++) for (let x = X * w; x < (X + 1) * w; x++) if (d[(y * n + x) * 4 + 3] * k > CUT * 255) c++; return c / (w * w); };
  const want = []; for (let Y = 0; Y < N; Y++) for (let X = 0; X < N; X++) want.push(share(full, size, X, Y, 1));
  let d = full, n = size;
  for (;;) {
    const bytes = new Uint8Array(n * n * 4);
    if (n >= 16 && n < size) for (let Y = 0; Y < N; Y++) for (let X = 0; X < N; X++) {
      let lo = 0.2, hi = 6; for (let i = 0; i < 12; i++) { const k = (lo + hi) / 2; if (share(d, n, X, Y, k) < want[Y * N + X]) lo = k; else hi = k; }
      const w = n / N, k = (lo + hi) / 2; for (let y = Y * w; y < (Y + 1) * w; y++) for (let x = X * w; x < (X + 1) * w; x++) { const o = (y * n + x) * 4 + 3; bytes[o] = Math.max(0, Math.min(255, Math.round(d[o] * k))); }
    } else for (let i = 3; i < bytes.length; i += 4) bytes[i] = Math.round(n < 16 ? Math.max(d[i], 150) : d[i]);
    for (let i = 0; i < bytes.length; i++) if ((i & 3) !== 3) bytes[i] = Math.round(d[i]);
    levels.push({data: bytes, width: n, height: n});
    if (n === 1) break;
    d = smaller(d, n); n /= 2;
  }
  const tex = new THREE.DataTexture(levels[0].data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.mipmaps = levels; tex.generateMipmaps = false; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter;
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.needsUpdate = true;
  return tex;
}

/* ---- shapes put together point by point ---- */
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function builder() {
  const P = [], N = [], C = [], U = [], F = [], I = [], K = [];
  const point = (p, n, c, u, v, f) => { P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); C.push(c[0], c[1], c[2]); U.push(u, v); F.push(f); return P.length / 3 - 1; };
  /* `inner`: the faces of a crown's dark kernel. They come first, and the sprays after them in no order: whoever wants
     less of a crown (its shadow does) takes the first part of it, and what is left out is missing everywhere alike. */
  return {point, tri: (a, b, c) => I.push(a, b, c), inner: (a, b, c) => K.push(a, b, c), get faces() { return (I.length + K.length) / 3; },
    done(leaves) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(C), 3));
      let index = I;
      if (leaves) {
        g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(U), 2)); g.setAttribute('aFall', new THREE.BufferAttribute(new Float32Array(F), 1));
        const r = dice(I.length + 1), order = Array.from({length: I.length / 6}, (_, i) => i);
        for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
        index = K.concat(...order.map(i => I.slice(6 * i, 6 * i + 6)));
        g.userData.shade = K.length + 6 * Math.ceil(order.length * 0.62); g.userData.wide = K.length + 6 * Math.ceil(order.length * 0.42);      // (how much of it throws a shadow close by, and far off)
      }
      g.setIndex(P.length / 3 > 65535 ? new THREE.BufferAttribute(new Uint32Array(index), 1) : new THREE.BufferAttribute(new Uint16Array(index), 1));
      return g;
    }};
}
/* A round thing along a line of points, as thick at each as `radii` says: trunks, limbs, twigs. */
function tube(B, pts, radii, sides, colour) {
  let ring0 = null, side = null;
  for (let i = 0; i < pts.length; i++) {
    const dir = V(0, 0, 0).subVectors(pts[Math.min(pts.length - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize();
    side = side || (Math.abs(dir.y) < 0.9 ? V(0, 1, 0) : V(1, 0, 0)); side = side.clone().addScaledVector(dir, -side.dot(dir)).normalize();
    const over = V(0, 0, 0).crossVectors(dir, side), ring = [];
    for (let k = 0; k < sides; k++) {
      const a = k / sides * Math.PI * 2, n = V(0, 0, 0).addScaledVector(side, Math.cos(a)).addScaledVector(over, Math.sin(a)), p = pts[i].clone().addScaledVector(n, radii[i]);
      ring.push(B.point(p, n, lin(typeof colour === 'function' ? colour(p, a) : colour), 0, 0, -1));
    }
    if (ring0) for (let k = 0; k < sides; k++) { const j = (k + 1) % sides; B.tri(ring0[k], ring0[j], ring[k]); B.tri(ring[k], ring0[j], ring[j]); }
    ring0 = ring;
  }
}
/* One spray: a flat piece at p, x and y the ways it lies (one long), w and h how big, `field` which picture. normal and
   shade are asked for every corner. fall: 0 to 1, when its leaves come down (-1: never). */
function card(B, p, x, y, w, h, field, normal, shade, fall, mirror) {
  const [X, Y] = field, m = 0.012, u0 = (X + m) / 4, u1 = (X + 1 - m) / 4, v0 = (Y + m) / 4, v1 = (Y + 1 - m) / 4, ids = [];
  for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const q = p.clone().addScaledVector(x, i * w / 2).addScaledVector(y, j * h / 2), s = shade(q);
    ids.push(B.point(q, normal(q), [s, s, s], (i < 0) === !mirror ? u0 : u1, j < 0 ? v1 : v0, fall));
  }
  B.tri(ids[0], ids[1], ids[2]); B.tri(ids[0], ids[2], ids[3]);
}
/* A dark kernel inside a crown, so that it is not all holes: leaves close together, all of them. */
function kernel(B, c, r, sy, shade, fall) {
  const g = new THREE.IcosahedronGeometry(1, 0), p = g.attributes.position, [X, Y] = FIELD.dense[0], ids = [];
  for (let i = 0; i < p.count; i++) { const n = V(p.getX(i), p.getY(i), p.getZ(i)).normalize(), q = V(c.x + n.x * r, c.y + n.y * r * sy, c.z + n.z * r), s = shade * (0.9 + 0.12 * n.y); ids.push(B.point(q, n, [s, s, s], (X + 0.2 + 0.6 * [0, 1, 0.5][i % 3]) / 4, (Y + 0.2 + 0.6 * [0, 0, 1][i % 3]) / 4, fall)); }
  for (let i = 0; i < ids.length; i += 3) B.inner(ids[i], ids[i + 1], ids[i + 2]);
  g.dispose();
}
/* A crown of a few round masses of leaves (lobes: [x, y, z, how wide, how high for that]), o: {fields, n (sprays to a
   square metre of a lobe's middle), size (metres), seed, kernel, droop}. */
function leafy(B, lobes, o) {
  const r = dice(o.seed), L = lobes.map(([x, y, z, w, sy = 1]) => ({c: V(x, y, z), w, sy}));
  const mid = V(0, 0, 0); let all = 0; for (const l of L) { mid.addScaledVector(l.c, l.w); all += l.w; } mid.multiplyScalar(1 / all);
  const reach = Math.max(...L.map(l => l.c.distanceTo(mid) + l.w)), low = Math.min(...L.map(l => l.c.y - l.w * l.sy)), high = Math.max(...L.map(l => l.c.y + l.w * l.sy));
  for (const l of L) {
    const n = Math.max(3, Math.round(o.n * l.w * l.w)), turn = r() * 6.283;
    const normal = q => V((q.x - l.c.x) / l.w * 0.6 + (q.x - mid.x) / reach * 0.6, (q.y - l.c.y) / (l.w * l.sy) * 0.55 + (q.y - mid.y) / reach * 0.6 + 0.24, (q.z - l.c.z) / l.w * 0.6 + (q.z - mid.z) / reach * 0.6).normalize();
    for (let i = 0; i < n; i++) {
      const y = 1 - 2 * (i + 0.5) / n, a = turn + i * 2.39996, s = Math.sqrt(1 - y * y), d = V(Math.cos(a) * s, y, Math.sin(a) * s);
      if (d.y < -0.8 && r() < 0.6) continue;
      const out = 0.74 + 0.24 * r(), p = V(l.c.x + d.x * l.w * out, l.c.y + d.y * l.w * l.sy * out, l.c.z + d.z * l.w * out);
      if (L.some(q => q !== l && V((p.x - q.c.x) / q.w, (p.y - q.c.y) / (q.w * q.sy), (p.z - q.c.z) / q.w).length() < 0.66)) continue;      // (inside another mass: nobody would see it)
      const tone = 0.93 + 0.14 * r(), shade = q => { const e = V((q.x - l.c.x) / l.w, (q.y - l.c.y) / (l.w * l.sy), (q.z - l.c.z) / l.w).length(); return tone * (0.46 + 0.54 * smooth(0.45, 1.12, e)) * (0.66 + 0.34 * smooth(low, high, q.y)); };
      const size = o.size * (0.78 + 0.44 * r()), roll = (r() - 0.5) * 2.4, field = o.fields[Math.floor(r() * o.fields.length)];
      let x, up;
      if (r() < 0.64) {                            // most lie on the crown like shingles, a little askew
        const f = V(d.x + (r() - 0.5) * 0.9, d.y + (r() - 0.5) * 0.9, d.z + (r() - 0.5) * 0.9).normalize();
        up = V(0, 1, 0).addScaledVector(f, -f.y); if (up.lengthSq() < 0.05) up = V(1, 0, 0).addScaledVector(f, -f.x);
        up.normalize(); x = V(0, 0, 0).crossVectors(up, f); up = up.clone().multiplyScalar(Math.cos(roll)).addScaledVector(x, Math.sin(roll)).normalize(); x = V(0, 0, 0).crossVectors(up, f).normalize();
      } else {                                     // the others stand out of it: a crown's edge is never smooth
        up = V(d.x, d.y * 0.7 + (o.droop ? -0.2 : 0.25), d.z).normalize(); x = V(r() - 0.5, r() - 0.5, r() - 0.5).addScaledVector(up, 0); x.addScaledVector(up, -x.dot(up)).normalize();
      }
      if (o.droop && up.y > 0) up.multiplyScalar(1);      // (a birch's twigs are painted hanging)
      card(B, p, x, up, size, size, field, normal, shade, 0.03 + 0.94 * r(), r() < 0.5);
    }
    if (o.kernel && (!o.few || l.w > o.few)) kernel(B, l.c, l.w * o.kernel, l.sy, 0.86 * (0.74 + 0.26 * smooth(low, high, l.c.y)), 0.55 + 0.2 * r());
  }
}

/* ---- each kind of tree ---- */
const BARK = [112, 98, 80], BIRCH = [226, 222, 210], WILLOW = [108, 94, 74], PINE = [116, 90, 68];
const woody = c => (p, a) => { const k = 0.82 + 0.18 * clamp01(p.y / 2.5) + 0.08 * Math.sin(a * 3 + p.y * 2); return [c[0] * k, c[1] * k, c[2] * k]; };
const OAK = [[0.1, 5.1, 0.1, 2.05, 0.82], [1.55, 4.75, 0.7, 1.45, 0.8], [-1.35, 4.95, 1.0, 1.45, 0.82], [0.15, 4.6, -1.65, 1.5, 0.8], [-1.35, 5.2, -0.75, 1.3, 0.85], [-0.45, 6.75, 0.15, 1.5, 0.85], [0.85, 6.4, -0.55, 1.35, 0.85]];
const BIR = [[0, 4.7, 0, 1.42, 1.12], [-0.82, 5.7, 0.38, 1.14, 1.15], [0.78, 5.9, -0.32, 1.12, 1.15], [0.1, 3.6, 0.58, 1.08, 0.95], [-0.45, 4.6, -0.75, 1.0, 1.05], [-0.1, 6.95, 0, 1.12, 1.2], [0.12, 8.0, 0.05, 0.72, 1.25]];
const WIL = [[0, 4.6, 0, 2.3, 0.72], [1.5, 4.3, 0.6, 1.5, 0.7], [-1.35, 4.4, 0.9, 1.55, 0.7], [0.2, 4.3, -1.6, 1.5, 0.7], [-0.9, 4.9, -0.7, 1.4, 0.7]];
function limbs(B, from, lobes, r0, colour, sides = 4) {
  const r = dice(from.length * 31 + lobes.length);
  lobes.forEach(([x, y, z, w], i) => {
    const h = from[0] + (from[1] - from[0]) * ((i * 0.618) % 1), a = V(0, h, 0), b = V(x * 0.92, y + w * 0.1, z * 0.92), m = V((a.x + b.x) * 0.5 + x * 0.12, (a.y + b.y) * 0.5 - 0.15 * Math.hypot(x, z), (a.z + b.z) * 0.5 + z * 0.12);
    if (Math.hypot(x, z) < 0.35) return;
    tube(B, [a, m, b], [r0, r0 * 0.7, r0 * 0.3], sides, colour);
  });
}
/* The twigs of a crown without its leaves: at each mass of leaves a few that fork outwards. */
function twiggy(lobes, o) {
  const B = builder(), r = dice(o.seed), mid = V(0, o.mid, 0);
  for (const [x, y, z, w, sy = 1] of lobes) {
    const n = Math.max(3, Math.round(o.n * w * w)), turn = r() * 6.283;
    for (let i = 0; i < n; i++) {
      const u = 0.95 - 1.35 * (i + 0.5) / n, a = turn + i * 2.39996, s = Math.sqrt(1 - u * u), d = V(Math.cos(a) * s, u, Math.sin(a) * s), up = V(d.x, d.y * 0.8 + (o.droop ? -0.45 : 0.35), d.z).normalize();
      const size = o.size * w * (0.85 + 0.3 * r()), p = V(x, y, z).addScaledVector(up, size * 0.42), side = V(r() - 0.5, r() - 0.5, r() - 0.5); side.addScaledVector(up, -side.dot(up)).normalize();
      card(B, p, side, up, size, size, FIELD.twigs[0], q => V(q.x - mid.x, (q.y - mid.y) + 1.2, q.z - mid.z).normalize(), () => 1, -1, r() < 0.5);
    }
  }
  return B.done(true);
}
/* Wood that shows its bark from close by (kit.js, MADE.bark; a birch has its own: smooth and white, with dark lines across it). */
const barked = (g, kind = MADE.bark) => { g.setAttribute('aKind', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(kind), 1)); return g; };
/* The shapes of the trees: name -> {wood, crown, bare (its twigs in winter), tall (metres), leaf (its colours)}.
   level: 0 close by, sprays as small as they are on a tree; 1 a few steps off; 2 far, fewer and larger ones; 3 on the
   other side of the valley, a handful of them. 1.5: between two of them. */
export function treeShapes(level = 1) {
  const S = {}, wood = fn => { const B = builder(); fn(B); return B.done(false); }, crown = fn => { const B = builder(); fn(B); return B.done(true); };
  const half = (a, b) => (typeof a === 'object' ? {n: half(a.n, b.n), size: half(a.size, b.size), kernel: half(a.kernel, b.kernel), few: (1 + (b.few || 1)) / 2} : Number.isInteger(a) && Number.isInteger(b) ? Math.round((a + b) / 2) : Math.sqrt(a * b));
  const of = (...four) => (Number.isInteger(level) ? four[level] : half(four[1], four[2])), far = level > 1, last = level > 2;
  S.round = {tall: 8.2, leaf: 'round',
    wood: barked(wood(B => {
      tube(B, far ? [V(0, -0.4, 0), V(0, 1.6, 0), V(0.05, 5.2, 0)] : [V(0, -0.5, 0), V(0, 0.12, 0), V(0.03, 0.8, 0), V(-0.03, 2.3, 0.04), V(0.05, 4, 0), V(0, 6, 0)], far ? [0.4, 0.27, 0.1] : [0.56, 0.44, 0.31, 0.26, 0.18, 0.06], of(10, 8, 4, 3), woody(BARK));
      if (!far) limbs(B, [2.2, 3.7], OAK, 0.13, woody(BARK));
    })),
    crown: crown(B => leafy(B, last ? OAK.filter((q, i) => i !== 4 && i !== 2) : far ? OAK.filter((q, i) => i !== 4) : OAK, {fields: FIELD.oak, seed: 5, ...of({n: 13.5, size: 1.02, kernel: 0.7}, {n: 6.8, size: 1.40, kernel: 0.72}, {n: 2.1, size: 2.25, kernel: 0.8, few: 1.36}, {n: 0.95, size: 3.2, kernel: 0.84, few: 1.47})})),
    bare: twiggy(OAK, {n: of(3.6, 2.6, 1.4, 0.8), size: of(1.35, 1.45, 1.7, 2.1), seed: 9, mid: 4.4})};
  S.birch = {tall: 8.6, leaf: 'birch',
    wood: barked(wood(B => {
      tube(B, far ? [V(0, -0.4, 0), V(0.04, 3, 0), V(0, 7.6, 0)] : [V(0, -0.4, 0), V(0, 0.15, 0), ...Array.from({length: 13}, (_, i) => V(0.05 * Math.sin(i * 0.9), 0.5 + i * 0.52, 0.04 * Math.cos(i * 0.7))), V(0, 7.9, 0)], far ? [0.18, 0.13, 0.03] : [0.24, 0.19, ...Array.from({length: 13}, (_, i) => 0.165 - i * 0.0098), 0.02], of(9, 7, 4, 3), BIRCH);
      if (!far) limbs(B, [2.9, 5.4], BIR, 0.05, [196, 190, 178], 3);
    }), MADE.birch),
    crown: crown(B => leafy(B, last ? BIR.filter((q, i) => i !== 3 && i !== 4) : BIR, {fields: FIELD.birch, seed: 15, droop: true, ...of({n: 19, size: 0.84, kernel: 0.5}, {n: 10, size: 1.12, kernel: 0.55}, {n: 2.8, size: 1.7, kernel: 0.7, few: 0.97}, {n: 1.3, size: 2.3, kernel: 0.78, few: 1.2})})),
    bare: twiggy(BIR, {n: of(5.5, 4, 2, 1.2), size: 1.5, seed: 19, mid: 5.2, droop: true})};
  S.willow = {tall: 6.6, leaf: 'willow',
    wood: barked(wood(B => {
      tube(B, far ? [V(0, -0.4, 0), V(0, 1.6, 0), V(0, 4.4, 0)] : [V(0, -0.5, 0), V(0, 0.1, 0), V(0.05, 0.8, 0), V(-0.06, 2.0, 0.05), V(0.04, 3.2, 0), V(0, 4.6, 0)], far ? [0.5, 0.36, 0.12] : [0.7, 0.56, 0.42, 0.37, 0.27, 0.1], of(10, 8, 4, 3), woody(WILLOW));
      if (!far) limbs(B, [1.9, 3.0], WIL, 0.16, woody(WILLOW));
    })),
    crown: crown(B => {
      const r = dice(25), n = of(74, 46, 16, 9);
      leafy(B, WIL, {fields: FIELD.birch, seed: 21, ...of({n: 13, size: 0.95, kernel: 0.74}, {n: 7, size: 1.3, kernel: 0.76}, {n: 2.1, size: 2.0, kernel: 0.82, few: 1.45}, {n: 0.9, size: 2.8, kernel: 0.86, few: 1.6})});
      for (let i = 0; i < n; i++) {                // what hangs from it, all round, down to a man's height and lower
        const a = i * 2.39996, R = (i % 3 === 0 ? 1.7 : 2.75) + 0.45 * r(), top = 5.15 - 0.28 * R * R / 2.2 + 0.3 * r(), len = of(2.5, 2.6, 3.1, 3.2) + 0.8 * r() - (i % 3 === 0 ? 0.5 : 0), w = of(0.95, 1.25, 2.0, 2.8), d = V(Math.cos(a), 0, Math.sin(a)), f = a + (r() - 0.5) * 1.5;
        card(B, V(d.x * R, top - len / 2, d.z * R), V(-Math.sin(f), 0, Math.cos(f)), V(d.x * 0.1, 1, d.z * 0.1).normalize(), w, len, FIELD.willow[i % 2], q => V(q.x * 0.32, 0.55 + (q.y - 3) * 0.12, q.z * 0.32).normalize(), q => (i % 3 === 0 ? 0.62 : 0.9) * (0.6 + 0.4 * smooth(1.4, 4.6, q.y)), 0.03 + 0.94 * r(), r() < 0.5);
      }
    }),
    bare: twiggy(WIL, {n: of(3.2, 2.4, 1.5, 0.9), size: 1.5, seed: 29, mid: 3.8, droop: true})};
  S.pine = {tall: 9.2, leaf: 'pine', green: true,
    wood: barked(wood(B => tube(B, far ? [V(0, -0.4, 0), V(0, 2.4, 0), V(0, 8.8, 0)] : [V(0, -0.5, 0), V(0, 0.12, 0), V(0.02, 0.7, 0), V(0, 2.6, 0), V(0, 6, 0), V(0, 9.0, 0)], far ? [0.36, 0.22, 0.02] : [0.44, 0.35, 0.25, 0.21, 0.12, 0.02], of(9, 7, 4, 3), woody(PINE)))),
    crown: crown(B => {                            // boughs in rings up the trunk, long ones below, each with what hangs from it
      const r = dice(35), rows = of(16, 12, 7, 5), y0 = 1.35, y1 = 8.75;
      for (let k = 0; k < rows; k++) {
        const f = k / (rows - 1), y = y0 + (y1 - y0) * Math.pow(f, 0.93), R = 0.40 + 2.2 * Math.pow(1 - f, 0.80), n = of(f > 0.8 ? 5 : f > 0.45 ? 7 : 9, f > 0.8 ? 4 : f > 0.45 ? 6 : 8, f > 0.6 ? 4 : 5, 3), dip = 0.44 - 0.78 * f + (r() - 0.5) * 0.12;
        for (let i = 0; i < n; i++) {
          const a = k * 1.1 + (i + (r() - 0.5) * 0.5) / n * 6.283, len = R * (0.84 + 0.30 * r()), d = V(Math.cos(a) * Math.cos(dip), -Math.sin(dip), Math.sin(a) * Math.cos(dip)), side = V(-Math.sin(a), 0, Math.cos(a)), p = V(0, y + (r() - 0.5) * 0.35, 0).addScaledVector(d, len * 0.5);
          const normal = q => V(q.x * 0.5, 0.5 + 0.1 * (q.y - y), q.z * 0.5).normalize(), tone = 0.92 + 0.16 * r(), shade = q => tone * (0.42 + 0.58 * smooth(0.10, 0.90, Math.hypot(q.x, q.z) / R)) * (0.74 + 0.26 * f);
          const tilt = side.clone().addScaledVector(V(0, 1, 0), (r() - 0.5) * 0.6).normalize();
          card(B, p, d, tilt, len, Math.min(1.7, len * of(0.74, 0.84, 1.1, 1.5)), FIELD.pine[i % 2], normal, shade, -1, false);
          const h = Math.min(1.2, 0.32 + len * 0.42) * of(0.9, 1, 1.3, 1.7), q = p.clone(); q.y -= h * 0.32;      // … seen from the side
          card(B, q, d, V(0, 1, 0).addScaledVector(d, -d.y).normalize(), len * 0.98, h, FIELD.hang[i % 2], normal, z => shade(z) * 0.88, -1, false);
        }
      }
      for (let i = 0; i < of(5, 4, 2, 2); i++) { const a = i * 2.2, up = V(Math.cos(a) * 0.42, 1, Math.sin(a) * 0.42).normalize(), side = V(-Math.sin(a), 0, Math.cos(a)); card(B, V(0, 8.55, 0).addScaledVector(up, 0.42), up, side, 1.0, 0.46, FIELD.pine[i % 2], q => V(q.x, 0.6, q.z).normalize(), () => 0.95, -1, false); }      // (its tip)
      const core = new THREE.ConeGeometry(of(0.62, 0.74, 1.05, 1.2), 7.4, of(7, 6, 5, 4), 1, true).translate(0, 5.0, 0).toNonIndexed(), p = core.attributes.position, m = core.attributes.normal, [X, Y] = FIELD.dense[0];      // (so close to the trunk that it is always in the dark)
      for (let i = 0; i < p.count; i += 3) { const ids = [0, 1, 2].map(j => B.point(V(p.getX(i + j), p.getY(i + j), p.getZ(i + j)), V(m.getX(i + j), 0.3, m.getZ(i + j)).normalize(), [0.30, 0.30, 0.30], (X + 0.2 + 0.6 * [0, 1, 0.5][j]) / 4, (Y + 0.2 + 0.6 * [0, 0, 1][j]) / 4, -1)); B.inner(...ids); }
      core.dispose();
    })};
  return S;
}
/* A bush: a low mass of leaves on the ground, and its twigs in winter. */
export function bushShape() {
  const lobes = [[0, 0.62, 0, 0.74, 0.88], [0.52, 0.5, 0.27, 0.54, 0.88], [-0.5, 0.52, 0.22, 0.58, 0.88], [0.05, 0.5, -0.55, 0.55, 0.88]], B = builder();
  leafy(B, lobes, {fields: FIELD.bush, n: 40, size: 0.54, seed: 45, kernel: 0.8});
  return {crown: B.done(true), bare: twiggy([[0, 0.35, 0, 0.8, 0.9], [0.3, 0.3, 0.2, 0.7, 0.9], [-0.3, 0.3, -0.1, 0.7, 0.9]], {n: 9, size: 1.35, seed: 47, mid: 0.1})};
}
/* A tree the storm has felled: its trunk on the ground, what is left of its limbs, its crown beside it. */
export function fallenTree() {
  const wood = builder(), crown = builder(), c = woody(BARK);
  tube(wood, [V(-2.3, 0.42, 0), V(-1.9, 0.34, 0), V(0, 0.30, 0.05), V(1.6, 0.34, 0), V(3.2, 0.5, 0.1)], [0.46, 0.34, 0.28, 0.22, 0.09], 9, c);
  for (const [x, y, z, x1] of [[2.6, 1.3, 0.8, 1.3], [2.9, 1.1, -0.9, 1.6], [3.6, 1.0, 0.7, 2.2], [2.0, 1.2, 0.1, 1.0]]) tube(wood, [V(x1, 0.36, 0), V((x + x1) / 2, y * 0.7, z * 0.5), V(x, y, z)], [0.12, 0.08, 0.03], 5, c);
  for (let i = 0; i < 6; i++) { const a = i * 1.05; tube(wood, [V(-2.2, 0.42, 0), V(-2.5, 0.42 + Math.sin(a) * 0.45, Math.cos(a) * 0.45), V(-2.65, 0.42 + Math.sin(a) * 0.85, Math.cos(a) * 0.85)], [0.16, 0.10, 0.03], 5, c); }      // its roots, torn out of the ground
  leafy(crown, [[2.7, 0.95, 0.5, 1.0, 0.75], [3.3, 0.85, -0.6, 0.95, 0.75], [3.9, 0.7, 0.4, 0.75, 0.75]], {fields: FIELD.oak, n: 17, size: 0.95, seed: 91, kernel: 0.7});
  return {wood: barked(wood.done(false), MADE.trunk), crown: crown.done(true)};
}
/* Herbs: a few small plants close together. */
export function herbShape() {
  const B = builder(); leafy(B, [[-0.45, 0.20, 0.1, 0.27, 1], [0.05, 0.26, -0.24, 0.31, 1], [0.46, 0.20, 0.16, 0.27, 1], [-0.12, 0.18, 0.42, 0.24, 1], [0.30, 0.17, -0.55, 0.22, 1]], {fields: FIELD.bush, n: 120, size: 0.27, seed: 95});
  return B.done(true);
}
/* The giant tree that has a name of its own: older than anyone can say, and as wide as a house with its yard. */
export function greatTree() {
  const lobes = [[0, 10.4, 0, 3.7, 0.8], [3.7, 9.5, 1.5, 2.8, 0.75], [-3.5, 9.7, 1.9, 2.9, 0.75], [0.7, 9.1, -3.9, 2.9, 0.75], [-3.3, 10.8, -2.1, 2.6, 0.8], [3.0, 11.4, -2.3, 2.6, 0.8], [0.4, 9.3, 4.1, 2.7, 0.75], [-1.0, 13.5, 0.4, 2.9, 0.8], [2.0, 13.2, 0.7, 2.5, 0.8], [0.2, 15.4, -0.4, 2.2, 0.85]];
  const wood = builder(), c = woody(BARK), crown = builder();
  tube(wood, [V(0, -0.6, 0), V(0, 0.15, 0), V(0.05, 1.1, 0), V(-0.06, 3, 0.05), V(0.1, 5.5, 0), V(0, 8.5, 0.1), V(0, 12.5, 0)], [2.0, 1.56, 1.2, 1.02, 0.9, 0.58, 0.16], 16, c);
  for (let i = 0; i < 8; i++) { const a = i * 0.79 + 0.3, r = 2.4 + 0.9 * ((i * 0.618) % 1), at = (d, y) => V(Math.cos(a + d * 0.05) * d, y, Math.sin(a + d * 0.05) * d); tube(wood, [at(0.75, 1.7), at(1.3, 0.62), at(1.9, 0.16), at(r, -0.3)], [0.42, 0.40, 0.27, 0.12], 7, c); }      // its roots, before they go into the ground
  limbs(wood, [5.2, 9.2], lobes, 0.46, c, 7);
  leafy(crown, lobes, {fields: FIELD.oak, n: 8, size: 1.55, seed: 65, kernel: 0.72});
  return {wood: barked(wood.done(false)), crown: crown.done(true), bare: twiggy(lobes, {n: 2.4, size: 1.15, seed: 67, mid: 8.8})};
}
/* The tree the wild bees live in: an old one, hollow. */
export function beeTree() {
  const lobes = [[0, 6.1, 0, 2.2, 0.82], [1.7, 5.6, 0.85, 1.6, 0.8], [-1.6, 5.8, 1.05, 1.6, 0.8], [0.2, 5.5, -1.9, 1.65, 0.8], [-0.55, 7.8, 0.1, 1.6, 0.85], [1.05, 7.3, -0.65, 1.4, 0.85]], wood = builder(), c = woody(BARK), crown = builder();
  tube(wood, [V(0, -0.5, 0), V(0, 0.15, 0), V(0.05, 1.0, 0), V(-0.05, 2.4, 0.04), V(0.06, 4.2, 0), V(0, 6.8, 0)], [0.95, 0.74, 0.60, 0.56, 0.40, 0.10], 12, c); limbs(wood, [2.9, 4.6], lobes, 0.2, c, 6);
  leafy(crown, lobes, {fields: FIELD.oak, n: 8, size: 1.25, seed: 71, kernel: 0.72});
  return {wood: barked(wood.done(false)), crown: crown.done(true), bare: twiggy(lobes, {n: 2.8, size: 1.4, seed: 73, mid: 5.0})};
}
/* A small tree as one stands in an orchard, and where its fruit hangs: [[x, y, z]]. (Made once: every orchard has the same four, turned.) */
let small = null;
export function fruitTree() {
  if (small) return small;
  const lobes = [[0, 2.2, 0, 0.98, 0.85], [0.6, 2.05, 0.3, 0.70, 0.85], [-0.58, 2.1, 0.34, 0.72, 0.85], [0.05, 2.0, -0.66, 0.70, 0.85], [-0.12, 2.9, 0.05, 0.72, 0.85]], wood = builder(), c = woody(BARK), crown = builder(), r = dice(83);
  tube(wood, [V(0, -0.3, 0), V(0, 0.05, 0), V(0.03, 0.7, 0.02), V(-0.02, 1.4, 0), V(0, 2.4, 0)], [0.17, 0.13, 0.10, 0.085, 0.03], 7, c); limbs(wood, [1.0, 1.7], lobes, 0.055, c, 4);
  leafy(crown, lobes, {fields: FIELD.bush, n: 30, size: 0.52, seed: 81, kernel: 0.76});
  const fruit = Array.from({length: 11}, (_, i) => { const y = 0.45 - 1.15 * (i + 0.5) / 11, a = i * 2.39996, q = Math.sqrt(1 - y * y); return [Math.cos(a) * q * (1.16 + 0.1 * r()), 2.25 + y * 1.0, Math.sin(a) * q * (1.16 + 0.1 * r())]; });
  return small = {wood: barked(wood.done(false)), crown: crown.done(true), bare: twiggy(lobes, {n: 8, size: 1.3, seed: 85, mid: 1.7}), fruit};
}
/* Leaves that climb a wall or stand at its foot: a few sprays lying on it. spots: [[x, y, z, how large, nx, nz (which way the
   wall looks)]]; `falls`: they come down in autumn. */
export function climber(spots, falls, seed = 1) {
  const B = builder(), r = dice(seed * 31 + 7);
  for (const [x, y, z, size, nx, nz] of spots) {
    const roll = r() * 6.283, out = V(nx, 0.25 + 0.3 * r(), nz).addScaledVector(V(-nz, 0, nx), (r() - 0.5) * 0.9).normalize(), side = V(-nz, 0, nx).addScaledVector(V(0, 1, 0), (r() - 0.5) * 1.6); side.addScaledVector(out, -side.dot(out)).normalize();
    const up = V(0, 0, 0).crossVectors(out, side), a = side.clone().multiplyScalar(Math.cos(roll)).addScaledVector(up, Math.sin(roll)), b = V(0, 0, 0).crossVectors(out, a), t = 0.72 + 0.34 * r();
    card(B, V(x + nx * 0.05, y, z + nz * 0.05), a, b, size, size, FIELD.bush[0], () => V(nx, 0.55, nz).normalize(), () => t, falls ? 0.03 + 0.94 * r() : -1, r() < 0.5);
  }
  return B.done(true);
}
/* Several of those as one: [[a shape of leaves, matrix, colour]]. */
export function plantUp(parts) {
  let n = 0, k = 0; for (const [g] of parts) { n += g.attributes.position.count; k += g.index.count; }
  const out = new THREE.BufferGeometry(), pos = new Float32Array(3 * n), nor = new Float32Array(3 * n), colr = new Float32Array(3 * n), uv = new Float32Array(2 * n), fall = new Float32Array(n), idx = new Uint32Array(k), v = V(0, 0, 0), m3 = new THREE.Matrix3();
  let at = 0, i0 = 0;
  for (const [g, m, c] of parts) {
    const p = g.attributes.position, q = g.attributes.normal, e = g.attributes.color, l = lin(c), count = p.count; if (m) m3.getNormalMatrix(m);
    for (let i = 0; i < count; i++) {
      v.fromBufferAttribute(p, i); if (m) v.applyMatrix4(m); v.toArray(pos, 3 * (at + i)); v.fromBufferAttribute(q, i); if (m) v.applyMatrix3(m3).normalize(); v.toArray(nor, 3 * (at + i));
      for (let j = 0; j < 3; j++) colr[3 * (at + i) + j] = e.array[3 * i + j] * l[j];
    }
    uv.set(g.attributes.uv.array, 2 * at); fall.set(g.attributes.aFall.array, at); for (let i = 0; i < g.index.count; i++) idx[i0 + i] = g.index.array[i] + at;
    at += count; i0 += g.index.count;
  }
  for (const [name, a, size] of [['position', pos, 3], ['normal', nor, 3], ['color', colr, 3], ['uv', uv, 2], ['aFall', fall, 1]]) out.setAttribute(name, new THREE.BufferAttribute(a, size));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  return out;
}
