/* What grows and lies on the land: the trees of the world's climate (oak, birch, pine, willow), in leaf by the
   season and bare in winter, bending in the wind, with snow on them when it lies; berry bushes, reeds at the shore,
   herbs, boulders, ore, clay, and the rest of what the town gathers. A wood is more than the trees the town counts:
   every tile of forest has its trees, and the ones that can be felled stand among them (a tree of the world is a
   small stand here: a third of it is gone with every four logs taken, and what is left of a felled one is stumps).
   Everything of a kind is drawn in one go, however many there are; trees by squares of the land, so that a wood
   behind one's back costs nothing and one on the far side of the valley costs little. */
import { THREE, merge, place, rough, weathered, leafDepth, thinShade, air, lin, hex, mix3, clamp01, small, shadeOnly, NOWHERE, MADE, LEAFY } from './kit.js';
import { treeShapes, bushShape, fallenTree, herbShape, leafPicture, dice } from './trees.js';
import { boulder, scatter, chip } from './stones.js';
import { LEAF } from './palette.js';
import { chance } from './land.js';
import { treeKind } from '../models.js';

const BARK = [104, 74, 46], BIRCH_BARK = [232, 228, 216], WILLOW_BARK = [92, 72, 50], PINE_BARK = [94, 68, 44];
const shadeUp = (lo, hi, y0, y1) => (x, y) => { const k = clamp01((y - y0) / (y1 - y0)), v = lo + (hi - lo) * k; return [255 * v, 255 * v, 255 * v]; };
const cyl = (r0, r1, h, n = 6, open = false) => new THREE.CylinderGeometry(r0, r1, h, n, 1, open);
const tilt = (x, y, z, rx, rz, turn = 0) => new THREE.Matrix4().makeRotationY(turn).multiply(new THREE.Matrix4().makeTranslation(x, y, z)).multiply(new THREE.Matrix4().makeRotationZ(rz)).multiply(new THREE.Matrix4().makeRotationX(rx));
const limb = (len, r, y, lean, turn) => [cyl(r * 0.45, r, len, 4, true).translate(0, len / 2, 0), new THREE.Matrix4().makeRotationY(turn).multiply(new THREE.Matrix4().makeTranslation(0, y, 0)).multiply(new THREE.Matrix4().makeRotationZ(lean))];

/* The shapes: of each kind of tree its wood (trunk and limbs) and its crown; the height the crown hangs from. far: the
   same trees with fewer faces, for those so far off that nobody could count them. */
function shapes(low, far = false) {
  const S = {}, ico = (r, detail = 1) => new THREE.IcosahedronGeometry(r, low || far ? 0 : detail), limbs = list => (low || far ? [] : list), few = list => (low ? list.slice(0, list.length > 2 ? 2 : 1) : list);      // (the lighter picture: trunks without limbs, crowns of few faces)
  S.round = {
    wood: merge([[cyl(0.17, 0.32, 3.6, 6, true).translate(0, 1.8, 0), null, BARK], ...limbs([[2.4, 0.1, 3.0, 0.7, 0.3], [2.6, 0.1, 3.2, -0.75, 2.2], [2.2, 0.09, 3.3, 0.6, 4.1], [2.8, 0.11, 3.4, -0.2, 5.3], [2.0, 0.08, 3.5, 0.9, 1.4]]).map(([l, r, y, lean, turn]) => [...limb(l, r, y, lean, turn), BARK])]),
    crown: merge(few([[rough(ico(2.5), 0.16, 1), place(0, 5.1, 0, 1, 0.82, 1), shadeUp(0.6, 1, 3.4, 7.2)], [rough(ico(1.9), 0.16, 2), place(0.35, 6.7, -0.2), shadeUp(0.68, 1.04, 5, 8.4)]])),
    tall: 8.2, leaf: 'round'};
  S.birch = {
    wood: merge([[cyl(0.09, 0.17, 5.6, 6, true).translate(0, 2.8, 0), null, (x, y) => (Math.sin(y * 9.0) > 0.86 ? [60, 58, 54] : BIRCH_BARK)], ...limbs([[1.7, 0.05, 4.0, 0.6, 0.5], [1.9, 0.05, 4.4, -0.65, 2.6], [1.5, 0.045, 4.9, 0.5, 4.4], [1.6, 0.045, 5.2, -0.4, 5.6]]).map(([l, r, y, lean, turn]) => [...limb(l, r, y, lean, turn), [200, 196, 186]])]),
    crown: merge(few([[rough(ico(1.5), 0.18, 4), place(0, 5.2, 0, 1, 1.15, 1), shadeUp(0.66, 1, 3.8, 7)], [rough(ico(1.15), 0.18, 5), place(-0.8, 6.3, 0.3), shadeUp(0.7, 1.03, 5, 7.6)], [rough(ico(1.0), 0.18, 6), place(0.75, 6.7, -0.25), shadeUp(0.74, 1.06, 5.6, 7.8)], [rough(ico(0.8), 0.18, 7), place(0, 7.6, 0), shadeUp(0.8, 1.08, 6.8, 8.4)]])),
    tall: 8.4, leaf: 'birch'};
  S.pine = {
    wood: merge([[cyl(0.1, 0.27, 5.4, 6, true).translate(0, 2.7, 0), null, PINE_BARK]]),
    crown: merge(few([[new THREE.ConeGeometry(2.15, 3.3, 8).translate(0, 3.5, 0), null, shadeUp(0.62, 0.92, 1.9, 5.2)], [new THREE.ConeGeometry(1.7, 3.0, 8).translate(0, 5.5, 0), null, shadeUp(0.7, 0.98, 4, 7)], [new THREE.ConeGeometry(1.15, 2.7, 8).translate(0, 7.4, 0), null, shadeUp(0.78, 1.05, 6, 8.8)]])),
    tall: 8.8, leaf: 'pine', green: true};
  S.willow = {
    wood: merge([[cyl(0.26, 0.44, 3.2, 6, true).translate(0, 1.6, 0), null, WILLOW_BARK], ...limbs([[2.6, 0.13, 2.7, 0.95, 0.4], [2.8, 0.13, 2.8, -1.0, 2.3], [2.5, 0.12, 2.9, 0.9, 4.2], [2.4, 0.11, 3.0, -0.85, 5.4]]).map(([l, r, y, lean, turn]) => [...limb(l, r, y, lean, turn), WILLOW_BARK])]),
    crown: merge(few([[rough(ico(3.0), 0.12, 8), place(0, 4.7, 0, 1, 0.55, 1), shadeUp(0.72, 1.02, 3.2, 6.2)], [rough(new THREE.CylinderGeometry(2.75, 3.25, 2.9, 11, 2), 0.07, 9).translate(0, 3.05, 0), null, shadeUp(0.56, 0.92, 1.6, 4.5)]])),
    tall: 6.3, leaf: 'willow'};
  if (far) return S;
  S.stump = merge([[cyl(0.25, 0.33, 0.55, 7).translate(0, 0.27, 0), null, (x, y) => (y > 0.5 ? [201, 162, 106] : BARK)]]);
  S.log = merge([[cyl(0.24, 0.3, 4.6, 7).rotateZ(Math.PI / 2).translate(0, 0.3, 0), null, BARK], [rough(ico(1.2), 0.2, 10), place(2.9, 0.7, 0, 1, 0.6, 1), [122, 110, 62]]]);
  S.bush = merge([[rough(ico(0.95), 0.2, 11), place(0, 0.62, 0, 1.05, 0.72, 1.05), shadeUp(0.62, 1, 0, 1.3)], [rough(ico(0.6), 0.2, 12), place(-0.45, 0.95, 0.3), shadeUp(0.7, 1.05, 0.4, 1.5)]]);
  S.twigs = merge([[0.5, 0], [-0.55, 1.3], [0.45, 2.5], [-0.4, 3.8], [0.15, 5.1]].map(([lean, turn]) => [...limb(1.15, 0.035, 0, lean, turn), [122, 90, 58]]));
  S.berry = ico(0.11, 0);
  S.boulder = merge([[rough(ico(1.0), 0.22, 13), place(0, 0.55, 0, 1.25, 0.82, 1.0), shadeUp(0.72, 1.04, 0, 1.4)], [rough(ico(0.55), 0.25, 14), place(1.05, 0.28, 0.5, 1, 0.8, 1), shadeUp(0.7, 1, 0, 0.7)]]);
  S.stones = merge([[rough(ico(0.36), 0.25, 15), place(-0.5, 0.16, 0.1, 1.2, 0.7, 1), null], [rough(ico(0.28), 0.25, 16), place(0.55, 0.12, -0.2, 1.1, 0.7, 1), null], [rough(ico(0.2), 0.25, 17), place(0.05, 0.1, 0.6), null]]);
  S.ore = merge([[rough(ico(1.0), 0.2, 18), place(0, 0.55, 0, 1.15, 0.85, 1.0), (x, y, z) => (Math.sin(x * 5.1 + y * 7.3 + z * 4.2) > 0.72 ? [206, 128, 62] : [96, 90, 88])]]);
  const lumps = (list, colours) => merge(list.map(([x, z, r, flat], i) => [rough(ico(r), 0.22, 19 + i), place(x, r * flat * 0.35, z, 1, flat, 1, i * 1.3), colours[i % colours.length]]));      // (the bare earth round them is the ground's own: ground.js)
  S.clay = lumps([[0.1, 0.05, 0.62, 0.42], [-0.72, 0.42, 0.42, 0.5], [0.78, -0.36, 0.46, 0.46], [-0.3, -0.78, 0.36, 0.55], [0.55, 0.72, 0.3, 0.6], [-1.15, -0.35, 0.22, 0.7], [1.25, 0.4, 0.2, 0.7], [0.1, 1.2, 0.17, 0.7]], [[158, 104, 74], [170, 112, 80], [148, 98, 72]]);
  S.pit = lumps([[-0.9, 0.5, 0.2, 0.6], [0.85, -0.6, 0.17, 0.6], [0.4, 0.95, 0.14, 0.7]], [[148, 98, 72]]);
  S.reeds = merge([[-0.7, 0.2, 1.7], [-0.4, -0.5, 2.1], [-0.1, 0.4, 1.9], [0.2, -0.2, 2.3], [0.5, 0.5, 2.0], [0.75, -0.4, 2.2], [0.0, 0.0, 1.6], [-0.6, -0.1, 1.5]].flatMap(([x, z, t], i) => [
    [new THREE.ConeGeometry(0.035, t, 4).translate(x, t / 2, z), null, shadeUp(0.8, 1, 0, 2)], ...(i % 2 ? [] : [[new THREE.CylinderGeometry(0.06, 0.06, 0.32, 5).translate(x, t - 0.12, z), null, [150, 96, 60]]])]));
  S.stubble = merge([[-0.6, 0.2], [-0.2, -0.4], [0.3, 0.3], [0.6, -0.2]].map(([x, z]) => [new THREE.ConeGeometry(0.04, 0.3, 4).translate(x, 0.15, z), null, null]));
  S.herbs = merge([[-0.5, 0.1, 0.5], [0, -0.2, 0.65], [0.5, 0.15, 0.5], [-0.15, 0.4, 0.42], [0.3, -0.45, 0.42]].flatMap(([x, z, t]) => [
    [new THREE.ConeGeometry(0.16, t, 5).translate(x, t / 2, z), null, (a, y) => [79 * (0.75 + 0.4 * y), 154 * (0.75 + 0.4 * y), 74 * (0.75 + 0.4 * y)]], [ico(0.07, 0).translate(x, t + 0.03, z), null, (x + z) > 0 ? [244, 240, 255] : [181, 138, 216]]]));
  S.hive = merge([[cyl(0.5, 0.5, 0.08, 8).translate(0, 0.5, 0), null, [122, 86, 52]], ...[[-0.38, -0.38], [0.38, -0.38], [-0.38, 0.38], [0.38, 0.38]].map(([x, z]) => [cyl(0.04, 0.04, 0.5, 4).translate(x, 0.25, z), null, [107, 74, 43]]),
    ...[[0.4, 0.68], [0.34, 0.9], [0.25, 1.08], [0.14, 1.22]].map(([r, y], i) => [new THREE.SphereGeometry(r, 8, 5).scale(1, 0.55, 1).translate(0, y, 0), null, i % 2 ? [217, 180, 90] : [201, 154, 64]])]);
  S.rubble = merge([[-0.5, 0, 0.5, 0.2], [0.45, 0.1, 0.55, 0.9], [0, 0.42, 0.5, 0.5], [-0.3, 0.45, 0.4, 1.4], [0.6, -0.5, 0.42, 0.3]].map(([x, z, s, turn], i) => [new THREE.BoxGeometry(s * 1.5, s * 0.7, s), place(x, i > 1 && i < 4 ? 0.52 : 0.18, z, 1, 1, 1, turn), i % 2 ? [158, 151, 138] : [194, 188, 176]]));
  S.ring = new THREE.TorusGeometry(0.9, 0.045, 4, 22).rotateX(Math.PI / 2);
  return S;
}

/* What lies about, of real stone (stones.js), and what stands at the shore: for the full picture. */
const rocky = c => { const o = c.slice(); o.kind = MADE.rock; return o; }, PALE = rocky([255, 255, 255]);
function stony() {
  const S = {}, r = dice(5);
  S.boulder = boulder(1, PALE); S.boulder1 = boulder(2, PALE); S.boulder2 = boulder(4, PALE);
  S.stones = merge(scatter(7, 5, 0.75, 0.30, PALE));
  S.ore = merge([[chip(31, [1.15, 0.85, 1.0], 14), place(0, 0.5, 0), rocky([104, 98, 96])], [chip(32, [0.45, 0.36, 0.4], 10), place(1.15, 0.18, 0.4), rocky([112, 104, 100])],
    ...Array.from({length: 13}, (_, i) => { const y = 0.85 - 1.0 * (i + 0.5) / 13, a = i * 2.39996, q = Math.sqrt(1 - y * y); return [chip(40 + i, [0.13 + 0.09 * r(), 0.10 + 0.06 * r(), 0.12 + 0.06 * r()], 8), place(Math.cos(a) * q * 0.98, 0.5 + y * 0.70, Math.sin(a) * q * 0.86, 1, 1, 1, r() * 6), i % 3 ? [214, 126, 58] : [232, 158, 84]]; })]);      // (copper, where it comes to light)
  S.rubble = merge([[-0.5, 0, 0.5, 0.2], [0.45, 0.1, 0.55, 0.9], [0, 0.42, 0.5, 0.5], [-0.3, 0.45, 0.4, 1.4], [0.6, -0.5, 0.42, 0.3], [-0.9, -0.5, 0.3, 2.0], [1.05, 0.5, 0.26, 2.6]].map(([x, z, s, turn], i) => [chip(60 + i, [s * 0.78, s * 0.38, s * 0.54], 9, 0.93, 0.07), place(x, i > 1 && i < 4 ? 0.52 : 0.16, z, 1, 1, 1, turn), rocky(i % 2 ? [168, 160, 146] : [196, 190, 178])]));
  const pos = [], tone = [], blade = (x, z, tall, lean, turn, wide) => {      // a reed: a long blade that bends over at its tip
    const c = Math.cos(turn), s = Math.sin(turn), rows = 4, at = f => [x + c * lean * f * f, tall * f * (1 - 0.12 * lean * f), z + s * lean * f * f], w = f => wide * (1 - f * f * 0.85);
    for (let k = 0; k < rows; k++) { const f0 = k / rows, f1 = (k + 1) / rows, p = at(f0), q = at(f1), a = [-s * w(f0), 0, c * w(f0)], b = [-s * w(f1), 0, c * w(f1)]; for (const [m, d, k2, f] of [[p, a, -1, f0], [p, a, 1, f0], [q, b, 1, f1], [p, a, -1, f0], [q, b, 1, f1], [q, b, -1, f1]]) { pos.push(m[0] + d[0] * k2, m[1], m[2] + d[2] * k2); tone.push(f); } }
  };
  for (let i = 0; i < 26; i++) { const a = r() * 6.283, d = 0.95 * Math.sqrt(r()); blade(Math.cos(a) * d, Math.sin(a) * d, 1.2 + 1.1 * r(), 0.15 + 0.55 * r(), r() * 6.283, 0.022 + 0.014 * r()); }
  const g = new THREE.BufferGeometry(), shade = shadeUp(0.62, 1.05, 0, 2), two = [...pos], back = []; for (let i = 0; i < pos.length; i += 9) back.push(...pos.slice(i, i + 3), ...pos.slice(i + 6, i + 9), ...pos.slice(i + 3, i + 6)); two.push(...back);
  g.setAttribute('position', new THREE.Float32BufferAttribute(two, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(two.map((v, i) => (i % 3 === 1 ? 0.8 : 0.35 * Math.sin(i))), 3)); g.userData.own = true;
  S.reeds = merge([[g, null, shade], ...[[-0.5, 0.2, 1.9], [0.1, -0.35, 2.2], [0.45, 0.4, 2.0], [-0.1, 0.55, 1.7]].flatMap(([x, z, t]) => [[new THREE.CylinderGeometry(0.012, 0.016, t, 4).translate(x, t / 2, z), null, [190, 190, 150]], [new THREE.CylinderGeometry(0.045, 0.045, 0.26, 6).translate(x, t - 0.1, z), null, [138, 88, 54]]])]);
  S.herbs = merge([[-0.5, 0.1, 0.52], [-0.38, 0.2, 0.44], [0, -0.2, 0.62], [0.14, -0.32, 0.55], [0.5, 0.15, 0.5], [-0.15, 0.4, 0.42], [0.3, -0.5, 0.42], [0.42, 0.28, 0.4]].flatMap(([x, z, t], i) => [
    [new THREE.CylinderGeometry(0.008, 0.012, t, 3).translate(x, t / 2, z), null, [104, 140, 78]], ...[0, 1, 2].map(j => [new THREE.IcosahedronGeometry(0.045 - 0.008 * j, 0).translate(x, t + 0.05 * j, z), null, i % 2 ? [244, 240, 255] : [181, 138, 216]])]));
  return S;
}

const LEAVES = {      // each kind's leaves by season (in autumn each tree turns its own colour); a pine is green the year round
  round: {spring: [['#56a652']], summer: [['#3b8246']], autumn: [['#d07f2a'], ['#b0412c'], ['#c9a62c'], ['#86923f']]},
  birch: {spring: [['#7bbd60']], summer: [['#61a652']], autumn: [['#dcb93c'], ['#e6c64e']]},
  willow: {spring: [['#86b257']], summer: [['#71a04c']], autumn: [['#b8ae4c']]},
  pine: {spring: [['#2e6346']], summer: [['#2e6346']], autumn: [['#2e6346']], winter: [['#2b5240']]},
  bush: {spring: [['#5aa457']], summer: [['#4d9450']], autumn: [['#a8843f']]},
};
const TWIGS = {round: [116, 94, 74], birch: [150, 128, 112], willow: [142, 122, 78]};      // the colour of a kind's twigs in winter
/* No two trees of a wood are quite the same green. */
const leafC = (kind, season, pick) => { const set = LEAF[kind][season] || LEAF[kind].autumn; return set[pick % set.length]; };
const toned = (c, s) => { const k = 1.4 + 0.3 * (chance(s.tx, s.ty, 300 + s.n) - 0.5), t = 0.09 * (chance(s.tx, s.ty, 310 + s.n) - 0.5); return [c[0] * k * (1 + t), c[1] * k, c[2] * k * (1 - t)].map(v => Math.min(255, v)); };
const leafOf = (kind, season, pick) => { const set = LEAVES[kind][season] || LEAVES[kind].autumn; return hex(set[pick % set.length][0]); };
const BEFORE = {spring: 'winter', summer: 'spring', autumn: 'summer', winter: 'autumn'};

const SIDE = 12;                 // tiles a square of the land is wide: its trees and its grass are drawn together, or not at all
const PLAIN = 9, PLAINER = 4.4, PLAINEST = 1.9;       // pixels to a metre under which a square is drawn with shapes of fewer faces, of fewer still, and of the fewest
const CLOSE = 27;                // metres round whoever looks where trees are drawn leaf by leaf
const MOST = 430000;             // triangles all the trees in the picture may have together
const sees = new THREE.Frustum(), faces = g => (g.index ? g.index.count : g.attributes.position.count) / 3;
export function makePlants(land, W, o = {}) {
  const {w, h, T} = land, S = shapes(o.low), F = o.low ? S : shapes(false, true), fine = !o.low;
  const kinds = ['round', 'birch', 'pine', 'willow'], E = fine ? treeShapes(3) : null, N = fine ? treeShapes(0) : null, H = fine ? treeShapes(1.5) : null, more = {};      // (E: for the far side of the valley; N: for close by)
  if (fine) {                    // (the lighter picture keeps its plain crowns: a processor has no time for leaves)
    const old = ['bush', 'twigs', 'boulder', 'stones', 'ore', 'rubble', 'reeds', 'herbs', 'log'], b = bushShape(), f = fallenTree();
    for (const k of kinds) { for (const g of [S[k], F[k]]) { g.wood.dispose(); g.crown.dispose(); } }
    for (const k of old) S[k].dispose();
    Object.assign(S, treeShapes(1), stony(), {bush: b.crown, twigs: b.bare, log: f.wood, fallen: f.crown, herbLeaf: herbShape()}); Object.assign(F, treeShapes(2));
  }
  const group = new THREE.Group(); group.name = 'plants';
  const world = W.look || null;
  let nodes = [], cleared = new Set(), L = {season: 'summer', from: 'spring', mix: 1, snow: 0, wind: 0};      // (cleared: the tiles where the town has built: nothing grows through a wall)
  // every place a tree can stand: on a tile of forest, a few to a tile, round its middle (the middle itself stays free: that is where one stands to fell them)
  const spots = [];        // {x, y (tiles), tx, ty (its tile on the land, mirrored if beyond the edge), kind, size, turn, n (which of its tile's), far (beyond the edge)}
  const out = o.low ? 3 : 8;
  for (let ty = -out; ty < h + out; ty++) for (let tx = -out; tx < w + out; tx++) {
    if (land.ch(tx, ty) !== 'f') continue;
    const far = tx < 0 || ty < 0 || tx >= w || ty >= h, kind = treeKind(land.mir(tx, w), land.mir(ty, h), world), turn0 = chance(tx, ty, 31) * 6.2832;
    for (let n = 0; n < (far ? 2 : 3); n++) {
      const a = turn0 + n * 2.094 + (chance(tx, ty, 40 + n) - 0.5) * 0.9, r = 0.24 + 0.17 * chance(tx, ty, 50 + n);
      spots.push({x: tx + Math.cos(a) * r, y: ty + Math.sin(a) * r, tx, ty, kind, n, far, size: 0.78 + 0.5 * chance(tx, ty, 60 + n), turn: chance(tx, ty, 70 + n) * 6.2832, pick: Math.floor(chance(tx, ty, 80 + n) * 8)});
    }
  }
  const mats = {
    wood: weathered(new THREE.MeshLambertMaterial({vertexColors: true}), {sway: 0.35, from: 1.5, tall: 8, snow: 0.8, surface: fine}),
    crown: weathered(new THREE.MeshLambertMaterial({vertexColors: true}), {sway: 1, from: 1.5, tall: 8}),
    ...(fine ? {leaf: weathered(new THREE.MeshLambertMaterial({...LEAFY, map: leafPicture()}), {sway: 1, from: 1.5, tall: 8, leaf: true, close: true}),
      near: weathered(new THREE.MeshLambertMaterial({...LEAFY, map: leafPicture()}), {sway: 1, from: 1.5, tall: 8, leaf: true}), rock: weathered(new THREE.MeshLambertMaterial({vertexColors: true}), {surface: true}),
      low: weathered(new THREE.MeshLambertMaterial({...LEAFY, map: leafPicture()}), {sway: 0.6, from: 0, tall: 2, leaf: true}),
      leafShade: leafDepth({sway: 1, from: 1.5, tall: 8}), lowShade: leafDepth({sway: 0.6, from: 0, tall: 2})} : {}),
    still: weathered(new THREE.MeshLambertMaterial({vertexColors: true})),
    reed: weathered(new THREE.MeshLambertMaterial({vertexColors: true}), {sway: 5, from: 0, tall: 2.2, snow: 0.5}),
    plain: new THREE.MeshLambertMaterial({vertexColors: true}),
    berry: new THREE.MeshLambertMaterial({color: 0xffffff}),
    ring: new THREE.MeshBasicMaterial({color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false}),
  };
  const inst = (geo, mat, cap, shadow = true) => { const m = new THREE.InstancedMesh(geo, mat, Math.max(1, cap)); m.count = 0; m.castShadow = shadow; m.receiveShadow = true; group.add(small(m)); return m; };
  const cap = spots.length, M = {};
  // what stands everywhere, by squares of the land: name -> the square's number -> what is drawn there
  const across = Math.ceil((w + 2 * out) / SIDE), square = (tx, ty) => Math.floor((ty + out) / SIDE) * across + Math.floor((tx + out) / SIDE), wide = [], sets = {};
  const count = (list, of) => { const n = new Map(); for (const s of list) { const k = of(s); n.set(k, (n.get(k) || 0) + 1); } return n; };
  const many = (name, geo, plain, mat, most, times = 1, shadow = true, least = 0, shade = null) => {
    const set = sets[name] = new Map();
    for (const [sq, n] of most) { const m = inst(geo, mat, n * times, shadow); m.boundingSphere = null; m.userData.small = false; m.visible = false; if (shade) { m.customDepthMaterial = shade; thinShade(m); } const [k0, k1] = name.split('.'), tree = E && k1 && S[k0] && geo === S[k0][k1]; m.userData = {fine: geo, plain, last: tree ? E[k0][k1] : null, half: tree ? H[k0][k1] : null, small: false, least}; set.set(sq, m); wide.push(m);
      if (tree) {                // its shadow is thrown by plainer ones in the same places, close by and far off (sunlight.js)
        m.castShadow = false;
        m.userData.shades = [H[k0][k1], E[k0][k1]].map((g, part) => { const s = shadeOnly(new THREE.InstancedMesh(g, mat, 1), part, NOWHERE); s.instanceMatrix = m.instanceMatrix; s.count = 0; if (shade) { s.customDepthMaterial = shade; thinShade(s); } group.add(s); return s; });
      }
    }
  };
  for (const s of spots) { if (!S[s.kind]) s.kind = 'round'; s.sq = square(s.tx, s.ty); }
  for (const k of ['round', 'birch', 'pine', 'willow']) { const most = count(spots.filter(s => s.kind === k), s => s.sq); many(k + '.wood', S[k].wood, F[k].wood, mats.wood, most); many(k + '.crown', S[k].crown, F[k].crown, mats.leaf || mats.crown, most, 1, true, 0, mats.leafShade); if (fine && !S[k].green) many(k + '.bare', S[k].bare, F[k].bare, mats.leaf, most, 1, true, 0, mats.leafShade); }
  for (const k of fine ? kinds : []) { more[k] = inst(N[k].crown, mats.near, 90, false); if (N[k].bare) more[k + '.bare'] = inst(N[k].bare, mats.near, 90, false); }      // (their shadows are the others')
  M.stump = inst(S.stump, mats.still, cap); M.log = inst(S.log, mats.rock || mats.still, 64); if (fine) { M.fallen = inst(S.fallen, mats.low, 64); M.fallen.customDepthMaterial = mats.lowShade; }
  const few = 1200;
  M.bush = inst(S.bush, mats.low || mats.crown, few); M.twigs = inst(S.twigs, mats.low || mats.still, few, false); if (fine) M.bush.customDepthMaterial = mats.lowShade; M.berry = inst(S.berry, mats.berry, few * 5, false);
  const rock = mats.rock || mats.still, lumps = ['boulder', ...(fine ? ['boulder1', 'boulder2'] : [])]; for (const k of lumps) M[k] = inst(S[k], rock, few); M.stones = inst(S.stones, rock, few, false); M.ore = inst(S.ore, rock, 400); if (fine) M.herbLeaf = inst(S.herbLeaf, mats.low, 800, false); M.clay = inst(S.clay, mats.plain, 400, false); M.pit = inst(S.pit, mats.plain, 400, false);
  M.reeds = inst(S.reeds, mats.reed, 800, false); M.stubble = inst(S.stubble, mats.plain, 800, false); M.herbs = inst(S.herbs, mats.still, 800, false); M.hive = inst(S.hive, mats.still, 16); M.rubble = inst(S.rubble, rock, 64);
  M.ring = inst(S.ring, mats.ring, 400, false); M.ring.receiveShadow = false; M.ring.renderOrder = 4;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), sc = new THREE.Vector3(), c3 = new THREE.Color();
  const put = (mesh, x, y, size, turn, colour, sy = size, lift = 0) => {
    if (mesh.count >= mesh.instanceMatrix.count) return;
    q.setFromAxisAngle(up, turn); v.set(x * T, land.ground(x, y) + lift, y * T); sc.set(size, sy, size);
    mesh.setMatrixAt(mesh.count, m4.compose(v, q, sc));
    if (colour) { const l = lin(colour); mesh.setColorAt(mesh.count, c3.setRGB(l[0], l[1], l[2])); }
    mesh.count++;
  };
  /* A rock lies in the ground it lies on: tilted with the slope, and the deeper in it the steeper that is. */
  const tip = new THREE.Quaternion(), out1 = new THREE.Vector3();
  const bed = (mesh, x, y, size, turn, colour, deep = 0.12) => {
    if (mesh.count >= mesh.instanceMatrix.count) return;
    const e = 0.16, dx = (land.ground(x + e, y) - land.ground(x - e, y)) / (2 * e * T), dz = (land.ground(x, y + e) - land.ground(x, y - e)) / (2 * e * T), steep = Math.hypot(dx, dz);
    if (fine && steep > 1.5) return;                            // (nothing keeps lying on a sheer face)
    out1.set(-dx, 1, -dz).normalize(); tip.setFromUnitVectors(up, out1); q.setFromAxisAngle(up, turn).premultiply(tip);
    const sink = size * (deep + 0.5 * Math.min(1, steep * 0.7));
    v.set(x * T - out1.x * sink, land.ground(x, y) - out1.y * sink, y * T - out1.z * sink); sc.set(size, size, size);
    mesh.setMatrixAt(mesh.count, m4.compose(v, q, sc));
    if (colour) { const l = lin(colour), k = 1 - 0.42 * clamp01(steep * 0.9 - 0.45); mesh.setColorAt(mesh.count, c3.setRGB(l[0] * k, l[1] * k, l[2] * k)); }      // (on a steep face it is of the dark rock it came off)
    mesh.count++;
  };
  const counts = {trees: 0, stumps: 0, bushes: 0, reeds: 0, boulders: 0};
  /* What a square holds has changed: where it lies now, and that it is to be sent to the graphics card anew. */
  function settle(list) {
    for (const m of list) { m.boundingSphere = null; if (m.count) { m.computeBoundingSphere(); m.boundingSphere.radius += 1; } m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }
  /* (0.6) What stands in the way of whoever walks, as it is drawn: tree trunks, stumps, boulders, by tile ("x,y" ->
     [[x, y (tiles), how far round it nobody passes (metres)]]). The lighter picture draws fewer trees: fewer are in the way. */
  const TRUNK = {round: 0.32, birch: 0.17, pine: 0.27, willow: 0.44};
  let obst = new Map(), obstSig = 0, dug = [];      // (dug: where clay is taken: bare earth for the ground to show, [x, y (tiles), metres])
  const block = (x, y, r) => { const k = Math.round(x) + ',' + Math.round(y), list = obst.get(k); if (list) list.push([x, y, r]); else obst.set(k, [[x, y, r]]); obstSig = (Math.imul(obstSig, 31) + Math.round(x * 97 + y * 7919 + r * 1009)) | 0; };
  /* Everything set down anew: after the town has taken something, or the season has moved on. */
  function rebuild() {
    for (const m of Object.values(M)) m.count = 0;
    for (const m of wide) m.count = 0;
    obst = new Map(); obstSig = 0; dug = [];
    const at = new Map(nodes.map(n => [n[0] + ',' + n[1], n]));
    const winter = L.season === 'winter' ? L.mix : L.from === 'winter' ? 1 - L.mix : 0, leafy = 1 - winter, k = Math.sqrt(Math.max(0, leafy));
    const from = L.from || BEFORE[L.season] || L.season;
    const leaf = (kind, pick) => {
      const of = fine ? leafC : leafOf, a = of(kind, from === 'winter' ? 'autumn' : from, pick), b = of(kind, L.season === 'winter' ? 'autumn' : L.season, pick);
      return L.mix >= 1 ? b : mix3(a, b, L.mix);
    };
    counts.trees = counts.stumps = 0; air.leaf.value = leafy;
    for (const s of spots) {
      s.tint = s.bare = null;
      if (!s.far && cleared.has(s.tx + ',' + s.ty)) continue;      // (the town's wall or a building stands here)
      const node = s.far ? null : at.get(s.tx + ',' + s.ty), tree = node && node[2] === 'tree';
      if (node && !tree && node[2] !== 'herbs' && node[2] !== 'honey' && node[2] !== 'loose') continue;      // (something else has its place on this tile of the forest)
      if (o.low && !tree && s.n > 0) continue;                 // (the lighter picture: one tree to a tile of forest, and the stands the town fells)
      const shape = S[s.kind] || S.round;
      if (tree && node[4] === 'fallen') { if (s.n === 0) { put(M.log, s.x, s.y, s.size, s.turn, [255, 255, 255]); if (fine) put(M.fallen, s.x, s.y, s.size, s.turn, [196, 168, 96]); } continue; }       // a tree the storm felled lies there
      if (tree && s.n >= Math.ceil(node[3] / 4)) { put(M.stump, s.x, s.y, s.size, s.turn, [255, 255, 255]); counts.stumps++; if (!s.far) block(s.x, s.y, 0.3 * s.size); continue; }      // felled: a stump
      put(sets[s.kind + '.wood'].get(s.sq), s.x, s.y, s.size, s.turn, [255, 255, 255]);
      if (!s.far) block(s.x, s.y, (TRUNK[s.kind] || 0.3) * s.size);
      const full = shape.green ? 1 : k;
      if (fine) {
        if (!shape.green && leafy < 0.97) put(sets[s.kind + '.bare'].get(s.sq), s.x, s.y, s.size, s.turn, s.bare = TWIGS[s.kind]);
        if (full > 0.06) put(sets[s.kind + '.crown'].get(s.sq), s.x, s.y, s.size, s.turn, s.tint = toned(shape.green ? leafC('pine', winter > 0.5 ? 'winter' : 'summer', 0) : leaf(shape.leaf, s.pick), s));
      } else if (full > 0.06) {
        put(sets[s.kind + '.crown'].get(s.sq), s.x, s.y, s.size * (0.35 + 0.65 * full), s.turn, shape.green ? leafOf('pine', winter > 0.5 ? 'winter' : 'summer', 0) : leaf(shape.leaf, s.pick), s.size * (0.3 + 0.7 * full), shape.green ? 0 : s.size * shape.tall * 0.45 * (1 - full));
      }
      counts.trees++;
    }
    counts.bushes = counts.reeds = counts.boulders = 0;
    for (const n of nodes) {
      const [x, y, kind, stock, state] = n, turn = chance(x, y, 90) * 6.2832, size = 0.85 + 0.3 * chance(x, y, 91);
      if (kind === 'berries') {
        const dead = state === 'blight';
        if (k < 1 || dead) put(M.twigs, x, y, size, turn, fine ? [124, 98, 72] : [255, 255, 255]);
        if (k > 0.06 || dead) put(M.bush, x, y, size * (dead ? 0.85 : fine ? 1 : 0.35 + 0.65 * k), turn, dead ? [139, 122, 90] : leaf('bush', 0));
        if (stock && !dead) for (let i = 0; i < Math.max(2, Math.min(5, stock)); i++) { const a = turn + i * 1.26, r = 0.72 * size; put(M.berry, x + Math.cos(a) * r / T, y + Math.sin(a) * r / T, size, 0, [194, 47, 75], size, (0.55 + 0.25 * (i % 3)) * size); }
        counts.bushes++;
      } else if (kind === 'boulder') { bed(stock ? M[lumps[Math.floor(chance(x, y, 92) * lumps.length)]] : M.stones, x, y, size * (stock ? 1.1 : 1), turn, [146, 143, 136], stock ? 0.14 : 0.04); counts.boulders++; if (stock) block(x, y, 1.2 * size * 1.1); }
      else if (kind === 'ore') { bed(stock ? M.ore : M.stones, x, y, size, turn, stock ? [255, 255, 255] : [104, 98, 96], stock ? 0.12 : 0.04); if (stock) block(x, y, 1.1 * size); }
      else if (kind === 'clay') { bed(stock ? M.clay : M.pit, x, y, size, turn, [255, 255, 255], 0); dug.push([x, y, (stock ? 1.7 : 2.0) * size]); }
      else if (kind === 'reeds') { put(stock ? M.reeds : M.stubble, x, y, size, turn, winter > 0.5 ? [183, 173, 138] : L.season === 'autumn' && L.mix > 0.5 ? [168, 154, 82] : [95, 154, 72]); counts.reeds++; }
      else if (kind === 'herbs') { if (stock) { put(M.herbs, x, y, size * 1.2, turn, winter > 0.5 ? [214, 190, 150] : [255, 255, 255]); if (fine && winter < 0.5) put(M.herbLeaf, x, y, size * 1.2, turn, [150, 196, 104]); } }
      else if (kind === 'hive') { put(M.hive, x, y, 1, turn, [255, 255, 255]); block(x, y, 0.55); }
      else if (kind === 'rubble') { if (stock) put(M.rubble, x, y, 0.8 + Math.min(1, stock / 24), turn, [255, 255, 255]); }
      else if (kind === 'fish' && stock) { const [lvl] = land.water(x, y); if (!Number.isNaN(lvl) && M.ring.count < M.ring.instanceMatrix.count) { v.set(x * T, lvl + 0.05, y * T); sc.set(1, 1, 1); M.ring.setMatrixAt(M.ring.count++, m4.compose(v, q.identity(), sc)); } }
    }
    for (const m of Object.values(M)) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    settle(wide); beside = null;
  }
  let sig = '', nodesV = null, beside = null;
  /* The trees round whoever looks, drawn leaf by leaf (and their plainer selves left out: kit.js `close`). */
  function closeBy(p, wide) {
    const over = p.y - land.ground(p.x / T, p.z / T), r2 = wide * wide - Math.max(0, over - 7) ** 2, r = r2 > 0 ? Math.sqrt(r2) : -1;
    if (beside && Math.abs(beside[2] - r) < 1 && Math.hypot(p.x - beside[0], p.z - beside[1]) < 1.5) return;
    beside = [p.x, p.z, r]; air.close.value.set(p.x, p.z, r);
    for (const m of Object.values(more)) m.count = 0;
    if (r > 0) for (const s of spots) {
      if ((!s.tint && !s.bare) || Math.hypot(s.x * T - p.x, s.y * T - p.z) >= r) continue;
      if (s.tint) put(more[s.kind], s.x, s.y, s.size, s.turn, s.tint);
      if (s.bare) put(more[s.kind + '.bare'], s.x, s.y, s.size, s.turn, s.bare);
    }
    for (const m of Object.values(more)) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }
  return {group, counts, spots: spots.length,
    /* What grows now: the frame's list of nodes ([x, y, kind, stock, state?]), and its number. */
    setNodes(list, version) { nodes = list || []; nodesV = version; rebuild(); },
    /* Where the town has built (keys 'x,y'): the trees of those tiles are gone. */
    setCleared(keys) { cleared = new Set(keys); rebuild(); },
    /* (0.6) What stands in the way on a tile and round it: [[x, y (tiles), metres]]. */
    obstaclesAt(tx, ty) { const out = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const l = obst.get((tx + dx) + ',' + (ty + dy)); if (l) out.push(...l); } return out; },
    /* All of it by tile, and a number that is another one when something of it has changed: for the ground under it (ground.js). */
    trunks: () => [obst, obstSig],
    dug: () => dug,
    /* The look of the moment: the season coming in, and with it the leaves. */
    recolor(look) {
      const s = [look.season, look.from, Math.round(look.mix * 24)].join();
      L = look;
      if (s === sig) return false;
      sig = s; rebuild();
      return true;
    },
    /* What is too small to see from where the camera is, square by square, is left out, and what is far off drawn with
       fewer faces. tall: pixels the picture is high. (What is out of sight altogether three.js leaves out by itself.) */
    view(camera, tall, less) {      // (less: fewer and larger leaves, where a computer is slow)
      const k = tall / (2 * Math.tan(camera.fov * Math.PI / 360)) * (less ? 0.45 : 1), p = camera.position;
      if (fine) closeBy(p, less ? CLOSE * 0.5 : CLOSE);
      const shapeFor = (u, px) => (u.last && px < PLAINEST ? u.last : px < PLAINER ? u.plain : u.half && px < PLAIN ? u.half : u.fine);
      for (const m of wide) {
        const u = m.userData, b = m.boundingSphere;
        if (u.shades) for (const s of u.shades) { s.count = m.count; s.visible = m.count > 0; s.userData.casts = b; }
        if (!m.count) continue;
        u.px = k / Math.max(1, b.center.distanceTo(p) - b.radius);
        if (u.least) m.visible = u.px > u.least;
        if (u.shades) u.shades[0].geometry = u.px < PLAINER ? u.last : u.half;
      }
      // where many trees are near at once (at the edge of a wood, on a large screen) all of them are a little plainer, so that together they never take more than their share
      let share = 1;
      if (fine) {
        sees.setFromProjectionMatrix(m4.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem, camera.reversedDepth);
        const there = wide.filter(m => m.count && m.userData.last && sees.intersectsSphere(m.boundingSphere));
        for (let i = 0; i < 9; i++, share *= 0.85) { counts.leaves = 0; for (const m of there) counts.leaves += m.count * faces(shapeFor(m.userData, m.userData.px * share)); if (counts.leaves <= MOST) break; }
      }
      for (const m of wide) if (m.count && m.userData.plain) m.geometry = shapeFor(m.userData, m.userData.px * share);
    },
    dispose() {
      for (const m of [...Object.values(M), ...Object.values(more), ...wide]) { for (const s of m.userData.shades || []) s.dispose(); m.dispose(); }
      const away = o2 => { for (const g of Object.values(o2 || {})) if (g.dispose) g.dispose(); else for (const q of [g.wood, g.crown, g.bare]) if (q) q.dispose(); };
      away(S); if (F !== S) away(F); away(E); away(N); away(H);
      for (const m of Object.values(mats)) m.dispose();
    }};
}
