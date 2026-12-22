/* The water: lakes and the sea at their level, and the rivers, each running down its course at the height the world
   keeps for it. On the land itself the sheet is laid over the fine net of the ground (land.js works out the water's
   level for every point of it: level across a river, falling along it); the ground itself cuts it off where it rises
   out of it, so a shore is as uneven as its ground. Beyond the land's edge, where the land lies mirrored, one piece
   is laid from tile to tile. The water shows the ground through where it is shallow, the sky where one looks along
   it (with its clouds, and the hills and woods beyond the shore standing on their heads), and the sun; it runs down the
   rivers, white where it drops; it freezes along the shores in winter, and stands higher in a flood. Where a river
   falls, spray hangs in the air. */
import { THREE, picture, col, airy, LAMP } from './kit.js';
import { PAD, noise, chance } from './land.js';
import { SKY } from './sky.js';

/* A small water that is no part of the land's own (the lily pond, the hot spring): where it lies on the ground there.
   x, y (tiles): its middle; r (metres): about how wide it is, half of it. Its level is that of the ground round it: on
   a slope the uphill side runs under the grass, and the downhill side wants a bank (low: how far the ground lies
   under the water there, by direction). */
export function poolOf(land, x, y, r) {
  const wide = a => r * (0.84 + 0.34 * noise(Math.cos(a) * 1.4 + x * 1.7 + 20, Math.sin(a) * 1.4 + y * 1.7 + 20, 31)), rim = [];
  for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, q = wide(a); rim.push(land.ground(x + Math.cos(a) * q / land.T, y + Math.sin(a) * q / land.T)); }
  const lvl = Math.max(land.ground(x, y) + 0.1, rim.reduce((s, v) => s + v, 0) / rim.length + 0.05);
  return {x, y, r, lvl, wide, low: a => lvl - land.ground(x + Math.cos(a) * wide(a) / land.T, y + Math.sin(a) * wide(a) / land.T)};
}

const SNOW = new THREE.Color(0.72, 0.78, 0.86);
const VERT = `
attribute vec2 aFlow; attribute float aSteep; attribute float aFade; attribute float aOut; attribute float aEdge; attribute float aStill;
uniform float uRise; uniform vec2 uLand; uniform float uTile; uniform float uSub;
varying vec3 vWorld; varying vec2 vFlow; varying float vSteep; varying float vFade; varying vec2 vUv; varying float vOut; varying float vEdge; varying float vStill;
#include <common>
#include <fog_pars_vertex>
void main() {
  vec3 p = position; p.y += uRise;
  vec4 world = modelMatrix * vec4(p, 1.0);
  vWorld = world.xyz; vFlow = aFlow; vSteep = aSteep; vFade = aFade; vOut = aOut; vEdge = aEdge; vStill = aStill;
  vUv = ((world.xz / uTile + 0.5) * uSub + 0.5) / (uLand * uSub + 1.0);
  vec4 mvPosition = viewMatrix * world;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
const FRAG = `
uniform sampler2D uDepth; uniform sampler2D uWaves; uniform sampler2D uShape; uniform sampler2D uKind; uniform float uTime; uniform float uRise; uniform float uIce; uniform float uLight; uniform vec3 uWhite; uniform float uRough;
uniform vec3 uBeam; uniform vec3 uBeamCol; uniform vec3 uDeep; uniform vec3 uShallow; uniform vec3 uGrass; uniform vec3 uWoods; uniform vec3 uStone; uniform vec2 uLand; uniform float uTile; uniform float uSub; uniform float uHaze;
varying vec3 vWorld; varying vec2 vFlow; varying float vSteep; varying float vFade; varying vec2 vUv; varying float vOut; varying float vEdge; varying float vStill;
#include <common>
#include <fog_pars_fragment>
${SKY}
${LAMP}
const mat2 A1 = mat2(0.80, 0.60, -0.60, 0.80), A2 = mat2(0.33, -0.944, 0.944, 0.33), A3 = mat2(-0.72, 0.694, -0.694, -0.72);      // (the waves lie across one another at odd angles, and their pictures are of sizes that never meet again: no pattern repeats)
/* The waves at a place, drawn down the river by go: how they slope (xy), and how high they stand (z). */
vec3 waves(vec2 p, vec2 go, float close) {
  vec2 q = p - go;
#ifdef TP_LOW
  vec4 a = texture2D(uWaves, A1 * q / 41.0 + uTime * vec2(0.0131, 0.0043)), b = texture2D(uWaves, A2 * q / 11.3 + uTime * vec2(0.0230, -0.0112));      // (two of the four: a processor works them out)
  return vec3((a.xy - 0.5) * A1 * 0.8 + (b.xy - 0.5) * A2 * 1.2, a.z * 0.55 + b.z * 0.45);
#else
  vec4 a = texture2D(uWaves, A1 * q / 41.0 + uTime * vec2(0.0131, 0.0043)), b = texture2D(uWaves, A2 * q / 17.3 + uTime * vec2(0.0230, -0.0112)), c = texture2D(uWaves, A3 * q / 6.1 + uTime * vec2(-0.0410, 0.0270)), d = texture2D(uWaves, A1 * q / 2.3 + uTime * vec2(0.071, 0.052));
  vec2 s = (a.xy - 0.5) * A1 * 0.8 + (b.xy - 0.5) * A2 * 0.9 + ((c.xy - 0.5) * A3 * 0.8 + (d.xy - 0.5) * A1 * 0.5 * close) * close;
  return vec3(s, a.z * 0.45 + b.z * 0.35 + c.z * 0.2);
#endif
}
void main() {
  float depth = texture2D(uDepth, vUv).r * 8.0 - 2.0 + uRise;          // metres of water over the ground here
  depth = mix(depth, (vOut > 1.5 ? vOut - 2.0 : 0.45) + uRise, step(0.5, vOut));      // (a river beyond the land's edge: the ground there is coarser than this knows; a small water brings its own depth along)
  vec2 p = vWorld.xz;
  depth += step(1.5, vOut) * (texture2D(uWaves, p / 7.3).a + texture2D(uWaves, p / 2.9).a - 1.0) * 0.34;      // (its shore is no ruler's line)
  float speed = length(vFlow), far = length(cameraPosition - vWorld), drop = min(1.0, vSteep);
  vec2 dir = speed > 0.001 ? vFlow / speed : vec2(0.0);
  float run = speed * (0.5 + 2.2 * drop);                              // how fast it runs: a river more than a lake, a drop most
  // The ripples go with the water. Two layers of them are each carried down the river for three seconds and then
  // begin again, the one half-way through when the other begins, and the water is drawn from both, each the more the
  // less far it has gone. So the water runs on and on, and where the river turns, its ripples are never pulled out
  // of shape, however long one watches. (Carried on for good, as they were, they would be: more the longer the page
  // was open, until a bend was all streaks.)
  float ph0 = fract(uTime / 3.0), ph1 = fract(uTime / 3.0 + 0.5), k1 = abs(1.0 - 2.0 * ph0), close = 1.0 - smoothstep(60.0, 420.0, far);
  vec2 go0 = dir * run * ph0 * 5.4, go1 = dir * run * ph1 * 5.4;
  vec3 wave = mix(waves(p, go0, close), waves(p + 13.7, go1, close), k1);
  // the wind goes over the water in patches: here it is ruffled, there it lies smooth
  float gust = texture2D(uWaves, p / 263.0 + uTime * vec2(0.0042, 0.0019)).a, ruffled = mix(0.35, 1.15, smoothstep(0.30, 0.72, gust + 0.35 * uRough));
  float ice = uIce * smoothstep(1.7, 0.25, depth) * (1.0 - min(1.0, vSteep * 4.0 + speed * 0.5));
  float choppy = (0.24 + 0.55 * uRough + 0.18 * min(1.0, speed) + 1.3 * min(1.0, vSteep * 2.0)) * mix(ruffled, 1.0, min(1.0, speed)) * (1.0 - ice);
  vec3 N = normalize(vec3(-wave.x * choppy, 1.0, -wave.y * choppy)), V = normalize(cameraPosition - vWorld);
  float fres = 0.022 + 0.978 * pow(1.0 - max(dot(N, V), 0.0), 5.0) * mix(1.0, 0.72, min(1.0, uRough + 0.4 * (1.0 - close)));      // (looked down at, water shows what is in it; looked along, the sky)
  vec3 R = reflect(-V, N); R.y = abs(R.y) + 0.012; R = normalize(R);
  vec3 sky = tpSkyBelow(R);
#ifdef TP_LOW
  float sun = 1.0;
#else
  float sun = tpCloudy(vWorld);                                        // (1: in the sun, less: in the shadow of a cloud)
  if (fres > 0.045) {                                                  // what stands on the other shore: along the way the light came, how far the land stands over it, as seen from here
    vec3 Q = reflect(-V, normalize(vec3(-wave.x * choppy * 0.4, 1.0, -wave.y * choppy * 0.4))); Q.y = abs(Q.y) + 0.006; Q = normalize(Q);
    float t = 4.0, most = -1.0, way = 0.0, clear = 1.0; vec2 there = vec2(0.0);
    for (int i = 0; i < 22; i++) {
      vec3 q = vWorld + Q * t; vec2 at = ((q.xz / uTile + 0.5) * uSub + 0.5) / (uLand * uSub + 1.0);
      vec2 tile = q.xz / uTile, past = max(-0.5 - tile, tile - (uLand - 0.5)); float seen = 1.0 - smoothstep(9.0, 17.0, max(past.x, past.y));      // (beyond the land's edge it fades out: terrain.js. A mountain nobody sees there is not mirrored either)
      float over = mix(-0.2, (textureLod(uShape, at, 0.0).r - q.y) / t, seen);
      if (over > most) { most = over; way = t; there = at; clear = seen; }
      t *= 1.28;
    }
    vec4 kind = textureLod(uKind, there, 0.0);
    vec3 land = mix(mix(uGrass, uWoods, kind.g), uStone, kind.r) * uLight * (0.62 + 0.38 * sun);
    sky = mix(sky, mix(land, tpHazy(uHorizon, Q, uSunDir, uSunCol, uSunOn), 1.0 - exp(-way / uHaze)), smoothstep(-0.035, 0.045, most) * clear);      // (its edge is as soft as ruffled water makes it)
  }
#endif
  vec3 body = mix(uShallow, uDeep, 1.0 - exp(-max(depth, 0.0) * 0.75)) * uLight * (0.66 + 0.34 * sun) * (0.90 + 0.20 * gust);
  body += uShallow * uBeamCol * 0.10 * max(0.0, wave.z - 0.5) * pow(max(0.0, dot(V.xz, -uBeam.xz)), 2.0);                 // (light that comes through a crest)
  vec3 c = mix(body, sky, clamp(fres, 0.0, 1.0));
  vec3 G = normalize(vec3(N.x, 0.42 + 0.58 * N.y, N.z)), HV = normalize(V + uBeam);                                               // the sun or the moon on it: a path of sparks, broad where it is ruffled
  c += uBeamCol * sun * (pow(max(dot(G, HV), 0.0), 420.0) * 2.6 + pow(max(dot(N, HV), 0.0), 60.0) * 0.10) * (1.0 - ice);
  vec3 lamp = tpLamp(vWorld, vec3(0.0, 1.0, 0.0)), open = 0.80 * uWhite * (0.7 + 0.3 * sun) + 0.5 * lamp;      // windows and fires by the water, at night; and the light on what is white there: foam and ice are as bright as snow beside them would be
  c += lamp * (0.05 + 0.35 * fres);
  float bank = smoothstep(-0.07, -0.004, vEdge) * step(vEdge, 0.05) * (0.25 + 0.75 * smoothstep(0.1, 1.0, vSteep * 4.0)) * (1.0 - vStill);      // (along a river's edge, in tiles: the water is cut off there)
  float lap = 0.075 + 0.055 * sin(uTime * 0.8 + wave.z * 9.0 + gust * 25.0);                                                        // foam: a thin line where the water laps at the shore, and where it drops
  float edge = max(smoothstep(lap, 0.0, depth) * step(-0.3, depth) * smoothstep(0.36, 0.66, wave.z + 0.25 * gust), bank * 0.7) * 0.62;
  float streak = smoothstep(0.50, 0.80, mix(texture2D(uWaves, (p - go0) * 0.31).b, texture2D(uWaves, (p - go1) * 0.31 + vec2(0.41, 0.17)).b, k1) * 0.62 + mix(texture2D(uWaves, (p - go0) * 0.83).b, texture2D(uWaves, (p - go1) * 0.83 + 0.3).b, k1) * 0.38 + 0.36 * drop);
  float white = clamp(edge * (1.0 - ice) + min(1.0, vSteep * 1.7 + 0.12 * min(1.0, speed)) * streak, 0.0, 1.0);
  // A fall comes down in threads, broad ones and fine ones: white where they break, clear between them, and ragged at its sides.
  float falls = smoothstep(0.35, 0.80, vSteep) * (1.0 - vStill), thread = 0.5;
  if (falls > 0.0) {
    float down = vWorld.y + uTime * 5.5, side = smoothstep(0.3, 0.7, dir.x * dir.x), lod = log2(max(1.0, far * 0.026));      // (how coarse a picture of the waves will do from there: a branch has no slopes to go by)
    thread = 0.55 * mix(textureLod(uWaves, vec2(p.x / 9.0, down / 61.0), lod).b, textureLod(uWaves, vec2(p.y / 9.0, down / 61.0), lod).b, side) + 0.45 * mix(textureLod(uWaves, vec2(p.x / 2.7 + 0.3, down / 23.0), lod + 1.7).b, textureLod(uWaves, vec2(p.y / 2.7 + 0.3, down / 23.0), lod + 1.7).b, side);
    white = mix(white, 0.16 + 0.84 * smoothstep(0.40, 0.64, thread), falls * 0.9);
  }
  c = mix(c, vec3(0.86, 0.91, 0.94) * open, white * 0.88);
  float alpha = clamp(max(mix(0.38 + 0.12 * min(1.0, speed), 0.985, 1.0 - exp(-max(depth, 0.0) * 1.5)) + fres, white), 0.0, 0.985) * smoothstep(-0.02, 0.06, depth + 0.02);
  c = mix(c, vec3(0.70, 0.80, 0.86) * (0.92 + 0.12 * gust) * open + sky * 0.10, ice);      // ice along the shores in winter
  alpha = mix(alpha, 0.95, ice);
  alpha *= max(1.0 - smoothstep(-0.016, 0.012, vEdge + falls * (0.01 + 0.55 * abs(thread - 0.5))), vStill);      // (where it runs into still water, that water's shore is the edge)
  gl_FragColor = vec4(c, alpha * vFade);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #ifdef TP_LOW
  gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, smoothstep(fogNear, fogFar, vFogDepth));
  #else
  gl_FragColor.rgb = mix(gl_FragColor.rgb, pow(tpHazy(pow(fogColor, vec3(2.2)), -V, uSunDir, uSunCol, uSunOn), vec3(0.4545)), 1.0 - exp(-max(0.0, vFogDepth - fogNear) / fogFar));      // (the haze before it: kit.js)
  #endif
}`;
/* A picture of waves that meets itself at its edges: how they slope (RG), how high they stand (B), and broad soft
   patches (A). Waves of many lengths that run roughly one way, the long ones higher than the short ones. */
function wavePicture(n) {
  const h = new Float32Array(n * n), sx = new Float32Array(n * n), sy = new Float32Array(n * n), soft = new Float32Array(n * n), T2 = 2 * Math.PI, tab = Float32Array.from({length: n}, (_, i) => Math.sin(i / n * T2));
  const sum = (kx, ky, ph, a, slopes) => {
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const w = ((kx * i + ky * j + ph) % n + n) % n | 0, si = tab[w], co = tab[(w + (n >> 2)) % n], k = j * n + i;
      if (slopes) { h[k] += a * si; sx[k] += a * co * kx; sy[k] += a * co * ky; } else soft[k] += a * si;
    }
  };
  for (let q = 0; q < 44; q++) {
    const k = 2.5 * Math.pow(9.5, q / 43) + chance(q, 1, 91) * 0.8, way = (chance(q, 2, 91) + chance(q, 3, 91) - 1) * 1.5, kx = Math.round(k * Math.cos(way)), ky = Math.round(k * Math.sin(way));
    sum(kx, ky, Math.floor(chance(q, 4, 91) * n), Math.pow(Math.hypot(kx, ky) || 1, -1.55), true);
  }
  for (let q = 0; q < 18; q++) { const kx = 1 + Math.floor(chance(q, 5, 92) * 5) * (q & 1 ? 1 : -1), ky = Math.floor(chance(q, 6, 92) * 9) - 4; sum(kx, ky, Math.floor(chance(q, 7, 92) * n), 1 / (1 + Math.hypot(kx, ky)), false); }
  const spread = a => { let v = 0; for (const x of a) v += x * x; return Math.sqrt(v / a.length) || 1; }, kh = 0.17 / spread(h), ks = 0.17 / Math.max(spread(sx), spread(sy)), kf = 0.2 / spread(soft), d = new Uint8Array(4 * n * n), b = v => Math.max(0, Math.min(255, Math.round(v * 255)));
  for (let k = 0; k < n * n; k++) { d[4 * k] = b(0.5 + sx[k] * ks); d[4 * k + 1] = b(0.5 + sy[k] * ks); d[4 * k + 2] = b(0.5 + h[k] * kh); d[4 * k + 3] = b(0.5 + soft[k] * kf); }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

const SPRAY_VERT = `
attribute float aPhase; attribute float aTall;
uniform float uTime; uniform float uSize;
varying float vLife;
#include <common>
#include <fog_pars_vertex>
void main() {
  float life = fract(uTime * 0.28 + aPhase);
  vec3 p = position + vec3(sin(aPhase * 40.0) * 0.5 * life, aTall * (life * 1.4 - life * life * 0.9), cos(aPhase * 31.0) * 0.5 * life);
  vLife = life;
  vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  gl_PointSize = uSize * (0.6 + life) / max(1.0, -mvPosition.z);
  #include <fog_vertex>
}`;
const SPRAY_FRAG = `
uniform sampler2D uDot; uniform vec3 uWhite;
varying float vLife;
#include <common>
#include <fog_pars_fragment>
void main() {
  float a = texture2D(uDot, gl_PointCoord).a * (1.0 - vLife) * 0.5;
  gl_FragColor = vec4(vec3(0.95, 0.97, 1.0) * 0.86 * uWhite, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

/* o: sky (the sky's own numbers: sky.js uniforms), low (the lighter picture: the shores are not mirrored). */
export function makeWater(land, W, o = {}) {
  const {w, h, T, sub, fw, fh, H} = land, {WL, WF, WS, WR} = land.net, group = new THREE.Group();
  // how deep the water is over every point of the fine net, as a picture the sheet reads (a quarter of a hand to a step)
  const depth = new Uint8Array(fw * fh);
  for (let k = 0; k < fw * fh; k++) depth[k] = Number.isNaN(WL[k]) ? 0 : Math.max(0, Math.min(255, Math.round((WL[k] - H[k] + 2) / 8 * 255)));
  const depthTex = new THREE.DataTexture(depth, fw, fh, THREE.RedFormat, THREE.UnsignedByteType);
  depthTex.wrapS = depthTex.wrapT = THREE.MirroredRepeatWrapping; depthTex.magFilter = depthTex.minFilter = THREE.LinearFilter; depthTex.needsUpdate = true;
  const ripple = wavePicture(o.low ? 128 : 256);
  // what the water mirrors of the land: how high it stands (woods with their trees on it), and what it is made of
  let shapeTex = null, kindTex = null;
  if (!o.low) {
    const half = new Uint16Array(fw * fh), kind = new Uint8Array(4 * w * h);
    for (let fj = 0; fj < fh; fj++) for (let fi = 0; fi < fw; fi++) { const k = fj * fw + fi; let wood = 0; for (const [c, s] of land.kinds(fi / sub - 0.5, fj / sub - 0.5)) if (c === 'f') wood += s; half[k] = THREE.DataUtils.toHalfFloat(H[k] + 9 * Math.max(0, wood - 0.3) * (0.8 + 0.5 * chance(fi, fj, 7))); }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = W.rows[y][x], k = 4 * (y * w + x); kind[k] = c === '^' ? 255 : 0; kind[k + 1] = c === 'f' ? 255 : 0; kind[k + 3] = 255; }
    const tex = (d, a, b, f, t) => { const x = new THREE.DataTexture(d, a, b, f, t); x.wrapS = x.wrapT = THREE.MirroredRepeatWrapping; x.magFilter = x.minFilter = THREE.LinearFilter; x.needsUpdate = true; return x; };
    shapeTex = tex(half, fw, fh, THREE.RedFormat, THREE.HalfFloatType); kindTex = tex(kind, w, h, THREE.RGBAFormat, THREE.UnsignedByteType);
  }
  const {WE, WT} = land.net, pos = [], flow = [], steep = [], fade = [], beyond = [], edge = [], still = [], index = [];
  let pieces = 0, running = 0;
  // -- on the land itself: over the fine net, tile by tile. A tile whose water stands at one level all over is one
  // piece; any other is laid point by point, wherever all four corners of a mesh of the net have water. (Split as the
  // ground's own meshes are: where the ground stands over the water at every corner, it then does all over.)
  const made = new Int32Array(fw * fh).fill(-1);
  const P = k => {
    if (made[k] < 0) { const fi = k % fw, fj = (k - fi) / fw; made[k] = pos.length / 3; pos.push((fi / sub - 0.5) * T, WL[k], (fj / sub - 0.5) * T); flow.push(WF[2 * k], WF[2 * k + 1]); steep.push(WS[k]); fade.push(WR[k]); beyond.push(0); edge.push(WE[k]); still.push(WT[k]); }
    return made[k];
  };
  const mesh = (a, b, c, d, odd) => { if (odd) index.push(P(a), P(c), P(b), P(b), P(c), P(d)); else index.push(P(a), P(c), P(d), P(a), P(d), P(b)); pieces++; };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const f0 = i * sub, g0 = j * sub;
    let all = true, any = false, level = true, first = NaN;
    for (let b = 0; b <= sub; b++) for (let a = 0; a <= sub; a++) {
      const k = (g0 + b) * fw + f0 + a, v = WL[k];
      if (Number.isNaN(v)) { all = false; continue; }
      any = true;
      if (Number.isNaN(first)) first = v; else if (Math.abs(v - first) > 1e-4) level = false;
      if (WF[2 * k] || WF[2 * k + 1] || WR[k] < 1 || WE[k] > -0.99) level = false;
    }
    if (!any) continue;
    if (all && level) { const k = g0 * fw + f0; mesh(k, k + sub, k + sub * fw, k + sub * fw + sub, false); continue; }
    for (let b = 0; b < sub; b++) for (let a = 0; a < sub; a++) {
      const k = (g0 + b) * fw + f0 + a;
      if (Number.isNaN(WL[k]) || Number.isNaN(WL[k + 1]) || Number.isNaN(WL[k + fw]) || Number.isNaN(WL[k + fw + 1])) continue;
      mesh(k, k + 1, k + fw, k + fw + 1, ((f0 + a + g0 + b) & 1) === 1);
      if (WF[2 * k] || WF[2 * k + 1] || WF[2 * (k + fw + 1)] || WF[2 * (k + fw + 1) + 1]) running++;
    }
  }
  // -- beyond the land's edge: a piece between every four neighbouring tiles of which one at least has water, or
  // what of such a piece lies outside the land
  const S = (i, j) => land.surfAt(i, j), F = (i, j) => { const k = land.mir(j, h) * w + land.mir(i, w); return land.river[k] < 0 ? [0, 0] : [land.flow[2 * k] * (i < 0 || i >= w ? -1 : 1), land.flow[2 * k + 1] * (j < 0 || j >= h ? -1 : 1)]; };
  const NEXT = [[1, 2], [0, 3], [0, 3], [1, 2]], X0 = -0.5, X1 = w - 0.5, Y0 = -0.5, Y1 = h - 0.5;
  for (let j = -PAD; j < h - 1 + PAD; j++) for (let i = -PAD; i < w - 1 + PAD; i++) {
    if (i >= 0 && i <= w - 2 && j >= 0 && j <= h - 2) continue;      // (the land itself)
    const at = [[i, j], [i + 1, j], [i, j + 1], [i + 1, j + 1]], s = at.map(([a, b]) => S(a, b));
    if (s.every(Number.isNaN)) continue;
    const fl = at.map(([a, b]) => F(a, b)), wet = s.map(v => !Number.isNaN(v)), runs = fl.filter((f, n) => wet[n] && (f[0] || f[1]));
    const lvl = s.map((v, n) => {                     // a corner on dry land takes the level of the water beside it (of a river, a little under it: its sheet dips into the bank, and the river is as narrow as its bed)
      if (!Number.isNaN(v)) return v;
      const near = NEXT[n].map(m => s[m]).filter(x => !Number.isNaN(x));
      return (near.length ? near.reduce((a, b) => a + b, 0) / near.length : s[3 - n]) - (runs.length ? 0.25 : 0);
    });
    const mean = runs.length ? [runs.reduce((a, f) => a + f[0], 0) / runs.length, runs.reduce((a, f) => a + f[1], 0) / runs.length] : [0, 0];
    const wl = lvl.filter((v, n) => wet[n]), drop = (Math.max(...wl) - Math.min(...wl)) / T, fls = at.map((q, n) => (wet[n] && (fl[n][0] || fl[n][1]) ? fl[n] : mean));
    const parts = [];                                             // all of it, or what of it lies beyond the land
    if (i + 1 <= X0 || i >= X1 || j + 1 <= Y0 || j >= Y1) parts.push([i, i + 1, j, j + 1]);
    else {
      if (i < X0) parts.push([i, X0, j, j + 1]);
      if (i + 1 > X1) parts.push([X1, i + 1, j, j + 1]);
      const xa = Math.max(i, X0), xb = Math.min(i + 1, X1);
      if (j < Y0) parts.push([xa, xb, j, Y0]);
      if (j + 1 > Y1) parts.push([xa, xb, Y1, j + 1]);
    }
    for (const [xa, xb, ya, yb] of parts) {
      const base = pos.length / 3;
      for (const [x, y] of [[xa, ya], [xb, ya], [xa, yb], [xb, yb]]) {
        const fx = x - i, fy = y - j, mix4 = v => (v[0] * (1 - fx) + v[1] * fx) * (1 - fy) + (v[2] * (1 - fx) + v[3] * fx) * fy, out = Math.max(-x, x - (w - 1), -y, y - (h - 1), 0);
        pos.push(x * T, land.sunk(mix4(lvl), x, y), y * T); flow.push(mix4(fls.map(f => f[0])), mix4(fls.map(f => f[1]))); steep.push(drop);
        fade.push(1 - Math.min(1, Math.max(0, (out - (PAD - 9)) / 8))); beyond.push(0); edge.push(-1); still.push(0);
      }
      index.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
      pieces++; if (runs.length) running++;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('aFlow', new THREE.Float32BufferAttribute(flow, 2));
  geo.setAttribute('aSteep', new THREE.Float32BufferAttribute(steep, 1)); geo.setAttribute('aFade', new THREE.Float32BufferAttribute(fade, 1)); geo.setAttribute('aOut', new THREE.Float32BufferAttribute(beyond, 1)); geo.setAttribute('aEdge', new THREE.Float32BufferAttribute(edge, 1)); geo.setAttribute('aStill', new THREE.Float32BufferAttribute(still, 1));
  geo.setIndex(index);
  const uniforms = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
    uDepth: {value: null}, uWaves: {value: null}, uShape: {value: null}, uKind: {value: null}, uTime: {value: 0}, uRise: {value: 0}, uIce: {value: 0}, uLight: {value: 1}, uWhite: {value: new THREE.Color(1, 1, 1)}, uRough: {value: 0},
    uLand: {value: new THREE.Vector2(w, h)}, uTile: {value: T}, uSub: {value: sub}, uHaze: {value: 3000}, uBeam: {value: new THREE.Vector3(0, 1, 0)}, uBeamCol: {value: new THREE.Color()},
    uDeep: {value: col(o.low ? [26, 84, 126] : [22, 62, 84])}, uShallow: {value: col(o.low ? [72, 148, 172] : [74, 124, 122])}, uGrass: {value: col([70, 104, 48])}, uWoods: {value: col([38, 66, 34])}, uStone: {value: col([120, 118, 116])}}]);
  uniforms.uDepth.value = depthTex; uniforms.uWaves.value = ripple; uniforms.uShape.value = shapeTex; uniforms.uKind.value = kindTex;
  Object.assign(uniforms, o.sky); airy({uniforms});                 // (the sky it mirrors is the sky itself: the same numbers, not a copy of them)
  const mat = new THREE.ShaderMaterial({uniforms, defines: o.low ? {TP_LOW: 1} : {}, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, fog: true});
  const sheet = new THREE.Mesh(geo, mat);
  sheet.renderOrder = 2; sheet.frustumCulled = false; sheet.name = 'water';
  if (pieces) group.add(sheet);
  // spray where a river falls: a little cloud at the foot of every drop
  const falls = land.falls || [], sp = [], phase = [], tall = [];
  for (const f of falls) {
    const mx = (f.at[0] + f.to[0]) / 2, my = (f.at[1] + f.to[1]) / 2, foot = f.foot / 10, n = Math.min(26, 8 + Math.round(f.drop / 4));
    for (let i = 0; i < n; i++) {
      const a = i * 2.399, r = 0.1 + 0.16 * ((i * 7) % 5) / 5;
      sp.push((mx + (f.to[0] - f.at[0]) * 0.12 + Math.cos(a) * r) * T, foot + 0.15, (my + (f.to[1] - f.at[1]) * 0.12 + Math.sin(a) * r) * T);
      phase.push((i * 0.618) % 1); tall.push(Math.min(4.5, 0.8 + f.drop / 22));
    }
  }
  let spray = null;
  if (sp.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); g.setAttribute('aPhase', new THREE.Float32BufferAttribute(phase, 1)); g.setAttribute('aTall', new THREE.Float32BufferAttribute(tall, 1));
    const dot = picture(64, (c, n) => { const r = c.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.5, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = r; c.fillRect(0, 0, n, n); }, {clamp: true});
    const u = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {uTime: {value: 0}, uSize: {value: 900}, uWhite: {value: new THREE.Color(1, 1, 1)}, uDot: {value: null}}]);
    u.uDot.value = dot;
    spray = new THREE.Points(g, new THREE.ShaderMaterial({uniforms: u, vertexShader: SPRAY_VERT, fragmentShader: SPRAY_FRAG, transparent: true, depthWrite: false, fog: true}));
    spray.renderOrder = 3; spray.frustumCulled = false; spray.name = 'spray';
    group.add(spray);
  }
  /* The small waters (poolOf) there are just now: each a sheet of the same water, thinning out at its edge. */
  let small = null, smallOf = null;
  function pools(list) {
    if (list === smallOf) return;
    smallOf = list;
    if (small) { group.remove(small); small.geometry.dispose(); small = null; }
    if (!list || !list.length) return;
    const at = [], face = [], N = 24, RINGS = [[0.2, 1], [0.4, 1], [0.55, 1], [0.7, 1], [0.82, 1], [0.92, 0.9], [1, 0]], seen = [], deep = [], sounding = (p, x, z) => deep.push(2 + Math.max(-0.4, Math.min(0.6, 4.5 * (p.lvl - land.ground(x / T, z / T)))));      // (it looks deeper than it is: a pond's bed is dark)
    for (const p of list) {
      const base = at.length / 3; at.push(p.x * T, p.lvl, p.y * T); seen.push(1); sounding(p, p.x * T, p.y * T);
      RINGS.forEach(([f, a], q) => { for (let i = 0; i < N; i++) { const an = i / N * 2 * Math.PI, R = p.wide(an) * f, X = p.x * T + Math.cos(an) * R, Z = p.y * T + Math.sin(an) * R; at.push(X, p.lvl, Z); seen.push(a); sounding(p, X, Z); const j = (i + 1) % N, o = base + 1 + q * N, b = o - N; if (!q) face.push(base, o + j, o + i); else face.push(b + i, b + j, o + i, b + j, o + j, o + i); } });
    }
    const n = at.length / 3, g = new THREE.BufferGeometry(), all = (v, k = 1) => new THREE.BufferAttribute(new Float32Array(n * k).fill(v), k);
    g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('aFade', new THREE.Float32BufferAttribute(seen, 1)); g.setAttribute('aFlow', all(0, 2)); g.setAttribute('aSteep', all(0)); g.setAttribute('aOut', new THREE.Float32BufferAttribute(deep, 1)); g.setAttribute('aEdge', all(-1)); g.setAttribute('aStill', all(1));
    g.setIndex(face); g.computeBoundingSphere();
    small = new THREE.Mesh(g, mat); small.renderOrder = 2; small.name = 'pools'; group.add(small);
  }
  /* What changes from one picture to the next. env: {time (seconds), beam (where the sun's or the moon's light comes
     from), beamCol (its colour), glare (how strong it is), light (0 dark to 1 day), white (what a white
     thing that lies open gives back of the light: sky.js), ice (0 to 1), rise
     (metres: a flood), rough (wind on the water), haze (metres of air that hide two thirds of what lies behind them),
     land (the ground's colours of the moment: palette.js), snow (0 to 1), tall (the window's height in pixels)}. */
  function update(env) {
    const u = mat.uniforms;
    u.uTime.value = env.time; u.uRise.value = env.rise || 0; u.uIce.value = env.ice || 0; u.uLight.value = env.light; u.uRough.value = env.rough || 0;
    if (env.white) { u.uWhite.value.copy(env.white); if (spray) spray.material.uniforms.uWhite.value.copy(env.white); }
    if (env.haze) u.uHaze.value = env.haze;
    if (env.beam) { u.uBeam.value.copy(env.beam); u.uBeamCol.value.copy(env.beamCol).multiplyScalar(env.glare); }
    if (env.land) { const white = v => v.lerp(SNOW, 0.8 * (env.snow || 0)); white(u.uGrass.value.copy(col(env.land.lush)).multiplyScalar(0.8)); white(u.uWoods.value.copy(col(env.land.lush)).multiplyScalar(0.36)); white(u.uStone.value.copy(col(env.land.rock)).multiplyScalar(0.7)); }
    if (spray) { spray.material.uniforms.uTime.value = env.time; spray.material.uniforms.uSize.value = (env.tall || 800) * 1.9; }
  }
  return {group, sheet, spray, update, pools, pieces, running, falls: falls.length, dispose() { geo.dispose(); if (small) small.geometry.dispose(); mat.dispose(); depthTex.dispose(); ripple.dispose(); if (shapeTex) { shapeTex.dispose(); kindTex.dispose(); } if (spray) { spray.geometry.dispose(); spray.material.dispose(); } }};
}
