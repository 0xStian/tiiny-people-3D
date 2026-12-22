/* The sky over the land, and its light. The sun rises in the east, stands in the south at noon (higher in summer
   than in winter) and sets in the west; at night the moon goes the same way, in the phase the world's clock gives it,
   under the stars. The hour colours everything: the gold before sunset, the pink of a morning, the blue of the night
   (the same hours as the light of 8.4: weather.js lightOf). Clouds drift with the wind and close in when the weather
   turns; rain and snow fall round whoever looks; fog hides what is far; lightning lights it all for a moment.
   Nothing here decides the weather: the world does. */
import { THREE, HAZE, col, grade, grain, clamp01, smooth, air } from './kit.js';
import { SunLight } from './sunlight.js';
import { lightOf, EARLY } from '../weather.js';

const DOME_VERT = `
varying vec3 vDir;
void main() { vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`;
/* What the sky looks like in a direction d (looking up from the ground; `disc`: how much of the sun itself is to be
   seen), for the dome and for the water that mirrors it. Clouds are a ceiling far above, thinning towards the horizon:
   heaps of four sizes, each bright where the sun gets at it and grey where it has to shine through others first. When
   the sun is low, the sky is warm on its side and cool on the other. */
export const SKY = `
uniform vec3 uTop; uniform vec3 uHorizon; uniform vec3 uSunDir; uniform vec3 uSunCol; uniform vec3 uCloudCol; uniform vec3 uCloudDark;
uniform float uCloud; uniform float uSunOn; uniform float uFlash; uniform float uStars; uniform vec2 uDrift; uniform sampler2D uNoise;
float tpHeap(vec2 q) {
  q += (vec2(texture2D(uNoise, q * 1.7 + 0.13).r, texture2D(uNoise, q * 1.7 + 0.57).r) - 0.5) * 0.034;
  return texture2D(uNoise, q).r * 0.49 + texture2D(uNoise, q * 2.3 + 0.37).r * 0.25 + texture2D(uNoise, q * 5.7 + 0.11).r * 0.15 + texture2D(uNoise, q * 14.3 + 0.7).r * 0.11;
}
${HAZE}
#ifdef TP_LOW
/* The lighter picture's: a processor works it out, so there is one layer of plain clouds. */
vec3 tpSky(vec3 d, float disc) {
  float h = max(d.y, 0.0), s = max(dot(d, uSunDir), 0.0);
  vec3 c = mix(uHorizon, uTop, sqrt(h)) + uSunCol * uSunOn * (disc * smoothstep(0.99955, 0.9998, s) * 5.0 + pow(s, 40.0) * 0.22 + pow(s, 6.0) * 0.07);
  vec2 q = d.xz / (h + 0.14) * 0.2 + uDrift * 2.0;
  float n = texture2D(uNoise, q).r * 0.6 + texture2D(uNoise, q * 2.6 + 3.1).r * 0.4, edge = 1.0 - uCloud * 0.96;
  return mix(c, mix(uCloudDark, uCloudCol, smoothstep(edge, edge + 0.55, n)), smoothstep(edge, edge + 0.3, n) * smoothstep(0.01, 0.14, d.y) * 0.94) + vec3(0.9, 0.92, 1.0) * uFlash;
}
vec3 tpSkyRim(vec3 d) { float s = max(dot(d, uSunDir), 0.0); return uHorizon + uSunCol * uSunOn * (pow(s, 40.0) * 0.22 + pow(s, 6.0) * 0.07) + vec3(0.9, 0.92, 1.0) * uFlash; }
#else
vec3 tpSky(vec3 d, float disc) {
  float h = max(d.y, 0.0), s = max(dot(d, uSunDir), 0.0), low = exp(-h * 5.0);
  vec3 rim = tpHazy(uHorizon, d, uSunDir, uSunCol, uSunOn);
  vec3 c = mix(rim, uTop, 1.0 - exp(-h * 3.3));
  float warm = tpWarm(uSunCol) * uSunOn;
  c += uSunCol * uSunOn * (disc * smoothstep(0.99945, 0.99975, s) * 7.0 + pow(s, 90.0) * 0.32 + pow(s, 7.0) * (0.06 + (0.20 + 0.30 * warm) * low));       // the sun, its glow, and the haze it lights
  // (Asked for everywhere, not only above the horizon: a graphics card may draw a line of specks where a picture is
  // asked for on one side of an edge and not on the other.)
  vec2 q = d.xz / (h + 0.12) * 0.10 + uDrift, to = normalize(uSunDir.xz + 0.001);
  float n = tpHeap(q), n1 = tpHeap(q + to * 0.012), n2 = tpHeap(q + to * 0.034), edge = mix(0.665, 0.20, uCloud);
  float thick = smoothstep(edge, edge + 0.22, n), before = max(0.0, n1 - edge) * 2.6 + max(0.0, n2 - edge) * 2.0;
  float bright = clamp(exp(-before * 1.7) * (1.06 - 0.50 * thick) + 0.10, 0.0, 1.0);
  vec3 heap = mix(uCloudDark, uCloudCol, bright) + uSunCol * uSunOn * pow(s, 8.0) * (1.0 - thick) * 0.6;
  heap = mix(heap, heap * vec3(1.10, 0.80, 0.72), warm * (1.0 - bright) * 0.7);                    // (at sunset the undersides glow)
  c = mix(c, heap, smoothstep(edge, edge + 0.075, n) * smoothstep(0.012, 0.16, d.y) * 0.97);
  c = mix(c, rim, exp(-h * 15.0) * 0.8);
  return c + vec3(0.9, 0.92, 1.0) * uFlash;
}
vec3 tpSkyRim(vec3 d) {                                             // (the same, where the sky begins: d level with the ground, and there are no clouds)
  float s = max(dot(d, uSunDir), 0.0), warm = tpWarm(uSunCol) * uSunOn;
  return tpHazy(uHorizon, d, uSunDir, uSunCol, uSunOn) + 0.2 * uSunCol * uSunOn * (pow(s, 90.0) * 0.32 + pow(s, 7.0) * (0.26 + 0.30 * warm)) + vec3(0.9, 0.92, 1.0) * uFlash;
}
#endif
vec3 tpSkyBelow(vec3 d) {                                           // (as it lies on water: the same, plainer)
  float h = max(d.y, 0.0), s = max(dot(d, uSunDir), 0.0), edge = mix(0.665, 0.20, uCloud);
  vec2 q = d.xz / (h + 0.12) * 0.10 + uDrift;
  float n = textureLod(uNoise, q, 1.0).r * 0.55 + textureLod(uNoise, q * 2.3 + 0.37, 1.0).r * 0.28 + 0.085;
  vec3 c = mix(tpHazy(uHorizon, d, uSunDir, uSunCol, uSunOn), uTop, 1.0 - exp(-h * 3.3)) + uSunCol * uSunOn * pow(s, 7.0) * 0.14;
  return mix(c, mix(uCloudDark, uCloudCol, 0.62), smoothstep(edge, edge + 0.12, n) * smoothstep(0.012, 0.16, d.y) * 0.9) + vec3(0.9, 0.92, 1.0) * uFlash;
}`;
const DOME_FRAG = `
varying vec3 vDir;
#include <common>
${SKY}
void main() {
  vec3 d = normalize(vDir), c = tpSky(d, 1.0);
  if (uStars > 0.01) {                                             // the band of the Milky Way, at night
    float across = dot(d, normalize(vec3(0.62, 0.34, -0.71))), dust = textureLod(uNoise, d.xz * 0.9 + d.y * 0.7, 0.0).r;
    c += vec3(0.62, 0.70, 1.0) * uStars * exp(-across * across * 15.0) * smoothstep(0.34, 0.9, dust + 0.22 * textureLod(uNoise, d.zy * 3.1 + 0.4, 0.0).r) * smoothstep(0.02, 0.3, d.y) * 0.05;
  }
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
/* The plain under the haze, out to where the sky begins: always exactly the colour the sky has over it. */
const PLAIN_VERT = `varying vec3 vWay; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vWay = w.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * w; }`;
const PLAIN_FRAG = `
varying vec3 vWay;
#include <common>
${SKY}
void main() {
  gl_FragColor = vec4(tpSkyRim(normalize(vec3(vWay.x, 0.0, vWay.z))), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const FALL_VERT = `
attribute vec3 aSeed; attribute float aEnd;
uniform vec3 uCenter; uniform vec3 uBox; uniform vec3 uFall; uniform float uTime; uniform float uLen; uniform float uSize; uniform float uDrift;
varying float vFade;
void main() {
  vec3 p = aSeed * uBox + uFall * uTime;
  p.x += sin(uTime * 0.9 + aSeed.y * 40.0) * uDrift; p.z += cos(uTime * 0.7 + aSeed.x * 40.0) * uDrift;
  p = mod(p - uCenter, uBox) - uBox * 0.5 + uCenter;
  p -= normalize(uFall) * uLen * aEnd;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vFade = smoothstep(uBox.x * 0.5, uBox.x * 0.32, length((p - uCenter).xz));
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * (0.6 + 0.8 * aSeed.z) / max(1.0, -mv.z);
}`;
const FALL_FRAG = `
uniform vec3 uColor; uniform float uAlpha; uniform float uRound;
varying float vFade;
void main() {
  float a = uAlpha * vFade;
  if (uRound > 0.5) { vec2 q = gl_PointCoord - 0.5; a *= smoothstep(0.5, 0.15, length(q)); }
  gl_FragColor = vec4(uColor, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const DAY = {top: [62, 124, 208], horizon: [186, 214, 238], sun: [255, 246, 228], sky: [196, 220, 255], ground: [150, 148, 122]};
const DUSK = {top: [86, 104, 170], horizon: [246, 176, 118], sun: [255, 170, 98], sky: [226, 178, 150], ground: [150, 118, 96]};
const DAWN = {top: [112, 138, 198], horizon: [246, 198, 190], sun: [255, 206, 190], sky: [232, 196, 196], ground: [150, 128, 118]};
const NIGHT = {top: [8, 14, 40], horizon: [26, 38, 78], sun: [192, 202, 228], sky: [92, 102, 130], ground: [34, 37, 50]};
const GREY = {top: [112, 122, 136], horizon: [170, 178, 186]};
const HIGH = {summer: 64, spring: 52, autumn: 44, winter: 29};      // how high the sun stands at noon, in degrees
const mixc = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

/* Where the sun and the moon stand at a minute of the day: {sun: [x, y, z] towards it, up (degrees over the horizon,
   under it when negative), moon: the same for the moon}. East is +x, south +z. */
export function heavens(minute, season, W, from = season, mix = 1) {
  const [dusk, dawn] = (W && W.night) || [1320, 360], day = (W && W.day) || 1440;
  const early = (EARLY[from] || 0) * (1 - mix) + (EARLY[season] || 0) * mix, rise = dawn - 25, set = dusk - early + 15;
  const high = ((HIGH[from] || 50) * (1 - mix) + (HIGH[season] || 50) * mix) * Math.PI / 180;
  const arc = (f, top) => { const a = Math.PI * f, e = top * Math.sin(Math.PI * Math.min(1.12, Math.max(-0.12, f))); return {dir: [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)], up: e * 180 / Math.PI}; };
  const sun = arc((minute - rise) / (set - rise), high);
  const night = day - (set - rise), since = ((minute - set) % day + day) % day;
  const moon = arc(since / night, 50 * Math.PI / 180);
  return {sun: sun.dir, up: sun.up, moon: moon.dir, moonUp: moon.up};
}

/* o: low (the lighter picture: it has no shadows, so its light stays plain and even, and its haze begins further off). */
export function makeSky(scene, o = {}) {
  const group = new THREE.Group(); group.name = 'sky';
  const noiseTex = grain(256, 0, 23, 4, 0);
  const uniforms = {uTop: {value: new THREE.Color()}, uHorizon: {value: new THREE.Color()}, uSunDir: {value: new THREE.Vector3(0, 1, 0)}, uSunCol: {value: new THREE.Color()},
    uCloudCol: {value: new THREE.Color()}, uCloudDark: {value: new THREE.Color()}, uCloud: {value: 0.2}, uSunOn: {value: 1}, uFlash: {value: 0}, uStars: {value: 0},
    uDrift: {value: new THREE.Vector2()}, uNoise: {value: noiseTex}};
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 20), new THREE.ShaderMaterial({uniforms, defines: o.low ? {TP_LOW: 1} : {}, vertexShader: DOME_VERT, fragmentShader: DOME_FRAG, side: THREE.BackSide, depthWrite: false, fog: false}));
  dome.renderOrder = 100;                                            // (it lies behind everything, and is drawn last of all solid things: only where one sees it does it have to be worked out)
  dome.frustumCulled = false; dome.scale.setScalar(100);
  group.add(dome);
  // the stars: the same ones every night
  const N = 1400, sp = new Float32Array(N * 3), sz = new Float32Array(N);
  let seed = 7; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < N; i++) { const u = rnd() * 2 - 0.15, a = rnd() * 6.2832, r = Math.sqrt(Math.max(0, 1 - Math.min(1, u) ** 2)); sp[3 * i] = Math.cos(a) * r * 90; sp[3 * i + 1] = Math.min(1, u) * 90; sp[3 * i + 2] = Math.sin(a) * r * 90; sz[i] = rnd(); }
  const sgeo = new THREE.BufferGeometry(); sgeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const stars = new THREE.Points(sgeo, new THREE.PointsMaterial({color: 0xffffff, size: 1.7, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false}));      // (behind the land: a hill hides them)
  stars.renderOrder = -99; stars.frustumCulled = false; group.add(stars);
  // the moon, in its phase (0 new, 4 full, as the world's clock counts it)
  const moonCv = document.createElement('canvas'); moonCv.width = moonCv.height = 128;
  const moonTex = new THREE.CanvasTexture(moonCv); moonTex.colorSpace = THREE.SRGBColorSpace;
  let phase = -1;
  function drawMoon(m) {
    const g = moonCv.getContext('2d'), n = 128, r = 46, c = n / 2;
    g.clearRect(0, 0, n, n);
    const glow = g.createRadialGradient(c, c, r * 0.9, c, c, n / 2); glow.addColorStop(0, 'rgba(210,224,255,.28)'); glow.addColorStop(1, 'rgba(210,224,255,0)');
    g.fillStyle = glow; g.fillRect(0, 0, n, n);
    g.save(); g.beginPath(); g.arc(c, c, r, 0, 7); g.clip();
    g.fillStyle = 'rgba(40,48,78,.92)'; g.fillRect(0, 0, n, n);                           // its dark side
    const lit = 1 - Math.abs(4 - m) / 4, waxing = m <= 4;                                // how much of it is lit, and from which side
    g.fillStyle = '#f4f1e4'; g.beginPath(); g.arc(c, c, r, -Math.PI / 2, Math.PI / 2, !waxing); g.fill();        // the lit half …
    g.fillStyle = lit >= 0.5 ? '#f4f1e4' : 'rgba(40,48,78,1)';                           // … made more by a bulge, or less by a bite
    g.beginPath(); g.ellipse(c, c, r * Math.abs(2 * lit - 1), r, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(150,150,140,.2)'; for (const [x, y, q] of [[-14, -10, 9], [12, 6, 12], [-4, 18, 7], [18, -16, 5]]) { g.beginPath(); g.arc(c + x, c + y, q, 0, 7); g.fill(); }
    g.restore();
    moonTex.needsUpdate = true;
  }
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({map: moonTex, transparent: true, depthWrite: false, fog: false, opacity: 0}));
  moon.renderOrder = -98; moon.scale.setScalar(9); group.add(moon);
  scene.add(group);
  // the light
  const sun = new SunLight(0xffffff, 2.5), hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1.4);
  scene.add(sun); scene.add(hemi);
  scene.fog = new THREE.Fog(0xffffff, 200, 3000); if (o.low) scene.fog.isFogExp2 = true;      // (plain haze: see kit.js)
  // what lies beyond everything: a plain in the colour of the haze
  const plain = new THREE.Mesh(new THREE.CircleGeometry(30000, 40), new THREE.ShaderMaterial({uniforms, defines: o.low ? {TP_LOW: 1} : {}, vertexShader: PLAIN_VERT, fragmentShader: PLAIN_FRAG, fog: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1}));      // (as the land: terrain.js)
  plain.rotation.x = -Math.PI / 2; plain.position.y = -9; plain.renderOrder = 99; plain.name = 'plain';
  scene.add(plain);
  // what falls: rain in streaks, snow in flakes, round whoever looks
  const M = 5200, seedArr = new Float32Array(M * 2 * 3), endArr = new Float32Array(M * 2);
  for (let i = 0; i < M; i++) { const a = rnd(), b = rnd(), c = rnd(); for (let e = 0; e < 2; e++) { seedArr.set([a, b, c], (2 * i + e) * 3); endArr[2 * i + e] = e; } }
  const fgeo = new THREE.BufferGeometry();
  fgeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(M * 2 * 3), 3)); fgeo.setAttribute('aSeed', new THREE.BufferAttribute(seedArr, 3)); fgeo.setAttribute('aEnd', new THREE.BufferAttribute(endArr, 1));
  const fallU = () => ({uCenter: {value: new THREE.Vector3()}, uBox: {value: new THREE.Vector3(80, 60, 80)}, uFall: {value: new THREE.Vector3(0, -20, 0)}, uTime: {value: 0}, uLen: {value: 1.2}, uSize: {value: 0}, uDrift: {value: 0},
    uColor: {value: new THREE.Color(0.7, 0.78, 0.86)}, uAlpha: {value: 0}, uRound: {value: 0}});
  const rain = new THREE.LineSegments(fgeo, new THREE.ShaderMaterial({uniforms: fallU(), vertexShader: FALL_VERT, fragmentShader: FALL_FRAG, transparent: true, depthWrite: false, fog: false}));
  const pgeo = new THREE.BufferGeometry(), ps = new Float32Array(M * 3);
  for (let i = 0; i < M; i++) ps.set([rnd(), rnd(), rnd()], i * 3);
  pgeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(M * 3), 3)); pgeo.setAttribute('aSeed', new THREE.BufferAttribute(ps, 3)); pgeo.setAttribute('aEnd', new THREE.BufferAttribute(new Float32Array(M), 1));
  const snow = new THREE.Points(pgeo, new THREE.ShaderMaterial({uniforms: fallU(), vertexShader: FALL_VERT, fragmentShader: FALL_FRAG, transparent: true, depthWrite: false, fog: false}));
  snow.material.uniforms.uRound.value = 1; snow.material.uniforms.uColor.value.set(1, 1, 1);
  for (const f of [rain, snow]) { f.frustumCulled = false; f.renderOrder = 20; f.visible = false; scene.add(f); }

  const shade_ = new THREE.Color(), now = {top: new THREE.Color(), horizon: new THREE.Color(), sunDir: new THREE.Vector3(0.3, 0.8, 0.5), sunCol: new THREE.Color(), white: new THREE.Color(), light: 1, dark: 0, warm: 0, kind: '', up: 45, moonlight: 0, cloud: 0.2, shadow: 1};
  /* The sky of a moment. env: {minute (of the world's day, with its part), season, from, mix (the season coming in), W,
     moon (0 to 7), sky ('clear', 'cloudy', 'rain', 'storm', 'snow', 'fog'), falls ({rain, snow, fog, gloom, wind}: what
     falls just now, eased), flash (0 to 1: lightning), time (seconds), eye (Vector3: where the camera is), at
     (Vector3: what it looks at), dist (metres between them), tall (the window's height in pixels)}. */
  function update(env) {
    const L = lightOf(((env.minute % env.W.day) + env.W.day) % env.W.day, env.season, env.W), H = heavens(((env.minute % env.W.day) + env.W.day) % env.W.day, env.season, env.W, env.from, env.mix);
    const f = env.falls || {rain: 0, snow: 0, fog: 0, gloom: 0, wind: 0}, gloom = f.gloom, moonlight = 1 - Math.abs(4 - (env.moon == null ? 2 : env.moon)) / 4;
    const warmth = L.kind === 'dawn' ? DAWN : DUSK;
    let P = {}; for (const k of Object.keys(DAY)) P[k] = mixc(mixc(DAY[k], warmth[k], L.warm), NIGHT[k], L.dark);
    P.top = mixc(P.top, mixc(GREY.top, NIGHT.top, L.dark * 0.9), gloom * 0.92); P.horizon = mixc(P.horizon, mixc(GREY.horizon, NIGHT.horizon, L.dark * 0.9), gloom * 0.92);
    P.top = mixc(P.top, NIGHT.top, 0);
    if (f.fog > 0.02) { const haze = mixc([226, 230, 230], NIGHT.horizon, L.dark * 0.85); P.horizon = mixc(P.horizon, haze, f.fog * 0.9); P.top = mixc(P.top, haze, f.fog * 0.7); }
    if (f.snow > 0.75) { P.horizon = mixc(P.horizon, mixc([232, 238, 246], NIGHT.horizon, L.dark * 0.8), (f.snow - 0.75) * 2.4); }
    const sunUp = smooth(-3, 9, H.up), moonUp = smooth(-2, 10, H.moonUp) * L.dark;
    now.top.copy(col(P.top)); now.horizon.copy(col(P.horizon)); now.dark = L.dark; now.warm = L.warm; now.kind = L.kind; now.up = H.up; now.moonlight = moonlight;
    const byMoon = sunUp < 0.05;
    const dir = byMoon ? H.moon : H.sun;
    now.sunDir.set(dir[0], Math.max(0.06, dir[1]), dir[2]).normalize();
    const direct = byMoon ? (0.1 + 0.5 * moonlight) * moonUp * (1 - 0.85 * gloom) : (0.3 + 0.7 * sunUp) * sunUp * (1 - 0.8 * gloom) * (1 - 0.5 * f.fog);
    now.sunCol.copy(col(byMoon ? NIGHT.sun : P.sun));
    sun.color.copy(now.sunCol); sun.intensity = (o.low ? 2.75 : 3.5) * direct;
    now.shadow = direct;
    hemi.color.copy(col(mixc(P.sky, [150, 158, 170], gloom * 0.8 * (1 - L.dark)))); hemi.groundColor.copy(col(mixc(P.ground, [110, 112, 112], gloom * 0.6 * (1 - L.dark))));
    const ambient = (o.low ? 0.62 - 0.04 * gloom : 0.45 + 0.14 * gloom + 0.10 * L.warm) * (1 - L.dark) + (0.34 + 0.12 * moonlight) * L.dark;      // (under a clear sky a shadow is deep, and blue)
    hemi.intensity = 3.1 * ambient * (1 + 2.5 * (env.flash || 0));
    now.white.copy(sun.color).multiplyScalar(sun.intensity * Math.max(0.3, now.sunDir.y) / Math.PI); shade_.copy(hemi.color).multiplyScalar(hemi.intensity / Math.PI); now.white.add(shade_);      // (what something white that lies open gives back of all this: snow does, and so do foam and ice)
    now.light = clamp01((1 - L.dark) * (1 - 0.3 * gloom) + L.dark * (0.2 + 0.1 * moonlight) + 0.6 * (env.flash || 0));
    sun.position.copy(now.sunDir);
    // the dome, the stars and the moon stay round whoever looks
    group.position.copy(env.eye); group.scale.setScalar(Math.max(1, (env.far || 20000) * 0.0075));
    const u = uniforms;
    u.uTop.value.copy(now.top); u.uHorizon.value.copy(now.horizon); u.uSunDir.value.set(H.sun[0], H.sun[1], H.sun[2]).normalize(); u.uSunCol.value.copy(col(P.sun));
    u.uSunOn.value = smooth(-4, 2, H.up) * (1 - gloom) * (1 - f.fog); u.uFlash.value = (env.flash || 0) * 0.6;
    const cover = {clear: 0.3, cloudy: 0.66, rain: 0.88, storm: 1, snow: 0.86, fog: 0.5}[env.sky] ?? 0.3, since = Math.min(2, Math.max(0, env.time - (now.at == null ? env.time : now.at)));
    now.cloud = now.at == null ? cover : now.cloud + (cover - now.cloud) * Math.min(1, since / 6);       // (the clouds close in over a few seconds)
    now.at = env.time;
    u.uCloud.value = now.cloud;
    const lit = mixc(mixc([255, 255, 255], warmth.horizon, L.warm * 0.8), [58, 68, 104], L.dark), shade = mixc(mixc([150, 160, 176], [96, 102, 116], gloom), [22, 28, 52], L.dark);
    u.uCloudCol.value.copy(col(mixc(lit, shade, gloom * 0.7))); u.uCloudDark.value.copy(col(shade));
    // they drift with the wind (a little further with every picture: when the wind turns stronger they go faster, and do not jump)
    u.uDrift.value.x = (u.uDrift.value.x - since * (0.00125 + 0.006 * f.wind)) % 10; u.uDrift.value.y = (u.uDrift.value.y - since * (0.0006 + 0.003 * f.wind)) % 10;      // (to the east and a little south, as their shadows, the smoke, the grass and the flags do)
    const go = air.cloudAt.value, still = clamp01((0.95 - now.cloud) * 2.2);
    go.x = (go.x - since * (3.2 + 13 * f.wind)) % 11500; go.y = (go.y - since * (1.6 + 6.5 * f.wind)) % 11500; go.z = 0.70 - 0.32 * now.cloud; go.w = o.low ? 0 : (byMoon ? 0.3 : 0.62) * still * (1 - 0.7 * gloom);
    air.cloudPic.value = noiseTex; air.sunSlope.value.set(now.sunDir.x / now.sunDir.y, now.sunDir.z / now.sunDir.y);
    stars.material.opacity = clamp01((L.dark - 0.35) * 1.6) * (1 - now.cloud * 0.9) * (1 - f.fog);
    u.uStars.value = stars.material.opacity; stars.rotation.y = env.minute / env.W.day * 6.2832;
    if ((env.moon == null ? 2 : env.moon) !== phase) { phase = env.moon == null ? 2 : env.moon; drawMoon(phase); }
    moon.position.set(H.moon[0] * 88, H.moon[1] * 88, H.moon[2] * 88);
    moon.material.opacity = smooth(-6, 2, H.moonUp) * clamp01(L.dark * 1.5) * (1 - gloom * 0.9) * (1 - f.fog);
    // fog: far things pale into the horizon; in a fog, near things too
    const far = Math.max(env.dist, 120);
    scene.fog.color.copy(now.horizon); if (!o.low) grade(scene.fog.color);
    scene.fog.near = far * 0.55 * (1 - 0.93 * f.fog) * (1 - 0.5 * Math.max(0, f.snow - 0.6)); scene.fog.far = (far * 6 + 1000) * (1 - 0.93 * f.fog) * (1 - 0.6 * gloom * (f.rain + f.snow > 0.4 ? 1 : 0.4));
    if (o.low) { scene.fog.near = (far * 0.75 + 80) * (1 - 0.93 * f.fog) * (1 - 0.5 * Math.max(0, f.snow - 0.6)); scene.fog.far = (far * 3.2 + 2600) * (1 - 0.9 * f.fog) * (1 - 0.6 * gloom * (f.rain + f.snow > 0.4 ? 1 : 0.4)); }
    plain.position.x = env.at.x; plain.position.z = env.at.z;
    // rain and snow
    const box = Math.max(46, Math.min(520, far * 1.05)), tall = box * 0.62;
    for (const [fall, amount, speed, len, round] of [[rain, f.rain, 34, 1.1, 0], [snow, f.snow, 3.2, 0, 1]]) {
      fall.visible = amount > 0.03;
      if (!fall.visible) continue;
      const q = fall.material.uniforms, k = box / 80;
      q.uCenter.value.set(env.at.x, env.at.y + tall * 0.3, env.at.z); q.uBox.value.set(box, tall, box); q.uTime.value = env.time;
      q.uFall.value.set((4 + 22 * f.wind) * (round ? 0.5 : 1) * k, -speed * Math.sqrt(k), (2 + 9 * f.wind) * (round ? 0.5 : 1) * k);
      q.uLen.value = len * k; q.uDrift.value = round ? 0.9 * k : 0; q.uSize.value = round ? (env.tall || 800) * 0.26 * k : 0;
      q.uAlpha.value = (round ? 0.9 : 0.3 + 0.25 * amount) * (0.35 + 0.65 * now.light);
      fall.geometry.setDrawRange(0, Math.round(M * Math.min(1, amount * 1.15)) * (round ? 1 : 2));
    }
    return now;
  }
  return {group, sun, hemi, uniforms, update, now, dispose() { sun.dispose(); noiseTex.dispose(); moonTex.dispose(); dome.geometry.dispose(); dome.material.dispose(); plain.geometry.dispose(); plain.material.dispose(); sgeo.dispose(); fgeo.dispose(); pgeo.dispose(); }};
}
