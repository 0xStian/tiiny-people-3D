/* What people hold in their hands and carry on their backs, for whoever sees them from close by: tools with heads that
   have an edge, a woven basket, a lute with strings, firewood tied in a bundle. Each is one small shape with its
   grip at its own origin, standing up from it; its colour is the one it is given (people.js), lighter or darker where
   the shape says so. The lighter picture keeps its plain ones. */
import { THREE } from './kit.js';
import { chip } from './stones.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;
/* Corners rounded for the light where faces meet flatter than `most` (radians), and sharp where they do not. */
export function creased(g, most = 0.75) {
  const f = g.index ? g.toNonIndexed() : g, p = f.attributes.position, n = p.count, at = new Map(), face = [], a = V(0, 0, 0), b = V(0, 0, 0), c = V(0, 0, 0), least = Math.cos(most), nor = new Float32Array(n * 3);
  for (let i = 0; i < n; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); face.push(b.clone().cross(c)); }
  const key = i => [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v * 2e4)).join();
  for (let i = 0; i < n; i++) { const k = key(i); if (!at.has(k)) at.set(k, []); at.get(k).push(face[Math.floor(i / 3)]); }
  const unit = new Map(face.map(q => [q, q.clone().normalize()]));
  for (let i = 0; i < n; i++) { const own = unit.get(face[Math.floor(i / 3)]); a.set(0, 0, 0); for (const q of at.get(key(i))) if (own.dot(unit.get(q)) > least) a.add(q); a.normalize(); nor.set([a.x, a.y, a.z], 3 * i); }
  f.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  return f;
}
/* Shapes joined to one: [[shape, how light it is (1: the colour it is given; a list: [r, g, b])]]. */
export function joined(list) {
  const pos = [], nor = [], col = [];
  for (const [g0, light = 1] of list) {
    const g = g0.index ? g0.toNonIndexed() : g0, c = Array.isArray(light) ? light : [light, light, light], own = g.attributes.color;
    if (!g.attributes.normal) g.computeVertexNormals();
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
    for (let i = 0; i < g.attributes.position.count; i++) col.push(...(own ? [own.getX(i) * c[0], own.getY(i) * c[1], own.getZ(i) * c[2]] : c));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}
/* A surface through rings of as many points each, closed round; `ends`: with a face over the first and the last. */
export function loft(rings, ends = true) {
  const n = rings[0].length, pos = rings.flat(2), idx = [];
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < n; i++) { const a = r * n + i, b = r * n + (i + 1) % n; idx.push(a, b, a + n, b, b + n, a + n); }
  if (ends) for (const [r, way] of [[0, 0], [rings.length - 1, 1]]) { const m = rings[r].reduce((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n, s[2] + p[2] / n], [0, 0, 0]), k = pos.length / 3; pos.push(...m); for (let i = 0; i < n; i++) { const a = r * n + i, b = r * n + (i + 1) % n; if (way) idx.push(k, a, b); else idx.push(k, b, a); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  return g;
}
const lathe = (pts, n = 12) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.0001), y)), n);
const ring = (r, thick, n = 14, arc = TAU, m = 5) => new THREE.TorusGeometry(r, thick, m, n, arc);
const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const ball = (r, x = 0, y = 0, z = 0, a = 7, b = 5) => new THREE.SphereGeometry(r, a, b).translate(x, y, z);
const pole = (r0, r1, y0, y1, n = 8) => new THREE.CylinderGeometry(r1, r0, y1 - y0, n).translate(0, (y0 + y1) / 2, 0);
/* A bar whose thickness changes along its way: points [x, y, z, half its width across x, half its height]. */
const along = (pts, across = V(1, 0, 0)) => {
  const n = 8, rings = pts.map(([x, y, z, w, h], i) => {
    const p = pts[Math.max(0, i - 1)], q = pts[Math.min(pts.length - 1, i + 1)], way = V(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize(), up = way.clone().cross(across).normalize();
    return Array.from({length: n}, (_, k) => { const a = (k + 0.5) / n * TAU, c = Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), 0.6) * w, s = Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), 0.6) * h; return [x + across.x * c + up.x * s, y + across.y * c + up.y * s, z + across.z * c + up.z * s]; });
  });
  return creased(loft(rings), 0.9);
};
const dice = seed => { let s = seed * 9301 + 49297; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; };

export function makeGear() {
  const G = {};
  // -- the tools. The handle is a shape of its own (as long as the tool needs it), and so is the head
  G.stick = joined([[lathe([[0, -0.125], [0.017, -0.118], [0.0195, -0.095], [0.0165, -0.05], [0.0150, 0.3], [0.0165, 0.78], [0.0165, 0.875], [0, 0.88]], 8)]]);
  { const edge = y => 0.158 - 3.4 * y * y, blade = [];              // an axe: thick where it sits on the handle, wide and thin at its edge
    for (const [z, h, t] of [[-0.036, 0.034, 0.0130], [-0.028, 0.038, 0.0175], [0.022, 0.036, 0.0170], [0.060, 0.044, 0.0105], [0.105, 0.066, 0.0050], [1, 0.085, 0.0008]])
      blade.push([-1, -0.5, 0, 0.5, 1].map(k => [t, 0.62 - 0.008 * (z > 0.05) + k * h, z === 1 ? edge(k * h) : z]).concat([1, 0.5, 0, -0.5, -1].map(k => [-t, 0.62 - 0.008 * (z > 0.05) + k * h, z === 1 ? edge(k * h) : z])));
    G.axe = joined([[creased(loft(blade), 0.6)], [pole(0.0135, 0.0120, 0.655, 0.672, 7), [0.5, 0.36, 0.25]]]); }
  G.pick = joined([[along([[0, 0.612, -0.275, 0.002, 0.002], [0, 0.644, -0.20, 0.008, 0.010], [0, 0.668, -0.10, 0.012, 0.015], [0, 0.676, 0, 0.021, 0.021], [0, 0.668, 0.10, 0.012, 0.015], [0, 0.644, 0.20, 0.014, 0.009], [0, 0.618, 0.265, 0.017, 0.0015]])]]);
  G.hammer = joined([[along([[0, 0.52, -0.088, 0.026, 0.026], [0, 0.52, -0.080, 0.033, 0.033], [0, 0.52, -0.045, 0.034, 0.034], [0, 0.52, -0.030, 0.026, 0.028], [0, 0.52, 0.030, 0.026, 0.028], [0, 0.52, 0.045, 0.034, 0.034], [0, 0.52, 0.080, 0.033, 0.033], [0, 0.52, 0.088, 0.026, 0.026]])]]);
  G.hoe = joined([[along([[0, 1.12, 0, 0.012, 0.012], [0, 1.115, 0.035, 0.009, 0.009], [0, 1.09, 0.062, 0.010, 0.006]])], [creased(loft([[[-0.030, 1.098, 0.050], [0.030, 1.098, 0.050], [0.030, 1.094, 0.058], [-0.030, 1.094, 0.058]], [[-0.066, 1.062, 0.078], [0.066, 1.062, 0.078], [0.066, 1.058, 0.084], [-0.066, 1.058, 0.084]], [[-0.082, 0.990, 0.112], [0.082, 0.990, 0.112], [0.082, 0.989, 0.114], [-0.082, 0.989, 0.114]]]), 0.5)]]);
  G.fork = joined([[along([[0, 0.68, 0, 0.015, 0.015], [0.022, 0.735, 0, 0.012, 0.012], [0.062, 0.80, 0.004, 0.006, 0.006]])], [along([[0, 0.68, 0, 0.015, 0.015], [-0.026, 0.728, 0, 0.012, 0.012], [-0.070, 0.785, -0.004, 0.006, 0.006]])]]);
  G.line = joined([[new THREE.CylinderGeometry(0.0022, 0.0022, 1.5, 3).translate(0, -0.75, 0)]]);
  G.float = joined([[ball(0.024, 0, 0, 0, 9, 7)], [pole(0.003, 0.003, 0, 0.07, 4), 1.3]]);
  // -- baskets, buckets, lanterns: hung from the hand
  const woven = (() => {                           // staves with withies wound round them, over and under by turns
    const n = 18, rows = 8, pts = [], idx = [], col = [], R = t => 0.108 + 0.046 * Math.sin(t * 1.9), at = (i, j, d) => { const t = j / rows, a = i / n * TAU, r = R(t) + d; return [Math.cos(a) * r, -0.28 + 0.16 * t, Math.sin(a) * r]; };
    for (const side of [1, -1]) for (let j = 0; j <= rows; j++) for (let i = 0; i <= n; i++) { const over = (i + j) % 2; pts.push(...at(i, j, side > 0 ? (over ? 0.0045 : -0.0030) : -0.009)); const k = side > 0 ? (over ? 1.12 : 0.62) : 0.55; col.push(k, k, k); }
    const w = n + 1, half = (rows + 1) * w;
    for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const a = j * w + i, b = a + 1, c = a + w, d = c + 1; idx.push(a, c, b, b, c, d); const q = half; idx.push(a + q, b + q, c + q, b + q, d + q, c + q); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g; })();
  G.basket = joined([[woven], [new THREE.CircleGeometry(0.104, 14).rotateX(-Math.PI / 2).translate(0, -0.272, 0), 0.5], [new THREE.CircleGeometry(0.108, 14).rotateX(Math.PI / 2).translate(0, -0.28, 0), 0.7], [ring(0.152, 0.0095, 18).rotateX(Math.PI / 2).translate(0, -0.120, 0), 1.05], [ring(0.150, 0.0085, 16, Math.PI, 5).scale(1, 0.86, 1).translate(0, -0.122, 0), 0.9]]);
  { const r = dice(3), list = []; for (let i = 0; i < 17; i++) { const a = i * 2.4, d = 0.120 * Math.sqrt(i / 17); list.push([ball(0.021 + 0.006 * r(), Math.cos(a) * d, -0.136 + 0.030 * (1 - d / 0.12) + 0.006 * r(), Math.sin(a) * d, 6, 4), 0.75 + 0.5 * r()]); } G.berries = joined(list); }
  G.bucket = joined([[creased(lathe([[0.083, -0.36], [0.088, -0.358], [0.112, -0.165], [0.106, -0.162], [0.082, -0.345], [0, -0.345]], 13), 0.5)], ...[-0.335, -0.215].map(y => [ring(0.0905 + 0.12 * (y + 0.355), 0.0055, 13).rotateX(Math.PI / 2).translate(0, y, 0), [0.45, 0.50, 0.60]]), [ring(0.107, 0.005, 14, Math.PI, 4).scale(1, 1.35, 1).translate(0, -0.165, 0), [0.45, 0.50, 0.60]]]);
  G.water = joined([[new THREE.CircleGeometry(0.104, 13).rotateX(-Math.PI / 2).translate(0, -0.20, 0)]]);
  { const bars = []; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; bars.push([new THREE.CylinderGeometry(0.0045, 0.0045, 0.125, 4).translate(Math.cos(a) * 0.048, -0.145, Math.sin(a) * 0.048)]); }
    G.lantern = joined([...bars, [lathe([[0, -0.222], [0.052, -0.222], [0.056, -0.214], [0.054, -0.204], [0, -0.202]], 12)], [lathe([[0.060, -0.086], [0.058, -0.078], [0.030, -0.050], [0.014, -0.040], [0.012, -0.030], [0, -0.028]], 12)], [ring(0.058, 0.004, 12).rotateX(Math.PI / 2).translate(0, -0.086, 0)], [ring(0.022, 0.0035, 10).translate(0, -0.012, 0)]]);
    G.glow = joined([[lathe([[0, -0.200], [0.036, -0.198], [0.040, -0.145], [0.034, -0.092], [0, -0.090]], 10)]]); }
  // -- the lute: a round back of ribs, a flat front with its rose and bridge, a neck with the pegs bent back, strings
  { const wide = y => { const t = (y + 0.175) / 0.36; return t <= 0 || t >= 1 ? 0 : 0.152 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.72)), 0.72); }, ys = Array.from({length: 13}, (_, i) => -0.175 + 0.36 * i / 12), pts = [], idx = [], m = 8;
    for (const y of ys) for (let i = 0; i <= m; i++) { const a = Math.PI * i / m, w = Math.max(wide(y), 0.004); pts.push(Math.cos(a) * w, y, 0.018 - Math.sin(a) * w * 0.80); }
    for (let j = 0; j < 12; j++) for (let i = 0; i < m; i++) { const a = j * (m + 1) + i, b = a + 1, c = a + m + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
    const back = new THREE.BufferGeometry(); back.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); back.setIndex(idx);
    const face = new THREE.Shape(ys.map(y => new THREE.Vector2(Math.max(wide(y), 0.004), y)).concat([...ys].reverse().map(y => new THREE.Vector2(-Math.max(wide(y), 0.004), y)))), strings = [];
    for (let i = 0; i < 5; i++) strings.push([new THREE.CylinderGeometry(0.0009, 0.0009, 0.60, 3).translate((i - 2) * 0.0072, 0.175, 0.031), 1.9]);
    G.lute = joined([[creased(back, 0.55), 0.62], [new THREE.ShapeGeometry(face).translate(0, 0, 0.0185), [1.35, 1.32, 1.20]], [new THREE.CircleGeometry(0.031, 14).translate(0, 0.035, 0.0192), 0.16], [new THREE.RingGeometry(0.033, 0.038, 16).translate(0, 0.035, 0.0193), 0.5], [box(0.082, 0.012, 0.012, 0, -0.105, 0.024), 0.42],
      [creased(loft([[[-0.026, 0.16, 0.026], [0.026, 0.16, 0.026], [0.020, 0.16, 0.000], [-0.020, 0.16, 0.000]], [[-0.019, 0.46, 0.026], [0.019, 0.46, 0.026], [0.015, 0.46, 0.006], [-0.015, 0.46, 0.006]]]), 0.5), 0.46], [box(0.036, 0.125, 0.014).rotateX(-1.05).translate(0, 0.492, -0.030), 0.40],
      ...[0, 1, 2].flatMap(i => [-1, 1].map(s => [new THREE.CylinderGeometry(0.0032, 0.0050, 0.030, 5).rotateZ(Math.PI / 2).translate(s * 0.030, 0.477 + 0.014 * i, -0.004 - 0.024 * i), 0.30])), ...strings]); }
  // -- flowers in the hand
  const daisy = (x, y, z, s, turn) => { const p = []; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + turn; p.push(0, 0, 0, Math.cos(a - 0.36) * s, 0.25 * s, Math.sin(a - 0.36) * s, Math.cos(a + 0.36) * s, 0.25 * s, Math.sin(a + 0.36) * s); p.push(0, 0, 0, Math.cos(a + 0.36) * s, 0.25 * s, Math.sin(a + 0.36) * s, Math.cos(a - 0.36) * s, 0.25 * s, Math.sin(a - 0.36) * s); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((v, i) => (i % 3 === 1 ? 1 : 0)), 3)); return g.translate(x, y, z); };
  { const r = dice(7), list = []; for (let i = 0; i < 7; i++) { const a = i * 2.4, d = 0.018 + 0.022 * r(), x = Math.cos(a) * d * 1.4, z = Math.sin(a) * d * 1.4, y = 0.17 + 0.05 * r(); list.push([daisy(x, y, z, 0.024, r() * 6), i % 3 === 1 ? [1.05, 1.9, 1.5] : i % 3 ? [1, 1, 1] : [0.75, 1.2, 1.6]], [ball(0.0075, x, y + 0.003, z, 5, 4), [1.0, 1.7, 0.45]], [new THREE.CylinderGeometry(0.0022, 0.0022, y, 3).translate(0, y / 2, 0).applyMatrix4(new THREE.Matrix4().makeShear(0, 0, x / y, z / y, 0, 0)), [0.25, 1.1, 0.4]]); } G.flowers = joined(list); }
  { const list = []; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, x = Math.cos(a) * 0.107, z = Math.sin(a) * 0.112, y = 0.176 + 0.010 * Math.sin(i * 2.1); list.push([daisy(0, 0, 0, 0.026, i).rotateX(0.9).rotateY(-a + Math.PI / 2).translate(x, y, z), i % 3 ? [1, 1, 1] : [1.1, 1.8, 1.5]], [ball(0.009, x * 1.05, y + 0.004, z * 1.05, 5, 4), [1.1, 1.6, 0.4]], [daisy(0, 0, 0, 0.022, i * 0.7).rotateX(1.3).rotateY(-a - 0.26 + Math.PI / 2).translate(Math.cos(a + 0.26) * 0.106, 0.172, Math.sin(a + 0.26) * 0.111), [0.25, 1.05, 0.4]]); } G.wreath = joined(list); }
  // -- what a back carries
  const log = (r, len, x, y, z, seed) => { const g = new THREE.CylinderGeometry(r, r * 0.94, len, 9, 2), p = g.attributes.position, d = dice(seed), k = Array.from({length: 10}, () => 0.90 + 0.2 * d()); for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), q = k[Math.round((a / TAU + 1) * 9) % 9]; p.setX(i, p.getX(i) * q); p.setZ(i, p.getZ(i) * q); }
    const h = creased(g, 0.8), n = h.attributes.normal, c = []; for (let i = 0; i < n.count; i++) c.push(...(Math.abs(n.getY(i)) > 0.8 ? [1.75, 1.85, 1.75] : [0.72 + 0.2 * Math.sin(i * 1.7), 0.72, 0.74])); h.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return h.rotateZ(Math.PI / 2).translate(x, y, z); };
  G.wood = joined([[log(0.052, 0.60, 0.01, -0.02, 0.01, 1)], [log(0.046, 0.55, -0.02, -0.015, -0.085, 2)], [log(0.050, 0.62, 0, 0.072, -0.035, 3)], [log(0.040, 0.52, 0.02, 0.075, 0.048, 4)], [log(0.038, 0.50, -0.01, 0.148, 0.0, 5)], ...[-0.15, 0.16].map(x => [ring(0.108, 0.006, 14).scale(1, 1, 1).rotateY(Math.PI / 2).scale(1, 1.12, 0.92).translate(x, 0.055, -0.015), [1.5, 1.7, 1.7]])]);
  G.rock = joined([[chip(5, [0.165, 0.125, 0.13], 15)], [chip(8, [0.085, 0.070, 0.075], 11).translate(0.10, 0.10, 0.01), 1.12]]);
  { const n = 14, rings = [[0.02, -0.135], [0.095, -0.128], [0.150, -0.075], [0.158, -0.01], [0.128, 0.065], [0.062, 0.115], [0.030, 0.132], [0.046, 0.160], [0.052, 0.176]].map(([r, y], j) => Array.from({length: n}, (_, i) => { const a = i / n * TAU, fold = 1 + (j > 3 ? 0.10 + 0.05 * (j - 4) : 0.02) * Math.sin(a * 5 + j * 0.4) + 0.03 * Math.sin(a * 2 + j); return [Math.cos(a) * r * fold * 1.05, y, Math.sin(a) * r * fold * 0.84]; }));      // a sack, tied at its neck
    G.bundle = joined([[creased(loft(rings.map(r => [...r].reverse())), 1.2)], [ring(0.034, 0.007, 12).rotateX(Math.PI / 2).scale(1.05, 1, 0.9).translate(0, 0.132, 0), 0.5]]); }
  { const r = dice(11), list = []; for (let i = 0; i < 30; i++) { const a = i * 2.4, d = 0.052 * Math.sqrt(i / 30), lean = 1 + 1.1 * r(), g = new THREE.CylinderGeometry(0.0055, 0.0060, 0.74 + 0.10 * r(), 3), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const t = Math.abs(p.getY(k)) / 0.40; p.setX(k, p.getX(k) + Math.cos(a) * d * (0.55 + t * lean)); p.setZ(k, p.getZ(k) + Math.sin(a) * d * (0.55 + t * lean)); } list.push([g.translate(0, 0.12, 0), 0.75 + 0.5 * r()], [ball(0.011, 0, 0, 0, 5, 4).scale(1, 2.6, 1).translate(Math.cos(a) * d * (0.55 + lean), 0.50 + 0.04 * r(), Math.sin(a) * d * (0.55 + lean)), 1.1]); } list.push([ring(0.040, 0.009, 12).rotateX(Math.PI / 2).translate(0, 0.12, 0), 0.6]); G.sheaf = joined(list); }
  { const pts = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU * 2.6, r = 0.012 + 0.066 * i / 40; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
    const wall = []; for (let i = 0; i < 40; i++) { const [y0, z0] = pts[i], [y1, z1] = pts[i + 1]; wall.push(-0.2, y0, z0, 0.2, y0, z0, -0.2, y1, z1, 0.2, y0, z0, 0.2, y1, z1, -0.2, y1, z1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(wall, 3));
    G.roll = joined([[creased(new THREE.CylinderGeometry(0.079, 0.079, 0.4, 18, 1, true).rotateZ(Math.PI / 2), 1.0)], [creased(g, 1.0), 0.8], ...[-1, 1].map(s => [new THREE.CircleGeometry(0.076, 18).rotateY(s * Math.PI / 2).translate(s * 0.192, 0, 0), 0.62]), ...[-0.11, 0.11].map(x => [ring(0.081, 0.004, 16, TAU, 4).rotateY(Math.PI / 2).translate(x, 0, 0), [1.6, 2.2, 2.2]])]); }
  { const brick = (x, y, z, turn, k) => [along([[-0.080, 0, 0, 0.040, 0.034], [-0.076, 0, 0, 0.046, 0.040], [0.076, 0, 0, 0.046, 0.040], [0.080, 0, 0, 0.040, 0.034]], V(0, 0, 1)).rotateY(turn).translate(x, y, z), k]; G.bricks = joined([brick(-0.086, 0, 0, 0.03, 0.95), brick(0.086, 0, 0.004, -0.04, 1.05), brick(0.004, 0.084, 0, 0.06, 1), brick(-0.080, 0.166, 0.002, -0.05, 0.9), brick(0.088, 0.084, -0.10, 0.02, 1.02), brick(-0.084, 0.0, -0.10, 0.02, 0.92), brick(0.086, 0.0, -0.10, -0.02, 1.0)]); }
  G.bar = joined([-0.05, 0.05, 0].map((x, i) => [along([[-0.15, i === 2 ? 0.062 : 0, x, 0.034, 0.020], [-0.146, i === 2 ? 0.062 : 0, x, 0.038, 0.024], [0.146, i === 2 ? 0.062 : 0, x, 0.038, 0.024], [0.15, i === 2 ? 0.062 : 0, x, 0.034, 0.020]], V(0, 0, 1)), 0.9 + 0.1 * i]));
  G.jar = joined([[lathe([[0, -0.11], [0.060, -0.11], [0.082, -0.07], [0.090, -0.01], [0.072, 0.055], [0.046, 0.078], [0.046, 0.095], [0.058, 0.103]], 14)], [lathe([[0.052, 0.100], [0.050, 0.118], [0, 0.124]], 12), [1.5, 1.9, 2.3]]]);
  G.pack = joined([[along([[0, -0.235, 0, 0.13, 0.070], [0, -0.215, 0, 0.158, 0.092], [0, 0.0, 0.004, 0.170, 0.104], [0, 0.19, 0, 0.158, 0.094], [0, 0.23, 0, 0.115, 0.066]])], [along([[0, -0.02, -0.112, 0.118, 0.006], [0, 0.09, -0.116, 0.150, 0.010], [0, 0.20, -0.098, 0.158, 0.010], [0, 0.238, -0.02, 0.140, 0.010], [0, 0.236, 0.05, 0.110, 0.008]]), 0.78], ...[-0.07, 0.07].map(x => [along([[x, -0.10, -0.112, 0.012, 0.004], [x, 0.06, -0.124, 0.012, 0.004], [x, 0.21, -0.106, 0.012, 0.004]]), 0.45]),
    [creased(lathe([[0, -0.21], [0.060, -0.205], [0.072, -0.19], [0.074, 0], [0.072, 0.19], [0.060, 0.205], [0, 0.21]], 14).rotateZ(Math.PI / 2), 0.8).translate(0, 0.305, 0), [1.15, 1.35, 1.7]], ...[-0.10, 0.10].map(x => [ring(0.076, 0.006, 14, TAU, 4).rotateY(Math.PI / 2).translate(x, 0.305, 0), 0.45])]);
  G.pot = joined([[creased(lathe([[0, -0.062], [0.038, -0.058], [0.060, -0.030], [0.063, 0.004], [0.053, 0.032], [0.049, 0.036], [0.056, 0.043], [0.050, 0.046], [0.044, 0.034], [0, -0.03]], 14), 0.7)], [ring(0.052, 0.0035, 12, Math.PI, 4).translate(0, 0.038, 0)]].map(([g, k]) => [g.translate(0.2, -0.26, 0), k || 1]));
  { const nx = 18, nz = 22, pos = [], idx = [], bump = (x, z) => { const leg = 0.078 * Math.exp(-((x / 0.185) ** 6)) + 0.016 * (Math.exp(-(((x - 0.10) / 0.055) ** 2)) + Math.exp(-(((x + 0.10) / 0.055) ** 2))), trunk = 0.125 * Math.exp(-((x / 0.175) ** 4)), k = Math.min(1, Math.max(0, (0.16 - z) / 0.34)), toes = 0.052 * Math.exp(-(((z - 0.63) / 0.095) ** 2)) * Math.exp(-((x / 0.27) ** 6)) * (1 - 0.35 * Math.exp(-((x / 0.05) ** 2))); return leg * (1 - k) + trunk * k * k * (3 - 2 * k) + toes; };
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const u = (i / nx - 0.5) * 2, z = -0.60 + 1.35 * j / nz, side = Math.max(0, Math.abs(u) - 0.80) / 0.20, end = Math.max(0, z - 0.70) / 0.05, x = u * 0.40 * (1 - 0.04 * side), crease = 0.0045 * Math.sin(x * 34 + z * 9) * Math.sin(z * 21 - x * 7) + 0.004 * Math.sin(x * 13 - z * 27); pos.push(x, 0.030 + bump(x, z) + crease - 0.165 * side * side - 0.18 * end * end, z); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const top = []; for (let i = 0; i <= nx; i++) { const x = (i / nx - 0.5) * 0.80; top.push([x, 0.048 + bump(x, -0.56) - 0.11 * Math.max(0, Math.abs(x) - 0.31) / 0.09, -0.585, 0.052, 0.013]); }
    G.blanket = joined([[g], [along(top, V(0, 0, 1)), [1.9, 1.9, 1.9]]]); }      // (over whoever lies in a bed: it shows where the body and the feet are; its top turned back, linen inside)
  return G;
}
/* A stone as the fields give them: rounded, a little flat, no two alike. `size`: [half its width, height, depth]. */
export function cobble(seed, [w, h, d], detail = 2) {
  const g0 = new THREE.IcosahedronGeometry(1, detail), p = g0.attributes.position, r = dice(seed * 17 + 5), cuts = Array.from({length: 7}, (_, i) => { const y = 1 - 2 * (i + 0.5) / 7, a = i * 2.4 + r() * 2, q = Math.sqrt(1 - y * y); return [V(Math.cos(a) * q, y, Math.sin(a) * q), 0.70 + 0.26 * r()]; }), waves = Array.from({length: 5}, () => [V(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(5.5), r() * 6]), v = V(0, 0, 0);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize(); let k = 1;
    for (const [n, c] of cuts) { const s = v.dot(n); if (s > 0.05) k = Math.min(k, 1 - 0.85 * Math.max(0, 1 - c / s)); }
    let bump = 0; for (const [f, o] of waves) bump += Math.sin(v.dot(f) + o); k *= 1 + 0.030 * bump;
    p.setXYZ(i, v.x * k * w, v.y * k * h, v.z * k * d);
  }
  const g = creased(g0, 1.1); g.deleteAttribute('uv'); g.userData.own = true;
  return g;
}
/* A felled trunk, `len` long along x and `r` thick: bark all round, sawn at both ends; `seat`: hewn flat on top. Returns
   [[shape, 'bark' | 'wood' | 'heart']]. */
export function sawn(seed, r, len, seat = 0) {
  const n = 14, d = dice(seed * 23 + 7), lobes = Array.from({length: 3}, () => [1 + Math.floor(d() * 3), d() * 6, 0.03 + 0.03 * d()]), at = (i, t) => { const a = i / n * TAU; let k = 1 - 0.05 * t; for (const [m, o, by] of lobes) k += by * Math.sin(a * m + o + t * 1.3); let y = Math.sin(a) * r * k, z = Math.cos(a) * r * k; if (seat && y > r * seat) y = r * seat; return [y, z]; };
  const rows = 7, rings = Array.from({length: rows}, (_, j) => Array.from({length: n}, (_, i) => { const [y, z] = at(i, j / (rows - 1)); return [(j / (rows - 1) - 0.5) * len, y, z]; })), side = loft(rings, false), out = [[creased(side, 0.8), 'bark']];
  for (const [j, s] of [[0, -1], [rows - 1, 1]]) for (const [k, what, off] of [[0.985, 'wood', 0.0], [0.45, 'heart', 0.004]]) { const pos = [], idx = [], x = s * (len / 2 + off - (k > 0.9 ? 0.001 : 0)); pos.push(x, 0, 0); for (let i = 0; i < n; i++) { const [y, z] = at(i, j / (rows - 1)); pos.push(x, y * k, z * k); } for (let i = 0; i < n; i++) { const a = 1 + i, b = 1 + (i + 1) % n; if (s < 0) idx.push(0, a, b); else idx.push(0, b, a); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); out.push([g, what]); }
  if (seat) { const w = Math.sqrt(1 - seat * seat) * r * 0.97, g = box(len * 0.995, 0.004, w * 2, 0, r * seat + 0.001, 0); out.push([g, 'wood']); }
  return out;
}
