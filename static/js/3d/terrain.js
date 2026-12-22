/* The ground: the land's heights as a surface, and what it is made of at every point of the picture. Each point of
   the net knows what lies there (meadow, bare earth, forest floor, rock), how high it is over the water beside it, and
   how much of the sky it sees; the rest is worked out for every point of the picture (GROUND, below) from the season's
   colours (palette.js), the small pictures of chance (surface.js) and what the town has done to the ground (ground.js:
   trails, paved ways, the yards round the houses). So meadow and forest run into one another in ragged edges, a slope
   too steep for grass shows its rock in layers, along the water lies the shore of the world's climate (sand, pebbles or
   mud), wet where it meets the water, and snow lies in patches before it covers everything: first on high ground.

   A season, a drought or snow only sets a few colours and numbers here (recolor()): the shape never changes. Beyond
   the land's edge the mirrored land runs on, coarser, and fades out. */
import { THREE, col, smooth, clamp01, air, airy, LAMP, ROCK } from './kit.js';
import { fbm, noise, PAD } from './land.js';
import { surfaces } from './surface.js';
import { landColours, partOf, GRAVEL, BED, ALP, FALLEN } from './palette.js';

export const GROUND = `
varying vec3 vWorld; varying vec3 vWorldN; varying vec4 vMade; varying vec4 vNear;
uniform sampler2D uStones; uniform sampler2D uGround;
uniform vec3 uLush; uniform vec3 uThin; uniform vec3 uFloor; uniform vec3 uLitter; uniform vec3 uSoil; uniform vec3 uRock; uniform vec3 uRockDark;
uniform vec3 uShore; uniform vec3 uGravel; uniform vec3 uBed; uniform vec3 uAlp; uniform vec3 uPave; uniform vec3 uLeaf[3];
uniform vec4 uYear;            // how much snow lies, how far winter has come, how many leaves lie, how dry it is
uniform vec3 uLand;            // metres to a tile, tiles east, tiles south
vec3 tpNormal;
${LAMP}
${ROCK}
vec3 tpGround() {
  vec2 p = vWorld.xz;
  vec3 N = normalize(vWorldN);
  float over = vNear.x, part = vNear.y, river = vNear.z;
  vec4 n0 = texture2D(uNoise, p / 97.0), n1 = texture2D(uNoise, mat2(0.8, 0.6, -0.6, 0.8) * p / 23.0 + 0.31), n2 = texture2D(uNoise, mat2(0.6, -0.8, 0.8, 0.6) * p / 5.3);
#ifdef TP_LOW
  vec4 st = vec4(0.5, n2.g, 0.0, 0.0), bp = vec4(0.5), bq = vec4(0.5);
#else
  // (from high above one would see the same patches again every few steps: two pictures of them take turns, by broad patches of another size)
  float turn = smoothstep(0.36, 0.64, texture2D(uNoise, mat2(0.28, 0.96, -0.96, 0.28) * p / 61.0 + 0.17).g);
  n1 = mix(n1, texture2D(uNoise, mat2(-0.45, 0.893, -0.893, -0.45) * p / 33.7 + 0.73), turn); n2 = mix(n2, texture2D(uNoise, mat2(0.94, 0.342, -0.342, 0.94) * p / 7.9 + 0.41), turn);
  vec4 st = texture2D(uStones, p / 4.0), bp = texture2D(uBumps, p / 4.0), bq = texture2D(uBumps, mat2(0.8, -0.6, 0.6, 0.8) * p / 14.7);
#endif
  float rag = (n1.g - 0.5) * 0.52 + (n2.g - 0.5) * 0.42;                // what makes every edge between two kinds of ground ragged
  // meadow: lush and thin in broad patches, in clumps from close by; thin and pale on high ground
  float dry = clamp(n0.r * 0.62 + n1.r * 0.5 - 0.12 + uYear.w * 0.3, 0.0, 1.0);
  vec3 c = mix(uLush, uThin, dry * dry * 0.9);
  c = mix(c, uAlp, 0.6 * smoothstep(26.0, 62.0, vWorld.y + (n1.r - 0.5) * 22.0));
  c *= (0.78 + 0.30 * n2.r + 0.14 * n1.g) * (0.90 + 0.20 * n2.b);
  // the forest's floor: moss and what the trees have dropped; bare earth
  float woods = smoothstep(0.34, 0.66, vMade.y + rag), bare = smoothstep(0.34, 0.66, vMade.x + rag);
  c = mix(c, mix(uFloor, uLitter, smoothstep(0.30, 0.78, n1.r * 0.55 + n2.g * 0.5)) * (0.76 + 0.46 * n2.r), woods);
  vec3 earth = uSoil * (0.80 + 0.26 * n2.g + 0.14 * n1.r) * (0.88 + 0.24 * n2.b);
  float pebble = smoothstep(0.25, 0.45, st.b);
  vec3 small = uGravel * (0.72 + 0.62 * st.b);                          // small stones in it
  c = mix(c, mix(earth, small, pebble * smoothstep(0.42, 0.72, n1.g)), bare);
  float shade = vMade.w, worn = 0.0, pave = 0.0, trodden = 0.0;
#ifndef TP_BEYOND
  // what feet have worn and hands have paved
  vec4 gm = texture2D(uGround, (p / uLand.x + 0.5) / uLand.yz);
  trodden = smoothstep(0.04, 0.46, gm.r + rag * 0.4 * step(0.02, gm.r));
  worn = smoothstep(0.30, 0.68, gm.r + rag * 0.5 * smoothstep(0.02, 0.2, gm.r));
  c = mix(c, mix(c, uThin * (0.84 + 0.30 * n2.g), 0.6), trodden);       // (beside a trail the grass is short and pale)
  c = mix(c, mix(earth * 1.06, small, pebble * (0.35 + 0.5 * n1.r)), worn * 0.96);
  pave = smoothstep(0.32, 0.62, gm.g + ((n2.g - 0.5) * 0.3 + (st.g - 0.5) * 0.34) * step(0.02, gm.g));
  shade *= 1.0 - 0.58 * gm.b;
#endif
  // leaves of an autumn: under the trees first
  float drop = max(woods, 0.5 * smoothstep(0.02, 0.5, vMade.y + rag * 0.5 * step(0.02, vMade.y)));
  float leafy = step(0.2, st.a) * smoothstep(0.0, 0.12, uYear.z * (0.05 + 0.95 * drop) - n1.r * 0.66) * (1.0 - 0.7 * worn);
  c = mix(c, (st.a < 0.55 ? uLeaf[0] : st.a < 0.78 ? uLeaf[1] : uLeaf[2]) * (0.8 + 0.4 * n2.b), leafy * 0.92);
  // rock: where the land is rock, and wherever it is too steep for anything to grow
  float rock = max(smoothstep(0.36, 0.62, vMade.z * (1.0 - 0.42 * smoothstep(0.90, 0.985, N.y + (n1.r - 0.5) * 0.08) * smoothstep(74.0, 40.0, vWorld.y)) + rag * 0.95), smoothstep(0.80, 0.66, N.y + (n1.g - 0.5) * 0.17 + (n2.g - 0.5) * 0.1));
  vec3 tilt = vec3(0.0);
#ifdef TP_LOW
  c = mix(c, mix(uRockDark, uRock, clamp(0.25 + 0.75 * texture2D(uNoise, vec2((vWorld.y + (n1.r - 0.5) * 2.4 + p.x * 0.11 - p.y * 0.07) / 43.0, 0.3)).g, 0.0, 1.0)) * (0.74 + 0.36 * n2.g) * (0.84 + 0.32 * n1.g), rock);
#else
  tpDx = dFdx(vWorld); tpDy = dFdy(vWorld);
  if (rock > 0.01) c = mix(c, tpRock(vWorld, N, uRock, uRockDark, 1.0, tilt), rock);
#endif
  // the shore: sand or gravel, wet where the water reaches; under the water its bed, darker the deeper
  float reach = mix(0.85, 0.46, river), lies = over + (n1.g - 0.5) * 0.4 * reach + (n2.g - 0.5) * 0.2 * reach;
  float shore = max((1.0 - smoothstep(0.34 * reach, reach, lies)) * smoothstep(0.03, 0.34, part + rag * 0.3 * step(0.001, part)), step(over, 0.0));
  vec3 sand = mix(uShore, uGravel, clamp(river * 0.62 + (n1.r - 0.5) * 0.5, 0.0, 1.0)) * (0.84 + 0.20 * n2.g + 0.12 * n2.b);
  sand = mix(sand, small, pebble * smoothstep(0.5 - 0.4 * river, 0.8 - 0.4 * river, n1.g));
  sand *= 1.0 - 0.36 * (1.0 - smoothstep(0.02, 0.26, over + (n2.g - 0.5) * 0.12));
  sand = mix(sand, uBed * (0.75 + 0.5 * n2.g), smoothstep(0.0, 1.7, -over));
  c = mix(c, sand, shore * (1.0 - 0.55 * rock * step(0.0, over)));
#ifndef TP_BEYOND
  vec3 joint = mix(uSoil * 0.52, uFloor * 0.8, n1.g);                   // a paved way: stones set close, earth and moss between them
  c = mix(c, mix(joint, uPave * (0.72 + 0.50 * st.g) * (0.90 + 0.2 * n2.b), smoothstep(0.10, 0.46, st.r)) * (0.94 + 0.12 * n1.r), pave);
#endif
  c *= shade;
  // snow: in patches while there is little, in the hollows and on level ground first, trodden down where people go
  float lying = max(uYear.x * 0.98, max(uYear.y * 0.93 * smoothstep(20.0, 46.0, vWorld.y + (n1.r - 0.5) * 14.0), 0.9 * smoothstep(84.0, 102.0, vWorld.y + (n1.r - 0.5) * 16.0)));
  lying *= (0.16 + 0.84 * smoothstep(0.44, 0.78, N.y + (n2.g - 0.5) * 0.22)) * (1.0 - 0.40 * worn) * step(0.0, over);
  float drift = n0.r * 0.42 + n1.r * 0.34 + n2.r * 0.16 + (n2.b - 0.5) * 0.16;      // (it lies as the wind has laid it: broad and soft, ragged only from close by)
  float snow = smoothstep(0.90 - lying, 1.34 - lying, drift + 0.10) * smoothstep(0.0, 0.12, lying);
  c = mix(c, vec3(0.80, 0.85, 0.92) * (0.93 + 0.09 * n2.r) * (1.0 - 0.10 * trodden) * (0.55 + 0.45 * shade), snow);
  float turf = (1.0 - woods) * (1.0 - bare) * (1.0 - worn) * (1.0 - shore);             // (where grass stands it hides how uneven the ground is)
  vec2 lump = (bp.rg - 0.5) * (1.15 - 0.55 * worn - 0.55 * shore - 0.75 * turf) + (bq.rg - 0.5) * (0.75 - 0.3 * turf);
  lump = mix(lump, (bp.ba - 0.5) * 1.5, pave) * (1.0 - 0.72 * snow);
  tpNormal = normalize(N - mix(vec3(lump.x, 0.0, lump.y), tilt * 1.5, rock * (1.0 - snow)));
  return c;
}`;

/* What every point of a piece of ground knows of itself: aMade (how much bare earth, forest floor and rock lies there;
   how much of the sky it sees) and aNear (metres over the water beside it, how near that is, whether it is a river's;
   how much of the land shows there: it fades out beyond the edge). */
function knowing(count) {
  const made = new Uint8Array(count * 4), near = new Float32Array(count * 4), under = new Float32Array(count).fill(NaN), soaked = new Uint8Array(count), byte = v => Math.round(255 * clamp01(v));
  return {made, near, set(land, k, x, y, h, open, alpha = 1) {
    let soil = 0, woods = 0, rock = 0, dry = 0;
    for (const [c, s] of land.kinds(x, y)) { if (c === '~' || c === ':') continue; dry += s; if (c === ',') soil += s; else if (c === 'f') woods += s; else if (c === '^') rock += s; }      // (under water lies what lies beside it)
    if (dry > 1e-4) { soil /= dry; woods /= dry; rock /= dry; }
    const [lvl, part] = land.water(x, y), wet = !Number.isNaN(lvl);
    made[4 * k] = byte(soil); made[4 * k + 1] = byte(woods); made[4 * k + 2] = byte(rock); made[4 * k + 3] = byte(open);
    near[4 * k] = wet ? Math.max(-9, Math.min(9, h - lvl)) : 9; near[4 * k + 1] = part; near[4 * k + 2] = wet && lvl > 0.05 ? 1 : 0; near[4 * k + 3] = alpha;
    under[k] = wet ? lvl : NaN; soaked[k] = dry > 1e-4 ? 0 : 1;
    return [soil, woods, rock, wet ? h - lvl : 99, part];
  },
  /* Once every point of a net (nw wide, nh deep) is set: the points a little further from the water also know how high
     they lie over it, and those under it what the bank is made of. So the shore ends in a line of its own, and not in
     the steps of the net. hs(k): how high a point lies. */
  spread(nw, nh, hs) {
    const total = nw * nh;
    for (let pass = 0; pass < 5; pass++) {
      const got = [];
      for (let k = 0; k < total; k++) {
        const i = k % nw, j = (k / nw) | 0, dryLand = Number.isNaN(under[k]), deep = soaked[k] === 1;
        if (!dryLand && !deep) continue;
        let s = 0, n = 0, r = 0, m = 0; const c = [0, 0, 0];
        for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
          if (i + a < 0 || j + b < 0 || i + a >= nw || j + b >= nh) continue;
          const o = k + b * nw + a;
          if (!Number.isNaN(under[o])) { s += under[o]; r += near[4 * o + 2]; n++; }
          if (!soaked[o]) { for (let q = 0; q < 3; q++) c[q] += made[4 * o + q]; m++; }
        }
        if ((dryLand && n) || (deep && m)) got.push([k, dryLand && n ? s / n : NaN, dryLand && n ? r / n : -1, deep && m ? c.map(v => v / m) : null]);
      }
      for (const [k, lvl, river, c] of got) {
        if (!Number.isNaN(lvl)) { under[k] = lvl; near[4 * k] = Math.max(-9, Math.min(9, hs(k) - lvl)); near[4 * k + 2] = river; }
        if (c) { for (let q = 0; q < 3; q++) made[4 * k + q] = Math.round(c[q]); soaked[k] = 0; }
      }
    }
  }};
}

export function makeTerrain(land, W, o = {}) {
  const {w, h, T, sub, fw, fh, H} = land, step = T / sub, S = surfaces(!!o.low);
  air.noise.value = S.noise; air.bumps.value = S.bumps;            // (whatever else is of rock is drawn from the same pictures: kit.js)
  const group = new THREE.Group();
  // -- the land itself: a point for each of the fine net's heights, and a curtain hanging down round its edge
  const n = fw * fh, ring = 2 * (fw + fh), pos = new Float32Array((n + ring) * 3), nor = new Float32Array((n + ring) * 3), know = knowing(n + ring), thick = new Float32Array(n);
  // how much of the sky each point sees: less in a hollow and at the foot of a slope than the ground round it lies higher
  const sums = new Float64Array((fw + 1) * (fh + 1));
  for (let j = 0; j < fh; j++) { let row = 0; for (let i = 0; i < fw; i++) { row += H[j * fw + i]; sums[(j + 1) * (fw + 1) + i + 1] = sums[j * (fw + 1) + i + 1] + row; } }
  const mean = (i, j, r) => { const a = Math.max(0, i - r), b = Math.min(fw - 1, i + r) + 1, c = Math.max(0, j - r), d = Math.min(fh - 1, j + r) + 1; return (sums[d * (fw + 1) + b] - sums[c * (fw + 1) + b] - sums[d * (fw + 1) + a] + sums[c * (fw + 1) + a]) / ((b - a) * (d - c)); };
  for (let j = 0; j < fh; j++) for (let i = 0; i < fw; i++) {
    const k = j * fw + i, x = i / sub - 0.5, y = j / sub - 0.5;
    const dx = (H[j * fw + Math.min(fw - 1, i + 1)] - H[j * fw + Math.max(0, i - 1)]) / ((Math.min(fw - 1, i + 1) - Math.max(0, i - 1)) * step);
    const dz = (H[Math.min(fh - 1, j + 1) * fw + i] - H[Math.max(0, j - 1) * fw + i]) / ((Math.min(fh - 1, j + 1) - Math.max(0, j - 1)) * step);
    const len = Math.hypot(dx, 1, dz), up = 1 / len;
    pos[3 * k] = x * T; pos[3 * k + 1] = H[k]; pos[3 * k + 2] = y * T;
    nor[3 * k] = -dx / len; nor[3 * k + 1] = up; nor[3 * k + 2] = -dz / len;
    const open = 1 - Math.min(0.5, Math.max(-0.08, (mean(i, j, 2) - H[k]) / (2 * step) * 0.75 + (mean(i, j, 6) - H[k]) / (6 * step) * 0.8)) - 0.08;
    const [soil, woods, rock, over, part] = know.set(land, k, x, y, H[k], open);
    // how thick grass grows there: not on rock, bare earth or a steep face, thinner under trees and high up, not in the water nor on its shore
    thick[k] = clamp01(1.15 - 1.3 * soil - 1.2 * rock - 0.55 * woods) * smooth(0.70, 0.88, up) * (part > 0 ? smooth(0.2, 0.75, over) : 1) * (1 - 0.6 * smooth(36, 70, H[k])) * (0.6 + 0.55 * fbm(x * 0.42 + 5.1, y * 0.42 + 2.3, 15));
  }
  know.spread(fw, fh, k => H[k]);
  // The land beyond the edge (below) has a wider net. Along the seam the finer one keeps to the straight lines the wider
  // one draws from point to point: on a mountain at the edge, thin slits of sky stood open between the two.
  const M = o.low ? 1 : 2, wide = sub / M, seam = (k0, dk, len) => { for (let i = 0; i < len; i++) { const r = i % wide; if (r) { const a = k0 + dk * (i - r); pos[3 * (k0 + dk * i) + 1] = H[a] + (H[a + dk * wide] - H[a]) * r / wide; } } };
  seam(0, 1, fw); seam((fh - 1) * fw, 1, fw); seam(0, fw, fh); seam(fw - 1, fw, fh);
  const index = new Uint32Array(((fw - 1) * (fh - 1) + ring) * 6), parts = [], PART = 12 * sub;       // (in squares of twelve tiles, so that what is out of sight can be left out)
  let q = 0;
  for (let pj = 0; pj < fh - 1; pj += PART) for (let pi = 0; pi < fw - 1; pi += PART) {
    const from = q;
    for (let j = pj; j < Math.min(fh - 1, pj + PART); j++) for (let i = pi; i < Math.min(fw - 1, pi + PART); i++) {
      const a = j * fw + i, b = a + 1, c = a + fw, d = c + 1;
      if ((i + j) & 1) { index[q++] = a; index[q++] = c; index[q++] = b; index[q++] = b; index[q++] = c; index[q++] = d; }
      else { index[q++] = a; index[q++] = c; index[q++] = d; index[q++] = a; index[q++] = d; index[q++] = b; }
    }
    parts.push([from, q]);
  }
  const rim = [];                // the points of the edge, once round
  for (let i = 0; i < fw; i++) rim.push(i);
  for (let j = 1; j < fh; j++) rim.push(j * fw + fw - 1);
  for (let i = fw - 2; i >= 0; i--) rim.push((fh - 1) * fw + i);
  for (let j = fh - 2; j >= 1; j--) rim.push(j * fw);
  rim.forEach((k, r) => {        // under each, a point six metres down (what shows through a gap at the edge is ground, not sky)
    const m = n + r;
    pos[3 * m] = pos[3 * k]; pos[3 * m + 1] = pos[3 * k + 1] - 6; pos[3 * m + 2] = pos[3 * k + 2];
    nor[3 * m] = nor[3 * k]; nor[3 * m + 1] = nor[3 * k + 1]; nor[3 * m + 2] = nor[3 * k + 2];
    for (let c = 0; c < 4; c++) { know.made[4 * m + c] = know.made[4 * k + c]; know.near[4 * m + c] = know.near[4 * k + c]; }
    know.made[4 * m + 3] *= 0.6;
  });
  rim.forEach((k, r) => { const k2 = rim[(r + 1) % rim.length], m = n + r, m2 = n + (r + 1) % rim.length; index[q++] = k; index[q++] = k2; index[q++] = m; index[q++] = k2; index[q++] = m2; index[q++] = m; });
  parts.push([parts[parts.length - 1][1], q]);
  const shape = (p, m, know, idx) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m, 3));
    g.setAttribute('aMade', new THREE.BufferAttribute(know.made, 4, true)); g.setAttribute('aNear', new THREE.BufferAttribute(know.near, 4));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    return g;
  };
  const geo = shape(pos, nor, know, index.subarray(0, q)), box = new THREE.Box3(), corner = new THREE.Vector3();
  const pieces = parts.map(([from, to]) => {                       // (each a shape of its own that shares the points of the whole)
    const g = new THREE.BufferGeometry();
    for (const k of Object.keys(geo.attributes)) g.setAttribute(k, geo.attributes[k]);
    g.setIndex(new THREE.BufferAttribute(index.subarray(from, to), 1)); box.makeEmpty();
    for (let i = from; i < to; i++) box.expandByPoint(corner.fromArray(pos, 3 * index[i]));
    g.boundingBox = box.clone(); g.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
    return g;
  });

  // -- what it is made of, and its colours
  const blank = new THREE.DataTexture(new Uint8Array(4), 1, 1); blank.needsUpdate = true;
  const u = {uNoise: {value: S.noise}, uStones: {value: S.stones}, uBumps: {value: S.bumps}, uGround: {value: blank}, uYear: {value: new THREE.Vector4()}, uLand: {value: new THREE.Vector3(T, w, h)},
    uGravel: {value: col(GRAVEL)}, uBed: {value: col(BED)}, uAlp: {value: col(ALP)}, uPave: {value: col([172, 164, 150])}, uLeaf: {value: FALLEN.map(col)}};
  for (const k of ['uLush', 'uThin', 'uFloor', 'uLitter', 'uSoil', 'uRock', 'uRockDark', 'uShore']) u[k] = {value: new THREE.Color()};
  const ground = beyond => {
    // (A hair further off than it is, so that what lies flat on it is not lost in it. It is the ground that gives way, and
    // not what stands on it that comes nearer: a thin edge that one looks along would then come through the wall before it.)
    const m = new THREE.MeshLambertMaterial({transparent: beyond, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1});
    m.defines = {...(o.low ? {TP_LOW: 1} : {}), ...(beyond ? {TP_BEYOND: 1} : {})};
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, u); airy(sh);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aMade; attribute vec4 aNear;\nvarying vec3 vWorld; varying vec3 vWorldN; varying vec4 vMade; varying vec4 vNear;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n vWorld = position; vWorldN = normal; vMade = aMade; vNear = aNear;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + GROUND)
        .replace('#include <color_fragment>', 'diffuseColor.rgb = tpGround();' + (beyond ? ' diffuseColor.a = vNear.w;' : ''))
        .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(tpNormal, 0.0)).xyz);')
        .replace('#include <emissivemap_fragment>', beyond ? '' : 'totalEmissiveRadiance += diffuseColor.rgb * tpLamp(vWorld, tpNormal);');
    };
    m.customProgramCacheKey = () => `ground:${o.low ? 1 : 0}:${beyond ? 1 : 0}`;
    return m;
  };
  const mat = ground(false);
  for (const g of pieces) { const mesh = new THREE.Mesh(g, mat); mesh.receiveShadow = true; mesh.castShadow = true; mesh.name = 'land'; group.add(mesh); }

  // -- the land beyond the edge: the same land mirrored, a point every four metres (the lighter picture: every eight), fading out
  const sw = (w + 2 * PAD) * M + 1, sh = (h + 2 * PAD) * M + 1, sn = sw * sh, sp = new Float32Array(sn * 3), snor = new Float32Array(sn * 3), sknow = knowing(sn);
  const gy = (x, y) => land.ground(x, y);
  for (let j = 0; j < sh; j++) for (let i = 0; i < sw; i++) {
    const k = j * sw + i, x = i / M - PAD - 0.5, y = j / M - PAD - 0.5, q = 0.5 / M, g = gy(x, y);
    const dx = (gy(x + q, y) - gy(x - q, y)) / (2 * q * T), dz = (gy(x, y + q) - gy(x, y - q)) / (2 * q * T), len = Math.hypot(dx, 1, dz);
    const out = Math.max(-0.5 - x, x - (w - 0.5), -0.5 - y, y - (h - 0.5), 0);       // how far beyond the land's edge, in tiles
    sp[3 * k] = x * T; sp[3 * k + 1] = g - (out > 0 ? 0.12 : 0); sp[3 * k + 2] = y * T;
    snor[3 * k] = -dx / len; snor[3 * k + 1] = 1 / len; snor[3 * k + 2] = -dz / len;
    sknow.set(land, k, x, y, g, 0.94, 1 - smooth(PAD - 9, PAD - 1, out));
  }
  sknow.spread(sw, sh, k => sp[3 * k + 1]);
  const sidx = [];
  for (let j = 0; j < sh - 1; j++) for (let i = 0; i < sw - 1; i++) {
    if (i >= PAD * M && i < (PAD + w) * M && j >= PAD * M && j < (PAD + h) * M) continue;       // (the land itself lies there)
    const a = j * sw + i, b = a + 1, c = a + sw, d = c + 1;
    sidx.push(a, c, b, b, c, d);
  }
  const sgeo = shape(sp, snor, sknow, new Uint32Array(sidx)), beyond = new THREE.Mesh(sgeo, ground(true));
  beyond.receiveShadow = true; beyond.renderOrder = 1; beyond.name = 'beyond';
  group.add(beyond);

  let sig = '';
  const api = {group, beyond, recolor, thick, uniforms: u, colours: null, points: n, faces: q / 3,
    lay(tex) { u.uGround.value = tex; },                         // (ground.js: what the town has done to the ground)
    dispose() { geo.dispose(); for (const g of pieces) g.dispose(); sgeo.dispose(); mat.dispose(); beyond.material.dispose(); blank.dispose(); S.dispose(); }};
  /* The colours of this moment of the year. L: the look of the moment (models.js look()). */
  function recolor(L) {
    const s = [L.season, L.from, Math.round(L.mix * 48), Math.round(L.snow * 48), Math.round((L.dry || 0) * 24)].join();
    if (s === sig) return false;
    sig = s;
    const C = landColours(L), set = (k, c) => u[k].value.copy(col(c));
    set('uLush', C.lush); set('uThin', C.thin); set('uFloor', C.floor); set('uLitter', C.litter); set('uSoil', C.soil); set('uRock', C.rock); set('uRockDark', C.rockDark); set('uShore', C.shore);
    const autumn = partOf(L, 'autumn'), winter = partOf(L, 'winter');
    u.uYear.value.set(L.snow || 0, winter, Math.min(1, autumn + 0.45 * winter), L.dry || 0);
    api.colours = C;
    return true;
  }
  return api;
}
