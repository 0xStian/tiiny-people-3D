/* What a surface looks like from close by: grass in clumps, earth with small stones in it, leaves on the forest floor,
   rock in layers with cracks, sand, gravel, the cobbles of a paved way. All of it comes from three small pictures of
   chance that are worked out here once (nothing is loaded) and laid over the land at several sizes at once, turned
   against each other, so that no pattern is seen to repeat; what a point of the ground is made of is then decided in
   the shader (GROUND, terrain.js; ROCK, kit.js, for whatever else is of stone).

   The pictures meet themselves at their edges, and each value in them is as frequent as any other: "more than 0.7"
   is always three tenths of the ground. */
import { THREE } from './kit.js';
import { chance } from './land.js';

/* One layer of smooth chance on a picture of `size` points each way: `n` hills and hollows across it. */
function layer(size, n, seed) {
  const gx = new Float32Array(n * n), gy = new Float32Array(n * n), out = new Float32Array(size * size);
  for (let i = 0; i < n * n; i++) { const a = chance(i % n, (i / n) | 0, seed) * 6.2832; gx[i] = Math.cos(a); gy[i] = Math.sin(a); }
  const at = new Int32Array(size), next = new Int32Array(size), part = new Float32Array(size), ease = new Float32Array(size);
  for (let i = 0; i < size; i++) { const x = (i + 0.5) / size * n, x0 = Math.floor(x), f = x - x0; at[i] = x0 % n; next[i] = (x0 + 1) % n; part[i] = f; ease[i] = f * f * f * (f * (f * 6 - 15) + 10); }
  for (let j = 0; j < size; j++) {
    const r0 = at[j] * n, r1 = next[j] * n, fy = part[j], ey = ease[j];
    for (let i = 0; i < size; i++) {
      const a = r0 + at[i], b = r0 + next[i], c = r1 + at[i], d = r1 + next[i], fx = part[i], ex = ease[i];
      const p = gx[a] * fx + gy[a] * fy, q = gx[b] * (fx - 1) + gy[b] * fy, r = gx[c] * fx + gy[c] * (fy - 1), s = gx[d] * (fx - 1) + gy[d] * (fy - 1);
      const u = p + (q - p) * ex, v = r + (s - r) * ex;
      out[j * size + i] = u + (v - u) * ey;
    }
  }
  return out;
}
/* Several layers, each finer and weaker than the one before. */
function layers(size, n, many, seed, fall = 0.5) {
  const out = layer(size, n, seed);
  for (let k = 1, amp = fall; k < many; k++, amp *= fall) { const l = layer(size, n << k, seed + k * 7); for (let i = 0; i < out.length; i++) out[i] += l[i] * amp; }
  return out;
}
/* The same values spread evenly over 0 to 1. */
function even(a) {
  let lo = Infinity, hi = -Infinity; for (const v of a) { if (v < lo) lo = v; if (v > hi) hi = v; }
  const bins = new Uint32Array(4096), k = 4095 / (hi - lo || 1);
  for (const v of a) bins[((v - lo) * k) | 0]++;
  const up = new Float32Array(4096); let sum = 0; for (let i = 0; i < 4096; i++) { sum += bins[i]; up[i] = sum / a.length; }
  const out = new Float32Array(a.length); for (let i = 0; i < a.length; i++) out[i] = up[((a[i] - lo) * k) | 0];
  return out;
}
/* Cells, like stones lying side by side: how far each point is from the border of its own (0 at the border), and a
   number of chance for each cell. `loose`: how far a cell's middle may lie from where a net would have it. */
function cells(size, n, seed, loose = 0.8) {
  const px = new Float32Array(n * n), py = new Float32Array(n * n), id = new Float32Array(n * n), edge = new Float32Array(size * size), tone = new Float32Array(size * size);
  for (let i = 0; i < n * n; i++) { const x = i % n, y = (i / n) | 0; px[i] = 0.5 + (chance(x, y, seed) - 0.5) * loose; py[i] = 0.5 + (chance(x, y, seed + 1) - 0.5) * loose; id[i] = chance(x, y, seed + 2); }
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const x = (i + 0.5) / size * n, y = (j + 0.5) / size * n, x0 = Math.floor(x), y0 = Math.floor(y);
    let d1 = 9, d2 = 9, who = 0;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      const k = ((y0 + b + n) % n) * n + (x0 + a + n) % n, dx = x0 + a + px[k] - x, dy = y0 + b + py[k] - y, d = dx * dx + dy * dy;
      if (d < d1) { d2 = d1; d1 = d; who = k; } else if (d < d2) d2 = d;
    }
    edge[j * size + i] = Math.sqrt(d2) - Math.sqrt(d1); tone[j * size + i] = id[who];
  }
  return {edge, tone};
}
const byte = v => (v <= 0 ? 0 : v >= 1 ? 255 : (v * 255 + 0.5) | 0);
function pictureOf(size, parts) {
  const d = new Uint8Array(size * size * 4);
  parts.forEach((p, c) => { for (let i = 0; i < size * size; i++) d[4 * i + c] = byte(p[i]); });
  const t = new THREE.DataTexture(d, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}
/* How steeply a height in a picture rises, east and south, each as 0 to 1 with 0.5 for level. */
function slopes(h, size, steep) {
  const sx = new Float32Array(size * size), sy = new Float32Array(size * size);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const k = j * size + i, r = j * size + (i + 1) % size, l = j * size + (i + size - 1) % size, d = ((j + 1) % size) * size + i, u = ((j + size - 1) % size) * size + i;
    sx[k] = 0.5 + (h[r] - h[l]) * steep; sy[k] = 0.5 + (h[d] - h[u]) * steep;
  }
  return [sx, sy];
}

let made = null;
/* The three pictures, made once and shared by everything that is drawn:
   noise   R broad shapes, G smaller ones, B grain, A cracks (how far from the nearest crack)
   stones  R a paved way's cobbles (their height: 0 in the joints), G a tone for each cobble, B pebbles, A fallen leaves
   bumps   RG how uneven ground slopes, BA how the cobbles do */
export function surfaces(low = false) {
  if (made && made.low === low) return made;
  const n = low ? 128 : 256, m = low ? 256 : 512;
  const grit = new Float32Array(n * n), fine = layer(n, low ? 32 : 64, 31); for (let i = 0; i < n * n; i++) grit[i] = 0.5 + fine[i] * 0.55 + (chance(i % n, (i / n) | 0, 77) - 0.5) * 0.5;
  const crack = cells(n, 7, 41, 0.95).edge, wob = layer(n, 16, 43); for (let i = 0; i < crack.length; i++) crack[i] = Math.max(0, crack[i] * 1.5 + wob[i] * 0.16);
  const noise = pictureOf(n, [even(layers(n, 4, 4, 11)), even(layers(n, 10, 3, 23)), grit, crack]);
  // cobbles: rounded tops, dark joints; pebbles: some of a finer net's cells, the others are bare ground
  const cob = cells(m, 9, 51, 0.62), peb = cells(m, 26, 61, 0.9), top = new Float32Array(m * m), stone = new Float32Array(m * m), rough = layer(m, 32, 67);
  for (let i = 0; i < m * m; i++) {
    const e = Math.min(1, Math.max(0, (cob.edge[i] - 0.07) / 0.34)); top[i] = Math.sqrt(e) * (0.94 + rough[i] * 0.16);
    const q = peb.tone[i] > 0.62 ? Math.min(1, Math.max(0, (peb.edge[i] - 0.12) / 0.4)) : 0; stone[i] = q > 0 ? 0.35 + 0.65 * Math.sqrt(q) * (0.7 + 0.5 * ((peb.tone[i] * 7.7) % 1)) : 0;
  }
  // leaves: small ellipses strewn about, each with a tone of its own
  const leaf = new Float32Array(m * m);
  for (let k = 0; k < (low ? 700 : 2800); k++) {
    const cx = chance(k, 3, 71) * m, cy = chance(k, 5, 72) * m, a = chance(k, 7, 73) * 6.2832, r = m / 512 * (2.8 + 3 * chance(k, 9, 74)), t = 0.35 + 0.65 * chance(k, 11, 75), ca = Math.cos(a), sa = Math.sin(a), R = Math.ceil(r);
    for (let v = -R; v <= R; v++) for (let u = -R; u <= R; u++) { const p = (u * ca + v * sa) / r, q = (-u * sa + v * ca) / (r * 0.46); if (p * p + q * q < 1) leaf[(((cy + v) | 0) + m) % m * m + (((cx + u) | 0) + m) % m] = t * (Math.abs(q) < 0.14 ? 0.8 : 1); }
  }
  const stones = pictureOf(m, [top, cob.tone, stone, leaf]);
  const lump = layers(m, 9, 5, 81, 0.56), [bx, by] = slopes(lump, m, 5.5 * m / 512), [cx, cy] = slopes(top, m, 1.6 * m / 512);
  const bumps = pictureOf(m, [bx, by, cx, cy]);
  made = {low, noise, stones, bumps, dispose() { noise.dispose(); stones.dispose(); bumps.dispose(); made = null; }};
  return made;
}
