/* Shapes modelled as if in clay: masses that run into one another, hollows pressed into them. A shape is told as a
   question that is asked of any point: how far is it from the surface (less than nothing: inside)? What is asked that
   way can be joined, cut and rounded as one likes; `skin` then lays one closed skin of small faces over it, as fine as
   it is asked to be: the same head serves for a portrait and for someone at the far end of the town.
   The people (body.js) and the animals are made this way. Everything is measured in metres. */
import { THREE } from './kit.js';

/* ---- masses: each a function of a point (x, y, z) ---- */
export const ball = (cx, cy, cz, rx, ry = rx, rz = rx) => {      // a ball, or one drawn out along the axes
  const ix = 1 / rx, iy = 1 / ry, iz = 1 / rz;
  if (rx === ry && ry === rz) return (x, y, z) => Math.sqrt((x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2) - rx;
  return (x, y, z) => { const a = (x - cx) * ix, b = (y - cy) * iy, c = (z - cz) * iz, k = Math.sqrt(a * a + b * b + c * c), g = Math.sqrt((a * ix) ** 2 + (b * iy) ** 2 + (c * iz) ** 2); return g < 1e-9 ? -Math.min(rx, ry, rz) : k * (k - 1) / g; };
};
export const rod = ([ax, ay, az], [bx, by, bz], ra, rb = ra) => {      // a limb from one point to another, round at its ends
  const dx = bx - ax, dy = by - ay, dz = bz - az, l = 1 / (dx * dx + dy * dy + dz * dz || 1e-9), dr = rb - ra;
  return (x, y, z) => { const px = x - ax, py = y - ay, pz = z - az; let h = (px * dx + py * dy + pz * dz) * l; h = h < 0 ? 0 : h > 1 ? 1 : h; return Math.sqrt((px - dx * h) ** 2 + (py - dy * h) ** 2 + (pz - dz * h) ** 2) - ra - dr * h; };
};
export const slab = (cx, cy, cz, hx, hy, hz, r = 0.005) => (x, y, z) => {      // a block with rounded edges (its halves)
  const a = Math.abs(x - cx) - hx + r, b = Math.abs(y - cy) - hy + r, c = Math.abs(z - cz) - hz + r, m = Math.max(a, b, c);
  return Math.sqrt(Math.max(a, 0) ** 2 + Math.max(b, 0) ** 2 + Math.max(c, 0) ** 2) + Math.min(m, 0) - r;
};
export const ring = (cx, cy, cz, R, r, lean = 0, squash = 1) => {      // a ring that lies level (or leans forward); squash: how deep it is for its width
  const c = Math.cos(lean), s = Math.sin(lean);
  return (x, y, z) => { const Y = y - cy, Z = z - cz, u = Y * c + Z * s, v = (Z * c - Y * s) / squash, q = Math.sqrt((x - cx) ** 2 + v * v) - R; return Math.sqrt(q * q + u * u) - r; };
};
/* ---- how they meet: k: over how many metres one runs into the other ---- */
export const soft = (a, b, k) => { const h = k - Math.abs(a - b); return h > 0 ? (a < b ? a : b) - h * h / (4 * k) : a < b ? a : b; };
export const less = (a, b, k) => -soft(-a, b, k);                 // the first without the second
export const both = (a, b, k) => -soft(-a, -b, k);                // only where both are
/* Several masses run into one: [[k, f], …], the first one's k is not asked. */
export const join = list => (x, y, z) => { let d = list[0][1](x, y, z); for (let i = 1; i < list.length; i++) d = soft(d, list[i][1](x, y, z), list[i][0]); return d; };
export const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* The skin of a shape f inside the box lo to hi, in faces about `cell` metres wide (one number, or three: a limb needs
   few faces along it and many around it): {pos, nor, idx}. The net is laid through the cells the surface passes, then
   every point of it is drawn onto the surface itself and faces as that does (`even`: as it does over so many metres
   round about, which makes it softer). */
export function skin(f, lo, hi, cell, even = 0) {
  const [cx, cy, cz] = Array.isArray(cell) ? cell : [cell, cell, cell], C = [cx, cy, cz], n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / C[i]) + 2), [nx, ny, nz] = n, nxy = nx * ny, val = new Float32Array(nxy * nz), B = 4, far = Math.hypot(cx, cy, cz) * 0.5 * (B - 1) * 1.5 + 0.004, least = Math.min(cx, cy, cz);
  const x0 = lo[0] - cx * 0.5, y0 = lo[1] - cy * 0.5, z0 = lo[2] - cz * 0.5;
  for (let kb = 0; kb < nz; kb += B) for (let jb = 0; jb < ny; jb += B) for (let ib = 0; ib < nx; ib += B) {      // (whole blocks that lie well inside or outside are not looked at point by point)
    const d = f(x0 + (ib + 1.5) * cx, y0 + (jb + 1.5) * cy, z0 + (kb + 1.5) * cz), skip = Math.abs(d) > far;
    for (let k = kb; k < Math.min(nz, kb + B); k++) for (let j = jb; j < Math.min(ny, jb + B); j++) for (let i = ib; i < Math.min(nx, ib + B); i++) val[k * nxy + j * nx + i] = skip ? d : f(x0 + i * cx, y0 + j * cy, z0 + k * cz);
  }
  const at = new Int32Array(nxy * nz).fill(-1), pos = [], idx = [], EDGE = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]], v = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const o = k * nxy + j * nx + i; let inside = 0;
    for (let c = 0; c < 8; c++) { v[c] = val[o + (c & 1) + ((c >> 1) & 1) * nx + (c >> 2) * nxy]; if (v[c] < 0) inside++; }
    if (inside === 0 || inside === 8) continue;
    let sx = 0, sy = 0, sz = 0, m = 0;
    for (const [a, b] of EDGE) if ((v[a] < 0) !== (v[b] < 0)) { const t = v[a] / (v[a] - v[b]); sx += (a & 1) + ((b & 1) - (a & 1)) * t; sy += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; sz += (a >> 2) + ((b >> 2) - (a >> 2)) * t; m++; }
    at[o] = pos.length / 3; pos.push(x0 + (i + sx / m) * cx, y0 + (j + sy / m) * cy, z0 + (k + sz / m) * cz);
  }
  const far2 = (a, b) => (pos[3 * a] - pos[3 * b]) ** 2 + (pos[3 * a + 1] - pos[3 * b + 1]) ** 2 + (pos[3 * a + 2] - pos[3 * b + 2]) ** 2;
  const quad = (a, b, c, d, turn) => {            // (cut along its shorter diagonal)
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (far2(a, c) <= far2(b, d)) { if (turn) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d); } else if (turn) idx.push(a, d, b, b, d, c); else idx.push(a, b, d, b, c, d);
  };
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {      // (from the very first layer on: a sole may lie just above it)
    const o = k * nxy + j * nx + i, s = val[o] < 0;
    if (j && k && s !== (val[o + 1] < 0)) quad(at[o - nx - nxy], at[o - nxy], at[o], at[o - nx], !s);
    if (i && k && s !== (val[o + nx] < 0)) quad(at[o - 1 - nxy], at[o - 1], at[o], at[o - nxy], !s);
    if (i && j && s !== (val[o + nxy] < 0)) quad(at[o - 1 - nx], at[o - nx], at[o], at[o - 1], !s);
  }
  const N = pos.length / 3, P = new Float32Array(pos), Q = new Float32Array(pos.length), e = Math.max(0.0012, least * 0.22), wide = Math.max(e, even);
  for (let i = 0; i < N; i++) {
    let x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2], gx = 0, gy = 1, gz = 0;
    for (let turn = 0; turn < 3; turn++) {
      const h = turn === 2 ? wide : e;
      gx = (f(x + h, y, z) - f(x - h, y, z)) / (2 * h); gy = (f(x, y + h, z) - f(x, y - h, z)) / (2 * h); gz = (f(x, y, z + h) - f(x, y, z - h)) / (2 * h);
      if (turn === 2) break;
      const g = gx * gx + gy * gy + gz * gz || 1, d = Math.max(-least * 0.6, Math.min(least * 0.6, f(x, y, z) / g)); x -= gx * d; y -= gy * d; z -= gz * d;
    }
    const l = Math.hypot(gx, gy, gz) || 1; P[3 * i] = x; P[3 * i + 1] = y; P[3 * i + 2] = z; Q[3 * i] = gx / l; Q[3 * i + 1] = gy / l; Q[3 * i + 2] = gz / l;
  }
  return {pos: P, nor: Q, idx};
}

/* Cloth that hangs: rings of `seg` points round a line, one under the other. at(t, a): the point at the height t (0: the
   top, 1: the hem), in the direction a (0: in front, a quarter turn: to the left), as [x, y, z]. from, to: only a part of the way round
   (then its edges are seen). `thick`: how thick the cloth is; its inner side goes `deep` far up again (0 to 1). */
export function hung(at, seg, rows, o = {}) {
  const {from = 0, to = Math.PI * 2, thick = 0.006, deep = 0.35} = o, open = o.from != null, cols = open ? seg + 1 : seg, pos = [], idx = [], rings = [];
  const ringOf = (t, inner) => { const start = pos.length / 3; for (let i = 0; i < cols; i++) { const a = from + (to - from) * i / seg, p = at(t, a); if (inner) { const c = at(t, a + 0.02), d = at(t, a - 0.02), nx = c[2] - d[2], nz = d[0] - c[0], l = Math.hypot(nx, nz) || 1; p[0] += nx / l * thick; p[2] += nz / l * thick; } pos.push(p[0], p[1], p[2]); } rings.push(start); };
  for (let r = 0; r <= rows; r++) ringOf(r / rows, false);
  const back = Math.max(1, Math.round(rows * deep)); for (let r = 0; r <= back; r++) ringOf(1 - r / back * deep, true);
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < seg; i++) { const a = rings[r] + i, b = rings[r] + (i + 1) % cols, c = rings[r + 1] + i, d = rings[r + 1] + (i + 1) % cols; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const out = {pos: g.attributes.position.array, nor: g.attributes.normal.array, idx, rows: rings.length, cols}; g.dispose();
  return out;
}
/* One of three.js's own shapes in the same form (moved by m, if given). */
export function plainly(g, m = null) {
  const q = g.index ? g : (() => { const c = g.clone(); c.setIndex(Array.from({length: g.attributes.position.count}, (_, i) => i)); return c; })(); if (m) q.applyMatrix4(m);
  return {pos: q.attributes.position.array, nor: q.attributes.normal.array, idx: Array.from(q.index.array)};
}
/* The same shape on the other side of the body (x to -x). */
export function mirrored(s) {
  const pos = Float32Array.from(s.pos), nor = Float32Array.from(s.nor), idx = []; for (let i = 0; i < pos.length; i += 3) { pos[i] = -pos[i]; nor[i] = -nor[i]; }
  for (let i = 0; i < s.idx.length; i += 3) idx.push(s.idx[i], s.idx[i + 2], s.idx[i + 1]);
  return {...s, pos, nor, idx};
}
/* Moved and turned by a matrix (no stretching). */
export function moved(s, m) {
  const pos = new Float32Array(s.pos.length), nor = new Float32Array(s.nor.length), v = new THREE.Vector3();
  for (let i = 0; i < pos.length; i += 3) { v.fromArray(s.pos, i).applyMatrix4(m).toArray(pos, i); v.fromArray(s.nor, i).transformDirection(m).toArray(nor, i); }
  return {...s, pos, nor};
}
