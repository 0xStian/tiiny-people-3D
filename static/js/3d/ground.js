/* What has been done to the ground, as a picture of the whole land from above (sixteen points to a tile, eight in the
   lighter picture). Each point says: how worn the ground is by feet, how much of a paved way lies there, how much
   shade whatever stands close by throws on it, and how thick grass grows. The ground itself (terrain.js) and the
   blades of grass (grass.js) are drawn by it.

   A trail is a line from tile to tile that rounds its corners and wanders a little; where every tile of a square is
   trodden, the ground between is worn as well: a town's middle is a worn yard and no lattice of strips. */
import { THREE, clamp01, smooth } from './kit.js';
import { chance } from './land.js';

export const WORN = [0, 0.56, 0.96, 1];                 // how worn the ground is under a trail just seen, a trodden one, a paved way
const WIDE = [0, 0.62, 0.95, 1.5];                      // half as wide as each is, in metres
const AROUND = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]];

/* How a way runs through a tile: from the middle of it (not quite the middle, so that no trail is drawn with a ruler) to
   where it meets each tile beside it that has one too (the same place, asked from either of the two). trod: "x,y" ->
   how it is there. armsOf: [[dx, dy, how the way is over there], …]. */
export const midOf = (x, y) => [x + (chance(x, y, 303) - 0.5) * 0.1, y + (chance(x, y, 304) - 0.5) * 0.1];
export function meetOf(x, y, dx, dy) {
  const k = (chance(2 * x + dx, 2 * y + dy, 301) - 0.5) * 0.24;
  return [x + dx / 2 + (dx || !dy ? 0 : k), y + dy / 2 + (dy || !dx ? 0 : k)];
}
export function armsOf(trod, x, y) {
  const out = [];
  AROUND.forEach(([dx, dy], n) => {
    const other = trod.get((x + dx) + ',' + (y + dy));
    if (other && !(n >= 4 && (trod.get((x + dx) + ',' + y) || trod.get(x + ',' + (y + dy))))) out.push([dx, dy, other]);      // (across a corner only where no way leads round it)
  });
  return out;
}

/* thick: how thick grass grows at each point of the fine net (0 to 1; terrain.js works it out from the land). */
export function makeGround(land, W, thick, o = {}) {
  const {w, h, T, sub, fw, fh, H} = land, R = o.low ? 8 : 16, mw = w * R, mh = h * R, data = new Uint8Array(mw * mh * 4), grows = new Uint8Array(mw * mh);
  for (let j = 0; j < mh; j++) {                        // the grass as the land has it: the fine net's values, between its points
    const v = (j + 0.5) / R * sub, j0 = Math.min(fh - 2, Math.floor(v)), fy = v - j0;
    for (let i = 0; i < mw; i++) {
      const u = (i + 0.5) / R * sub, i0 = Math.min(fw - 2, Math.floor(u)), fx = u - i0, k = j0 * fw + i0;
      grows[j * mw + i] = 255 * ((thick[k] * (1 - fx) + thick[k + 1] * fx) * (1 - fy) + (thick[k + fw] * (1 - fx) + thick[k + fw + 1] * fx) * fy);
    }
  }
  const tex = new THREE.DataTexture(data, mw, mh, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = o.low ? 1 : 4; tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  const heights = new THREE.DataTexture(H, fw, fh, THREE.RedFormat, THREE.FloatType);       // (the ground's height at every point of the net, for whatever the graphics card itself sets down on it)
  heights.magFilter = heights.minFilter = THREE.NearestFilter; heights.needsUpdate = true;

  // -- drawing into it: only what lies in the part that is being made anew (I0 to I1, J0 to J1), the strongest wins
  let I0 = 0, I1 = mw - 1, J0 = 0, J1 = mh - 1;
  const cols = x => Math.floor((x + 0.5) * R), clip = (x0, y0, x1, y1) => [Math.max(I0, cols(x0)), Math.min(I1, cols(x1) + 1), Math.max(J0, cols(y0)), Math.min(J1, cols(y1) + 1)];
  /* A line from a to b (tiles), `sa` to `sb` strong: all of it within `inner` metres of the line, gone at `outer`. */
  function line(c, ax, ay, bx, by, sa, sb, inner, outer) {
    const r = outer / T, [i0, i1, j0, j1] = clip(Math.min(ax, bx) - r, Math.min(ay, by) - r, Math.max(ax, bx) + r, Math.max(ay, by) + r), ex = bx - ax, ey = by - ay, l2 = ex * ex + ey * ey || 1e-9, span = 1 / (outer - inner);
    for (let j = j0; j <= j1; j++) {
      const y = (j + 0.5) / R - 0.5;
      for (let i = i0; i <= i1; i++) {
        const x = (i + 0.5) / R - 0.5; let t = ((x - ax) * ex + (y - ay) * ey) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const dx = x - ax - t * ex, dy = y - ay - t * ey, d = Math.sqrt(dx * dx + dy * dy) * T;
        if (d >= outer) continue;
        const f = d <= inner ? 1 : 1 - (d - inner) * span, v = 255 * (sa + (sb - sa) * t) * f * f * (3 - 2 * f), k = 4 * (j * mw + i) + c;
        if (v > data[k]) data[k] = v;
      }
    }
  }
  const round = (c, x, y, v, inner, outer) => line(c, x, y, x, y, v, v, inner, outer);
  function bend(c, a, m, b, sa, sm, sb, inner, outer) {      // a line from a to b that bends towards m
    let px = a[0], py = a[1], ps = sa;
    for (let n = 1; n <= 5; n++) {
      const t = n / 5, u = 1 - t, x = u * u * a[0] + 2 * u * t * m[0] + t * t * b[0], y = u * u * a[1] + 2 * u * t * m[1] + t * t * b[1], s = u * u * sa + 2 * u * t * sm + t * t * sb;
      line(c, px, py, x, y, ps, s, inner, outer); px = x; py = y; ps = s;
    }
  }
  /* A block on the ground (tiles; half as wide and half as deep, metres; turned): `v` strong under it, gone `soft` metres from it. */
  function block(c, x0, y0, a, b, turn, v, soft) {
    const r = (Math.hypot(a, b) + soft) / T, ca = Math.cos(turn), sa = Math.sin(turn), [i0, i1, j0, j1] = clip(x0 - r, y0 - r, x0 + r, y0 + r);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const dx = ((i + 0.5) / R - 0.5 - x0) * T, dz = ((j + 0.5) / R - 0.5 - y0) * T, x = Math.abs(dx * ca - dz * sa) - a, z = Math.abs(dx * sa + dz * ca) - b, d = Math.hypot(Math.max(0, x), Math.max(0, z));
      if (d >= soft) continue;
      const q = 255 * v * (1 - smooth(0, soft, d)), k = 4 * (j * mw + i) + c;
      if (q > data[k]) data[k] = q;
    }
  }
  let ways = new Map(), stands = new Map(), trunks = new Map(), trunkSig = null, bare = [], first = true;
  function wayAt(x, y, how) {                            // the way over one tile: from the middle of each edge it comes in by to each it goes out by, round the corner between them
    const mid = midOf(x, y), arms = armsOf(ways, x, y).map(([dx, dy, other]) => [meetOf(x, y, dx, dy), Math.min(WORN[how], WORN[other]), Math.min(WIDE[how], WIDE[other]), other]), s0 = WORN[how], w0 = WIDE[how];
    if (!arms.length) round(0, mid[0], mid[1], s0, w0 * 0.7, w0 * 2);
    else if (arms.length === 1) { const [p, s, r] = arms[0]; line(0, p[0], p[1], mid[0], mid[1], s, s0, r * 0.55, r * 1.75); }
    else for (let i = 0; i < arms.length; i++) for (let j = i + 1; j < arms.length; j++) { const [p, sa, ra] = arms[i], [q, sb, rb] = arms[j], r = (ra + rb) / 2; bend(0, p, mid, q, sa, s0, sb, r * 0.55, r * 1.75); }
    if (how >= 3) {                                      // paved: its stones, from edge to edge
      const on = arms.filter(a => a[3] >= 3);
      if (on.length < 2) round(1, mid[0], mid[1], 1, 1.0, 1.55);
      if (on.length === 1) line(1, on[0][0][0], on[0][0][1], mid[0], mid[1], 1, 1, 1.0, 1.55);
      for (let i = 0; i < on.length; i++) for (let j = i + 1; j < on.length; j++) bend(1, on[i][0], mid, on[j][0], 1, 1, 1, 1.0, 1.55);
    }
    const e = ways.get((x + 1) + ',' + y), s = ways.get(x + ',' + (y + 1)), se = ways.get((x + 1) + ',' + (y + 1));
    if (e && s && se) {                                  // four tiles of a square: the ground between them is worn as well
      const worn = n => WORN[Math.min(2, n)], v = 255 * Math.min(1, (worn(how) + worn(e) + worn(s) + worn(se)) / 4 * 0.88);
      const i0 = Math.max(I0, Math.round((x + 0.5) * R)), i1 = Math.min(I1 + 1, Math.round((x + 1.5) * R)), j0 = Math.max(J0, Math.round((y + 0.5) * R)), j1 = Math.min(J1 + 1, Math.round((y + 1.5) * R));
      for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { const k = 4 * (j * mw + i); if (v > data[k]) data[k] = v; }
    }
  }
  function standAt(b) {
    if (b.kind === 'field') { block(3, b.x, b.y, 3.7, 3.7, 0, 1, 0.5); if (!o.low) block(0, b.x, b.y, 3.72, 3.72, 0, 0.78, 0.62); return; }      // (channel 3 holds, until the end, what keeps the grass away)
    if (b.kind === 'meeting_place') {                  // (round the fire people sit in a ring: it is worn round, and nobody's wall shades it)
      const r = Math.min(b.a, b.c); round(0, b.x, b.y, 0.80, r * 0.72, r * 1.55); round(3, b.x, b.y, 1, r * 0.55, r * 0.95); return;
    }
    block(2, b.x, b.y, b.a + 0.1, b.c + 0.1, b.turn, 0.72, 1.7);
    block(0, b.x, b.y, b.a + 0.2, b.c + 0.2, b.turn, 0.62, 1.7);
    block(3, b.x, b.y, b.a + 0.15, b.c + 0.15, b.turn, 1, 0.5);
    if (b.door) { round(0, b.door[0], b.door[1], 0.92, 0.7, 2.1); line(0, b.door[0], b.door[1], b.x, b.y, 0.92, 0.92, 0.5, 1.4); }
  }
  /* The part of the ground from tile (x0, y0) to (x1, y1) made anew. */
  function part(x0, y0, x1, y1) {
    I0 = Math.max(0, x0 * R); I1 = Math.min(mw - 1, (x1 + 1) * R - 1); J0 = Math.max(0, y0 * R); J1 = Math.min(mh - 1, (y1 + 1) * R - 1);
    for (let j = J0; j <= J1; j++) data.fill(0, 4 * (j * mw + I0), 4 * (j * mw + I1 + 1));
    for (let y = y0 - 2; y <= y1 + 2; y++) for (let x = x0 - 2; x <= x1 + 2; x++) {
      const k = x + ',' + y, how = ways.get(k), t = trunks.get(k);
      if (how) wayAt(x, y, how);
      if (t) for (const [tx, ty, r] of t) { round(2, tx, ty, 0.5, r * 0.4, r * 2.6 + 1.1); round(2, tx, ty, 0.10, 2.2, 4.2); round(3, tx, ty, 0.8, r * 0.7, r * 1.5 + 0.25); }
    }
    for (const [x, y, r] of bare) if (x > x0 - 2 && x < x1 + 2 && y > y0 - 2 && y < y1 + 2) { round(0, x, y, 0.86, r * 0.7, r * 1.35); round(2, x, y, 0.32, r * 0.2, r * 0.9); }
    for (const b of stands.values()) if (b.x > x0 - 3 && b.x < x1 + 3 && b.y > y0 - 3 && b.y < y1 + 3) standAt(b);
    for (let j = J0; j <= J1; j++) for (let i = I0; i <= I1; i++) {      // and how thick the grass is left
      const k = j * mw + i, q = 4 * k;
      data[q + 3] = grows[k] * (1 - data[q + 3] / 255) * clamp01(1.12 - data[q] / 255 * 1.75) * (1 - clamp01(data[q + 1] / 255 * 2.2));
    }
  }
  /* The ground as it is now, where something about it has changed. trod: the ways ("x,y" -> 1 a trail, 2 trodden deep,
     3 paved; a new Map whenever one changes); list: what stands there [{id, x, y (tiles), a, c (metres: half its width,
     half its depth), turn, kind, door: [x, y] (tiles: before its door) or null}]; obst: the trees and rocks by tile
     ("x,y" -> [[x, y, metres]]), obstSig: another one when they have changed; dug: where the earth lies open, clay being
     taken there [[x, y (tiles), metres]]. */
  function paint(trod, list, obst, obstSig, dug = []) {
    const spots = [], near = (x, y, r = 1) => spots.push([Math.round(x) - r, Math.round(y) - r, Math.round(x) + r, Math.round(y) + r]);
    if (trod !== ways) {
      const old = ways; ways = trod;
      for (const [k, how] of trod) if (old.get(k) !== how) near(...k.split(',').map(Number));
      for (const k of old.keys()) if (!trod.has(k)) near(...k.split(',').map(Number));
    }
    const now = new Map(list.map(b => [b.id, {...b, sig: [b.x, b.y, b.a, b.c, b.turn, b.kind, b.door].join()}]));
    for (const [id, b] of now) if (!stands.has(id) || stands.get(id).sig !== b.sig) near(b.x, b.y, 2);
    for (const [id, b] of stands) if (!now.has(id)) near(b.x, b.y, 2);
    stands = now;
    if (obstSig !== trunkSig) {
      const say = l => (l ? l.map(q => q.map(v => v.toFixed(2)).join()).join(';') : '');
      if (!first) for (const k of new Set([...trunks.keys(), ...obst.keys()])) if (say(trunks.get(k)) !== say(obst.get(k))) near(...k.split(',').map(Number));
      trunks = obst; trunkSig = obstSig;
    }
    if (dug !== bare) {
      const say = l => new Set(l.map(q => q.map(v => v.toFixed(2)).join())), was = say(bare), are = say(dug);
      for (const [x, y] of bare.filter(q => !are.has(q.map(v => v.toFixed(2)).join())).concat(dug.filter(q => !was.has(q.map(v => v.toFixed(2)).join())))) near(x, y);
      bare = dug;
    }
    if (!first && !spots.length) return false;
    if (first || spots.length > 60) part(0, 0, w - 1, h - 1);
    else for (const [x0, y0, x1, y1] of spots) part(Math.max(0, x0), Math.max(0, y0), Math.min(w - 1, x1), Math.min(h - 1, y1));
    first = false; tex.needsUpdate = true; api.painted++;
    return true;
  }
  for (let k = 0; k < mw * mh; k++) data[4 * k + 3] = grows[k];
  tex.needsUpdate = true;
  /* How thick the grass is at a place, and how worn the ground (0 to 1): for whatever is set down by hand. */
  const at = (x, y, c) => { const i = cols(x), j = cols(y); return i < 0 || j < 0 || i >= mw || j >= mh ? 0 : data[4 * (j * mw + i) + c] / 255; };
  const api = {tex, heights, paint, painted: 0, grass: (x, y) => at(x, y, 3), worn: (x, y) => at(x, y, 0), points: mw * mh, dispose() { tex.dispose(); heights.dispose(); }};
  return api;
}
