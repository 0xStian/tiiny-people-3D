/* The town's buildings set into the land: each on a footing of stone that takes up the slope under it, its door
   turned to the middle of the town. What each is put together from is in structures.js; here it is made into shapes,
   kept until something about it changes, and lit: at night the windows of whoever is up, and the lanterns.

   Also here: fields, the town's wall with its towers and gates, the stones of the graveyard, the places out on the
   land, what an incident left lying, and the lanterns of a feast.

   A building is one shape, made anew only when something about it changes, with its window panes, its lanterns and
   its fires as shapes of their own, so that a light can be lit without building it again. What moves (a mill's
   sails, the lighthouse's beams) is set for every picture. */
import { glazed } from './glass.js';
import { THREE, merge, largeFirst, rough, weathered, leafDepth, thinShade, LEAFY, MADE, lin, rgbOf, mix3, picture, clamp01 } from './kit.js';
import { kit, as, KINDS, SIZE, OPEN, GREAT, SCAFFOLDED, WALLED, marked, scaffold, wear, patina, numberOf, clamp, hsl, shadeOf, boxG, at, PAINT, FLAG, BLOOM, ROOFS,
  STONE, DARKSTONE, IRON, WHITE, EARTH, SOOT, PLANK, SNOW, SOIL, posy } from './structures.js';
import { furnish, roomy, storeys } from './rooms.js';
import { poolOf } from './water.js';
import { chip, scatter, spire } from './stones.js';
import { greatTree, beeTree, leafPicture, plantUp, climber } from './trees.js';
import { cropOf, growing, stalks, tilth, flagsOf, flying } from './crops.js';
import { cobble } from './gear.js';

const BLOCKS = MADE.blocks, BOARDS = MADE.boards, ROCKY = MADE.rock;
const sizes = new Map();            // of every building that stands in the picture: [half its width, half its depth, its height over the ground]
/* How high a building stands in all, and half how wide (for where its name goes, the arrow that points at it, a click). */
export function tallOf(b) { const s = sizes.get(b.id) || SIZE[b.kind]; return s ? s[2] : 3; }
export function wideOf(b) { const s = sizes.get(b.id) || SIZE[b.kind]; return s ? Math.max(s[0], s[1]) : 3.2; }
export const boxOf = b => sizes.get(b.id) || SIZE[b.kind] || [3.2, 3.2, 3];      // half as wide (across its door's side), half as deep, and how tall: metres

export function makeBuildings(land, W, o = {}) {
  const {T} = land, group = new THREE.Group(); group.name = 'buildings';
  const fine = !o.low;
  const solid = weathered(new THREE.MeshLambertMaterial({vertexColors: true}), {snow: 0.9, surface: fine});
  const topM = weathered(new THREE.MeshLambertMaterial({vertexColors: true, transparent: true}), {snow: 0.9, surface: fine});      // (the roof of the building that is looked into, as it fades)
  /* The building that is looked into: which, from which side (the walls in the way are cut down), which of its floors,
     and how much of its roof is there still (1: all of it; it fades away as the building opens, and back as it closes). */
  const inside = {id: null, cut: null, storey: 0, fade: 1, at: 0, walk: false};      // (walk, 0.6: someone walks into it: its walls and roof stay, its door stands open)
  const rooms = {};             // of the building that is looked into: where people go in its room, in the land's own measure
  const hearth = new THREE.PointLight(0xffa458, 0, 9, 1.6); hearth.name = 'hearth'; group.add(hearth);      // its fire's light, at night
  const glassM = new THREE.MeshLambertMaterial({color: 0x6f8799}), dullM = new THREE.MeshLambertMaterial({color: 0x3a3632}), litM = new THREE.MeshBasicMaterial({color: 0xffd98a}), fieryM = new THREE.MeshBasicMaterial({color: 0xff9a4a}),
    lampOff = new THREE.MeshLambertMaterial({color: 0xd9cfa8}), flameM = new THREE.MeshBasicMaterial({color: 0xffa040}), glowM = new THREE.MeshBasicMaterial({vertexColors: true});
  const paneM = fine && o.sky ? glazed(o.sky, 0) : glassM, paneLit = fine && o.sky ? glazed(o.sky, 1) : litM;      // (the full picture's: glass.js)
  const treeParts = [], leaves = fine ? {...LEAFY, map: leafPicture()} : null;
  const leafM = fine ? weathered(new THREE.MeshLambertMaterial(leaves), {sway: 0.5, from: 3, tall: 14, leaf: true}) : null, twigM = fine ? weathered(new THREE.MeshLambertMaterial({...leaves, color: 0x74604c}), {sway: 0.5, from: 3, tall: 14, leaf: true}) : null, leafShade = fine ? leafDepth({sway: 0.5, from: 3, tall: 14}) : null,
    yardM = fine ? weathered(new THREE.MeshLambertMaterial(leaves), {sway: 0.35, from: 0.9, tall: 3, leaf: true}) : null, yardShade = fine ? leafDepth({sway: 0.35, from: 0.9, tall: 3}) : null;      // (what grows in a yard and on its walls)
  const counts = {buildings: 0, fields: 0, wall: 0, corners: 0, graves: 0, places: 0, decks: 0, lit: 0, sites: 0, moving: 0, smoke: 0, lanterns: 0, panes: 0, garland: 0, left: 0, scaffolds: 0, footings: 0};
  const look = !!(W.look && W.look.roofs), world = {roofs: look ? W.look.roofs.map(rgbOf) : ROOFS, walls: look && W.look.walls ? W.look.walls.map(rgbOf) : [[196, 154, 98]]};
  const center = () => W.center || [W.size[0] / 2, W.size[1] / 2];
  const built = new Map();       // id -> what stands for it: {group, sig, panes, lamps, fires, moving, smoke, …}
  const turned = new Map();      // which way each building's door looks: towards the middle of the town when it was first seen
  const wear_ = {}, patina_ = {}, made = {};
  const facing = b => {
    if (turned.has(b.id)) return turned.get(b.id);
    const [cx, cy] = center(), dx = cx - b.x, dy = cy - b.y, t = Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5 ? 0 : Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? Math.PI / 2 : -Math.PI / 2) : dy > 0 ? 0 : Math.PI;
    turned.set(b.id, t); return t;
  };
  const furrows = picture(128, (g, n) => { g.fillStyle = '#fff'; g.fillRect(0, 0, n, n); for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(70,50,30,.5)'; g.fillRect(0, i * n / 6 + n / 24, n, n / 12); } }, {data: true});
  const soil = weathered(new THREE.MeshLambertMaterial({vertexColors: true, map: furrows, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1}), {snow: 0.85});      // (snow lies on a field as on the land)
  const tilled = fine ? tilth() : null, stalkM = fine ? stalks() : null, stalkShade = fine ? leafDepth({sway: 1, stalk: true}) : null, flagM = fine ? flying() : null, flagShade = fine ? flying(true) : null;
  const R = 4.3, arms = [0, 1, 2, 3].map(i => new THREE.Matrix4().makeRotationZ(i * Math.PI / 2));      // a mill's sails: four arms, and the cloth on them
  const sparG = merge(arms.map(r => [boxG(0.15, R, 0.11), r, [107, 74, 43]]));
  const sailG = merge(arms.flatMap(r => [[boxG(0.15, R, 0.11), r, [107, 74, 43]], [boxG(1.05, R * 0.72, 0.04).translate(0.6, R * 0.25, 0), r, [246, 238, 214]]].concat(fine ? [0.3, 0.52, 0.74, 0.96].map(f => [boxG(1.1, 0.05, 0.07).translate(0.6, R * f, 0), r, [107, 74, 43]]) : [])));
  const beamG = merge([0, Math.PI].map(t => [new THREE.ConeGeometry(2.8, 30, 12, 1, true).rotateX(-Math.PI / 2).translate(0, 0, 15.6), new THREE.Matrix4().makeRotationY(t), (x, y, z) => { const f = Math.pow(clamp(1 - Math.hypot(x, y, z) / 32), 1.5); return [255 * f, 240 * f, 176 * f]; }]));      // the two beams of a lighthouse: they fade out into the night
  const beamM = new THREE.MeshBasicMaterial({vertexColors: true, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false});
  const shared = new Set([sparG, sailG, beamG]);
  const drop = o2 => o2.traverse(x => { if (x.geometry && !shared.has(x.geometry)) x.geometry.dispose(); });
  /* foot(x, z): how high the ground is there, for whatever shows the damp and the dirt at its foot (kit.js). */
  const meshOf = (parts, mat, shadow, foot = null, pane = false) => {
    const sort = fine && shadow ? largeFirst(parts) : null, m = new THREE.Mesh(merge(sort ? sort.parts : parts, fine ? foot : null, pane), mat); m.castShadow = !!shadow; m.receiveShadow = !!shadow;
    if (sort) { m.geometry.userData.shade = sort.near; m.geometry.userData.wide = sort.wide; thinShade(m); }
    return m;
  };
  const clothOf = list => { const m = new THREE.Mesh(flagsOf(list), flagM); m.castShadow = m.receiveShadow = true; m.customDepthMaterial = flagShade; return m; };
  const box3 = new THREE.Box3();
  const topOf = parts => { let top = 0; for (const [g, m] of parts) { if (!g.boundingBox) g.computeBoundingBox(); box3.copy(g.boundingBox); if (m) box3.applyMatrix4(m); if (box3.max.y > top) top = box3.max.y; } return top; };      // how high what is put together stands just now

  /* A field as it is: a bed of soil laid in furrows that runs out into the land round it, and on it what grows there. */
  function fieldFine(b, e) {
    const out = new THREE.Group(), H = 3.68, g0 = land.ground(b.x, b.y), till = b.done ? 1 : clamp01(b.p / 0.9), gr = b.ready ? 1 : b.grow || 0, up = (x, z) => land.ground(b.x + x / T, b.y + z / T) - g0, seed = numberOf(b.id), kind = cropOf(seed);
    const free = (x, z) => [[0, 0], [0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]].every(([i, j]) => { const [lvl] = land.water(b.x + (x + i) / T, b.y + (z + j) / T); return Number.isNaN(lvl) || lvl <= land.ground(b.x + (x + i) / T, b.y + (z + j) / T) - 0.06; });
    const n = 26, reach = H + 0.42, pos = [], colr = [], uv = [], idx = [], wet = [], edge = [], bed = lin(kind === 'wheat' && gr > 0.3 ? mix3(EARTH, b.ready ? [150, 112, 58] : [92, 92, 48], 0.6 * gr) : shadeOf(EARTH, 0.96)), rim = lin(shadeOf(EARTH, 1.12));
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
      const x = -reach + 2 * reach * i / n, z = -reach + 2 * reach * j / n, in_ = Math.min(reach - Math.abs(x), reach - Math.abs(z)) + 0.16 * Math.sin(x * 2.3 + z * 0.9 + seed) + 0.10 * Math.sin(z * 3.1 - x * 1.7), f = clamp01((in_ - 0.02) / 0.40), s = f * f * (3 - 2 * f);
      pos.push(x, up(x, z) + 0.012 + 0.085 * s, z); edge.push(in_); uv.push(x / 1.11, (z + H) / 1.11); for (let k = 0; k < 3; k++) colr.push(rim[k] + (bed[k] - rim[k]) * s); wet.push(!free(x, z));
    }
    for (let k = 0; k < wet.length; k++) if (wet[k]) for (let q = 0; q < wet.length; q++) edge[q] = Math.min(edge[q], Math.hypot(pos[3 * q] - pos[3 * k], pos[3 * q + 2] - pos[3 * k + 2]) - 0.36);      // (and it thins out towards the water)
    if (!b.done) for (let q = 0; q < wet.length; q++) edge[q] = Math.min(edge[q], (till + 0.02) * 2 * reach - reach - pos[3 * q]);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; if ((!b.done && i / n > till + 0.02) || wet[a] || wet[a + 1] || wet[a + n + 1] || wet[a + n + 2]) continue; idx.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); }
    if (idx.length) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aEdge', new THREE.Float32BufferAttribute(edge, 1)); g.setIndex(idx); g.computeVertexNormals();
      const mesh = new THREE.Mesh(g, tilled); mesh.receiveShadow = true; out.add(mesh);
    }
    const K = kit(e);
    if (!b.done) marked(K, 0.46 * T, 0.46 * T, b, e);
    if (b.done && gr > 0.12) {
      const q = growing({kind, gr, ripe: !!b.ready, seed, half: H - 0.16, ground: up, free: (x, z) => free(x, z)});
      if (q.cards) { const m = new THREE.Mesh(q.cards, stalkM); m.castShadow = m.receiveShadow = true; m.customDepthMaterial = stalkShade; m.frustumCulled = true; m.geometry.computeBoundingSphere(); m.geometry.boundingSphere.radius += 0.5; out.add(m); }
      if (q.parts.length) out.add(meshOf(q.parts, solid, true));
      if (kind !== 'pumpkin' && kind !== 'sunflower' && seed % 3 === 1 && gr > 0.3) scarecrow(K, 0.9, up(0.9, -0.7), -0.7, (seed % 7) * 0.9, seed);
    }
    if (K.solid.length) out.add(meshOf(K.solid, solid, true, up));
    return out;
  }
  /* A coat on a cross of poles, a sack of straw for a head and a hat on it: against the birds. */
  function scarecrow(K, x, y, z, turn, seed) {
    const coat = [[122, 74, 52], [84, 98, 116], [132, 112, 66], [98, 84, 92]][seed % 4], straw = [214, 180, 104], pole = [116, 86, 54];
    K.within(at(x, y, z, turn), () => {
      K.bar([0, -0.3, 0], [0.03, 1.95, 0], 0.075, pole); K.bar([-0.78, 1.42, 0], [0.80, 1.50, 0.02], 0.055, pole);
      K.put(new THREE.CylinderGeometry(0.17, 0.30, 0.86, 9, 2, true).scale(1, 1, 0.66), at(0.02, 1.10, 0), as(MADE.cloth, coat)); K.put(new THREE.CylinderGeometry(0.12, 0.17, 0.10, 9, 1, true).scale(1, 1, 0.66), at(0.02, 1.57, 0), as(MADE.cloth, coat));
      for (const s of [-1, 1]) { K.put(new THREE.CylinderGeometry(0.075, 0.125, 0.60, 8, 1, true).rotateZ(s * (Math.PI / 2 - 0.06)), at(s * 0.40, 1.44, 0), as(MADE.cloth, shadeOf(coat, 0.92))); for (let i = 0; i < 6; i++) K.bar([s * 0.68, 1.45, 0], [s * (0.80 + 0.03 * (i % 3)), 1.40 - 0.05 * Math.cos(i), 0.07 * Math.sin(i * 1.4)], 0.014, straw); }
      for (let i = 0; i < 9; i++) K.bar([0.02 + 0.2 * Math.sin(i * 0.7), 0.70, 0.13 * Math.cos(i * 0.7)], [0.02 + 0.27 * Math.sin(i * 0.7 + 0.2), 0.50 + 0.04 * (i % 3), 0.18 * Math.cos(i * 0.7 + 0.2)], 0.015, straw);
      K.ball(0.17, [206, 178, 128], 0.02, 1.78, 0, 1.1, 1); K.bar([-0.12, 1.63, 0.02], [0.15, 1.65, 0.02], 0.05, [142, 60, 46]);
      for (const s of [-1, 1]) K.ball(0.022, [44, 34, 28], 0.02 + s * 0.06, 1.81, 0.155, 1, 1); K.bar([-0.04, 1.71, 0.16], [0.09, 1.72, 0.155], 0.014, [92, 52, 40]);
      K.cyl(0.34, 0.35, 0.03, [150, 118, 62], 0.02, 1.90, 0, 12); K.cone(0.19, 0.24, [142, 110, 56], 0.03, 1.92, 0, 12); K.cyl(0.187, 0.19, 0.04, [116, 52, 42], 0.02, 1.925, 0, 12);
    });
  }
  function fieldOf(b, e) {
    if (fine) return fieldFine(b, e);
    const n = 8, s = 0.46, pos = [], colr = [], uv = [], idx = [], wet = [], till = b.done ? 1 : clamp01(b.p / 0.9), gr = b.ready ? 1 : b.grow || 0, g0 = land.ground(b.x, b.y);
    const inWater = (x, y) => { const [lvl] = land.water(x, y); return !Number.isNaN(lvl) && lvl > land.ground(x, y) - 0.06; };      // (a field ends where the water begins: nothing is tilled under a river)
    const tone = b.ready ? [214, 184, 74] : gr > 0 ? [123 - 50 * gr, 90 + 62 * gr, 54 + 10 * gr] : EARTH, l = lin(tone), bare = lin(EARTH), out = new THREE.Group();
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
      const x = b.x - s + 2 * s * i / n, y = b.y - s + 2 * s * j / n, cc = i / n <= till ? l : bare;
      pos.push((x - b.x) * T, land.ground(x, y) + 0.07 - g0, (y - b.y) * T); uv.push(i / n, j / n); colr.push(cc[0], cc[1], cc[2]); wet.push(inWater(x, y));
    }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const a = j * (n + 1) + i;
      if ((!b.done && (i + 1) / n > till + 0.01) || wet[a] || wet[a + 1] || wet[a + n + 1] || wet[a + n + 2]) continue;
      idx.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2);
    }
    if (idx.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx); g.computeVertexNormals();
      const mesh = new THREE.Mesh(g, soil); mesh.receiveShadow = true; out.add(mesh);
    }
    const K = kit(e);
    if (!b.done) marked(K, s * T, s * T, b, e);
    if (b.done && gr > 0.2) {             // what stands on it: rows of green, tall and gold when it is ripe
      const tall = 0.3 + 0.8 * gr;
      for (let r = 0; r < 6; r++) for (let i = 0; i < 9; i++) { const x = b.x - s + 0.05 + i * (2 * s - 0.1) / 8, y = b.y - s + (r + 0.5) * 2 * s / 6; if (inWater(x, y) || inWater(x + 0.06, y) || inWater(x - 0.06, y)) continue; K.put(new THREE.ConeGeometry(0.15, tall, 4).translate(0, tall / 2, 0), at((x - b.x) * T, land.ground(x, y) - g0, (y - b.y) * T, i + r), b.ready ? [228, 198, 88] : [84, 152, 68]); }
    }
    if (K.solid.length) out.add(meshOf(K.solid, solid, false));
    return out;
  }
  /* What is known of a building just now, for whatever shapes it. */
  function contextOf(b, env, homes, turn) {
    const waiting = !b.done && Object.keys(b.need || {}).length > 0, k = b.done ? 1 : waiting ? 0 : Math.max(0.04, b.p || 0), laws = env.laws || {}, parts = env.parts || {[env.season || 'summer']: 1};
    const age = b.done ? Math.max(0, (env.t - (b.stands == null ? b.since || 0 : b.stands)) / W.day) : 0, paint = PAINT[laws.doors];
    const scorch = b.scorched != null ? clamp(1 - (env.t - b.scorched) / (4 * W.day)) : 0, ca = Math.cos(turn), sa = Math.sin(turn);
    const gAt = (x, z) => land.ground(b.x + (x * ca + z * sa) / T, b.y + (-x * sa + z * ca) / T);
    const [a0, c0] = SIZE[b.kind] || [2.5, 2.5], corners = [[-a0, -c0], [a0, -c0], [-a0, c0], [a0, c0], [0, 0]].map(([x, z]) => gAt(x, z)), low = Math.min(...corners), high = Math.max(...corners);
    const floor = OPEN.has(b.kind) || b.kind === 'field' ? gAt(0, 0) : high + 0.25;
    let water = null;
    if (b.kind === 'jetty') {
      const [dx, dy] = [[1, 0], [0, 1], [-1, 0], [0, -1]].find(([x, y]) => land.wetTile(b.x + x, b.y + y)) || [0, 1], lvl = land.water(b.x + dx, b.y + dy)[0];
      water = [dx, dy, (Number.isNaN(lvl) ? floor - 0.6 : lvl) - floor];
    }
    return {k, waiting, G: !b.done ? k : (b.level || 1) + (b.up && !Object.keys(b.up.need || {}).length ? b.up.p : 0), age, n: numberOf(b.id), look, roofs: world.roofs, walls: world.walls, door: paint ? paint[0] : null, trim: paint ? paint[1] : null, laws,
      season: env.season || 'summer', green: (parts.spring || 0) + (parts.summer || 0) > 0.4, autumn: (parts.autumn || 0) > 0.5, winter: (parts.winter || 0) > 0.5, more: (parts.autumn || 0) + (parts.winter || 0) > 0.5, white: (env.snow || 0) > 0.15, snowy: (env.snow || 0) > 0.35,
      home: homes[b.id] || {trade: '', child: false}, hue: b.hue, burnt: Math.max(scorch, b.burnt || 0), fine, T, floor, low, turn, water, cost: b.cost || ((W.buildings || {})[b.kind] || {}).cost || {},
      ground: (x, z) => gAt(x, z) - floor,
      level: (x, z) => { const [lvl] = land.water(b.x + (x * ca + z * sa) / T, b.y + (-x * sa + z * ca) / T); return Number.isNaN(lvl) ? -Infinity : lvl - floor; },      // (the water there, against its floor; none: far below)
      deckAt: (x, y) => { const lvl = land.water(x, y)[0]; return (Number.isNaN(lvl) ? land.ground(x, y) : lvl) + land.deck - floor; }};
  }
  /* A building's shape, as it is just now. */
  function shapeOf(b, e) {
    if (e.open) e.open.room = null;
    const K = kit(e), [a0, c0, t0] = SIZE[b.kind] || [2.5, 2.5, 3], says = {scaffold: false, footing: 0, steps: 0};
    let [a, c, tall, moving] = e.k <= 0 ? [a0, c0, 1.3, null] : (KINDS[b.kind] || KINDS.shelter)(K, b, e);
    const planned = tall;
    if (e.k > 0 && (!b.done || b.up) && !GREAT.has(b.kind)) tall = Math.min(planned, Math.max(1.3, topOf(K.solid)));      // (a site, a house that is being raised: as high as it stands by now)
    if (!b.done) { if (b.kind === 'bridge') marked(K, 1.6, 1.6, b, e); else marked(K, a0 + 0.4, c0 + 0.4, b, e); }
    if (e.k > 0) {
      const going = !b.done || (b.up && !b.mend);
      if (going && SCAFFOLDED.has(b.kind)) { scaffold(K, a, c, GREAT.has(b.kind) ? Math.max(1.6, Math.min(t0, planned + 2.2)) : b.done ? planned * 0.8 : Math.max(1.6, planned * 0.62)); says.scaffold = true; }
      wear(K, b, e, a, c, planned); patina(K, b, e, a, c);
      if (b.done && !b.up && e.laws.flowers && (b.kind === 'shelter' || b.kind === 'house')) for (const [side, a2, c2, u, y, w] of K.wins) K.flowerBox(side, a2, c2, u, y, w, e, b.x + b.y + Math.round(u * 10));
      if (b.mend) {                                               // the flood has damaged it: planks lie ready, and a rope with a red rag says to keep off
        const x = -a - 0.3, z = c + 0.9, g = e.ground(x, z); K.box(2.2, 0.08, 0.3, PLANK, x, g, z, 0.2); K.box(2.2, 0.08, 0.3, [150, 116, 76], x + 0.15, g + 0.08, z + 0.1, 0.32);
        const p0 = [a + 0.5, e.ground(a + 0.5, c + 0.6), c + 0.6], p1 = [a + 0.5, e.ground(a + 0.5, -c - 0.6), -c - 0.6];
        K.cyl(0.04, 0.05, 1.1, [122, 90, 58], p0[0], p0[1], p0[2], 5); K.cyl(0.04, 0.05, 1.1, [122, 90, 58], p1[0], p1[1], p1[2], 5); K.bar([p0[0], p0[1] + 0.95, p0[2]], [p1[0], p1[1] + 0.95, p1[2]], 0.03, [216, 207, 182]); K.box(0.04, 0.3, 0.22, [201, 69, 47], a + 0.5, (p0[1] + p1[1]) / 2 + 0.62, 0);
      }
      if (!OPEN.has(b.kind)) { K.box(2 * a + 0.3, e.floor - e.low + 0.7, 2 * c + 0.3, as(BLOCKS, DARKSTONE), 0, -(e.floor - e.low + 0.7) - 0.01, 0); says.footing = Math.round((e.floor - e.low) * 100) / 100; }      // its footing: stone that takes up the slope under it
    }
    if (e.open && e.k > 0) { e.open.room = furnish(K, b, e, a, c); K.finish(); }      // looked into: its room, and the walls in the way a knee high
    if (e.burnt > 0.05 && e.k > 0 && WALLED.has(b.kind)) {        // soot where a fire licked up its walls
      const black = mix3(K.tone, SOOT, 0.45 + 0.35 * e.burnt), up = Math.min(planned * 0.36, 1.7);
      [['s', -0.5, 1], ['s', 0.6, 0.7], ['e', 0.2, 0.95], ['w', -0.45, 0.8], ['n', 0.3, 0.9], ['e', -0.6, 0.6]].forEach(([side, f, hf], i) => K.onto(side, a, c, f * (side === 's' || side === 'n' ? a : c), up * hf, 0.02, rough(new THREE.IcosahedronGeometry(0.38 + 0.1 * ((e.n >>> i) % 3), 1), 0.32, i + 1).scale(1, 1.5, 0.05), black));
    }
    if (e.burnt > 0.05) for (const p of K.solid) {                // and it is darker all over
      const c0_ = p[2], kind = c0_ && c0_.kind, by = e.burnt, m = p[1] ? p[1].elements : null, patch = clamp((Math.sin((m ? m[12] : 0) * 1.7 + (m ? m[13] : 0) * 2.3) + 1.4) * 0.5);
      const sooty = typeof c0_ === 'function' ? (x, y, z) => mix3(c0_(x, y, z), SOOT, by * 0.6 * clamp((Math.sin(x * 1.7 + y * 2.3) + Math.sin(z * 1.9 - y * 1.3) + 1.2) * 0.45)) : mix3(c0_ || [255, 255, 255], SOOT, by * 0.5 * patch);
      if (kind) sooty.kind = kind;
      p[2] = sooty;
    }
    return {K, a, c, tall, moving, says, room: e.open ? e.open.room : null};
  }
  /* Which of a building's walls stand between it and the camera (eye: [x, y, z] in metres), by its own sides. */
  function cutFrom(b, turn, eye, was) {
    const dx = eye[0] - b.x * T, dz = eye[2] - b.y * T, len = Math.hypot(dx, dz) || 1, ca = Math.cos(turn), sa = Math.sin(turn);
    const lx = (dx * ca - dz * sa) / len, lz = (dx * sa + dz * ca) / len, k = 0.34, keep = 0.22;      // (the camera in the building's own measure; a wall that was cut stays cut a little longer)
    const side = (v, s) => v > (was && was[s] ? keep : k);
    return {s: side(lz, 's'), n: side(-lz, 'n'), e: side(lx, 'e'), w: side(-lx, 'w')};
  }
  /* Every building of the moment set into the picture. env: {t (the world's tick), laws, season, parts (how much of
     each season it is, where one is turning into the next), snow, lit (ids where someone is up, or at work), dark (0
     by day to 1 at night), time (seconds, for what moves), wind, pop(b) (how large it is drawn just now: a new one
     pops up, a finished one bounces once)}. cur.bots says who lives where. */
  function sync(cur, env) {
    const seen = new Set(), homes = {}, laws = env.laws || {};
    // the building that is looked into: it opens as its roof fades away, and closes as it comes back
    const want = env.open && cur.buildings.find(b => b.id === env.open.id && roomy(b)) ? env.open : null, dt = Math.min(0.25, Math.max(0, (env.time || 0) - inside.at));
    inside.at = env.time || 0;
    if (inside.id && (!want || want.id !== inside.id)) { inside.fade = Math.min(1, inside.fade + dt / 0.45); if (inside.fade >= 1) { inside.id = null; inside.cut = null; } }
    else if (!inside.id && want) { inside.id = want.id; inside.fade = 1; inside.cut = null; }
    if (inside.id && want && want.id === inside.id) inside.fade = Math.max(0, inside.fade - dt / 0.45);
    if (want && want.id === inside.id) { inside.storey = want.storey || 0; inside.walk = !!want.walk; }
    if (!inside.id) inside.walk = false;
    topM.opacity = inside.walk ? 1 : inside.fade; topM.depthWrite = inside.walk || inside.fade > 0.98;
    for (const k of Object.keys(rooms)) if (k !== inside.id) delete rooms[k];
    for (const p of cur.bots || []) if (p.home) { const h = homes[p.home] || (homes[p.home] = {trade: '', child: false, all: []}); h.all.push(p); if (p.stage === 'child') h.child = true; }
    counts.buildings = counts.fields = counts.lit = counts.sites = counts.moving = counts.lanterns = counts.panes = counts.scaffolds = counts.footings = 0;
    for (const k of Object.keys(wear_)) delete wear_[k];
    for (const k of Object.keys(patina_)) delete patina_[k];
    for (const k of Object.keys(made)) delete made[k];
    flameM.color.setRGB(1, 0.5 + 0.1 * Math.sin(env.time * 9) + 0.05 * Math.sin(env.time * 23), 0.16);
    for (const b of cur.buildings) {
      seen.add(b.id);
      const turn = b.kind === 'jetty' || b.kind === 'bridge' || b.kind === 'field' ? 0 : facing(b), home = homes[b.id];
      if (home && !home.set) { const known = b.kind === 'house' ? home.all.filter(x => (b.owners || []).includes(x.id)).concat(home.all) : home.all; home.trade = (known.find(x => x.trade) || {}).trade || ''; home.set = true; }
      const e = contextOf(b, env, homes, turn);
      if (b.id === inside.id && env.eye) { inside.cut = inside.walk ? {s: false, n: false, e: false, w: false} : cutFrom(b, turn, env.eye, inside.cut); e.open = {cut: inside.cut, storey: storeys(b) > 1 && !inside.walk ? inside.storey : 0, walk: inside.walk}; }
      const ageStep = e.age < 16 ? Math.floor(e.age) : 16 + Math.floor((Math.min(e.age, 61) - 16) / 3), got = r => Math.min(5, Math.ceil(Math.max(0, (e.cost[r] || 0) - ((b.need || {})[r] || 0)) / 3));
      const sig = [b.kind, b.done ? 1 : 0, b.level || 0, Math.round(e.k * 14), Math.round(e.G * 14), b.up ? Math.round(b.up.p * 12) : -1, ageStep, Math.round(e.burnt * 4), laws.doors || '', laws.lanterns ? 1 : 0, laws.flowers ? 1 : 0, laws.flag || '',
        b.kind === 'store' ? Math.min(4, Math.ceil(Object.values(b.goods || {}).reduce((s, v) => s + v, 0) / 30)) : b.kind === 'orchard' ? +(((b.goods || {}).food || 0) > 0) : 0, e.season, +e.green, +e.autumn, +e.winter, +e.more, +e.white, +e.snowy, e.home.trade, +e.home.child,
        b.mend ? 1 : 0, b.done ? 0 : got('wood') * 6 + got('stone'), (b.span || []).length, b.ready ? 1 : 0, Math.round((b.grow || 0) * 6), b.kind === 'field' ? Math.round((b.p || 0) * 9) : 0, turn,
        e.open ? 'open:' + ['s', 'n', 'e', 'w'].filter(s => e.open.cut[s]).join('') + e.open.storey + (e.open.walk ? 'w' : '') + (b.kind === 'store' ? JSON.stringify(b.goods || {}) : '') : ''].join();
      let it = built.get(b.id);
      if (!it || it.sig !== sig) {
        if (it) { group.remove(it.group); drop(it.group); }
        const g = new THREE.Group(); g.userData.id = b.id;
        it = {group: g, sig, panes: null, lamps: null, fires: null, moving: null, smoke: [], wore: [], got: [], dull: false, nightLit: false, top: 0, says: {scaffold: false, footing: 0}};
        if (b.kind === 'field') { g.add(fieldOf(b, e)); g.position.set(b.x * T, land.ground(b.x, b.y), b.y * T); sizes.set(b.id, SIZE.field); }
        else {
          const s = shapeOf(b, e), K = s.K;
          if (K.solid.length) g.add(meshOf(K.solid, solid, true, e.ground));
          if (K.cloths.length) g.add(clothOf(K.cloths));
          if (K.inner.length) g.add(meshOf(K.inner, solid, true));
          if (K.top.length) { it.roof = meshOf(K.top, topM, !!(e.open && e.open.walk), e.ground); g.add(it.roof); }      // (no shadow from a roof that is fading away: the room is in the light; one that stays, over whoever walks in, casts its shadow)
          it.room = s.room;
          if (K.leaves.length) { const t = new THREE.Mesh(plantUp(K.leaves), yardM); t.castShadow = t.receiveShadow = true; t.customDepthMaterial = yardShade; g.add(t); }
          if (K.glass.length) { it.panes = meshOf(K.glass, paneM, false, e.ground, fine); g.add(it.panes); }
          if (K.lamp.length) { it.lamps = meshOf(K.lamp, lampOff); g.add(it.lamps); }
          if (K.fire.length) { it.fires = meshOf(K.fire, flameM); g.add(it.fires); }
          if (s.moving && s.moving.sails) { it.moving = new THREE.Mesh(s.moving.cloth ? sailG : sparG, solid); it.moving.position.set(...s.moving.sails); it.moving.scale.setScalar(s.moving.grow); it.moving.rotation.z = 0.6; it.moving.castShadow = true; it.sails = s.moving.turns; g.add(it.moving); }
          if (s.moving && s.moving.beam) { it.moving = new THREE.Mesh(beamG, beamM); it.moving.position.set(...s.moving.beam); it.beam = true; it.moving.renderOrder = 8; g.add(it.moving); }
          g.position.set(b.x * T, e.floor, b.y * T); g.rotation.y = turn;
          const ca = Math.cos(turn), sa = Math.sin(turn);
          it.flames = K.flames.map(([x, y, z, size]) => [b.x * T + x * ca + z * sa, e.floor + y, b.y * T - x * sa + z * ca, size]);
          it.smoke = K.smoke.map(([x, y, z, much, tone, when]) => [b.x * T + x * ca + z * sa, e.floor + y, b.y * T - x * sa + z * ca, much, tone, when]);
          it.wore = K.wore; it.got = K.got; it.dull = !!K.dull; it.nightLit = !!K.nightLit; it.top = s.tall + e.floor; it.says = s.says; it.turn = turn;
          it.posts = K.posts.map(([x, z, r]) => [b.x + (x * ca + z * sa) / T, b.y + (-x * sa + z * ca) / T, r]);
          it.foot = {a: s.a, c: s.c, floor: e.floor, stand: s.room && s.room.stand || null, doors: K.doors.map(d => {      // (0.6) its walls and its doors, for whoever walks: in its own measure (x to its right, z to its front)
            const [x, z, nx, nz] = d.side === 's' ? [d.u, d.c, 0, 1] : d.side === 'n' ? [-d.u, -d.c, 0, -1] : d.side === 'e' ? [d.a, -d.u, 1, 0] : [-d.a, d.u, -1, 0];
            return {side: d.side, x, z, nx, nz, w: d.w, h: d.h, a: d.a, c: d.c};
          })};
          it.says.door = K.painted || null; it.says.flag = K.flies || null; it.says.lamps = K.lamp.length;
          sizes.set(b.id, [s.a, s.c, s.tall + Math.max(0, e.floor - land.ground(b.x, b.y))]);
        }
        group.add(g); built.set(b.id, it);
      }
      if (b.kind === 'field') counts.fields++; else { counts.buildings++; if (!b.done) counts.sites++; }
      if (it.roof) it.roof.visible = inside.walk || inside.fade > 0.02;
      if (it.sails) it.moving.visible = b.id !== inside.id || inside.walk || inside.fade > 0.05;      // (a mill's sails go with its roof while it is looked into)
      if (b.id === inside.id && it.room) {                        // where people go in its room, in the land's own measure (tiles, metres), as it stands just now
        const ca = Math.cos(it.turn || 0), sa = Math.sin(it.turn || 0), y0 = it.group.position.y, lies = p => (p ? [b.x * T + p[0] * ca + p[2] * sa, y0 + p[1], b.y * T - p[0] * sa + p[2] * ca] : null);
        rooms[b.id] = {spots: it.room.spots.map(p => ({...p, x: b.x + (p.x * ca + p.z * sa) / T, y: b.y + (-p.x * sa + p.z * ca) / T, up: y0 + p.y, head: (p.head || 0) + (it.turn || 0)})),
          hearth: lies(it.room.hearth), candle: lies(it.room.candle), open: inside.walk ? 1 : 1 - inside.fade, kind: b.kind, floor: y0};
      }
      if (it.wore.length) wear_[b.id] = it.wore;
      if (it.got.length) patina_[b.id] = it.got;
      if (it.says.scaffold) counts.scaffolds++;
      if (it.says.footing > 0.3) counts.footings++;
      made[b.id] = {tall: Math.round(tallOf(b) * 10) / 10, turn: Math.round((it.turn || 0) * 100) / 100, footing: it.says.footing, scaffold: it.says.scaffold, smoke: it.smoke.length, moves: it.beam ? 'beam' : it.sails ? 'sails' : it.moving ? 'still' : '',
        door: it.says.door || null, flag: it.says.flag || null, lamps: it.says.lamps || 0};
      const s = env.pop ? env.pop(b) : 1; if (it.group.scale.x !== s) it.group.scale.setScalar(s);
      if (it.panes) { const on = b.done && ((env.dark > 0.3 && env.lit && env.lit[b.id]) || (it.nightLit && env.dark > 0.5)); it.panes.material = on ? (it.dull ? fieryM : paneLit) : it.dull ? dullM : paneM; counts.panes++; if (on) counts.lit++; }
      if (it.lamps) { it.lamps.material = env.dark > 0.5 ? litM : lampOff; counts.lanterns++; }
      if (it.moving) { counts.moving++; if (it.beam) { it.moving.visible = env.dark > 0.5; it.moving.rotation.y = env.time * 0.55; } else if (it.sails) it.moving.rotation.z = env.time * (0.3 + 1.2 * (env.wind || 0)); }
    }
    const r = inside.id && rooms[inside.id], fire = r && r.hearth && (env.dark > 0.25 || env.cold), candle = r && !r.hearth && r.candle && env.dark > 0.25;      // the room's fire lights it, of an evening and in the cold; where there is none, a candle
    hearth.intensity = fire || candle ? (candle ? 11 : env.dark > 0.25 ? 26 : 9) * r.open * (0.92 + 0.08 * Math.sin(env.time * 7.3) + 0.04 * Math.sin(env.time * 17)) : 0;
    if (fire) hearth.position.set(r.hearth[0], r.hearth[1] + 0.45, r.hearth[2]); else if (candle) hearth.position.set(...r.candle);
    counts.open = r ? 1 : 0; counts.hearth = Math.round(hearth.intensity * 10) / 10;
    counts.decks = cur.buildings.reduce((s, b) => s + (b.kind === 'bridge' ? (b.span || []).length : 0), 0);
    for (const [k, d] of land.decks) if (d.by === 'bridge') land.decks.delete(k);
    for (const b of cur.buildings) if (b.kind === 'bridge' && b.span) {      // where a bridge's planks lie, whoever crosses walks on them
      const n = b.span.length, laid = b.done ? n : Object.keys(b.need || {}).length ? 0 : Math.max(0.04, b.p || 0) * n;
      b.span.forEach(([x, y], i) => { if (laid - i >= 1) { const lvl = land.water(x, y)[0]; land.decks.set(x + ',' + y, {top: (Number.isNaN(lvl) ? land.ground(x, y) : lvl) + land.deck, by: 'bridge'}); } });
    }
    for (const [id, it] of built) if (!seen.has(id)) { group.remove(it.group); drop(it.group); built.delete(id); sizes.delete(id); turned.delete(id); }
  }
  /* Where smoke and steam rise just now: [[x, y, z (metres), how much, how light it is]]. A brick house's chimney
     and a workplace's smoke all day; a stovepipe while someone is up inside of an evening, or in winter; the tavern's
     from dusk on; a workplace's the more while someone works there; and whatever burns. */
  const flames = () => { const out = []; for (const it of built.values()) if (it.flames) out.push(...it.flames); return out; };      // (the small fires that burn before houses: fire.js)
  function smokes(cur, env) {
    const out = [];
    for (const b of cur.buildings) {
      const it = built.get(b.id);
      if (!it) continue;
      if (b.fire) out.push([b.x * T, it.top + 0.3, b.y * T, 1.6 + 1.6 * b.fire, 0.3]);
      if (!b.done || b.up) continue;
      const on = env.lit && env.lit[b.id];
      for (const [x, y, z, much, tone, when] of it.smoke) {
        if (when === 'home' && !((on && env.dark > 0.3) || env.cold)) continue;
        if (when === 'night' && env.dark < 0.2) continue;
        out.push([x, y, z, when === 'work' ? (on ? much * 1.2 : much * 0.6) : much, tone]);
      }
    }
    for (const s of placeSmoke) out.push(s);
    counts.smoke = out.length;
    return out;
  }

  // -- the town's wall, tile by tile, following the land
  let wallSig = '', stoneSig = '', stoneMesh = null, placeSig = '', placeMesh = null, placeSmoke = [], pools = [], taleSig = '', feastSig = '';
  const wallParts = [], taleParts = [], feastParts = [];
  const world0 = {ground: () => 0, fine};
  const clear = list => { for (const m of list) { group.remove(m); m.geometry.dispose(); } list.length = 0; };
  /* wall: {box, closed, hue, parts: [{kind: 'wall' | 'gate' | 'tower', tiles, along, done}]}; rising: which parts are
     being built just now (index -> [how far, what is missing]). A stretch stands with its battlements, a gate as two
     stout posts with an arch over the way and its leaves standing open, a tower with a watch light and a flag. */
  function wallOfTown(wall, rising, env = {}) {
    const flag = (env.laws && FLAG[env.laws.flag]) || null;
    const sig = wall ? JSON.stringify([wall.parts.map(p => [p.kind, p.done, p.tiles.length]), [...rising].map(([i, p]) => [i, Math.round(p[0] * 10)]), flag, env.white ? 1 : 0]) : '';
    if (wallParts.lamps) wallParts.lamps.material = env.dark > 0.5 ? litM : dullM;
    if (sig === wallSig) return;
    wallSig = sig; clear(wallParts); wallParts.lamps = null;
    counts.wall = counts.corners = 0;
    if (!wall) return;
    const K = kit(world0), tint = wall.hue != null ? hsl(wall.hue, 0.07, 0.66) : STONE, stone = as(BLOCKS, tint), dark = as(BLOCKS, shadeOf(tint, 0.86));
    // The wall as the chain of its tiles, in the order it runs round the town (the town on its left hand). Each tile
    // knows the one before it and the one after it, where they touch: a stretch runs from neighbour to neighbour,
    // and where the wall turns a corner its two halves meet at a post. A tower and a gate reach out to the tiles beside
    // them. (A piece is made looking along its own x and turned so that x runs the way the wall runs: its outer
    // side, where the battlements stand, is then its +z.)
    const chain = [];
    wall.parts.forEach((p, i) => p.tiles.forEach(([x, y]) => chain.push({x, y, p, i})));
    const touch = (a, b) => (a !== b && Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1 ? [b.x - a.x, b.y - a.y] : null);
    const turned = d => Math.atan2(-d[1], d[0]);
    const stretch = (x0, x1, k) => {                              // a length of wall, with its battlements once it stands
      const H = 3.4 * k, len = x1 - x0, mid = (x0 + x1) / 2;
      K.box(len, H + 3.5, 1.4, stone, mid, -3.5, 0);            // (well down into the ground: on a slope no gap shows under it)
      if (k >= 1) { for (let m = x0 + 0.6; m < x1 - 0.3; m += 1.7) K.box(0.8, 0.6, 0.45, stone, m, 3.4, 0.47); K.box(len, 0.08, 0.95, dark, mid, 3.4, -0.22); if (env.white) K.box(len - 0.1, 0.06, 0.9, SNOW, mid, 3.48, -0.22); }
    };
    chain.forEach((c, n) => {
      const p = c.p, going = rising.get(c.i), k = p.done ? 1 : going ? Math.max(0.1, going[0]) : 0, {x, y} = c, g = land.ground(x, y);
      const din = touch(chain[(n - 1 + chain.length) % chain.length], c), dout = touch(c, chain[(n + 1) % chain.length]);
      const run = dout || din || [1, 0], bend = !!(din && dout && (din[0] !== dout[0] || din[1] !== dout[1]));
      const before = fn => K.within(at(x * T, g, y * T, turned(din || run)), fn), after = fn => K.within(at(x * T, g, y * T, turned(run)), fn);      // (looking the way the wall comes in, and the way it goes on)
      if (!k) {                                                   // marked out: stakes and a string along the line; where work has begun, the first stones lie ready
        // (a stake on every tile, and the string from stake to stake: up hill and down with them, and nowhere through the ground)
        K.cyl(0.045, 0.06, 1.0, [122, 90, 58], x * T, g - 0.15, y * T, 5);
        const string = ([dx, dy], far) => { const to = [x + dx * far, y + dy * far], hi = (far === 1 ? land.ground(...to) : Math.max(g, land.ground(...to))) + 0.7, mx = (x + to[0]) / 2, my = (y + to[1]) / 2, my0 = Math.max(land.ground(mx, my) + 0.3, (g + 0.7 + hi) / 2 - 0.16); K.bar([x * T, g + 0.7, y * T], [mx * T, my0, my * T], 0.02, WHITE); K.bar([mx * T, my0, my * T], [to[0] * T, hi, to[1] * T], 0.02, WHITE); };
        const stands = c2 => c2.p.done || rising.has(c2.i);
        if (dout) string(dout, stands(chain[(n + 1) % chain.length]) ? 0.5 : 1);
        if (din && stands(chain[(n - 1 + chain.length) % chain.length])) string([-din[0], -din[1]], 0.5);
        if (going) after(() => [[0.8, 1.4], [-1.0, 1.8], [0.2, 2.2]].forEach(([sx, sz], q) => K.rock(0.3, [150, 147, 139], sx, 0.12, sz, 0.75, q + 1)));
        return;
      }
      counts.wall++;
      if (bend) counts.corners++;
      if (p.kind === 'tower') {
        const H = 6.4 * k;
        if (din) before(() => stretch(-T / 2 - 0.05, -1.7, k));    // the wall runs up to it from either side
        if (dout) after(() => stretch(1.7, T / 2 + 0.05, k));
        after(() => {
          K.box(3.6, H + 3.5, 3.6, dark, 0, -3.5, 0);
          if (k > 0.5) for (const s of ['s', 'n', 'e', 'w']) K.on(s, 1.8, 1.8, 0, H * 0.45, 0.3, 1.0, 'lamp', 0.05);      // arrow slits: a watch light in them by night
          if (k >= 1) {
            K.box(4.1, 0.45, 4.1, stone, 0, H, 0); for (const [mx, mz] of [[-1.7, -1.7], [1.7, -1.7], [-1.7, 1.7], [1.7, 1.7], [0, -1.7], [0, 1.7], [-1.7, 0], [1.7, 0]]) K.box(0.7, 0.75, 0.7, stone, mx, H + 0.45, mz);
            K.cyl(0.06, 0.07, 3.4, [107, 74, 43], 0, H + 0.45, 0, 5); K.flag(0, H + 3.78, 0, 1.4, 0.85, flag || hsl(wall.hue == null ? 40 : wall.hue, 0.68, 0.56));
            if (env.white) K.box(3.9, 0.06, 3.9, SNOW, 0, H + 0.45, 0);
          } else scaffold(K, 1.8, 1.8, H + 0.8);
        });
      } else if (p.kind === 'gate') {                             // two stout posts, an arch over the way, the leaves of the gate standing open
        const H = 4.8 * k;
        if (bend) before(() => stretch(-T / 2 - 0.05, -1.05, k));  // (a gate where the wall turns: the wall comes up to its side)
        after(() => {
          for (const s of [-1, 1]) K.box(1.5, H + 3.5, 2.1, dark, s * 3.25, -3.5, 0);
          if (k >= 0.75) {
            K.box(T + 0.06, 1.29, 2.22, stone, 0, 3.55, 0);
            if (k >= 1) {
              for (let m = -3.4; m <= 3.4; m += 1.7) for (const s of [-1, 1]) K.box(0.75, 0.65, 0.45, stone, m, 4.8, s * 0.82);
              for (const s of [-1, 1]) K.box(2.4, 3.4, 0.16, as(BOARDS, [122, 86, 54]), s * 1.75, 0, 1.9, s * 1.25);
              K.on('s', 4, 1.05, -3.25, 2.4, 0.24, 0.34, 'lamp', 0.24, 0.1); K.on('s', 4, 1.05, -3.25, 2.74, 0.05, 0.05, IRON, 0.3);      // a lantern at the gate
            }
          }
          if (k < 1) scaffold(K, 4.1, 1.2, H + 0.8);
        });
      } else if (bend) {                                          // the wall turns a corner: its two halves, and a post where they meet
        const H = 3.4 * k;
        before(() => stretch(-T / 2 - 0.05, -0.6, k));
        after(() => {
          stretch(0.6, T / 2 + 0.05, k);
          K.box(1.8, H + 3.85, 1.8, dark, 0, -3.5, 0);
          if (k >= 1) { K.box(2.05, 0.28, 2.05, stone, 0, H + 0.35, 0); if (env.white) K.box(1.95, 0.06, 1.95, SNOW, 0, H + 0.63, 0); }
          else scaffold(K, 1.3, 1.3, H + 0.8);
        });
      } else after(() => { stretch(-T / 2 - 0.05, T / 2 + 0.05, k); if (k < 1) scaffold(K, T / 2 - 0.2, 0.8, 3.4 * k + 0.8); });      // a straight stretch
    });
    if (K.solid.length) { const m = meshOf(K.solid, solid, true, (x, z) => land.ground(x / T, z / T)); wallParts.push(m); group.add(m); }
    if (K.cloths.length) { const m = clothOf(K.cloths); wallParts.push(m); group.add(m); }
    if (K.lamp.length) { const m = meshOf(K.lamp, env.dark > 0.5 ? litM : dullM); wallParts.push(m); wallParts.lamps = m; group.add(m); }
  }
  /* A stone for each of the dead: [x, y, id, name, hue]. */
  function stonesOf(graves, season) {
    const sig = graves.map(gv => gv[2]).join() + season;
    if (sig === stoneSig) return;
    stoneSig = sig;
    if (stoneMesh) { group.remove(stoneMesh); stoneMesh.geometry.dispose(); stoneMesh = null; }
    counts.graves = graves.length;
    if (!graves.length) return;
    const K = kit(world0), ground = (x, z) => land.ground(x / T, z / T);
    graves.forEach(([x, y, id, , hue]) => {
      const g = land.ground(x, y), n = numberOf(id), turn = 0.07 * ((n % 5) - 2), c = Math.cos(turn), s = Math.sin(turn), X = x * T, Z = y * T;
      const up = (dx, dz) => ground(X + dx * c + dz * s, Z - dx * s + dz * c) - g, back = (px, pz) => [(px - X) * c - (pz - Z) * s, (px - X) * s + (pz - Z) * c];      // (how high the ground lies, seen from the stone; and from the land's measure to the stone's)
      K.within(at(X, g, Z, turn), () => {
        if (fine) { grave(K, n, hue, season, up, back, graves.length > 15); return; }
        K.box(0.62, 0.9, 0.16, [176, 170, 160], 0, -0.1, -0.5); K.put(new THREE.CylinderGeometry(0.31, 0.31, 0.16, 10, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), at(0, 0.8, -0.5), [176, 170, 160]);
        K.box(0.9, 0.12, 1.7, SOIL, 0, 0, 0.45);
        if (season !== 'winter') for (let j = 0; j < 3; j++) K.ball(0.09, BLOOM[(n + j) % 5], -0.2 + j * 0.2, 0.2, -0.2, 1, j);
      });
    });
    stoneMesh = meshOf(K.solid, solid, true, ground); group.add(stoneMesh);
  }
  /* One of them in the full picture (0.9.1): a slab with a sign and lines cut into it, before it a bed of earth with
     stones round it, on it flowers in the colour they wore; in winter a wreath. many: a graveyard with many of them, each a
     little plainer. */
  function grave(K, n, hue, season, up, back, many) {
    const form = n % 3, w = 0.31, h = 0.74, s = new THREE.Shape(), cut = [96, 91, 84], front = -0.437, winter = season === 'winter';
    s.moveTo(-w, -0.35); s.lineTo(-w, h);
    if (form === 0) s.absarc(0, h, w, Math.PI, 0, true);                    // round at its top; pointed; or with shoulders
    else if (form === 1) { s.quadraticCurveTo(-w * 0.86, h + 0.26, 0, h + 0.36); s.quadraticCurveTo(w * 0.86, h + 0.26, w, h); } else { s.lineTo(-w * 0.70, h + 0.02); s.absarc(0, h + 0.06, w * 0.70, Math.PI, 0, true); s.lineTo(w * 0.70, h + 0.02); s.lineTo(w, h); }
    s.lineTo(w, -0.35); s.closePath();
    K.put(new THREE.ExtrudeGeometry(s, {depth: 0.12, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.018, bevelSegments: 2, curveSegments: 12}), at(0, 0, -0.58), as(ROCKY, shadeOf([172, 166, 155], 0.92 + 0.035 * (n % 5))));
    const y0 = 0.76, sign = Math.floor(n / 3) % 3;                          // the sign: a sun, a tree, a star
    if (sign === 0) { K.put(new THREE.TorusGeometry(0.075, 0.0085, 5, 22), at(0, y0, front - 0.003), cut); for (let i = 0; i < 12; i++) { const a = i * 0.5236, r = i % 2 ? 0.150 : 0.130; K.bar([Math.cos(a) * 0.100, y0 + Math.sin(a) * 0.100, front - 0.003], [Math.cos(a) * r, y0 + Math.sin(a) * r, front - 0.003], 0.009, cut); } }
    else if (sign === 1) { K.bar([0, y0 - 0.15, front - 0.003], [0, y0 + 0.12, front - 0.003], 0.012, cut); for (let i = 0; i < 4; i++) for (const k of [-1, 1]) K.bar([0, y0 - 0.07 + i * 0.05, front - 0.003], [k * (0.115 - i * 0.022), y0 - 0.01 + i * 0.05, front - 0.003], 0.009, cut); }
    else for (let i = 0; i < 4; i++) { const a = i * 0.7854, r = i % 2 ? 0.085 : 0.145; K.bar([-Math.cos(a) * r, y0 - Math.sin(a) * r, front - 0.003], [Math.cos(a) * r, y0 + Math.sin(a) * r, front - 0.003], 0.010, cut); }
    for (const [wide, y] of [[0.34, 0.50], [0.27, 0.435], [0.31, 0.37]]) for (let k = 0, x = -wide / 2; x < wide / 2; k++) { const l = Math.min(0.030 + 0.022 * Math.abs(Math.sin(k * 2.7 + y * 40 + n)), wide / 2 - x); K.put(new THREE.PlaneGeometry(l, 0.020), at(x + l / 2, y, front), cut); x += l + 0.012; }
    const W = 0.46, z0 = -0.42, z1 = 1.32, high = (x, z) => 0.13 * Math.sqrt(Math.max(0, 1 - 0.97 * (x / W) ** 2)) * clamp(3.2 * (z1 - z) / (z1 - z0)) - 0.015, nx = 8, nz = 9, pos = [], idx = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = W * (i / nx * 2 - 1), z = z0 + (z1 - z0) * j / nz; pos.push(x, up(x, z) + high(x, z), z); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const p = j * (nx + 1) + i; idx.push(p, p + nx + 1, p + 1, p + 1, p + nx + 1, p + nx + 2); }
    const bed = new THREE.BufferGeometry(); bed.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bed.setIndex(idx); bed.computeVertexNormals(); bed.userData.own = true;
    K.put(bed, null, as(MADE.earth, SOIL, (px, py, pz) => { const [x, z] = back(px, pz); return 1.12 + 2.2 * Math.min(W - Math.abs(x), z1 - z); }));
    for (let i = 0; i < 15; i++) {                                          // the stones round it: down one side, round its foot, up the other
      const t = i / 14 * 4.4, [x, z] = t < 1.75 ? [-W, -0.36 + t * 0.94] : t > 2.65 ? [W, -0.36 + (4.4 - t) * 0.94] : [-W + (t - 1.75) / 0.9 * 2 * W, z1 + 0.05], r = 0.88 + 0.22 * Math.sin(i * 2.3 + n);
      K.put(cobble(n * 5 + i, [0.105 * r, 0.075 * r, 0.085 * r], many ? 0 : 1), at(x, up(x, z) + 0.025, z, i * 1.9), as(ROCKY, shadeOf([158, 151, 140], 0.84 + 0.09 * (i % 4))));
    }
    if (winter) {
      const m = at(0.02, up(0, -0.33) + 0.20, -0.355).multiply(new THREE.Matrix4().makeRotationX(-0.30));
      K.put(rough(new THREE.TorusGeometry(0.112, 0.024, 6, 18), 0.16, n), m, [44, 68, 42]);
      for (let i = 0; i < 48; i += many ? 2 : 1) { const a = i * 0.7854 / 6 + 0.05 * Math.sin(i * 2.7), t = i * 2.399, r = 0.112 + 0.016 * Math.cos(t), o = r + 0.030 * Math.cos(t), d = a + 0.30, y = up(0, -0.33) + 0.20, z = -0.355; K.bar([0.02 + Math.cos(a) * r, y + Math.sin(a) * r, z + 0.018 * Math.sin(t) - 0.29 * Math.sin(a) * r], [0.02 + Math.cos(d) * o, y + Math.sin(d) * o, z + 0.040 * Math.sin(t) - 0.29 * Math.sin(d) * o], 0.011, i % 3 ? [58, 92, 54] : [78, 112, 62]); }      // (twigs of fir)
      for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.4; K.ball(0.016, [178, 44, 40], 0.02 + Math.cos(a) * 0.115, up(0, -0.33) + 0.20 + Math.sin(a) * 0.110, -0.355 + 0.034 - 0.03 * Math.sin(a), 1, i); }
      return;
    }
    const own = hsl(hue || 40, 0.58, 0.66), tones = [own, [250, 246, 240], own, BLOOM[0]];
    for (let i = 0; i < 9; i += many ? 2 : 1) { const x = -0.28 + 0.28 * (i % 3) + 0.05 * Math.sin(i * 2.3 + n), z = -0.14 + 0.44 * Math.floor(i / 3) + 0.10 * Math.sin(i * 1.7 + n); posy(K, x, up(x, z) + high(x, z) - 0.01, z, 0.27 + 0.03 * ((i * 5 + n) % 3), season === 'autumn' && i % 3 ? null : tones[(i + n) % 4], i + n); }
  }
  /* The two trees of the land that have a name of their own: each a tree as the woods' are (trees.js), only that one. */
  function grown(list, season, leaves = []) {
    for (const t of treeParts) { group.remove(t); t.geometry.dispose(); } treeParts.length = 0;
    for (const [kind, x, y, z] of list) {
      const S = kind === 'greattree' ? greatTree() : beeTree(), put = (g, m, tone) => { const t = new THREE.Mesh(g, m); t.position.set(x, y, z); t.castShadow = t.receiveShadow = true; if (m !== solid) { t.customDepthMaterial = leafShade; thinShade(t); } if (m === leafM) { m.color.setRGB(...lin(tone)); } treeParts.push(t); group.add(t); };
      put(S.wood, solid); if (season !== 'winter') put(S.crown, leafM, season === 'autumn' ? [255, 178, 84] : season === 'spring' ? [150, 220, 116] : [116, 186, 92]); else { S.crown.dispose(); put(S.bare, twigM); } if (season !== 'winter') S.bare.dispose();
    }
    if (leaves.length) { const t = new THREE.Mesh(plantUp(leaves), yardM); t.castShadow = t.receiveShadow = true; t.customDepthMaterial = yardShade; treeParts.push(t); group.add(t); }      // (what climbs over a ruin)
  }
  /* The places out on the land that someone has found: [{id, kind, x, y, face}]. */
  function placesOf(places, season) {
    const sig = places.map(p => p.id).join() + season;
    if (sig === placeSig) return;
    placeSig = sig; placeSmoke = []; pools = []; grown([]);
    if (placeMesh) { group.remove(placeMesh); placeMesh.geometry.dispose(); placeMesh = null; }
    counts.places = places.length;
    if (!places.length) return;
    const trees = [], K = kit(world0), leaf = season === 'autumn' ? [190, 130, 50] : season === 'spring' ? [96, 168, 86] : [62, 128, 68], bare = season === 'winter';
    const rocky = base => (x, y, z) => shadeOf(base, 0.8 + 0.32 * (0.5 + 0.25 * Math.sin(x * 0.9 + z * 1.3) + 0.25 * Math.sin(y * 1.4 + x * 0.5)));
    for (const p of places) {
      const g = land.ground(p.x, p.y), X0 = p.x * T, Z0 = p.y * T, [fx, fy] = p.face || [1, 0], gAt = (dx, dz) => land.ground(p.x + dx / T, p.y + dz / T), e0 = (x, z, a) => gAt(x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)) - g;
      const stone = c => as(ROCKY, c), lump = (seed, half, c, dx, dy, dz, turn = 0, cuts = 13) => (fine ? K.put(chip(seed, half, cuts), at(X0 + dx, g + dy, Z0 + dz, turn), stone(c)) : K.put(rough(new THREE.IcosahedronGeometry(1, 0), 0.2, seed), at(X0 + dx, g + dy, Z0 + dz, turn, half[0], half[1], half[2]), c));
      const strew = (seed, n, reach, size, c, dx = 0, dz = 0) => { if (fine) for (const [q, m, col] of scatter(seed, n, reach, size, stone(c))) { const x = m.elements[12] + dx, z = m.elements[14] + dz; m.elements[12] = X0 + x; m.elements[13] += gAt(x, z); m.elements[14] = Z0 + z; K.put(q, m, col); } };
      if (p.kind === 'stones') {                                  // a ring of standing stones, two of them still carrying a lintel
        for (let i = 0; i < 8; i++) {
          const an = i * 0.785, dx = Math.cos(an) * 2.7, dz = Math.sin(an) * 2.7, tall = 2.1 + (i % 3) * 0.55, c = shadeOf([158, 153, 143], 0.9 + 0.06 * (i % 4));
          if (fine) K.put(chip(i + 60, [0.44, tall * 0.60, 0.30], 14, 0.86, 0.12), at(X0 + dx, gAt(dx, dz) + tall * 0.42, Z0 + dz, -an + 0.3), stone(c)); else K.put(rough(boxG(0.75, tall, 0.5), 0.07, i), at(X0 + dx, gAt(dx, dz) - 0.25, Z0 + dz, -an + 0.3), c);
          if (i % 4 === 0) { const x = Math.cos(an + 0.39) * 2.6, z = Math.sin(an + 0.39) * 2.6, y = gAt(dx, dz) + 2.05; if (fine) K.put(chip(i + 70, [1.28, 0.27, 0.34], 12, 0.9, 0.1), at(X0 + x, y + 0.16, Z0 + z, -an - 0.39 + Math.PI / 2), stone([150, 146, 137])); else K.box(2.3, 0.4, 0.55, [142, 138, 130], X0 + x, y, Z0 + z, -an - 0.39 + Math.PI / 2); }
        }
        strew(3, 9, 3.6, 0.2, [150, 146, 136]);
      }
      else if (p.kind === 'spring') { for (let i = 0; i < 13; i++) { const an = i * 0.483 + 0.1 * (i % 3), r = 2.2 + 0.25 * (i % 2), dx = Math.cos(an) * r, dz = Math.sin(an) * r; K.rock(0.38 + 0.14 * (i % 3), i % 2 ? [150, 146, 138] : [136, 131, 124], X0 + dx, gAt(dx, dz) + 0.1, Z0 + dz, 0.7, i + 1); } const q = poolOf(land, p.x, p.y, 2.0); pools.push(q); placeSmoke.push([X0 - 0.5, q.lvl + 0.2, Z0, 0.7, 0.97], [X0 + 0.7, q.lvl + 0.2, Z0 + 0.4, 0.7, 0.97]); }      // a warm pool in a ring of stones: it steams
      else if (p.kind === 'greattree' || p.kind === 'beetree') {
        if (fine) { trees.push([p.kind, X0, g, Z0]); if (p.kind === 'greattree') strew(8, 6, 3.4, 0.22, [140, 136, 126]); }
        else if (p.kind === 'greattree') { K.cyl(0.75, 1.3, 7.5, rocky([100, 72, 46]), X0, g - 0.2, Z0, 9); for (let i = 0; i < 5; i++) K.bar([X0, g + 6.2, Z0], [X0 + Math.cos(i * 1.26) * 3.2, g + 9.2, Z0 + Math.sin(i * 1.26) * 3.2], 0.34, [100, 72, 46], 5); if (!bare) { K.ball(5.4, leaf, X0, g + 10.4, Z0, 0.8, 5, 1); K.ball(3.8, shadeOf(leaf, 1.1), X0 + 2.6, g + 13.2, Z0 - 1.2, 0.85, 6, 1); K.ball(3.4, shadeOf(leaf, 0.92), X0 - 2.8, g + 12.3, Z0 + 1.6, 0.85, 7, 1); } }
        else { K.cyl(0.42, 0.62, 4.4, [100, 72, 46], X0, g - 0.1, Z0, 7); if (!bare) K.ball(2.7, leaf, X0, g + 5.8, Z0, 0.85, 8, 1); else for (let i = 0; i < 5; i++) K.bar([X0, g + 4.0, Z0], [X0 + Math.cos(i * 1.26) * 1.7, g + 5.7, Z0 + Math.sin(i * 1.26) * 1.7], 0.14, [100, 72, 46]); }
        if (p.kind === 'beetree') for (const [r, y, c] of [[0.30, 0.36, [226, 186, 84]], [0.40, 0.14, [204, 158, 62]], [0.42, -0.12, [222, 178, 76]], [0.33, -0.36, [196, 148, 56]]]) K.ball(r, c, X0 + 0.62, g + 2.8 + y, Z0 + 0.32, 0.55, 9, 1);      // its wild hive, comb over comb
      }
      else if (p.kind === 'crag') {                               // a spire of rock with a ledge on top
        if (fine) { for (const [q, m, col] of spire(8, 2.1, 7.6, stone([150, 146, 138])).concat(spire(9, 1.15, 3.4, stone([140, 136, 129])).map(([a, m2, c]) => [a, m2.clone().premultiply(at(2.5, 0, 0.9)), c]))) K.put(q, m.clone().premultiply(at(X0, g - 0.7, Z0)), col); lump(81, [1.8, 0.3, 1.7], [160, 156, 147], 0, 6.95, 0, 0.4); strew(5, 14, 4.2, 0.34, [146, 142, 133]); }
        else { K.put(rough(new THREE.CylinderGeometry(1.7, 3.0, 7.6, 7).translate(0, 3.8, 0), 0.12, 8), at(X0, g - 0.6, Z0), rocky([140, 136, 128])); K.put(rough(new THREE.CylinderGeometry(1.0, 1.6, 3.2, 6).translate(0, 1.6, 0), 0.14, 9), at(X0 + 2.4, g - 0.5, Z0 + 0.9), rocky([128, 124, 118])); K.cyl(1.75, 1.75, 0.12, [150, 146, 138], X0, g + 7.0, Z0, 7); }
      }
      else if (p.kind === 'ruins') {                              // the walls of an old house, fallen in: highest at one corner, and what has come down lies before them
        const WALLS = [[-1.7, 0, 0.55, 4.4, 1.7, 1], [0.4, -2.1, 4.6, 0.55, 2.4, 0], [2.5, -0.6, 0.55, 2.8, 1.0, 1], [0.9, 2.0, 2.4, 0.55, 0.8, 0]], pale = as(BLOCKS, [168, 161, 148]), tops = [];
        for (const [x, z, w2, d2, hh, along] of WALLS) {
          if (!fine) { K.put(rough(boxG(w2, hh + 0.6, d2), 0.05, Math.round(x + z)), at(X0 + x, gAt(x, z) - 0.6, Z0 + z), as(BLOCKS, [162, 156, 144])); continue; }
          const len = along ? d2 : w2, n = Math.round(len / 0.72), thick = along ? w2 : d2, outline = new THREE.Shape(), top = []; let low = Infinity;      // (each wall in one piece, stepped where its stones have fallen)
          for (let i = 0; i < n; i++) { const u = (i + 0.5) / n - 0.5, px = x + (along ? 0 : u * len), pz = z + (along ? u * len : 0), corner = Math.exp(-Math.hypot(px + 1.7, pz + 2.1) * 0.30), hi = Math.round(hh * (0.45 + 0.85 * corner + 0.24 * Math.sin(i * 2.3 + x * 3)) / 0.36) * 0.36, y = gAt(px, pz); low = Math.min(low, y); top.push([px, pz, hi > 0.1 ? hi : 0, y]); }
          outline.moveTo(-len / 2, low - 0.6); top.forEach(([, , hi, y], i) => { const v = hi ? y + hi : low - 0.3; outline.lineTo((i / n - 0.5) * len, v); outline.lineTo(((i + 1) / n - 0.5) * len, v); }); outline.lineTo(len / 2, low - 0.6); outline.closePath();
          K.put(new THREE.ExtrudeGeometry(outline, {depth: thick, bevelEnabled: false}).translate(0, 0, -thick / 2), at(X0 + x, 0, Z0 + z, along ? -Math.PI / 2 : 0), pale); tops.push(top);
        }
        strew(12, 16, 2.6, 0.26, [166, 160, 147], 0.4, 0); K.box(0.9, 0.3, 0.7, as(ROCKY, [158, 152, 140]), X0 + 0.6, g, Z0 + 0.4, 0.5);
        if (fine && !bare) {                                      // ivy up the outside of one wall and over the other, and what has grown at their feet
          const tone = season === 'autumn' ? [196, 132, 74] : [98, 138, 82], at2 = [];
          const climb = (w, u0, wide, n, out) => {                  // (it fans out as it climbs, and ends where the wall does: a few sprays hang over the top)
            const top = tops[w], along = WALLS[w][5], [x, z, w2, d2] = WALLS[w], len = along ? d2 : w2, t2 = (along ? w2 : d2) / 2;
            for (let i = 0; i < n; i++) {
              const f = i / n, u = u0 + wide * Math.sin(i * 2.4) * (0.30 + 0.70 * f), k = Math.floor((u / len + 0.5) * top.length), hi = top[k] ? top[k][2] : 0; if (!hi) continue;
              const y = 0.10 + f * 2.4, over = y > hi - 0.05; if (y > hi + 0.35) continue;
              const px = x + (along ? out * (over ? t2 * 0.3 : t2 + 0.02) : u), pz = z + (along ? u : out * (over ? t2 * 0.3 : t2 + 0.02));
              at2.push([X0 + px, gAt(px, pz) + (over ? hi + 0.05 : y), Z0 + pz, 0.38 + 0.05 * (i % 4), along ? out * (over ? 0.3 : 1) : 0, along ? 0 : out * (over ? 0.3 : 1)]);
            }
          };
          climb(0, -0.6, 0.85, 34, -1); climb(1, -1.0, 0.75, 30, 1);
          K.leafy(climber(at2, false, 5), null, tone);
          for (const [x, z, nx, nz] of [[1.9, -1.75, 0, 1], [-1.35, 0.1, 1, 0], [2.15, 0.4, -1, 0], [0.4, 2.35, 0, 1], [-2.1, -1.2, -1, 0], [1.4, 1.65, 0, -1]]) K.leafy(climber([0, 1, 2, 3].map(j => [X0 + x + 0.16 * (j - 1.5) * Math.abs(nz), gAt(x, z) + 0.14 + 0.05 * (j % 2), Z0 + z + 0.16 * (j - 1.5) * Math.abs(nx), 0.42, nx, nz]), false, Math.round(x * 7 + z * 3) + 40), null, [104, 146, 78]);
        } else if (!bare) { K.ball(0.5, [70, 112, 60], X0 - 1.6, gAt(-1.6, 1.2) + 1.1, Z0 + 1.2, 0.5, 3, 1); K.ball(0.42, [62, 104, 56], X0 - 0.6, gAt(-0.6, -2.0) + 1.9, Z0 - 1.95, 0.5, 4, 1); }
      }
      else if (p.kind === 'cave') {                               // its mouth, dark in the rock: great blocks leaning together over it
        const turn = Math.atan2(fx, fy);
        if (fine) K.within(at(X0, g, Z0, turn), () => {
          const c = [140, 136, 129], put = (seed, half, x, y, z, t = 0, k2 = 1, lean = 0) => K.put(chip(seed, half, 14, 0.8, 0.22), at(x, y, z, t).multiply(new THREE.Matrix4().makeRotationZ(lean)), stone(shadeOf(c, k2)));
          put(91, [0.95, 1.75, 1.3], -1.75, 1.05, 0.2, 0.2, 0.96, -0.14); put(92, [0.9, 1.6, 1.25], 1.7, 0.95, 0.25, -0.3, 1.04, 0.16);      // on either side of it
          put(93, [2.35, 0.75, 1.35], 0.05, 2.62, 0.05, 0.05, 1.08, 0.05); put(94, [1.7, 0.7, 1.2], -0.35, 3.45, -0.7, 0.5, 1.0);      // over it
          put(95, [2.5, 1.9, 1.7], -0.4, 1.3, -2.1, 0.3, 0.94); put(96, [1.5, 1.2, 1.3], 2.2, 0.75, -1.4, 0.8, 0.98); put(97, [1.4, 1.0, 1.2], -2.5, 0.6, -1.1, 0.2, 1.02);      // the hill behind it
          for (const [sd, half, x, z] of [[98, [0.5, 0.36, 0.45], -1.5, 1.75], [99, [0.34, 0.26, 0.3], 1.35, 1.9], [100, [0.6, 0.42, 0.5], 2.5, 1.1]]) put(sd, half, x, e0(x, z, turn) + half[1] * 0.4, z, sd, 1.05);
          K.put(new THREE.SphereGeometry(1, 14, 10), at(0, 0.7, 0.05, 0, 1.12, 1.55, 1.0), [13, 12, 14]);
        });
        else { K.put(rough(new THREE.IcosahedronGeometry(2.6, 1), 0.2, 11), at(X0 - fx * 1.4, g + 0.9, Z0 - fy * 1.4, 0, 1.25, 0.95, 1.25), rocky([124, 120, 114])); K.put(new THREE.SphereGeometry(1.3, 10, 8), at(X0 + fx * 0.85, g + 0.55, Z0 + fy * 0.85, 0, 1, 1.15, 1), [20, 18, 20]); }
      }
      else if (p.kind === 'pond') {
        const q = poolOf(land, p.x + fx * 2.2 / T, p.y + fy * 2.2 / T, 2.7), QX = q.x * T, QZ = q.y * T; pools.push(q);
        for (let i = 0; i < 8; i++) { const an = i * 0.86 + 0.3, r = q.wide(an) * (0.4 + 0.3 * (i % 3) / 2), px = QX + Math.cos(an) * r, pz = QZ + Math.sin(an) * r; if (q.lvl - land.ground(px / T, pz / T) < 0.04) continue; if (fine) { const R0 = 0.27 + 0.06 * (i % 3), pad = new THREE.CircleGeometry(R0, 18, 0.16, 5.96).rotateX(-Math.PI / 2); K.put(pad, at(px, q.lvl + 0.022, pz, i * 1.3), i % 2 ? [86, 134, 70] : [104, 150, 74]); if (i % 2 && !bare) lily(K, px + 0.05, q.lvl + 0.03, pz, i % 4 === 1 ? [242, 200, 216] : [246, 240, 226], i); continue; } K.cyl(0.26 + 0.05 * (i % 3), 0.28, 0.025, i % 2 ? [92, 146, 80] : [106, 160, 84], px, q.lvl + 0.012, pz, 9); if (i % 2 && !bare) K.ball(0.12, [236, 190, 210], px + 0.06, q.lvl + 0.1, pz, 0.7, i); }      // lily pads, some in flower
        for (let i = 0; i < 18; i++) { const an = i * 0.349 + 0.1, lies = q.low(an), r = q.wide(an) * 1.04, px = QX + Math.cos(an) * r, pz = QZ + Math.sin(an) * r, gr = q.lvl - lies; if (lies > 0.05 || i % 4 === 0) K.rock(0.2 + 0.05 * (i % 3) + Math.max(0, lies) * 0.8, i % 2 ? [134, 130, 120] : [150, 145, 134], px, gr + 0.04, pz, 0.7, i); else if (fine && i % 3 !== 0) reed(K, px, gr - 0.05, pz, i, bare ? [170, 152, 104] : season === 'autumn' ? [168, 146, 78] : [104, 142, 70]); else if (!fine && i % 3 === 1) for (let j = 0; j < 3; j++) K.cyl(0.012, 0.03, 1.1 + 0.3 * j, [96, 138, 72], px + 0.12 * j - 0.1, gr - 0.05, pz + 0.1 * (j % 2), 4); }      // stones where its bank is low, rushes between
      }
      else if (p.kind === 'waterfall') for (const sd of [-1, 1]) { K.rock(1.2, [134, 130, 124], X0 + fy * sd * 1.7, g + 0.35, Z0 + fx * sd * 1.7, 0.8, 13 + sd); K.rock(0.7, [146, 142, 134], X0 + fy * sd * 2.6 + fx, g + 0.2, Z0 + fx * sd * 2.6 + fy, 0.8, 15 + sd); }      // (the river itself is the fall: rocks beside its pool)
    }
    grown(trees, season, K.leaves);
    if (!K.solid.length) return;
    placeMesh = meshOf(K.solid, solid, true); group.add(placeMesh);
  }
  /* A water lily: two rings of petals round a yellow heart. */
  function lily(K, x, y, z, tone, seed) {
    const pos = []; for (const [n, r, up, w, t0] of [[8, 0.135, 0.050, 0.042, 0], [6, 0.085, 0.085, 0.034, 0.4]]) for (let i = 0; i < n; i++) {
      const an = t0 + i * 6.2832 / n + seed, c = Math.cos(an), s = Math.sin(an), P = (o, h, k) => [c * o - s * k, h, s * o + c * k], A = P(0.012, 0.012, 0), B = P(r * 0.6, up * 0.72, w), C = P(r * 0.6, up * 0.72, -w), D = P(r, up, 0);
      for (const [p, q, v] of [[A, B, C], [B, D, C]]) pos.push(...p, ...q, ...v, ...p, ...v, ...q);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); K.put(g, at(x, y, z), tone); K.ball(0.028, [236, 190, 72], x, y + 0.05, z, 0.8, 1);
  }
  /* A clump of reeds: blades that bend over, and two stalks with their brown heads. */
  function reed(K, x, y, z, seed, tone) {
    const pos = [], r = i => { const v = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453; return v - Math.floor(v); };
    for (let i = 0; i < 9; i++) {
      const an = i * 0.7 + r(i), c = Math.cos(an), s = Math.sin(an), h = 0.8 + 0.7 * r(i + 20), o = 0.10 + 0.34 * r(i + 40), w = 0.018, x0 = 0.12 * (r(i + 60) - 0.5), z0 = 0.12 * (r(i + 80) - 0.5), P = (u, k) => [x0 + c * o * u * u - s * k, h * u * (1 - 0.16 * u * u), z0 + s * o * u * u + c * k];
      for (let j = 0; j < 3; j++) { const u0 = j / 3, u1 = (j + 1) / 3, a = P(u0, w * (1 - u0 * 0.8)), b = P(u0, -w * (1 - u0 * 0.8)), d = P(u1, w * (1 - u1 * 0.8)), f = P(u1, -w * (1 - u1 * 0.8)); for (const t of [[a, b, d], [b, f, d]]) pos.push(...t[0], ...t[1], ...t[2], ...t[0], ...t[2], ...t[1]); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); K.put(g, at(x, y, z), tone);
    for (let i = 0; i < 2; i++) { const px = x + 0.16 * (r(i + 5) - 0.5), pz = z + 0.16 * (r(i + 7) - 0.5), h = 1.25 + 0.35 * r(i + 9); K.cyl(0.007, 0.010, h, tone, px, y, pz, 4); K.cyl(0.022, 0.022, 0.17, [104, 68, 42], px, y + h - 0.05, pz, 6); K.cyl(0.003, 0.006, 0.12, [150, 120, 76], px, y + h + 0.12, pz, 4); }
  }
  /* What an incident has left on the land: a star that fell lies where it came down, glowing in a scorched ring;
     what the town keeps (an old thing on a flat stone, a glint of metal; the star stone once it is brought home).
     stars: [[x, y]], treasures: [{kind, pos}]. */
  function talesOf(stars, treasures) {
    const sig = JSON.stringify([stars, treasures.map(q => [q.kind, q.pos])]);
    if (sig === taleSig) return;
    taleSig = sig; clear(taleParts);
    counts.left = stars.length + treasures.length;
    if (!counts.left) return;
    const K = kit(world0), glow = [], star = (x, y, z, s) => {
      const g = rough(new THREE.IcosahedronGeometry(0.5 * s, 0), 0.22, 4), m = at(x, y + 0.3 * s, z, 0.6, 1, fine ? 1.15 : 0.9, 1), p = g.attributes.position.array, q = g.attributes.normal.array;
      if (!fine) { glow.push([g, m, [176, 208, 246]]); return; }
      for (let i = 0; i < p.length; i += 9) {                     // (a crystal: every face of it as bright as it is turned to the sky)
        const t = new THREE.BufferGeometry(), l = Math.max(0, 0.42 + 0.30 * q[i] + 0.46 * q[i + 1] + 0.24 * q[i + 2]) * (0.88 + 0.24 * ((i / 9 * 7) % 5) / 5), k = Math.min(1, l * 1.05); t.setAttribute('position', new THREE.Float32BufferAttribute(p.slice(i, i + 9), 3)); glow.push([t, m, [70 + 170 * k * k, 112 + 136 * k, 186 + 68 * k]]);
      }
    };
    for (const [x, y] of stars) { const g = land.ground(x, y); K.cyl(1.9, 2.2, 0.05, [70, 55, 40], x * T, g + 0.03, y * T, 14); K.cyl(1.2, 1.2, 0.03, [40, 32, 24], x * T, g + 0.07, y * T, 12); star(x * T, g + 0.05, y * T, 1.2); }
    for (const q of treasures) {
      const x = q.pos[0] + 0.42, y = q.pos[1] + 0.28, g = land.ground(x, y);
      K.put(rough(boxG(1.0, 0.3, 0.8), 0.06, 2), at(x * T, g - 0.05, y * T, 0.4), [142, 139, 131]);
      if (q.kind === 'star') star(x * T, g + 0.25, y * T, 0.6); else { K.cyl(0.2, 0.26, 0.36, [168, 135, 62], x * T, g + 0.25, y * T, 8); K.ball(0.14, [201, 168, 79], x * T, g + 0.7, y * T, 0.8, 1, 1); }
    }
    if (K.solid.length) { const m = meshOf(K.solid, solid, true); taleParts.push(m); group.add(m); }
    if (glow.length) { const m = meshOf(glow, glowM); taleParts.push(m); group.add(m); }
  }
  /* A feast: lanterns on a string from pole to pole round the fire: paper with a light in it, brightest in the middle,
     a dark ring above and below, and after dark a glow round each. meet: {x, y} or null. */
  const bulb = new THREE.SphereGeometry(0.2, fine ? 12 : 8, fine ? 10 : 6), haloM = new THREE.MeshBasicMaterial({vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, map: picture(64, (g, n) => {
    const r = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); for (const [f, a] of [[0, 0.75], [0.09, 0.6], [0.2, 0.30], [0.42, 0.10], [0.7, 0.025], [1, 0]]) r.addColorStop(f, `rgba(255,255,255,${a})`); g.fillStyle = r; g.fillRect(0, 0, n, n); }, {clamp: true})});
  haloM.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n mvPosition.xyz += vec3((uv - 0.5) * 7.5, 0.3); gl_Position = projectionMatrix * mvPosition;'); };      // (a small face that always looks at you, a hand before the paper: it lies over it too, not only round it)
  let halo = null, strung = [];             // the glow; and where the lanterns hang (tiles), for the light they throw on the ground
  function feastOf(meet, dark = 0) {
    const sig = meet ? meet.x + ',' + meet.y : '';
    glowM.color.setScalar(dark > 0.5 ? 1 : 0.72); haloM.opacity = 0.9 * clamp01(dark * 1.6 - 0.5); if (halo) halo.visible = haloM.opacity > 0.01;
    if (sig === feastSig) return;
    feastSig = sig; clear(feastParts); counts.garland = 0; halo = null; strung = [];
    if (!meet) return;
    const K = kit(world0), glow = [], spots = [], tones = [], faces = [], n = 8, Rr = 2.25 * T, cols = [[232, 106, 90], [242, 201, 76], [106, 179, 106], [90, 154, 217], [199, 122, 217]];
    const pole = i => { const an = i / n * 6.2832 + 0.39, x = meet.x * T + Math.cos(an) * Rr, z = meet.y * T + Math.sin(an) * Rr; return [x, land.ground(x / T, z / T), z]; };
    for (let i = 0; i < n; i++) {
      const A = pole(i), B = pole(i + 1), top = 4.2;
      K.cyl(0.07, 0.09, top + 0.3, [107, 74, 43], A[0], A[1] - 0.3, A[2], 5);
      let prev = [A[0], A[1] + top, A[2]];
      for (let j = 1; j <= 4; j++) {                              // the string hangs low between two poles; three lanterns on it
        const f = j / 4, sag = 1.5 * 4 * f * (1 - f), p = [A[0] + (B[0] - A[0]) * f, A[1] + top + (B[1] - A[1]) * f - sag, A[2] + (B[2] - A[2]) * f];
        K.bar(prev, p, 0.03, [250, 244, 220]); prev = p;
        if (j === 4) continue;
        const hue = cols[(i + j) % cols.length], y0 = p[1] - 0.28, lit = (x, y) => { const v = (y - y0) / 0.25, k = Math.max(0, 1 - v * v); return Math.abs(v) > 0.93 ? [84, 62, 44] : hue.map((c, m) => c * (0.62 + 0.38 * k) + ([255, 238, 196][m] - c) * 0.34 * k * k); };
        glow.push([bulb, at(p[0], y0, p[2], 0, 1, 1.25, 1), lit]); counts.garland++; for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { spots.push(p[0], y0, p[2]); tones.push(...lin(hue)); faces.push(u, v); } if (j === 2) strung.push([p[0] / T, p[2] / T]);
      }
    }
    const m = meshOf(K.solid, solid, false), l = meshOf(glow, glowM), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(faces, 2));
    g.setIndex(Array.from({length: counts.garland}, (_, i) => [0, 1, 2, 0, 2, 3].map(k => 4 * i + k)).flat()); g.computeBoundingSphere(); g.boundingSphere.radius += 4;
    halo = new THREE.Mesh(g, haloM); l.name = 'lanterns'; halo.name = 'halo'; halo.renderOrder = 4; halo.visible = haloM.opacity > 0.01; feastParts.push(m, l, halo); group.add(m, l, halo);
  }
  return {group, counts, sync, smokes, flames, wallOfTown, stonesOf, placesOf, pools: () => pools, talesOf, feastOf, strung: () => strung, wear: wear_, patina: patina_, made, rooms, inside,
    /* (0.6) A building as whoever walks meets it: where it stands (tiles), how it is turned, its walls (a, c: half its
       width and its depth, metres), how high its floor lies, and its doors (in its own measure: x to its right, z to
       its front; nx, nz the way out), and what stands in its room, while that is open (stand: rooms.js standing()).
       null for one that is not drawn (yet). */
    footOf: id => { const it = built.get(id); return it && it.foot ? {...it.foot, turn: it.turn || 0, x: it.group.position.x / T, y: it.group.position.z / T} : null; },
    /* (0.9) What stands on ground that is walked over (a fire and the stones round it, an orchard's trees): [x, y (tiles), how wide (metres)]. */
    postsOf: id => { const it = built.get(id); return (it && it.posts) || []; },
    dispose() {
      for (const it of built.values()) drop(it.group);
      clear(wallParts); clear(taleParts); clear(feastParts); grown([]); if (fine) for (const m of [leafM, twigM, leafShade, yardM, yardShade]) m.dispose();
      for (const m of [stoneMesh, placeMesh]) if (m) m.geometry.dispose();
      furrows.dispose(); bulb.dispose(); haloM.map.dispose(); haloM.dispose(); for (const g of shared) g.dispose(); for (const m of [solid, topM, glassM, paneM, paneLit, dullM, litM, fieryM, lampOff, flameM, glowM, soil, beamM]) m.dispose();
      for (const id of [...sizes.keys()]) sizes.delete(id);
    }};
}
