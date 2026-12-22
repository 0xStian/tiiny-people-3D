/* The grass: blades standing close together wherever somebody looks at the ground from close by, and flowers among them
   in spring and summer. There is no list of them. Two nets of tufts go wherever one looks, a close one round whoever
   looks and a wider one with broader blades beyond it; where a tuft of the net stands, how high it is and which way
   its blades lean is worked out on the graphics card from its place on the land alone, so that a tuft is the same one
   whenever one comes back to it. It grows as thick as the ground says (ground.js: not on a way, not under a house,
   not on rock), stands on the land's own surface, takes the ground's colours at its foot and is lit as the ground is:
   where the nets end it sinks into it, and no edge is seen. In the shade of a wood it is ferns that stand there, and where
   a wood opens, tall willowherb.

   The lighter picture has none of this: a processor would draw it blade by blade. */
import { THREE, air, col, lamplit, LEAFY } from './kit.js';
import { FIELD, leafPicture } from './trees.js';

const NEAR = {step: 0.3, n: 116, blades: 6}, WIDE = {step: 1.05, n: 116, blades: 4}, BLOOMS = {step: 0.52, n: 78}, SPIKES = {step: 0.85, n: 42}, FERNS = {step: 1.35, n: 33};      // step: metres from tuft to tuft; n: tufts each way

/* One tuft's blades, each a few faces: across (-1 to 1, metres come later), how far up, and which blade of the tuft. */
function bladesOf(many, rows) {
  const pos = [], id = [], idx = [];
  for (let b = 0; b < many; b++) {
    const from = pos.length / 3;
    for (let r = 0; r < rows; r++) { const t = r / rows; pos.push(-(1 - t * t * 0.75), t, 0, 1 - t * t * 0.75, t, 0); id.push(b, b); }
    pos.push(0, 1, 0); id.push(b);
    for (let r = 0; r < rows - 1; r++) { const a = from + 2 * r; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    idx.push(from + 2 * rows - 2, from + 2 * rows - 1, from + 2 * rows);
  }
  return [pos, id, idx];
}
/* One flower: a stalk, and petals round a heart. x and z: across; y: 0 at the foot, 1 at the head; id: 0 the stalk, 1 the petals, 2 the heart. */
function flowerOf() {
  const pos = [-0.06, 0, 0, 0.06, 0, 0, 0, 1, 0], id = [0, 0, 0], idx = [0, 1, 2];
  for (let p = 0; p < 5; p++) {
    const a = p * 1.2566, c = Math.cos(a), s = Math.sin(a), k = pos.length / 3;
    pos.push(c * 0.12, 1, s * 0.12, c * 0.7 - s * 0.42, 1.04, s * 0.7 + c * 0.42, c * 1.05, 1.0, s * 1.05, c * 0.7 + s * 0.42, 1.04, s * 0.7 - c * 0.42);
    id.push(1, 1, 1, 1); idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const k = pos.length / 3; pos.push(-0.26, 1.06, -0.26, 0.26, 1.06, -0.26, 0, 1.1, 0.32); id.push(2, 2, 2); idx.push(k, k + 2, k + 1);
  return [pos, id, idx];
}
/* A tall stalk with narrow leaves up to the middle and blossoms all round it from there to the top. id: 0 stalk and leaves, 1 blossoms. */
function spikeOf() {
  const pos = [-0.05, 0, 0, 0.05, 0, 0, 0, 1, 0], id = [0, 0, 0], idx = [0, 1, 2], put = (a, y, r, w, h, n) => { const c = Math.cos(a), s = Math.sin(a), k = pos.length / 3; pos.push(c * 0.04, y, s * 0.04, c * r * 0.6 - s * w, y + h * 0.75, s * r * 0.6 + c * w, c * r, y + h, s * r, c * r * 0.6 + s * w, y + h * 0.75, s * r * 0.6 - c * w); id.push(n, n, n, n); idx.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  for (let i = 0; i < 6; i++) put(i * 2.4, 0.10 + i * 0.075, 0.95 - 0.06 * i, 0.12, 0.05, 0);
  for (let i = 0; i < 12; i++) put(i * 2.4 + 0.7, 0.54 + i * 0.036, 0.50 - 0.032 * i, 0.19 - 0.010 * i, 0.012, 1);
  return [pos, id, idx];
}
/* A fern: fronds in a ring that rise and bow over, each a strip with the picture of one on it (trees.js). x: across; y: how far along the frond; id: which frond. */
function fernOf(fronds = 7, rows = 4) {
  const pos = [], id = [], idx = [], uv = [], [X, Y] = FIELD.frond[0];
  for (let f = 0; f < fronds; f++) for (let r = 0; r <= rows; r++) {
    const t = r / rows, k = pos.length / 3; pos.push(-1, t, 0, 1, t, 0); id.push(f, f);
    for (const x of [0.02, 0.98]) uv.push((X + (f % 2 + x) / 2) / 4, (Y + 1 - (0.004 + 0.99 * t)) / 4);
    if (r) idx.push(k - 2, k - 1, k, k - 1, k + 1, k);
  }
  return [pos, id, idx, uv];
}
function netOf([pos, id, idx, uv], n) {
  const g = new THREE.InstancedBufferGeometry(), cell = new Float32Array(n * n * 2);
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('aId', new THREE.BufferAttribute(new Float32Array(id), 1)); g.setIndex(idx); if (uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(pos.length).map((v, i) => (i % 3 === 1 ? 1 : 0)), 3));      // (worked out in the shader; but without one three.js takes the shape for one of flat faces)
  const all = []; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) all.push([i - n / 2, j - n / 2]);      // from the middle outwards: so the first so many of them are always a round piece
  all.sort((a, b) => Math.hypot(a[0] + 0.5, a[1] + 0.5) - Math.hypot(b[0] + 0.5, b[1] + 0.5)); all.forEach((c, i) => cell.set(c, 2 * i));
  g.setAttribute('aCell', new THREE.InstancedBufferAttribute(cell, 2)); g.instanceCount = Math.round(n * n * Math.PI / 4);
  return g;
}

/* Where a tuft stands and what it is like. uNet: metres from tuft to tuft, how far the net reaches (metres), from where
   on it stands at its full height (metres; 0: from the middle on), and how high it stands just now (0 to 1). */
const HEAD = `
attribute vec2 aCell; attribute float aId;
uniform vec4 uNet; uniform vec3 uMid; uniform float uNarrow; uniform vec4 uTurf;      // uTurf: tiles east, tiles south, points of the fine net to a tile, metres to a tile
uniform highp sampler2D uHeights; uniform sampler2D uGround; uniform sampler2D uNoise;
uniform vec3 uLush; uniform vec3 uThin; uniform vec3 uBlade; uniform vec3 uTip; uniform vec3 uAlp; uniform vec4 uYear; uniform float uBloom;
uniform float uWind; uniform float uTime; uniform vec4 uFern;
varying vec3 vBlade;
vec3 tpUp;
vec4 tpDice(vec2 c, uint more) {                       // four numbers of chance for a place of the net
  uvec4 v = uvec4(ivec4(ivec2(c) + 60000, int(more), int(more) + 17));
  v = v * 1664525u + 1013904223u; v.x += v.y * v.w; v.y += v.z * v.x; v.z += v.x * v.y; v.w += v.y * v.z;
  v ^= v >> 16u; v.x += v.y * v.w; v.y += v.z * v.x; v.z += v.x * v.y; v.w += v.y * v.z;
  return vec4(v >> 8u) / 16777215.0;
}
float tpLand(vec2 at) {                                // how high the ground is there (metres of the world), on the very faces it is drawn with; tpUp: which way it faces
  vec2 u = clamp((at / uTurf.w + 0.5) * uTurf.z, vec2(0.0), uTurf.xy * uTurf.z - 0.001);
  ivec2 k = ivec2(floor(u)); vec2 f = u - vec2(k);
  float a = texelFetch(uHeights, k, 0).r, b = texelFetch(uHeights, k + ivec2(1, 0), 0).r, c = texelFetch(uHeights, k + ivec2(0, 1), 0).r, d = texelFetch(uHeights, k + ivec2(1, 1), 0).r;
  float m = uTurf.w / uTurf.z;
  tpUp = normalize(vec3(-(b - a + d - c) * 0.5 / m, 1.0, -(c - a + d - b) * 0.5 / m));
  if (((k.x + k.y) & 1) == 1) return f.x + f.y <= 1.0 ? a + f.x * (b - a) + f.y * (c - a) : d + (1.0 - f.x) * (c - d) + (1.0 - f.y) * (b - d);
  return f.y >= f.x ? a + f.y * (c - a) + f.x * (d - c) : a + f.x * (b - a) + f.y * (d - b);
}`;
const TUFT = `
  vec2 cell = floor(uMid.xz / uNet.x) + aCell;
  vec4 r = tpDice(cell, 1u);
  vec2 at = (cell + 0.5 + (r.xy - 0.5) * 0.95) * uNet.x;
  vec2 uv0 = (at / uTurf.w + 0.5) / uTurf.xy;
  vec4 gm = textureLod(uGround, uv0, 0.0);
  float inside = step(0.0, min(min(uv0.x, uv0.y), min(1.0 - uv0.x, 1.0 - uv0.y)));
  float off = distance(at, uMid.xz);
  float high = uNet.w * inside * (1.0 - smoothstep(uNet.y * 0.72, uNet.y * 0.98, off)) * (uNet.z > 0.0 ? smoothstep(uNet.z * 0.72, uNet.z * 0.98, off) : 1.0);
  float n0 = textureLod(uNoise, at / 97.0, 0.0).r;
  vec4 n1 = textureLod(uNoise, mat2(0.8, 0.6, -0.6, 0.8) * at / 23.0 + 0.31, 0.0), n2 = textureLod(uNoise, mat2(0.6, -0.8, 0.8, 0.6) * at / 5.3, 0.0);
  float dry = clamp(n0 * 0.62 + n1.r * 0.5 - 0.12 + uYear.w * 0.3, 0.0, 1.0);
  float ground = tpLand(at);
  float gust = textureLod(uNoise, at / 71.0 - vec2(0.031, 0.017) * uTime * (0.6 + uWind), 0.0).r;
  vec2 blow = vec2(0.86, 0.5) * (0.05 + 0.10 * uWind + (0.10 + 0.55 * uWind) * gust) + (0.03 + 0.05 * uWind) * vec2(sin(uTime * 2.1 + at.x * 1.7 + at.y), cos(uTime * 1.8 + at.y * 1.9));`;
const BLADES = TUFT + `
  vec4 q = tpDice(cell, 5u + uint(aId) * 3u), q2 = tpDice(cell, 6u + uint(aId) * 3u);
  float thick = smoothstep(0.06, 0.62, gm.a + (n2.g - 0.5) * 0.24);
  high *= step(q.x, thick * 1.08) * (0.45 + 0.55 * thick);
  float tall = high * (0.13 + 0.17 * n2.r + 0.13 * n1.g + 0.16 * q.y * q.y) * (1.0 - 0.35 * dry) * (1.0 - 0.72 * uYear.x);
  float a = q.z * 6.2832; vec2 side = vec2(cos(a), sin(a)), lean = vec2(-side.y, side.x) * (0.18 + 0.62 * q.w);
  float up = position.y, away = max(0.05, distance(cameraPosition, vec3(at.x, ground, at.y)));
  float broad = max(uNet.x > 0.6 ? 0.021 : 0.0085 + 0.005 * q2.x, uNarrow * away) * step(0.001, tall);      // (never thinner than a point of the picture: thinner ones would glitter)
  vec2 spread = (q2.yz - 0.5) * uNet.x * 1.3;
  vec3 tpP = vec3(at.x + spread.x, ground, at.y + spread.y);
  tpP.y -= dot(spread, tpUp.xz) / tpUp.y;
  tpP.xz += side * position.x * broad + (lean + blow) * tall * up * up;
  tpP.y += tall * up * (1.0 - 0.22 * up * dot(lean, lean)) - 0.012;
  vec3 objectNormal = normalize(tpUp + vec3(lean.x, 0.0, lean.y) * (0.45 * up) + vec3(side.x, 0.0, side.y) * position.x * 0.35);
  vec3 foot = mix(uLush, uThin, dry * dry * 0.9), head = mix(uBlade, uTip, clamp(0.10 + 0.55 * dry * dry + 0.45 * q2.w * q2.w, 0.0, 1.0));
  head = mix(head, uAlp * 1.15, 0.55 * smoothstep(26.0, 62.0, ground));
  vBlade = mix(foot * (0.55 + 0.1 * n2.r), head * (0.86 + 0.3 * q2.x), 0.12 + 0.88 * up) * (0.6 + 0.4 * gm.a);
  vBlade = mix(vBlade, vec3(0.80, 0.85, 0.92), clamp(uYear.x * 1.3 - 0.35, 0.0, 0.85) * (0.4 + 0.6 * up));`;
const FLOWERS = TUFT + `
  float patchy = smoothstep(0.52, 0.76, n1.g * 0.62 + n2.b * 0.18 + n0 * 0.3);
  float grows = step(r.z, patchy * 0.80 * uBloom + 0.03 * uBloom) * smoothstep(0.35, 0.7, gm.a);
  float tall = high * grows * (0.20 + 0.22 * r.w), away = max(0.05, distance(cameraPosition, vec3(at.x, ground, at.y)));
  vec4 q = tpDice(cell, 9u); float a = q.x * 6.2832, up = min(position.y, 1.0);
  vec2 lean = vec2(cos(a), sin(a)) * 0.22, spin = vec2(cos(a), sin(a));
  float head = max(0.031 + 0.022 * q.y, uNarrow * away * 1.6) * step(0.001, tall);
  vec3 bloom = vec3(position.x * spin.x - position.z * spin.y, 0.0, position.x * spin.y + position.z * spin.x) * (aId < 0.5 ? 0.35 : 1.0) * head;
  bloom.y = -dot(bloom.xz, lean + blow) * 1.6 + (position.y - up) * head * 2.0;
  vec3 tpP = vec3(at.x, ground, at.y) + bloom;
  tpP.xz += (lean + blow) * tall * up * up; tpP.y += tall * up;
  vec3 objectNormal = tpUp;
  float kind = fract(n1.b * 1.7 + n0 * 2.3 + floor(q.z * 1.25) * 0.31);
  vec3 petal = kind < 0.30 ? vec3(0.90, 0.88, 0.84) : kind < 0.56 ? vec3(0.90, 0.62, 0.07) : kind < 0.78 ? vec3(0.44, 0.22, 0.66) : vec3(0.82, 0.22, 0.30);
  vBlade = aId < 0.5 ? uBlade * 0.7 : aId < 1.5 ? petal * (0.8 + 0.25 * q.w) : (kind < 0.30 ? vec3(0.86, 0.56, 0.05) : kind < 0.56 ? vec3(0.62, 0.34, 0.03) : vec3(0.12, 0.08, 0.10));`;
const SPIKED = TUFT + `
  float open = smoothstep(0.01, 0.05, gm.b) * (1.0 - smoothstep(0.075, 0.12, gm.b));                       // (at the edge of a wood, and where it opens)
  float patchy = smoothstep(0.50, 0.66, n1.b * 0.72 + n0 * 0.30 + n2.g * 0.10);
  float grows = step(r.z, patchy * (0.10 + 0.75 * open) * uBloom) * smoothstep(0.30, 0.6, gm.a) * (1.0 - smoothstep(30.0, 52.0, ground));
  float tall = high * grows * (0.62 + 0.42 * r.w), up = min(position.y, 1.0), away = max(0.05, distance(cameraPosition, vec3(at.x, ground, at.y)));
  vec4 q = tpDice(cell, 9u); float a = q.x * 6.2832; vec2 spin = vec2(cos(a), sin(a)), lean = spin * 0.10 + blow * 0.7;
  float wide = max(aId < 0.5 ? 0.105 : 0.088, uNarrow * away * 1.8) * step(0.001, tall) * (0.8 + 0.4 * q.y);
  vec3 tpP = vec3(at.x, ground, at.y); tpP.xz += vec2(position.x * spin.x - position.z * spin.y, position.x * spin.y + position.z * spin.x) * wide + lean * tall * up * up; tpP.y += tall * up;
  vec3 objectNormal = normalize(tpUp + vec3(position.x * spin.x - position.z * spin.y, 0.0, position.x * spin.y + position.z * spin.x) * 0.9);
  vec3 petal = mix(vec3(0.62, 0.13, 0.42), vec3(0.42, 0.18, 0.58), step(0.62, fract(n1.b * 3.1 + n0)));
  vBlade = aId < 0.5 ? uBlade * (0.55 + 0.45 * up) : petal * (0.75 + 0.6 * (up - 0.5) + 0.3 * q.w);`;
const FERNY = TUFT + `
  float grows = step(r.z, smoothstep(0.03, 0.085, gm.b) * (0.13 + 0.80 * smoothstep(0.45, 0.58, n1.g * 0.6 + n2.r * 0.25 + n0 * 0.3))) * (1.0 - smoothstep(0.02, 0.05, gm.r)) * (1.0 - smoothstep(0.02, 0.2, gm.g)) * uFern.w;
  vec4 q = tpDice(cell, 9u), q2 = tpDice(cell, 12u + uint(aId)); float size = high * grows * (0.55 + 0.45 * r.w), a = (aId + q.x + 0.5 * (q2.x - 0.5)) * 1.2566, s = position.y, away = max(0.05, distance(cameraPosition, vec3(at.x, ground, at.y)));
  vec2 dir = vec2(cos(a), sin(a)), side = vec2(-dir.y, dir.x); float reach = size * (0.56 + 0.26 * q2.y), rise = size * (0.92 + 0.34 * q2.z), across = position.x * 0.25 * size;
  float bow = 1.65 * s - (1.05 + 0.4 * q2.w) * s * s; vec2 sway = blow * 0.35 * s * s * size;
  vec3 tpP = vec3(at.x, ground - 0.02, at.y); tpP.xz += dir * reach * s + side * across + sway; tpP.y += rise * bow - abs(across) * 0.35 + dot(dir * reach * s, -tpUp.xz) * 0.7;
  float fall = 1.65 - (2.1 + 0.8 * q2.w) * s; vec3 objectNormal = normalize(vec3(-dir.x * fall * 0.75 + side.x * position.x * 0.5, 1.0, -dir.y * fall * 0.75 + side.y * position.x * 0.5));
  vBlade = uFern.rgb * (0.62 + 0.62 * s) * (0.86 + 0.34 * q.w) * (0.92 + 0.16 * q2.x);`;
const THROUGH = THREE.ShaderChunk.lights_lambert_pars_fragment.replace('float dotNL = saturate( dot( geometryNormal, directLight.direction ) );',
  'float dotNL = saturate( dot( geometryNormal, directLight.direction ) ) + 0.45 * pow( saturate( dot( - geometryViewDir, directLight.direction ) ), 4.0 );');      // (against the sun the light comes through the blades)

/* land, ground (ground.js), u: what the ground itself is painted with (terrain.js uniforms). */
export function makeGrass(land, ground, u) {
  const {w, h, T, sub} = land, group = new THREE.Group(); group.name = 'grass';
  const own = {uHeights: {value: ground.heights}, uTurf: {value: new THREE.Vector4(w, h, sub, T)}, uMid: {value: new THREE.Vector3()}, uNarrow: {value: 0}, uBlade: {value: new THREE.Color()}, uTip: {value: new THREE.Color()}, uBloom: {value: 0}, uFern: {value: new THREE.Vector4(0.1, 0.2, 0.05, 1)}, uWind: air.wind, uTime: air.time};
  const make = (kind, shape, spec) => {
    const leafy = kind === 'ferns', mat = new THREE.MeshLambertMaterial(leafy ? {...LEAFY, vertexColors: false, map: leafPicture()} : {side: THREE.DoubleSide}), net = {value: new THREE.Vector4(spec.step, spec.step * spec.n / 2, 0, 0)};
    mat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, own, {uNet: net}); for (const k of ['uGround', 'uNoise', 'uLush', 'uThin', 'uAlp', 'uYear']) sh.uniforms[k] = u[k];
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD).replace('#include <beginnormal_vertex>', {flowers: FLOWERS, spikes: SPIKED, ferns: FERNY}[kind] || BLADES).replace('#include <begin_vertex>', 'vec3 transformed = tpP;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBlade;').replace('#include <color_fragment>', leafy ? 'diffuseColor.rgb = vBlade * diffuseColor.rgb * 1.5;' : 'diffuseColor.rgb = vBlade;')
        .replace('#include <lights_lambert_pars_fragment>', THROUGH).replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;');
      lamplit(sh);
    };
    mat.customProgramCacheKey = () => 'grass:' + kind;
    const mesh = new THREE.Mesh(netOf(shape, spec.n), mat); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.name = 'grass-' + kind;
    group.add(mesh);
    return {mesh, net: net.value, spec};
  };
  const near = make('near', bladesOf(NEAR.blades, 2), NEAR), wide = make('wide', bladesOf(WIDE.blades, 2), WIDE), blooms = make('flowers', flowerOf(), BLOOMS), spikes = make('spikes', spikeOf(), SPIKES), ferns = make('ferns', fernOf(), FERNS), FERN = {spring: [92, 132, 48], summer: [70, 112, 44], autumn: [142, 104, 48], winter: [116, 92, 62]}, tone = new THREE.Color(), tone2 = new THREE.Color();
  const look = new THREE.Vector3();
  let sig = '';
  return {group, nets: {near, wide, blooms, spikes, ferns},
    /* The colours of the moment (terrain.js colours) and how many flowers are out. */
    recolor(C, L) {
      const s = [L.season, L.from, Math.round(L.mix * 48), Math.round((L.dry || 0) * 24)].join();
      if (s === sig) return;
      sig = s; own.uBlade.value.copy(col(C.blade)); own.uTip.value.copy(col(C.tip));
      const out = {spring: 1, summer: 0.80, autumn: 0.10, winter: 0};
      own.uBloom.value = ((out[L.from] ?? 0.5) * (1 - L.mix) + (out[L.season] ?? 0.5) * L.mix) * (1 - 0.8 * (L.dry || 0));
      tone.copy(col(FERN[L.from] || FERN.summer)).lerp(tone2.copy(col(FERN[L.season] || FERN.summer)), L.mix); own.uFern.value.set(tone.r, tone.g, tone.b, 1 - (((L.from === 'winter') * (1 - L.mix)) + (L.season === 'winter') * L.mix) * 0.75);
    },
    /* Set for the picture that is drawn next. at: what is looked at (on the ground); eyes: whether from someone's eyes;
       px: pixels to a metre at that place (from above) or a metre from the eyes. */
    view(camera, at, eyes, tall, less) {      // (less: it reaches less far, where a computer is slow)
      const part = less ? 0.62 : 1; for (const q of [near, wide, blooms, spikes, ferns]) { q.net.y = q.spec.step * q.spec.n / 2 * part; q.mesh.geometry.instanceCount = Math.round(q.spec.n * q.spec.n * Math.PI / 4 * part * part); }
      const k = tall / (2 * Math.tan(camera.fov * Math.PI / 360)), p = camera.position;
      if (eyes) {
        look.set(0, 0, -1).applyQuaternion(camera.quaternion); look.y = 0; if (look.lengthSq() > 1e-6) look.normalize();
        own.uMid.value.set(p.x + look.x * 9, 0, p.z + look.z * 9);
        near.net.w = wide.net.w = blooms.net.w = spikes.net.w = ferns.net.w = 1;
      } else {
        const px = k / Math.max(1, p.distanceTo(at));
        own.uMid.value.copy(at);
        near.net.w = blooms.net.w = THREE.MathUtils.smoothstep(px, 26, 44); spikes.net.w = ferns.net.w = THREE.MathUtils.smoothstep(px, 14, 24); wide.net.w = THREE.MathUtils.smoothstep(px, 9, 17);
      }
      wide.net.z = near.net.w > 0.98 ? near.net.y : 0;
      own.uNarrow.value = 0.62 / k;
      near.mesh.visible = near.net.w > 0.01; wide.mesh.visible = wide.net.w > 0.01; blooms.mesh.visible = blooms.net.w > 0.01 && own.uBloom.value > 0.01; spikes.mesh.visible = spikes.net.w > 0.01 && own.uBloom.value > 0.15; ferns.mesh.visible = ferns.net.w > 0.01 && own.uFern.value.w > 0.05;
    },
    dispose() { for (const q of [near, wide, blooms, spikes, ferns]) { q.mesh.geometry.dispose(); q.mesh.material.dispose(); } }};
}
