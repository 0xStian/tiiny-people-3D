/* Small things the parts of the 3D picture share: colours, shapes put together, pictures made in code (no file of
   pictures is loaded: everything here is drawn by the program itself), and what is added to three.js's own materials
   (snow that lies on whatever faces the sky, wind in whatever grows). */
import * as THREE from '../../vendor/three/three.module.js';
import { noise } from './land.js';

export { THREE };
/* The air between: what is far off pales into the colour of the horizon, the further the more (not from one distance on
   to another, as three.js has it: a hill half a kilometre away is seen through half a kilometre of air). Towards the sun
   the haze is lit by it. fogNear: from where on (metres); fogFar: how much air it takes for two thirds of the way
   (Under the name FOG_EXP2, which nobody else uses here: plain haze from fogNear to fogFar, for the lighter picture.) */
/* When the sun is low, what lies on its side is warm and what lies opposite is cool: a colour of the horizon (or of the
   haze before it) as it looks in the direction `way`, the sun standing in the direction `sun`. */
export const HAZE = `
#ifndef TP_HAZE
#define TP_HAZE
float tpWarm(vec3 sunCol) { return clamp((sunCol.r - sunCol.b) / max(sunCol.r, 0.001) * 1.35 - 0.22, 0.0, 1.0); }
vec3 tpHazy(vec3 tone, vec3 way, vec3 sun, vec3 sunCol, float on) {
  float side = 0.5 + 0.5 * dot(normalize(way.xz + 0.0001), normalize(sun.xz + 0.0001));
  return tone * mix(vec3(1.0), mix(vec3(0.50, 0.62, 1.12), vec3(1.10, 0.98, 0.92), side), tpWarm(sunCol) * on);
}
#endif`;
Object.assign(THREE.ShaderChunk, {
  fog_pars_vertex: '#ifdef USE_FOG\n varying float vFogDepth;\n #ifndef FOG_EXP2\n varying vec3 vFogWay;\n #endif\n#endif',
  fog_vertex: '#ifdef USE_FOG\n vFogDepth = length( mvPosition.xyz );\n #ifndef FOG_EXP2\n vFogWay = mvPosition.xyz;\n #endif\n#endif',
  fog_pars_fragment: '#ifdef USE_FOG\n uniform vec3 fogColor;\n varying float vFogDepth;\n #ifndef FOG_EXP2\n varying vec3 vFogWay;\n #endif\n uniform float fogNear;\n uniform float fogFar;\n#endif',
  fog_fragment: `#if defined( USE_FOG ) && defined( FOG_EXP2 )
    gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, smoothstep( fogNear, fogFar, vFogDepth ) );
  #elif defined( USE_FOG )
    float fogFactor = 1.0 - exp( - max( 0.0, vFogDepth - fogNear ) / fogFar );
    vec3 fogTone = fogColor;
    #if defined( TP_LIT ) && ( NUM_SUN_LIGHTS > 0 )
      vec3 fogSun = sunLights[ 0 ].color; float fogTop = max( fogSun.r, max( fogSun.g, fogSun.b ) );
      fogTone = pow( tpHazy( pow( fogTone, vec3( 2.2 ) ), transpose( mat3( viewMatrix ) ) * vFogWay, transpose( mat3( viewMatrix ) ) * sunLights[ 0 ].direction, fogSun, min( 1.0, fogTop * 2.0 ) ), vec3( 0.4545 ) );
      fogTone = mix( fogTone, pow( fogSun / max( fogTop, 0.001 ), vec3( 0.4545 ) ), 0.42 * min( 1.0, fogTop * 0.5 ) * pow( saturate( dot( normalize( vFogWay ), sunLights[ 0 ].direction ) ), 7.0 ) );
    #endif
    gl_FragColor.rgb = mix( gl_FragColor.rgb, fogTone, fogFactor );
  #endif`,
  lights_pars_begin: '#define TP_LIT\n' + HAZE + '\n' + THREE.ShaderChunk.lights_pars_begin,
  // the shadows of the clouds, on whatever the sun's own shadows fall (see CLOUDS)
  shadowmap_pars_fragment: THREE.ShaderChunk.shadowmap_pars_fragment.replace(/(float getSunShadow\([\s\S]*?)return shadow;/, '$1#ifdef TP_CLOUDS\n shadow *= tpCloudy( vSunShadowWorldPosition.xyz );\n#endif\n return shadow;'),
});
/* What the light of a picture is turned into on the screen, as a film would: what is bright rolls off softly, shadows
   are a little deeper; greens lean to olive (a meadow is not as green as a screen can be), and in the dark there is
   little colour, and what there is is blue. The fog's colour takes the same way (`grade`), so that far hills and the
   sky over them meet. */
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `
vec3 CustomToneMapping( vec3 c ) {
  c *= toneMappingExposure;
  float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ), g = clamp( ( c.g - max( c.r, c.b ) ) / max( c.g, 0.0001 ), 0.0, 1.0 ), dusk = 1.0 - smoothstep( 0.0, 0.06, l );
  c.r += c.g * g * 0.17;
  c = max( mix( vec3( l ), c, ( 1.0 - 0.27 * g ) * ( 0.97 - 0.42 * dusk ) ), 0.0 );
  c = mix( c, l * vec3( 0.72, 0.97, 1.42 ), 0.34 * dusk );
  return clamp( c * ( 0.632 * c + 0.136 ) / ( c * ( 0.620 * c + 0.165 ) + 0.2 ), 0.0, 1.0 );
}`);
export function grade(k) {                       // (the same, for one colour: a THREE.Color, changed)
  const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  let {r, g, b} = k; const l = 0.2126 * r + 0.7152 * g + 0.0722 * b, green = Math.min(1, Math.max(0, (g - Math.max(r, b)) / Math.max(g, 1e-4))), dusk = 1 - step(0, 0.06, l), s = (1 - 0.27 * green) * (0.97 - 0.42 * dusk);
  r += g * green * 0.17;
  const tone = (v, tint) => { let q = Math.max(0, l + (v - l) * s); q += (l * tint - q) * 0.34 * dusk; return Math.min(1, Math.max(0, q * (0.632 * q + 0.136) / (q * (0.620 * q + 0.165) + 0.2))); };
  return k.setRGB(tone(r, 0.72), tone(g, 0.97), tone(b, 1.42));
}
/* A colour as the page writes it ('#rrggbb', or [r, g, b] up to 255) as three.js reckons with light: linear. */
const toLin = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
export const lin = c => [toLin(c[0]), toLin(c[1]), toLin(c[2])];
export const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const rgbOf = c => (typeof c === 'string' ? (c[0] === '#' ? hex(c) : (c.match(/\d+(\.\d+)?/g) || [0, 0, 0]).slice(0, 3).map(Number)) : c);
export const col = c => { const [r, g, b] = lin(rgbOf(c)); return new THREE.Color(r, g, b); };
export const mix3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const clamp01 = x => (x < 0 ? 0 : x > 1 ? 1 : x);
export const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/* Several shapes as one: each [geometry, matrix or null, colour or null ([r, g, b] up to 255, or a function of a
   point's own place (x, y, z) that gives one)]. The one shape has places, normals and colours, and no index. A colour
   may say what the thing is made of (`colour.kind`, see `weathered`): then the shape says it for each point too. foot:
   how high the ground lies at (x, z), if the shape is to say how high over it each point is; `colour.more` (a number, or a
   function of the place): how much moss is on a roof, or ten less how far under the eaves a wall is (see tpBuilt). */
export function merge(parts, foot = null, pane = false) {
  let n = 0, kinds = false;
  const flat = parts.map(([g, m, c]) => { const f = g.index ? g.toNonIndexed() : g.clone(); f.userData = g.userData; if (m) f.applyMatrix4(m); n += f.attributes.position.count; if (c && c.kind) kinds = true; return [f, c]; });
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), colr = new Float32Array(n * 3), made = kinds ? new Float32Array(n) : null, stands = foot ? new Float32Array(n * 2) : null, across = pane ? new Float32Array(n * 2) : null;
  let at = 0;
  for (const [f, c] of flat) {
    if (!f.userData.own) f.computeVertexNormals();
    const p = f.attributes.position.array, q = f.attributes.normal.array, k = f.attributes.position.count;
    pos.set(p, at * 3); nor.set(q, at * 3);
    for (let i = 0; i < k; i++) {
      const v = typeof c === 'function' ? c(p[3 * i], p[3 * i + 1], p[3 * i + 2]) : c || [255, 255, 255], l = lin(v);
      colr[(at + i) * 3] = l[0]; colr[(at + i) * 3 + 1] = l[1]; colr[(at + i) * 3 + 2] = l[2];
    }
    if (made && c && c.kind) made.fill(c.kind, at, at + k);
    if (across && f.attributes.uv) across.set(f.attributes.uv.array, at * 2);
    if (stands) for (let i = 0, more = c && c.more; i < k; i++) { const x = p[3 * i], y = p[3 * i + 1], z = p[3 * i + 2]; stands[2 * (at + i)] = 100 + y - foot(x, z); if (more) stands[2 * (at + i) + 1] = typeof more === 'function' ? more(x, y, z, q[3 * i], q[3 * i + 2]) : more; }
    at += k; f.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.BufferAttribute(colr, 3));
  if (made) out.setAttribute('aKind', new THREE.BufferAttribute(made, 1));
  if (stands) out.setAttribute('aFoot', new THREE.BufferAttribute(stands, 2));
  if (across) out.setAttribute('aPane', new THREE.BufferAttribute(across, 2));      // (a pane of glass: how far across it, how far up it)
  return out;
}
/* The same parts, the largest first, and how many of their points throw a shadow one could see: close by nothing under a
   hand's breadth (a latch, a stem), far off only what is as large as a door (walls, roofs, chimneys: a tenth of it all). */
export function largeFirst(parts) {
  const size = ([g, m]) => { if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox, e = m && m.elements, k = i => (e ? Math.hypot(e[i], e[i + 1], e[i + 2]) : 1), [p, q] = [(b.max.x - b.min.x) * k(0), (b.max.y - b.min.y) * k(4), (b.max.z - b.min.z) * k(8)].sort((x, y) => y - x); return Math.sqrt(p * q); };
  const all = parts.map(p => [size(p), p]).sort((p, q) => q[0] - p[0]), upTo = least => all.reduce((n, [s, [g]]) => n + (s > least ? (g.index || g.attributes.position).count : 0), 0);
  return {parts: all.map(p => p[1]), near: Math.max(3, upTo(0.25)), wide: Math.max(3, upTo(0.9))};
}
/* A crown's shadow is as good with half its leaves, and far off with a quarter of them (trees.js puts them in an order for it). */
export function thinShade(m) {
  m.onBeforeShadow = (r, o, camera, shadowCamera, g) => { const d = g.userData; if (d.shade) g.setDrawRange(0, shadowCamera.userData.wide ? d.wide : d.shade); };
  m.onAfterShadow = (r, o, camera, shadowCamera, g) => { g.setDrawRange(0, Infinity); };
  return m;
}
/* A mesh of small things wherever they are (people, tools, bushes): always looked at, but left out of the wide shadows (sunlight.js). */
const EVERYWHERE = new THREE.Sphere(new THREE.Vector3(), 1e7);
export const small = m => { m.frustumCulled = true; m.boundingSphere = EVERYWHERE; m.userData.small = true; return m; };
/* A mesh that is in no picture but the shadows': it throws the shadow of a finer one that throws none. ball: where it is; part: in which of the two
   parts of the shadows (0: the near one, 1: the wide one; none: both). */
export const NOWHERE = new THREE.Sphere(new THREE.Vector3(0, -1e8, 0), 0);
export const shadeOnly = (m, part, ball = EVERYWHERE) => { m.castShadow = true; m.boundingSphere = NOWHERE; m.userData.casts = ball; m.userData.part = part; m.name = 'shade'; return m; };
export const place = (x, y, z, sx = 1, sy = sx, sz = sx, turn = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn), new THREE.Vector3(sx, sy, sz));
/* A shape's points pushed about a little, each by its own place: so that a rock is no ball and a crown no egg. */
export function rough(g, by, seed = 0) {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + (noise(x * 1.7 + 11.1, y * 1.7 + z * 1.3 + 3.7, seed) - 0.5) * 2 * by;
    p.setXYZ(i, x * k, y * k, z * k);
  }
  g.computeVertexNormals();
  return g;
}

/* A picture made in code, to lay over a shape: draw(g, size) paints it. */
export function picture(size, draw, o = {}) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = o.clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  t.colorSpace = o.data ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  t.anisotropy = o.aniso || 4;
  return t;
}
/* Grain: grey that repeats without a seam, lighter and darker in patches and in specks (`low` to 255). */
export function grain(size = 256, low = 190, seed = 3, cells = 8, specks = 0.22) {
  return picture(size, (g, n) => {
    const im = g.createImageData(n, n), d = im.data;
    const wrap = (x, y, c, s) => {          // noise that meets itself at the picture's edges
      const u = x / n * c, v = y / n * c, a = noise(u, v, s), b = noise(u - c, v, s), e = noise(u, v - c, s), f = noise(u - c, v - c, s), fx = x / n, fy = y / n;
      return (a * (1 - fx) + b * fx) * (1 - fy) + (e * (1 - fx) + f * fx) * fy;
    };
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const v = 0.55 * wrap(x, y, cells, seed) + 0.3 * wrap(x, y, cells * 3, seed + 1) + 0.15 * wrap(x, y, cells * 9, seed + 2);
      const speck = ((x * 7919 + y * 104729 + seed * 31) * 2654435761 >>> 0) / 4294967296;
      const k = Math.round(low + (255 - low) * Math.min(1, Math.max(0, v * 1.25 - 0.12 + (speck - 0.5) * specks)));
      const o = (y * n + x) * 4; d[o] = d[o + 1] = d[o + 2] = k; d[o + 3] = 255;
    }
    g.putImageData(im, 0, 0);
  }, {data: true, aniso: 8});
}

/* What every material of the land's things shares, set once a picture: how much snow lies, the wind, the time. */
const night = new THREE.DataTexture(new Uint8Array(4), 1, 1); night.needsUpdate = true;
export const air = {noise: {value: night}, bumps: {value: night}, cloudPic: {value: night}, cloudAt: {value: new THREE.Vector4(0, 0, 1, 0)}, sunSlope: {value: new THREE.Vector2()}, snow: {value: 0}, wind: {value: 0}, time: {value: 0}, leaf: {value: 1}, close: {value: new THREE.Vector3(0, 0, -1)}, lamp: {value: night}, lampOn: {value: 0}, lampAt: {value: new THREE.Vector3(8, 64, 64)}};
/* The light of fires, windows and lanterns after dark, as a picture of the land from above (lamps.js paints it): its
   colour and strength at every place, and how high the light there comes from. Whatever stands in it is lit by it,
   the more the nearer it is to that height, and more where it faces up or stands upright than underneath. */
/* The clouds go over the land, and their shadows with them. uCloudAt: how far they have drifted (metres), from how much
   on there is a cloud, how dark its shadow is; uSunSlope: how far the sun's light moves sideways on its way down (a metre). */
const CLOUDS = `
#define TP_CLOUDS
uniform sampler2D uCloudPic; uniform vec4 uCloudAt; uniform vec2 uSunSlope;
float tpCloudy(vec3 p) {
  vec2 q = (p.xz - uSunSlope * p.y + uCloudAt.xy) / 1150.0;
  float n = texture2D(uCloudPic, q).r * 0.62 + texture2D(uCloudPic, q * 3.1 + 0.37).r * 0.27 + texture2D(uCloudPic, q * 9.7 + 0.11).r * 0.11;
  return 1.0 - uCloudAt.w * smoothstep(uCloudAt.z, uCloudAt.z + 0.13, n);
}`;
export const LAMP = CLOUDS + `
uniform sampler2D uLamp; uniform float uLampOn; uniform vec3 uLampAt;
vec3 tpLamp(vec3 p, vec3 n) {
  vec2 at = (p.xz / uLampAt.x + 0.5) / uLampAt.yz, e = 0.3 / uLampAt.yz;
  vec4 l = texture2D(uLamp, at);
  float up = p.y - l.a * 512.0;
  // where it comes from: from where it grows brighter, and the faster it does the nearer that is
  vec2 to = vec2(texture2D(uLamp, at + vec2(e.x, 0.0)).r - texture2D(uLamp, at - vec2(e.x, 0.0)).r, texture2D(uLamp, at + vec2(0.0, e.y)).r - texture2D(uLamp, at - vec2(0.0, e.y)).r);
  float grows = length(to), far = clamp(5.0 * (l.r + 0.01) / (grows + 0.001), 1.5, 14.0), sure = smoothstep(0.03, 0.22, grows / (l.r + 0.01));
  vec3 way = normalize(vec3(to / (grows + 0.0001) * far, clamp(-up, -3.0, 3.0) + 0.9).xzy);
  float side = mix(0.62 + 0.30 * n.y, 0.20 + 1.05 * max(0.0, (dot(n, way) + 0.30) / 1.30), sure);      // (in the middle of many lights it comes from everywhere)
  return l.rgb * (uLampOn * exp(-up * up / (up > 0.0 ? 60.0 : 160.0)) * side);
}`;
/* Rock, for a point P of the world with the normal N (both in the world's own directions): layers that lie level and
   are bent a little, cracks, and a face as uneven as rock is. Looked at from the side it hangs on, so that nothing is
   pulled out of shape on a steep face. `size`: how large its layers are (1: a mountain's). */
export const ROCK = `
uniform sampler2D uNoise; uniform sampler2D uBumps;
vec3 tpDx; vec3 tpDy;          // how far the place P moves from one point of the picture to the next, across and down: set before tpRock is asked
vec4 tpPic(sampler2D pic, vec2 at, vec2 dx, vec2 dy) { return textureGrad(pic, at, dx, dy); }      // (so that it may be asked inside an "if")
vec4 tpSide(sampler2D pic, vec3 P, vec3 an, float size) {
  return tpPic(pic, P.zy / size, tpDx.zy / size, tpDy.zy / size) * an.x + tpPic(pic, P.xz / size + 0.37, tpDx.xz / size, tpDy.xz / size) * an.y + tpPic(pic, P.xy / size + 0.71, tpDx.xy / size, tpDy.xy / size) * an.z;
}
vec3 tpRock(vec3 P, vec3 N, vec3 light, vec3 dark, float size, out vec3 slope) {
  // (which way a piece of rock hangs is asked of the piece itself where its corners say something else: at the brink of a
  // fold they do, and its pattern would be drawn out into stripes)
  vec3 hang = cross(tpDx, tpDy), an = abs(N); float bigger = length(hang); hang = bigger > 1e-12 ? abs(hang / bigger) : an;
  an = mix(hang, an, smoothstep(0.72, 0.94, dot(hang, an))); an = an * an * an; an /= an.x + an.y + an.z;
  vec4 a = tpSide(uNoise, P, an, 31.0 * size), b = tpSide(uNoise, P, an, 6.7 * size);
  vec4 w = tpSide(uNoise, P, an, 83.0 * size);          // the broad forms: buttresses and gullies
  float bent = P.y + (w.r - 0.5) * 3.2 * size + (a.g - 0.5) * 0.9 * size + (P.x * 0.13 - P.z * 0.09), run = (P.x + P.z) / size;
  vec2 bx = vec2(tpDx.y, tpDx.x + tpDx.z), by = vec2(tpDy.y, tpDy.x + tpDy.z);
  float band = tpPic(uNoise, vec2(bent / (34.0 * size), run * 0.0021 + 0.3), bx * vec2(1.0 / (34.0 * size), 0.0021 / size), by * vec2(1.0 / (34.0 * size), 0.0021 / size)).g;
  float seam = tpPic(uNoise, vec2(bent / (11.0 * size), run * 0.0037 + 0.6), bx * vec2(1.0 / (11.0 * size), 0.0037 / size), by * vec2(1.0 / (11.0 * size), 0.0037 / size)).r;
  float crack = smoothstep(0.02, 0.17, a.a) * (0.45 + 0.55 * smoothstep(0.0, 0.14, b.a));
  vec3 c = mix(dark, light, clamp(0.54 + 0.24 * (band - 0.5) + 0.34 * (b.g - 0.5) + 0.12 * (seam - 0.5) + 0.34 * (a.g - 0.5) + 0.44 * (w.g - 0.5) + 0.16 * an.y, 0.0, 1.0));
  c *= (0.74 + 0.26 * crack) * (0.86 + 0.28 * b.b);
  float s = 5.3 * size;
  vec4 sx = tpPic(uBumps, P.zy / s, tpDx.zy / s, tpDy.zy / s), sz = tpPic(uBumps, P.xy / s, tpDx.xy / s, tpDy.xy / s), sy = tpPic(uBumps, P.xz / s, tpDx.xz / s, tpDy.xz / s);
  slope = vec3(0.0, sx.g - 0.5, sx.r - 0.5) * an.x + vec3(sz.r - 0.5, sz.g - 0.5, 0.0) * an.z + vec3(sy.r - 0.5, 0.0, sy.g - 0.5) * an.y;
  float g = 47.0 * size;                                 // … and as large as a crag: without them a mountain is a cone
  vec4 gx = tpPic(uBumps, P.zy / g + 0.19, tpDx.zy / g, tpDy.zy / g), gz = tpPic(uBumps, P.xy / g + 0.43, tpDx.xy / g, tpDy.xy / g), gy = tpPic(uBumps, P.xz / g + 0.67, tpDx.xz / g, tpDy.xz / g);
  slope += (vec3(0.0, (gx.g - 0.5) * 0.6, gx.r - 0.5) * an.x + vec3(gz.r - 0.5, (gz.g - 0.5) * 0.6, 0.0) * an.z + vec3(gy.r - 0.5, 0.0, gy.g - 0.5) * an.y) * 1.5;
  slope.y += (seam - 0.5) * 0.35 * (1.0 - an.y);
  return c;
}`;
/* What a built thing is made of, for `colour.kind` (see `merge`): its face then shows the courses of its bricks, its
   boards, its logs, the layers of its thatch, its tiles, its dressed stones. Worked out for every point of the
   picture from where the point lies on the thing itself; from far off, where a brick is smaller than a point of the
   screen, it fades to the one colour. */
export const MADE = {bricks: 1, boards: 2, slats: 2.7, logs: 3, thatch: 4, tiles: 5, blocks: 6, rock: 7, bark: 8, trunk: 8.1, birch: 9.2, ember: 9.6, coal: 9.9, plaster: 10, timber: 11, cloth: 14, straw: 15, earth: 16, roundBricks: 1.3, roundBlocks: 6.3, roundPlaster: 10.3};      // (slats: those of a shutter; trunk: the bark of one that lies on the ground, along x; ember: wood in a fire; coal: a forge's, which glows wherever another lies over it; timber: a beam or a post, its grain the long way (12: along x, 13: along z); round…: the same laid round the thing's own middle, as a tower's stones are)
export const lying = turn => 8.1 + 0.8 * ((((-turn) % Math.PI) + Math.PI) % Math.PI) / Math.PI;      // (… turned by so much)
const SURFACE = ROCK + `
vec3 tpTilt = vec3(0.0);       // how the face rises from one point to the next, over what its shape says (in the thing's own directions): set by tpSurface
float tpGlow = 0.0;            // … and how much it glows
uniform float uTime;
float tpHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float tpSurface(float kind, vec3 p, vec3 n) {
  vec3 t1 = abs(n.y) > 0.98 ? vec3(1.0, 0.0, 0.0) : normalize(cross(vec3(0.0, 1.0, 0.0), n));
  vec3 t2 = cross(n, t1);
  float u = dot(p, t1), v = dot(p, t2);
  float px = max(fwidth(u), fwidth(v));          // how much of the face one point of the picture covers
  float m = 1.0;
  tpDx = dFdx(p); tpDy = dFdy(p);
  if (kind < 6.5 || kind > 9.95) return m;
  if (kind > 9.0 && kind < 9.4) {                // a birch's bark: white paper with short dark lines across it, black scars where a branch was, and rough and dark at the foot
    vec3 q = p * vec3(1.0, 6.0, 1.0), dx = tpDx * vec3(1.0, 6.0, 1.0), dy = tpDy * vec3(1.0, 6.0, 1.0), an = abs(vec3(n.x, 0.0, n.z)) + 0.001; an /= an.x + an.z;
    vec4 a = tpPic(uNoise, q.zy / 1.7, dx.zy / 1.7, dy.zy / 1.7) * an.x + tpPic(uNoise, q.xy / 1.7 + 0.41, dx.xy / 1.7, dy.xy / 1.7) * an.z;
    vec4 b = tpPic(uNoise, p.zy / 2.3 + 0.17, tpDx.zy / 2.3, tpDy.zy / 2.3) * an.x + tpPic(uNoise, p.xy / 2.3 + 0.63, tpDx.xy / 2.3, tpDy.xy / 2.3) * an.z;
    float line = smoothstep(0.43, 0.33, a.r), scar = smoothstep(0.36, 0.27, b.g) * smoothstep(0.62, 0.40, a.g), foot = smoothstep(1.25, 0.15, p.y + 1.6 * (a.g - 0.5));
    return mix(1.02 + 0.14 * (b.b - 0.5), 0.24 + 0.16 * a.g, clamp(0.72 * line + 0.9 * scar + 0.8 * foot, 0.0, 1.0));
  }
  if (kind > 9.0) {                              // wood in a fire: burnt to squares, and the glow in the cracks between them comes and goes
    vec4 a = tpPic(uNoise, vec2(u, v) / 0.55, vec2(dFdx(u), dFdx(v)) / 0.55, vec2(dFdy(u), dFdy(v)) / 0.55); float breath = tpPic(uNoise, vec2(u, v) / 1.3 + vec2(uTime * 0.017, uTime * 0.011), vec2(0.0), vec2(0.0)).g;
    tpGlow = (1.0 - smoothstep(0.02, 0.20, a.a)) * smoothstep(0.30, 0.75, breath) + 0.35 * smoothstep(0.62, 0.95, breath) + step(9.75, kind) * (1.0 - 0.80 * smoothstep(-0.1, 0.8, n.y)) * (0.35 + 0.95 * smoothstep(0.25, 0.70, breath));
    return 0.45 + 0.9 * a.g;
  }
  if (kind > 7.5) {                              // bark: ridges that run up the trunk, and the dark between them
    if (kind > 8.05) { float w = (kind - 8.1) * 3.926991, c = cos(w), s = sin(w); mat3 lie = mat3(0.0, c, -s, 1.0, 0.0, 0.0, 0.0, s, c); p = lie * p; n = lie * n; tpDx = lie * tpDx; tpDy = lie * tpDy; }
    vec3 q = p * vec3(1.0, 0.16, 1.0), an = abs(vec3(n.x, 0.0, n.z)) + 0.001, dx = tpDx * vec3(1.0, 0.16, 1.0), dy = tpDy * vec3(1.0, 0.16, 1.0); an /= an.x + an.z;
    vec4 a = tpPic(uNoise, q.zy / 1.9, dx.zy / 1.9, dy.zy / 1.9) * an.x + tpPic(uNoise, q.xy / 1.9 + 0.41, dx.xy / 1.9, dy.xy / 1.9) * an.z;
    vec4 bx = tpPic(uBumps, q.zy / 0.9, dx.zy / 0.9, dy.zy / 0.9), bz = tpPic(uBumps, q.xy / 0.9 + 0.41, dx.xy / 0.9, dy.xy / 0.9);
    tpTilt = (vec3(0.0, (bx.g - 0.5) * 0.2, bx.r - 0.5) * an.x + vec3(bz.r - 0.5, (bz.g - 0.5) * 0.2, 0.0) * an.z) * 1.5;
    return (0.66 + 0.40 * a.g + 0.22 * (a.b - 0.5)) * (0.60 + 0.46 * smoothstep(0.02, 0.22, a.a));
  }
  if (kind > 6.5) {                              // rock, as a mountain's, only finer
    vec3 c = tpRock(p, n, vec3(1.22), vec3(0.60), 0.16, tpTilt); tpTilt *= 0.9;
    return c.g;
  }
  return m;
}
/* What a wall or a roof is laid of, piece by piece. f: where in a piece (metres from its left and its lower edge), s: how
   large it is, j: how wide the joints on its left and under it are, r: how wide its rounded edge is. Told is how far the
   face stands out there (z: 0 in the joint, 1 on the piece), and how fast that grows to the right and up (x, y). */
vec3 tpPiece(vec2 f, vec2 s, vec2 j, float r) {
  vec2 a = clamp((f - j) / r, 0.0, 1.0), b = clamp((s - f) / r, 0.0, 1.0), ua = a * a * (3.0 - 2.0 * a), ub = b * b * (3.0 - 2.0 * b), h = ua * ub, g = 6.0 * (a * (1.0 - a) * ub - b * (1.0 - b) * ua) / r;
  return vec3(g.x * h.y, g.y * h.x, h.x * h.y);
}
/* The face of what is built: its colour here, and by tpTilt how its light falls. foot.x: how high over the ground this
   is (and a hundred more: nothing says how high where there is no foot.x); foot.y: of a wall ten less how far under the
   eaves, of a roof how much moss grows on it. */
vec3 tpBuilt(float kind, vec3 p, vec3 n, vec3 tone, vec2 foot) {
  vec3 t1 = abs(n.y) > 0.98 ? vec3(1.0, 0.0, 0.0) : normalize(cross(vec3(0.0, 1.0, 0.0), n)), t2 = cross(n, t1);
  float u = dot(p, t1), v = dot(p, t2), px = max(length(tpDx), length(tpDy)), face = dot(p, n) * 0.37 + n.x * 1.7 + n.z * 3.1;
  vec2 q = vec2(u, v), dx = vec2(dot(tpDx, t1), dot(tpDx, t2)), dy = vec2(dot(tpDy, t1), dot(tpDy, t2)), lean = vec2(0.0);
  bool turned = fract(kind) > 0.25 && fract(kind) < 0.35 && abs(n.y) < 0.97;      // (laid round the middle: along it by the angle, so many whole pieces round)
  if (turned) {                                  // (how far up: along the curve of a dome; how many go round: the same all through one course)
    float w = kind < 1.5 ? 0.30 : 0.62, course = kind < 1.5 ? 0.10 : 0.34; v = p.y + 1.9 * (asin(clamp(n.y, -1.0, 1.0)) - n.y);
    float mid = (floor(v / course) + 0.5) * course, many = max(3.0, floor(6.2831853 * (length(p.xz) - n.y * (mid - v)) / w + 0.5)); u = (atan(p.x, p.z) / 6.2831853 + 0.5) * many * w; q = vec2(u, v); face = 0.0;
  }
  if (kind > 14.5) { q = p.xz; dx = tpDx.xz; dy = tpDy.xz; face = 0.0; t1 = normalize(vec3(n.y, -n.x, 0.0)); t2 = cross(n, t1); }      // (what is strewn on the ground lies as the ground does: by where it is, however it curves)
  vec4 broad = tpPic(uNoise, q / 3.7 + face, dx / 3.7, dy / 3.7), grain = tpPic(uNoise, q / 0.83 + face * 1.7, dx / 0.83, dy / 0.83), rub = tpPic(uBumps, q / 0.9 + face, dx / 0.9, dy / 0.9);
  if (kind < 0.5) { lean = (rub.rg - 0.5) * 0.14; tone *= 0.95 + 0.10 * broad.g; }
  else if (kind < 1.5) {                         // bricks in courses, each course half a brick on from the one below: no two burnt alike
    float row = floor(v / 0.10), uu = u / 0.30 + 0.5 * mod(row, 2.0), far = smoothstep(0.018, 0.050, px); vec2 id = vec2(floor(uu), row), f = vec2(fract(uu) * 0.30, v - row * 0.10); float h1 = tpHash(id), h2 = tpHash(id + 17.3);
    vec3 e = tpPiece(f, vec2(0.30, 0.10), vec2(0.013), max(0.009, px)), brick = tone * (0.76 + 0.40 * h1) * (0.86 + 0.28 * grain.g), mortar = vec3(0.42, 0.37, 0.30) * (0.72 + 0.40 * grain.r);
    brick = mix(brick, brick * vec3(0.66, 0.66, 0.84), step(0.87, h2)); brick = mix(brick, brick * vec3(1.20, 1.12, 0.94), step(h2, 0.13));
    tone = mix(mix(mortar, brick, e.z), mix(mortar, tone * 0.955, 0.82), far) * (0.84 + 0.32 * broad.g);
    lean = (e.xy * 0.0065 + (vec2(h1, h2) - 0.5) * 0.09 + (rub.rg - 0.5) * 0.42) * (1.0 - far);
  } else if (kind < 2.5) {                       // boards, standing side by side: the grain runs up them, and two nails hold each
    float b = u / 0.24, k = floor(b), h = tpHash(vec2(k, 3.0)), h2 = tpHash(vec2(k, 9.0)), far = smoothstep(0.035, 0.11, px), f = fract(b) * 0.24;
    vec2 gs = vec2(1.0 / 0.17, 1.0 / 2.3); vec4 g = tpPic(uNoise, q * gs + vec2(h * 7.0, h2 * 5.0), dx * gs, dy * gs), w = tpPic(uBumps, q * gs * 0.6 + h2 * 3.0, dx * gs * 0.6, dy * gs * 0.6);
    vec3 e = tpPiece(vec2(f, 0.5), vec2(0.24, 1.0), vec2(0.007, 0.0), max(0.009, px)), wood = tone * (0.80 + 0.30 * h) * (0.72 + 0.52 * g.g);
    wood = mix(wood, vec3(dot(wood, vec3(0.35, 0.5, 0.15))), 0.30 * broad.r + 0.14 * h2);      // (greyed by the weather, some more than others)
    float nail = smoothstep(0.014, 0.009, length(vec2(abs(f - 0.124) - 0.062, (fract(v / 1.15 + 0.22) - 0.5) * 1.15))) * (1.0 - smoothstep(0.004, 0.010, px));
    tone = mix(wood * mix(0.22, 1.0, e.z), tone * 0.90, far) * (1.0 - 0.7 * nail);
    lean = vec2(e.x * 0.010 + (h - 0.5) * 0.10 + (w.r - 0.5) * 0.75, (h2 - 0.5) * 0.05) * (1.0 - far);
  } else if (kind < 2.8) {                       // a shutter's slats, each leaning over the one below
    float f = fract(v / 0.062), far = smoothstep(0.014, 0.040, px);
    tone *= mix(mix(1.10 - 0.34 * f, 0.46, smoothstep(0.74, 0.86, f)), 0.84, far) * (0.92 + 0.16 * broad.g); lean = vec2(0.0, -0.45 * (1.0 - far));
  } else if (kind < 3.5) {                       // logs, lying one on the other, clay in the chinks between them
    float b = v / 0.32, row = floor(b), y = (fract(b) - 0.5) * 0.32, h = tpHash(vec2(row, 5.0)), far = smoothstep(0.06, 0.18, px), a = abs(y);
    vec2 gs = vec2(1.0 / 2.7, 1.0 / 0.15); vec4 g = tpPic(uNoise, q * gs + h * 5.0, dx * gs, dy * gs);
    float chink = smoothstep(0.138, 0.147, a), split = smoothstep(0.020, 0.0, g.a) * (1.0 - smoothstep(0.004, 0.012, px));
    vec3 wood = tone * (0.80 + 0.30 * h) * (0.70 + 0.54 * g.g) * (1.0 - 0.55 * split) * (0.52 + 0.48 * smoothstep(0.158, 0.085, a));
    tone = mix(mix(wood, vec3(0.30, 0.25, 0.18) * (0.6 + 0.5 * grain.g), chink), tone * 0.84, far);
    lean = vec2(0.0, mix(-clamp(y / sqrt(max(0.0036, 0.0272 - y * y)), -1.5, 1.5), 0.0, chink) + (g.b - 0.5) * 0.35) * (1.0 - far);
  } else if (kind < 4.5) {                       // thatch: stalks down the slope, layer over layer, each layer's edge as ragged as it was cut
    vec2 gs = vec2(1.0 / 0.115, 1.0 / 1.3), gw = vec2(1.0 / 0.30, 1.0 / 2.4), ge = vec2(1.0 / 1.3, 0.0); vec4 g = tpPic(uNoise, q * gs + 0.3, dx * gs, dy * gs), w = tpPic(uBumps, q * gw, dx * gw, dy * gw), z = tpPic(uNoise, q * ge + 0.6, dx * ge, dy * ge);
    float jag = (z.r - 0.5) * 0.13 + (g.r - 0.5) * 0.06, b = (v + jag) / 0.46, f = fract(b), h = tpHash(vec2(floor(b), 1.0)), far = smoothstep(0.020, 0.075, px), r = max(0.030, px), edge = clamp(f * 0.46 / r, 0.0, 1.0);
    vec3 straw = tone * (0.60 + 0.72 * g.g) * (0.92 + 0.14 * h) * (1.0 - 0.36 * smoothstep(0.80, 1.0, f)) * (1.0 + 0.12 * (1.0 - smoothstep(0.0, 0.16, f)));
    straw = mix(straw, straw * vec3(0.70, 0.76, 0.74), smoothstep(0.40, 0.75, broad.g) * 0.8);
    tone = mix(straw, tone * 0.90 * mix(vec3(1.0), vec3(0.70, 0.76, 0.74), smoothstep(0.40, 0.75, broad.g) * 0.8), far * 0.85);
    lean = vec2((w.r - 0.5) * 1.3 + (g.b - 0.5) * 0.6, 6.0 * edge * (1.0 - edge) / r * 0.045 - 0.10 + (w.g - 0.5) * 0.3) * (1.0 - far);
  } else if (kind < 5.5) {                       // tiles or shingles: each row lies on the one below, and no tile lies quite as the next
    float row = floor(v / 0.28), uu = u / 0.25 + 0.5 * mod(row, 2.0), far = smoothstep(0.035, 0.110, px); vec2 id = vec2(floor(uu), row); float h1 = tpHash(id), h2 = tpHash(id + 7.7), fx = fract(uu);
    float f = v / 0.28 - row + (h1 - 0.5) * 0.10 - 0.16 * (fx - 0.5) * (fx - 0.5) + 0.03, r = max(0.016, px), edge = clamp(f * 0.28 / r, 0.0, 1.0), under = f < 0.0 ? 1.0 : smoothstep(0.74, 1.0, f);
    vec3 e = tpPiece(vec2(fx * 0.25, 0.5), vec2(0.25, 1.0), vec2(0.008, 0.0), max(0.010, px)), tile = tone * (0.74 + 0.42 * h1) * (0.84 + 0.30 * grain.g);
    tile = mix(tile, tile * vec3(0.72, 0.76, 0.86), step(0.84, h2)); tile = mix(tile, tile * vec3(1.18, 1.10, 0.96), step(h2, 0.12));
    tone = mix(tile * mix(0.34, 1.0, e.z) * (1.0 - 0.58 * under), tone * 0.84, far) * (0.86 + 0.28 * broad.g);
    lean = vec2(e.x * 0.008 + (fx - 0.5) * -0.30 + (h2 - 0.5) * 0.10, (f < 0.0 ? 0.0 : 6.0 * edge * (1.0 - edge) / r * 0.020) - 0.09 + (h1 - 0.5) * 0.10) + (rub.rg - 0.5) * 0.30; lean *= 1.0 - far;
  } else if (kind < 6.5) {                       // dressed stone, laid in courses
    float row = floor(v / 0.34), uu = u / 0.62 + (turned ? 0.5 * mod(row, 2.0) : 0.37 * mod(row, 3.0) + 0.21 * tpHash(vec2(row, 2.0))), far = smoothstep(0.050, 0.150, px); vec2 id = vec2(floor(uu), row), f = vec2(fract(uu) * 0.62, v - row * 0.34); float h1 = tpHash(id), h2 = tpHash(id + 11.3);
    vec3 e = tpPiece(f, vec2(0.62, 0.34), vec2(0.020), max(0.024, px)), stone = tone * (0.78 + 0.38 * h1) * (0.80 + 0.38 * grain.g) * mix(vec3(1.06, 1.0, 0.91), vec3(0.93, 0.98, 1.07), h2);
    tone = mix(mix(tone * vec3(0.50, 0.47, 0.42) * (0.7 + 0.5 * grain.r), stone, e.z), tone * 0.90, far) * (0.86 + 0.28 * broad.g);
    lean = (e.xy * 0.015 + (vec2(h1, h2) - 0.5) * 0.13 + (rub.rg - 0.5) * 0.95) * (1.0 - far);
  } else if (kind < 10.5) {                      // plaster, put on by hand: never quite even, and here and there it has cracked
    vec4 w = tpPic(uBumps, q / 2.9 + 0.2, dx / 2.9, dy / 2.9), c = tpPic(uNoise, q / 2.1 + 0.5, dx / 2.1, dy / 2.1); float near = 1.0 - smoothstep(0.03, 0.12, px), split = smoothstep(0.016, 0.004, c.a) * smoothstep(0.52, 0.66, broad.b) * (1.0 - smoothstep(0.005, 0.014, px));
    tone *= (0.92 + 0.15 * broad.g) * (0.97 + 0.06 * grain.g) * (1.0 - 0.45 * split); lean = ((w.rg - 0.5) * 0.20 + (rub.rg - 0.5) * 0.10) * near;
  } else if (kind < 13.5) {                      // a beam or a post: its grain the long way, a split in it here and there
    vec3 way = kind < 11.5 ? vec3(0.0, 1.0, 0.0) : kind < 12.5 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 0.0, 1.0), over = cross(n, way); float end = smoothstep(0.80, 0.92, abs(dot(n, way))), near = 1.0 - smoothstep(0.02, 0.09, px); over = end > 0.5 ? t1 : normalize(over); vec3 on = end > 0.5 ? t2 : way;
    vec2 gs = end > 0.5 ? vec2(1.0 / 0.14) : vec2(1.0 / 0.12, 1.0 / 1.9), qq = vec2(dot(p, over), dot(p, on)) * gs + face, gx = vec2(dot(tpDx, over), dot(tpDx, on)) * gs, gy = vec2(dot(tpDy, over), dot(tpDy, on)) * gs; vec4 g = tpPic(uNoise, qq, gx, gy), w = tpPic(uBumps, qq * 0.5, gx * 0.5, gy * 0.5);
    float split = smoothstep(0.030, 0.0, g.a) * (1.0 - end) * (1.0 - smoothstep(0.004, 0.012, px));
    tone *= mix(1.0, (0.66 + 0.62 * g.g) * (1.0 - 0.60 * split), near) * (0.90 + 0.18 * broad.g) * (1.0 - 0.22 * end); tpTilt = over * ((w.r - 0.5) * 0.95 * near);
  } else if (kind < 14.5) { vec2 gs = vec2(1.0 / 0.5, 1.0 / 1.6); vec4 g = tpPic(uBumps, q * gs, dx * gs, dy * gs); lean = vec2((g.r - 0.5) * 0.8, (g.g - 0.5) * 0.2); tone *= 0.92 + 0.16 * broad.g; }      // cloth
  else {                                         // strewn on the ground: straw, its stalks lying every way, or earth dug over; it thins out at its edge (foot.y, less one: how far in from there)
    mat2 m1 = mat2(0.80, 0.60, -0.60, 0.80), m2 = mat2(0.42, -0.91, 0.91, 0.42); vec2 gs = vec2(1.0 / 0.10, 1.0 / 0.80);
    vec4 a = tpPic(uNoise, m1 * p.xz * gs, m1 * tpDx.xz * gs, m1 * tpDy.xz * gs), c = tpPic(uNoise, m2 * p.xz * gs + 0.4, m2 * tpDx.xz * gs, m2 * tpDy.xz * gs); float stalk = smoothstep(0.42, 0.74, max(a.g, c.g)), clod = smoothstep(0.30, 0.70, grain.g * 0.6 + rub.r * 0.4), had = kind < 15.5 ? stalk : clod;
    tone *= kind < 15.5 ? (0.56 + 0.62 * stalk) * (0.86 + 0.28 * broad.g) : (0.58 + 0.60 * clod) * (0.84 + 0.30 * broad.g); lean = (rub.rg - 0.5) * (kind < 15.5 ? 0.5 : 1.3) * (1.0 - smoothstep(0.03, 0.12, px));
    if (foot.y - 1.0 + (broad.r - 0.5) * 0.55 + (had - 0.5) * 0.24 < 0.13) discard;
  }
  // -- what the years and the rain do to it
  float wall = 1.0 - smoothstep(0.35, 0.75, abs(n.y));
  if (foot.x > 50.0) {
    float h = foot.x - 100.0, mixed = broad.r * 0.55 + grain.r * 0.45, mud = smoothstep(0.66, 0.02, h + 1.0 * (mixed - 0.5)) * wall, green = smoothstep(1.7, 0.1, h + 1.9 * (broad.g - 0.5)) * wall;
    tone = mix(tone, tone * vec3(0.72, 0.84, 0.58), 0.42 * green); tone = mix(tone, vec3(0.120, 0.092, 0.060) * (0.66 + 0.70 * grain.g), 0.52 * mud);
    tone *= 1.0 - 0.34 * smoothstep(0.34, 0.0, h) * wall;                                      // (little light gets down there)
  }
  if (kind > 3.5 && kind < 5.5) {
    if (foot.y > 0.01) {                         // moss, from patch to patch
      vec4 w = tpPic(uNoise, q / 9.0 + 0.41 + face, dx / 9.0, dy / 9.0); float k = smoothstep(0.78 - 0.36 * foot.y, 1.00 - 0.36 * foot.y, w.g * 0.72 + broad.g * 0.20 + grain.g * 0.16);
      tone = mix(tone, vec3(0.120, 0.146, 0.056) * (0.70 + 0.62 * grain.r), 0.72 * k); lean = mix(lean, (rub.rg - 0.5) * 1.2, 0.6 * k);
    }
  } else if (foot.y > 0.5 && kind < 14.5) {      // under the eaves: shade, and what the rain has washed down
    float under = 10.0 - foot.y; vec2 gs = vec2(1.0 / 0.62, 1.0 / 7.0); vec4 g = tpPic(uNoise, q * gs + 0.7, dx * gs, dy * gs);
    tone *= (1.0 - 0.40 * smoothstep(0.80, 0.0, under) * wall) * (1.0 - 0.24 * smoothstep(0.50, 0.72, g.g) * smoothstep(2.6, 0.3, under) * wall);
  }
  tpTilt += t1 * lean.x + t2 * lean.y;
  return tone;
}`;
/* What LAMP reads, given to a shader. */
export function airy(sh) { Object.assign(sh.uniforms, {uLamp: air.lamp, uLampOn: air.lampOn, uLampAt: air.lampAt, uCloudPic: air.cloudPic, uCloudAt: air.cloudAt, uSunSlope: air.sunSlope}); }
/* The lamps' light added to one of three.js's own materials, as its shader is made (see LAMP). */
export function lamplit(sh, up = 'vLitN.y') {
  airy(sh);
  const own = up === 'vLitN.y';
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLit;' + (own ? '\nvarying vec3 vLitN;' : ''))
    .replace('#include <project_vertex>', `#include <project_vertex>
      #ifdef USE_INSTANCING
        vLit = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;${own ? ' vLitN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal);' : ''}
      #else
        vLit = (modelMatrix * vec4(transformed, 1.0)).xyz;${own ? ' vLitN = normalize(mat3(modelMatrix) * objectNormal);' : ''}
      #endif`);
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLit;' + (own ? '\nvarying vec3 vLitN;' : '') + LAMP)
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n if (uLampOn > 0.0) totalEmissiveRadiance += diffuseColor.rgb * tpLamp(vLit, ${up ? 'inverseTransformDirection(normal, viewMatrix)' : 'vec3(0.0)'});`);
}
/* A material with nothing of its own but that light. */
export function lit(mat) { mat.onBeforeCompile = sh => lamplit(sh); mat.customProgramCacheKey = () => 'lit'; return mat; }
/* Leaves (trees.js): a spray falls when the season has taken more than its share (aFall), its leaves tremble in the
   wind, and the light comes through them: they are bright on the side the sun is on, and glow when it stands behind. */
const swayed = o => `
        #ifdef USE_INSTANCING
          vec2 swayAt = vec2(instanceMatrix[3][0], instanceMatrix[3][2]);
        #else
          vec2 swayAt = vec2(modelMatrix[3][0], modelMatrix[3][2]);
        #endif
        ${o.close ? 'if (distance(swayAt, uClose.xy) < uClose.z) transformed = vec3(0.0, -3.0, 0.0);' : ''}
        float swayUp = max(0.0, transformed.y - ${(o.from || 0).toFixed(2)});
        float swayBy = (0.012 + 0.07 * uWind) * ${(o.sway).toFixed(3)} * swayUp * swayUp / ${(o.tall || 8).toFixed(2)};
        transformed.x += sin(uTime * (0.9 + uWind) + swayAt.x * 0.31 + swayAt.y * 0.17) * swayBy + uWind * swayBy * 0.8;
        transformed.z += cos(uTime * (0.7 + uWind) + swayAt.x * 0.13 + swayAt.y * 0.29) * swayBy * 0.7;`;
/* Stalks in a field (crops.js; aFall: how high over the ground a point of them is): the wind goes over them in waves, and where one passes they bow and are lighter. */
const WAVES = `
        vec2 swayAt = (modelMatrix * vec4(transformed, 1.0)).xz;
        float swayGust = sin(swayAt.x * 0.52 + swayAt.y * 0.36 - uTime * (1.1 + 1.6 * uWind)) + 0.55 * sin(swayAt.x * 1.31 - swayAt.y * 0.83 - uTime * (1.7 + 1.2 * uWind));
        float swayBy = aFall * aFall * (0.012 + 0.13 * uWind);
        transformed.x += swayBy * (0.75 + 0.62 * swayGust) + aFall * 0.010 * sin(uTime * 3.7 + swayAt.x * 5.3 + swayAt.y * 3.1);
        transformed.z += swayBy * (0.25 + 0.34 * swayGust) + aFall * 0.008 * cos(uTime * 3.1 + swayAt.x * 4.1 - swayAt.y * 6.7);
        transformed.y -= swayBy * 0.35 * max(0.0, swayGust);`;
const LEAVES_MOVE = `
        transformed += (0.012 + 0.05 * uWind) * vec3(sin(uTime * 2.9 + position.y * 5.1 + swayAt.x), 0.6 * sin(uTime * 2.3 + position.x * 4.3 + swayAt.y), cos(uTime * 3.3 + position.z * 4.7 + swayAt.x));
        if (aFall > uLeaf) transformed = vec3(0.0, -3.0, 0.0);`;
const THROUGH = THREE.ShaderChunk.lights_lambert_pars_fragment.replace('float dotNL = saturate( dot( geometryNormal, directLight.direction ) );',
  'float dotNL = saturate( ( dot( geometryNormal, directLight.direction ) + 0.3 ) / 1.3 ) + 0.55 * pow( saturate( dot( - geometryViewDir, directLight.direction ) ), 5.0 );');
export function leafDepth(o) {
  const m = new THREE.MeshDepthMaterial();
  m.onBeforeCompile = sh => {
    sh.uniforms.uWind = air.wind; sh.uniforms.uTime = air.time; sh.uniforms.uLeaf = air.leaf;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uWind;\nuniform float uTime;\nuniform float uLeaf;\nattribute float aFall;').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (o.stalk ? WAVES : swayed(o) + LEAVES_MOVE));
  };
  m.customProgramCacheKey = () => `leafdepth:${o.sway}:${o.from || 0}:${o.tall || 8}:${o.stalk ? 1 : 0}`;
  return m;
}
/* How leaves are drawn (THREE.MeshLambertMaterial): their pictures are full of holes, and the edge of each leaf is made
   soft by the picture's own smoothing. (That uses up what the picture knows of how solid a point is; the last three say
   to leave it as it was: else the page behind would shine through at every leaf's edge.) */
export const LEAFY = {vertexColors: true, alphaTest: 0.5, alphaToCoverage: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor};
/* Snow lies on whatever faces the sky (roofs, crowns, rocks), as much as lies on the land; `sway`: the thing bends
   in the wind, the more the higher up a point of it is (metres, in its own measure); `surface`: it shows what it is
   made of (see MADE); `close`: it is not drawn round whoever looks (air.close), where plants.js draws it better. Added to one of three.js's own materials before it is first used. */
export function weathered(mat, o = {}) {
  mat.onBeforeCompile = sh => {
    sh.uniforms.uSnow = air.snow; sh.uniforms.uWind = air.wind; sh.uniforms.uTime = air.time; if (o.close) sh.uniforms.uClose = air.close;
    if (o.leaf) {
      sh.uniforms.uLeaf = air.leaf;
      sh.fragmentShader = sh.fragmentShader.replace('#include <lights_lambert_pars_fragment>', THROUGH).replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;');      // (a leaf is as bright from behind as from before)
    }
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vUp;\nuniform float uWind;\nuniform float uTime;' + (o.leaf ? '\nuniform float uLeaf;\nattribute float aFall;' : '') + (o.close ? '\nuniform vec3 uClose;' : '') + (o.surface ? '\nattribute float aKind;\nattribute vec2 aFoot;\nvarying float vKind;\nvarying vec2 vFoot;\nvarying vec3 vObj;\nvarying vec3 vObjN;' : ''))
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n#ifdef USE_INSTANCING\n vUp = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal).y;\n#else\n vUp = normalize(mat3(modelMatrix) * objectNormal).y;\n#endif')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (o.surface ? ' vKind = aKind; vFoot = aFoot; vObj = position; vObjN = normal;\n' : '') + (o.stalk ? WAVES : (o.sway ? swayed(o) : '') + (o.leaf ? LEAVES_MOVE : '')));
    if (o.stalk) sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', ' vColor.rgb *= 1.0 + aFall * 0.17 * uWind * swayGust;\n#include <project_vertex>');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vUp;\nuniform float uSnow;' + (o.surface ? '\nvarying float vKind;\nvarying vec2 vFoot;\nvarying vec3 vObj;\nvarying vec3 vObjN;' + SURFACE : ''))
      .replace('#include <color_fragment>', `#include <color_fragment>\n${o.surface ? ' diffuseColor.rgb *= tpSurface(vKind, vObj, normalize(vObjN)); if (vKind < 6.5 || vKind > 9.95) diffuseColor.rgb = tpBuilt(vKind, vObj, normalize(vObjN), diffuseColor.rgb, vFoot);\n' : ''} diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.90, 0.95), uSnow * ${(o.snow == null ? 0.9 : o.snow).toFixed(2)} * smoothstep(0.25, 0.75, vUp)${o.surface ? ' * (1.0 - step(9.0, vKind) * step(vKind, 9.95))' : ''});`);
    if (o.surface) {
      sh.uniforms.uNoise = air.noise; sh.uniforms.uBumps = air.bumps;
      sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 seen = - vViewPosition, sx = dFdx(seen), sy = dFdy(seen), r1 = cross(sy, normal), r2 = cross(normal, sx); float whole = dot(sx, r1);
        vec3 lean = sign(whole) * (dot(tpTilt, tpDx) * r1 + dot(tpTilt, tpDy) * r2);
        if (abs(whole) > 1e-12) normal = normalize(abs(whole) * normal - lean); }`);
    }
    lamplit(sh, 'vUp');
    if (o.surface) sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1.0, 0.22, 0.03) * tpGlow;');
  };
  mat.customProgramCacheKey = () => `weathered:${o.sway || 0}:${o.from || 0}:${o.tall || 8}:${o.snow == null ? 0.9 : o.snow}:${o.surface ? 1 : 0}:${o.leaf ? 1 : 0}:${o.close ? 1 : 0}:${o.stalk ? 1 : 0}`;
  return mat;
}
