/* The shape of the land, for the picture.

   The world keeps one height for every tile (town/relief.py: the ground, or the bed under water, in decimetres) and
   its rivers, each with a water surface that only falls. From these the picture's own ground is made here: a finer
   net of heights (several to a tile) that runs smoothly from tile to tile, a little uneven where the land is rough,
   with a shallow shore where land meets water. Everything that stands or walks is set down on this ground, so
   nobody floats over it or sinks into it. Beyond the land's edge the same land lies mirrored: the picture needs
   something there, and the world itself ends at its edge.

   A river is kept by the world as the tiles it runs over, stepping from one to the one beside it. The picture makes
   a course of that: a line that rounds the corners of those steps, with the water's level along it (level where the
   river runs gently, dropping within a few steps where it falls), a bed under it and a bank on either side. The
   water's level at a place by a river is the level of the course beside it: level across the river, falling along
   it. Where a river has filled a hollow, or runs into a lake, its water stands, and its banks end.

   Measures: a place is given in tiles (x east, y south; a tile's middle is at whole numbers, as everywhere on the
   page); heights are in metres over the level of the lakes and the sea. Nothing here draws. */

const DIGITS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const VALUE = new Map([...DIGITS].map((c, i) => [c, i]));
/* The heights of a relief's rows, in decimetres, row by row (as relief.decode reads them). */
export function decode(rows) {
  const h = rows.length, w = rows[0].length >> 1, out = new Int16Array(w * h);
  for (let y = 0; y < h; y++) { const r = rows[y]; for (let x = 0; x < w; x++) out[y * w + x] = ((VALUE.get(r[2 * x]) << 6) | VALUE.get(r[2 * x + 1])) - 512; }
  return out;
}

/* Smooth chance: the same at the same place, always (nothing here asks Math.random: a land looks the same every time). */
const hash = (x, y, s) => { let n = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
export function noise(x, y, s = 0) {
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(x0, y0, s), b = hash(x0 + 1, y0, s), c = hash(x0, y0 + 1, s), d = hash(x0 + 1, y0 + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export const fbm = (x, y, s = 0) => (noise(x, y, s) * 4 + noise(x * 2.1 + 5.3, y * 2.1 + 1.7, s + 1) * 2 + noise(x * 4.3 + 2.1, y * 4.3 + 9.2, s + 2)) / 7;
export const chance = hash;

const ROUGH = {'^': 1.0, 'f': 0.26, '.': 0.13, ',': 0.07, '~': 0.05, ':': 0.03};       // how uneven each kind of ground is, in metres
export const SUB = 4;            // heights to a tile, each way
export const PAD = 18;           // tiles of mirrored land beyond the edge, each way

/* A world's land, worked out once: W is what /api/world answers (size, rows, land: {tile, relief, rivers, falls}). */
export function makeLand(W, sub = SUB) {
  const [w, h] = W.size, rows = W.rows, T = ((W.land && W.land.tile) || 80) / 10;
  const G = W.land ? decode(W.land.relief) : new Int16Array(w * h).fill(8);
  const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
  const mir = (i, n) => { if (i < 0) i = -1 - i; if (i >= n) i = 2 * n - 1 - i; return i < 0 ? 0 : i >= n ? n - 1 : i; };      // the land mirrored beyond its edge
  // the water on each tile: its surface (metres), and for a river which way it runs
  const surf = new Float32Array(w * h).fill(NaN), river = new Int16Array(w * h).fill(-1), flow = new Float32Array(w * h * 2), fall = new Float32Array(w * h), pool = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (rows[y][x] === '~') surf[y * w + x] = 0;
  const rivers = (W.land && W.land.rivers) || [];
  rivers.forEach((r, k) => r.tiles.forEach(([x, y], i) => {
    const j = y * w + x, next = r.tiles[i + 1] || (r.end && r.end.pos) || r.tiles[i], prev = r.tiles[i - 1] || r.tiles[i];
    surf[j] = r.surface[i] / 10; river[j] = k;
    let dx = next[0] - prev[0], dy = next[1] - prev[1]; const len = Math.hypot(dx, dy) || 1;
    flow[2 * j] = dx / len; flow[2 * j + 1] = dy / len;
    const below = i + 1 < r.tiles.length ? r.surface[i + 1] : r.end ? r.end.surface : r.surface[i];
    fall[j] = Math.max(0, (r.surface[i] - below) / 10);        // how far the water drops from this tile to the next (metres)
  }));
  for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) {       // where a river has filled a hollow, its water stands: a pool, not a current (four of its tiles in a square, at one level)
    const j = y * w + x, four = [j, j + 1, j + w, j + w + 1];
    if (river[j] >= 0 && four.every(k => river[k] === river[j] && surf[k] === surf[j])) for (const k of four) pool[k] = 1;
  }
  // Where a river runs beside water that stands no higher than it does, with no bank between the two, it has come to
  // that water, and falls into it there. (The world lets it go on stepping down from tile to tile, through a hollow it
  // has itself filled to the brim: drawn so, it ran on a dam through the middle of its own lake.)
  const joined = new Uint8Array(w * h), meets = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const j = y * w + x;
    if (river[j] < 0 || pool[j]) continue;
    let lvl = NaN;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const k = (y + dy) * w + x + dx;
      if (inside(x + dx, y + dy) && !Number.isNaN(surf[k]) && (river[k] < 0 || pool[k]) && surf[k] <= surf[j] + 0.001 && !(surf[k] >= lvl)) lvl = surf[k];
    }
    if (!Number.isNaN(lvl)) meets.push([j, lvl]);
  }
  for (const [j, lvl] of meets) { surf[j] = lvl; pool[j] = joined[j] = 1; }
  const falls = ((W.land && W.land.falls) || []).filter(f => ![f.at, f.to].some(([x, y]) => inside(x, y) && joined[y * w + x]));      // (the falls it had on that dam are gone; the one into the water is another)
  rivers.forEach(r => r.tiles.forEach(([x, y], i) => {
    const j = y * w + x, next = r.tiles[i + 1], n = next ? next[1] * w + next[0] : -1;
    if (n < 0 || joined[j] || !joined[n]) return;
    fall[j] = Math.max(0, surf[j] - surf[n]);
    if (fall[j] >= 1.5) falls.push({at: [x, y], to: next, drop: Math.round(10 * fall[j]), foot: Math.round(10 * surf[n])});
  }));
  for (let j = 0; j < w * h; j++) if (pool[j]) { flow[2 * j] = flow[2 * j + 1] = 0; if (joined[j]) fall[j] = 0; }
  const wet = j => !Number.isNaN(surf[j]);
  const runs = j => river[j] >= 0 && !pool[j];                     // a tile of a river whose water runs
  const calm = new Float32Array(w * h).fill(NaN);                  // the level of water that stands: a lake, the sea, a hollow a river has filled
  for (let j = 0; j < w * h; j++) if (wet(j) && !runs(j)) calm[j] = surf[j];
  // the ground the picture is made from, tile by tile: the world's own, with a shallow first step into a lake (the
  // world's lake beds drop at once: a house on the shore would stand with its feet in the water)
  const ctl = new Float32Array(w * h), floor = new Float32Array(w * h);      // (floor: the same, but where a river runs the valley's floor it runs over: its bed is cut into that along its course, further down)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const j = y * w + x; let g = G[j] / 10;
    if (wet(j) && river[j] < 0) {
      let shore = false;
      for (let dy = -1; dy <= 1 && !shore; dy++) for (let dx = -1; dx <= 1; dx++) if (inside(x + dx, y + dy) && !wet((y + dy) * w + x + dx)) { shore = true; break; }
      g = Math.min(-0.3, shore ? Math.max(g, -0.6) : g);
    } else if (!wet(j)) {
      g = Math.max(g, 0.25);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const k = (y + dy) * w + x + dx; if (inside(x + dx, y + dy) && pool[k]) g = Math.max(g, surf[k] + 0.25); }      // (the shore of a hollow a river has filled: a step over its water, as a lake's is)
    } else g = surf[j] - (rows[y][x] === ':' ? 0.3 : pool[j] ? 1.1 : 0.95);      // a river's bed: deep enough to hold its water (the world's own is a hand deep), shallow where it is waded
    ctl[j] = g; floor[j] = runs(j) ? surf[j] + 0.12 : g;
  }
  const at = (i, j) => ctl[mir(j, h) * w + mir(i, w)];
  const ch = (i, j) => rows[mir(j, h)][mir(i, w)];
  const surfAt = (i, j) => surf[mir(j, h) * w + mir(i, w)];
  const seed = (W.seed | 0) % 9973;
  /* A place moved a little, as a shore or a bank wanders: not at all at a tile's middle (where the world's own
     height holds, and things stand), most half-way between two. So that no shore runs straight along the tiles. */
  function wander(x, y) {
    const d = Math.max(Math.abs(x - Math.round(x)), Math.abs(y - Math.round(y))), t = Math.min(1, Math.max(0, (d - 0.06) / 0.36)), m = t * t * (3 - 2 * t) * 0.34;
    return [x + (fbm(x * 0.62 + 17.3, y * 0.62 + 4.1, seed + 11) - 0.5) * 2 * m, y + (fbm(x * 0.62 + 91.7, y * 0.62 + 33.9, seed + 12) - 0.5) * 2 * m];
  }
  const even = (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
    return (at(i, j) * (1 - fx) + at(i + 1, j) * fx) * (1 - fy) + (at(i, j + 1) * (1 - fx) + at(i + 1, j + 1) * fx) * fy;
  };
  /* Between the tiles' middles: the ground at any place, before it is smoothed and made uneven. */
  function plain(x, y) { const [u, v] = wander(x, y); return even(u, v); }
  /* The same, with the valley's floor where a river runs (its bed is not in it yet). */
  function open(x, y) {
    const [u, v] = wander(x, y), i = Math.floor(u), j = Math.floor(v), fx = u - i, fy = v - j, F = (a, b) => floor[mir(b, h) * w + mir(a, w)];
    return (F(i, j) * (1 - fx) + F(i + 1, j) * fx) * (1 - fy) + (F(i, j + 1) * (1 - fx) + F(i + 1, j + 1) * fx) * fy;
  }
  /* How much of each kind of ground lies at a place: [[char, share], …] of the four tiles round it. */
  function kinds(x0, y0) {
    const [x, y] = wander(x0, y0), i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
    return [[ch(i, j), (1 - fx) * (1 - fy)], [ch(i + 1, j), fx * (1 - fy)], [ch(i, j + 1), (1 - fx) * fy], [ch(i + 1, j + 1), fx * fy]];
  }
  /* Water between the tiles that have some, as the tiles lie: its surface at a place (NaN where none is near), and
     how much of the ground round the place is water (0 to 1). `of`: which tiles count (all that have water; or only
     those where it stands). */
  function between(of, x, y) {
    const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
    let s = 0, k = 0;
    for (let n = 0; n < 4; n++) {
      const v = of[mir(j + (n >> 1), h) * w + mir(i + (n & 1), w)];
      if (!Number.isNaN(v)) { const wt = (n & 1 ? fx : 1 - fx) * (n >> 1 ? fy : 1 - fy); s += v * wt; k += wt; }
    }
    return k > 1e-9 ? [s / k, k] : [NaN, 0];
  }
  // the fine net over the land itself (the mirrored land beyond is drawn coarser, from plain())
  const fw = w * sub + 1, fh = h * sub + 1, H = new Float32Array(fw * fh), tmp = new Float32Array(fw * fh);
  for (let fj = 0; fj < fh; fj++) for (let fi = 0; fi < fw; fi++) H[fj * fw + fi] = open(fi / sub - 0.5, fj / sub - 0.5);
  for (let pass = 0; pass < 2; pass++) {            // smoothed: no edges where the tiles meet
    for (let fj = 0; fj < fh; fj++) for (let fi = 0; fi < fw; fi++) { const k = fj * fw + fi; tmp[k] = (H[fj * fw + Math.max(0, fi - 1)] + 2 * H[k] + H[fj * fw + Math.min(fw - 1, fi + 1)]) / 4; }
    for (let fj = 0; fj < fh; fj++) for (let fi = 0; fi < fw; fi++) { const k = fj * fw + fi; H[k] = (tmp[Math.max(0, fj - 1) * fw + fi] + 2 * tmp[k] + tmp[Math.min(fh - 1, fj + 1) * fw + fi]) / 4; }
  }

  // -- the mountains --------------------------------------------------------------------------------------------------
  // The world gives a mountain one height every eight metres; smoothed, that is a sugarloaf. Rain and frost have cut a
  // real one: gullies run down its faces with ribs between them, large ones that part into smaller ones. They are cut
  // here by moving every point of a face a little down or up its slope, by turns along the face: what is level stays
  // as it is by itself, and a steep face is moved the most. Only where nobody can stand (the world's own rule: the land
  // across a tile rises by more than half its width): everywhere else, and at the water, each tile's middle keeps its
  // height. Its top gets crags, for the same reason.
  const steepOf = new Float32Array(w * h), high0 = new Float32Array(fw * fh), sm0 = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  let faces = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const L = (i, j) => { const k = mir(j, h) * w + mir(i, w); return wet(k) ? surf[k] : ctl[k]; }, k = y * w + x;
    if (wet(k)) continue;
    const f = Math.hypot(L(x + 1, y) - L(x - 1, y), L(x, y + 1) - L(x, y - 1)) / (2 * T); let by = false;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (inside(x + a, y + b) && wet((y + b) * w + x + a)) by = true;
    steepOf[k] = by ? 0 : sm0(0.5, 0.85, f); if (steepOf[k] > 0) faces++;
  }
  // (a mountain's top may be level enough to stand on, but nobody gets up there: it is cut like its faces)
  if (faces) {
    const seen = new Uint8Array(w * h), lie = k => (wet(k) ? surf[k] : ctl[k]);
    for (let k0 = 0; k0 < w * h; k0++) {
      if (seen[k0] || wet(k0) || steepOf[k0] > 0 || rows[(k0 / w) | 0][k0 % w] !== '^') continue;
      const part = [k0]; seen[k0] = 1; let bare = true;
      for (let q = 0; q < part.length; q++) {
        const k = part[q], x = k % w, y = (k / w) | 0;
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = (y + b) * w + x + a; if (inside(x + a, y + b) && !seen[n] && !wet(n) && !(steepOf[n] > 0) && Math.abs(lie(n) - lie(k)) <= 0.6 * T) { seen[n] = 1; part.push(n); if (rows[y + b][x + a] !== '^') bare = false; } }
      }
      if (bare && part.length < 80 && part.every(k => lie(k) > 24)) for (const k of part) steepOf[k] = 1;
    }
  }
  if (faces) {
    const steepAt = (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, S = (a, b) => steepOf[mir(b, h) * w + mir(a, w)]; return (S(i, j) * (1 - fx) + S(i + 1, j) * fx) * (1 - fy) + (S(i, j + 1) * (1 - fx) + S(i + 1, j + 1) * fx) * fy; };
    // which way is down, as the whole of a face lies (not as its last metre does)
    high0.set(H);
    for (let pass = 0; pass < 2 * sub; pass++) {
      for (let fj = 0; fj < fh; fj++) for (let fi = 0; fi < fw; fi++) { const k = fj * fw + fi; tmp[k] = (high0[fj * fw + Math.max(0, fi - 1)] + 2 * high0[k] + high0[fj * fw + Math.min(fw - 1, fi + 1)]) / 4; }
      for (let fj = 0; fj < fh; fj++) for (let fi = 0; fi < fw; fi++) { const k = fj * fw + fi; high0[k] = (tmp[Math.max(0, fj - 1) * fw + fi] + 2 * tmp[k] + tmp[Math.min(fh - 1, fj + 1) * fw + fi]) / 4; }
    }
    const height = (u, v) => { u = Math.min(fw - 1.001, Math.max(0, u)); v = Math.min(fh - 1.001, Math.max(0, v)); const i = Math.floor(u), j = Math.floor(v), fx = u - i, fy = v - j, k = j * fw + i; return (H[k] * (1 - fx) + H[k + 1] * fx) * (1 - fy) + (H[k + fw] * (1 - fx) + H[k + fw + 1] * fx) * fy; };
    /* Gullies (1) and ribs (-1) at a place, `long` metres from one to the next, running down the way (dx, dy): strokes
       round points strewn about, each stroke along the slope, blended into one another. */
    const gully = (px, py, dx, dy, long, seed2) => {
      const u = px / long, v = py / long, i0 = Math.floor(u), j0 = Math.floor(v); let sum = 0, all = 0;
      for (let b = -1; b <= 2; b++) for (let a = -1; a <= 2; a++) {
        const i = i0 + a, j = j0 + b, qx = u - i + (hash(i, j, seed2) - 0.5) * 0.7, qy = v - j + (hash(i, j, seed2 + 1) - 0.5) * 0.7, k = Math.exp(-(qx * qx + qy * qy) * 2.2);
        sum += k * Math.cos((qx * -dy + qy * dx) * 6.2832); all += k;
      }
      return sum / all;
    };
    const moved = new Float32Array(fw * fh), step = T / sub, OCT = [[74, 0.12], [37, 0.135], [17, 0.12], [8.5, 0.09]].filter(([l]) => l > 3.4 * step);
    for (let fj = 0; fj < fh; fj++) for (let fi = 0; fi < fw; fi++) {
      const k = fj * fw + fi, x = fi / sub - 0.5, y = fj / sub - 0.5, face = steepAt(x, y); moved[k] = H[k];
      if (face < 0.01) continue;
      const i1 = Math.min(fw - 1, fi + 1), i9 = Math.max(0, fi - 1), j1 = Math.min(fh - 1, fj + 1), j9 = Math.max(0, fj - 1);
      let gx = high0[fj * fw + i1] - high0[fj * fw + i9], gy = high0[j1 * fw + fi] - high0[j9 * fw + fi]; const len = Math.hypot(gx, gy) || 1e-6; gx /= -len; gy /= -len;      // (downhill)
      let off = 0, dx = gx, dy = gy;
      OCT.forEach(([long, much], o) => {
        const e = gully(x * T, y * T, dx, dy, long, seed + 31 + 2 * o), c = e > 0 ? e : -Math.pow(-e, 0.7);      // (a rib is narrow, a gully wide)
        off += c * much * long;
        const turn = e * 0.35; [dx, dy] = [dx * Math.cos(turn) - dy * Math.sin(turn), dx * Math.sin(turn) + dy * Math.cos(turn)];      // (the smaller ones run into the larger)
      });
      const u = fi + gx * off * face / step, v = fj + gy * off * face / step, low = height(u, v);
      moved[k] = H[k] + (low - H[k]) * Math.min(1, face * 1.6);
      const crag = 1 - Math.abs(2 * noise(x * 0.55 + 7.7, y * 0.55 + 3.1, seed + 41) - 1), small = 1 - Math.abs(2 * noise(x * 1.3 + 2.7, y * 1.3 + 9.1, seed + 42) - 1), tall = sm0(0.4, 1, face) * sm0(18, 60, H[k]);
      moved[k] += tall * ((crag * crag - 0.4) * 15 + (small * small - 0.4) * 5) * Math.min(1, H[k] / 90);                         // crags
    }
    H.set(moved);
  }
  /* Beyond the land's edge whatever stands high sinks, the lower the further out, until it is no higher than the
     country round about where the picture lets the land go: a mountain that faded out before the sky was a ghost there. */
  const LEVEL = [...ctl].sort((a, b) => a - b)[Math.floor(w * h / 2)] + 2;
  function sunk(g, x, y) { const out = Math.max(-0.5 - x, x - (w - 0.5), -0.5 - y, y - (h - 0.5)); return g <= LEVEL || !(out > 0.5) ? g : LEVEL + (g - LEVEL) * (1 - sm0(0.5, PAD - 9, out)); }
  /* The ground beyond the land's edge: the same land mirrored; its mountains as they have been cut. */
  const past = (x, y) => sunk(mirrored(x, y), x, y);
  function mirrored(x, y) {
    const g = plain(x, y); if (!faces) return g;
    const mx = x < -0.5 ? -1 - x : x > w - 0.5 ? 2 * w - 1 - x : x, my = y < -0.5 ? -1 - y : y > h - 0.5 ? 2 * h - 1 - y : y, i = Math.round(mx), j = Math.round(my);
    let face = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (inside(i + a, j + b)) face = Math.max(face, steepOf[(j + b) * w + i + a]);
    if (face < 0.01) return g;
    const u = Math.min(fw - 1.001, Math.max(0, (mx + 0.5) * sub)), v = Math.min(fh - 1.001, Math.max(0, (my + 0.5) * sub)), a = Math.floor(u), b = Math.floor(v), fx = u - a, fy = v - b, k = b * fw + a;
    return g + ((H[k] * (1 - fx) + H[k + 1] * fx) * (1 - fy) + (H[k + fw] * (1 - fx) + H[k + fw + 1] * fx) * fy - g) * Math.min(1, face * 2);
  }

  // -- the rivers, each along its course ----------------------------------------------------------------------------
  // cell: the fine net's step, in tiles. HALF: half a river's width. BANK: how far beyond the water's edge its bank
  // is the river's own (after that the land is as it was): it ends before the middle of the tile beside it, where the
  // world's own height holds (and a house or a tree stands). WIDE: how far from its course its water is laid; the
  // picture cuts it off at the river's edge (water.js), so that the edge is as smooth as the course however coarse
  // the net is (the lighter picture's has a point every four metres).
  const cell = 1 / sub, HALF = 0.38, BANK = Math.max(0.6 * cell, Math.min(1.5 * cell, 0.8 - HALF)), ZONE = HALF + BANK, WIDE = Math.max(ZONE, HALF * 1.12 + 1.42 * cell);
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const courses = [];
  rivers.forEach((r, k) => {
    const n = r.tiles.length, pts = r.tiles.map(([x, y], i) => ({x, y, s: joined[y * w + x] ? surf[y * w + x] : r.surface[i] / 10, still: !!pool[y * w + x], ford: rows[y][x] === ':'}));
    if (!n) return;
    const end = r.end || {kind: 'edge'}, last = pts[n - 1];
    if (end.kind !== 'edge' && end.pos) pts.push({x: end.pos[0], y: end.pos[1], s: Math.min(last.s, end.surface / 10), still: true, ford: false});      // into the lake, the sea or the river it ends in
    else {                                                        // over the land's edge, the way it was going
      const b = pts[n - 2] || last; let dx = last.x - b.x, dy = last.y - b.y;
      if (last.x === 0) [dx, dy] = [-1, 0]; else if (last.x === w - 1) [dx, dy] = [1, 0]; else if (last.y === 0) [dx, dy] = [0, -1]; else if (last.y === h - 1) [dx, dy] = [0, 1];
      if (dx || dy) pts.push({x: last.x + dx, y: last.y + dy, s: last.s, still: false, ford: false});
    }
    for (let i = 0; i < pts.length;) {                            // every stretch where its water runs, with the still water it comes out of and goes into
      if (pts[i].still) { i++; continue; }
      let j = i; while (j < pts.length && !pts[j].still) j++;
      const run = pts.slice(Math.max(0, i - 1), Math.min(pts.length, j + 1));
      if (run.length >= 2) {
        let P = run.map((p, u) => [p.x, p.y, u]);
        for (let it = 0; it < 2; it++) {                          // the corners of its steps cut off, twice: a bend, not a stair
          const Q = [P[0]];
          for (let q = 0; q < P.length - 1; q++) { const a = P[q], b = P[q + 1]; Q.push([0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1], 0.75 * a[2] + 0.25 * b[2]], [0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1], 0.25 * a[2] + 0.75 * b[2]]); }
          Q.push(P[P.length - 1]); P = Q;
        }
        const s = run.map(p => p.s), deep = run.map(p => (p.ford ? 0.3 : p.still ? 1.1 : 0.95)), m = s.length;
        const part = u => { const i0 = Math.max(0, Math.min(m - 2, Math.floor(u))); return [i0, Math.max(0, Math.min(1, u - i0))]; };
        const lvl = u => { const [i0, f] = part(u), drop = s[i0] - s[i0 + 1]; return s[i0] - drop * (drop >= 1.5 ? sm(0.3, 0.7, f) : sm(0.06, 0.94, f)); };      // (a drop of a man's height and more is a fall: the water keeps its level up to the edge, and goes down in a few steps)
        courses.push({river: k, P, lvl, deep: u => { const [i0, f] = part(u); return deep[i0] + (deep[i0 + 1] - deep[i0]) * f; }, steep: u => Math.max(0, lvl(u - 0.07) - lvl(u + 0.07)) / (0.14 * T)});
      }
      i = j;
    }
  });
  // for every point of the net near a course: how far from it, where along it, which way it runs there
  const RD = new Float32Array(fw * fh).fill(1e9), RU = new Float32Array(fw * fh), RC = new Int16Array(fw * fh).fill(-1), RX = new Float32Array(fw * fh), RY = new Float32Array(fw * fh), RL = new Float32Array(fw * fh).fill(NaN);
  const bent = (x, y) => [x + (fbm(x * 0.9 + 3.3, y * 0.9 + 8.1, seed + 21) - 0.5) * 0.2, y + (fbm(x * 0.9 + 51.7, y * 0.9 + 23.9, seed + 22) - 0.5) * 0.2];      // (a bank wanders a little: no river is drawn with a ruler)
  const far = WIDE + 0.12;
  courses.forEach((C, ci) => {
    for (let q = 0; q < C.P.length - 1; q++) {
      const [ax, ay, au] = C.P[q], [bx, by, bu] = C.P[q + 1], ex = bx - ax, ey = by - ay, l2 = ex * ex + ey * ey || 1e-9, len = Math.sqrt(l2);
      const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - far + 0.5) * sub)), i1 = Math.min(fw - 1, Math.ceil((Math.max(ax, bx) + far + 0.5) * sub));
      const j0 = Math.max(0, Math.floor((Math.min(ay, by) - far + 0.5) * sub)), j1 = Math.min(fh - 1, Math.ceil((Math.max(ay, by) + far + 0.5) * sub));
      for (let fj = j0; fj <= j1; fj++) for (let fi = i0; fi <= i1; fi++) {
        const [x, y] = bent(fi / sub - 0.5, fj / sub - 0.5), k = fj * fw + fi;
        let t = ((x - ax) * ex + (y - ay) * ey) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const d = Math.hypot(x - ax - t * ex, y - ay - t * ey);
        if (d < RD[k]) { RD[k] = d; RU[k] = au + t * (bu - au); RC[k] = ci; RX[k] = ex / len; RY[k] = ey / len; }
      }
    }
  });
  for (let k = 0; k < fw * fh; k++) if (RC[k] >= 0 && RD[k] < far) RL[k] = courses[RC[k]].lvl(RU[k]);
  for (let pass = 0; pass < 2; pass++) {            // (inside a bend the nearest stretch changes from one point to the next: the levels are evened out there)
    for (let fj = 0; fj < fh; fj++) for (let fi = 0; fi < fw; fi++) {
      const k = fj * fw + fi; tmp[k] = RL[k];
      if (Number.isNaN(RL[k])) continue;
      let s = 2 * RL[k], n = 2;
      for (const k2 of [fi > 0 ? k - 1 : -1, fi < fw - 1 ? k + 1 : -1, fj > 0 ? k - fw : -1, fj < fh - 1 ? k + fw : -1]) if (k2 >= 0 && !Number.isNaN(RL[k2])) { s += RL[k2]; n++; }
      tmp[k] = s / n;
    }
    for (let k = 0; k < fw * fh; k++) RL[k] = tmp[k];
  }
  // its bed and its banks, cut into the land; and the water of every point of the net (WL: its level, NaN where none
  // is; WP: how much the ground there has of water's edge, 0 to 1; WF: which way it runs and how fast; WS: how steeply)
  const WL = new Float32Array(fw * fh).fill(NaN), WP = new Float32Array(fw * fh), WF = new Float32Array(fw * fh * 2), WS = new Float32Array(fw * fh), WR = new Float32Array(fw * fh);
  const WE = new Float32Array(fw * fh).fill(-1);                   // how far a point lies beyond a river's edge (tiles; under 0: in the river; -1 where no river runs)
  const WT = new Float32Array(fw * fh);                            // how much of the water near a point is water that stands (a lake's, a hollow's: 0 to 1): there its shore is its edge
  const keepOver = new Float32Array(fw * fh).fill(-1e9);           // (what a river's bank keeps over, however uneven the ground is made after this)
  for (let fj = 0; fj < fh; fj++) for (let fi = 0; fi < fw; fi++) {
    const k = fj * fw + fi, x = fi / sub - 0.5, y = fj / sub - 0.5, [sl, sk] = between(calm, x, y), d = RD[k];
    if (d < WIDE && !Number.isNaN(RL[k])) {
      const C = courses[RC[k]], L0 = RL[k], half = HALF * (0.9 + 0.22 * fbm(x * 0.7 + 12.5, y * 0.7 + 4.5, seed + 23)), t = Number.isNaN(sl) ? 0 : sm(0.05, 0.4, sk);      // t: how far the water is the still water's already (a lake's, a hollow's)
      const L = t > 0 ? L0 + (sl - L0) * t : L0;                   // (the river comes down to the level of the water it runs into)
      if (d < ZONE) {
        let cut;
        if (d < half) cut = L - C.deep(RU[k]) * (1 - (d / half) * (d / half));
        else { const o = d - half, bank = L + 0.24 * sm(0, 0.5 * cell, o); cut = Math.max(bank + (H[k] - bank) * sm(0.3 * BANK, BANK, o), L + 0.06 * Math.min(1, o / (0.3 * cell))); }
        H[k] = t > 0 ? cut + ((d < half ? Math.min(H[k], cut) : H[k]) - cut) * t : cut;       // (where the water stands the banks end; only the bed goes on)
        if (d >= half) keepOver[k] = L + 0.05 * Math.min(1, (d - half) / (0.3 * cell)) - 4 * t;
        WP[k] = Math.max(sk, Math.min(1, Math.max(0, 1 - (d - half) / (0.8 * BANK))));
      } else WP[k] = sk;
      WL[k] = L;
      WF[2 * k] = RX[k] * (1 - t); WF[2 * k + 1] = RY[k] * (1 - t); WS[k] = C.steep(RU[k]) * (1 - t);
      WR[k] = 1; WE[k] = d - half; WT[k] = t;
    } else if (!Number.isNaN(sl)) { WL[k] = sl; WP[k] = sk; WR[k] = 1; WT[k] = 1; }
  }
  /* The water's surface at a place (NaN where none is near), and how much the ground there has of water's edge (0 to
     1). On the land itself, as the net has it; beyond the land's edge, as the tiles lie there. */
  function water(x, y) {
    const u = (x + 0.5) * sub, v = (y + 0.5) * sub;
    if (u < 0 || v < 0 || u > fw - 1 || v > fh - 1) { const b = between(surf, x, y); b[0] = sunk(b[0], x, y); return b; }
    const i = Math.min(fw - 2, Math.floor(u)), j = Math.min(fh - 2, Math.floor(v)), fx = u - i, fy = v - j, k = j * fw + i;
    let s = 0, n = 0, p = 0;
    if (!Number.isNaN(WL[k])) { const wt = (1 - fx) * (1 - fy); s += WL[k] * wt; n += wt; p += WP[k] * wt; }
    if (!Number.isNaN(WL[k + 1])) { const wt = fx * (1 - fy); s += WL[k + 1] * wt; n += wt; p += WP[k + 1] * wt; }
    if (!Number.isNaN(WL[k + fw])) { const wt = (1 - fx) * fy; s += WL[k + fw] * wt; n += wt; p += WP[k + fw] * wt; }
    if (!Number.isNaN(WL[k + fw + 1])) { const wt = fx * fy; s += WL[k + fw + 1] * wt; n += wt; p += WP[k + fw + 1] * wt; }
    return n > 1e-6 ? [s / n, p] : [NaN, 0];
  }
  for (let fj = 0; fj < fh; fj++) for (let fi = 0; fi < fw; fi++) {      // and uneven, as each kind of ground is; less so at the water's edge and where a tile's middle is (where things stand)
    const x = fi / sub - 0.5, y = fj / sub - 0.5, k = fj * fw + fi;
    let amp = 0; for (const [c, share] of kinds(x, y)) amp += (ROUGH[c] || 0.1) * share;
    const [lvl, part] = water(x, y);
    if (part > 0) amp *= Math.max(0.12, Math.min(1, Math.abs(H[k] - lvl) / 1.2));
    const mid = Math.max(Math.abs(x - Math.round(x)), Math.abs(y - Math.round(y)));       // 0 at a tile's middle, 0.5 at its edge
    amp *= 0.35 + 1.3 * Math.min(0.5, mid);
    H[k] += (fbm(x * 1.9, y * 1.9, seed) - 0.5) * 2 * amp + (noise(x * 7.3, y * 7.3, seed + 7) - 0.5) * amp * 0.5;
    if (H[k] < keepOver[k]) H[k] = keepOver[k];
  }
  // Where a river meets its bank. The bank rises from the water's edge, low at first; and the bed is deep enough, right
  // up to the edge, that the bank nowhere comes up through the water before it: between two points of the net, one
  // in the river and one on its bank, the ground then comes out of the water further out than the edge lies. So what
  // is seen of a river ends at its edge, where the picture cuts its water off, and nowhere before.
  for (let k = 0; k < fw * fh; k++) { const e = WE[k]; if (e > 0 && e < 0.5 * cell && WT[k] < 0.5 && !Number.isNaN(WL[k])) H[k] = Math.min(H[k], WL[k] + 0.7 * e / cell + 2 * WT[k]); }
  for (let fj = 0; fj < fh; fj++) for (let fi = 0; fi < fw; fi++) {
    const k = fj * fw + fi, e1 = WE[k];
    if (!(e1 < 0 && e1 > -0.99) || WT[k] >= 0.5 || Number.isNaN(WL[k])) continue;
    let need = 0.08;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const a = fi + di, b = fj + dj;
      if ((!di && !dj) || a < 0 || b < 0 || a >= fw || b >= fh) continue;
      const k2 = b * fw + a, e2 = WE[k2], up = H[k2] - WL[k2];
      if (e2 > 0 && up > 0 && WT[k2] < 0.5) need = Math.max(need, up * -e1 / e2 + 0.03);
    }
    need = Math.min(need, 1.6) * (1 - 2 * WT[k]);                  // (where the river runs into still water, less: there the still water's shore is the edge)
    if (WL[k] - H[k] < need) H[k] = WL[k] - need;
  }
  /* The ground at a place (metres): on the land from the fine net, beyond its edge from the mirrored land. */
  function ground(x, y) {
    const u = (x + 0.5) * sub, v = (y + 0.5) * sub;
    if (u < 0 || v < 0 || u > fw - 1 || v > fh - 1) return past(x, y);
    const i = Math.min(fw - 2, Math.floor(u)), j = Math.min(fh - 2, Math.floor(v)), fx = u - i, fy = v - j, k = j * fw + i;
    return (H[k] * (1 - fx) + H[k + 1] * fx) * (1 - fy) + (H[k + fw] * (1 - fx) + H[k + fw + 1] * fx) * fy;
  }
  /* What the town has laid over the water: the planks of a bridge, the stones of a paved ford. By tile ('x,y'): {top:
     where its top lies (metres), by: who laid it there}. Whoever draws them says so here; whoever walks there stands
     on them and not in the water. */
  const decks = new Map(), REACH = 0.5, RAMP = 0.28;       // (its top holds over its own tile; beyond that, over a little more than two metres, one steps up to it or down from it)
  /* How high one stands at a place because of what is laid over the water near it, or null where nothing is. */
  function deckAt(x, y) {
    if (!decks.size) return null;
    const tx = Math.round(x), ty = Math.round(y);
    let best = null;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const d = decks.get((tx + dx) + ',' + (ty + dy));
      if (!d) continue;
      const far = Math.max(Math.abs(x - tx - dx), Math.abs(y - ty - dy));
      if (far >= REACH + RAMP) continue;
      let at = d.top;
      if (far > REACH) { const g = ground(x, y), [lvl] = water(x, y), base = !Number.isNaN(lvl) && lvl > g ? lvl : g, k = (REACH + RAMP - far) / RAMP; at = base + (d.top - base) * k; }
      if (best == null || at > best) best = at;
    }
    return best;
  }
  /* What one stands on there, or floats on: the ground, or the water where it lies over the ground, or what the
     town has laid over that water. */
  function top(x, y) {
    const g = ground(x, y), [lvl] = water(x, y), base = !Number.isNaN(lvl) && lvl > g ? lvl : g, d = deckAt(x, y);
    return d != null && d > base ? d : base;
  }
  /* How steep the ground is at a place: [rise east, rise south] in metres a metre. */
  function slope(x, y) { const e = 0.5 / sub; return [(ground(x + e, y) - ground(x - e, y)) / (2 * e * T), (ground(x, y + e) - ground(x, y - e)) / (2 * e * T)]; }
  let high = 0; for (let k = 0; k < H.length; k++) if (H[k] > high) high = H[k];
  return {w, h, T, sub, fw, fh, H, rows, ctl, surf, river, flow, fall, rivers, falls, deck: ((W.land && W.land.deck) || 10) / 10, high,
    pool, inside, mir, ch, plain, kinds, wander, water, ground, sunk, top, slope, decks, deckAt, wetTile: (x, y) => inside(x, y) && wet(y * w + x), surfAt,
    net: {WL, WF, WS, WR, WE, WT, RD, zone: ZONE, half: HALF}, courses: courses.length, runs: (i, j) => runs(mir(j, h) * w + mir(i, w))};
}
