/* Window glass in the full picture (0.9). By day a pane is dark, with the sky in it, or what lies before the house
   where one looks up at it from below; the more so the flatter one looks along it. Behind it one sees into a room: not
   the one that is really there (that shows when the building is looked into), but walls, a floor and a ceiling that
   shift as one walks past, and in the evening the lamp's light on them. Most windows have curtains, all of a house of
   one cloth.

   A pane's shape brings along: uv (across it and up it, 0 to 1) and aFoot (how high over the ground each point is). */
import { THREE, airy, LAMP } from './kit.js';
import { SKY } from './sky.js';

const ROOM = `
varying vec3 vPane; varying vec3 vPaneN; varying vec2 vPaneUv; varying float vPaneH;
uniform float uInside; uniform float uGrim;
vec3 tpGlow = vec3(0.0);
float tpRnd(vec2 q) { return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); }
/* Where a look ends that goes into the room behind the pane: d the way it goes (x along the wall, y up, z in). */
vec3 tpWithin(vec3 o, vec3 d, float lamp, float who) {
  const vec3 size = vec3(3.4, 2.5, 2.7);
  vec3 lo = vec3(floor(o.x / size.x) * size.x, 0.0, 0.0), t3 = max((lo - o) / d, (lo + size - o) / d);
  float t = min(t3.x, min(t3.y, t3.z)), side = step(t3.x, t), flat_ = step(t3.y, t) * (1.0 - side), back = 1.0 - max(side, flat_);
  vec3 q = o + d * t - lo;
  vec3 wall = mix(vec3(0.62, 0.52, 0.36), vec3(0.52, 0.40, 0.26), step(0.5, who));
  float shelf = back * (step(abs(q.y - 1.36), 0.025) + step(1.385, q.y) * step(q.y, 1.40 + 0.22 * tpRnd(vec2(floor(q.x * 7.0), who * 91.0))) * step(0.35, tpRnd(vec2(floor(q.x * 7.0) + 0.5, who * 37.0))) * step(0.12, fract(q.x * 7.0))) * step(0.5, q.x) * step(q.x, 2.3);
  wall = mix(wall, vec3(0.20, 0.12, 0.07) + 0.22 * vec3(tpRnd(vec2(floor(q.x * 7.0), 1.0)), tpRnd(vec2(floor(q.x * 7.0), 2.0)), 0.1), clamp(shelf, 0.0, 1.0) * 0.8);
  wall *= mix(1.0, 0.55, flat_);                                      // (boards under foot, beams overhead)
  wall *= 1.0 - 0.35 * flat_ * step(0.0, d.y) * step(0.62, fract(q.x * 1.6));
  vec3 at = q - vec3(size.x * (0.35 + 0.3 * who), 1.75, size.z * 0.55);
  float corner = smoothstep(0.0, 0.5, min(min(q.x, size.x - q.x), min(q.y, size.y - q.y) + 0.12)) * 0.45 + 0.55;
  return wall * corner * (lamp * vec3(1.0, 0.60, 0.235) * 3.1 / (0.75 + dot(at, at)));
}`;

/* on: 0 by day, 1 with a lamp lit inside. */
export function glazed(sky, on) {
  const m = new THREE.MeshLambertMaterial({color: 0xffffff}), inside = {value: on};
  m.onBeforeCompile = sh => {
    airy(sh); Object.assign(sh.uniforms, sky, {uInside: inside, uGrim: {value: 0}});
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPane; varying vec3 vPaneN; varying vec2 vPaneUv; varying float vPaneH; attribute vec2 aPane; attribute vec2 aFoot;')
      .replace('#include <project_vertex>', '#include <project_vertex>\n vPane = (modelMatrix * vec4(transformed, 1.0)).xyz; vPaneN = normalize(mat3(modelMatrix) * objectNormal); vPaneUv = aPane; vPaneH = aFoot.x - 100.0;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + SKY + ROOM)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 paneN = normalize(vPaneN), paneV = normalize(vPane - cameraPosition), along = normalize(vec3(paneN.z, 0.0001, -paneN.x));
        vec2 house = floor(vPane.xz / 8.0 + 0.5); float who = tpRnd(house), one = tpRnd(house + floor(vec2(dot(vPane, along) * 0.7, vPane.y * 0.5)));
        // the curtains: to both sides, a little wider at the top, in folds
        float u = abs(vPaneUv.x * 2.0 - 1.0), hang = mix(0.70, 0.84, smoothstep(1.0, 0.30, vPaneUv.y)) + 0.012 * sin(vPaneUv.y * 21.0 + who * 9.0), soft = fwidth(u) + 0.004;
        float drawn = smoothstep(hang - soft, hang + soft, u) * step(0.32, who) * (1.0 - uGrim), fold = 0.80 + 0.20 * sin(u * 78.0 + 3.0 * vPaneUv.y);
        vec3 cloth = who < 0.52 ? vec3(0.78, 0.72, 0.60) : who < 0.68 ? vec3(0.52, 0.15, 0.10) : who < 0.84 ? vec3(0.24, 0.33, 0.42) : vec3(0.62, 0.44, 0.16);
        cloth *= fold;
        diffuseColor.rgb = cloth * drawn * 0.62;
        // what is behind the pane
        vec3 into = vec3(dot(paneV, along), paneV.y, max(-dot(paneV, paneN), 0.04)); into += vec3(1e-4);
        vec3 room = tpWithin(vec3(dot(vPane, along), mod(max(vPaneH - 0.28, 0.0), 2.55), 0.0), into, uInside, one);
        tpGlow = room * (1.0 - drawn) + cloth * drawn * uInside * vec3(1.0, 0.56, 0.22) * (0.62 + 0.35 * smoothstep(1.0, 0.7, u));
        // and what is in it: no pane is quite even, and no two of them stand quite the same
        vec2 lean = vec2(tpRnd(house + vec2(step(0.5, vPaneUv.x), one)), tpRnd(house.yx + vec2(step(0.58, vPaneUv.y), one))) - 0.5;
        vec3 uneven = normalize(paneN + along * (lean.x * 0.05 + 0.010 * sin(vPane.y * 9.0 + who * 20.0)) + vec3(0.0, lean.y * 0.05 + 0.012 * sin(dot(vPane, along) * 11.0 + who * 7.0), 0.0));
        vec3 R = reflect(paneV, uneven); float up = R.y;
        vec3 above = tpSkyBelow(normalize(vec3(R.x, abs(R.y) + 0.01, R.z))), below = tpHazy(uHorizon, normalize(vec3(R.x, 0.02, R.z)), uSunDir, uSunCol, uSunOn) * vec3(0.30, 0.33, 0.20);
        float glare = 0.10 + 0.90 * pow(1.0 - max(-dot(paneV, uneven), 0.0), 4.0);
        tpGlow = tpGlow * (1.0 - glare) + mix(below, above, smoothstep(-0.05, 0.07, up)) * glare * (1.0 - 0.55 * drawn);
        tpGlow += uSunCol * uSunOn * pow(max(dot(R, uSunDir), 0.0), 900.0) * 14.0 * (1.0 - drawn);      // (the sun itself, for a moment, as one walks past)
      `)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += tpGlow;');
  };
  m.customProgramCacheKey = () => 'glazed';
  return m;
}
