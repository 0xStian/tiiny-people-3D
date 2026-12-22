/* Fire: flames that lick up, part and go out, the sparks over them, and at night the glow in the air round them. A
   fire is a few small pictures that always turn to whoever looks, worked out anew for every point and moment from the
   pictures of chance (surface.js): nothing repeats, and no two fires burn alike. The light a fire throws on what
   stands near is another matter (lamps.js, and the page's own fire lights: things.js). */
import { THREE, air } from './kit.js';

const VERT = `
attribute vec4 aFoot; attribute vec4 aCard;      // where it burns and how it differs; how wide, how high, how far to the side, what it is (0 a flame, 1 the glow, 2 a spark)
uniform float uTime; uniform float uWind;
varying vec2 vAt; varying float vSeed; varying float vWhat; varying float vLife;
#include <common>
#include <fog_pars_vertex>
void main() {
  vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), over = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  vec3 up = normalize(mix(vec3(0.0, 1.0, 0.0), over, 0.42)), p = aFoot.xyz;
  vAt = position.xy; vSeed = aFoot.w; vWhat = aCard.w; vLife = 1.0;
  if (vWhat < 0.5) p += right * (position.x * aCard.x * 0.5 + aCard.z) + up * position.y * aCard.y + vec3(1.0, 0.0, 0.45) * uWind * 0.5 * position.y * position.y * aCard.y;
  else if (vWhat < 1.5) p += (right * position.x + over * (position.y * 2.0 - 1.0)) * aCard.x;
  else {                                         // (a spark: up in a wavering line, and out)
    float life = fract(uTime * (0.34 + 0.2 * fract(vSeed * 7.3)) + vSeed); vLife = 1.0 - life;
    p += vec3(sin(vSeed * 50.0 + life * 7.0) * 0.5 * life + (0.3 + 2.2 * uWind) * life * life, life * 2.6, cos(vSeed * 37.0 + life * 6.0) * 0.5 * life) * aCard.y + (right * position.x + over * (position.y - 0.5) * 2.0) * aCard.x * (0.5 + 0.5 * vLife);
  }
  vec4 mvPosition = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
const FRAG = `
uniform sampler2D uNoise; uniform float uTime; uniform float uDark;
varying vec2 vAt; varying float vSeed; varying float vWhat; varying float vLife;
#include <common>
#include <fog_pars_fragment>
void main() {
  float t = uTime * 1.25 + vSeed * 9.0, y = vAt.y;
  float n1 = texture2D(uNoise, vec2(vAt.x * 0.10 + vSeed, y * 0.15 - t * 0.17)).r, n2 = texture2D(uNoise, vec2(vAt.x * 0.25 - vSeed, y * 0.36 - t * 0.37)).g;
  float n = n1 * 0.6 + n2 * 0.4, x = vAt.x + (n1 - 0.5) * 0.85 * y + (n2 - 0.5) * 0.4 * y;
  float wide = 0.80 * pow(max(0.0, 1.0 - y), 0.75) * (0.45 + 0.95 * n) * smoothstep(-0.12, 0.16, y);
  float heat = (1.0 - smoothstep(0.0, 1.0, abs(x) / (wide + 0.015))) * (1.28 - 0.95 * y) * (0.42 + 1.05 * n);
  float a = smoothstep(0.10, 0.34, heat);
  vec3 c = mix(vec3(0.86, 0.10, 0.012), vec3(1.0, 0.40, 0.05), smoothstep(0.14, 0.42, heat)); c = mix(c, vec3(1.0, 0.80, 0.34), smoothstep(0.42, 0.80, heat));
  c *= (1.0 + 1.1 * smoothstep(0.35, 0.95, heat)) * mix(1.0, 0.62, uDark);      // (by night the eye is wide open: a flame would be nothing but white)
  float cover = a * mix(0.55, 0.80, uDark);                        // (a flame is light more than a thing: one sees through it)
  if (vWhat > 0.5) {
    float r = length(vec2(vAt.x, vAt.y * 2.0 - 1.0));
    if (vWhat < 1.5) { a = pow(max(0.0, 1.0 - r), 2.4) * (0.05 + 0.20 * uDark) * (0.88 + 0.12 * n); c = vec3(1.0, 0.46, 0.13); }
    else { a = smoothstep(1.0, 0.2, r) * smoothstep(0.0, 0.25, vLife); c = vec3(1.7, 0.72, 0.18) * vLife; }
    cover = 0.0;
  }
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * a, cover);
  #ifdef USE_FOG
    gl_FragColor *= exp(-max(0.0, vFogDepth - fogNear) / fogFar);
  #endif
}`;

/* All the fires of a picture. most: how many there may be. */
export function makeFire(most = 72) {
  const CARDS = 4, SPARKS = 5, N = most * (CARDS + SPARKS), geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); geo.setIndex([0, 1, 2, 0, 2, 3]);
  const foot = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), card = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4);
  foot.setUsage(THREE.DynamicDrawUsage); card.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aFoot', foot); geo.setAttribute('aCard', card); geo.instanceCount = 0;
  const uniforms = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {uDark: {value: 0}, uNoise: {value: null}}]);
  uniforms.uNoise = air.noise; uniforms.uTime = air.time; uniforms.uWind = air.wind;
  const mat = new THREE.ShaderMaterial({uniforms, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, fog: true, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor});
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 6; mesh.name = 'flames';
  /* list: [[x, y, z (metres: its foot), size (1: a campfire, a metre wide; 0.15: a torch)]]; dark: 0 by day to 1 at night. */
  function set(list, dark = 0) {
    let k = 0; const f = foot.array, c = card.array, one = (x, y, z, seed, w, h, side, what) => { f.set([x, y, z, seed], 4 * k); c.set([w, h, side, what], 4 * k); k++; };
    list.slice(0, most).forEach(([x, y, z, s], i) => {
      const q = (i * 0.618 + 0.13) % 1;
      one(x, y + 0.7 * s, z, q, 3.6 * s, 0, 0, 1);
      one(x, y - 0.05 * s, z, q, 1.45 * s, 1.75 * s, 0, 0);
      one(x, y - 0.04 * s, z, (q + 0.37) % 1, 0.95 * s, 1.15 * s, 0.30 * s, 0); one(x, y - 0.04 * s, z, (q + 0.71) % 1, 0.95 * s, 1.0 * s, -0.32 * s, 0);
      if (s > 0.35) for (let j = 0; j < SPARKS; j++) one(x, y + 0.5 * s, z, (q + j * 0.2137) % 1, 0.035, s, 0, 2);
    });
    geo.instanceCount = k; foot.needsUpdate = card.needsUpdate = true; uniforms.uDark.value = dark; mesh.visible = k > 0;
  }
  return {mesh, set, dispose() { geo.dispose(); mat.dispose(); }};
}
