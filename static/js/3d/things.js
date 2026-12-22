/* What is laid on the land and what burns on it: the stones a way crosses water on; fires and the light they throw on the ground
   at night; smoke from the chimneys; the lanterns beside the ways; the rings that mark what a card is about, and the
   stakes where founders may settle. What stands (buildings, the wall, graves, the land's places) is in buildings.js,
   who lives there in people.js, the animals in animals.js and wild.js. */
import { THREE, merge, place, lin, picture, weathered, lit, smooth, small, MADE } from './kit.js';
import { chance } from './land.js';
import { armsOf, midOf, meetOf } from './ground.js';
import { makeLamps } from './lamps.js';
import { makeFire } from './fire.js';

const box = (w, h, d) => new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0);
const cyl = (r0, r1, h, n = 10) => new THREE.CylinderGeometry(r0, r1, h, n).translate(0, h / 2, 0);
const at = (x, y, z, turn = 0) => place(x, y, z, 1, 1, 1, turn);

const SMOKE_VERT = `
attribute float aPhase; attribute float aTall; attribute float aTone;
uniform float uTime; uniform float uSize; uniform float uWind;
varying float vLife; varying float vTone;
#include <common>
#include <fog_pars_vertex>
void main() {
  float life = fract(uTime * 0.11 + aPhase);
  vec3 p = position + vec3((0.6 + 3.4 * uWind) * life * life * aTall * 0.5 + sin(aPhase * 40.0 + uTime * 0.4) * 0.3 * life, life * aTall, cos(aPhase * 31.0 + uTime * 0.3) * 0.3 * life);
  vLife = life; vTone = aTone;
  vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  gl_PointSize = uSize * (0.35 + 0.9 * life) * (0.55 + 0.45 * min(2.0, aTall / 3.2)) / max(1.0, -mvPosition.z);
  #include <fog_vertex>
}`;
const SMOKE_FRAG = `
uniform sampler2D uDot; uniform float uLight;
varying float vLife; varying float vTone;
#include <common>
#include <fog_pars_fragment>
void main() {
  float a = texture2D(uDot, gl_PointCoord).a * (1.0 - vLife) * smoothstep(0.0, 0.12, vLife) * (vTone < 0.6 ? 0.66 : 0.5);
  gl_FragColor = vec4(vec3(vTone, vTone, vTone * 0.98) * (0.25 + 0.75 * uLight), a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

export function makeThings(land, W, o = {}) {
  const {T} = land, group = new THREE.Group(); group.name = 'things';
  const plain = lit(new THREE.MeshLambertMaterial({vertexColors: true})), lampsOf = makeLamps(land);
  const up = new THREE.Vector3(0, 1, 0), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), c3 = new THREE.Color(), X = new THREE.Vector3(1, 0, 0);
  const counts = {fires: 0, ways: 0, fords: 0, stones: 0, lamps: 0, puffs: 0};


  // -- where trails and paved ways meet water. (On dry land they are part of the ground itself: see ground.js.) A
  // paved way crosses on slabs of stone a little over the water, on piers that let it through; a trodden one on
  // stepping stones.
  let waySig = '', fordMesh = null;
  const stoneMat = weathered(new THREE.MeshLambertMaterial({vertexColors: true}), {snow: 0.9, surface: true});
  const OVER = 0.34;       // how high over the water the stones of a paved ford lie (metres)
  function waysOf(trod, version) {
    const sig = version + ':' + trod.size;
    if (sig === waySig) return;
    waySig = sig;
    if (fordMesh) { group.remove(fordMesh); fordMesh.geometry.dispose(); fordMesh = null; }
    for (const [k, d] of land.decks) if (d.by === 'ford') land.decks.delete(k);
    counts.ways = trod.size; counts.fords = counts.stones = 0;
    if (!trod.size) return;
    const over = [], slab = [176, 170, 158], pier = [132, 127, 118];
    slab.kind = pier.kind = MADE.blocks;
    /* The water at a place where it lies over the ground (its level), or null on dry land. */
    const wetAt = (x, y) => { const [lvl] = land.water(x, y); return !Number.isNaN(lvl) && lvl > land.ground(x, y) - 0.03 ? lvl : null; };      // (a ford is shallow: a hand of water over the ground is water enough to hide a way)
    const strip = ([x0, y0], [x1, y1], half, paved) => {         // a way from one place to another, in pieces: what of it lies over water
      const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1, nx = -dy / len * half / T, ny = dx / len * half / T, n = 4, wet = [];
      const turn = Math.atan2(-dy, dx), piece = len * T / n, on = i => [x0 + dx * i / n, y0 + dy * i / n];
      for (let i = 0; i <= n; i++) wet.push(wetAt(...on(i)));
      if (wet.every(l => l == null)) return;
      if (paved) for (let i = 0; i < n; i++) {
        const a = wet[i], b = wet[i + 1];
        if (a == null && b == null) continue;
        const [ax, ay] = on(i), [bx, by] = on(i + 1), ya = a != null ? a + OVER : land.ground(ax, ay) + 0.04, yb = b != null ? b + OVER : land.ground(bx, by) + 0.04;      // (from the bank up to the first slab, or down from the last)
        over.push([box(Math.hypot(piece, yb - ya) + 0.06, 0.26, 2 * half + 0.16).translate(0, -0.26, 0).applyMatrix4(new THREE.Matrix4().makeRotationZ(Math.atan2(yb - ya, piece))), at((ax + bx) / 2 * T, (ya + yb) / 2, (ay + by) / 2 * T, turn), slab]);
      }
      for (let i = 0; i <= n; i++) if (wet[i] != null) {
        const [cx, cy] = on(i), bed = land.ground(cx, cy), lvl = wet[i];
        if (paved) { if (i % 2 === 1) { over.push([box(0.6, lvl + OVER - 0.2 - (bed - 0.4), 2 * half - 0.3), at(cx * T, bed - 0.4, cy * T, turn), pier]); counts.fords++; } }
        else {                                                     // a stepping stone: flat, a hand over the water, none quite like the next
          const r = chance(Math.round(cx * 8), Math.round(cy * 8), 311), off = (r - 0.5) * 0.3;
          over.push([cyl(0.36 + 0.08 * Math.abs(off), 0.44, lvl + 0.09 - (bed - 0.3), 7), at((cx + nx / half * off) * T, bed - 0.3, (cy + ny / half * off) * T, r * 6), pier]); counts.stones++;
        }
      }
    };
    for (const [key, how] of trod) {
      const [x, y] = key.split(',').map(Number), paved = how >= 3, half = paved ? 1.25 : 0.85, mid = midOf(x, y), arms = armsOf(trod, x, y);
      for (const [dx, dy] of arms) strip(mid, meetOf(x, y, dx, dy), half, paved);
      if (!arms.length) strip([x - 0.18, y], [x + 0.18, y], half, paved);
      const lvl = paved ? wetAt(x, y) : null;
      if (lvl != null) land.decks.set(key, {top: lvl + OVER, by: 'ford'});      // (whoever walks a paved ford walks on its stones)
    }
    if (over.length) { fordMesh = new THREE.Mesh(merge(over), stoneMat); fordMesh.castShadow = fordMesh.receiveShadow = true; group.add(fordMesh); }
  }

  const inst = (geo, mat, cap) => { const m = new THREE.InstancedMesh(geo, mat, cap); m.count = 0; m.castShadow = true; group.add(small(m)); return m; };
  const setAt = (mesh, x, y, z, turn, sx, sy, sz, colour, lean = 0) => {
    if (mesh.count >= mesh.instanceMatrix.count) return;
    q.setFromAxisAngle(up, turn); if (lean) q.multiply(q2.setFromAxisAngle(X, lean));
    mesh.setMatrixAt(mesh.count, m4.compose(v.set(x, y, z), q, sc.set(sx, sy, sz)));
    const l = lin(colour); mesh.setColorAt(mesh.count, c3.setRGB(l[0], l[1], l[2])); mesh.count++;
  };
  // -- fires; rings under what is marked; stakes where the founders may settle
  const flameMat = new THREE.MeshBasicMaterial({color: 0xffffff, transparent: true, opacity: 0.92, depthWrite: false});
  const flames = inst(new THREE.ConeGeometry(0.5, 1.5, 7).translate(0, 0.75, 0), flameMat, 48); flames.castShadow = false; flames.renderOrder = 5;      // (the lighter picture's; the full one has fire that burns: fire.js)
  const fire = o.low ? null : makeFire(); if (fire) group.add(fire.mesh);
  const glowTex = picture(128, (g, n) => { const r = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.5, 'rgba(255,255,255,.4)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, n, n); }, {clamp: true});
  const lampPost = inst(merge([[cyl(0.05, 0.07, 2.2, 5), null, [60, 54, 50]], [box(0.26, 0.3, 0.26), at(0, 2.2, 0), [255, 226, 150]]]), plain, 400);
  const ringMat = new THREE.MeshBasicMaterial({color: 0xffffff, transparent: true, depthWrite: false, depthTest: false, fog: false});
  const rings = inst(new THREE.RingGeometry(0.86, 1, 40).rotateX(-Math.PI / 2), ringMat, 48); rings.castShadow = false; rings.renderOrder = 30;
  const stakes = inst(merge([[cyl(0.07, 0.09, 3.2, 5), null, [120, 90, 60]], [box(1.1, 0.6, 0.05), at(0.6, 2.5, 0), [226, 70, 60]]]), plain, 8);
  const crate = new THREE.Mesh(merge([[box(1.2, 0.8, 1.0), null, [168, 130, 74]], [box(1.25, 0.1, 1.05), at(0, 0.36, 0), [122, 90, 42]]]), plain); crate.castShadow = true; crate.visible = false; group.add(crate);
  const fireLights = [0, 1].map(() => { const l = new THREE.PointLight(0xffa64a, 0, 60, 1.6); group.add(l); return l; });      // (always there, dark when no fire burns: a light that comes and goes makes every material anew)
  /* fires: [[x, y, size, how high over the ground it burns]], small: the little ones before houses and in hands [[x, y, z (metres), size]], glow: what throws light [[x, y, how far (m), how bright, red, how high over the ground (m)]],
     marks: [[x, y, radius (m), [r, g, b], alpha]], lamps: [[x, y]] (lit when `dark`), sites: [[x, y]], gift: [x, y] or null. */
  function lights({fires = [], small: little = [], glow = [], marks = [], lamps = [], sites = [], gift = null, dark = 0, t = 0}) {
    flames.count = rings.count = lampPost.count = stakes.count = 0;
    fires.forEach(([x, y, size, high], i) => {
      const g = land.top(x, y) + (high || 0), f = 0.85 + 0.15 * Math.sin(t / 90 + i * 2.1);
      if (!fire) setAt(flames, x * T, g + 0.1, y * T, t / 400, size, size * f * 1.2, size, [255, 150, 50]);
      if (!fire) setAt(flames, x * T + 0.1, g + 0.1, y * T, -t / 300, size * 0.55, size * f * 0.9, size * 0.55, [255, 226, 120]);
      if (i < fireLights.length) { const l = fireLights[i]; l.position.set(x * T, g + 1.6, y * T); l.intensity = (6 + 15 * dark) * size * f; l.distance = 30 + 20 * size; }
    });
    if (fire) fire.set(fires.map(([x, y, size, high]) => [x * T, land.top(x, y) + (high || 0) + 0.12, y * T, size]).concat(little), dark);
    for (let i = fires.length; i < fireLights.length; i++) fireLights[i].intensity = 0;
    const on = smooth(0.12, 0.75, dark);
    if (on > 0) lampsOf.paint(glow);
    lampsOf.use(on);
    for (const [x, y] of lamps) setAt(lampPost, x * T + 2.6, land.ground(x + 0.32, y), y * T, 0, 1, 1, 1, dark > 0.5 ? [255, 255, 255] : [150, 150, 150]);
    for (const [x, y, r, c, a, lift] of marks) setAt(rings, x * T, land.top(x, y) + 0.2 + (lift || 0), y * T, 0, r, 1, r, [c[0] * a, c[1] * a, c[2] * a]);
    sites.forEach(([x, y], i) => setAt(stakes, x * T, land.ground(x, y), y * T, 0.4 + i, 1, 1, 1, [255, 255, 255]));
    crate.visible = !!gift; if (gift) crate.position.set(gift[0] * T, land.ground(gift[0], gift[1]), gift[1] * T);
    for (const m of [flames, rings, lampPost, stakes]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    counts.fires = fires.length; counts.lamps = lamps.length;
  }
  ringMat.blending = THREE.AdditiveBlending;
  // -- smoke from the chimneys: a few puffs over each, rising and drifting with the wind
  const PUFFS = 5, MOST = 72, sp = new Float32Array(MOST * PUFFS * 3), sph = new Float32Array(MOST * PUFFS), stl = new Float32Array(MOST * PUFFS), stn = new Float32Array(MOST * PUFFS);
  const sgeo = new THREE.BufferGeometry();
  sgeo.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sgeo.setAttribute('aPhase', new THREE.BufferAttribute(sph, 1)); sgeo.setAttribute('aTall', new THREE.BufferAttribute(stl, 1)); sgeo.setAttribute('aTone', new THREE.BufferAttribute(stn, 1));
  const su = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {uTime: {value: 0}, uSize: {value: 900}, uWind: {value: 0}, uLight: {value: 1}, uDot: {value: null}}]);
  su.uDot.value = glowTex;
  const puffs = new THREE.Points(sgeo, new THREE.ShaderMaterial({uniforms: su, vertexShader: SMOKE_VERT, fragmentShader: SMOKE_FRAG, transparent: true, depthWrite: false, fog: true}));
  puffs.frustumCulled = false; puffs.renderOrder = 7; group.add(puffs);
  let smokeSig = '';
  /* list: [[x, y, z (metres: where it rises from), how much, how light it is (1: steam, 0.9: wood smoke, 0.3: what
     burns)]]; env: {time (seconds), wind, light, tall (the window's height)}. */
  function smoke(list, env) {
    const sig = list.map(c => c.map(v => Math.round(v * 10)).join()).join(';');
    if (sig !== smokeSig) {
      smokeSig = sig;
      list.slice(0, MOST).forEach(([x, y, z, much, tone], i) => { for (let j = 0; j < PUFFS; j++) { const k = i * PUFFS + j; sp[3 * k] = x; sp[3 * k + 1] = y; sp[3 * k + 2] = z; sph[k] = (j + ((i * 37) % 10) / 10) / PUFFS; stl[k] = 3.2 * much; stn[k] = tone == null ? 0.88 : tone; } });
      for (const a of ['position', 'aPhase', 'aTall', 'aTone']) sgeo.attributes[a].needsUpdate = true;
      sgeo.setDrawRange(0, Math.min(MOST, list.length) * PUFFS);
    }
    puffs.visible = list.length > 0;
    su.uTime.value = env.time; su.uWind.value = env.wind || 0; su.uLight.value = env.light == null ? 1 : env.light; su.uSize.value = (env.tall || 800) * 2.4;
    counts.puffs = Math.min(MOST, list.length) * PUFFS;
  }
  return {group, counts, rings, waysOf, lights, smoke,
    dispose() { if (fire) fire.dispose(); if (fordMesh) fordMesh.geometry.dispose(); stoneMat.dispose(); for (const [k, d] of land.decks) if (d.by === 'ford') land.decks.delete(k); glowTex.dispose(); lampsOf.dispose(); sgeo.dispose(); puffs.material.dispose(); }};
}
