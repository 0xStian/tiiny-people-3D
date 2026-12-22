/* Inside the houses: the room of every kind of building that has one, with what stands in it, and where whoever is
   inside sleeps, sits, eats and works.

   A timber house is one room: its beds at the back, a stove, a table. A house of brick has a hearth room and, behind
   a low wall, a room to sleep in. A house of two floors has the hearth and the table downstairs, stairs along its
   back wall, and the beds upstairs. A shelter has its three beds; the workshop its benches, the smithy its forge and
   anvil, the weaver's hut its loom and wheel; the store its counter and, on its shelves, what it holds; the tavern
   its tables, its hearth and its barrels; the mill its stones and its oven; the school its benches and its board.

   A room is made only for a building that is looked into (buildings.js), from the same few things: all of it is
   shapes made in code. It is measured in metres, in the building's own measure: x to its right, z to its front
   (where the door is), y up from its floor. What comes back says where people go in it:

     spots: [{role, x, z, y, head, pose, kid, hold}]
       role  'bed' (to sleep in), 'table' (a seat at the table), 'fire' (a seat by the hearth), 'work' (a place of
             work), 'counter' (behind it), 'guest' (where whoever comes in stands or sits)
       x, z  where the feet are;  y: how high over the building's floor;  head: which way the figure looks, in the
             building's own measure (0: to its front)
       pose  'lie' | 'seat' | '' (standing);  hold: what the hands do there ('hammer', 'loom', 'wheel', 'stir', 'eat')
     hearth: [x, y, z] where its fire burns (the light of the room at night), or null
     candle: [x, y, z] the flame of a candle in it (its light where no fire burns), or null
     door:   {side, u, w}: its door, for whoever walks in */
import { THREE, mix3 } from './kit.js';
import { TH, at, hsl, shadeOf, as, BRICK, STONE, DARKSTONE, IRON, WHITE, CREAM, BRASS, PLANK } from './structures.js';
import { MADE } from './kit.js';

const WOOD = [158, 118, 76], DARK = [107, 74, 43], PALE = [205, 172, 122], LINEN = [236, 228, 208], STRAW = [214, 190, 120], COPPER = [176, 112, 70], SOOTY = [52, 46, 42], CLAY = [168, 98, 63], GREY = [150, 146, 138];
const FLOOR = 0.05;      // how thick a floor lies on what carries it
export const ROOMY = new Set(['house', 'shelter', 'store', 'workshop', 'weaver', 'smithy', 'healer', 'tavern', 'lodge', 'hut', 'mill', 'school']);
/* Has this building a room that can be looked into just now? (Not a site, not one that is being raised; a great
   work, once its walls and its roof are up.) */
export const roomy = b => !!b && ROOMY.has(b.kind) && !!b.done && !b.up && (b.kind !== 'mill' && b.kind !== 'school' ? true : (b.level || 1) >= 2);
/* How many floors of it can be looked into. */
export const storeys = b => (b && b.kind === 'house' && (b.level || 1) >= 3 ? 2 : 1);

/* What a room is furnished from. Everything is set on the floor of the room that is looked into (y0). */
function things(K, y0, ceil) {
  const spots = [], out = {spots, hearth: null, candle: null};
  const turned = (x, z, t, lx, lz) => [x + lx * Math.cos(t) + lz * Math.sin(t), z - lx * Math.sin(t) + lz * Math.cos(t)];
  const spot = (role, x, z, head, o = {}) => { spots.push({role, x, z, y: y0 + (o.up || 0), head, pose: o.pose || '', kid: !!o.kid, hold: o.hold || '', n: spots.length}); return F; };
  const set = (x, z, t, fn) => K.within(at(x, y0, z, t), fn);
  /* Is the wall behind something cut down (it stands at x, z, turned t, its back at its own -z)? Then what stands
     against it is no higher than the wall is now: so nothing tall hides the room. */
  const lowered = (t) => { const bx = -Math.sin(t), bz = -Math.cos(t); return !!(K.open && K.open.cut[Math.abs(bz) > Math.abs(bx) ? (bz > 0 ? 's' : 'n') : bx > 0 ? 'e' : 'w']); };
  const F = {out, spot, y0, ceil, lowered,
    /* The floor, wall to wall. */
    floor(a, c, col) { K.box(2 * a - 2 * TH + 0.02, FLOOR + 0.02, 2 * c - 2 * TH + 0.02, col, 0, y0 - FLOOR - 0.02, 0); return F; },
    /* Plaster or boards on the inner face of the walls that stand behind the room; where somebody walks in, the way
       through the door stays free (0.9.1). */
    lining(a, c, col, from = 0, to = ceil - y0, out = 0.015) {
      for (const s of ['s', 'n', 'e', 'w']) {
        const half = (s === 's' || s === 'n' ? a : c) - TH, ways = K.open && K.open.walk && K.lv.base < 0.1 ? K.doors.filter(d => d.side === s && Math.abs(d.a - a) + Math.abs(d.c - c) < 0.01).sort((p, q) => p.u - q.u) : [];
        const piece = (u0, u1, y, y1) => { if (u1 - u0 > 0.02 && y1 - y > 0.02) K.inside(s, a, c, (u0 + u1) / 2, y, u1 - u0, y1 - y, col, out); };
        let u = -half;
        for (const d of ways) { const l = d.u - d.w / 2 - 0.02, r = d.u + d.w / 2 + 0.02; piece(u, l, y0 + from, y0 + to); piece(l, r, Math.max(y0 + from, d.h), y0 + to); u = r; }
        piece(u, half, y0 + from, y0 + to);
      }
      return F;
    },
    rug(x, z, w, d, col, t = 0) { set(x, z, t, () => { K.box(w, 0.02, d, col, 0, 0, 0); K.box(w - 0.24, 0.025, d - 0.24, shadeOf(col, 1.18), 0, 0, 0); }); return F; },
    /* A bed, its head at its own back (-z): w wide, l long. o: {hue (its blanket), two (a bed for two), kid}. */
    bed(x, z, t, o = {}) {
      const w = o.two ? 1.5 : o.kid ? 0.78 : 0.92, l = o.kid ? 1.5 : 1.95, cover = hsl(o.hue == null ? 28 : o.hue, 0.42, 0.5);
      set(x, z, t, () => {
        for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) K.box(0.08, 0.3, 0.08, DARK, sx * (w / 2 - 0.06), 0, sz * (l / 2 - 0.08));
        K.box(w - 0.03, 0.16, l - 0.03, WOOD, 0, 0.18, 0); K.box(w - 0.06, 0.14, l - 0.08, LINEN, 0, 0.32, 0);
        K.box(w, 0.92, 0.06, DARK, 0, 0, -l / 2 + 0.03); K.box(w, 0.52, 0.05, DARK, 0, 0, l / 2 - 0.025);
        for (const px of o.two ? [-0.36, 0.36] : [0]) K.box(o.two ? 0.56 : w - 0.3, 0.09, 0.3, WHITE, px, 0.46, -l / 2 + 0.27);
        K.box(w - 0.02, 0.035, l * 0.6, cover, 0, 0.46, l * 0.2 - 0.03); K.box(w, 0.045, 0.18, shadeOf(cover, 1.25), 0, 0.46, -l * 0.1 + 0.045);
      });
      for (const px of o.two ? [-0.36, 0.36] : [0]) { const [sx, sz] = turned(x, z, t, px, l / 2 - (o.kid ? 0.16 : 0.12)); spot('bed', sx, sz, t, {pose: 'lie', up: 0.46, kid: o.kid}); spots[spots.length - 1].hue = o.hue == null ? 28 : o.hue; }
      return F;
    },
    chest(x, z, t, col = DARK) { set(x, z, t, () => { K.box(0.8, 0.4, 0.44, col, 0, 0, 0); K.box(0.84, 0.1, 0.48, shadeOf(col, 0.84), 0, 0.4, 0); K.box(0.1, 0.12, 0.03, BRASS, 0, 0.3, 0.23); }); return F; },
    /* A table with what is on it. on: 'meal' (bowls and bread), 'candle', 'work' (a board, a jug). */
    table(x, z, t, w, d, o = {}) {
      set(x, z, t, () => {
        K.box(w, 0.06, d, WOOD, 0, 0.7, 0);
        for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) K.box(0.07, 0.7, 0.07, DARK, sx * (w / 2 - 0.08), 0, sz * (d / 2 - 0.08));
        if (o.on === 'meal') { K.ball(0.13, [201, 156, 92], 0, 0.82, 0, 0.6, 3, 1); for (const [bx, bz] of [[-w / 2 + 0.2, 0], [w / 2 - 0.2, 0], [0, -d / 2 + 0.17], [0, d / 2 - 0.17]].slice(0, o.bowls || 2)) K.cyl(0.1, 0.06, 0.06, CLAY, bx, 0.76, bz, 7); K.cyl(0.06, 0.07, 0.16, [176, 150, 112], w / 2 - 0.28, 0.76, d / 2 - 0.2, 6); }
        if (o.on === 'candle' || o.candle) { if (!out.candle) { const [cx, cz] = turned(x, z, t, -w / 2 + 0.18, -d / 2 + 0.16); out.candle = [cx, y0 + 1.06, cz]; } K.cyl(0.07, 0.08, 0.03, BRASS, -w / 2 + 0.18, 0.76, -d / 2 + 0.16, 6); K.cyl(0.02, 0.02, 0.14, CREAM, -w / 2 + 0.18, 0.79, -d / 2 + 0.16, 5); K.put(new THREE.ConeGeometry(0.025, 0.07, 5).translate(0, 0.035, 0), at(-w / 2 + 0.18, 0.93, -d / 2 + 0.16), 'lamp'); }
      });
      return F;
    },
    /* A seat. kind: 'stool' | 'chair' | 'bench' (len long). `role`: a place at it, facing `face` (in its own measure; 0: its front). */
    stool(x, z, role = '', head = 0, o = {}) { set(x, z, 0, () => { K.cyl(0.18, 0.18, 0.05, WOOD, 0, 0.4, 0, 8); for (let i = 0; i < 3; i++) K.bar([Math.cos(i * 2.094) * 0.1, 0.4, Math.sin(i * 2.094) * 0.1], [Math.cos(i * 2.094) * 0.17, 0, Math.sin(i * 2.094) * 0.17], 0.045, DARK); }); if (role) spot(role, x, z, head, {pose: 'seat', ...o}); return F; },
    chair(x, z, head, role = '', o = {}) { set(x, z, head, () => { K.box(0.42, 0.05, 0.42, WOOD, 0, 0.4, 0); for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) K.box(0.05, sz < 0 ? 0.98 : 0.4, 0.05, DARK, sx * 0.18, 0, sz * 0.18); K.box(0.42, 0.26, 0.04, WOOD, 0, 0.68, -0.19); }); if (role) spot(role, x, z, head, {pose: 'seat', ...o}); return F; },
    bench(x, z, t, len, roles = [], o = {}) {
      set(x, z, t, () => { K.box(len, 0.06, 0.34, WOOD, 0, 0.39, 0); for (const sx of [-1, 1]) K.box(0.07, 0.39, 0.3, DARK, sx * (len / 2 - 0.16), 0, 0); });
      roles.forEach(([role, along, face], i) => { const [sx, sz] = turned(x, z, t, along, 0); spot(role, sx, sz, t + face, {pose: 'seat', ...o}); });
      return F;
    },
    /* A fireplace against a wall, its back at its own back (-z): piers, a mantel, and its breast up to the ceiling
       (where its wall is cut down, as far as the mantel). */
    hearth(x, z, t, o = {}) {
      const col = o.col || as(MADE.bricks, [156, 100, 80]), w = o.w || 1.5, cut = lowered(t);
      set(x, z, t, () => {
        K.box(w + 0.3, 0.07, 1.05, as(MADE.blocks, [140, 134, 124]), 0, 0, 0.14);
        for (const sx of [-1, 1]) K.box(0.3, 1.2, 0.62, col, sx * (w / 2 - 0.15), 0, 0);
        K.box(w - 0.04, 1.19, 0.12, SOOTY, 0, 0, -0.24); K.box(w + 0.14, 0.14, 0.72, as(MADE.blocks, [128, 122, 112]), 0, 1.2, 0);
        if (!cut) K.box(w - 0.34, Math.max(0.1, ceil - y0 - 1.34), 0.5, col, 0, 1.34, -0.06);
        K.lie(0.07, 0.62, [84, 60, 42], 0, 0.07, 0.02, 0.2); K.lie(0.06, 0.55, [64, 46, 34], 0.03, 0.07, -0.1, -0.25);
        if (K.fine) K.flame(0.36, 0.02, 0.17, 0.02); else K.ember(new THREE.ConeGeometry(0.17, 0.5, 6).translate(0, 0.25, 0), at(-0.1, 0.16, -0.02)); if (!K.fine) K.ember(new THREE.ConeGeometry(0.13, 0.38, 6).translate(0, 0.19, 0), at(0.16, 0.16, 0.0));
        if (o.pot) { K.bar([-0.42, 1.0, 0], [0.42, 1.0, 0], 0.04, IRON); K.bar([0.05, 1.0, 0], [0.05, 0.7, 0], 0.025, IRON); K.ball(0.17, [58, 54, 52], 0.05, 0.56, 0, 0.85, 2, 1); }
      });
      const [hx, hz] = turned(x, z, t, 0, 0.25); out.hearth = [hx, y0 + 0.55, hz];
      return F;
    },
    /* An iron stove on its legs, its pipe up through the ceiling. */
    stove(x, z, t) {
      set(x, z, t, () => {
        for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) K.box(0.05, 0.14, 0.05, IRON, sx * 0.2, 0, sz * 0.2);
        K.cyl(0.3, 0.32, 0.72, [58, 56, 58], 0, 0.14, 0, 9); K.cyl(0.33, 0.33, 0.04, [74, 72, 74], 0, 0.86, 0, 9);
        K.cyl(0.07, 0.07, Math.max(0.1, ceil - y0 - 0.9), [66, 64, 66], 0, 0.9, -0.08, 6);
        K.ember(new THREE.BoxGeometry(0.2, 0.16, 0.04), at(0, 0.42, 0.31));
        K.box(0.6, 0.02, 0.62, as(MADE.blocks, [134, 128, 118]), 0, 0, 0.08);
      });
      const [hx, hz] = turned(x, z, t, 0, 0.3); out.hearth = [hx, y0 + 0.5, hz];
      return F;
    },
    /* Boards on a wall, and what stands on them. kind: 'jars' | 'cloth' | 'books' | 'pots' | 'mugs' | 'bread'. */
    shelf(x, z, t, w, o = {}) {
      const low = lowered(t), rows = low ? 1 : o.rows || 2, from = low ? Math.min(o.from || 1.0, 0.35) : o.from || 1.0, kind = o.kind || 'pots', hues = [[176, 88, 70], [92, 132, 96], [212, 180, 96], [98, 118, 158], [196, 140, 92], [150, 104, 150]];
      if (low) o = {...o, legs: true};
      set(x, z, t, () => {
        for (const sx of [-1, 1]) K.box(0.05, from + rows * 0.42 - 0.14, 0.24, DARK, sx * (w / 2 - 0.025), o.legs ? 0 : from - 0.1, 0);
        for (let r = 0; r < rows; r++) {
          const y = from + r * 0.42; K.box(w - 0.02, 0.04, 0.26, WOOD, 0, y, 0);
          const n = Math.max(2, Math.floor(w / (kind === 'cloth' ? 0.34 : 0.26)));
          for (let i = 0; i < n; i++) {
            const px = -w / 2 + 0.16 + i * (w - 0.32) / Math.max(1, n - 1), c = hues[(i * 3 + r * 5 + (o.seed || 0)) % hues.length];
            if ((i + r + (o.seed || 0)) % 5 === 4 && !o.full) continue;
            if (kind === 'jars') { K.cyl(0.055, 0.065, 0.15, i % 3 ? CLAY : [122, 150, 140], px, y + 0.04, 0, 6); K.cyl(0.035, 0.035, 0.03, DARK, px, y + 0.19, 0, 5); }
            else if (kind === 'cloth') K.lie(0.085, 0.24, c, px, y + 0.04, 0, Math.PI / 2, 7);
            else if (kind === 'books') K.box(0.07, 0.2 + (i % 3) * 0.03, 0.17, c, px, y + 0.04, 0);
            else if (kind === 'mugs') K.cyl(0.05, 0.045, 0.11, i % 2 ? [176, 150, 112] : [146, 120, 90], px, y + 0.04, 0, 6);
            else if (kind === 'bread') K.ball(0.1, [206, 160, 94], px, y + 0.1, 0, 0.6, i, 1);
            else K.cyl(0.07 + (i % 2) * 0.02, 0.05, 0.1 + (i % 3) * 0.03, i % 2 ? CLAY : COPPER, px, y + 0.04, 0, 7);
          }
        }
      });
      return F;
    },
    barrel(x, z, s = 1, lying = false, t = 0) {
      set(x, z, t, () => {
        const g = new THREE.CylinderGeometry(0.3 * s, 0.3 * s, 0.84 * s, 9), hoop = new THREE.CylinderGeometry(0.315 * s, 0.315 * s, 0.05 * s, 9);
        const M = m => (lying ? at(0, 0.32 * s, 0).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)).multiply(m) : at(0, 0.42 * s, 0).multiply(m));
        K.put(g, M(new THREE.Matrix4()), [142, 104, 66]); for (const dy of [-0.28, 0.28]) K.put(hoop.clone(), M(new THREE.Matrix4().makeTranslation(0, dy * s, 0)), [78, 74, 76]);
      });
      return F;
    },
    sack(x, z, col = [204, 186, 150], s = 1) { K.ball(0.26 * s, col, x, y0 + 0.2 * s, z, 0.85, Math.round(x * 7 + z * 3), 1); K.cone(0.07 * s, 0.12 * s, shadeOf(col, 0.86), x, y0 + 0.38 * s, z, 5); return F; },
    crate(x, z, t = 0, s = 1, col = [160, 122, 60], y = 0) { set(x, z, t, () => { K.box(0.56 * s, 0.5 * s, 0.56 * s, col, 0, y, 0); K.box(0.6 * s, 0.05 * s, 0.6 * s, shadeOf(col, 0.78), 0, y + 0.22 * s, 0); }); return F; },
    /* A low wall across the room, with a way through: from x0 to x1 at z, the gap from g0 to g1. */
    partition(x0, x1, z, g0, g1, col, up = 0.95) {
      for (const [p, q] of [[x0, g0], [g1, x1]]) if (q - p > 0.05) K.box(q - p, up, 0.12, col, (p + q) / 2, y0, z);
      for (const g of [g0, g1]) K.box(0.14, up + 0.12, 0.16, DARK, g, y0, z);
      return F;
    },
    /* Stairs up along a wall: from (x, z) rising along its own +x, `n` steps to `rise` in all. */
    stairs(x, z, t, n, rise, run = 0.24, wide = 0.82) {
      set(x, z, t, () => {
        for (let i = 0; i < n; i++) K.box(run + 0.03, 0.05, wide, WOOD, (i + 0.5) * run, (i + 1) * rise / n - 0.05, 0);
        for (const sz of [-1, 1]) K.bar([0, 0.02, sz * (wide / 2 - 0.04)], [n * run, rise - 0.03, sz * (wide / 2 - 0.04)], 0.09, DARK);
        K.bar([0, 0.9, wide / 2], [n * run, rise + 0.85, wide / 2], 0.05, DARK); K.box(0.07, 0.95, 0.07, DARK, 0.02, 0, wide / 2);
      });
      return F;
    },
    set,
  };
  return F;
}

/* The room of each kind. (K, b, e, a, c) -> {spots, hearth}. The floor of the room that is looked into is K.lv.base. */
const ROOM = {
  shelter(F, K, b, e, a, c) {
    F.floor(a, c, as(MADE.boards, [176, 140, 96])).rug(0, 1.1, 1.5, 1.0, [150, 96, 78]);
    [-1.5, 0, 1.5].forEach((x, i) => { F.bed(x, -c + TH + 1.02, 0, {hue: (b.hue == null ? 30 : b.hue) + i * 70}); F.chest(x, -c + TH + 2.32, 0, i % 2 ? [122, 90, 58] : DARK); });
    F.bench(-a + TH + 0.24, 1.35, Math.PI / 2, 1.5, [['fire', -0.36, 0], ['fire', 0.36, 0]]);
    F.table(1.35, 1.45, 0, 0.9, 0.7, {on: 'candle'}).stool(1.35, 0.85, 'table', 0).stool(0.6, 1.45, 'table', Math.PI / 2);
    for (let i = 0; i < 3; i++) K.inside('e', a, c, -1.4 - i * 0.42, F.y0 + 1.5, 0.08, 0.08, DARK, 0.1);      // pegs by the door
    K.inside('e', a, c, -1.4, F.y0 + 0.85, 0.3, 0.68, [116, 96, 80], 0.06);                                     // a cloak on one of them
  },
  house(F, K, b, e, a, c) {
    const lv = b.level || 1, hue = b.hue == null ? 30 : b.hue, n = e.n || 0, upper = !!K.open && K.open.storey === 1, ai = a - TH, ci = c - TH;
    const rugC = hsl((hue + 150) % 360, 0.34, 0.44);
    if (lv === 1) {                                                // one room: the beds at the back, a stove, a table
      F.floor(a, c, as(MADE.boards, [182, 146, 100])).rug(0.1, 0.5, 1.6, 1.1, rugC);
      F.bed(-ai + 0.8, -ci + 1.0, 0, {two: true, hue}).bed(ai - 0.44, -ci + 0.78, 0, {kid: true, hue: hue + 60}).bed(ai - 1.3, -ci + 0.78, 0, {kid: true, hue: hue + 200});
      F.chest(-ai + 0.8, -ci + 2.26, 0);
      F.stove(-ai + 0.42, 0.95, Math.PI / 2).stool(-ai + 1.2, 0.5, 'fire', -Math.PI / 2 + 0.25).stool(-ai + 1.2, 1.5, 'fire', -Math.PI / 2 - 0.3);
      F.table(ai - 0.95, 1.1, 0, 0.95, 0.8, {on: 'meal', bowls: 2}).stool(ai - 0.95, 0.42, 'table', 0).stool(ai - 0.95, 1.78, 'table', Math.PI).stool(ai - 1.7, 1.1, 'table', Math.PI / 2).stool(ai - 0.26, 1.1, 'table', -Math.PI / 2);
      F.shelf(ai - 0.14, -0.35, -Math.PI / 2, 1.1, {kind: 'pots', seed: n % 5});
    } else if (lv === 2) {                                         // a hearth room, and behind a low wall the room to sleep in
      F.floor(a, c, as(MADE.boards, [176, 138, 94])).lining(a, c, [232, 222, 200]).rug(0.5, 1.0, 1.7, 1.2, rugC);
      F.partition(-ai, ai, -0.45, -0.05, 0.75, [226, 214, 190]);
      F.bed(-ai + 1.0, -ci + 0.8, Math.PI / 2, {two: true, hue}).bed(ai - 0.78, -ci + 0.44, -Math.PI / 2, {kid: true, hue: hue + 60}).bed(ai - 0.78, -ci + 1.34, -Math.PI / 2, {kid: true, hue: hue + 200});
      F.hearth(-ai + 0.32, 1.0, Math.PI / 2, {pot: true}).stool(-ai + 1.3, 0.45, 'fire', -Math.PI / 2 + 0.3).stool(-ai + 1.3, 1.55, 'fire', -Math.PI / 2 - 0.3);
      F.table(ai - 0.95, 1.0, 0, 1.0, 0.85, {on: 'meal', bowls: 3}).chair(ai - 0.95, 0.3, 0, 'table').chair(ai - 0.95, 1.72, Math.PI, 'table').chair(ai - 1.74, 1.0, Math.PI / 2, 'table').stool(ai - 0.24, 1.0, 'table', -Math.PI / 2);
      F.shelf(ai - 0.14, -0.0, -Math.PI / 2, 0.8, {kind: 'pots', seed: n % 5, rows: 3, from: 0.6, legs: true});
    } else if (!upper) {                                           // two floors: downstairs the hearth and the table, and the stairs up along the back wall
      F.floor(a, c, as(MADE.boards, [170, 132, 90])).lining(a, c, [232, 222, 200]).rug(0.3, 0.9, 1.9, 1.3, rugC);
      F.stairs(ai - 0.2, -ci + 0.46, Math.PI, 12, F.ceil - F.y0 + 0.12, 0.26);
      F.hearth(-ai + 0.32, 0.7, Math.PI / 2, {pot: true}).chair(-ai + 1.35, 0.1, -Math.PI / 2 + 0.35, 'fire').chair(-ai + 1.35, 1.3, -Math.PI / 2 - 0.35, 'fire');
      F.table(ai - 1.0, 1.0, 0, 1.15, 0.9, {on: 'meal', bowls: 4}).chair(ai - 1.0, 0.26, 0, 'table').chair(ai - 1.0, 1.76, Math.PI, 'table').chair(ai - 1.86, 1.0, Math.PI / 2, 'table').chair(ai - 0.22, 1.0, -Math.PI / 2, 'table');
      F.shelf(-ai + 0.14, -1.5, Math.PI / 2, 1.2, {kind: 'pots', seed: n % 5, rows: 3, from: 0.6, legs: true}).barrel(-ai + 0.4, -0.55, 0.8).sack(-ai + 0.95, -ci + 1.35);
    } else {                                                       // upstairs: the beds, under the roof
      F.floor(a, c, as(MADE.boards, [186, 150, 104])).lining(a, c, [236, 228, 208]).rug(0, 0.3, 1.5, 1.1, rugC);
      K.box(3.3, 0.03, 0.86, [40, 34, 30], ai - 1.86, F.y0 - 0.01, -ci + 0.45);                                   // the stairwell
      for (const [x0, z0, x1, z1] of [[ai - 3.5, -ci + 0.9, ai - 0.22, -ci + 0.9], [ai - 3.5, -ci + 0.9, ai - 3.5, -ci + 0.04]]) { K.bar([x0, F.y0 + 0.85, z0], [x1, F.y0 + 0.85, z1], 0.06, DARK); K.bar([x0, F.y0 + 0.45, z0], [x1, F.y0 + 0.45, z1], 0.04, DARK); }
      for (const x of [ai - 3.5, ai - 2.4, ai - 1.3, ai - 0.22]) K.box(0.07, 0.9, 0.07, DARK, x, F.y0, -ci + 0.9);
      F.bed(-ai + 1.0, 1.25, Math.PI / 2, {two: true, hue}).bed(ai - 0.78, ci - 0.46, -Math.PI / 2, {kid: true, hue: hue + 60}).bed(ai - 0.78, ci - 1.4, -Math.PI / 2, {kid: true, hue: hue + 200});
      F.chest(-ai + 0.3, -0.2, Math.PI / 2).table(-ai + 0.4, -1.15, 0, 0.6, 0.5, {on: 'candle'});
      const tall = F.lowered(-Math.PI / 2) ? 0.85 : 1.75;          // a wardrobe (a chest of drawers where its wall is cut down)
      K.box(0.5, tall, 1.0, DARK, ai - 0.27, F.y0, 0.35); K.box(0.03, tall - 0.15, 0.44, WOOD, ai - 0.53, F.y0 + 0.08, 0.11); K.box(0.03, tall - 0.15, 0.44, WOOD, ai - 0.53, F.y0 + 0.08, 0.59);
    }
  },
  store(F, K, b, e, a, c) {
    const ai = a - TH, ci = c - TH, goods = b.goods || {}, n = r => Math.min(4, Math.ceil((goods[r] || 0) / 12));
    F.floor(a, c, as(MADE.boards, [190, 156, 104]));
    K.box(3.3, 0.07, 0.5, WOOD, 0, F.y0 + 0.88, ci - 0.5); for (const x of [-1.55, 0, 1.55]) K.box(0.1, 0.88, 0.44, DARK, x, F.y0, ci - 0.5);      // the counter, under the hatch
    K.cyl(0.11, 0.08, 0.04, BRASS, -0.9, F.y0 + 0.95, ci - 0.5, 8); K.cyl(0.11, 0.08, 0.04, BRASS, -0.55, F.y0 + 0.95, ci - 0.5, 8); K.bar([-0.72, F.y0 + 0.96, ci - 0.5], [-0.72, F.y0 + 1.3, ci - 0.5], 0.03, IRON); K.bar([-0.95, F.y0 + 1.28, ci - 0.5], [-0.5, F.y0 + 1.28, ci - 0.5], 0.03, IRON);      // its scales
    F.spot('counter', 0.3, ci - 1.15, 0).spot('guest', -1.2, 0.2, Math.PI).spot('guest', 0.9, -0.5, Math.PI + 0.5).spot('guest', -0.2, -0.9, Math.PI - 0.3);
    // what it holds, each thing in its own place: the more of it, the more of it lies there
    for (let i = 0; i < n('food'); i++) { F.sack(-ai + 0.4 + (i % 2) * 0.55, -ci + 0.4 + Math.floor(i / 2) * 0.55, [204, 186, 150]); }
    if (n('food')) { K.cyl(0.26, 0.2, 0.22, [160, 122, 60], -ai + 1.55, F.y0, -ci + 0.42, 9); for (let j = 0; j < 5; j++) K.ball(0.075, [194, 47, 75], -ai + 1.55 + Math.cos(j * 1.3) * 0.12, F.y0 + 0.24, -ci + 0.42 + Math.sin(j * 1.3) * 0.12, 1, j); }
    for (let i = 0; i < n('wood'); i++) for (let j = 0; j < 3 - (i % 2); j++) K.lie(0.11, 1.3, i % 2 ? [150, 112, 74] : [122, 86, 54], ai - 0.85, F.y0 + i * 0.2, -ci + 0.3 + j * 0.24 + (i % 2) * 0.12);
    for (let i = 0; i < n('stone'); i++) K.box(0.5, 0.34, 0.42, i % 2 ? [150, 147, 139] : [185, 182, 173], -0.35 + (i % 2) * 0.56, F.y0 + Math.floor(i / 2) * 0.34, -ci + 0.34, 0.06 * i);
    for (let i = 0; i < n('bricks'); i++) for (let j = 0; j < 3; j++) K.box(0.3, 0.12, 0.16, [184, 105, 75], -ai + 0.35 + j * 0.33, F.y0 + i * 0.12, -0.9 + (i % 2) * 0.05);
    for (let i = 0; i < n('ore'); i++) K.rock(0.17, [84, 78, 80], 0.75 + (i % 2) * 0.3, F.y0 + 0.4, -ci + 0.9 + Math.floor(i / 2) * 0.28, 0.8, i + 2);
    if (n('ore')) F.crate(0.9, -ci + 1.05, 0, 1.3, [128, 98, 58]);
    for (let i = 0; i < n('clay'); i++) K.ball(0.17, CLAY, -ai + 0.35 + i * 0.36, F.y0 + 0.12, -0.2, 0.7, i + 5, 1);
    for (let i = 0; i < n('reeds'); i++) for (let j = 0; j < 3; j++) K.bar([ai - 0.2, F.y0, 0.6 + i * 0.3 + j * 0.05], [ai - 0.08, F.y0 + 1.5, 0.55 + i * 0.3 + j * 0.05], 0.05, STRAW);
    for (let i = 0; i < n('iron'); i++) K.box(0.5, 0.06, 0.09, [142, 154, 166], 1.75, F.y0 + 0.02 + i * 0.065, -ci + 0.3 + (i % 2) * 0.04);
    for (let i = 0; i < n('wool'); i++) K.ball(0.26, [241, 237, 227], -ai + 0.38, F.y0 + 0.2 + Math.floor(i / 2) * 0.36, 0.55 + (i % 2) * 0.5, 0.8, i + 9, 1);
    F.shelf(-ai + 0.14, 1.75, Math.PI / 2, 1.3, {kind: 'cloth', rows: n('cloth') ? Math.min(3, n('cloth')) : 1, from: 0.9, seed: 1, full: n('cloth') > 0});
    if (!n('cloth')) K.box(1.2, 0.02, 0.2, WOOD, -ai + 0.14, F.y0 + 0.95, 1.75);
    F.shelf(ai - 0.14, 1.9, -Math.PI / 2, 1.0, {kind: n('remedy') || n('herbs') ? 'jars' : 'pots', rows: 2, from: 1.05, seed: 2});
    if (n('herbs')) for (let i = 0; i < 4; i++) K.cone(0.1, 0.36, [94, 143, 62], ai - 0.3, F.y0 + 1.95, 1.45 + i * 0.3, 5);
  },
  workshop(F, K, b, e, a, c) {
    const ai = a - TH, ci = c - TH;
    F.floor(a, c, as(MADE.blocks, [150, 144, 134]));
    // the long bench along the wall, with its vise, and the tools over it
    K.box(0.72, 0.08, 2.6, WOOD, -ai + 0.38, F.y0 + 0.82, -0.3); for (const z of [-1.45, -0.3, 0.85]) K.box(0.6, 0.82, 0.09, DARK, -ai + 0.38, F.y0, z);
    K.box(0.16, 0.16, 0.22, IRON, -ai + 0.62, F.y0 + 0.9, 0.7); K.box(0.5, 0.06, 0.2, PALE, -ai + 0.4, F.y0 + 0.9, -0.6); K.box(0.36, 0.05, 0.16, PALE, -ai + 0.36, F.y0 + 0.96, -0.56, 0.3);
    for (let i = 0; i < 5; i++) { K.inside('w', a, c, -1.2 + i * 0.4, F.y0 + 1.5, 0.05, 0.42, DARK, 0.05); K.inside('w', a, c, -1.2 + i * 0.4, F.y0 + 1.86, 0.16 + (i % 2) * 0.08, 0.1, i % 2 ? IRON : GREY, 0.07); }
    F.spot('work', -ai + 1.08, -0.4, -Math.PI / 2, {hold: 'hammer'});
    // a sawhorse with a plank on it, and timber stood against the wall
    F.set(0.75, 0.55, 0.25, () => { for (const x of [-0.6, 0.6]) { K.bar([x, 0, -0.26], [x, 0.74, 0], 0.07, DARK); K.bar([x, 0, 0.26], [x, 0.74, 0], 0.07, DARK); } K.box(1.6, 0.07, 0.28, WOOD, 0, 0.72, 0); K.box(1.9, 0.05, 0.24, PALE, 0.1, 0.8, 0.02); });
    F.spot('work', 0.6, 1.25, Math.PI + 0.25, {hold: 'hammer'});
    for (let i = 0; i < 5; i++) { if (F.lowered(-Math.PI / 2)) K.lie(0.045, 2.2, i % 2 ? PALE : WOOD, ai - 1.2, F.y0 + Math.floor(i / 3) * 0.09, -0.6 - (i % 3) * 0.12); else K.bar([ai - 0.5 + (i % 2) * 0.12, F.y0, -0.6 - i * 0.26], [ai - 0.1, F.y0 + 2.2, -0.66 - i * 0.26], 0.09, i % 2 ? PALE : WOOD); }      // timber stood against the wall (laid down where the wall is cut)
    // the fire it works by, at the back; a grindstone
    F.hearth(-a * 0.5, -ci + 0.32, 0, {col: as(MADE.blocks, [119, 114, 106]), w: 1.3});
    F.set(ai - 0.6, 1.9, 0, () => { for (const x of [-0.24, 0.24]) K.box(0.07, 0.6, 0.5, DARK, x, 0, 0); K.put(new THREE.CylinderGeometry(0.32, 0.32, 0.12, 12).rotateZ(Math.PI / 2), at(0, 0.62, 0), GREY); });
    F.crate(0.4, -ci + 0.4, 0.1, 1, [150, 116, 70]).spot('work', 0.4, -ci + 1.15, Math.PI, {hold: 'hammer'});
  },
  smithy(F, K, b, e, a, c) {
    const ai = a - TH, ci = c - TH, fx = -a * 0.55, fz = -ci + 0.6;
    F.floor(a, c, as(MADE.blocks, [116, 110, 104]));
    // the forge under its hood, the bellows beside it
    K.box(1.7, 0.85, 1.15, as(MADE.blocks, [112, 106, 98]), fx, F.y0, fz); K.box(1.3, 0.06, 0.8, SOOTY, fx, F.y0 + 0.85, fz);
    if (K.fine) for (let i = 0; i < 26; i++) { const an = i * 2.4, r = 0.09 * Math.sqrt(i); K.rock(0.075 + 0.02 * (i % 3), as(MADE.coal, i % 3 ? [52, 44, 42] : [76, 58, 48]), fx + Math.cos(an) * r * 1.05, F.y0 + 0.92 + 0.07 * (1 - i / 26), fz + Math.sin(an) * r * 0.62, 0.85, i); }      // (a bed of coals, glowing in between)
    else K.ember(new THREE.BoxGeometry(0.9, 0.08, 0.5), at(fx, F.y0 + 0.93, fz));
    if (K.fine) K.flame(0.30, fx - 0.16, F.y0 + 0.95, fz + 0.24).flame(0.24, fx + 0.22, F.y0 + 0.95, fz + 0.18); else K.ember(new THREE.ConeGeometry(0.2, 0.42, 6).translate(0, 0.21, 0), at(fx - 0.1, F.y0 + 0.95, fz));
    K.put(new THREE.CylinderGeometry(0.4, 0.95, Math.max(0.2, F.ceil - F.y0 - 1.75), 4, 1, true).rotateY(Math.PI / 4), at(fx, F.y0 + 1.75 + Math.max(0.2, F.ceil - F.y0 - 1.75) / 2, fz), as(MADE.blocks, [100, 94, 88]));
    F.out.hearth = [fx, F.y0 + 1.1, fz + 0.4];
    F.set(fx + 1.35, fz - 0.05, 0.25, () => { K.box(0.5, 0.1, 0.9, DARK, 0, 0.6, 0); K.put(new THREE.ConeGeometry(0.32, 0.9, 4).rotateX(Math.PI / 2).rotateZ(Math.PI / 4), at(0, 0.78, 0.02), [122, 84, 56]); K.box(0.07, 0.6, 0.07, DARK, 0, 0, 0.3); K.box(0.07, 0.6, 0.07, DARK, 0, 0, -0.3); K.bar([0, 0.95, 0.4], [0.1, 1.5, 0.85], 0.05, DARK); });
    // the anvil on its block, the tub to quench in, the tongs and hammers on the wall, coal and ore in the corner
    F.set(0.25, -0.2, 0.2, () => { K.cyl(0.3, 0.34, 0.52, [96, 78, 60], 0, 0, 0, 9); K.box(0.62, 0.16, 0.24, [58, 58, 62], 0, 0.52, 0); K.box(0.36, 0.1, 0.3, [66, 66, 70], 0, 0.68, 0); K.put(new THREE.ConeGeometry(0.1, 0.34, 6).rotateZ(-Math.PI / 2), at(0.46, 0.73, 0), [66, 66, 70]); });
    F.spot('work', 0.3, 0.55, Math.PI, {hold: 'hammer'}).spot('work', fx + 0.2, fz + 1.2, Math.PI, {hold: 'hammer'});
    K.cyl(0.4, 0.34, 0.58, [96, 78, 60], 1.4, F.y0, -0.9, 9); K.cyl(0.35, 0.35, 0.03, [70, 100, 120], 1.4, F.y0 + 0.54, -0.9, 9);
    for (let i = 0; i < 4; i++) { K.inside('e', a, c, -0.4 + i * 0.36, F.y0 + 1.25, 0.05, 0.6, i % 2 ? IRON : DARK, 0.05); if (i % 2 === 0) K.inside('e', a, c, -0.4 + i * 0.36, F.y0 + 1.8, 0.2, 0.12, IRON, 0.08); }
    for (let i = 0; i < 6; i++) K.rock(0.2, i % 2 ? [40, 38, 40] : [84, 78, 80], ai - 0.45 - (i % 3) * 0.3, F.y0 + 0.14 + Math.floor(i / 3) * 0.2, -ci + 0.4 + (i % 2) * 0.3, 0.8, i);
    for (let i = 0; i < 3; i++) K.bar([ai - 0.2, F.y0, 0.9 + i * 0.16], [ai - 0.06, F.y0 + 1.3, 0.86 + i * 0.16], 0.05, [142, 154, 166]);
  },
  weaver(F, K, b, e, a, c) {
    const ai = a - TH, ci = c - TH;
    F.floor(a, c, as(MADE.boards, [188, 156, 110])).rug(0, 0.9, 1.4, 1.0, [118, 140, 168]);
    // the loom: its frame, the threads of the warp, and the cloth that grows on it
    F.set(0, -ci + 0.85, 0, () => {
      for (const x of [-0.85, 0.85]) { K.box(0.09, 1.75, 0.09, DARK, x, 0, -0.45); K.box(0.09, 1.2, 0.09, DARK, x, 0, 0.45); K.bar([x, 1.7, -0.45], [x, 1.15, 0.45], 0.07, DARK); K.box(0.07, 0.07, 0.9, DARK, x, 0.3, 0); }
      K.lie(0.07, 1.8, WOOD, 0, 1.62, -0.45, 0, 7); K.lie(0.08, 1.8, WOOD, 0, 0.72, 0.45, 0, 7); K.lie(0.05, 1.8, WOOD, 0, 0.26, -0.4, 0, 6);
      for (let i = 0; i < 12; i++) { const x = -0.72 + i * 0.131; K.bar([x, 1.66, -0.45], [x, 0.84, 0.42], 0.016, [236, 228, 208]); }
      K.put(new THREE.BoxGeometry(1.44, 0.03, 0.4), at(0, 0.98, 0.26).multiply(new THREE.Matrix4().makeRotationX(0.74)), [79, 127, 201]);
      K.box(1.5, 0.05, 0.07, PALE, 0, 1.1, 0.12);
    });
    F.bench(0, -ci + 1.75, 0, 0.9, [['work', 0, Math.PI]], {hold: 'loom'});
    // the wheel, with wool beside it; cloth on the shelves, each roll dyed another colour; a table to cut and sew at
    F.set(-ai + 0.75, 0.55, 0.3, () => { K.put(new THREE.TorusGeometry(0.4, 0.035, 5, 14), at(0, 0.72, 0, Math.PI / 2), DARK); for (let i = 0; i < 4; i++) K.bar([0, 0.72 - 0.38 * Math.cos(i * 0.785), -0.38 * Math.sin(i * 0.785)], [0, 0.72 + 0.38 * Math.cos(i * 0.785), 0.38 * Math.sin(i * 0.785)], 0.025, WOOD);
      K.box(0.1, 0.5, 0.1, DARK, 0, 0, -0.3); K.box(0.1, 0.5, 0.1, DARK, 0, 0, 0.3); K.box(0.12, 0.08, 1.2, WOOD, 0, 0.3, 0.25); K.box(0.07, 0.75, 0.07, DARK, 0, 0.3, 0.78); K.ball(0.12, [241, 237, 227], 0, 1.1, 0.78, 1.2, 2, 1); });
    F.stool(-ai + 0.8, 1.55, 'work', Math.PI + 0.2, {hold: 'wheel'});
    K.cyl(0.3, 0.24, 0.26, [160, 122, 60], -ai + 0.45, F.y0, -0.55, 9); K.ball(0.22, [241, 237, 227], -ai + 0.45, F.y0 + 0.3, -0.55, 0.7, 4, 1);
    F.shelf(ai - 0.14, -0.9, -Math.PI / 2, 1.5, {kind: 'cloth', rows: 3, from: 0.5, legs: true, seed: 3, full: true});
    F.table(ai - 0.6, 1.1, 0, 0.8, 1.3).spot('work', ai - 1.25, 1.1, Math.PI / 2, {hold: 'stir'});
    K.box(0.6, 0.02, 0.9, [217, 83, 79], ai - 0.6, F.y0 + 0.77, 1.05); K.box(0.3, 0.015, 0.4, [227, 178, 60], ai - 0.62, F.y0 + 0.79, 1.3, 0.3);
    for (let i = 0; i < 3; i++) K.ball(0.11, [[217, 83, 79], [79, 143, 217], [227, 178, 60]][i], ai - 0.4 - i * 0.2, F.y0 + 0.1, 0.1 + (i % 2) * 0.14, 1, i);
  },
  healer(F, K, b, e, a, c) {
    const ai = a - TH, ci = c - TH;
    F.floor(a, c, as(MADE.boards, [176, 146, 104])).rug(0.2, 0.7, 1.3, 0.9, [122, 150, 110]);
    F.bed(ai - 0.5, -ci + 1.05, 0, {hue: 100});
    F.hearth(-0.55, -ci + 0.32, 0, {col: as(MADE.blocks, [140, 134, 124]), w: 1.2, pot: true}).spot('work', -0.5, -ci + 1.25, Math.PI, {hold: 'stir'});
    F.table(-ai + 0.45, 0.2, 0, 0.7, 1.4);
    for (let i = 0; i < 5; i++) K.cyl(0.05, 0.06, 0.14, i % 2 ? CLAY : [122, 150, 140], -ai + 0.3 + (i % 2) * 0.24, F.y0 + 0.76, -0.3 + i * 0.26, 6);
    K.cyl(0.11, 0.08, 0.1, GREY, -ai + 0.55, F.y0 + 0.76, 0.72, 7); K.bar([-ai + 0.55, F.y0 + 0.8, 0.72], [-ai + 0.66, F.y0 + 1.0, 0.76], 0.035, DARK);      // the mortar
    F.spot('work', -ai + 1.1, 0.25, -Math.PI / 2, {hold: 'stir'}).stool(0.9, 1.3, 'guest', Math.PI);
    F.shelf(-ai + 0.14, 1.55, Math.PI / 2, 1.0, {kind: 'jars', rows: 2, from: 1.1, seed: 1, full: true});
    K.bar([-ai, F.y0 + 2.05, -0.9], [ai, F.y0 + 2.05, -0.9], 0.06, DARK);                                        // herbs hung to dry from a pole across the room
    for (let i = 0; i < 9; i++) K.cone(0.1, 0.34, i % 3 === 1 ? [138, 106, 168] : i % 3 ? [94, 143, 62] : [111, 154, 60], -ai + 0.3 + i * (2 * ai - 0.6) / 8, F.y0 + 1.68, -0.9, 5);
  },
  tavern(F, K, b, e, a, c) {
    const ai = a - TH, ci = c - TH;
    F.floor(a, c, as(MADE.boards, [160, 122, 82])).lining(a, c, [226, 212, 184], 0.9).lining(a, c, as(MADE.boards, [134, 98, 62]), 0, 0.9, 0.02);      // panelled to the height of a table
    // the bar at the back, the barrels behind it, mugs on a shelf
    K.box(3.0, 0.08, 0.55, WOOD, -0.3, F.y0 + 1.0, -ci + 1.25); K.box(2.9, 1.0, 0.1, as(MADE.boards, [126, 92, 58]), -0.3, F.y0, -ci + 1.47);
    for (const x of [-1.5, -0.6, 0.3]) F.barrel(x, -ci + 0.42, 1.05, true, Math.PI / 2);
    for (let i = 0; i < 4; i++) K.cyl(0.05, 0.045, 0.11, [176, 150, 112], -1.3 + i * 0.42, F.y0 + 1.08, -ci + 1.2, 6);
    F.spot('counter', -0.3, -ci + 0.85, 0);
    F.hearth(-ai + 0.32, 0.9, Math.PI / 2, {w: 1.7}).stool(-ai + 1.4, 0.2, 'fire', -Math.PI / 2 + 0.4).stool(-ai + 1.4, 1.6, 'fire', -Math.PI / 2 - 0.4);
    // two long tables with their benches
    for (const [x, z] of [[0.15, 1.3], [1.75, 0.3]]) {
      F.table(x, z, 0, 0.72, 1.9, {candle: true});
      for (let i = 0; i < 3; i++) K.cyl(0.05, 0.045, 0.11, i % 2 ? [176, 150, 112] : [146, 120, 90], x - 0.12 + (i % 2) * 0.24, F.y0 + 0.76, z - 0.6 + i * 0.5, 6);
      F.bench(x - 0.56, z, Math.PI / 2, 1.8, [['table', -0.5, 0], ['table', 0.5, 0]], {hold: 'mug'}).bench(x + 0.56, z, -Math.PI / 2, 1.8, [['table', -0.5, 0], ['table', 0.5, 0]], {hold: 'mug'});
    }
    F.stairs(ai - 0.44, -ci + 0.2, -Math.PI / 2, 9, F.ceil - F.y0 + 0.1, 0.24, 0.8);
    K.inside('n', a, c, -1.55, F.y0 + 1.55, 0.9, 0.5, DARK, 0.03); for (let i = 0; i < 3; i++) K.inside('n', a, c, -1.8 + i * 0.25, F.y0 + 1.6, 0.12, 0.14, [176, 150, 112], 0.1);
  },
  lodge(F, K, b, e, a, c) {
    const ai = a - TH, ci = c - TH;
    F.floor(a, c, as(MADE.boards, [158, 122, 80])).rug(0, 0.7, 1.3, 0.9, [128, 104, 80]);
    F.bed(-ai + 0.5, -ci + 1.02, 0, {hue: 130}).bed(-ai + 1.55, -ci + 1.02, 0, {hue: 20});
    F.stove(ai - 0.42, -ci + 0.5, -Math.PI / 4).stool(ai - 1.15, -ci + 1.2, 'fire', Math.PI / 4 + Math.PI / 2 + 0.6);
    F.table(ai - 0.75, 1.15, 0, 0.9, 0.75, {on: 'meal', bowls: 2}).stool(ai - 0.75, 0.48, 'table', 0).stool(ai - 1.5, 1.15, 'table', Math.PI / 2);
    for (let i = 0; i < 3; i++) { K.inside('w', a, c, 0.5 + i * 0.4, F.y0 + 1.1, 0.05, 0.85, DARK, 0.05); K.inside('w', a, c, 0.5 + i * 0.4, F.y0 + 1.8, 0.22, 0.16, IRON, 0.07); }      // axes on the wall
    for (let i = 0; i < 7; i++) K.lie(0.1, 0.6, i % 2 ? [150, 112, 74] : [122, 86, 54], -ai + 0.38 + (i % 3) * 0.024 + Math.floor(i / 3) * 0.013, F.y0 + Math.floor(i / 3) * 0.19, 1.2 + (i % 3) * 0.22 + (Math.floor(i / 3) % 2) * 0.1, Math.PI / 2);
  },
  hut(F, K, b, e, a, c) {
    const ai = a - TH, ci = c - TH;
    F.floor(a, c, as(MADE.boards, [150, 116, 78])).rug(0.25, 0.6, 1.0, 0.8, [134, 110, 150]);
    F.bed(-ai + 0.5, -ci + 1.02, 0, {hue: 250});
    F.stove(ai - 0.4, -ci + 0.45, -Math.PI / 4).stool(ai - 1.0, -ci + 1.2, 'fire', Math.PI * 0.75 + 0.5);
    F.table(ai - 0.45, 0.95, 0, 0.6, 0.6, {on: 'candle'}).stool(ai - 1.1, 0.95, 'table', Math.PI / 2);
    F.shelf(-ai + 0.14, 1.2, Math.PI / 2, 0.9, {kind: 'books', rows: 2, from: 1.0, seed: 2, full: true});
  },
  mill(F, K, b, e, a, c) {
    const ai = a - TH, ci = c - TH;
    F.floor(a, c, as(MADE.blocks, [156, 150, 140]));
    // the stones: the one that lies and the one that runs, the hopper over them, the shaft up to the sails
    F.set(-0.55, -ci + 1.2, 0, () => { K.cyl(0.8, 0.86, 0.5, as(MADE.blocks, [150, 144, 134]), 0, 0, 0, 14); K.cyl(0.7, 0.7, 0.22, [176, 172, 162], 0, 0.5, 0, 14); K.cyl(0.66, 0.66, 0.2, [158, 154, 146], 0, 0.74, 0, 14);
      K.put(new THREE.CylinderGeometry(0.42, 0.14, 0.5, 4, 1, true).rotateY(Math.PI / 4), at(0, 1.4, 0), WOOD); for (const [x, z] of [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]]) K.bar([x, 0.5, z], [x * 0.8, 1.65, z * 0.8], 0.06, DARK);
      K.cyl(0.07, 0.07, Math.max(0.1, F.ceil - F.y0 - 0.9), DARK, 0, 0.94, 0, 6); K.box(0.3, 0.3, 0.6, WOOD, 0.75, 0.3, 0.5, 0.6); });
    F.sack(-ai + 0.4, 0.5, [226, 218, 198]).sack(-ai + 0.4, 1.05, [226, 218, 198]).sack(-ai + 0.9, 0.78, [214, 204, 180], 0.9).sack(-ai + 0.4, 1.6, [204, 186, 150]);
    // the oven in the wall, and what came out of it
    F.set(ai - 0.62, 0.8, -Math.PI / 2, () => { K.box(1.5, 0.6, 1.2, as(MADE.bricks, [170, 104, 80]), 0, 0, -0.05); K.put(new THREE.SphereGeometry(0.72, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.85, 0.8), at(0, 0.6, -0.05), as(MADE.bricks, [176, 108, 82])); K.box(0.62, 0.42, 0.06, SOOTY, 0, 0.6, 0.5); K.ember(new THREE.BoxGeometry(0.46, 0.26, 0.04), at(0, 0.78, 0.53)); });
    F.out.hearth = [ai - 1.3, F.y0 + 0.9, 0.8];
    F.table(0.75, 1.75, 0, 1.3, 0.7); for (let i = 0; i < 4; i++) K.ball(0.13, [206, 160, 94], 0.3 + i * 0.3, F.y0 + 0.82, 1.75, 0.6, i, 1);
    F.spot('work', ai - 1.55, 0.8, Math.PI / 2, {hold: 'stir'}).spot('work', 0.75, 1.15, 0, {hold: 'stir'});
    K.bar([ai - 0.3, F.y0, -0.6], [ai - 0.1, F.y0 + 1.7, -0.6], 0.05, DARK); K.box(0.05, 0.03, 0.5, PALE, ai - 0.3, F.y0 + 0.02, -0.6);      // the peel
  },
  school(F, K, b, e, a, c) {
    const ai = a - TH, ci = c - TH;
    F.floor(a, c, as(MADE.boards, [182, 150, 106])).lining(a, c, [236, 226, 200]);
    K.inside('n', a, c, 0, F.y0 + 1.0, 2.4, 1.15, [107, 74, 43], 0.035); K.inside('n', a, c, 0, F.y0 + 1.06, 2.26, 1.03, [52, 70, 60], 0.05);      // the board
    if (K.fine) for (const [u, y, w] of [[-0.5, 1.75, 0.9], [-0.3, 1.5, 1.2], [0.4, 1.25, 0.6]]) K.inside('n', a, c, u, F.y0 + y, w, 0.03, WHITE, 0.058);
    F.table(0, -ci + 1.05, 0, 1.3, 0.65).chair(0, -ci + 0.5, 0, 'counter');
    K.box(0.3, 0.04, 0.22, [176, 88, 70], -0.3, F.y0 + 0.77, -ci + 1.05, 0.2); K.ball(0.14, [98, 118, 158], 0.42, F.y0 + 0.9, -ci + 1.05, 1, 4, 1); K.cyl(0.03, 0.06, 0.1, DARK, 0.42, F.y0 + 0.76, -ci + 1.05, 6);
    for (let r = 0; r < 3; r++) for (const sx of [-1, 1]) {        // rows of desks, a bench behind each
      const x = sx * 1.12, z = -0.55 + r * 1.12;
      K.box(1.5, 0.05, 0.42, WOOD, x, F.y0 + 0.62, z); for (const dx of [-0.66, 0.66]) K.box(0.06, 0.62, 0.36, DARK, x + dx, F.y0, z);
      F.bench(x, z + 0.52, 0, 1.5, [['guest', -0.38, Math.PI], ['guest', 0.38, Math.PI]], {kid: true});
    }
    F.stove(ai - 0.42, ci - 0.5, Math.PI + Math.PI / 4);
    F.shelf(-ai + 0.14, -1.9, Math.PI / 2, 1.1, {kind: 'books', rows: 3, from: 0.5, legs: true, seed: 1, full: true});
  },
};
/* The room of a building that is looked into: set into K (structures.js), and where people go in it. */
export function furnish(K, b, e, a, c) {
  const make = ROOM[b.kind];
  if (!make || !K.open) return {spots: [], hearth: null};
  const F = things(K, K.lv.base + FLOOR, K.lv.ceil), n = K.inner.length;
  K.room(() => make(F, K, b, e, a, c));
  F.out.stand = standing(K.inner.slice(n), F.y0);
  return F.out;
}
/* (0.9) What of a room stands in the way of whoever walks there: the pieces of its furniture that are between a hand's
   breadth over the floor and the height of a chest, each as a box [x0, x1, z0, z1] in the building's own measure (what
   lies within another is left out: a table is its top). */
const p0 = new THREE.Vector3();
function standing(parts, floor) {
  const out = [];
  for (const [g, m] of parts) {
    if (!g.boundingBox) g.computeBoundingBox();
    const {min, max} = g.boundingBox, lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9];
    for (let i = 0; i < 8; i++) { p0.set(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z); if (m) p0.applyMatrix4(m); [p0.x, p0.y, p0.z].forEach((v, k) => { lo[k] = Math.min(lo[k], v); hi[k] = Math.max(hi[k], v); }); }
    if (hi[1] < floor + 0.24 || lo[1] > floor + 1.25) continue;
    const q = [lo[0], hi[0], lo[2], hi[2]];
    if (out.some(o => o[0] <= q[0] + 0.01 && o[1] >= q[1] - 0.01 && o[2] <= q[2] + 0.01 && o[3] >= q[3] - 0.01)) continue;
    for (let i = out.length - 1; i >= 0; i--) { const o = out[i]; if (q[0] <= o[0] + 0.01 && q[1] >= o[1] - 0.01 && q[2] <= o[2] + 0.01 && q[3] >= o[3] - 0.01) out.splice(i, 1); }
    out.push(q);
  }
  return out;
}
/* Where each kind has its door: the side of the building, how far along it, how wide. */
export const DOOR = {store: ['e', 0.2, 1.0], workshop: ['s', 0, 2.05], smithy: ['s', 0, 3.4], tavern: ['s', 0, 1.35], school: ['s', 0, 1.2]};
export const doorOf = kind => DOOR[kind] || ['s', 0, 1.0];
