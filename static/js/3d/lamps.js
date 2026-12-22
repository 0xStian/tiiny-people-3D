/* The light that fires, windows and lanterns throw after dark, painted as a picture of the whole land from above, four
   points to a tile: how bright it is at every place, in which colour, and how high the light there comes from. The
   ground and whatever stands on it read it (kit.js LAMP), so the light lies on slopes, walls, trunks and people alike
   and ends nowhere in an edge. Painted anew only when a light comes or goes. */
import { THREE, air } from './kit.js';

const R = 4, WARM = [1.0, 0.62, 0.27], RED = [1.0, 0.47, 0.16];

export function makeLamps(land) {
  const {T} = land, w = land.w * R, h = land.h * R, sum = new Float32Array(w * h * 4), data = new Uint16Array(w * h * 4), half = THREE.DataUtils.toHalfFloat;
  const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.HalfFloatType);
  tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping; tex.generateMipmaps = false;
  const ground = new Float32Array(w * h);                 // (where no light falls, the height is the ground's own: between a lit point and a dark one nothing jumps)
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) ground[j * w + i] = land.top((i + 0.5) / R - 0.5, (j + 0.5) / R - 0.5) + 1.5;
  let sig = null;
  /* list: [[x, y (tiles), how far it reaches (metres), how bright, whether it is a fire's red, how high over the ground it burns (metres)]]. */
  function paint(list) {
    const s = list.map(q => q.map(v => (typeof v === 'number' ? Math.round(v * 50) : v ? 1 : 0)).join()).join(';');
    if (s === sig) return false;
    sig = s; sum.fill(0);
    for (const [x, y, r, a, red, up] of list) {
      const c = red ? RED : WARM, high = land.top(x, y) + (up == null ? 1.6 : up), r1 = r / T, i0 = Math.max(0, Math.floor((x - r1 + 0.5) * R)), i1 = Math.min(w - 1, Math.ceil((x + r1 + 0.5) * R)), j0 = Math.max(0, Math.floor((y - r1 + 0.5) * R)), j1 = Math.min(h - 1, Math.ceil((y + r1 + 0.5) * R));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const d = Math.hypot((i + 0.5) / R - 0.5 - x, (j + 0.5) / R - 0.5 - y) / r1;
        if (d >= 1) continue;
        const k = 4 * (j * w + i), e = 1 - d * d, f = a * e * e / (1 + 7 * d * d);
        sum[k] += c[0] * f; sum[k + 1] += c[1] * f; sum[k + 2] += c[2] * f; sum[k + 3] += high * f;
      }
    }
    for (let q = 0; q < w * h; q++) {
      const k = 4 * q, f = sum[k];                       // (every light is as red as any other: the red says how much light there is)
      data[k] = half(sum[k]); data[k + 1] = half(sum[k + 1]); data[k + 2] = half(sum[k + 2]);
      data[k + 3] = half((f > 1e-5 ? sum[k + 3] / f : ground[q]) / 512);
    }
    tex.needsUpdate = true;
    return true;
  }
  paint([]);
  return {tex, paint,
    /* Set for the picture that is drawn next: `on` 0 by day to 1 at night. */
    use(on) { air.lamp.value = tex; air.lampOn.value = on; air.lampAt.value.set(T, land.w, land.h); },
    dispose() { tex.dispose(); }};
}
