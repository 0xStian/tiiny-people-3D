/* Walking among them (0.6; steered anew in 0.7): whoever leads an inhabitant walks it themselves, at its own height,
   as one of them. The camera is at its eyes, or behind its shoulder (V). It can be steered in three ways, each enough
   by itself, because on many a laptop the touchpad sleeps while a key is held down:
     - by pointing: a click on the ground, on someone, on a house, a tree: it walks there by itself, round what is in
       the way and in by the door; dragging, or two fingers on a touchpad, looks round;
     - by keys: W and S (or the arrows) walk, A and D turn, with Shift they step aside; the space bar walks on by itself;
     - by keys and mouse, as games have it (M): the mouse turns the head without a button held, A and D step aside.
   E does something with what is in front of it (someone: a talk; a tree, a rock, a building, the ground: what the bar
   offers), and the number keys pick one of those offers.

   The world counts in tiles and minutes, the page in metres and moments. So the page leads and the world follows:
   whenever the walked one comes into another tile, the page tells the world (a step: engine 1004), and the world walks
   it there as it walks anyone, at the pace the ground and the slope give. The page keeps to that pace, but never goes
   faster than a brisk walk, however fast the town's time is set to pass: it is eyes that are moved here. It may be a
   few steps ahead of the world, and slows down by itself before it is too many. Where the world would not take a step
   (water, a slope too steep, a wall, the corner of a house, the edge of the land) the page does not either: it knows
   the steps the world allows round it (/api/walkmap). What stands in the way on the land is in the way here too: the
   walls of a house (its door is the way in), tree trunks, rocks. When its body takes over (it eats, sleeps or runs from
   wolves by itself), when it is at something the world carries out, or when someone comes over to talk, the world leads
   again and the camera goes with it; looking round still works, and a step ends a talk or puts the work aside. */
import { A, bus, get, post, kept } from './util.js';
import { roomy } from './3d/rooms.js';
import { STEPS8, makeMap, reach, free, tileOf, apart, floorNet, across, inBox } from './route.js';

const WALK_OFF = new Set(['gather', 'help', 'farm', 'found', 'store', 'take', 'explore', 'idle', 'wall', 'pave', 'leisure', 'pick', 'walk', 'talk', 'give', 'rest', 'eat', 'make',
  'attend', 'outing', 'move', 'watch', 'douse', 'tend', 'wish', 'shear']);      // what a step puts aside (engine.WALK_OFF): never what its body does by itself
const BODY = 0.28;        // metres from the middle of whoever walks to its shoulder: so close it comes to a tree
const SLIM = 0.2;         // … and to a wall: through a door one goes with the shoulders drawn in
const TOP = 4.2;          // metres a second: the fastest it is walked by hand, at whatever speed the town's time passes
const ROOM = 2.1;         // … and inside a house, where a few steps are the whole room
const AHEAD = 6;          // steps the page may be ahead of the world, by the way the world takes
const LEAP = 5;           // steps the world can be told at once (engine.WALK "ahead"); what is further is told as it gets there
const TURN = 2.1;         // radians a second: how fast a key turns the head, once it is held
const REST = -0.06;       // how the head is held when nobody looks up or down: a little below the horizon
const TH = 0.18;          // how thick a wall is (3d/structures.js TH)
const OPEN_AIR = new Set(['field', 'bridge', 'jetty', 'path', 'meeting_place', 'garden', 'orchard', 'bench']);      // walked over or past without bumping into it
const SLOW = 1.5;         // a fever: every step takes so much longer (rules: ills.slow)
const BUSY = {rest: 'asleep', eat: 'eating', flee: 'running from the wolves', raise: 'with the family', herd: 'herding the sheep', lost: 'lost'};
const held01 = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const same = (a, b) => !!a && !!b && a[0] === b[0] && a[1] === b[1];
const between = (from, to) => { let d = (to - from) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };      // the shorter way from one direction to another
const turnTo = (from, to, k) => from + between(from, to) * k;

/* How whoever sits here likes to steer, kept by the browser: how fast the head turns (1: as it comes), what dragging
   does (pull: the picture comes along with the pointer, as in a street view; turn: the head turns the way the pointer
   goes), and whether the mouse is held while walking (M). */
export const hand = {look: held01(Number(kept.get('.look')) || 1, 0.3, 3), drag: kept.get('.drag') === 'turn' ? 'turn' : 'pull', mouse: kept.get('.mouselook') === '1'};
export function setHand(key, value) { hand[key] = value; kept.set({look: '.look', drag: '.drag', mouse: '.mouselook'}[key], key === 'mouse' ? (value ? '1' : '0') : value); bus.emit('hand'); }

/* The walk as it is: where the eyes are (x, y in tiles; eye: metres over the sea), which way they look (yaw: 0 looks
   south, along +y, more turns east; pitch: up), what it goes to (goal), and what it says. */
export const walk = {on: false, bot: '', x: 0, y: 0, feet: null, eye: 0, yaw: 0, pitch: REST, behind: false, far: 2.8, over: 0, moving: false, mode: '',
  tile: null, logical: null, told: null, sentT: -1, waiting: false, tries: 0, back: 0, map: null, mapAt: 0, fetching: false, posting: false, again: null,
  open: null, inside: null, why: '', keys: new Set(), takeOver: false, leaveTalk: false, wasTalking: false, lookedAt: 0, stride: 0, speed: 0,
  steps: 0, refused: 0, pad: [0, 0], input: 0, fresh: false, goal: null, cruise: false, v: [0, 0], turnV: 0, tiltV: 0, swingV: 0, due: [0, 0], lag: 0, behindBy: 0, held: 0, off: null, face: null, bend: 0, metres: 0};
/* Is someone there, walking her? (A key, the mouse, the pad or a typed line within the last two minutes.) While so,
   the town keeps its pace and she is not left to herself; after that the usual rules hold, and when nothing has been
   chosen for a while she goes on by herself (the camera goes with her) until she is walked again. */
export const attended = () => walk.on && performance.now() - walk.input < 120000;
/* What is chosen while the page is a few steps ahead waits a moment, until the world has her there as well: else she
   would be drawn back to where the world still has her. Answers false when she was walked on meanwhile. */
export function settled(ms = 7000) {
  const t0 = performance.now(), steps = walk.metres;
  return new Promise(done => {
    const look1 = () => { if (!walk.on || walk.mode !== 'lead' || walk.behindBy <= 0 || performance.now() - t0 > ms) done(true); else if (walk.goal || walk.metres - steps > 1.5) done(false); else setTimeout(look1, 100); };
    look1();
  });
}

/* ---- starting and stopping ---- */
export function startWalk(bot, at) {
  if (!bot || !A.live) return false;
  walk.input = performance.now();
  Object.assign(walk, {on: true, bot, x: at ? at[0] : 0, y: at ? at[1] : 0, feet: null, yaw: at && at[2] != null ? at[2] : 0, pitch: REST, behind: false, over: 0, moving: false, mode: '',
    tile: null, logical: null, told: null, sentT: -1, waiting: false, tries: 0, back: 0, map: null, mapAt: 0, again: null, open: null, inside: null, why: '', takeOver: false,
    leaveTalk: false, wasTalking: false, lookedAt: 0, steps: 0, refused: 0, goal: null, cruise: false, v: [0, 0], turnV: 0, tiltV: 0, swingV: 0, due: [0, 0], lag: 0, behindBy: 0, held: 0, off: null, face: null, metres: 0});
  walk.keys.clear(); spent.clear(); since.clear(); sideways.clear(); walk.pad = [0, 0]; tree = null;
  hint(); thumbs();
  if (hand.mouse) holdPointer(hooks.canvas());
  bus.emit('walking', true);
  return true;
}
export function stopWalk(why = '') {
  if (!walk.on) return;
  walk.on = false; walk.keys.clear(); since.clear(); walk.open = null; walk.pad = [0, 0]; walk.goal = null; walk.cruise = false;
  if (document.pointerLockElement) document.exitPointerLock();
  hint(); thumbs();
  bus.emit('walking', false);
  if (why) bus.emit('notice', {kind: 'tale', ic: 'walk', text: why});
}
bus.on('leading', bot => { if (!bot || bot !== walk.bot) stopWalk(); });
bus.on('watching', on => { if (on) stopWalk(); });
bus.on('film', () => stopWalk());

/* ---- what the world allows: the steps round the walked one (/api/walkmap) ---- */
function fetchMap(tx, ty, force = false) {
  const m = walk.map, W = A.W, now = performance.now();
  const wide = m && (tx - m.x >= 7 || m.x === 0) && (ty - m.y >= 7 || m.y === 0) && (m.x + m.w - 1 - tx >= 7 || m.x + m.w >= W.size[0]) && (m.y + m.h - 1 - ty >= 7 || m.y + m.h >= W.size[1]);
  if (walk.fetching || (!force && wide && now - walk.mapAt < 10000) || (force && now - walk.mapAt < 700)) return;
  walk.fetching = true;
  get(`/api/walkmap?x=${tx}&y=${ty}&r=16`).then(v => { if (v && v.steps) { walk.map = makeMap(v); walk.mapAt = performance.now(); } })
    .catch(() => {}).finally(() => { walk.fetching = false; });
}
function send(to) {
  walk.waiting = true;
  if (walk.posting) { walk.again = to; return; }
  walk.posting = true; walk.steps++;
  post('/api/play', {bot: walk.bot, intent: 'walk', to}).then(r => { if (r && r.error) say(r.error); }).catch(() => {})
    .finally(() => { walk.posting = false; const to2 = walk.again; walk.again = null; if (to2 && walk.on) send(to2); });
}
/* How far everything round is from where the world has her, by the way the world takes (worked out once for each tile she is in). */
let tree = null;
function fromWorld(world) {
  if (!walk.map) return null;
  if (!tree || tree.map !== walk.map || !same(tree.at, world)) tree = {map: walk.map, at: world.slice(), r: reach(walk.map, world)};
  return tree.r;
}
function stepsOff(world, t) { const r = fromWorld(world), n = r ? r.steps(t) : -1; return n < 0 ? apart(world, t) : n; }

/* ---- the line at the top: how it is steered, or why the one who is walked does not walk just now ---- */
let hintEl = null;
function hint() {
  if (!hintEl) { hintEl = document.createElement('div'); hintEl.className = 'walkhint'; hintEl.id = 'walkhint'; (document.getElementById('hud') || document.body).append(hintEl); }
  const text = !walk.on ? '' : walk.why || (pad && !pad.root.hidden ? 'Tap where to go, or use the pad · drag to look round'
    : document.pointerLockElement ? 'W A S D walk · the mouse looks round · click: go there · M or Esc: let the mouse go'
    : 'Click where to go, or walk with W A S D · drag to look round · H: help');
  if (hintEl.textContent !== text) hintEl.textContent = text;
  hintEl.hidden = !text;
}
let said = 0;
const say = text => { if (performance.now() - said > 4000) { said = performance.now(); bus.emit('notice', {kind: 'tale', ic: 'walk', text}); } };

/* ---- what stands in the way ---- */
/* The walls of a building, as whoever walks meets them: in its own measure, segments a wall thick, with a gap where a
   door is (a building with a room); a building without one is a block all round. */
function wallsOf(f, open) {
  const segs = [], a = f.a, c = f.c, ia = a - TH / 2, ic = c - TH / 2;
  const sides = {s: [[-a, ic], [a, ic], 'x'], n: [[-a, -ic], [a, -ic], 'x'], e: [[ia, -c], [ia, c], 'z'], w: [[-ia, -c], [-ia, c], 'z']};
  for (const [side, [p0, p1, along]] of Object.entries(sides)) {
    const gaps = open ? f.doors.filter(d => d.side === side && Math.abs(d.a - a) + Math.abs(d.c - c) < 0.05).map(d => along === 'x' ? [d.x - d.w / 2, d.x + d.w / 2] : [d.z - d.w / 2, d.z + d.w / 2]).sort((p, q) => p[0] - q[0]) : [];
    let from = along === 'x' ? p0[0] : p0[1];
    const to = along === 'x' ? p1[0] : p1[1], at = v => (along === 'x' ? [v, p0[1]] : [p0[0], v]);
    for (const [g0, g1] of gaps) { if (g0 > from) segs.push([at(from), at(g0)]); from = Math.max(from, g1); }
    if (to > from) segs.push([at(from), at(to)]);
  }
  return segs;
}
function pushFromSeg(p, s0, s1, r) {           // p [x, z] out of reach of the segment s0-s1 (metres): true when it was moved
  const ax = s1[0] - s0[0], az = s1[1] - s0[1], L = ax * ax + az * az;
  const t = L ? Math.max(0, Math.min(1, ((p[0] - s0[0]) * ax + (p[1] - s0[1]) * az) / L)) : 0, qx = s0[0] + ax * t, qz = s0[1] + az * t, dx = p[0] - qx, dz = p[1] - qz, d = Math.hypot(dx, dz);
  if (d >= r) return false;
  if (d < 1e-6) { const nx = -az, nz = ax, n = Math.hypot(nx, nz) || 1; p[0] = qx + nx / n * r; p[1] = qz + nz / n * r; return true; }
  p[0] = qx + dx / d * r; p[1] = qz + dz / d * r;
  return true;
}
/* The buildings on a tile and round it, as whoever walks meets them: [{b, f (3d/buildings.js footOf), ca, sa, roomy, segs}]. */
function near(env, tx, ty) {
  const out = [];
  for (const b of env.newest.buildings) {
    if (OPEN_AIR.has(b.kind) || Math.abs(b.x - tx) > 1 || Math.abs(b.y - ty) > 1) continue;
    const h = house(env, b);
    if (h) { h.segs = wallsOf(h.f, h.roomy); out.push(h); }
  }
  return out;
}
function house(env, b) { const f = b && env.B3.footOf(b.id); return f ? {b, f, ca: Math.cos(f.turn), sa: Math.sin(f.turn), roomy: roomy(b) && f.doors.length > 0, segs: []} : null; }
const inHouse = (env, h, p) => { const dx = (p[0] - h.f.x) * env.T, dz = (p[1] - h.f.y) * env.T; return [dx * h.ca - dz * h.sa, dx * h.sa + dz * h.ca]; };      // a place, in the building's own measure (metres)
const outOf = (env, h, l) => [h.f.x + (l[0] * h.ca + l[1] * h.sa) / env.T, h.f.y + (-l[0] * h.sa + l[1] * h.ca) / env.T];                              // … and back
const atDoor = (env, h, d, m) => outOf(env, h, [d.x + d.nx * m, d.z + d.nz * m]);      // the place so many metres before a door (less than none: inside)
const doorTo = (env, h, p) => h.f.doors.map(d => { const q = atDoor(env, h, d, 1); return [Math.hypot(q[0] - p[0], q[1] - p[1]), d]; }).sort((a, b) => a[0] - b[0])[0][1];      // the door nearest to a place
function beforeDoor(env, h, d) {               // the tile a door opens onto
  const nx = d.nx * h.ca + d.nz * h.sa, ny = -d.nx * h.sa + d.nz * h.ca;
  return Math.abs(nx) > Math.abs(ny) ? [h.b.x + Math.sign(nx), h.b.y] : [h.b.x, h.b.y + Math.sign(ny)];
}
/* Whoever walks, kept out of what stands in the way: p [x, y] in tiles, moved where it must be. Answers the tree or the
   rock it was pushed away from ([x, y, metres]), if it was one. */
function clear(env, p, houses, from) {
  const T = env.T; let hit = null;
  for (let pass = 0; pass < 2; pass++) {
    for (const o of postsAt(env, Math.round(p[0]), Math.round(p[1]))) {
      const dx = (p[0] - o[0]) * T, dy = (p[1] - o[1]) * T, d = Math.hypot(dx, dy), was = Math.hypot(from[0] - o[0], from[1] - o[1]) * T, R = Math.min(o[2] + BODY, Math.max(was, 0.05));      // (whoever stands too close to it already, set down there by the world, is not thrown out: it only comes no closer)
      if (d < R) { hit = o; const k = d > 1e-6 ? R / d : 0; p[0] = o[0] + (d > 1e-6 ? dx * k : R) / T; p[1] = o[1] + (d > 1e-6 ? dy * k : 0) / T; }
    }
    for (const h of houses) {
      const l = inHouse(env, h, p);
      let moved = false;
      const net = netOf(h);
      if (net) {                                   // what stands in the room: it goes along the side of it it came to
        const l0 = inHouse(env, h, from), r = net.r - 0.03;
        for (const q of net.boxes) if (inBox(l, q, r) && !inBox(l0, q, r)) {
          if (l0[0] <= q[0] - r) l[0] = q[0] - r; else if (l0[0] >= q[1] + r) l[0] = q[1] + r; else if (l0[1] <= q[2] - r) l[1] = q[2] - r; else l[1] = q[3] + r;
          moved = true;
        }
      }
      for (const [s0, s1] of h.segs) moved = pushFromSeg(l, s0, s1, SLIM + TH / 2) || moved;
      if (moved) { const q = outOf(env, h, l); p[0] = q[0]; p[1] = q[1]; }
    }
  }
  return hit;
}
/* What stands on the ground round a tile, as [x, y (tiles), how wide (metres)]: trunks, rocks, and (0.9) the fire with the stones round it. */
function postsAt(env, tx, ty) {
  const out = env.plants.obstaclesAt(tx, ty);
  for (const b of env.newest.buildings) if (OPEN_AIR.has(b.kind) && Math.abs(b.x - tx) <= 1 && Math.abs(b.y - ty) <= 1) out.push(...env.B3.postsOf(b.id));
  return out;
}
/* The floor of a building's room with what stands on it (route.js), while the room is open; worked out once for each room. */
const nets = new WeakMap();
function netOf(h) {
  if (!h.roomy || !h.f.stand) return null;
  let net = nets.get(h.f.stand);
  if (!net) nets.set(h.f.stand, net = floorNet(h.f.a - TH, h.f.c - TH, h.f.stand, h.f.doors.map(d => [d.x - d.nx * 0.75, d.z - d.nz * 0.75])));
  return net;
}
/* The way over a room's floor from one place to another (tiles): round the table, not through it. */
const indoors = (env, h, a, b) => { const net = netOf(h); return net ? across(net, inHouse(env, h, a), inHouse(env, h, b)).map((l, i, all) => ({p: outOf(env, h, l), exact: true, loose: i === all.length - 1})) : [{p: b}]; };
/* Inside which of these buildings is the point (tiles)? (Inside its walls: the door is behind it.) */
function within(env, p, houses) {
  for (const h of houses) {
    if (!h.roomy) continue;
    const l = inHouse(env, h, p);
    if (Math.abs(l[0]) < h.f.a - TH && Math.abs(l[1]) < h.f.c - TH) return h;
  }
  return null;
}
/* A push towards the middle of a door for whoever makes for it (metres aside for each metre it goes on): nobody has to
   aim for a gap a metre wide. v: which way it goes (its length does not matter). */
function guided(env, p, v, houses) {
  const n = Math.hypot(v[0], v[1]) || 1;
  for (const h of houses) if (h.roomy) for (const d of h.f.doors) {
    const l = inHouse(env, h, p), out = (l[0] - d.x) * d.nx + (l[1] - d.z) * d.nz, sx = -d.nz, sz = d.nx, off = (l[0] - d.x) * sx + (l[1] - d.z) * sz;
    if (out > 1.7 || out < -1.1 || Math.abs(off) > d.w / 2 + 0.45) continue;
    const vl = [(v[0] * h.ca - v[1] * h.sa) / n, (v[0] * h.sa + v[1] * h.ca) / n], into = Math.abs(vl[0] * d.nx + vl[1] * d.nz);
    if (into < 0.6 || (out > 0.3 && vl[0] * d.nx + vl[1] * d.nz > 0) || (out < -0.3 && vl[0] * d.nx + vl[1] * d.nz < 0)) continue;      // (along the wall, or away from it: nothing to help with)
    const k = -held01(off * 2.4, -0.7, 0.7);
    return [(sx * k) * h.ca + (sz * k) * h.sa, -(sx * k) * h.sa + (sz * k) * h.ca];
  }
  return null;
}

/* ---- the keys since the last picture: how much of that time each was down (0 to 1), so that a short tap counts for
   what it was, however slowly the pictures come ---- */
const since = new Map(), spent = new Map(), sideways = new Set(); let drewAt = 0;
function down(k) { walk.input = performance.now(); if (walk.keys.has(k)) return; walk.keys.add(k); since.set(k, performance.now()); if (MOVE.has(k)) walk.fresh = true; if (walk.keys.has('shift')) for (const j of ['a', 'd', 'arrowleft', 'arrowright']) if (walk.keys.has(j)) sideways.add(j); }
function up(k) { if (!walk.keys.delete(k)) return; spent.set(k, (spent.get(k) || 0) + Math.max(12, performance.now() - Math.max(since.get(k) || 0, drewAt))); since.delete(k); }
function pressed(now, ms) {
  const out = {};
  for (const k of new Set([...walk.keys, ...spent.keys()])) out[k] = held01(((spent.get(k) || 0) + (walk.keys.has(k) ? now - Math.max(since.get(k) || 0, now - ms) : 0)) / Math.max(1, ms));
  spent.clear(); drewAt = now;
  return k => out[k] || 0;
}

/* The head turned by itself, gently: towards a direction, never faster than `most` (radians a second). True when it looks there. */
function swing(to, dt, most = 1.6) {
  const d = between(walk.yaw, to), want = held01(d * 3, -most, most), a = 6 * dt;
  walk.swingV += held01(want - walk.swingV, -a, a);
  const s = walk.swingV * dt;
  walk.yaw += Math.abs(s) > Math.abs(d) || s * d < 0 && Math.abs(d) < 0.02 ? d : s;
  return Math.abs(d) < 0.05;
}

/* ---- one moment of the walk: called with every picture (world.js). env: {land, T, newest (the newest frame), drawn
   (where the walked one is drawn just now, [x, y]), at (where everyone is drawn, by id), head (which way it faces
   there), tall (metres), plants, B3, spt (seconds a world minute lasts)}. Returns whether the page leads (it is drawn
   where the walk is). ---- */
export function stepWalk(now, ms, env) {
  const me = env.newest && env.newest.by && env.newest.by[walk.bot];
  if (!me) { stopWalk('The one you walked is no longer here.'); return false; }
  const dt = Math.min(0.5, Math.max(0, ms / 1000)), T = env.T, world = [me.x, me.y];      // (a slow picture: the same way in fewer, longer moments)
  if (walk.feet == null) {                     // the first moment: at its eyes where the world has it (the picture trails the world a little: where it was drawn, if that is on the same tile), looking where it looks
    const p = env.seen && Math.abs(env.seen[0] - me.x) <= 0.5 && Math.abs(env.seen[1] - me.y) <= 0.5 ? env.seen : [me.x, me.y];
    walk.x = p[0]; walk.y = p[1];
    if (env.head != null) walk.yaw = env.head;
  }
  fetchMap(Math.round(walk.x), Math.round(walk.y));
  if (pad && now - lifted > 400) { lifted = now; lift(); }
  // the keys: A and D turn the head; with Shift, or while the mouse turns it, they step aside
  const mouse = !!document.pointerLockElement;
  for (const k of ['a', 'd', 'arrowleft', 'arrowright']) if (walk.keys.has(k) && (walk.keys.has('shift') || (mouse && k.length === 1))) sideways.add(k);
  const part = pressed(now, ms), turned = k => (sideways.has(k) ? 0 : part(k)), stepped = k => (sideways.has(k) ? part(k) : 0);
  const turn = held01(turned('a') + turned('arrowleft') - turned('d') - turned('arrowright'), -1, 1), tilt = part('r') - part('f');
  const side = held01(stepped('d') + stepped('arrowright') - stepped('a') - stepped('arrowleft'), -1, 1) || walk.pad[1];
  for (const k of [...sideways]) if (!walk.keys.has(k)) sideways.delete(k);      // (what a key began as it stays until it is let go: Shift let go a moment before it makes no jerk)
  let fwd = held01(part('w') + part('arrowup')) - held01(part('s') + part('arrowdown')) || walk.pad[0];
  if (fwd < 0) walk.cruise = false;
  if (walk.cruise) fwd = 1;
  if ((fwd || side) && walk.goal) walk.goal = null;                        // (a key takes over from where a click was sending it)
  if (turn && !walk.turnV) walk.turnV = turn * TURN * 0.3;                 // (a tap turns a little, at once; held, it gathers speed)
  for (let left = dt; left > 1e-5;) {
    const h = Math.min(1 / 60, left), a = (turn ? 9 : 20) * h, b = 9 * h; left -= h;
    walk.turnV += held01(turn * TURN * hand.look - walk.turnV, -a, a); walk.yaw += walk.turnV * h;
    walk.tiltV += held01(tilt * 1.1 - walk.tiltV, -b, b); walk.pitch = held01(walk.pitch + walk.tiltV * h, -1.25, 1.1);
  }
  if (turn || tilt) { walk.lookedAt = now; walk.swingV = 0; }
  // the mouse, a drag, two fingers: what they ask for is done over a few pictures, so that it never jerks
  const ease = 1 - Math.exp(-dt / 0.035);
  walk.yaw += walk.due[0] * ease; walk.pitch = held01(walk.pitch + walk.due[1] * ease, -1.25, 1.1); walk.due[0] *= 1 - ease; walk.due[1] *= 1 - ease;
  // who leads: the page, or the world (its body, something it is at, a talk)
  const task = me.task, held = !!me.reflex || (!!task && !WALK_OFF.has(task)), talking = !!me.pause || ((task === 'talk' || task === 'give') && !me.moving);
  const asleep = task === 'rest' && !me.moving, busy = !!task && task !== 'walk' && !held;
  if (!talking) walk.leaveTalk = false;
  if (talking && !walk.wasTalking) { walk.leaveTalk = false; walk.goal = null; walk.cruise = false; if (document.pointerLockElement) document.exitPointerLock(); }      // (someone came over, or the talk began: the words are typed in the bar)
  walk.wasTalking = talking;
  if (!busy) walk.takeOver = false;
  if (held) { walk.goal = null; walk.cruise = false; }
  if (fwd || side || walk.goal) {
    if (talking && !walk.leaveTalk && walk.fresh) { walk.leaveTalk = walk.takeOver = true; if (typing()) document.activeElement.blur(); }      // a step away from a talk (asked for since it began): the keys are hers again
    if (busy && !talking && !walk.takeOver && walk.fresh) { walk.takeOver = true; walk.logical = walk.told = world.slice(); send(world.slice()); }      // what it was at is put aside: it stands, and walks from there
  }
  walk.fresh = false;
  const mode = held ? 'held' : talking && !walk.leaveTalk ? 'talk' : asleep && !walk.takeOver ? 'sleep' : busy && !walk.takeOver ? 'busy' : 'lead';
  if (mode !== walk.mode) {
    if (mode === 'lead') { walk.logical = walk.told = world.slice(); walk.tile = tileOf([walk.x, walk.y]); walk.back = 0; walk.tries = 0; walk.waiting = false; walk.lag = 0; }
    walk.off = null; walk.v = [0, 0]; walk.held = 0;
    walk.mode = mode;
  }
  walk.behindBy = mode === 'lead' && walk.map ? stepsOff(world, walk.logical || tileOf([walk.x, walk.y])) : 0;
  let moved = 0;
  if (mode === 'lead' && walk.map && !walk.back) moved = lead(env, me, world, fwd, side, dt, now);
  else if (mode === 'held' || mode === 'busy' || walk.back) moved = follow(env, world, dt, now);
  else if (mode === 'talk' && env.with) {      // in a talk: it turns to whoever it talks with (and comes to where the world has it, should they stand further off than one talks)
    const m = Math.hypot(env.with[0] - walk.x, env.with[1] - walk.y) * T;
    if (m > 4.5) moved = follow(env, world, dt, now);
    if (now - walk.lookedAt > 2500 && m > 0.3) swing(Math.atan2(env.with[0] - walk.x, env.with[1] - walk.y), dt);
  }
  const name = (env.name || 'She');
  walk.why = mode === 'held' ? `${name} is ${me.reflex ? (task === 'rest' ? 'worn out: asleep until rested' : task === 'eat' ? 'starving: eating' : task === 'flee' ? 'running from the wolves' : 'starving: off to find food') : BUSY[task] || 'busy with ' + task}: you walk on when that is over`
    : mode === 'talk' ? `In a talk: say something in the bar below (Esc: back to walking), or walk away to end it`
    : mode === 'sleep' ? `${name} is asleep: a step wakes ${env.him || 'her'}`
    : mode === 'busy' ? `${name} is ${env.doing || 'busy'}: a step puts it aside` : walk.back ? `${name} can't go that way`
    : walk.held > 1.5 ? (A.S.paused ? 'The town is waiting for the Tiiny: you walk on as soon as it answers' : 'A moment: the town has to catch up with you') : '';
  hint();
  if (walk.face && now - walk.lookedAt > 300) { if (swing(walk.face, dt, 2.2) || now > walk.faceUntil) walk.face = null; }      // (it has come to what was clicked: it looks at it)
  if (moved > 0.0004 && !mouse && now - walk.lookedAt > 2200) {        // walking on, the head comes back to the horizon, a little up or down with the slope ahead
    const m = 7 / T, rise = env.land.top(walk.x + Math.sin(walk.yaw) * m, walk.y + Math.cos(walk.yaw) * m) - env.land.top(walk.x, walk.y);
    walk.pitch += (REST + held01(Math.atan2(rise, 7) * 0.5, -0.22, 0.22) - walk.pitch) * (1 - Math.exp(-dt / 0.9));
  }
  walk.moving = moved > 0.0004; walk.speed = moved / Math.max(dt, 1e-3);
  walk.stride += moved * T * 2.2;
  if (mode === 'lead') walk.metres += moved * T;
  // which building it is in, which is open (the one it is in, or whose door it is near), and how high its feet are
  const houses = near(env, Math.round(walk.x), Math.round(walk.y)), here = [walk.x, walk.y];
  const inn = within(env, here, houses);
  walk.inside = inn ? inn.b.id : null;
  let open = inn ? inn.b.id : null, floor = inn ? inn.f.floor : env.land.top(walk.x, walk.y);
  if (!open) {
    let best = 4;
    for (const h of houses) if (h.roomy) for (const d of h.f.doors) {
      const q = atDoor(env, h, d, 0), m = Math.hypot(q[0] - walk.x, q[1] - walk.y) * T;
      if (m < best) { best = m; open = h.b.id; }
      const l = inHouse(env, h, here), out = (l[0] - d.x) * d.nx + (l[1] - d.z) * d.nz, off = Math.abs((l[0] - d.x) * d.nz - (l[1] - d.z) * d.nx);
      if (out < 1.1 && out > -TH - 0.1 && off < d.w / 2 + 0.3) floor = Math.max(floor, floor + (h.f.floor - floor) * held01(1 - out / 1.1));      // (up the steps before the door)
    }
  }
  if (!open && walk.open) { const b = env.newest.buildings.find(x => x.id === walk.open); if (b && Math.hypot(b.x - walk.x, b.y - walk.y) * T < 8 + 3) open = walk.open; }
  walk.open = open;
  walk.feet = walk.feet == null || Math.abs(floor - walk.feet) > 3 ? floor : walk.feet + (floor - walk.feet) * (1 - Math.pow(0.0005, dt));
  walk.eye = walk.feet + (env.tall || 1.7) * 0.93 + (walk.moving && mode === 'lead' ? Math.sin(walk.stride * 0.5) * 0.02 : 0);
  // over the shoulder: as far back as was asked for, or as the room (or the way between the houses) leaves room for
  let back = walk.behind ? walk.far : 0;
  if (walk.behind) {
    const fx = Math.sin(walk.yaw), fy = Math.cos(walk.yaw), wide = near(env, Math.round(walk.x - fx * back * 0.5 / T), Math.round(walk.y - fy * back * 0.5 / T));
    for (; back > 0.5; back -= 0.2) {
      const q = [walk.x - fx * back / T, walk.y - fy * back / T], into = wide.find(h => { const l = inHouse(env, h, q); return Math.abs(l[0]) < h.f.a + 0.25 && Math.abs(l[1]) < h.f.c + 0.25; });
      if (inn) { const l = inHouse(env, inn, q); if (Math.abs(l[0]) < inn.f.a - TH - 0.15 && Math.abs(l[1]) < inn.f.c - TH - 0.15) break; } else if (!into) break;
    }
    back = Math.max(0.5, back);
  }
  walk.over += (back - walk.over) * (1 - Math.exp(-dt / (back < walk.over ? 0.06 : 0.14)));
  if (Math.abs(back - walk.over) < 0.01) walk.over = back;
  return mode === 'lead';
}

/* The world walks it: the eyes go along with where it is drawn (which has its smooth way already). Where the page was a
   little elsewhere when the world took over, that is made up for over a second, without a jump. */
function follow(env, world, dt, now) {
  if (!env.drawn) return 0;
  if (!walk.off) walk.off = [walk.x - env.drawn[0], walk.y - env.drawn[1]];
  const k = Math.exp(-dt / 0.35), x = env.drawn[0] + walk.off[0] * k, y = env.drawn[1] + walk.off[1] * k, moved = Math.hypot(x - walk.x, y - walk.y);
  walk.off = [walk.off[0] * k, walk.off[1] * k]; walk.x = x; walk.y = y;
  if (moved > 0.0005 && walk.mode !== 'talk' && now - walk.lookedAt > 2500 && env.head != null) swing(env.head, dt);
  if (walk.back && now - walk.back > 1300) { walk.back = 0; walk.off = null; walk.logical = walk.told = world.slice(); walk.tile = tileOf([walk.x, walk.y]); walk.waiting = false; walk.tries = 0; }
  return moved;
}

/* The page leads: where the keys or a click take it, about as fast as the world walks it there (but at a walking pace,
   whatever the town's time does), round what stands in the way. */
function lead(env, me, world, fwd, side, dt, now) {
  const T = env.T, W = A.W, spt = Math.max(0.05, env.spt || W.seconds_per_tick || 2), size = W.size, m = walk.map;
  let here = tileOf([walk.x, walk.y]), houses = near(env, here[0], here[1]), waits = false;
  const may = (from, to) => {                       // may it step from one tile into the next?
    if (to[0] < 0 || to[1] < 0 || to[0] >= size[0] || to[1] >= size[1]) return false;
    if (from[0] === to[0] && from[1] === to[1]) return true;
    const c = m.cost(from[0], from[1], to[0] - from[0], to[1] - from[1]);
    if (c < 0) { fetchMap(from[0], from[1], true); return false; }
    if (!(c > 0)) return false;
    const n = stepsOff(world, to);
    if (n > AHEAD && n >= stepsOff(world, from)) { waits = true; return false; }      // (the world has to catch up first)
    return true;
  };
  let moved = 0, asked = 0, n = 0, aim = null;
  for (let left = dt; left > 1e-5; n++) {
    const h = Math.min(1 / 60, left); left -= h;
    // where to: the way the keys say, seen from where the head looks, or on towards what was clicked
    let dir = null, push = 0;
    if (walk.goal) { if (!aim || n % 6 === 0) aim = towards(env, world, houses, h * 6, now); if (aim) { dir = aim; push = aim[2]; } }
    else if (fwd || side) {
      const fx = Math.sin(walk.yaw), fy = Math.cos(walk.yaw), x = fx * fwd - fy * side, y = fy * fwd + fx * side, l = Math.hypot(x, y) || 1;
      dir = [x / l, y / l]; push = Math.min(1, Math.hypot(fwd, side)) * (fwd < 0 ? 0.65 : side && !fwd ? 0.8 : 1);      // (a thumb pushed halfway: half as fast)
    }
    // how fast: as the world walks that step (the ground, the slope, a fever), a little faster while the world is close behind and slower when it is not, and never faster than a brisk walk
    let speed = 0;
    walk.lag += (walk.behindBy - walk.lag) * (1 - Math.exp(-h / 0.7));
    if (dir) {
      const d = ((Math.round(Math.atan2(dir[1], dir[0]) / (Math.PI / 4)) % 8) + 8) % 8, c0 = m.cost(here[0], here[1], STEPS8[d][0], STEPS8[d][1]);
      const c = c0 > 0 ? c0 : Math.min(...[0, 2, 4, 6].map(i => m.cost(here[0], here[1], STEPS8[i][0], STEPS8[i][1])).filter(x => x > 0), 30);
      const pace = (d % 2 ? Math.SQRT2 : 1) * 10 / c / (spt * (me.ill != null ? SLOW : 1));      // tiles a second
      speed = Math.min((walk.inside ? ROOM : TOP) / T, pace * held01(1.6 - 0.25 * walk.lag, 0.35, 1.5)) * push;
    }
    const k = 1 - Math.exp(-h / (dir ? 0.09 : 0.055));
    walk.v[0] += ((dir ? dir[0] * speed : 0) - walk.v[0]) * k; walk.v[1] += ((dir ? dir[1] * speed : 0) - walk.v[1]) * k;
    const v = Math.hypot(walk.v[0], walk.v[1]);
    if (v * T < 0.03) { if (!dir) { walk.v = [0, 0]; if (!walk.goal) break; } continue; }
    // one small step, at most a hand's breadth: into a tile it may enter, else along its edge
    const p0 = [walk.x, walk.y], t0 = here, step = v * h, to = guided(env, p0, walk.v, houses), gx = to ? to[0] * step : 0, gy = to ? to[1] * step : 0;
    let p = [p0[0] + walk.v[0] * h + gx, p0[1] + walk.v[1] * h + gy];
    if (!may(t0, tileOf(p))) { const px = [p[0], p0[1]], py = [p0[0], p[1]]; p = may(t0, tileOf(px)) ? px : may(t0, tileOf(py)) ? py : p0.slice(); }
    const hit = clear(env, p, houses, p0);
    if (hit && Math.hypot(p[0] - p0[0], p[1] - p0[1]) < step * 0.5) {      // straight at a tree: round it, on the side that is nearer
      const ox = hit[0] - p0[0], oy = hit[1] - p0[1], l = Math.hypot(ox, oy) || 1, cross = walk.v[0] * oy - walk.v[1] * ox, s = Math.abs(cross) > 1e-5 ? -Math.sign(cross) : 1;
      p = [p0[0] - oy / l * s * step * 0.8, p0[1] + ox / l * s * step * 0.8];
      clear(env, p, houses, p0);
    }
    if (!may(t0, tileOf(p))) p = p0;                 // (pushed out of a tree into a tile it may not enter: it stays)
    const got = Math.hypot(p[0] - p0[0], p[1] - p0[1]);
    walk.x = p[0]; walk.y = p[1]; moved += got; asked += step;
    if (got < step * 0.3) { walk.v[0] *= 0.6; walk.v[1] *= 0.6; }      // (against a wall: it stops pushing)
    if (walk.goal) walk.goal.stood = got < step * 0.25 && !waits ? (walk.goal.stood || 0) + h : 0;
    const t1 = tileOf(p);
    if (t1[0] !== here[0] || t1[1] !== here[1]) { here = t1; houses = near(env, here[0], here[1]); }
  }
  walk.held = waits && moved < asked * 0.3 + 1e-4 ? walk.held + dt : 0;
  if (walk.goal && aim && now - walk.lookedAt > 1200) swing(Math.atan2(aim[0], aim[1]), dt);      // on its way to what was clicked, it looks where it goes
  // the tile it stands in, for the world: with a little to spare at the edges; never a building's tile from outside its walls
  let t = walk.tile;
  if (!t || Math.abs(walk.x - t[0]) > 0.58 || Math.abs(walk.y - t[1]) > 0.58) t = tileOf([walk.x, walk.y]);
  walk.tile = t;
  walk.logical = m.wall(t[0], t[1]) && !within(env, [walk.x, walk.y], houses) ? besides(m, t, [walk.x, walk.y]) || walk.logical || world.slice() : t;
  tell(env, me, world);
  return moved;
}
/* The free tile next to a building's tile that is nearest to a place beside the building. */
function besides(m, t, p) {
  let best = null;
  for (const [dx, dy] of STEPS8) {
    const n = [t[0] + dx, t[1] + dy];
    if (m.cost(t[0], t[1], dx, dy) > 0 && !m.wall(n[0], n[1])) { const d = Math.hypot(n[0] - p[0], n[1] - p[1]); if (!best || d < best[0]) best = [d, n]; }
  }
  return best ? best[1] : null;
}
/* The world is told where she stands: the tile itself, or as far on the way there as it can be told at once. When it has
   not taken a step after a few minutes it is told again; and should it still not (rarely: something was built there just
   now), she goes back to where the world has her. */
function tell(env, me, world) {
  const L = walk.logical, r = fromWorld(world), n = r ? r.steps(L) : -1, to = n > LEAP ? r.way(L)[LEAP - 1] : L;
  if (!same(to, walk.told)) { walk.told = to; walk.sentT = env.newest.t; walk.tries = 0; send(to); return; }
  if (!walk.waiting) {                             // (it was on its way there and has stopped short of it, whatever the reason: it is told once more)
    if (!same(world, to) && !me.moving && !(me.way || []).length && env.newest.t - walk.sentT >= 4) { walk.sentT = env.newest.t; send(to); }
    return;
  }
  if (same(world, to) || (me.way || []).some(q => same(q, to)) || same(me.step, to)) { walk.waiting = false; walk.tries = 0; }
  else if (env.newest.t - walk.sentT >= 3) {
    walk.sentT = env.newest.t;
    fetchMap(world[0], world[1], true);
    if (walk.tries++ < 2) send(to);
    else { walk.back = performance.now(); walk.refused++; walk.tries = 0; walk.waiting = false; walk.goal = null; walk.cruise = false; walk.off = null; walk.v = [0, 0]; }
  }
}

/* ---- going where was clicked ---- */
/* It walks there by itself: {x, y} (a place on the ground, tiles), {bot} (someone: a talk begins when it is there),
   {building} (in through its door, if it has a room), {what, x, y, near} (anything else: what the bar offers for it
   when it is there). near: how many metres off is close enough. */
export function walkTo(g) {
  if (!walk.on) return false;
  walk.input = performance.now(); walk.fresh = true; walk.cruise = false; walk.face = null;
  walk.goal = {near: 0.3, legs: null, at: 0, tries: 0, stood: 0, ...g};
  return true;
}
/* The way there: places to walk to one after another, out by the door of the house it is in, over the ground, in by a door. */
function plan(env, houses) {
  const g = walk.goal, m = walk.map, here = [walk.x, walk.y], inn = within(env, here, houses), b = g.building && env.newest.buildings.find(x => x.id === g.building);
  const into = b && house(env, b), room = into && into.roomy ? into : null, legs = [];
  if (g.building && !b) return false;
  if (b && !g.set) {                             // a building: a little way into its room; one without a room: up to its side
    g.set = true;
    if (room) { const p = atDoor(env, room, doorTo(env, room, here), -Math.min(1.5, room.f.c)); g.x = p[0]; g.y = p[1]; g.near = 0.4; } else { g.x = b.x; g.y = b.y; g.edge = into; g.near = 1.1; }
  }
  const goalIn = room || (() => { const t = tileOf([g.x, g.y]), h = near(env, t[0], t[1]); return within(env, [g.x, g.y], h); })();      // (someone inside a house, or a spot on its floor)
  let from = tileOf(here), to = tileOf([g.x, g.y]), tail = null;
  g.room = goalIn ? goalIn.b.id : null; g.stand = goalIn ? goalIn.f.stand : null;      // (what stands in a room is known once its door is near: then the way is worked out again)
  if (inn && goalIn && inn.b.id === goalIn.b.id) { g.legs = indoors(env, inn, here, [g.x, g.y]); g.at = 0; g.part = false; g.for = [g.x, g.y]; return true; }
  let out1 = null;
  if (inn) {
    const d = doorTo(env, inn, [g.x, g.y]); out1 = atDoor(env, inn, d, 1.1);
    legs.push(...indoors(env, inn, here, atDoor(env, inn, d, -0.7)).map(l => ({p: l.p, exact: true})), {p: out1, exact: true});
    from = beforeDoor(env, inn, d);
  } else if (m.wall(from[0], from[1])) { from = besides(m, from, here) || from; legs.push({p: from}); }      // (beside a house, on its own tile: off that tile first, on this side of it)
  if (goalIn) {
    const d = doorTo(env, goalIn, out1 || here), in1 = atDoor(env, goalIn, d, -0.7);
    tail = [{p: atDoor(env, goalIn, d, 1.3), exact: true}, {p: in1, exact: true}, ...indoors(env, goalIn, in1, [g.x, g.y])];
    to = beforeDoor(env, goalIn, d);
  } else if (m.wall(to[0], to[1])) to = besides(m, to, b ? here : [g.x, g.y]) || to;
  const r = reach(m, from, (x, y) => m.wall(x, y));
  if (!r) return false;
  const there = r.steps(to) >= 0, end = there ? to : r.nearest([g.x, g.y]);
  for (const t of r.way(end)) legs.push({p: t});
  g.part = !there;                               // (no way there, or it lies beyond what is known of the ground: as near as it gets, and on from there)
  if (there && tail) legs.push(...tail); else legs.push({p: [g.x, g.y], loose: true});
  g.legs = legs; g.at = 0; g.map = walk.map; g.for = [g.x, g.y];
  return true;
}
/* Which way now: [x, y (one long), how hard (0 to 1)], or null when it is there or can't come closer. */
function towards(env, world, houses, h, now) {
  const g = walk.goal, T = env.T, here = [walk.x, walk.y];
  if (g.bot) {
    const p = env.at[g.bot];
    if (!p) { walk.goal = null; return null; }
    g.x = p[0]; g.y = p[1];
  }
  if (!g.legs || (g.bot && g.for && Math.hypot(g.x - g.for[0], g.y - g.for[1]) > (g.room ? 0.1 : 0.35)) || (g.part && g.map !== walk.map)) { if (!plan(env, houses)) { walk.goal = null; return null; } }
  if (g.room && !g.stand) { const b = env.newest.buildings.find(x => x.id === g.room), h = b && house(env, b); if (h && h.f.stand && !plan(env, houses)) { walk.goal = null; return null; } }
  if (g.bot && g.legs.length && !g.room) g.legs[g.legs.length - 1].p = [g.x, g.y];
  // is it there?
  let off = Math.hypot(g.x - here[0], g.y - here[1]) * T;
  if (g.edge) { const l = inHouse(env, g.edge, here); off = Math.hypot(Math.max(0, Math.abs(l[0]) - g.edge.f.a), Math.max(0, Math.abs(l[1]) - g.edge.f.c)); }
  if (off <= g.near && !(g.bot && walledOff(env, here, [g.x, g.y], houses))) { arrive(g, now); return null; }
  // the furthest place on its way that it can walk to in a straight line
  while (g.at < g.legs.length - 1) {
    const L = g.legs[g.at], q = g.legs[g.at + 1], d = Math.hypot(L.p[0] - here[0], L.p[1] - here[1]) * T;
    if (d < (L.exact ? 0.3 : 1)) { g.at++; continue; }
    if (L.exact || !open(env, here, q.p, houses)) break;
    g.at++;
  }
  const L = g.legs[g.at], last = g.at === g.legs.length - 1, rest = Math.hypot(L.p[0] - here[0], L.p[1] - here[1]) * T;
  if (g.stood > 0.7 || (L.loose && rest < 0.2)) {      // it does not get on: another way; and after a few of those it stays where it is
    g.stood = 0;
    if (L.loose && last) { arrive(g, now, off > g.near + 6); return null; }
    if (++g.tries > 3) { walk.goal = null; return null; }
    g.legs = null; walk.bend = -walk.bend || 1;
    return towards(env, world, houses, h, now);
  }
  const dir = L.exact ? [(L.p[0] - here[0]) * T / rest, (L.p[1] - here[1]) * T / rest] : steer(env, here, L.p);
  return [dir[0], dir[1], last ? held01(Math.max(0.16, (off - g.near * 0.5) / 1.3)) : 1];
}
/* Can it walk from here to there (tiles) in a straight line: no water, no steep face, no house in between? (Where it goes to may lie beside a house, on the house's own tile.) */
function open(env, a, b, houses) {
  const m = walk.map, end = tileOf(b);
  if (!free(m, a, b, (x, y) => m.wall(x, y) && !(x === end[0] && y === end[1]))) return false;
  const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * env.T / 0.4);
  for (const h of houses) for (let i = 1; i <= n; i++) {
    const l = inHouse(env, h, [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]);
    if (Math.abs(l[0]) < h.f.a + 0.3 && Math.abs(l[1]) < h.f.c + 0.3) return false;
  }
  return true;
}
const walledOff = (env, a, b, houses) => { const p = within(env, a, houses), t = tileOf(b), q = within(env, b, near(env, t[0], t[1])); return (p ? p.b.id : '') !== (q ? q.b.id : ''); };      // is there a house's wall between the two?
/* Round the trunks and the rocks on the way: of the directions about the straight one, the one with the freest ground ahead. */
const TRY = [0, 0.18, -0.18, 0.36, -0.36, 0.56, -0.56, 0.8, -0.8, 1.05, -1.05, 1.35, -1.35, 1.7, -1.7];
function steer(env, p, to) {
  const dx = to[0] - p[0], dy = to[1] - p[1], d = Math.hypot(dx, dy) || 1e-6, T = env.T, want = Math.min(d, 3.4 / T), seen = new Set(), posts = [];
  for (const f of [0, 0.42]) for (const o of postsAt(env, Math.round(p[0] + dx / d * f), Math.round(p[1] + dy / d * f))) if (!seen.has(o)) { seen.add(o); posts.push(o); }
  let best = null;
  for (const a of TRY) {
    const c = Math.cos(a), s = Math.sin(a), ux = (dx * c - dy * s) / d, uy = (dx * s + dy * c) / d;
    let open = want;
    for (const [ox, oy, r] of posts) {
      const X = ox - p[0], Y = oy - p[1], along = X * ux + Y * uy, R = (r + BODY + 0.07) / T;
      if (along <= 0 || along - R > open) continue;
      const off = Math.abs(X * uy - Y * ux);
      if (off < R) open = Math.min(open, Math.max(0, along - Math.sqrt(R * R - off * off)));
    }
    const score = open / want - Math.abs(a) * 0.24 - (a && walk.bend && Math.sign(a) !== walk.bend ? 0.08 : 0);
    if (!best || score > best[0]) best = [score, a, ux, uy];
    if (!a && open >= want) break;
  }
  if (best[1]) walk.bend = Math.sign(best[1]);
  return [best[2], best[3]];
}
/* It is there (or as near as it gets): it looks at what it came for, and someone is talked to, anything else shows in the bar what could be done with it. */
function arrive(g, now, far = false) {
  walk.goal = null;
  const dx = g.x - walk.x, dy = g.y - walk.y;
  if ((g.bot || g.what || g.edge) && Math.hypot(dx, dy) > 0.02) { walk.face = Math.atan2(dx, dy); walk.faceUntil = now + 1600; }
  if (far) return;
  if (g.bot) hooks.talk(g.bot);
  else if (g.what && hooks.take) hooks.take(g.what);
  else if (g.building && hooks.take) hooks.take({building: g.building, tile: tileOf([g.x, g.y])});
}

/* ---- E: what is in front of it ---- */
/* env: {newest, drawn (world.js: where each is drawn), nodes (the land's: "x,y" -> [kind, stock]), places}. What E
   would do something with: {bot}, {node, tile}, {building, tile}, {place, tile}, or the ground: {node: null, tile}. */
export function inFront(env) {
  const fx = Math.sin(walk.yaw), fy = Math.cos(walk.yaw), me = walk.bot;
  const ahead = (x, y, most, cone = 0.45) => { const dx = (x - walk.x) * 8, dy = (y - walk.y) * 8, d = Math.hypot(dx, dy); return d > most || d < 0.01 ? null : (dx * fx + dy * fy) / d > cone ? d : null; };
  let best = null;
  for (const b of env.newest.folk || env.newest.bots) {        // someone in front, within a few steps: the nearer, and the nearer the middle of the view, the likelier the one meant
    if (b.id === me) continue;
    const p = env.drawn[b.id] || [b.x, b.y], d = ahead(p[0], p[1], 6.5, 0.6);
    if (d == null) continue;
    const off = 1 - ((p[0] - walk.x) * fx + (p[1] - walk.y) * fy) * 8 / d, score = d * (1 + 4 * off);
    if (!best || score < best[0]) best = [score, b.id];
  }
  if (best) return {bot: best[1]};
  const tx = Math.round(walk.x + fx * 0.32), ty = Math.round(walk.y + fy * 0.32);
  let node = null;
  for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
    const n = env.nodes.get((tx + dx) + ',' + (ty + dy));
    if (!n) continue;
    const d = ahead(tx + dx, ty + dy, n[0] === 'fish' ? 9 : 4.5) ?? (Math.hypot(tx + dx - walk.x, ty + dy - walk.y) * 8 < 1.6 ? 0.5 : null);
    if (d != null && (!node || d < node.d)) node = {kind: n[0], stock: n[1], at: [tx + dx, ty + dy], d};
  }
  if (node) return {node, tile: node.at};
  if (walk.inside) return {building: walk.inside, tile: [tx, ty]};
  for (const b of env.newest.buildings) if (b.kind !== 'field' && ahead(b.x, b.y, 7) != null) return {building: b.id, tile: [b.x, b.y]};
  const place = (env.places || []).find(q => ahead(q.x, q.y, 10) != null);
  if (place) return {place: place.id, tile: [place.x, place.y]};
  return {node: null, tile: [Math.round(walk.x + fx * 0.7), Math.round(walk.y + fy * 0.7)]};
}
export function act(env) {
  if (!walk.on || !hooks.take) return;
  walk.input = performance.now(); walk.goal = null;
  const c = inFront(env);
  if (c.bot) hooks.talk(c.bot); else hooks.take(c);
}

/* ---- on a phone: a pad for the thumb to walk with, and a button that does what E does (a tap on the picture goes there, a drag looks round) ---- */
let pad = null;
function thumbs() {
  const want = walk.on && (matchMedia('(pointer: coarse)').matches || innerWidth <= 760);
  if (!want) { if (pad) pad.root.hidden = pad.act.hidden = true; return; }
  if (!pad) {
    const root = document.createElement('div'), ring = document.createElement('div'), knob = document.createElement('div'), act1 = document.createElement('button');
    root.className = 'walkpad'; ring.className = 'walkpad-ring'; knob.className = 'walkpad-knob'; act1.className = 'btn round walkact'; act1.type = 'button'; act1.textContent = 'E'; act1.title = 'What is in front of you';
    ring.append(knob); root.append(ring); (document.getElementById('hud') || document.body).append(root, act1);
    let id = null;
    const at = e => {
      const r = ring.getBoundingClientRect(), R = r.width / 2, dx = e.clientX - (r.left + R), dy = e.clientY - (r.top + R), d = Math.hypot(dx, dy), k = d > R ? R / d : 1;
      knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
      const px = (dx * k) / R, py = (dy * k) / R, dead = v => (Math.abs(v) < 0.18 ? 0 : (v - Math.sign(v) * 0.18) / 0.82);      // (a thumb is never quite still, nor quite straight)
      walk.pad = [-dead(py), dead(px)]; walk.input = performance.now();
      if (Math.hypot(...walk.pad) > 0.1 && !walk.padOn) { walk.padOn = true; walk.fresh = true; }
    };
    ring.addEventListener('pointerdown', e => { id = e.pointerId; try { ring.setPointerCapture(id); } catch (x) { /* (a pointer the browser no longer knows) */ } at(e); e.preventDefault(); });
    ring.addEventListener('pointermove', e => { if (e.pointerId === id) at(e); });
    const end = e => { if (e.pointerId !== id) return; id = null; walk.pad = [0, 0]; walk.padOn = false; knob.style.transform = ''; };
    ring.addEventListener('pointerup', end); ring.addEventListener('pointercancel', end);
    act1.onclick = () => hooks.act();
    pad = {root, act: act1};
  }
  pad.root.hidden = pad.act.hidden = false;
  lift();
}
let lifted = 0;
function lift() {          // (the pad and the button stay clear of the bar, however tall the bar is just now)
  if (!pad || pad.root.hidden) return;
  const bar = document.getElementById('playbar'), h = bar && !bar.hidden ? bar.offsetHeight : 0, b = (innerWidth <= 760 ? 78 : 84) + h + 14;
  pad.root.style.bottom = b + 'px'; pad.act.style.bottom = (b + 26) + 'px';
}
addEventListener('resize', () => thumbs());

/* ---- the keys and the mouse ---- */
/* The walking keys by where they are on the keyboard (so that they lie together on every one), under the names used here. */
const CODES = {KeyW: 'w', KeyA: 'a', KeyS: 's', KeyD: 'd', ArrowUp: 'arrowup', ArrowDown: 'arrowdown', ArrowLeft: 'arrowleft', ArrowRight: 'arrowright', ShiftLeft: 'shift', ShiftRight: 'shift'};
const MOVE = new Set(['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright']);
let hooks = {act: () => {}, pick: () => false, talk: () => {}, take: null, canvas: () => null, help: () => {}};
/* What the keys reach that this file does not know of: E's targets and the canvas (world.js); a talk, what a click
   offers and picking one of the offers (play.js); the help (walkhelp.js). */
export function walkHooks(h) { hooks = {...hooks, ...h}; }
const typing = () => { const el0 = document.activeElement; return !!el0 && (['INPUT', 'TEXTAREA', 'SELECT'].includes(el0.tagName) || el0.isContentEditable); };
addEventListener('keydown', e => {
  if (!walk.on || typing() || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase(), move = CODES[e.code] || (MOVE.has(k) ? k : '');
  walk.input = performance.now();
  const mine = () => { e.preventDefault(); e.stopPropagation(); const on = document.activeElement; if (on && on !== document.body && on.blur) on.blur(); };      // (a button pressed before keeps no hold of the keys)
  if (move) { if (move !== 'shift') mine(); down(move); return; }
  if (k === 'r' || k === 'f' || k === 'pageup' || k === 'pagedown') { mine(); down({pageup: 'r', pagedown: 'f'}[k] || k); return; }
  if (e.repeat && k !== 'escape') { if (k === ' ') mine(); return; }
  if (k === ' ') { mine(); walk.cruise = !walk.cruise; walk.goal = null; if (walk.cruise) walk.fresh = true; return; }
  if (k === 'e') { mine(); hooks.act(); return; }
  if (k === 'v') { mine(); walk.behind = !walk.behind; if (walk.behind && walk.far < 2) walk.far = 2.8; return; }
  if (k === 'm') { mine(); if (document.pointerLockElement) { setHand('mouse', false); document.exitPointerLock(); } else { setHand('mouse', true); holdPointer(hooks.canvas()); } return; }
  if (k === 'h' || k === '?') { mine(); hooks.help(); return; }
  if (/^[1-9]$/.test(k)) { if (hooks.pick(Number(k))) mine(); return; }
  if (k === 'enter') { const field = document.querySelector('#playbar .play-say input'); if (field && !field.disabled) { e.preventDefault(); field.focus(); } return; }      // (in a talk: back to the words)
  if (k === 'escape') {
    if (document.querySelector('#cards > .card')) return;                // (a card is open: Esc closes it first)
    if (hooks.help(false)) { e.stopImmediatePropagation(); return; }     // (… or the help)
    if (document.pointerLockElement) { document.exitPointerLock(); return; }
    e.stopImmediatePropagation(); stopWalk();
  }
}, true);
addEventListener('keyup', e => { const k = CODES[e.code] || e.key.toLowerCase(); up({pageup: 'r', pagedown: 'f'}[k] || k); });
const allUp = () => { walk.keys.clear(); since.clear(); };
addEventListener('blur', allUp); document.addEventListener('visibilitychange', allUp);
document.addEventListener('pointerlockchange', () => { if (walk.on) hint(); });
document.addEventListener('mousemove', e => {
  if (!walk.on || document.pointerLockElement !== hooks.canvas() || !document.pointerLockElement) return;
  const cut = v => held01(v, -140, 140);                                  // (browsers now and then report one wild leap of a held mouse)
  look(-cut(e.movementX) * 0.0024 * hand.look, -cut(e.movementY) * 0.0024 * hand.look);
});
/* Looking round: by the mouse, a drag, two fingers, or a test (radians). */
export function look(dyaw, dpitch) {
  walk.input = performance.now();
  walk.due[0] += dyaw; walk.due[1] += dpitch; walk.lookedAt = performance.now(); walk.swingV = 0; walk.face = null;
}
/* A drag over the picture, in pixels: the picture comes along with the pointer (or, if they like that better, the head turns the way the pointer goes). */
export function dragLook(dx, dy) { const s = (hand.drag === 'turn' ? -1 : 1) * 0.0036 * hand.look; look(dx * s, dy * s); }
/* Two fingers on a touchpad look round, as they move a page elsewhere; a mouse's wheel, or two fingers apart and
   together, takes the view back over the shoulder and to the eyes again. */
let roll = {at: -1e9, kind: ''};
export function wheelLook(e) {
  const now = performance.now(), px = e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? innerHeight : 1, dx = e.deltaX * px, dy = e.deltaY * px, notch = Math.abs(e.wheelDeltaY || 0);
  if (now - roll.at > 280 || e.ctrlKey) roll.kind = e.ctrlKey || e.deltaMode !== 0 || (!e.deltaX && notch >= 120 && notch % 120 === 0) ? 'far' : 'look';
  roll.at = now; walk.input = now;
  if (roll.kind === 'look') { look(-dx * 0.0026 * hand.look, -dy * 0.0021 * hand.look); return; }
  farther(Math.exp(held01(dy * (e.ctrlKey ? 0.012 : 0.0016), -0.3, 0.3)));
}
export function farther(k) {
  if (!walk.behind) { if (k > 1) { walk.behind = true; walk.far = 1.7; } return; }
  walk.far = Math.min(6.5, walk.far * k);
  if (walk.far < 1.5) { walk.behind = false; walk.far = 1.7; }
}
/* The pointer held for looking round with the mouse, without a button (M; where the browser allows it). */
export function holdPointer(cv) {
  if (!walk.on || !cv || document.pointerLockElement || !cv.requestPointerLock || matchMedia('(pointer: coarse)').matches) return;
  try { const p = cv.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* (not allowed here: dragging looks round instead) */ }
}

/* For whoever checks it (checks/walkcheck.py): keys held for a while, a look, a place to go to, E, and the walk as it is. */
window.walkInput = {
  press(k, ms = 600) { k = k.toLowerCase(); down(k); setTimeout(() => up(k), ms); },
  hold(k, on = true) { k = k.toLowerCase(); walk.input = performance.now(); if (on) down(k); else up(k); },
  side(way, ms = 600) { down('shift'); down(way > 0 ? 'd' : 'a'); setTimeout(() => { up('shift'); up(way > 0 ? 'd' : 'a'); }, ms); },
  look, act: () => hooks.act(), behind: on => { walk.behind = !!on; walk.far = 2.8; }, go: g => walkTo(g),
  face(x, y) { walk.yaw = Math.atan2(x - walk.x, y - walk.y); walk.due = [0, 0]; walk.turnV = walk.swingV = 0; walk.lookedAt = performance.now(); },
  state: () => ({on: walk.on, bot: walk.bot, x: Math.round(walk.x * 1000) / 1000, y: Math.round(walk.y * 1000) / 1000, eye: Math.round(walk.eye * 100) / 100, yaw: Math.round(walk.yaw * 1000) / 1000,
    pitch: Math.round(walk.pitch * 1000) / 1000, mode: walk.mode, tile: walk.tile, logical: walk.logical, back: !!walk.back, open: walk.open, inside: walk.inside, behind: walk.behind, over: Math.round(walk.over * 100) / 100,
    moving: walk.moving, why: walk.why, steps: walk.steps, refused: walk.refused, map: !!walk.map, lag: walk.behindBy, held: walk.held, goal: walk.goal ? {x: walk.goal.x, y: walk.goal.y, bot: walk.goal.bot || '', building: walk.goal.building || '', legs: (walk.goal.legs || []).length, at: walk.goal.at} : null,
    cruise: walk.cruise, metres: Math.round(walk.metres * 10) / 10}),
};
