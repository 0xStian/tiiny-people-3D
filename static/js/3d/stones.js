/* Stone as it breaks: a lump with flat faces and sharp edges, none like another. Each is cut out of a block by planes
   that chance has laid, as frost and falls do it; what is left between them are its faces. What the faces look like
   from close by (their cracks and layers) is worked out where they are drawn (`MADE.rock`, kit.js). */
import { THREE, merge, place } from './kit.js';
import { dice } from './trees.js';

/* A block of about [wide, high, deep] (half of each), cut by `cuts` planes: a shape without an index. `near`, `spread`:
   how close to its middle a plane may come, and how much they differ. Its corners are a little rounded for the light. */
export function chip(seed, [wide, high, deep], cuts = 13, near = 0.72, spread = 0.3) {
  const r = dice(seed * 7919 + 17), V = (x, y, z) => new THREE.Vector3(x, y, z), B = 1.25;
  let faces = [];
  for (const [n, u, v] of [[V(1, 0, 0), V(0, 1, 0), V(0, 0, 1)], [V(-1, 0, 0), V(0, 0, 1), V(0, 1, 0)], [V(0, 1, 0), V(0, 0, 1), V(1, 0, 0)], [V(0, -1, 0), V(1, 0, 0), V(0, 0, 1)], [V(0, 0, 1), V(1, 0, 0), V(0, 1, 0)], [V(0, 0, -1), V(0, 1, 0), V(1, 0, 0)]])
    faces.push({n, at: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => n.clone().multiplyScalar(B).addScaledVector(u, a * B).addScaledVector(v, b * B))});
  for (let i = 0; i < cuts; i++) {
    const y = 1 - 2 * (i + 0.5) / cuts, a = i * 2.39996 + r() * 0.9, q = Math.sqrt(1 - y * y), n = V(Math.cos(a) * q + (r() - 0.5) * 0.5, y + (r() - 0.5) * 0.5, Math.sin(a) * q + (r() - 0.5) * 0.5).normalize(), d = near + spread * r(), left = [], rim = [];
    for (const f of faces) {
      const out = [];
      for (let k = 0; k < f.at.length; k++) {
        const p = f.at[k], s = f.at[(k + 1) % f.at.length], dp = n.dot(p) - d, ds = n.dot(s) - d;
        if (dp <= 0) out.push(p);
        if ((dp < 0 && ds > 0) || (dp > 0 && ds < 0)) { const c = p.clone().lerp(s, dp / (dp - ds)); out.push(c); rim.push(c); }
      }
      if (out.length > 2) left.push({n: f.n, at: out});
    }
    if (rim.length > 2) {                          // the new face: its corners in a ring round its middle
      const m = rim.reduce((s, p) => s.add(p), V(0, 0, 0)).multiplyScalar(1 / rim.length), u = rim[0].clone().sub(m).normalize(), w = n.clone().cross(u);
      const ring = rim.map(p => { const e = p.clone().sub(m); return [Math.atan2(e.dot(w), e.dot(u)), p]; }).sort((p, q2) => p[0] - q2[0]).map(e => e[1]), own = [];
      for (const p of ring) if (!own.length || (own[own.length - 1].distanceToSquared(p) > 1e-5 && (p === ring[0] || own[0].distanceToSquared(p) > 1e-5))) own.push(p);
      if (own.length > 2) left.push({n, at: own});
    }
    faces = left;
  }
  const pos = [], nor = [], size = V(wide, high, deep), inv = V(1 / wide, 1 / high, 1 / deep), n1 = V(0, 0, 0), a = V(0, 0, 0), b = V(0, 0, 0);
  for (const f of faces) for (let k = 1; k < f.at.length - 1; k++) {
    const t = [f.at[0], f.at[k], f.at[k + 1]];
    if (a.copy(t[1]).sub(t[0]).cross(b.copy(t[2]).sub(t[0])).dot(f.n) < 0) t.reverse();
    for (const p of t) { n1.copy(p).normalize().multiplyScalar(0.3).add(f.n).multiply(inv).normalize(); pos.push(p.x * size.x, p.y * size.y, p.z * size.z); nor.push(n1.x, n1.y, n1.z); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.userData.own = true;                           // (merge() leaves the way its faces lie as it is)
  return g;
}

/* A boulder, and what has broken off it. `col`: its colour, which says that it is rock (kind: MADE.rock). */
export function boulder(seed, col) {
  const r = dice(seed * 131 + 5), parts = [[chip(seed, [1.25, 0.95, 1.05], 14), place(0, 0.52, 0, 1, 1, 1, r() * 6), col]];
  for (let i = 0; i < 2 + (seed % 2); i++) { const a = r() * 6.28, s = 0.26 + 0.24 * r(), d = 1.15 + 0.25 * r(); parts.push([chip(seed * 3 + i, [s * 1.2, s * 0.85, s], 10), place(Math.cos(a) * d, s * 0.45, Math.sin(a) * d, 1, 1, 1, r() * 6), col]); }
  return merge(parts);
}
/* A few stones lying about, none higher than a hand or two. */
export function scatter(seed, n, reach, size, col) {
  const r = dice(seed * 57 + 3), parts = [];
  for (let i = 0; i < n; i++) { const a = r() * 6.28, d = reach * Math.sqrt(r()), s = size * (0.5 + 0.7 * r()); parts.push([chip(seed * 11 + i, [s * 1.2, s * 0.75, s], 9), place(Math.cos(a) * d, s * 0.32, Math.sin(a) * d, 1, 1, 1, r() * 6), col]); }
  return parts;
}
/* A pillar of rock, wide at its foot: blocks standing on and leaning against one another. */
export function spire(seed, wide, tall, col) {
  const r = dice(seed * 71 + 9), parts = [];
  for (let y = 0, i = 0; y < tall * 0.92; i++) {
    const f = y / tall, w = wide * (1 - 0.55 * f), h = tall * (0.30 - 0.10 * f) * (0.9 + 0.3 * r());
    parts.push([chip(seed * 13 + i, [w, h * 0.62, w * (0.78 + 0.2 * r())], 12, 0.78, 0.2), place((r() - 0.5) * w * 0.35, y + h * 0.42, (r() - 0.5) * w * 0.35, 1, 1, 1, r() * 6), col]);
    y += h * 0.72;
  }
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + r(), s = wide * (0.32 + 0.22 * r()), h = tall * (0.10 + 0.22 * r()); parts.push([chip(seed * 17 + i, [s, h, s * 0.8], 11), place(Math.cos(a) * wide * 0.95, h * 0.45, Math.sin(a) * wide * 0.95, 1, 1, 1, r() * 6), col]); }
  return parts;
}
