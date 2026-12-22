/* What grows in the fields, plant by plant: wheat that stands in rows and goes in waves when the wind does, cabbages,
   pumpkins, sunflowers. Which of them a field bears it has by its own number, and it keeps to it. Wheat is drawn as the
   leaves of the trees are (trees.js): small flat pictures painted here in code, three to a tuft, turned every way.

   The lighter picture keeps its rows of cones. */
import { THREE, air, lin, lit, LEAFY, weathered, picture, clamp01, MADE } from './kit.js';
import { dice, grey, leaf, levelsOf } from './trees.js';

const KIND = ['wheat', 'wheat', 'cabbage', 'wheat', 'pumpkin', 'wheat', 'sunflower'];
export const cropOf = n => KIND[n % KIND.length];

/* ---- the picture: young blades, wheat in the ear while it is green, ripe wheat, a broad leaf ---- */
const HALF = {blades: [0, 0], green: [1, 0], ripe: [0, 1], broad: [1, 1]};
function stalk(g, r, S, x, top, bend, ripe, ears) {
  const n = 14, P = f => [x + bend * f * f, S * 0.995 - (S * 0.995 - top) * f], tone = 0.60 + 0.26 * r();
  g.lineCap = 'round';
  for (let i = 0; i < n; i++) { g.strokeStyle = grey(tone * (0.72 + 0.28 * i / n), ripe ? 0.10 : 0.02); g.lineWidth = 3.6 - 1.7 * i / n; g.beginPath(); g.moveTo(...P(i / n)); g.lineTo(...P((i + 1) / n)); g.stroke(); }
  for (const f of ears ? [0.22, 0.45, 0.66] : [0.05, 0.25, 0.45, 0.62, 0.80]) if (r() < 0.85) {      // its leaves: long and narrow, out and over
    const [x0, y0] = P(f), s = r() < 0.5 ? -1 : 1, a = -Math.PI / 2 + s * (0.42 + 0.5 * r()), len = S * (0.24 + 0.14 * r()) * (ears ? 0.8 : 1.1), xe = x0 + Math.cos(a) * len, ye = y0 + Math.sin(a) * len * 0.7;
    if (xe < 4 || xe > S - 4 || ye < 4) continue;
    g.strokeStyle = grey(tone * (0.92 + 0.16 * r()), ripe ? 0.14 : 0); g.lineWidth = ripe ? 3.4 : 5; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x0 + Math.cos(a) * len * 0.45, y0 + Math.sin(a) * len * 0.8, xe, ye); g.stroke();
    g.lineWidth = 2; g.beginPath(); g.moveTo(xe, ye); g.lineTo(xe + s * 5, ye + 5); g.stroke();
  }
  if (!ears) { leaf(g, ...P(1), -Math.PI / 2 + (r() - 0.5) * 0.5, S * 0.16, 3.2, tone + 0.16, 0, 1); return; }
  const [ex, ey] = P(1), side = bend >= 0 ? 1 : -1; let a = -Math.PI / 2 + side * (0.10 + 0.25 * r()), px = ex, py = ey + 4;      // the ear: grain over grain on either side, a beard on each, and it nods
  for (let i = 0; i < 9; i++) {
    const f = i / 8, w = 5.2 * Math.sin(Math.PI * (0.18 + 0.72 * f)) + 1.4, t = 0.76 + 0.22 * r();
    for (const s of [-1, 1]) {
      g.strokeStyle = grey(t * 0.92, ripe ? 0.10 : -0.03); g.lineWidth = 1.25; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a + s * 0.34) * (22 + 9 * f), py + Math.sin(a + s * 0.34) * (22 + 9 * f)); g.stroke();
      leaf(g, px, py, a + s * 0.52, 13.5, w * 0.72, t, ripe ? 0.08 : -0.04, 0.6);
    }
    px += Math.cos(a) * 5.6; py += Math.sin(a) * 5.6; a += side * (ripe ? 0.13 : 0.05);
  }
  leaf(g, px, py, a, 11, 3, 0.9, 0.05, 0.8);
}
let sheet = null;
export function cropPicture(size = 512) {
  if (sheet) return sheet;
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d', {willReadFrequently: true}), S = size / 2, k = S / 256, on = ([X, Y], seed, fn) => { g.save(); g.translate(X * S, Y * S); g.beginPath(); g.rect(0, 0, S, S); g.clip(); g.scale(k, k); fn(dice(seed), 256); g.restore(); };
  on(HALF.blades, 3, (r, s) => { for (let i = 0; i < 26; i++) stalk(g, r, s, s * (0.07 + 0.86 * ((i * 11) % 26 + r()) / 26), s * (0.20 + 0.42 * r()), (r() - 0.5) * 34, false, false); });
  on(HALF.green, 5, (r, s) => { for (let i = 0; i < 19; i++) stalk(g, r, s, s * (0.13 + 0.74 * ((i * 7) % 19 + r()) / 19), s * (0.24 + 0.20 * r()), (r() - 0.5) * 30, false, true); });
  on(HALF.ripe, 9, (r, s) => { for (let i = 0; i < 20; i++) stalk(g, r, s, s * (0.14 + 0.72 * ((i * 7) % 20 + r()) / 20), s * (0.26 + 0.20 * r()), (r() - 0.5) * 44, true, true); });
  on(HALF.broad, 11, (r, s) => {                                 // a leaf as broad as it is long, its stalk at the foot of the picture, veins running out from it
    const P = []; for (let i = 0; i <= 60; i++) { const a = -Math.PI / 2 + (i / 60 - 0.5) * 5.4, wave = 1 + 0.05 * Math.sin(i * 1.45) + 0.03 * Math.sin(i * 3.7), R = s * 0.45 * (0.86 + 0.14 * Math.cos((i / 60 - 0.5) * 3.0)) * wave; P.push([s / 2 + Math.cos(a) * R, s * 0.53 + Math.sin(a) * R]); }
    g.fillStyle = grey(0.70, 0); g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.lineTo(s / 2, s * 0.92); g.closePath(); g.fill();
    g.save(); g.clip(); for (let i = 0; i < 260; i++) { g.fillStyle = grey(0.62 + 0.24 * r(), 0.04 * (r() - 0.5)); g.globalAlpha = 0.35; g.beginPath(); g.arc(r() * s, r() * s, 4 + 9 * r(), 0, 6.2832); g.fill(); } g.globalAlpha = 1;
    g.lineCap = 'round'; for (const [a, l] of [[0, 0.80], [0.55, 0.66], [-0.55, 0.66], [1.15, 0.52], [-1.15, 0.52]]) { const x1 = s / 2 + Math.sin(a) * s * l, y1 = s * 0.90 - Math.cos(a) * s * l; g.strokeStyle = grey(0.98, 0.02); g.lineWidth = a ? 4.2 : 6.5; g.beginPath(); g.moveTo(s / 2, s * 0.90); g.quadraticCurveTo(s / 2 + Math.sin(a) * s * l * 0.35, s * 0.90 - Math.cos(a) * s * l * 0.55, x1, y1); g.stroke(); for (const f of [0.35, 0.55, 0.75]) for (const q of [-1, 1]) { const bx = s / 2 + Math.sin(a) * s * l * f, by = s * 0.90 - Math.cos(a) * s * l * f; g.lineWidth = 2.2; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + Math.sin(a + q * 0.8) * s * 0.16, by - Math.cos(a + q * 0.8) * s * 0.16); g.stroke(); } }
    g.restore();
  });
  sheet = levelsOf(g.getImageData(0, 0, size, size).data, size, 2);
  return sheet;
}

/* ---- the plants of one field, as one shape ---- */
function cards() {
  const P = [], N = [], C = [], U = [], F = [], I = [];
  return {n: () => I.length / 3,
    /* A flat piece from a to b (its lower edge), `up` from there to its upper edge; h0, h1: how high over the ground its edges are; which of the four pictures; how light it is at the foot and at the top. */
    put(a, b, up, h0, h1, [X, Y], low, high, nor, mirror) {
      const m = 0.008, u0 = (X + m) / 2, u1 = (X + 1 - m) / 2, v0 = (Y + m) / 2, v1 = (Y + 1 - m) / 2, at = P.length / 3;
      for (const [p, k, h, c, v] of [[a, 0, h0, low, v1], [b, 1, h0, low, v1], [b, 1, h1, high, v0], [a, 0, h1, high, v0]]) { const top = h === h1 && v === v0 ? up : [0, 0, 0]; P.push(p[0] + top[0], p[1] + top[1], p[2] + top[2]); N.push(...nor); C.push(...c); U.push((k ? 1 : 0) !== (mirror ? 1 : 0) ? u1 : u0, v); F.push(h); }
      I.push(at, at + 1, at + 2, at, at + 2, at + 3);
    },
    done() {
      const g = new THREE.BufferGeometry(); for (const [name, a, size] of [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['uv', U, 2], ['aFall', F, 1]]) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(a), size));
      g.setIndex(P.length / 3 > 65535 ? new THREE.BufferAttribute(new Uint32Array(I), 1) : new THREE.BufferAttribute(new Uint16Array(I), 1)); return g;
    }};
}
const mixed = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), dim = (c, k) => c.map(v => v * k);
/* f: {kind, gr (0 to 1: how far it has grown), ripe, seed, half (metres), ground(x, z) (metres, against the field's
   middle), free(x, z) (nothing grows in the water)}. Gives {cards: a shape for `stalks`, or null; parts: what is solid,
   for merge(); tall}. */
export function growing(f) {
  const r = dice(f.seed), B = cards(), parts = [], {gr, ripe, half: H} = f, V = (x, z, up = 0) => [x, f.ground(x, z) + up, z], M = (x, y, z, turn, s = 1) => new THREE.Matrix4().makeRotationY(turn).scale(new THREE.Vector3(s, s, s)).setPosition(x, y, z);
  const rows = (dz, dx, fn) => { const nz = Math.round(2 * H / dz), nx = Math.round(2 * H / dx); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const z = -H + (j + 0.5) * 2 * H / nz, x = -H + (i + 0.5 + 0.34 * (r() - 0.5)) * 2 * H / nx, rim = Math.min(H - Math.abs(x), H - Math.abs(z)); if (f.free(x, z)) fn(x, z, rim, i, j); } };
  if (f.kind === 'wheat') {
    const pic = ripe ? HALF.ripe : gr < 0.55 ? HALF.blades : HALF.green, tall = ripe ? 1.12 : 0.16 + 0.98 * gr, tone = ripe ? [226, 184, 92] : mixed([104, 158, 60], [150, 170, 74], clamp01(gr * 1.3 - 0.4));
    rows(0.37, 0.33, (x, z, rim) => {
      if (rim < 0.3 && r() < 0.35) return;                        // (its edge is not drawn with a ruler)
      const patch = 0.5 + 0.5 * Math.sin(x * 0.9 + f.seed) * Math.sin(z * 0.8 + f.seed * 0.7), h = tall * (0.84 + 0.24 * r()) * (0.90 + 0.12 * patch) * (rim < 0.4 ? 0.86 : 1), turn = r() * 3.1416, w = 0.30 + 0.10 * gr, c = mixed(tone, ripe ? [206, 154, 66] : [120, 150, 52], 0.45 * patch * r() + 0.12), hi = dim(lin(c), 0.94 + 0.16 * r()), lo = dim(lin(c), 0.30);
      for (let q = 0; q < 3; q++) {
        const a = turn + q * 1.0472, cx = Math.cos(a), cz = Math.sin(a), lean = (r() - 0.4) * 0.26 * h, ox = -cz * 0.06, oz = cx * 0.06;
        B.put(V(x - cx * w + ox, z - cz * w + oz, -0.03), V(x + cx * w + ox, z + cz * w + oz, -0.03), [-cz * lean, h, cx * lean], 0, h, pic, lo, hi, [-cz * 0.22, 0.97, cx * 0.22], r() < 0.5);
      }
    });
    return {cards: B.done(), parts, tall};
  }
  if (f.kind === 'cabbage') {
    const s = (ripe ? 1.05 : 0.25 + 0.75 * gr) * 0.36, out = ripe ? [120, 158, 108] : [104, 152, 92], head = [176, 204, 128];
    rows(0.80, 0.62, (x, z, rim, i, j) => {
      const y = f.ground(x, z), k = s * (0.85 + 0.3 * r()), a0 = r() * 6.283, tone = mixed(out, [96, 144, 120], r());
      for (let q = 0; q < 8; q++) {                                // its leaves: the outer ones lie nearly flat, the inner ones stand round the heart
        const inner = q >= 5, a = a0 + q * (inner ? 2.094 : 1.257) + 0.3 * r(), up = inner ? 1.0 : 0.42 + 0.2 * r(), len = k * (inner ? 1.0 : 1.35), w = k * (inner ? 0.62 : 0.78), ca = Math.cos(a), sa = Math.sin(a), o = k * 0.12;
        B.put([x + ca * o + sa * w, y + 0.03, z + sa * o - ca * w], [x + ca * o - sa * w, y + 0.03, z + sa * o + ca * w], [ca * len * Math.cos(up), len * Math.sin(up), sa * len * Math.cos(up)], 0, 0.02, HALF.broad, dim(lin(tone), 0.52), dim(lin(tone), inner ? 1.12 : 0.98), [ca * 0.42, 0.9, sa * 0.42], r() < 0.5);
      }
      if (gr > 0.45) parts.push([ball(k * 0.56, 0.86), M(x, y + k * 0.42, z, a0), dim(head, 0.86 + 0.16 * r())]);
    });
    return {cards: B.done(), parts, tall: 0.45};
  }
  if (f.kind === 'pumpkin') {
    const s = ripe ? 1 : 0.35 + 0.65 * gr;
    rows(0.72, 0.62, (x, z) => {                                  // broad leaves on thin stalks, all over the ground
      const y = f.ground(x, z), x0 = x + 0.3 * (r() - 0.5), z0 = z + 0.3 * (r() - 0.5);
      for (let q = 0; q < 3; q++) { const a = r() * 6.283, ca = Math.cos(a), sa = Math.sin(a), k = s * (0.22 + 0.16 * r()), h = s * (0.10 + 0.22 * r()), tone = mixed([86, 134, 56], ripe ? [150, 146, 62] : [110, 156, 66], r()), ox = x0 + 0.24 * (r() - 0.5), oz = z0 + 0.24 * (r() - 0.5); B.put([ox + sa * k, y + h, oz - ca * k], [ox - sa * k, y + h, oz + ca * k], [ca * k * 1.9, k * 0.5, sa * k * 1.9], h * 0.4, h * 0.5, HALF.broad, dim(lin(tone), 0.72), lin(tone), [ca * 0.1, 0.99, sa * 0.1], r() < 0.5); }
    });
    if (gr > 0.5) rows(1.25, 1.15, (x, z) => {
      const x0 = x + 0.5 * (r() - 0.5), z0 = z + 0.4 * (r() - 0.5), k = (ripe ? 0.30 : 0.10 + 0.16 * gr) * (0.75 + 0.5 * r()), y = f.ground(x0, z0), tone = ripe ? mixed([226, 122, 36], [208, 96, 30], r()) : mixed([112, 144, 58], [172, 150, 54], clamp01(gr * 2 - 1) * r());
      const turn = r() * 6.283; parts.push([gourd(), M(x0, y + k * 0.60, z0, turn, k), tone]); parts.push([stem(), M(x0, y + k * 1.24, z0, turn, k), [112, 118, 62]]);
    });
    return {cards: B.done(), parts, tall: 0.5};
  }
  // sunflowers: each a stalk with broad leaves, its flower turned to the morning, as they all do
  const tall = ripe ? 1.75 : 0.25 + 1.45 * gr;
  rows(0.72, 0.55, (x, z, rim) => {
    const h = tall * (0.84 + 0.26 * r()), y = f.ground(x, z), lx = 0.05 * (r() - 0.5), a0 = r() * 6.283, green = mixed([92, 140, 56], [118, 146, 66], r());
    parts.push([thin(), new THREE.Matrix4().makeScale(0.028, h, 0.028).setPosition(x, y, z), dim(green, 0.9)]);
    for (let q = 0; q < Math.round(3 + 4 * gr); q++) { const a = a0 + q * 2.4, up = h * (0.22 + 0.62 * q / 7), k = 0.15 * (0.6 + 0.6 * gr) * (1.1 - 0.05 * q), ca = Math.cos(a), sa = Math.sin(a); B.put([x + sa * k, y + up, z - ca * k], [x - sa * k, y + up, z + ca * k], [ca * k * 2.1, -k * 0.35, sa * k * 2.1], up, up, HALF.broad, dim(lin(green), 0.62), lin(green), [ca * 0.25, 0.96, sa * 0.25], r() < 0.5); }
    if (gr > 0.7) { const m = new THREE.Matrix4().makeRotationY(0.9 + 0.5 * (r() - 0.5)).multiply(new THREE.Matrix4().makeRotationX(ripe ? 0.55 : 0.2)).setPosition(x, y + h, z), k = 0.21 * (0.85 + 0.3 * r()), S = new THREE.Matrix4().makeScale(k, k, k); parts.push([petals(), m.clone().multiply(S), mixed([244, 186, 38], [236, 160, 30], r())], [heart(), m.clone().multiply(S), [84, 56, 32]]); }
  });
  return {cards: B.done(), parts, tall};
}
const kept = new Map(), once = (key, make) => () => { if (!kept.has(key)) kept.set(key, make()); return kept.get(key); };
const own = g => { g.userData.own = true; return g; };
const balls = new Map();
function ball(rad, sy) { const key = Math.round(rad * 40) + ',' + sy; if (!balls.has(key)) { const g = new THREE.SphereGeometry(rad, 9, 6); g.scale(1, sy, 1); balls.set(key, own(g)); } return balls.get(key); }
const gourd = once('gourd', () => {                                // a pumpkin: ribs, and a hollow where its stalk was
  const g = new THREE.SphereGeometry(1, 24, 9), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = (1 - 0.10 * Math.pow(Math.abs(Math.sin(a * 4)), 0.5) * 0 - 0.11 * Math.pow(1 - Math.abs(Math.sin(a * 4)), 2.2)); p.setXYZ(i, x * k, y * 0.74 * k - 0.16 * Math.pow(Math.max(0, y), 5), z * k); }
  g.computeVertexNormals(); return own(g);
});
const stem = once('stem', () => own(new THREE.CylinderGeometry(0.07, 0.15, 0.42, 6).rotateZ(0.25)));
const thin = once('thin', () => own(new THREE.CylinderGeometry(0.7, 1, 1, 5, 1, true).translate(0, 0.5, 0)));
const petals = once('petals', () => {
  const P = []; for (let i = 0; i < 17; i++) { const a = i * 0.3696, w = 0.20, l = 1.0 + 0.10 * Math.sin(i * 2.7), q = (b, k, z) => [Math.cos(b) * k, Math.sin(b) * k, z], A = q(a - w, 0.42, 0.0), D = q(a + w, 0.42, 0.0), M = q(a, l, -0.10 + 0.08 * (i % 2)), L = q(a - w * 0.8, 0.74, 0.05), R = q(a + w * 0.8, 0.74, 0.05); for (const t of [[A, D, R], [A, R, L], [L, R, M]]) P.push(...t.flat(), ...t[0], ...t[2], ...t[1]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
});
const heart = once('heart', () => { const g = new THREE.SphereGeometry(0.47, 12, 5, 0, 6.2832, 0, 1.45).rotateX(Math.PI / 2).scale(1, 1, 0.42); const b = new THREE.CircleGeometry(0.50, 10).rotateY(Math.PI).translate(0, 0, -0.03); const p = [...g.toNonIndexed().attributes.position.array, ...b.toNonIndexed().attributes.position.array], n = [...g.toNonIndexed().attributes.normal.array, ...b.toNonIndexed().attributes.normal.array]; const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); return own(o); });

/* ---- how they are drawn ---- */
export function stalks() { return weathered(new THREE.MeshLambertMaterial({...LEAFY, map: cropPicture()}), {sway: 1, stalk: true, leaf: true, snow: 0.7}); }
/* The soil they stand in: furrows with clods, along x; one piece of the picture is three rows wide. */
export function tilth() {
  const r = dice(17), high = (g, n) => {
    g.fillStyle = 'rgb(128,128,128)'; g.fillRect(0, 0, n, n);
    for (let y = 0; y < n; y++) { const f = 0.5 - 0.5 * Math.cos(y / n * 3 * 2 * Math.PI); g.fillStyle = `rgba(${f > 0.5 ? '255,255,255' : '0,0,0'},${Math.abs(f - 0.5) * 0.85})`; g.fillRect(0, y, n, 1); }
    for (let i = 0; i < 1500; i++) { const x = r() * n, y = r() * n, s = 0.8 + 3.0 * r() * r(), v = Math.round(70 + 150 * r()); g.fillStyle = `rgba(${v},${v},${v},.5)`; for (const [a, b] of [[0, 0], [n, 0], [-n, 0], [0, n], [0, -n]]) { g.beginPath(); g.ellipse(x + a, y + b, s * 1.3, s, r() * 3, 0, 6.2832); g.fill(); } }
  };
  const bump = picture(256, high, {data: true, repeat: true}), map = picture(256, (g, n) => { high(g, n); g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(214,206,196,.42)'; g.fillRect(0, 0, n, n); }, {repeat: true});
  const m = weathered(new THREE.MeshLambertMaterial({vertexColors: true, map, bumpMap: bump, bumpScale: 5, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, transparent: true, depthWrite: false}), {snow: 0.85}), own = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {                                // (aEdge: how far in from its edge a point is, in metres; there the soil thins out, clod by clod, and what lies under it shows)
    own(sh, r);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aEdge;\nvarying float vEdge;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vEdge = aEdge;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vEdge;').replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.a = smoothstep(0.06, 0.52, vEdge + (sampledDiffuseColor.g - 0.62) * 1.5);');
  };
  m.customProgramCacheKey = () => 'tilth';
  return m;
}

/* ---- cloth that flies ---- */
/* Flags as one shape: [[x, y, z (its upper corner at the pole), how long, how high, colour], …]. Where each point goes the
   graphics card works out: all of a town's flags fly the way the wind goes, and hang when there is none. */
export function flagsOf(list) {
  const P = [], O = [], C = [], I = [], nx = 14, ny = 4;
  for (const [x, y, z, w, h, col] of list) {
    const l = lin(col), hem = lin(col.map(v => v * 0.72)), at = P.length / 3;
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) { P.push(x, y, z); O.push(w * i / nx, h * j / ny, w); C.push(...(i === 0 ? hem : l)); }
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = at + i * (ny + 1) + j, b = a + ny + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aOut', new THREE.Float32BufferAttribute(O, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((v, i) => (i % 3 === 2 ? 1 : 0)), 3)); g.setIndex(I);
  g.computeBoundingSphere(); g.boundingSphere.radius += 2; return g;
}
const FLIES = `
uniform float uWind; uniform float uTime; attribute vec3 aOut;
void tpFly(mat4 stands, vec3 pole, out vec3 to, out vec3 n) {      // where a point of the cloth is, against its pole's place (in the world's own directions), and which way it looks
  vec3 at = (stands * vec4(pole, 1.0)).xyz; float own = at.x * 0.7 + at.z * 1.1, w = clamp(0.25 + uWind * 1.5, 0.0, 1.0);
  float turn = 0.55 + 0.22 * sin(uTime * 0.31 + own * 0.05), sag = mix(1.25, 0.12, w) + 0.05 * sin(uTime * 1.3 + own), d = aOut.x, grown = smoothstep(0.0, 0.35 * aOut.z, d);
  vec3 way = vec3(cos(turn), 0.0, sin(turn)), side = vec3(-way.z, 0.0, way.x);
  float k = 7.0 / aOut.z, ph = d * k - uTime * (2.6 + 5.0 * w) + own + aOut.y * 1.4, by = (0.030 + 0.065 * w) * aOut.z * grown;
  to = (way * cos(sag) + vec3(0.0, - sin(sag), 0.0)) * d - vec3(0.0, aOut.y, 0.0) * mix(0.86, 1.0, w) + way * aOut.y * 0.10 * (1.0 - w) + side * (sin(ph) + 0.35 * sin(ph * 1.9 + 1.0)) * by;
  n = normalize(side - way * (cos(ph) + 0.66 * cos(ph * 1.9 + 1.0)) * by * k + vec3(0.0, 0.12, 0.0));
}`;
export function flying(shadow = false) {
  const m = shadow ? new THREE.MeshDepthMaterial({side: THREE.DoubleSide}) : new THREE.MeshLambertMaterial({vertexColors: true, side: THREE.DoubleSide});
  m.onBeforeCompile = sh => {
    sh.uniforms.uWind = air.wind; sh.uniforms.uTime = air.time;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>' + FLIES)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n { vec3 flyTo, flyN; tpFly(modelMatrix, position, flyTo, flyN); mat3 mm = mat3(modelMatrix); transformed = position + (flyTo * mm) / dot(mm[0], mm[0]); }')
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n { vec3 flyTo, flyN; tpFly(modelMatrix, position, flyTo, flyN); objectNormal = normalize(flyN * mat3(modelMatrix)); }');
    if (!shadow) lamp(sh);
  };
  m.customProgramCacheKey = () => (shadow ? 'flies:shadow' : 'flies');
  return m;
}
const lamp = sh => { const m = {}; lit(m); m.onBeforeCompile(sh); };      // (the light of lamps falls on it as on everything: kit.js)
