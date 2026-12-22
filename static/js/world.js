/* The town in its land: the camera, who is where at the moment on the screen, names and spoken words, and what a
   click means. Every moment, of now or of the past, comes from the server; this shows them.

   The land is drawn in 3D (3d/scene.js: its heights, water, sky and what grows; 3d/buildings.js: what stands on it;
   3d/people.js: who lives there; 3d/animals.js and 3d/wild.js: the animals; 3d/things.js: its ways, its fires and its
   smoke) onto a canvas of its own. That picture is set onto the page's canvas, and over it, in the window's own
   pixels, come the names, what is said and thought, and the signs over heads (talk.js). So the page's canvas holds
   the whole town and nothing of the page round it: a saved picture and a film are just that canvas.

   The picture trails the newest moment a little and moves at the pace the world's minutes really arrive (motion.js).
   Every other part of the page talks to the town through the names this file gives out (the camera, look at this,
   what is under the pointer …): they are the same as when the town was drawn flat. */
import { A, bus, get, doing, cap, kindWord, OFFICE } from './util.js';
import { emote, MOOD_WORD } from './creature.js';
import { lookOf, lightOf, skyStep, drawSign } from './weather.js';
import { play, take, advance, frameAt, spot, where, arriving } from './motion.js';
import { speaks, thinks, outcomes, drawLabels, drawMap, setPlayed as playedAt, playedMs, forget, FONT } from './talk.js';
import { STEPS, makeGuard } from './spare.js';
import {LENS,  makeScene, ZOOM, TILT } from './3d/scene.js';
import { makeThings } from './3d/things.js';
import { makePeople } from './3d/people.js';
import { makeAnimals } from './3d/animals.js';
import { after } from './3d/busts.js';
import { makeWild } from './3d/wild.js';
import { makeBuildings, tallOf, wideOf, boxOf } from './3d/buildings.js';
import { roomy, storeys } from './3d/rooms.js';
import { walk, stepWalk, stopWalk, act as walkAct, inFront, walkTo, walkHooks, dragLook, wheelLook, farther } from './walk.js';

export { play };
/* The camera: the tile it looks at, how close (1: a town in the picture; more is closer), turned from its usual side
   (radians; 0 looks north-west, as the flat town was seen), and how steeply it looks down (radians). */
export const cam = {x: 32, y: 32, z: 1, turn: 0, tilt: 0.62, follow: true, to: null, zto: null, turnTo: null, tiltTo: null};
export const clicks = {take: null};      // while an inhabitant is led (play.js): what was clicked in the picture goes there first, with the tile and what grows on it
export const inset = {left: 0, right: 0, top: 0, bottom: 0, bar: 0};      // the parts of the window that panels cover (bar: the bar of whoever leads an inhabitant, above the ribbon): the camera looks at the middle of the rest
let cv = null, S = null, T3 = null, B3 = null, P3 = null, A3 = null, WD = null, asked3 = null, sceneOf = '', nodes = new Map(), nodeList = [], nodesV = -1, pointer = null, movedAt = -1e9, ask1 = {at: 0, text: ''}, pointed = null, labels = [], hover = null, told = () => {};
let indoors = new Set();        // whoever sleeps at home just now: inside, not drawn (the house says "zz")
const HOMES = new Set(['shelter', 'house']);
const DOORS = new Set(['shelter', 'house', 'store', 'workshop', 'weaver']);       // where a lantern hangs, in a town that has agreed on one at every door
const aside = {}, seenAt = {}, doneAt = {}, signs = {}, gait = {}, drawnAt = {}, fx = {}, lead = {}, glanced = {};
export const drawn = drawnAt;      // where each inhabitant was drawn last, in tiles (for whoever checks how smoothly they move)
/* The words that stand over heads in the picture right now (for whoever checks what a moment of the past shows). */
export const wordsShown = () => labels.filter(l => l.say).map(l => ({id: l.id, name: l.name, text: l.say.text, to: l.to || ''}));
export const shown = {thoughts: {}, ribbons: [], count: null, signs: {}, beasts: {}, wild: {}, lit: [], abed: {}, lights: 0, patina: {}, wear: {}, loads: {}, poses: {}, night: {}, map: null, mark: null, held: null, scene: null, cam: null, walk: null};      // what is on the picture right now (for whoever checks it)

export function setNodes(list, v) {
  nodes = new Map(list.map(n => [n[0] + ',' + n[1], [n[2], n[3]]])); nodeList = list; nodesV = v;
  if (S) { S.plants.setNodes(beside(list), v); stood = onWays(); }
}
let trod = new Map(), waysV = -1;       // trails worn into the land and paved paths: "x,y" -> 1 | 2 | 3
/* What lies on a tile that a deep-trodden or a paved way runs over (a hive, a bush, a boulder) is drawn beside the
   way, not in the middle of it. (A tree has its places on its tile already.) */
let stood = '';
const onWay = n => n[2] !== 'tree' && n[2] !== 'fish' && trod.get(n[0] + ',' + n[1]) >= 2;
const beside = list => list.map(n => (onWay(n) ? [n[0] + 0.3, n[1] - 0.27, ...n.slice(2)] : n));
const onWays = () => nodeList.filter(onWay).map(n => n[0] + ',' + n[1]).join(' ');
let wall = null;                        // the town's wall as it is planned: {box, closed, hue, parts: [{kind, tiles, done}]}
let graves = [];                        // a stone for each of the dead: [x, y, id, name, hue]
/* The world has fifteen spots for them; where one has several they stand side by side, not in one another (0.9.1). */
const apart = stones => { const had = new Map(); return stones.map(([x, y, ...more]) => { const k = x + ',' + y, n = had.get(k) || 0; had.set(k, n + 1); return [x + [0, 0.32, -0.32][n % 3], y + [0, 0.34, -0.34][Math.floor(n / 3) % 3], ...more]; }); };
export function setWays(list, v, plan = null, stones = null) {
  trod = new Map((list || []).map(n => [n[0] + ',' + n[1], n[2]])); waysV = v; wall = plan; if (stones) graves = apart(stones);
  if (S && onWays() !== stood) { S.plants.setNodes(beside(nodeList), nodesV); stood = onWays(); }       // (a way has come to where something lies, or has gone)
}
export const theGraves = () => graves;
let places = [], looked = null;         // the places out on the land that someone has found: [{id, kind, x, y, name, by, t}]; and the parts of the land the town has looked around in ("bx,by"; null in a world without places)
export function setLand(list, seen) { places = list || []; looked = seen ? new Set(seen.map(p => p[0] + ',' + p[1])) : null; }
export const thePlaces = () => places;
export const PLACE = {spring: 'hot spring', stones: 'old standing stones', greattree: 'giant tree', beetree: 'bee tree', crag: 'lookout crag',
  ruins: 'old ruins', waterfall: 'waterfall', cave: 'cave', pond: 'lily pond'};
export const PLACE_A = {spring: 'a hot spring', stones: 'a ring of old standing stones', greattree: 'a giant tree', beetree: 'a bee tree', crag: 'a lookout crag',
  ruins: 'the ruins of an old house', waterfall: 'a waterfall', cave: 'a cave', pond: 'a lily pond'};
const NODE = {tree: 'this tree', boulder: 'this rock', berries: 'these berries', fish: 'this fishing spot', reeds: 'these reeds', clay: 'this clay', ore: 'this ore', herbs: 'these herbs', hive: 'this hive', rubble: 'this rubble', honey: 'this bee tree'};
const TALL = {crag: 8, greattree: 15, beetree: 8, waterfall: 4, cave: 3.5, stones: 3, ruins: 2.5, spring: 1.2, pond: 1.2};      // how high a place stands, in metres: where the camera looks, where its name goes
export const placeWord = p => p.name ? `${p.name} (the ${PLACE[p.kind] || 'place'})` : `the ${PLACE[p.kind] || 'place'}`;
export const theWall = () => wall;
export const theNodes = () => nodes;

/* ---- how sharp the picture is, and how much there is in it ----
   Where a computer is too slow for all of it, something is left out, a step at a time (spare.js): first grass and
   leaves, then the shadows are drawn less often, and only then is the picture made of fewer pixels. Off where pictures
   are taken of the page by a program, and when Settings says "always sharp". A computer whose browser draws 3D without
   its graphics card gets a lighter picture from the start (no shadows, a coarser ground, fewer trees). */
export const sharp = makeGuard();
function sharpness(now) {
  if (sharp.auto && !sharp.stuck && (sharp.force || !navigator.webdriver)) return sharp.next(now);
  sharp.seen = now;
  return STEPS[sharp.auto || sharp.force || sharp.set ? sharp.at : 0];
}
/* How much is in the picture: 'auto' (by what the computer's graphics can do), 'low', 'high'. /?quality=low asks for
   one, and so does Settings (setQuality). */
const asked = new URLSearchParams(location.search).get('quality');
export const quality = {level: ['low', 'high', 'auto'].includes(asked) ? asked : 'auto', low: false, asked: !!asked};
export function setQuality(level) {
  if (quality.asked || !['low', 'high', 'auto'].includes(level) || level === quality.level) return;
  quality.level = level; sharp.fresh();
  if (S) { S.scene.remove(T3.group, B3.group, P3.group, A3.group, WD.group); for (const x of [T3, B3, P3, A3, WD]) x.dispose(); S.dispose(); S = null; T3 = B3 = P3 = A3 = WD = null; }       // (the land is set up anew, in the other measure)
}
after(() => !!shown.scene || !A.W || performance.now() > 9000);      // (the faces beside the land are drawn once it is there; busts.js)
function ensure(W) {             // the 3D land of this world, made once
  const id = W.seed + ':' + W.name + ':' + W.size;
  if (S && sceneOf === id) return;
  if (S) { S.scene.remove(T3.group, B3.group, P3.group, A3.group, WD.group); for (const x of [T3, B3, P3, A3, WD]) x.dispose(); S.load(W); } else S = makeScene(W, {level: quality.level});
  T3 = makeThings(S.land, W, {low: S.low}); B3 = makeBuildings(S.land, W, {low: S.low, sky: S.sky.uniforms}); P3 = makePeople(S.land, W, {low: S.low}); A3 = makeAnimals(S.land, W, {low: S.low}); WD = makeWild(S.land, W);
  S.scene.add(T3.group, B3.group, P3.group, A3.group, WD.group);
  if (asked3) { WD.force(asked3); asked3 = null; }
  quality.low = S.low;
  if (S.low && quality.level === 'auto' && !sharp.set) { sharp.at = STEPS.length - 1; sharp.stuck = true; sharp.set = true; }      // (and of fewer pixels: that is what a processor is slowest at)
  S.plants.setNodes(beside(nodeList), nodesV); stood = onWays(); sceneOf = id; draw.built = draw.footings = null;
}

/* ---- the playhead ---- */
let landAt = 0, landAsked = 0;  // when the land was last asked for, and which asking was the latest (an answer that comes late is not put over a newer one)
/* Milliseconds a world minute lasts on the screen: the living town's own pace; while the past is played, the speed it is played at. */
const minuteMs = () => (!A.live && playedMs() ? playedMs() : A.W.seconds_per_tick * 1000);
/* Told by whoever plays the past (past.js): how long a world minute lasts on the screen now; 0 when it stops. */
export function setPlayed(ms) { playedAt(ms); }
/* A new moment to show. One that follows on the last (`flow`: the living world, or the past played minute by minute)
   is moved into; any other is shown at once. */
export function show(frame, isLive, flow = isLive) {
  const now = performance.now(), newest = play.frames[play.frames.length - 1];
  const next = flow && newest && frame.t > newest.t && frame.t - newest.t <= 5;
  if (A.cur) for (const b of frame.buildings) {            // what is new pops up, what is finished gets its moment
    const was = A.cur.buildings.find(x => x.id === b.id);
    if (!was && next) seenAt[b.id] = now;
    if (was && !was.done && b.done && next) doneAt[b.id] = now;
  }
  frame.folk = frame.bots.concat(frame.guests || []);        // whoever is drawn as one of them: the inhabitants, and a guest from elsewhere
  frame.by = Object.fromEntries(frame.folk.concat(frame.beasts || []).map(b => [b.id, b]));
  take(frame, flow, now, minuteMs());
  A.cur = frame; A.gotAt = now;
  if (frame.center) A.W.center = frame.center;              // (its middle is where the founders chose to settle)
  for (const b of frame.folk) { A.names[b.id] = b.name; A.hues[b.id] = b.hue; }
  if (frame.nodes) { setNodes(frame.nodes, frame.nodes_v); setWays(frame.ways, frame.ways_v || 0, frame.wall, frame.graves || []); setLand(frame.places, frame.seen); }
  else if ((frame.nodes_v !== nodesV || (frame.ways_v || 0) !== waysV) && (isLive || flow || now - landAt > 600)) {       // what grows was gathered, a trail has worn in, or a part of the wall stands: the land is fetched anew
    nodesV = frame.nodes_v; waysV = frame.ways_v || 0; landAt = now;       // (while the past flies by in stills, not for every one of them: the next still asks again)
    const asked = ++landAsked;
    get(`/api/frame?nodes=1&t=${isLive ? 'live' : frame.t}`).then(f => { if (asked !== landAsked) return; setNodes(f.nodes, f.nodes_v); setWays(f.ways, f.ways_v || 0, f.wall, f.graves || []); setLand(f.places, f.seen); });
  }
}
/* How close to the middle of the picture someone stands, 0 (out of sight) to 1: for how loud a voice is, and whose turn it is. */
export const nearness = id => Math.max(0, Math.min(1, (fx[id] || {}).near == null ? 0.5 : fx[id].near));
/* How it runs, for whoever wants to know why the picture is not smooth: pictures a second, what a picture takes to
   work out (ms), how the world's minutes arrive (seconds between them, on average and at the longest, of the last
   dozen), how sharp the picture is kept (1: as sharp as the screen), and whether it is the lighter picture. */
export function runs() {
  return {fps: Math.round(play.fps), ms: Math.round(play.ms * 10) / 10, ...arriving(), sharp: STEPS[sharp.at], green: sharp.green, shade: sharp.shade, stuck: sharp.stuck, kept: true, light: quality.low, triangles: S ? S.state.drawn : 0};
}
/* Called with each moment as it comes onto the screen (a little after it arrived). */
export function onShown(fn) { told = fn; }

/* A sign over someone's head for a few seconds: a light bulb for a new plan, a heart, an exclamation mark. */
export function sign(id, kind, ms = 3500) { signs[id] = {kind, until: performance.now() + ms}; }
let rung = null;                // the bell has just been rung there: rings go out from the place
export function ring(x, y) { rung = {x, y, at: performance.now()}; }
let streak = null;              // a star has just fallen: its streak across the sky
export function shootingStar(pos) { streak = {pos, at: performance.now()}; }

export function flyTo(x, y, z = null) { cam.follow = false; cam.to = {x, y, z}; cam.zto = null; }
/* "Look": the camera goes to something that was named in a card or a notice, and marks it for a few seconds, so that
   nobody has to search the picture for it. `what`: {building: id} | {place: id} | {bot: id} | {pos: [x, y]}. From far
   away the camera is there at once and glides only the last steps; from far above it also comes closer (in the 3D
   land a house and a person are small from where a whole town shows: it comes closer than the flat picture did).
   Returns whether there was such a thing to look at. */
const pointer1 = {what: null, until: 0}, about = {what: null};       // what "look" has just pointed out, and what the open card is about
function whereIs(what) {         // [x, y (tiles), how high it stands (metres), how wide it is (metres)]
  const cur = A.cur;
  if (!what || !cur) return null;
  if (what.building) { const b = cur.buildings.find(x => x.id === what.building); return b ? [b.x, b.y, tallOf(b), wideOf(b)] : null; }
  if (what.place) { const q = places.find(x => x.id === what.place); return q ? [q.x, q.y, TALL[q.kind] || 3, 3.2] : null; }
  if (what.bot) { const b = cur.by[what.bot], p = b && (drawnAt[b.id] || [b.x, b.y]); return p ? [p[0], p[1], 2, 0.9] : null; }
  return what.pos ? [what.pos[0], what.pos[1], 1.5, 2.4] : null;
}
/* (0.9) The picture on a building's or a place's card: the running scene itself, as it is at this moment, seen from the
   side where least stands before it (its door's side, if it has one). It is drawn beside the next big picture, and
   again while the card is open: every few seconds, where a graphics card does it in passing. */
const portraits = new Map();     // the canvas → {what, at (when it was last drawn), from}
export function pictured(what, canvas) { portraits.set(canvas, {what, at: -1e9, from: null}); }
function portray(now) {
  for (const [canvas, p] of portraits) {
    if (!canvas.isConnected) { if (p.at > 0) portraits.delete(canvas); continue; }
    if (now - p.at < (quality.low ? 60000 : 4000)) continue;
    const o = portrait(p.what, canvas.width / canvas.height); if (!o) { portraits.delete(canvas); continue; }
    const rings = T3.rings.visible; T3.rings.visible = false;
    const part = S.snap(o, canvas.width, canvas.height), first = p.at < 0;
    T3.rings.visible = rings;
    if (!part) return;
    const g2 = canvas.getContext('2d'); g2.imageSmoothingQuality = 'high'; g2.drawImage(S.gl, ...part, 0, 0, canvas.width, canvas.height);
    p.at = now; canvas.dataset.drawn = String((Number(canvas.dataset.drawn) || 0) + 1); if (first) canvas.classList.add('there');
    return;                      // (one of them beside each picture)
  }
}
/* From where it is seen best. The ways that are tried: round it, first a little to the side of its door, then further
   round; and from higher up. What counts against one: how much of it is hidden behind other buildings, trees, a hill. */
function portrait(what, aspect) {
  const p = whereIs(what), land = S.land, T1 = land.T; if (!p) return null;
  const [x, y, tall, wide] = p, half = Math.tan(LENS * Math.PI / 360), foot = what.building ? B3.footOf(what.building) : null, door = foot && foot.doors && foot.doors[0], place1 = what.place && places.find(q => q.id === what.place);
  const front = door ? Math.atan2(door.nx * Math.cos(foot.turn) + door.nz * Math.sin(foot.turn), -door.nx * Math.sin(foot.turn) + door.nz * Math.cos(foot.turn)) : place1 && place1.face ? Math.atan2(place1.face[0], place1.face[1]) : foot ? foot.turn : Math.PI / 4;
  const up = tall * 0.44, others = A.cur.buildings.filter(b => b.id !== what.building && Math.abs(b.x - x) < 7 && Math.abs(b.y - y) < 7).map(b => [(b.x - x) * T1, (b.y - y) * T1, wideOf(b) * 0.85, b.done ? tallOf(b) : 2]), trees = [];
  for (let dy = -6; dy <= 6; dy += 3) for (let dx = -6; dx <= 6; dx += 3) for (const o of S.plants.obstaclesAt(Math.round(x) + dx, Math.round(y) + dy)) trees.push([(o[0] - x) * T1, (o[1] - y) * T1, 2.2, o[2] > 0.5 ? 2 : 9]);
  let best = null;
  for (const tilt of [0.40, 0.62]) for (const side of [0.62, -0.62, 0.3, -0.3, 0.95, -0.95, 1.5, -1.5, 2.2, -2.2, 3.1]) {
    const turn = front + side, sx = Math.sin(turn), sy = Math.cos(turn), dist = Math.max((tall * 0.5 * Math.cos(tilt) + wide * Math.sin(tilt) * 0.9) / half, wide * 1.12 / (half * aspect)) * 1.16 + wide * 0.5, base = land.top(x, y), rise = Math.tan(tilt);
    let near = dist - (wide * 1.42 + 0.8) * Math.cos(tilt) - tall * 0.6 * Math.sin(tilt) - 0.6, hidden = 0;      // (before its nearest corner, eaves and all)
    // (as near as the ground at the picture's lower edge comes: closer than that there is nothing of it to be seen)
    for (let s = wide; s < dist; s += 1.5) for (const q of [-0.8, 0, 0.8]) {
      const off = q * dist * half * aspect, gx = sx * s - sy * off, gy = sy * s + sx * off, h = land.top(x + gx / T1, y + gy / T1) - base - up;
      const depth = dist - s * Math.cos(tilt) - h * Math.sin(tilt), low = s * Math.sin(tilt) - h * Math.cos(tilt);
      if (depth > 0.5 && Math.abs(low) < depth * half * 1.04) near = Math.min(near, depth - 0.4);
      if (q === 0 && h > (s - wide) * rise + 0.5) hidden += 0.25;                                // (the ground itself rises before it)
    }
    for (const [ox, oy, r, high] of [...others, ...trees]) {
      const s = ox * sx + oy * sy, off = Math.abs(-ox * sy + oy * sx), over = high - Math.max(0, s - wide * 0.4) * rise;
      if (s > wide * 0.5 && dist - s * Math.cos(tilt) > near && off < r + wide * 0.75 && over > 0) hidden += Math.min(1, over / Math.max(2.5, tall)) * (1 - 0.6 * off / (r + wide * 0.75));
    }
    const cost = hidden * 3 + Math.abs(Math.abs(side) - 0.62) * 0.55 + (tilt > 0.5 ? 0.45 : 0);
    if (!best || cost < best.cost) best = {x, y, up, dist, tilt, turn, near: Math.max(1, near), cost};
  }
  return best;
}
export function lookAt(what, z = 1.4, mark = true) {      // (mark: point it out for a few seconds)
  const p = whereIs(what);
  if (!p) return false;
  const near = z * 1.7, far = Math.hypot(p[0] - cam.x, p[1] - cam.y);
  if (far > 10) { const k = (far - 5) / far; cam.x += (p[0] - cam.x) * k; cam.y += (p[1] - cam.y) * k; }
  if (what.bot) { cam.to = null; if (cam.z < near - 0.2) zoomTo(near); }       // (whoever was picked is followed: main.js sees to that)
  else {                                      // (something tall: the camera looks at the middle of it, not at its foot, or its top would be out of the picture)
    const back = S && !what.pos ? Math.max(0, p[2] - 3) * 0.5 / Math.tan(Math.max(0.3, S.state.tilt)) / S.land.T : 0, a = S ? S.state.turn : 0;
    cam.follow = false; cam.to = {x: p[0] - Math.sin(a) * back, y: p[1] - Math.cos(a) * back, z: cam.z < near - 0.2 ? near : null, fast: true}; cam.zto = null;
  }
  if (mark) { pointer1.what = what; pointer1.until = performance.now() + 5200; }
  return true;
}
/* What the open card is about (a building or a place): a quiet ring stays under it. */
export function setHeld(what) { about.what = what || null; }
/* The building that is looked into: its roof fades away, the walls in the way come down to the knee, and what is in
   it shows, and who. One at a time: the one asked for on its card ("Look inside"; by: 'card'), or else the one the
   camera has come close to (by: 'near'). storey: which of its floors (null: the one with beds while someone sleeps). */
const looking = {id: null, by: null, storey: null, shut: null};      // (shut: closed on its card: not opened again by coming close until the camera has gone away)
export function lookInside(id, on = true, only = null) {      // (only: close it only if it was opened so: 'card' when its card is closed)
  if (!on || !id) { if (looking.id && (!id || looking.id === id) && (!only || looking.by === only)) { looking.shut = looking.id; looking.id = null; looking.by = null; looking.storey = null; } return false; }
  looking.id = id; looking.by = 'card'; looking.storey = null; looking.shut = null;
  const b = A.cur && A.cur.buildings.find(x => x.id === id);
  lookAt(b && storeys(b) < 2 ? {pos: [b.x, b.y]} : {building: id}, cv && cv.clientWidth < 700 ? 4.2 : 6.2, false);      // (at its floor, not at the middle of all of it, unless it has two: a mill is tall, its room is at its foot; on a phone not as close)
  cam.tiltTo = Math.max(cam.tiltTo == null ? cam.tilt : cam.tiltTo, 0.86);       // (from a little more above: over the walls that are left, into the room)
  return true;
}
export const lookedInto = () => ({id: looking.id, by: looking.by, open: !!(B3 && B3.inside.id === looking.id && B3.inside.fade < 0.5), storey: B3 ? B3.inside.storey : 0});
/* (0.6) A building's walls and doors as whoever walks meets them (3d/buildings.js footOf): for whoever checks it. */
export const footOf = id => (B3 ? B3.footOf(id) : null);
export const whereDrawn = id => drawnAt[id] || null;
export function upstairs(on) { looking.storey = on ? 1 : 0; }
export function home() { const c = A.W.center || [A.W.size[0] / 2, A.W.size[1] / 2]; flyTo(c[0], c[1]); }
const zoomIn = z => Math.max(ZOOM[0], Math.min(ZOOM[1], z));
export function zoomBy(f) { cam.z = zoomIn(cam.z * f); if (cam.to) cam.to.z = null; cam.zto = null; }
/* Closer or further away, gently, while the camera goes on following whoever it follows. */
export function zoomTo(z) { cam.zto = zoomIn(z); }
/* The view turned round what the camera looks at (radians; to the left when positive), and tilted (up when positive), gently. */
export function turnBy(a) { cam.turnTo = (cam.turnTo == null ? cam.turn : cam.turnTo) + a; }
export function tiltBy(a) { cam.tiltTo = Math.max(TILT[0], Math.min(TILT[1], (cam.tiltTo == null ? cam.tilt : cam.tiltTo) + a)); }
/* The view as it is when a town is opened: from the south-east, looking down at an angle. */
export function upright() { cam.turnTo = Math.round(cam.turn / (2 * Math.PI)) * 2 * Math.PI; cam.tiltTo = 0.62; }
/* For whoever checks what lives beside the town: ask for one of them now ({birds, deer, fish, flies, glow}; see 3d/wild.js). */
export function ambientForce(what) { if (WD) WD.force(what); else asked3 = what; }
/* Something to draw over the finished picture, in the window's own measure: fn(g, width, height), or null. (What is
   drawn there is part of the canvas, so it is in a saved picture and in a film; the page's panels are not.) */
let over = null;
export function setOverlay(fn) { over = fn; }
export const canvas = () => cv;
/* How close the camera has to be to show all of a piece of land (tiles x0..x1, y0..y1) in a window of this size. */
export function zoomFor(x0, y0, x1, y1, wide, high) {
  const T = S ? S.land.T : 8, span = Math.hypot(x1 - x0, y1 - y0) * T + 4 * T;
  return zoomIn(Math.min(wide / 1100, high / 700) * 300 / span * 1.9);
}

function toolOf(b, walking) {
  if (b.task === 'guard' || (b.task === 'search' && A.cur && A.cur.clock && A.cur.clock.night)) return 'lantern';      // a light in the dark: watching the store, searching the forest
  if (b.task === 'burn' && !b.moving) return 'torch';
  if (b.task === 'outing' && !b.moving && !walking && (places.find(q => q.id === b.arg) || {}).kind === 'cave') return 'torch';      // into the cave with a torch
  if (b.guest === 'bard' && !b.moving && !walking) return 'lute';
  if (b.task === 'herd') return 'crook';                                    // out for the sheep and home with them: a shepherd's staff
  if (walking || b.moving || !b.task) return null;
  if (b.task === 'gather') { const n = nodes.get(b.x + ',' + b.y); return b.arg === 'wood' ? 'axe' : ['stone', 'ore', 'clay'].includes(b.arg) ? 'pick' : n && n[0] === 'fish' ? 'rod' : 'basket'; }
  if (b.task === 'make') {            // at the workshop and the smithy it hammers; at the weaver's and the kiln its hands are enough
    const site = A.cur && A.cur.buildings.find(x => x.id === b.at);
    return site && (site.kind === 'workshop' || site.kind === 'smithy') ? 'hammer' : null;
  }
  if (b.task === 'leisure' && b.arg === 'fish') return 'rod';              // fishing for fun
  return {help: 'hammer', farm: 'hoe', found: 'stake', pave: 'hammer', wall: 'hammer'}[b.task] || null;
}
/* What shows on its back: the most of what it carries, once that is a load (two of a thing; of food, more than the bite
   it has with it for itself). */
function carried(b) {
  const goods = Object.entries(b.pack || {}).filter(([what, n]) => n >= (what === 'food' ? 6 : 2)).sort((x, y) => y[1] - x[1] || (x[0] < y[0] ? -1 : 1));
  return goods.length ? goods[0][0] : null;
}

/* What the small signs over heads mean, for whoever points at one. */
export const SIGN = {zzz: 'asleep', dots: 'thinking of what to say', heart: 'full of warmth', note: 'humming a tune', whistle: 'whistling, uneasy', cloud: 'upset',
  bulb: 'has a new plan', thought: 'has something in mind', pondering: 'a thought is taking shape', bang: 'has met someone', aye: 'voted for it', nay: 'voted against it',
  wish: 'asking whoever watches for something', ill: 'has a fever'};
const UNEASY = ['hungry', 'starving', 'freezing', 'soaked', 'hurt', 'angry', 'lonely', 'grieving'];
/* What an inhabitant does by itself, drawing aside: it hums when it is idle and cheerful (or at work, if that is its way), its
   tool makes a sound when it comes down, and a few quirks show. `near`: how close to the middle of the picture it is (0 to 1). */
function ways(b, G, near, t, now, say, L) {
  const f = fx[b.id] || (fx[b.id] = {hum: 0, swing: 0, fell: false, sign: null, hop: 0, spin: [0, 0]});
  const tool = toolOf(b, G.walking), quirk = b.quirk || '', asleep = b.task === 'rest' && !b.moving && !G.walking;
  if (tool) {                                  // the sound of work: when the tool comes down
    const s = Math.sin(t / 150 + b.hue);
    if (f.swing > 0.9 && s < f.swing && !f.fell) { f.fell = true; if (A.live && tool !== 'crook') bus.emit('hit', {tool, near}); }
    if (s < 0) f.fell = false;
    f.swing = s;
  }
  const feast = A.cur && A.cur.meet && A.cur.meet.kind === 'feast' && A.cur.meet.open && b.task === 'attend';       // at a feast everyone sings, each a tune of its own
  const hums = !say && !b.pause && !G.walking && !asleep && (feast || (b.task === 'idle' && b.mood === 'cheerful') || (b.task === 'leisure' && b.arg === 'sing') || (b.guest === 'bard' && !b.leaving) || (tool && tool !== 'rod' && quirk.startsWith('hums while')) || (tool === 'rod' && quirk.startsWith('sings to the fish')));
  const whistles = !say && !asleep && !hums && quirk.startsWith('whistles when') && UNEASY.includes(b.mood);
  f.sign = hums ? 'note' : whistles ? 'whistle' : null;
  if (f.sign && A.live && now - f.hum > 9000 + (b.hue % 7) * 700) { f.hum = now; bus.emit('hum', {id: b.id, hue: b.hue, stage: b.stage, near, whistle: whistles}); }
  const wet = L.sky === 'rain' || L.sky === 'storm';
  f.hop = G.walking && wet && quirk.startsWith("can't pass a puddle") ? Math.abs(Math.sin(G.stride * 0.5)) * 0.25 : 0;      // into every puddle
  const thinking = !b.task && A.live && quirk.startsWith('walks in circles');                                              // round and round, while it makes up its mind
  f.spin = thinking ? [Math.cos(t / 380) * 0.2, Math.sin(t / 380) * 0.2] : [f.spin[0] * 0.9, f.spin[1] * 0.9];
  f.held = tool;
  return f;
}
/* Is the Tiiny writing a thought for this one right now (a plan, an evening thought, a passing thought)? */
function pondering(id) {
  const d = A.S.thoughts && A.S.thoughts.doing;
  return !!d && d.bot === id && ['plan', 'reflect', 'muse'].includes(d.kind);
}
/* A pen under the pointer, in words. */
function penWord(b, f) {
  const n = f ? f.n : 0;
  return (b.name ? `${b.name} (pen)` : 'a pen') + (n ? `: ${n} sheep` + (f.lambs ? `, ${f.lambs === 1 ? 'one of them a lamb' : f.lambs + ' of them lambs'}` : '') : ', empty');
}
const turnTo = (from, to, k) => { let d = (to - from) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return from + d * k; };
const facing = (x0, y0, x1, y1) => Math.atan2(x1 - x0, y1 - y0);       // the way from one place to another, as a figure turns to it

function draw(t) {
  requestAnimationFrame(draw);
  const W = A.W;
  if (!play.frames.length || !W || !cv) return;
  ensure(W);
  const now = performance.now(), dpr = window.devicePixelRatio || 1, cw = cv.clientWidth, ch = cv.clientHeight;
  if (!cw || !ch) return;
  if (quality.low && now - (draw.heavy || 0) < Math.max(100, 2 * (draw.cost || 0))) return;      // (a browser that draws without a graphics card: the land is drawn anew a few times a second, and between two pictures the page has the time it needs)
  draw.heavy = now;
  if (cv.width !== Math.round(cw * dpr) || cv.height !== Math.round(ch * dpr)) { cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); }
  const g = cv.getContext('2d', {alpha: false}), land = S.land, T = land.T;
  advance(now, minuteMs(), quality.low ? 1500 : 120);
  const since = Math.max(1, now - (draw.last || now)), cur = frameAt(play.t), frameMs = Math.min(120, since);
  const ease = rate => 1 - Math.pow(1 - rate, Math.min(1500, since) / 16.7);       // (how far something has come that moves this much of its way in a sixtieth of a second: however long the picture took)
  draw.last = now;
  if (cur.t !== play.told) { play.told = cur.t; told(cur); }
  // -- where everyone is at this moment, and which way each is going
  const at = {}, tile = {};
  for (const b of cur.folk) {
    const p = where(b.id, play.t) || spot(b);
    const G = gait[b.id] || (gait[b.id] = {x: p[0], y: p[1], fx: p[0], fy: p[1], stride: b.hue || 0, head: ((b.hue || 0) % 7) - 3, speed: 0, walking: false});
    const dx = p[0] - G.x, dy = p[1] - G.y, d = Math.hypot(dx, dy);
    if (d < 3) {                                           // (further than that in one drawing is a jump in time, not a walk)
      if (play.frames.length > 2 && d > play.worst) play.worst = d;
      if (d > 0.6) play.jumps++;
    }
    G.speed = d >= 3 ? 0 : G.speed * 0.75 + (d / frameMs) * 0.25;
    G.x = p[0]; G.y = p[1];
    // Where it is drawn follows where it really is, a little behind: that rounds the corners of its way from tile to
    // tile. Its feet keep step with the ground it covers, but never faster than feet go; it turns to where it walks.
    if (d >= 3 || Math.hypot(p[0] - G.fx, p[1] - G.fy) > 2.5) { G.fx = p[0]; G.fy = p[1]; }
    else {
      const ms = Math.min(1500, since), k = 1 - Math.exp(-ms / (0.32 * minuteMs())), mx = (p[0] - G.fx) * k, my = (p[1] - G.fy) * k, md = Math.hypot(mx, my);
      G.fx += mx; G.fy += my;
      G.stride += Math.min(md * T * 2.2, ms / 1000 * 6.6);
      if (md > 0.0012) G.head = turnTo(G.head, facing(0, 0, mx, my), Math.min(1, frameMs / 160));
    }
    G.walking = G.speed * W.seconds_per_tick * 1000 > 0.06 || Math.hypot(p[0] - G.fx, p[1] - G.fy) > 0.06;      // more than a sixteenth of a tile per tick, or still catching up
    at[b.id] = [G.fx, G.fy];
    if (!G.walking && !b.moving) (tile[b.x + ',' + b.y] = tile[b.x + ',' + b.y] || []).push(b);
  }
  for (const id of Object.keys(gait)) if (!cur.by[id]) { delete gait[id]; delete aside[id]; delete drawnAt[id]; delete fx[id]; delete lead[id]; forget(id); }
  // (0.6) walked by hand: the page leads, and the one who is walked is where the walk is
  if (walk.on && (!A.live || over)) stopWalk();
  const newest = play.frames[play.frames.length - 1], wb = walk.on && newest && newest.by ? newest.by[walk.bot] : null;
  let walked = false;
  if (walk.on && wb) {
    const G0 = gait[walk.bot], other = wb.task === 'talk' || wb.task === 'give' ? wb.arg : wb.pause ? (cur.folk.find(x => (x.task === 'talk' || x.task === 'give') && x.arg === walk.bot) || {}).id : null;
    const look = P3.lookFor(walk.bot) || {}, she = wb.sex === 'he' ? ['He', 'him'] : wb.sex === 'she' ? ['She', 'her'] : [wb.name, 'them'];
    const leads = stepWalk(now, since, {land, T, newest, drawn: at[walk.bot], seen: drawnAt[walk.bot], head: G0 ? G0.head : null, tall: look.tall || (wb.stage === 'elder' ? 1.66 : 1.72), plants: S.plants, B3, spt: minuteMs() / 1000,
      name: she[0], him: she[1], doing: doing(wb)[0], with: other ? drawnAt[other] || at[other] || null : null, at: drawnAt});      // (where they are drawn: a step aside from the middle of their tile, often)
    walked = !!at[walk.bot];
    if (walked) {                                      // (drawn where the walk is, whoever leads it just now: the eyes and the figure are one)
      at[walk.bot] = [walk.x, walk.y];
      if (G0) { G0.fx = walk.x; G0.fy = walk.y; G0.side = [0, 0]; if (leads) { G0.walking = walk.moving; G0.stride = walk.stride; } if (walk.mode !== 'held' && walk.mode !== 'busy') G0.head = walk.yaw; }      // (she faces where her eyes look, unless the world walks her)
    }
  }
  const fixed = id => walked && id === walk.bot;      // (whoever is walked by hand is not pushed aside: the others make way)
  const sites = new Map(cur.buildings.filter(b => b.kind !== 'field' && !(b.kind === 'bridge' && b.done)).map(b => [b.x + ',' + b.y, b.id]));
  const rising = new Map((cur.walling || []).map(([i, p, need]) => [i, [p, need]]));       // the parts of the wall that are being built just now
  if (wall) for (const [i] of rising) if (wall.parts[i]) sites.set(wall.parts[i].tiles[0].join(), null);
  for (const b of cur.folk) {                              // whoever walks is on its way: nothing pushes it aside
    const o = aside[b.id] = aside[b.id] || [0, 0];
    if (fixed(b.id)) { o[0] = o[1] = 0; continue; }
    if (gait[b.id].walking || b.moving) { o[0] *= 0.85; o[1] *= 0.85; at[b.id][0] += o[0]; at[b.id][1] += o[1]; }
  }
  const looks = {};                                        // whom or what each turns to while it stands: [x, y]
  if (walked) for (const k of Object.keys(tile)) { tile[k] = tile[k].filter(b => b.id !== walk.bot); if (!tile[k].length) delete tile[k]; }
  for (const [key, here] of Object.entries(tile)) here.forEach((b, i) => {
    // several who stand on one tile stand side by side; around a building they work on, in front of it; whoever sleeps inside stays inside
    const n = here.length, awake = !(b.task === 'rest'), r = sites.has(key) && awake ? 0.52 : n > 1 ? Math.min(0.4, 0.12 + 0.05 * n) : 0;
    const turn = sites.has(key) ? 0.45 + (i + 0.5) * 2.2 / n : 0.6 + i * 6.283 / n, face = (sites.has(key) && B3 && B3.made[sites.get(key)] ? B3.made[sites.get(key)].turn : 0) || 0;      // (before a building: on the side its door is on)
    const ux = r * Math.cos(turn), uz = r * Math.sin(turn), want = r ? [ux * Math.cos(face) + uz * Math.sin(face), -ux * Math.sin(face) + uz * Math.cos(face)] : [0, 0], o = aside[b.id], k = ease(0.1);
    o[0] += (want[0] - o[0]) * k; o[1] += (want[1] - o[1]) * k;
    at[b.id][0] += o[0]; at[b.id][1] += o[1];
    if (sites.has(key) && awake) looks[b.id] = [b.x, b.y];                    // whoever works on a building looks at it
    if (b.task === 'attend' && cur.meet) looks[b.id] = [cur.meet.x, cur.meet.y];      // at the assembly everyone looks at the fire
    if (b.task === 'talk' || b.pause) {                                        // two who talk look at each other
      const other = cur.folk.find(x => b.task === 'talk' ? x.id === b.arg : x.task === 'talk' && x.arg === b.id && !x.moving);
      if (other && at[other.id]) looks[b.id] = at[other.id];
    }
  });
  if (walked) for (const b of cur.folk) {               // (0.6) whoever stands about looks up a moment as the walked one comes by
    if (b.id === walk.bot || !at[b.id]) continue;
    const d = Math.hypot(at[b.id][0] - walk.x, at[b.id][1] - walk.y) * T;
    if (d > 7) { delete glanced[b.id]; continue; }
    if (d < 5 && !b.moving && !gait[b.id].walking && b.task !== 'rest' && glanced[b.id] == null) glanced[b.id] = now + 2600;
    if (glanced[b.id] > now && !(b.task === 'talk' || b.pause)) looks[b.id] = [walk.x, walk.y];
  }
  shown.glances = Object.keys(glanced).filter(id => glanced[id] > now);
  for (const b of cur.folk) drawnAt[b.id] = at[b.id];
  // -- the camera: gliding to what was asked for, following whoever is followed
  if (cam.to) {                               // gliding to a place someone asked to see (and closer, if that was asked: both are seen through to the end)
    const k = ease(cam.to.fast ? 0.2 : 0.12);
    cam.x += (cam.to.x - cam.x) * k; cam.y += (cam.to.y - cam.y) * k;
    if (cam.to.z) cam.z += (cam.to.z - cam.z) * k;
    if (Math.abs(cam.to.x - cam.x) + Math.abs(cam.to.y - cam.y) < 0.02 && (!cam.to.z || Math.abs(cam.to.z - cam.z) < 0.01)) cam.to = null;
  } else if (cam.follow && A.selected && at[A.selected]) { const k = ease(0.08); cam.x += (at[A.selected][0] - cam.x) * k; cam.y += (at[A.selected][1] - cam.y) * k; }
  if (cam.zto) { cam.z += (cam.zto - cam.z) * ease(0.05); if (Math.abs(cam.zto - cam.z) < 0.01) cam.zto = null; }
  if (cam.turnTo != null) { cam.turn += (cam.turnTo - cam.turn) * ease(0.12); if (Math.abs(cam.turnTo - cam.turn) < 0.002) { cam.turn = cam.turnTo; cam.turnTo = null; } }
  if (cam.tiltTo != null) { cam.tilt += (cam.tiltTo - cam.tilt) * ease(0.12); if (Math.abs(cam.tiltTo - cam.tilt) < 0.002) { cam.tilt = cam.tiltTo; cam.tiltTo = null; } }
  cam.x = Math.max(-2, Math.min(W.size[0] + 1, cam.x)); cam.y = Math.max(-2, Math.min(W.size[1] + 1, cam.y)); cam.z = zoomIn(cam.z);
  const eyes = walk.on && !!wb, z = eyes ? 6 : cam.z, far = over || eyes ? 0 : Math.max(0, Math.min(1, (0.62 - z) / 0.14));       // from far above the land is a map (not in the film, which writes its own line); at someone's eyes, as close as can be
  S.size(cw, ch, dpr * sharpness(now)); S.spare(sharp.green, sharp.shade);
  if (eyes) { S.aimEye({x: walk.x, y: walk.y, h: walk.eye, yaw: walk.yaw, pitch: walk.pitch, back: walk.over, fov: 70}); cam.x = walk.x; cam.y = walk.y; }
  else S.aim({x: cam.x, y: cam.y, z, turn: cam.turn, tilt: cam.tilt + (Math.max(cam.tilt, 0.8) - cam.tilt) * far}, inset);       // (the map is looked at a little more from above)
  const P = (x, y, up = 0, flat = null) => S.project(x, y, up, flat), px = S.state.px, big = eyes ? 1 : Math.max(1, Math.min(3.2, 30 / (px * 1.7)));       // (seen from afar they are drawn larger than life, or nobody would find them; never from among them)
  const onScreen = p => p[2] > 0 && p[0] > -40 && p[0] < cw + 40 && p[1] > -40 && p[1] < ch + 60;
  const L = lookOf(cur, W, play.t - cur.t);                 // the season, the snow that lies, the wind
  const m0 = cur.clock.minute + (play.t - cur.t), light = lightOf(((m0 % W.day) + W.day) % W.day, L.season, W), dark = light.dark;
  const whose = A.thoughts || 'all';                                     // whose thoughts are shown over heads: everyone's, only the followed one's, nobody's
  const m = m0, [dusk] = W.night, me = A.selected && cur.by[A.selected];
  // What they do when nothing is asked of them, on the page only: two children with nothing to do chase each other (one
  // alone skips about where it stands), a feast is danced round its fire, and of an evening whoever idles by the fire sits down.
  const poses = {};
  const still = b => !b.moving && !gait[b.id].walking;
  const kids = cur.bots.filter(b => b.stage === 'child' && (!b.task || b.task === 'idle') && still(b));
  for (const k of kids) {
    const mate = kids.find(o => o !== k && Math.abs(o.x - k.x) + Math.abs(o.y - k.y) <= 3);
    if (!mate) { const turn = t / 760 + k.hue, r = 0.14 + 0.04 * Math.sin(t / 1900 + k.hue); poses[k.id] = {run: true, alone: true, to: [k.x + Math.cos(turn) * r, k.y + Math.sin(turn) * r]}; continue; }
    const turn = t / 520 + (k.id < mate.id ? 0 : Math.PI);
    poses[k.id] = {run: true, to: [(k.x + mate.x) / 2 + Math.cos(turn) * 0.4, (k.y + mate.y) / 2 + Math.sin(turn) * 0.4]};
  }
  if (cur.meet && cur.meet.kind === 'feast' && cur.meet.open) {              // the ring: nine at the most in the inner one, the others in a wider one that goes the other way
    const round = cur.bots.filter(b => b.task === 'attend' && still(b) && Math.abs(b.x - cur.meet.x) + Math.abs(b.y - cur.meet.y) <= 6).sort((a, b) => (a.id < b.id ? -1 : 1));
    const inner = Math.min(round.length, 9), outer = round.length - inner;
    round.forEach((b, i) => {
      const out = i >= inner, n = out ? outer : inner, way = out ? -1 : 1, r = out ? 0.95 : n > 6 ? 0.66 : 0.54;
      const a0 = way * t / 2400 + (out ? i - inner : i) * 6.2832 / n;
      poses[b.id] = {dance: true, to: [cur.meet.x + Math.cos(a0) * r, cur.meet.y + Math.sin(a0) * r], look: [cur.meet.x, cur.meet.y]};
    });
  }
  if (m >= dusk - 120 || dark > 0.25) { const fires = cur.buildings.filter(b => b.kind === 'meeting_place' && b.done);        // from two hours before nightfall on
    for (const b of cur.bots) if ((!b.task || b.task === 'idle') && !b.moving && !gait[b.id].walking && !poses[b.id]) {
      const f = fires.find(f => Math.abs(f.x - b.x) + Math.abs(f.y - b.y) <= 3);
      if (f) poses[b.id] = {sit: true, look: [f.x, f.y]};         // and looks into the fire
    } }
  const wetAt = (x, y) => land.wetTile(x, y);      // free time: by the water, in it, on the ice, with the children, at somebody's work
  const toWater = b => [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([dx, dy]) => wetAt(b.x + dx, b.y + dy)) || [0.4, 0.4];
  for (const b of cur.bots) if (b.task === 'leisure' && still(b) && !poses[b.id]) {
    const kind = String(b.arg).split(':')[0], [dx, dy] = toWater(b), water = [b.x + dx, b.y + dy];
    if (kind === 'fish' || kind === 'sing') poses[b.id] = {sit: true, look: water, to: [b.x + dx * 0.3, b.y + dy * 0.3]};
    else if (kind === 'swim') poses[b.id] = {bath: 'lake', look: water, to: [b.x + dx * (0.85 + 0.12 * Math.sin(t / 900 + b.hue)), b.y + dy * (0.85 + 0.12 * Math.cos(t / 1100 + b.hue))]};
    else if (kind === 'skate') { const f = Math.sin(t / 700 + b.hue); poses[b.id] = {run: true, skate: true, to: [b.x + dx * (0.9 + 0.5 * f) + dy * 0.4 * Math.cos(t / 700), b.y + dy * (0.9 + 0.5 * f) + dx * 0.4 * Math.cos(t / 700)]}; }
    else if (kind === 'play') { const kid = cur.bots.filter(o => o.stage === 'child').sort((p, q) => (Math.abs(p.x - b.x) + Math.abs(p.y - b.y)) - (Math.abs(q.x - b.x) + Math.abs(q.y - b.y)))[0];
      const turn = t / 600 + b.hue, c = kid ? [(kid.x + b.x) / 2, (kid.y + b.y) / 2] : [b.x, b.y]; poses[b.id] = {run: true, to: [c[0] + Math.cos(turn) * 0.45, c[1] + Math.sin(turn) * 0.45]}; }
    else poses[b.id] = {sit: true, flowers: kind === 'flowers', whittle: kind === 'whittle', stars: kind === 'stars'};
  }
  for (const b of cur.bots) if (b.task === 'outing' && still(b)) {           // out at one of the land's places: in the warm water, under the tree, up on the ledge
    const q = places.find(q => q.id === b.arg && q.x === b.x && q.y === b.y);
    const [fx0, fy0] = (q && q.face) || [1, 0], swim = q && q.kind === 'waterfall' && L.season === 'summer';
    if (q && q.kind === 'ruins') poses[b.id] = {to: [b.x + 0.5, b.y + 0.42], look: [b.x, b.y]};                               // beside the old walls, looking at them
    else if (q && q.kind === 'cave') poses[b.id] = {to: [b.x + fx0 * 0.42 - fy0 * 0.2, b.y + fy0 * 0.42 - fx0 * 0.2], look: [b.x - fx0, b.y - fy0]};      // at the cave's mouth, a torch in hand
    else if (q && (q.kind === 'waterfall' || q.kind === 'pond')) poses[b.id] = swim ? {bath: true, to: [b.x + fx0 * 0.72, b.y + fy0 * 0.72]} : {sit: true, to: [b.x + fx0 * 0.12 - fy0 * 0.1, b.y + fy0 * 0.12 - fx0 * 0.1], look: [b.x + fx0, b.y + fy0]};
    else if (q && q.kind !== 'beetree') poses[b.id] = q.kind === 'crag' ? {up: 7.4, to: [b.x, b.y]} : {sit: true, bath: q.kind === 'spring', to: q.kind === 'spring' ? [b.x, b.y] : [b.x + 0.3, b.y + 0.3]};
  }
  const bard = (cur.guests || []).find(q => q.guest === 'bard'), bear = (cur.beasts || []).find(q => q.kind === 'bear'), tl = (cur.tales && cur.tales.now) || [];
  const racing = tl.some(i => i.kind === 'race' && i.stage === 'running');
  for (const b of cur.bots) if (!poses[b.id]) {
    if (b.task === 'listen' && still(b)) poses[b.id] = {sit: true, look: bard ? [bard.x, bard.y] : null};          // round the fire, listening to the bard
    else if (b.task === 'race' && racing && b.moving) poses[b.id] = {run: true};                                    // running the race
    else if (b.task === 'chase' && still(b) && bear) poses[b.id] = {dance: true, look: [bear.x, bear.y]};          // shouting and waving at the bear
    else if (b.task === 'lost' && b.lost === 'astray' && still(b)) poses[b.id] = {sit: true};                       // a lost child sits down under a tree
  }
  for (const b of cur.bots) {            // into a game or a ring and out of it again without a jump
    const q = poses[b.id], o = lead[b.id] = lead[b.id] || [0, 0], want = q && q.to ? [q.to[0] - at[b.id][0], q.to[1] - at[b.id][1]] : [0, 0];
    const k = ease(0.14);
    o[0] += (want[0] - o[0]) * k; o[1] += (want[1] - o[1]) * k;
    if (!q && Math.abs(o[0]) + Math.abs(o[1]) < 0.02) { delete lead[b.id]; continue; }
    const was = at[b.id];
    at[b.id] = [was[0] + o[0], was[1] + o[1]]; drawnAt[b.id] = at[b.id];
    if (q && q.run) { const G = gait[b.id], dx = at[b.id][0] - (G.px == null ? at[b.id][0] : G.px), dy = at[b.id][1] - (G.py == null ? at[b.id][1] : G.py); if (Math.hypot(dx, dy) > 0.0015) G.head = turnTo(G.head, facing(0, 0, dx, dy), 0.2); G.stride += Math.hypot(dx, dy) * T * 2.2; }
  }
  // Nobody walks through anybody (not those at a game or in a ring either, which is why this comes after them): two
  // who come too close step aside, each half the way (three times over: where three meet, one step aside pushes into
  // the next). The step is kept for a moment and eases off, so that whoever stands
  // in a knot of people finds room in it, and nobody twitches aside and back.
  const stepped = {};
  for (const b of cur.folk) { const sd = gait[b.id].side; if (sd && !fixed(b.id)) { at[b.id][0] += sd[0]; at[b.id][1] += sd[1]; } }
  for (let pass = 0; pass < 3; pass++) for (let i = 0; i < cur.folk.length; i++) for (let j = i + 1; j < cur.folk.length; j++) {
    const a = cur.folk[i], c = cur.folk[j], pa = at[a.id], pc = at[c.id], ddx = pc[0] - pa[0], ddy = pc[1] - pa[1];
    if (Math.abs(ddx) > 0.11 || Math.abs(ddy) > 0.11 || a.task === 'rest' || c.task === 'rest') continue;
    const dd = Math.hypot(ddx, ddy);
    if (dd >= 0.11) continue;
    const ux = dd > 1e-4 ? ddx / dd : Math.cos(i * 2.4), uy = dd > 1e-4 ? ddy / dd : Math.sin(i * 2.4), fa = fixed(a.id), fc = fixed(c.id), push = (0.11 - dd) / (fa || fc ? 1 : 2);
    if (!fa) { pa[0] -= ux * push; pa[1] -= uy * push; } if (!fc) { pc[0] += ux * push; pc[1] += uy * push; }
    const sa = stepped[a.id] || (stepped[a.id] = [0, 0]), sc = stepped[c.id] || (stepped[c.id] = [0, 0]);
    if (!fa) { sa[0] -= ux * push; sa[1] -= uy * push; } if (!fc) { sc[0] += ux * push; sc[1] += uy * push; }
  }
  const holds = Math.pow(0.5, Math.min(1500, since) / 500);
  for (const b of cur.folk) {
    const G = gait[b.id], m = stepped[b.id], sd = G.side || (G.side = [0, 0]);
    sd[0] = (sd[0] + (m ? m[0] : 0)) * holds; sd[1] = (sd[1] + (m ? m[1] : 0)) * holds;
    const far = Math.hypot(sd[0], sd[1]); if (far > 0.14) { sd[0] *= 0.14 / far; sd[1] *= 0.14 / far; }
  }
  for (const b of cur.folk) { const G = gait[b.id]; G.px = at[b.id][0]; G.py = at[b.id][1]; }
  shown.poses = Object.fromEntries(Object.entries(poses).map(([id, q]) => [id, q.alone ? 'skip' : q.run ? 'play' : q.dance ? 'dance' : q.up ? 'lookout' : q.bath === 'lake' ? 'swim' : q.bath ? 'bathe'
    : q.whittle ? 'whittle' : q.flowers ? 'flowers' : q.stars ? 'stars' : q.sit ? 'sit' : 'stand']));
  // Who is where: whoever sleeps at home is indoors; a home's window is lit at night while someone who lives there is
  // up, a workplace's while someone is at work inside. Light falls on the ground from all of these.
  const house = Object.fromEntries(cur.buildings.map(b => [b.id, b])), lit = {}, abed = {}, glow = [], fires = [];
  indoors = new Set();
  for (const b of cur.bots) {
    const h = b.home && house[b.home];
    if (h && h.done && HOMES.has(h.kind)) {
      if (b.task === 'rest' && !b.moving && !gait[b.id].walking && b.x === h.x && b.y === h.y) { (abed[h.id] = abed[h.id] || []).push(b.name); if (b.id !== A.selected) indoors.add(b.id); }
      else if (b.task !== 'rest' || b.moving || gait[b.id].walking) lit[h.id] = true;       // (whoever fell asleep somewhere else keeps no light burning at home)
    }
    if (b.task === 'make' && !b.moving && house[b.at]) lit[b.at] = true;
  }
  const moon = cur.clock.moon == null ? 2 : cur.clock.moon, moonlight = 1 - Math.abs(4 - moon) / 4;       // 0 with no moon, 1 when it is full
  shown.lanterns = 0;
  const before = (b, out) => {                 // the place `out` metres before a building's door
    const f = B3.footOf(b.id), d = f && f.doors[0]; if (!d) return [b.x + 0.25, b.y + 0.3];
    const ca = Math.cos(f.turn), sa = Math.sin(f.turn), x = d.x + d.nx * out, z1 = d.z + d.nz * out; return [b.x + (x * ca + z1 * sa) / T, b.y + (-x * sa + z1 * ca) / T];
  };
  for (const b of cur.buildings) {
    if (b.fire) { const top = tallOf(b); fires.push([b.x, b.y, 1.3 + 2.2 * b.fire, top * 0.62], [b.x + 0.17, b.y - 0.1, 0.8 + 1.5 * b.fire, top * 0.5], [b.x - 0.16, b.y + 0.12, 0.7 + 1.4 * b.fire, top * 0.45]); glow.push([b.x, b.y, 24 + 14 * b.fire, 1.5, true, top * 0.55]); }      // it burns: flames out of its roof
    if (dark > 0.3 && lit[b.id] && b.done) { const red = b.kind === 'workshop' || b.kind === 'smithy' || b.kind === 'kiln', [fx1, fy1] = before(b, 1.8); glow.push([fx1, fy1, 11, 0.62, red], [b.x, b.y, 11, 0.42, red]); }      // (out of its door, and out of its windows all round)
    if (b.kind === 'meeting_place' && b.done) { const gathered = cur.meet && cur.meet.site === b.id; fires.push([b.x, b.y, gathered ? 1.5 : dark > 0.3 ? 1 : 0.6]); if (dark > 0.3 || gathered) glow.push([b.x, b.y, gathered ? 26 : 21, gathered ? 1.9 : 1.5, true, 1.0]); }      // the town's fire: it burns low by day, high when the town has gathered
    if (b.kind === 'bridge' && b.done && dark > 0.5) glow.push([b.x, b.y, 7, 0.6]);
    if (cur.laws && cur.laws.lanterns && b.done && dark > 0.5 && DOORS.has(b.kind)) { glow.push([...before(b, 0.9), 6.5, 0.6, false, 2.1]); shown.lanterns++; }
  }
  if (cur.meet && !cur.meet.site && cur.meet.kind !== 'funeral') { fires.push([cur.meet.x, cur.meet.y, 1.2]); glow.push([cur.meet.x, cur.meet.y, 22, 1.6, true, 1.0]); }
  // The building that is looked into: the one asked for, or the one the camera has come close to; and who is where in
  // it. Whoever sleeps there lies in a bed (a child in a child's bed first), whoever works there is at the work, and
  // whoever else is in it sits by the fire or at the table (in the store, stands about in it).
  if (eyes) { looking.id = walk.open; looking.by = walk.open ? 'walk' : null; looking.storey = 0; }
  else if (looking.by === 'walk') { looking.id = null; looking.by = null; }
  else if (looking.by !== 'card') {
    if (looking.shut && (z < 4.2 || !cur.buildings.some(b => b.id === looking.shut && Math.hypot(b.x - cam.x, b.y - cam.y) < 2.2))) looking.shut = null;
    const near = z >= 5 ? cur.buildings.filter(b => roomy(b) && b.id !== looking.shut).map(b => [Math.hypot(b.x - cam.x, b.y - cam.y), b]).filter(([d]) => d < 1.3).sort((p, q) => p[0] - q[0])[0] : null;
    if (near) { if (looking.id !== near[1].id) { looking.id = near[1].id; looking.by = 'near'; looking.storey = null; } }
    else if (looking.id && (z < 4.2 || !cur.buildings.some(b => b.id === looking.id && Math.hypot(b.x - cam.x, b.y - cam.y) < 2.2))) { looking.id = null; looking.by = null; }
  }
  if (looking.id && !cur.buildings.some(b => b.id === looking.id && roomy(b))) { looking.id = null; looking.by = null; }
  const inRoom = {}, room = looking.id && B3 && B3.rooms[looking.id], hall = room && house[looking.id];
  if (room && hall && room.open > 0.3) {
    const free = room.spots.slice(), take = (roles, kid) => { let i = free.findIndex(p => roles.includes(p.role) && (kid == null || !!p.kid === kid)); if (i < 0 && kid != null) i = free.findIndex(p => roles.includes(p.role)); return i < 0 ? null : free.splice(i, 1)[0]; };
    const homely = HOMES.has(hall.kind) || hall.kind === 'lodge' || hall.kind === 'hut';
    for (const b of cur.folk.filter(b => b.x === hall.x && b.y === hall.y && !b.moving && !gait[b.id].walking && !(eyes && b.id === walk.bot)).sort((p, q) => (p.id < q.id ? -1 : 1))) {
      const p = b.task === 'rest' ? take(['bed'], b.stage === 'child') : b.task === 'make' && b.at === hall.id ? take(['work']) : take(homely ? ['fire', 'table'] : hall.kind === 'tavern' ? ['table', 'fire'] : hall.kind === 'store' ? ['guest', 'counter'] : ['guest', 'fire', 'table', 'work']);
      if (p) { inRoom[b.id] = p; indoors.delete(b.id); }
    }
  }
  const lamps = [];
  if ((cur.age || 0) >= 2) for (const [k, how] of trod) if (how === 3) { const [x, y] = k.split(',').map(Number); if ((x * 3 + y * 5) % 4 === 0 && !(land.water(x + 0.32, y)[0] > land.ground(x + 0.32, y) - 0.05)) { lamps.push([x, y]);      // (not where its post would stand in the water)
    if (dark > 0.5) glow.push([x + 0.32, y, 8.5, 0.75, false, 2.3]); } }      // a lantern beside a paved path, once it is a town
  const gift = cur.watch && cur.watch.gift;                                    // what whoever watches left by the fire: a crate that nobody brought
  if (gift) glow.push([gift.pos[0] + 0.3, gift.pos[1] + 0.15, 6, 0.5]);
  shown.gift = gift ? gift.what : null;
  const tal = cur.tales || {};
  for (const i of tal.now || []) if (i.kind === 'star' && i.stage === 'lies' && i.spot) glow.push([i.spot[0], i.spot[1], 14, 1.3]);       // where a star came down: it glows in the grass
  if (dark > 0.5 && cur.meet && cur.meet.kind === 'feast' && B3) for (const [x, y] of B3.strung()) glow.push([x, y, 7.5, 0.5, false, 2.4]);      // the lanterns of a feast
  // -- sheep, wolves and the rest
  const flocks = {}, creatures = [];
  for (const q of cur.beasts || []) {
    if (q.kind === 'sheep' && q.pen) { const f = flocks[q.pen] || (flocks[q.pen] = {n: 0, lambs: 0, bare: 0, of: []}); f.n++; f.lambs += q.lamb ? 1 : 0; f.bare += !q.lamb && q.wool < 0.5 ? 1 : 0; f.of.push(q); }
    const p = q.kind === 'sheep' && q.pen && house[q.pen] ? [house[q.pen].x, house[q.pen].y] : where(q.id, play.t) || spot(q);
    const G = gait[q.id] || (gait[q.id] = {x: p[0], y: p[1], stride: 0, head: (q.x * 7 + q.y) % 6, walking: false, still: 0});
    const dx = p[0] - G.x, dy = p[1] - G.y, d = Math.hypot(dx, dy);
    if (d < 3) { G.stride += d * T * 2.6; if (d > 0.002) G.head = turnTo(G.head, facing(0, 0, dx, dy), Math.min(1, frameMs / 160)); }
    G.still = d > 0.0015 ? 0 : G.still + frameMs; G.walking = G.still < 160 && d < 3;
    G.x = p[0]; G.y = p[1];
    const n = Number(q.id.slice(1)) || 0, penned = q.kind === 'sheep' && q.pen && house[q.pen];
    const off = penned ? [((n * 37) % 9 - 4) * 0.07, ((n * 53) % 9 - 4) * 0.07] : q.kind === 'sheep' ? [((n * 37) % 9 - 4) * 0.05, ((n * 53) % 9 - 4) * 0.05] : q.kind === 'dog' ? [0.16, 0.1] : [0, 0];       // a flock doesn't stand on one spot; a dog stands beside whoever it keeps to
    const wx = p[0] + off[0], wy = p[1] + off[1];
    drawnAt[q.id] = [wx, wy];
    creatures.push({q, x: wx, y: wy, kind: q.kind, lamb: q.lamb, bare: !q.lamb && q.wool < 0.5, head: penned ? n * 1.7 + Math.sin(t / 5200 + n) * 0.5 : G.head, walking: G.walking, run: q.kind === 'wolf' || q.kind === 'fox', stride: G.stride, asleep: q.asleep && !G.walking,
      pose: q.kind === 'sheep' && !G.walking && Math.sin(t / 2300 + n * 1.9) > -0.2 ? 'graze' : q.kind === 'bear' && !G.walking ? 'graze' : '', big: Math.min(big, 2), seed: n});
  }
  const seen = c => { const p = P(c.x, c.y, 0.4); return p[2] > 0 && p[0] >= 0 && p[0] <= cw && p[1] >= 0 && p[1] <= ch; };
  shown.beasts = Object.fromEntries(creatures.filter(seen).map(c => [c.q.id, c.kind]));      // (the animals that are in the picture just now: as the flat picture told it)
  // -- the people: where, how, and what is over each head
  const folk = [];
  labels = [];
  for (const b of cur.folk) {
    const [wx, wy] = at[b.id], G = gait[b.id], pm = P(wx, wy, 1), middle = Math.hypot((pm[0] - (inset.left + (cw - inset.left - inset.right) / 2)) / (cw / 2), (pm[1] - ch / 2) / (ch / 2));
    const near = Math.max(0, Math.min(1, 1.1 - middle / 1.2)) * Math.min(1, 0.4 + z * 0.3);
    const F = ways(b, G, near, t, now, !!b.said && cur.t - b.said_t <= b.hold + 1, L);
    const say = speaks(b, now, cur.t);
    F.think = whose === 'off' ? null : thinks(b, now, cur.t, !!say);
    F.pose = poses[b.id] || null; F.load = null; F.say = say;
    F.full = false; F.near = onScreen(pm) && pm[0] > inset.left + 10 && pm[0] < cw - inset.right - 10 ? near : -1;
    F.at = [wx + F.spin[0], wy + F.spin[1]];
    if (indoors.has(b.id)) { F.shown = 'zzz'; F.drawn = false; continue; }
    if (eyes && b.id === walk.bot && walk.over < 0.9) { F.shown = null; F.drawn = false; continue; }      // (0.6: seen from her own eyes, she is not in the picture)
    const R = inRoom[b.id];
    if (R) { const up = R.pose === 'lie' && !R.kid && b.stage === 'child' ? 0.5 / T : 0;      // (a child in a grown-up's bed: its head on the pillow all the same)
      F.at = [R.x - Math.sin(R.head) * up, R.y - Math.cos(R.head) * up]; at[b.id] = F.at; drawnAt[b.id] = F.at; G.head = R.head; F.pose = R.pose === 'seat' ? {sit: true} : null; }      // (inside: at its place in the room)
    const Q = F.pose || {}, walking = G.walking || !!Q.run, asleep = b.task === 'rest' && !b.moving && !walking;
    if (looks[b.id] && !walking && !Q.look) G.head = turnTo(G.head, facing(wx, wy, looks[b.id][0], looks[b.id][1]), 0.12);
    if (Q.look && !walking) G.head = turnTo(G.head, facing(wx, wy, Q.look[0], Q.look[1]), 0.12);
    const load = walking && Q.run || asleep ? null : b.douses ? 'water' : carried(b);
    if (load) F.load = load;
    F.drawn = true; F.asleep = asleep;
    const hx = Math.sin(G.head), hy = Math.cos(G.head), held = asleep ? null : F.held;
    folk.push({id: b.id, b, x: F.at[0], y: F.at[1], hue: b.hue, head: G.head, walking, run: !!Q.run || (b.task === 'race' && walking), stride: Q.run ? t / 110 + b.hue : G.stride, pose: asleep ? 'lie' : R && R.pose === 'seat' ? 'seat' : Q.bath ? 'swim' : Q.dance ? 'dance' : Q.sit ? 'sit' : '',
      base: R ? R.up : eyes && b.id === walk.bot && walk.inside ? walk.feet : null, seat: R ? 0.45 : null, hold: R ? R.hold || (R.role === 'fire' && dark > 0.3 ? 'fire' : '') : '', blanket: R && R.role === 'bed' ? (R.hue == null ? 28 : R.hue) : null,
      up: R ? 0 : (Q.up || 0) + F.hop, big: R ? 1 : big, ill: b.ill != null, tool: R && R.pose === 'seat' ? null : held, tier: held ? (b.tools || {})[held] || '' : '', load: R ? null : load, speaking: !!say, asleep, wreath: !!(cur.meet && cur.meet.wedding && cur.meet.wedding.includes(b.id)),
      slope: walking ? (land.ground(F.at[0] + hx * 0.2, F.at[1] + hy * 0.2) - land.ground(F.at[0], F.at[1])) / (0.2 * T) : 0, flowers: !!Q.flowers, whittle: !!Q.whittle, stars: !!Q.stars, ledge: !!Q.up, skate: !!Q.skate,
      mourn: b.task === 'attend' && !!cur.meet && cur.meet.kind === 'funeral', cold: b.mood === 'freezing'});
  }
  // Whose thought is shown in full: the one that is followed or pointed at, then whoever is nearest the middle, three at the most.
  // The others keep a small sign; from far above there are only signs.
  const first = id => id === A.selected || id === pointed;
  let full = 0;
  for (const b of cur.folk.filter(b => fx[b.id].think && fx[b.id].near >= 0).sort((a, b) => first(b.id) - first(a.id) || fx[b.id].near - fx[a.id].near)) {
    fx[b.id].full = z >= 0.6 && (first(b.id) || (whose === 'all' && full < (cw < 600 ? 2 : 3)));
    full += fx[b.id].full;
  }
  // -- the 3D picture
  const cold = L.season === 'winter' || L.snow > 0.2 || !!(cur.sky && cur.sky.cold), white = L.snow > 0.15;
  const pop = b => {                          // what is new pops up, what is finished bounces once
    const born = seenAt[b.id], fin = doneAt[b.id];
    if (born && now - born < 500) { const f = (now - born) / 500; return 0.4 + 0.6 * (1 - Math.pow(1 - f, 3)) + Math.sin(f * Math.PI) * 0.12; }
    if (fin && now - fin < 700) return 1 + Math.sin((now - fin) / 700 * Math.PI) * 0.12;
    return 1;
  };
  const seer = S.camera.position, story = looking.id ? (looking.storey != null ? looking.storey : (abed[looking.id] || []).length || (dark > 0.5 && !lit[looking.id]) ? 1 : 0) : 0;
  B3.sync(cur, {t: cur.t, laws: cur.laws, season: L.season, parts: L.mix >= 1 || L.from === L.season ? {[L.season]: 1} : {[L.from]: 1 - L.mix, [L.season]: L.mix}, snow: L.snow, lit, dark, time: t / 1000, wind: L.wind || 0, pop,
    open: looking.id ? {id: looking.id, storey: eyes ? 0 : story, walk: eyes} : null, eye: [seer.x, seer.y, seer.z], cold});
  const built = (wall ? wall.parts.flatMap((p, i) => (p.done || rising.has(i) ? p.tiles.map(q => q[0] + ',' + q[1]) : [])) : []).concat(cur.buildings.filter(b => b.kind !== 'field').map(b => b.x + ',' + b.y), places.filter(q => !['greattree', 'beetree'].includes(q.kind)).map(q => q.x + ',' + q.y)).join(' ');
  if (built !== draw.built) { draw.built = built; S.plants.setCleared(built ? built.split(' ') : []); }      // (no tree grows through the wall or a house: where the town has built, the forest is cleared; nor out of the middle of a pond)
  B3.wallOfTown(wall, rising, {laws: cur.laws, dark, white}); B3.stonesOf(graves, L.season); B3.placesOf(places, L.season); S.water.pools(B3.pools()); T3.waysOf(trod, waysV);
  const footings = cur.buildings.map(b => b.id + b.kind + (B3.made[b.id] ? [B3.made[b.id].turn, b.done ? 1 : b.p > 0 ? 0 : -1, ...boxOf(b)].join() : '')).join(' ');
  if (footings !== draw.footings) {                                    // where houses stand the ground is worn: before their doors most of all
    draw.footings = footings;
    draw.stands = cur.buildings.filter(b => b.kind !== 'bridge' && b.kind !== 'jetty' && (b.done || b.p > 0) && (b.kind === 'field' || B3.footOf(b.id))).map(b => {
      const f = B3.footOf(b.id) || {a: 3.7, c: 3.7, turn: 0, doors: []}, d = f.doors[0], ca = Math.cos(f.turn), sa = Math.sin(f.turn), x = d ? d.x + d.nx * 1.1 : 0, z = d ? d.z + d.nz * 1.1 : 0;
      return {id: b.id, kind: b.kind, x: b.x, y: b.y, a: f.a, c: f.c, turn: f.turn, door: d ? [b.x + (x * ca + z * sa) / land.T, b.y + (-x * sa + z * ca) / land.T] : null};
    });
  }
  if (draw.dugOf !== S.plants.dug() || draw.poolsOf !== B3.pools()) { draw.dugOf = S.plants.dug(); draw.poolsOf = B3.pools(); draw.dug = draw.dugOf.concat(draw.poolsOf.map(q => [q.x, q.y, q.r * 0.95])); }      // (bare earth: where clay is dug, and round a pond)
  S.earth.paint(trod, draw.stands, ...S.plants.trunks(), draw.dug);
  B3.talesOf((tal.now || []).filter(i => i.kind === 'star' && i.stage === 'lies' && i.spot).map(i => i.spot), tal.treasures || []);
  B3.feastOf(cur.meet && cur.meet.kind === 'feast' ? cur.meet : null, dark);
  P3.sync(folk, {t, cold, far: quality.low && px * big * 1.7 < 42, eye: S.camera.position, k: S.camera.projectionMatrix.elements[5] * S.gl.height / 2});      // (the lighter picture: from a way off a person is a figure of a few parts; the full one: how fine a body is goes by how large it is seen)
  shown.folk = Object.fromEntries(folk.map(f => { const k = P3.lookFor(f.id) || {}; return [f.id, {tall: Math.round((k.tall || 0) * 100) / 100, she: !!k.she, child: !!k.kid, old: !!k.old, hair: k.style || '', beard: !!k.beard, hat: !!k.hat, cloak: !!k.cloak, scarf: !!k.scarf,
    walking: !!f.walking, pose: f.pose || '', tool: f.tool || '', load: f.load || '', head: Math.round(f.head * 100) / 100, deck: land.deckAt(f.x, f.y) != null}]; }));      // (how each is drawn just now, for whoever checks it)
  // the animals of the world, and what is on the page only: a deer, the birds and the rest; mice at a store, the town's cat before it
  const far3 = Math.max(8, S.state.dist * 0.6 / T), deer = WD.step({now, cur, L, dark, at, view: [Math.max(0, cam.x - far3), Math.max(0, cam.y - far3), Math.min(W.size[0] - 1, cam.x + far3), Math.min(W.size[1] - 1, cam.y + far3)], eye: S.camera.position.toArray(), live: A.live});
  const others = deer ? [deer] : [];
  for (const b of cur.buildings) if (b.kind === 'store' && b.done) {
    const face = (B3.made[b.id] || {}).turn || 0, off = (x, z) => [b.x + (x * Math.cos(face) + z * Math.sin(face)) / T, b.y + (-x * Math.sin(face) + z * Math.cos(face)) / T];
    for (let i = 0; i < Math.min(5, b.mice || 0); i++) { const way = i % 2 ? 1 : -1, a = way * t / 1100 + i * 2.2, r = 3.9 + 0.5 * Math.sin(t / 700 + i), dash = Math.sin(t / 420 + i * 1.7) > -0.3; others.push({kind: 'mouse', x: b.x + Math.cos(a) * r / T, y: b.y + Math.sin(a) * r / T, head: Math.atan2(-Math.sin(a) * way, Math.cos(a) * way), walking: dash, stride: t / 30, big: Math.min(big, 2), seed: i}); }
    if (tal.cat === b.id) { const [x, y] = off(1.7, 3.9); others.push({kind: 'cat', x, y, head: face + 0.5, pose: 'sit', big: Math.min(big, 2), seed: 2}); }
  }
  A3.sync(creatures.concat(others), t, {eye: S.camera.position, k: S.camera.projectionMatrix.elements[5] * S.gl.height / 2});
  const marks = [];
  hover = null;                               // the building under the pointer: lit up, and named; an inhabitant: what it is doing, and what its sign means
  const seen1 = eyes && pointer && !document.pointerLockElement ? met(pointer[0], pointer[1], cur, at) : null;      // (0.7) walking: exactly what a click would go to
  const pick = eyes ? (seen1 && (seen1.bot || seen1.building || seen1.place) ? seen1 : null) : pointer ? under(pointer[0], pointer[1], cur, at, creatures, P, big) : null, who = pick && pick.bot ? cur.by[pick.bot] : null, tip = pick && !who && (pick.beast || pick.building || pick.grave || pick.place) ? pick : null;
  const hand1 = eyes ? (seen1 ? 'pointer' : 'default') : '';
  if (cv.style.cursor !== hand1) cv.style.cursor = hand1;
  if (eyes && walk.goal) for (const off of [0, 0.5]) { const f = (now / 1300 + off) % 1; marks.push([walk.goal.x, walk.goal.y, 0.45 + f * 0.5, [255, 232, 150], 0.95 * (1 - f)]); }      // where it is going to
  else if (seen1 && seen1.spot && now - movedAt < 2500) marks.push([seen1.x, seen1.y, 0.42, [255, 255, 255], 0.55]);                                                           // where a click would send it
  if (eyes) { /* (nothing round a whole house or a place that one stands before) */ if (tip && tip.building) hover = tip.building.id; else if (tip && tip.place) hover = 'place:' + tip.place.id; }
  else if (tip && tip.building) { hover = tip.building.id; marks.push([tip.building.x, tip.building.y, wideOf(tip.building) + 1.2, [255, 240, 170], 0.5]); }
  else if (tip && tip.place) { hover = 'place:' + tip.place.id; marks.push([tip.place.x, tip.place.y, 3.6, [255, 240, 170], 0.5]); }
  else if (tip && tip.grave) hover = 'grave:' + tip.grave[2];
  shown.over = hover;
  if (A.selected && at[A.selected] && !indoors.has(A.selected) && !eyes) marks.push([fx[A.selected].at[0], fx[A.selected].at[1], 0.75 * big, [255, 255, 255], 0.8]);
  shown.mark = shown.held = null;
  for (const [what, loud] of [[about.what, false], [now < pointer1.until ? pointer1.what : null, true]]) {      // what a card is about, and what "look" has just pointed out
    const p = whereIs(what);
    if (!p) continue;
    const wide = Math.max(p[3] + 1, 1.2 * (what.bot ? big : 1));
    if (!loud) { if (!what.bot) marks.push([p[0], p[1], wide, [255, 255, 255], 0.7]); shown.held = what; continue; }
    const left = (pointer1.until - now) / 5200, fade = Math.min(1, left * 4);
    for (const off of [0, 0.5]) { const f = ((now / 1100 + off) % 1); marks.push([p[0], p[1], wide * (0.75 + f * 0.9), [255, 224, 120], 0.9 * (1 - f) * fade]); }
    shown.mark = {...what, left: Math.round(left * 100) / 100};
  }
  if (rung && now - rung.at < 3200) for (let i = 0; i < 3; i++) { const f = (now - rung.at - i * 700) / 1700; if (f > 0 && f < 1) marks.push([rung.x, rung.y, 2 + f * 26, [255, 236, 170], 0.75 * (1 - f), 1.5]); }      // the bell: its sound goes out over the town
  T3.lights({fires, small: [...B3.flames(), ...(P3.torches ? P3.torches() : [])], glow, marks, lamps, sites: ((cur.arriving && cur.arriving.sites) || []).map(s => [s.x, s.y]), gift: gift ? [gift.pos[0] + 0.3, gift.pos[1] + 0.15] : null, dark, t});
  const falls = skyStep(L, L.season);
  const flood = cur.calamity && cur.calamity.kind === 'flood' && cur.calamity.upon;
  draw.rise = (draw.rise || 0) + ((flood ? 0.75 : 0) - (draw.rise || 0)) * 0.02;
  T3.smoke(B3.smokes(cur, {lit, dark, cold}), {time: t / 1000, wind: falls.wind, light: 1 - 0.7 * dark, tall: ch});
  const sky = S.render({minute: m0, season: L.season, from: L.from, mix: L.mix, W, moon, sky: L.sky, falls, flash: falls.flash, time: t / 1000, L, rise: draw.rise});
  shown.dry = L.dry || 0; shown.fires = cur.buildings.filter(b => b.fire).map(b => b.id); shown.blizzard = !!(cur.sky && cur.sky.blizzard); shown.flood = !!flood;
  // -- onto the page's canvas, and over it what is written
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(S.gl, 0, 0, cv.width, cv.height);
  portray(now);
  const sz = k => Math.max(0.8, Math.min(eyes ? 1.3 : 2.4, k * 0.075));       // how large a sign is drawn, by how near its owner is (among them, a face is near: no larger than this)
  const signAt = (kind, sx, sy, k, tt = t) => { g.setTransform(dpr * sz(k), 0, 0, dpr * sz(k), dpr * sx, dpr * sy); emote(g, kind, 0, 0, tt); };
  const bar = (sx, sy, part) => { g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = 'rgba(30,22,14,.55)'; g.beginPath(); g.roundRect(sx - 17, sy, 34, 5, 2.5); g.fill(); g.fillStyle = '#ffd76a'; g.beginPath(); g.roundRect(sx - 16, sy + 1, Math.max(2, 32 * part), 3, 1.5); g.fill(); };
  shown.places = []; shown.stakes = [];
  /* Does the land itself stand between the camera and a place (a hill, a mountain)? */
  const seer1 = S.camera.position, overHill = (x, y, up) => {
    const qx = x * T, qz = y * T, qy = land.top(x, y) + up, dx = qx - seer1.x, dy = qy - seer1.y, dz = qz - seer1.z, way = Math.hypot(dx, dz), n = Math.min(60, Math.ceil(way / 5));
    for (let i = 1; i < n - 1; i++) { const f = i / n; if (land.ground((seer1.x + dx * f) / T, (seer1.z + dz * f) / T) > seer1.y + dy * f + 0.4) return true; }
    return false;
  };
  // Whoever stands behind a house is out of sight: their name is written faintly, and no sign floats over the roof.
  // (A building stands between the camera and a place when the line of sight passes close to its middle, under its roof.)
  const eye = S.camera.position, walls = cur.buildings.filter(b => b.done && tallOf(b) >= 2.4).map(b => {      // each as a box: its middle, half its width and depth as it is turned, its foot and (a little under the ridge) its top
    const [a, c, tall] = boxOf(b), odd = Math.round(((B3.made[b.id] || {}).turn || 0) / (Math.PI / 2)) % 2 !== 0, gy = land.ground(b.x, b.y);      // (turned a quarter: its width lies along the other way)
    return [b.x * T, b.y * T, odd ? c : a, odd ? a : c, gy - 1.5, gy + 0.25 + tall * 0.86];
  });
  const ring = new Set(wall && eyes ? wall.parts.flatMap(p => (p.done && p.kind !== 'gate' ? p.tiles.map(q => q[0] + ',' + q[1]) : [])) : []);      // (… and, for whoever walks there, the town's wall: 3.4 m high, but for its gates)
  const behind = (x, y, up) => {
    const qx = x * T, qz = y * T, qy = land.top(x, y) + up, dx = qx - eye.x, dy = qy - eye.y, dz = qz - eye.z;
    if (ring.size) {
      const n = Math.min(120, Math.ceil(Math.hypot(dx, dz) / 2.5)), own = Math.round(x) + ',' + Math.round(y), here = Math.round(eye.x / T) + ',' + Math.round(eye.z / T);
      for (let i = 1; i < n; i++) { const f = i / n, wx = (eye.x + dx * f) / T, wy = (eye.z + dz * f) / T, k = Math.round(wx) + ',' + Math.round(wy); if (k !== own && k !== here && ring.has(k) && eye.y + dy * f < land.ground(wx, wy) + 3.4) return true; }
    }
    for (const [bx, bz, hx, hz, y0, y1] of walls) {
      if (Math.abs(qx - bx) < hx + 1.2 && Math.abs(qz - bz) < hz + 1.2) continue;      // (whoever stands at its door is not behind it)
      let t0 = 0, t1 = 0.985, a, c;                          // where along the line of sight it is inside the box: between t0 and t1, if at all
      if (Math.abs(dx) > 1e-9) { a = (bx - hx - eye.x) / dx; c = (bx + hx - eye.x) / dx; t0 = Math.max(t0, Math.min(a, c)); t1 = Math.min(t1, Math.max(a, c)); } else if (Math.abs(eye.x - bx) > hx) continue;
      if (Math.abs(dz) > 1e-9) { a = (bz - hz - eye.z) / dz; c = (bz + hz - eye.z) / dz; t0 = Math.max(t0, Math.min(a, c)); t1 = Math.min(t1, Math.max(a, c)); } else if (Math.abs(eye.z - bz) > hz) continue;
      if (Math.abs(dy) > 1e-9) { a = (y0 - eye.y) / dy; c = (y1 - eye.y) / dy; t0 = Math.max(t0, Math.min(a, c)); t1 = Math.min(t1, Math.max(a, c)); } else if (eye.y < y0 || eye.y > y1) continue;
      if (t0 <= t1) return true;
    }
    return false;
  };
  const unseen = (x, y, up) => overHill(x, y, up) || behind(x, y, up);
  for (const b of cur.buildings) {            // over the buildings: how far a site is, and "zz" for whoever sleeps inside
    const p = P(b.x, b.y, 0);
    if (!onScreen(p)) continue;
    const part = !b.done ? b.p : b.up ? b.up.p : null;
    if (part != null && z >= 0.5 && !unseen(b.x, b.y, 1.5)) bar(p[0], p[1] + 8, part);
    const fin = doneAt[b.id];
    if (fin && now - fin < 1400) { const f = (now - fin) / 1400, top = P(b.x, b.y, tallOf(b) * 0.7); g.setTransform(dpr, 0, 0, dpr, 0, 0);       // a few sparks when the last nail is in
      for (let i = 0; i < 9; i++) { const a = i * 0.7, r = (14 + f * 34) * Math.max(0.6, Math.min(2, top[3] / 12)); g.fillStyle = ['#ffd76a', '#fff', '#f08a2c'][i % 3]; g.beginPath(); g.arc(top[0] + Math.cos(a) * r, top[1] + Math.sin(a) * r * 0.55 - f * 10, 2.4 * (1 - f) + 0.3, 0, 7); g.fill(); } }
    const asleep = abed[b.id] && !(b.id === looking.id && B3.inside.id === b.id && B3.inside.fade < 0.6);      // (in the building that is looked into, the sleepers are seen in their beds)
    if (asleep && z >= 0.5 && !unseen(b.x, b.y, tallOf(b))) { const top = P(b.x, b.y, tallOf(b) + 0.4); for (let i = 0; i < Math.min(3, asleep.length); i++) signAt('zzz', top[0] + 4 + i * 9 * sz(top[3]), top[1] - (i * 6 + ((t / 700 + i * 0.37) % 1) * 5) * sz(top[3]), top[3], t + i * 400); }
  }
  if (wall) for (const [i, [part]] of rising) { const q = wall.parts[i]; if (!q) continue; const p = P(q.tiles[0][0], q.tiles[0][1], 0); if (onScreen(p) && z >= 0.5 && !unseen(q.tiles[0][0], q.tiles[0][1], 2)) bar(p[0], p[1] + 8, part); }
  for (const q of places) { const p = P(q.x, q.y, 0); if (onScreen(p)) shown.places.push(q.id); }
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  for (const s of (cur.arriving && cur.arriving.sites) || []) {      // a world at its start: where the founders may settle, each with its number and what it is
    const p = P(s.x, s.y, 3.6);
    if (!onScreen(p)) continue;
    shown.stakes.push(s.n);
    g.font = `700 12px ${FONT}`; g.textAlign = 'center';
    const text = `${s.n}` + (s.why && z >= 0.35 ? ` · ${s.why}` : ''), w = g.measureText(text).width + 16;
    g.fillStyle = 'rgba(120,40,30,.9)'; g.beginPath(); g.roundRect(p[0] - w / 2, p[1] - 22, w, 20, 10); g.fill(); g.fillStyle = '#fff'; g.fillText(text, p[0], p[1] - 8);
  }
  shown.look = L.world ? L.world.climate : null;
  shown.tales = {now: (tal.now || []).map(i => `${i.kind}:${i.stage}`), treasures: (tal.treasures || []).map(q => q.kind), mice: cur.buildings.filter(b => b.kind === 'store' && b.mice).map(b => b.id), cat: tal.cat || null,
    streak: !!(streak && now - streak.at < 4200), felled: nodeList.filter(n => n[4] === 'fallen').length, blighted: nodeList.filter(n => n[4] === 'blight').length};
  if (streak && now - streak.at < 4200) {     // a star falls: a streak of light across the sky, and a flash where it comes down
    const e = P(streak.pos[0], streak.pos[1], 0), f = Math.min(1, (now - streak.at) / 1500), sx0 = e[0] - 300, sy0 = e[1] - 360, hx = sx0 + (e[0] - sx0) * f, hy = sy0 + (e[1] - sy0) * f, tail = Math.max(0, f - 0.35);
    if (f < 1) { const gr = g.createLinearGradient(sx0 + (e[0] - sx0) * tail, sy0 + (e[1] - sy0) * tail, hx, hy); gr.addColorStop(0, 'rgba(255,250,220,0)'); gr.addColorStop(1, 'rgba(255,250,225,.95)');
      g.strokeStyle = gr; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(sx0 + (e[0] - sx0) * tail, sy0 + (e[1] - sy0) * tail); g.lineTo(hx, hy); g.stroke(); g.fillStyle = 'rgba(255,255,240,1)'; g.beginPath(); g.arc(hx, hy, 3.2, 0, 7); g.fill(); }
    else { const k = (now - streak.at - 1500) / 2700; g.fillStyle = `rgba(220,235,255,${0.75 * (1 - k)})`; g.beginPath(); g.ellipse(e[0], e[1] - 4, 34 * (1 - k) + 6, 17 * (1 - k) + 3, 0, 0, 7); g.fill(); }
  }
  if (me && me.to && me.moving && at[me.id] && !eyes) {       // where the followed one is going, along the way it will take
    const pts = [at[me.id], ...(me.way || []), me.to].map(p => P(p[0], p[1], 0.15)).filter(p => p[2] > 0);
    if (pts.length > 1) {
      g.setLineDash([3, 5]); g.lineDashOffset = -t / 60; g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.6; g.lineJoin = 'round'; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) g.lineTo(p[0], p[1]); g.stroke(); g.setLineDash([]);
      const e = pts[pts.length - 1], r = Math.max(5, e[3] * 1.1); g.strokeStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.ellipse(e[0], e[1], r, r * Math.sin(S.state.tilt), 0, 0, 7); g.stroke();
    }
  }
  shown.hidden = [];
  for (const b of cur.folk) {                 // over each head: its sign; and what is written there is gathered
    const F = fx[b.id];
    if (!F.drawn) continue;
    const R = inRoom[b.id], s = (b.stage === 'child' ? 0.66 : 1) * (R ? 1 : big), Q = F.pose || {}, lying = F.asleep, lift = R ? R.up - land.top(F.at[0], F.at[1]) : Q.up || 0;      // (inside a house: over its floor, which may be a storey up)
    const tall = (lying ? 0.5 : Q.sit ? 1.2 : 1.85) * s + lift + F.hop, feet = P(F.at[0], F.at[1], lift), topP = P(F.at[0], F.at[1], tall);
    if (!onScreen(feet)) { F.shown = null; continue; }
    const say = F.say, sg = signs[b.id];
    let shownSign = null;
    const vote = cur.meet && cur.meet.votes ? cur.meet.votes[b.id] : undefined;
    if (vote !== undefined && !say) shownSign = vote ? 'aye' : 'nay';        // the count: who was for it and who against, over every head
    else if (sg && now < sg.until) shownSign = sg.kind;
    else if (lying) shownSign = 'zzz';
    else if (A.live && !say && A.S.thoughts && (A.S.thoughts.next || []).includes(b.id)) shownSign = 'dots';      // its words are on their way
    else if (A.live && !say && !F.think && pondering(b.id)) shownSign = 'pondering';                             // a thought of its own is being written
    else if (!say && F.think && !F.full) shownSign = F.think.kind === 'plan' ? 'bulb' : 'thought';              // it has one, shown small: point at it to read it
    else if (!say && b.task === 'raise') shownSign = 'heart';
    else if (!say && b.asks) shownSign = 'wish';                                                                 // it stands and asks whoever watches for something
    else if (!say && b.ill != null) shownSign = 'ill';                                                           // a fever
    else if (!say && b.lost === 'astray') shownSign = 'cloud';                                                   // a child lost in the forest
    else if (!say && b.tends && !b.moving) shownSign = 'heart';                                                  // it sits with someone who is ill
    else if (F.sign) shownSign = F.sign;
    else if (!say && (b.mood === 'hurt' || b.mood === 'angry')) shownSign = 'cloud';
    const k = sz(topP[3]), hid = (!say || eyes) && (b.id !== A.selected || eyes) && (behind(F.at[0], F.at[1], 1.1 * s) || overHill(F.at[0], F.at[1], 1.6 * s));
    if (hid) shown.hidden.push(b.id);
    if (hid && eyes) { F.shown = null; continue; }        // (0.6: among them, whoever is behind a wall is not seen at all)
    if (shownSign && z >= 0.45 && !hid) signAt(shownSign === 'whistle' ? 'note' : shownSign, topP[0] + (shownSign === 'zzz' ? 9 * k : 0), topP[1] - (shownSign === 'zzz' ? 2 : 9) * k, topP[3]);
    F.shown = shownSign;
    labels.push({id: b.id, sx: feet[0], sy: feet[1], top: topP[1] - (shownSign && shownSign !== 'zzz' ? 20 * k : 4), name: b.name, office: b.office || '', tag: b.guest ? `${b.name} · ${b.guest}` : '', say, to: b.said_to,
      strong: (b.id === A.selected && !eyes) || !!b.guest, hue: b.hue, think: F.full ? F.think : null, hid, nameless: eyes && (feet[2] > 25 || b.id === walk.bot)});
  }
  labels.came = whose === 'off' || z < 0.6 ? [] : outcomes(cur, now);
  const counted = cur.meet && cur.meet.custom;
  if (counted) {                               // the count has been taken: said over the fire, for everyone watching
    const votes = Object.values(cur.meet.votes || {}), yes = votes.filter(v => v).length, p = P(cur.meet.x, cur.meet.y, 7 * Math.max(1, big * 0.8));
    if (!draw.counted || draw.counted.t !== counted.t) draw.counted = {t: counted.t, at: now};
    labels.count = {sx: p[0], top: p[1], text: counted.text, kept: counted.kept, guest: !!counted.stranger, office: counted.office || '', yes, no: votes.length - yes, age: A.live ? now - draw.counted.at : 1e9};
  } else draw.counted = null;
  const held = cur.meet && cur.meet.open && cur.meet.kind && !labels.count ? cur.meet : null;
  if (held) { const p = P(held.x, held.y, (held.kind === 'feast' ? 8 : 5.5) * Math.max(1, big * 0.8)); labels.banner = {sx: p[0], top: p[1], text: held.kind === 'feast' ? cap(held.name) : `${held.name} ${held.name.includes(',') ? 'are' : 'is'} laid to rest`, feast: held.kind === 'feast'}; }
  // what "look" has pointed out: an arrow that bobs above it (drawn over the night, so that it shows in the dark too)
  if (shown.mark) {
    const p = whereIs(pointer1.what), top = P(p[0], p[1], p[2] * (pointer1.what.bot ? big : 1) + 0.6), left = (pointer1.until - now) / 5200, a = 9, sx = top[0], ty = top[1] - 9 - Math.abs(Math.sin(now / 260)) * 7;
    if (top[2] > 0) {
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = Math.min(1, left * 4); g.lineJoin = 'round';
      g.beginPath(); g.moveTo(sx, ty + a * 1.25); g.lineTo(sx - a, ty); g.lineTo(sx - a * 0.38, ty); g.lineTo(sx - a * 0.38, ty - a * 1.1); g.lineTo(sx + a * 0.38, ty - a * 1.1); g.lineTo(sx + a * 0.38, ty); g.lineTo(sx + a, ty); g.closePath();
      g.fillStyle = '#ffd24a'; g.fill(); g.strokeStyle = 'rgba(60,40,10,.85)'; g.lineWidth = 1.6; g.stroke(); g.globalAlpha = 1;
    }
  }
  shown.light = {dark: Math.round(light.dark * 100) / 100, warm: Math.round(light.warm * 100) / 100, kind: light.kind, sun: Math.round(sky.up * 10) / 10};
  shown.night = {dark: Math.round(dark * 100) / 100, moon, tint: Math.round((0.62 - 0.16 * moonlight) * dark * 100) / 100, shine: dark > 0.15 && moonlight > 0.2 && sky.up < -3 ? S.water.pieces : 0};      // (shine: on how much water the moon lies)
  shown.indoors = [...indoors];
  shown.inside = looking.id ? {id: looking.id, by: looking.by, open: B3.inside.id === looking.id ? Math.round((1 - B3.inside.fade) * 100) / 100 : 0, storey: B3.inside.storey, kind: (house[looking.id] || {}).kind || '',
    people: Object.fromEntries(Object.entries(inRoom).map(([id, p]) => [id, p.role])), spots: room ? room.spots.length : 0} : null;
  shown.wear = B3.wear; shown.patina = B3.patina; shown.built = B3.made;
  shown.lit = Object.keys(lit).filter(id => house[id] && house[id].done && dark > 0.3); shown.abed = Object.fromEntries(Object.entries(abed).map(([id, names]) => [id, names.length])); shown.lights = dark > 0.15 ? glow.length : 0;
  const sent = cur.watch && cur.watch.sign;                                    // a sign that was sent: a rainbow by day, a light with a tail by night
  if (sent && !over) drawSign(g, cw, ch, dpr, sent.kind, (play.t - sent.t) / Math.max(1, sent.until - sent.t), t);
  shown.sky = sent ? sent.kind : null;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const note = (text, sx, sy) => {            // a small line under what the pointer is on
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.font = `600 12px ${FONT}`; g.textAlign = 'center';
    const w = g.measureText(text).width + 16, x = Math.max(w / 2 + 6, Math.min(cw - w / 2 - 6, sx));
    g.fillStyle = 'rgba(255,253,246,.97)'; g.strokeStyle = 'rgba(60,45,30,.5)'; g.lineWidth = 1.5;
    g.beginPath(); g.roundRect(x - w / 2, sy, w, 21, 10.5); g.fill(); g.stroke(); g.fillStyle = '#2a2219'; g.fillText(text, x, sy + 15);
  };
  if (tip) {
    const b = tip.building || {}, kind = (b.kind || '').replace('_', ' '), p = tip.building ? P(b.x, b.y, 0) : tip.place ? P(tip.place.x, tip.place.y, 0) : tip.grave ? P(tip.grave[0], tip.grave[1], 0) : P(tip.beast.x, tip.beast.y, 0);
    const need = Object.entries(b.need || {}).map(([r, n]) => `${n} ${r}`).join(' and ');
    const owner = b.kind === 'house' && (b.owners || []).length ? `${b.owners.map(o => A.names[o] || 'someone').join(' and ')}’s house` : null;
    const upNeed = b.up ? Object.entries(b.up.need || {}).map(([r, n]) => `${n} ${r}`).join(' and ') : '';
    const within = abed[b.id] ? ` · asleep inside: ${abed[b.id].join(', ')}` : '', q = tip.beast && tip.beast.q;
    const text = q ? (q.kind === 'wolf' ? 'a wolf' : q.kind === 'bear' ? 'a bear, at the berry bushes' : q.kind === 'fox' ? 'a fox, off with what it took' : q.kind === 'dog' ? (q.name || 'a dog') : q.led ? 'a sheep on its way home' : q.pen ? 'a sheep of the town' : q.lamb ? 'a lamb' : 'a wild sheep')
      : tip.place ? cap(placeWord(tip.place)) : tip.grave ? `Here lies ${tip.grave[3]}` : b.kind === 'pen' && b.done ? penWord(b, flocks[b.id]) : b.done && b.up ? `${owner || 'a house'}, being raised: ${upNeed ? 'still needs ' + upNeed : Math.round(b.up.p * 100) + '% done'}`
      : b.done ? (owner ? (b.name ? `${b.name} (${owner})` : owner) : b.name ? `${b.name} (${kind})` : `a ${kind}`) + within
      : need ? `${owner || 'a ' + kind} being built: still needs ${need}` : `${owner || 'a ' + kind} being built, ${Math.round(b.p * 100)}% done`;
    if (eyes) note(text, pointer[0], pointer[1] + 20); else note(text, p[0], p[1] + 14);
  }
  shown.map = far > 0 ? drawMap(g, dpr, cur, far, {cw, ch, unit: px * T, dark, at: (x, y, up) => P(x, y, up), looked, places, graves, word: q => PLACE[q.kind] || 'place', tall: q => TALL[q.kind] || 3}) : null;
  drawLabels(g, dpr, labels, {names: z >= 1.05, inset, eyes});
  if (eyes && walk.mode === 'lead' && !walk.goal) {      // (0.7) what E would do something with, said under the middle of the picture
    if (now - ask1.at > 160) {
      const c = newest ? inFront({newest, drawn: drawnAt, nodes, places}) : {}, b = c.building && newest.buildings.find(x => x.id === c.building);
      ask1 = {at: now, text: c.bot ? `E: talk with ${A.names[c.bot] || 'the stranger'}` : walk.moving ? '' : c.node ? `E: ${NODE[c.node.kind] || 'this'}` : b ? `E: ${b.name || 'the ' + kindWord(b.kind)}` : c.place ? `E: ${placeWord(places.find(q => q.id === c.place) || {})}` : ''};
    }
    if (ask1.text && !(who || tip)) note(ask1.text, cw / 2, ch / 2 + 26);
  }
  shown.ask = eyes ? ask1.text : '';
  if (eyes && walk.over < 0.9) {                  // (0.6) where the eyes look: a small ring in the middle
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.5; g.beginPath(); g.arc(cw / 2, ch / 2, 3.2, 0, 7); g.stroke();
    g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1; g.beginPath(); g.arc(cw / 2, ch / 2, 4.6, 0, 7); g.stroke();
  }
  shown.walk = walk.on ? {mode: walk.mode, x: Math.round(walk.x * 100) / 100, y: Math.round(walk.y * 100) / 100, eye: Math.round(walk.eye * 100) / 100, yaw: Math.round(walk.yaw * 100) / 100, open: walk.open, inside: walk.inside,
    behind: walk.behind, fov: Math.round(S.camera.fov), near: Math.round(S.camera.near * 100) / 100, drawn: !!folk.find(f => f.id === walk.bot)} : null;
  if (who) {
    const b = who, p = eyes ? [pointer[0], pointer[1]] : P(fx[b.id].at[0], fx[b.id].at[1], 0), sgn = (fx[b.id] || {}).shown;
    const text = b.guest ? `${b.name}, ${{trader: 'a trader', bard: 'a bard', peddler: 'a peddler', traveller: 'a traveller'}[b.guest] || 'a stranger'}: ${doing(b)[0]}`
      : `${b.name}${b.office && OFFICE[b.office] ? `, the town’s ${OFFICE[b.office][0]}` : ''}: ${doing(b)[0]}` + (sgn && SIGN[sgn] && !['zzz', 'thought', 'bulb'].includes(sgn) ? `, ${SIGN[sgn]}` : '') + ` (${MOOD_WORD[b.mood] || b.mood})`;
    note(text, p[0], p[1] + 24);
  }
  pointed = who ? who.id : null;           // whoever is pointed at shows its thought in full, from the next drawing on
  shown.thoughts = Object.fromEntries(cur.bots.filter(b => fx[b.id] && fx[b.id].think).map(b => [b.id, {text: fx[b.id].think.text, kind: fx[b.id].think.kind, full: !!fx[b.id].full}]));
  shown.ribbons = (labels.came || []).map(c => c.text);
  shown.count = labels.count ? {text: labels.count.text, kept: labels.count.kept, yes: labels.count.yes, no: labels.count.no} : null;
  shown.signs = Object.fromEntries(cur.bots.filter(b => fx[b.id] && fx[b.id].shown).map(b => [b.id, fx[b.id].shown]));
  shown.loads = Object.fromEntries(cur.bots.filter(b => fx[b.id] && fx[b.id].load).map(b => [b.id, fx[b.id].load]));
  shown.tools = Object.fromEntries(cur.folk.filter(b => fx[b.id] && fx[b.id].held).map(b => [b.id, fx[b.id].held]));      // what each holds (a bard's lute, a lantern in the dark …)
  shown.wild = {...WD.shown};
  shown.scene = {triangles: S.state.drawn, ground: S.terrain.points, trees: S.plants.counts.trees, stumps: S.plants.counts.stumps, water: S.water.pieces, running: S.water.running, falls: S.water.falls, ...T3.counts, ...B3.counts, ...P3.counts, ...A3.counts, folk: folk.length, beasts: creatures.length, light: quality.low, high: Math.round(land.high)};
  shown.cam = {x: Math.round(cam.x * 100) / 100, y: Math.round(cam.y * 100) / 100, z: Math.round(z * 100) / 100, turn: Math.round(cam.turn * 100) / 100, tilt: Math.round(S.state.tilt * 100) / 100, far: Math.round(S.state.dist)};
  if (over) { g.setTransform(dpr, 0, 0, dpr, 0, 0); over(g, cw, ch, cur); }
  g.setTransform(1, 0, 0, 1, 0, 0);
  const took = performance.now() - now;          // how it runs: what a picture takes to work out, and how many there are in a second (Settings shows both)
  draw.cost = took;
  play.ms = play.ms ? play.ms + (took - play.ms) * 0.04 : took;
  if (draw.before) { const gap = Math.min(1000, now - draw.before); play.gap = play.gap ? play.gap + (gap - play.gap) * 0.04 : gap; play.fps = 1000 / play.gap; }
  draw.before = now;
}

/* What is under a point of the window: {bot: id} | {beast} | {building} | {grave} | {place}; null where nothing is.
   Whoever lives there comes before what stands there: a figure in front of a house is the one that is meant. */
function under(px, py, cur, at, creatures, P, big) {
  let who = null, tip = null;
  const near = (p, r, squash = 1) => { if (p[2] <= 0) return 9; return Math.hypot(px - p[0], (py - p[1]) * squash) / r; };
  for (const b of cur.folk) {
    if (indoors.has(b.id) || !fx[b.id] || !fx[b.id].at || (shown.hidden || []).includes(b.id)) continue;      // (whoever is out of sight behind a building is not what a click on its wall means)
    const s = (b.stage === 'child' ? 0.66 : 1) * big, p = P(fx[b.id].at[0], fx[b.id].at[1], 0.9 * s), d = near(p, Math.max(13, p[3] * 0.95 * s), 0.8);
    if (d < 1 && (!who || d < who[0])) who = [d, b.id];
  }
  if (who) return {bot: who[1]};
  for (const c of creatures) { const p = P(c.x, c.y, 0.5), d = near(p, Math.max(10, p[3] * 0.8)); if (d < 1 && (!tip || d < tip[0])) tip = [d, {beast: c}]; }
  for (const b of cur.buildings) { const p = P(b.x, b.y, tallOf(b) * 0.45), d = near(p, Math.max(15, p[3] * (wideOf(b) + 0.4)), b.kind === 'field' ? 1.6 : 0.8); if (d < 1 && (!tip || d < tip[0])) tip = [d, {building: b}]; }
  for (const gv of graves) { const p = P(gv[0], gv[1], 0.4), d = near(p, Math.max(9, p[3] * 0.9)); if (d < 1 && (!tip || d < tip[0])) tip = [d, {grave: gv}]; }
  for (const q of places) { const p = P(q.x, q.y, (TALL[q.kind] || 3) * 0.4), d = near(p, Math.max(16, p[3] * 3.2), 0.8); if (d < 1 && (!tip || d < tip[0])) tip = [d * 0.9, {place: q}]; }
  return tip ? tip[1] : null;
}

/* (0.7) Walking: what stands under a point of the window, met by the line of sight itself, and so what a click there goes
   to: {bot} | {building: b} | {node, x, y} | {place} | {spot: true}, each with x, y (tiles) and how far off it is (t,
   metres); null: the sky. */
function met(px, py, cur, at) {
  const {o, d} = S.ray(px, py), {T} = S.land, flat = d.x * d.x + d.z * d.z || 1e-9; let best = null;
  const take = (t, what) => { if (t > 0.3 && (!best || t < best.t)) best = {...what, t}; };
  const post = (x, y, r, up, what, base = null) => {          // something upright, round: r metres to its rim, `up` metres high
    const X = x * T - o.x, Z = y * T - o.z, t = (X * d.x + Z * d.z) / flat;
    if (t <= 0 || Math.hypot(X - d.x * t, Z - d.z * t) > r) return;
    const h = o.y + d.y * t - (base == null ? S.land.top(x, y) : base);
    if (h > -0.4 && h < up) take(Math.max(0.31, t - r), {...what, x, y});
  };
  for (const b of cur.folk) if (b.id !== walk.bot && at[b.id] && !indoors.has(b.id)) { const [x, y] = at[b.id], m = Math.hypot(x * T - o.x, y * T - o.z), s = b.stage === 'child' ? 0.66 : 1; post(x, y, Math.max(0.42, m * 0.016), Math.max(1.9 * s, m * 0.03), {bot: b.id}, walk.inside ? walk.feet : null); }
  for (const b of cur.buildings) {
    if (b.id === walk.inside || b.kind === 'field' || b.kind === 'path' || b.kind === 'bridge' || b.kind === 'jetty') continue;
    const f = B3.footOf(b.id);
    if (!f) continue;
    const ca = Math.cos(f.turn), sa = Math.sin(f.turn), X = o.x - f.x * T, Z = o.z - f.y * T, g0 = Math.min(f.floor, S.land.top(b.x, b.y)) - 0.5, box = [[X * ca - Z * sa, d.x * ca - d.z * sa, -f.a, f.a], [o.y, d.y, g0, g0 + 0.5 + Math.max(0.8, tallOf(b) * 0.92)], [X * sa + Z * ca, d.x * sa + d.z * ca, -f.c, f.c]];
    let t0 = 0, t1 = 1e9;
    for (const [p, v, a, c] of box) { if (Math.abs(v) < 1e-9) { if (p < a || p > c) t1 = -1; continue; } const u = (a - p) / v, w = (c - p) / v; t0 = Math.max(t0, Math.min(u, w)); t1 = Math.min(t1, Math.max(u, w)); }
    if (t0 < t1 && t0 > 0) take(t0, {building: b, x: b.x, y: b.y});
  }
  for (const q of places) post(q.x, q.y, 2.6, TALL[q.kind] || 3, {place: q});
  if (walk.inside && d.y < 0) {                              // (inside a house: its floor, not the ground under it)
    const t = (walk.feet - o.y) / d.y, x = (o.x + d.x * t) / T, y = (o.z + d.z * t) / T, f = B3.footOf(walk.inside);
    if (f) { const X = (x - f.x) * T, Z = (y - f.y) * T; if (Math.abs(X * Math.cos(f.turn) - Z * Math.sin(f.turn)) < f.a - 0.4 && Math.abs(X * Math.sin(f.turn) + Z * Math.cos(f.turn)) < f.c - 0.4) take(t, {spot: true, x, y}); }
  }
  const g = S.ground(px, py), end = g ? Math.hypot(g[0] * T - o.x, g[1] * T - o.z) : 60, run = Math.sqrt(flat), done = new Set();
  for (let m = 0; m < Math.min(end + 2, 60); m += T * 0.5) {     // trunks and rocks on the way there
    const tx = Math.round((o.x + d.x / run * m) / T), ty = Math.round((o.z + d.z / run * m) / T);
    if (done.has(tx + ',' + ty)) continue;
    done.add(tx + ',' + ty);
    for (const [x, y, r] of S.plants.obstaclesAt(tx, ty)) { const k = Math.round(x) + ',' + Math.round(y), n = nodes.get(k); post(x, y, r + 0.15, r > 0.9 ? 1.6 : 4, n ? {node: {kind: n[0], stock: n[1], at: k.split(',').map(Number)}} : {spot: true}); }
  }
  if (g) {
    const k = [Math.round(g[0]), Math.round(g[1])], n = nodes.get(k.join()), near = n && Math.hypot(g[0] - k[0], g[1] - k[1]) * T < ({fish: 4, reeds: 3, clay: 1.9, berries: 1.5}[n[0]] || 1.3);
    take(Math.hypot(g[0] * T - o.x, g[1] * T - o.z, S.land.top(g[0], g[1]) - o.y), near ? {node: {kind: n[0], stock: n[1], at: k}, x: k[0], y: k[1]} : {spot: true, x: g[0], y: g[1]});
  }
  return best;
}
/* … and off she goes there. */
function goTo(px, py) {
  const cur = play.frames.length && S && frameAt(play.t), m = cur && met(px, py, cur, drawnAt);
  if (!m) return;
  bus.emit('touched');
  if (m.bot) walkTo({bot: m.bot, near: 2.1});
  else if (m.building) walkTo({building: m.building.id});
  else if (m.place) walkTo({what: {place: m.place.id, tile: [m.place.x, m.place.y]}, x: m.place.x, y: m.place.y, near: 5});
  else if (m.node) walkTo({what: {node: m.node, tile: m.node.at}, x: m.node.at[0], y: m.node.at[1], near: {tree: 0.6, boulder: 2.6, ore: 2.5, fish: 5.5, reeds: 2.2, hive: 1.8}[m.node.kind] || 1.7});
  else walkTo({x: m.x, y: m.y});
}

/* Where a tile of the world lies in the window just now (the middle of its ground, or `up` metres over it), for whoever checks clicks. */
export function toScreen(x, y, up = 0) {
  const r = cv.getBoundingClientRect(), p = S ? S.project(x, y, up) : [0, 0];
  return [p[0] + r.left, p[1] + r.top];
}
/* The tile under a point of the window, or null where the sky is. */
export function toTile(px, py) { const r = cv.getBoundingClientRect(), p = S && S.ground(px - r.left, py - r.top); return p ? [p[0], p[1]] : null; }

/* ---- looking around: drag to move, the right button (or Shift, or two fingers) to turn and tilt, the wheel or a
   pinch to come closer; a click picks an inhabitant, a building, a place ---- */
export function start(canvasEl) {
  cv = canvasEl;
  const down = new Map(); let moved = 0, pinch = 0, twist = null, turning = false;
  const spotOf = e => { const r = cv.getBoundingClientRect(); pointer = [e.clientX - r.left, e.clientY - r.top]; movedAt = performance.now(); };
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); down.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; pinch = 0; twist = null; turning = e.button === 2 || e.button === 1 || e.shiftKey || e.ctrlKey || e.altKey; bus.emit('touched'); });
  cv.addEventListener('pointerleave', () => { pointer = null; });
  cv.addEventListener('pointermove', e => {
    if (!down.has(e.pointerId)) { if (e.pointerType === 'mouse') spotOf(e); return; }
    const [px0, py0] = down.get(e.pointerId); down.set(e.pointerId, [e.clientX, e.clientY]);
    if (walk.on) {                         // (0.6) walking: a drag looks round; (0.7) two fingers apart or together take the view back over the shoulder, and to the eyes again
      moved += Math.abs(e.clientX - px0) + Math.abs(e.clientY - py0);
      if (down.size === 2) { const [a, b] = [...down.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) farther(pinch / d); pinch = d; moved = 99; return; }
      if (moved > (e.pointerType === 'mouse' ? 5 : 12)) dragLook(e.clientX - px0, e.clientY - py0);
      if (e.pointerType === 'mouse') spotOf(e);
      return;
    }
    if (down.size === 2) {                 // two fingers: apart or together to come closer, round each other to turn the view
      const [a, b] = [...down.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      if (pinch) zoomBy(d / pinch);
      if (twist != null) { let da = ang - twist; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI; cam.turn -= da; cam.turnTo = null; }
      pinch = d; twist = ang; moved = 99; return;
    }
    const dx = e.clientX - px0, dy = e.clientY - py0; moved += Math.abs(dx) + Math.abs(dy);
    if (moved <= 6 || !S) return;
    if (turning) { cam.turn -= dx * 0.006; cam.tilt = Math.max(TILT[0], Math.min(TILT[1], cam.tilt + dy * 0.005)); cam.turnTo = cam.tiltTo = null; bus.emit('looked'); return; }
    const a = S.state.turn, k = 1 / (S.state.px * S.land.T), deep = dy * k / Math.max(0.25, Math.sin(S.state.tilt));       // the ground under the pointer comes along
    cam.follow = false; cam.to = null;
    cam.x += -Math.cos(a) * dx * k - Math.sin(a) * deep; cam.y += Math.sin(a) * dx * k - Math.cos(a) * deep;
    bus.emit('looked');
  });
  cv.addEventListener('pointerup', e => {
    const had = down.delete(e.pointerId);
    if (walk.on) {                         // (0.7) walking: a click goes there (with the mouse held for looking round: to what is in the middle)
      if (!had || moved > (e.pointerType === 'mouse' ? 5 : 12) || down.size || e.button) return;
      const r = cv.getBoundingClientRect(), mid = document.pointerLockElement === cv;
      goTo(mid ? r.width / 2 : e.clientX - r.left, mid ? r.height / 2 : e.clientY - r.top);
      return;
    }
    if (!had || moved > 6 || down.size || !play.frames.length || !S) return;
    spotOf(e);
    const cur = frameAt(play.t), px = pointer[0], py = pointer[1], big = Math.max(1, Math.min(3.2, 30 / (S.state.px * 1.7)));
    const hit = under(px, py, cur, drawnAt, (cur.beasts || []).map(q => ({q, x: (drawnAt[q.id] || [q.x, q.y])[0], y: (drawnAt[q.id] || [q.x, q.y])[1]})), (x, y, up) => S.project(x, y, up), big) || {};
    if (clicks.take) {                     // someone is led: what was clicked, for what the led one could do with it
      const spot0 = S.ground(px, py), tx = spot0 ? Math.round(spot0[0]) : Math.round(cam.x), ty = spot0 ? Math.round(spot0[1]) : Math.round(cam.y);
      let node = null;
      for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1]]) { const n = nodes.get((tx + dx) + ',' + (ty + dy)); if (n) { node = {kind: n[0], stock: n[1], at: [tx + dx, ty + dy]}; break; } }
      const what = hit.bot && cur.bots.some(b => b.id === hit.bot) ? {bot: hit.bot} : hit.place ? {place: hit.place.id} : hit.building ? {building: hit.building.id} : {node};
      if (clicks.take({...what, tile: [tx, ty]})) return;
    }
    if (hit.bot && cur.bots.some(b => b.id === hit.bot)) return bus.emit('pick', {bot: hit.bot});
    if (hit.grave) return bus.emit('pick', {bot: hit.grave[2], still: true});       // a stone in the graveyard: the life it stands for
    if (hit.place) return bus.emit('pick', {place: hit.place.id});                  // one of the land's places: what the town knows of it
    bus.emit('pick', hit.building ? {building: hit.building.id} : {});
    if (e.pointerType !== 'mouse') pointer = null;
  });
  cv.addEventListener('pointercancel', e => down.delete(e.pointerId));
  cv.addEventListener('wheel', e => { e.preventDefault(); if (walk.on) { wheelLook(e); return; } zoomBy(e.deltaY < 0 ? 1.12 : 1 / 1.12); bus.emit('touched'); }, {passive: false});
  addEventListener('keydown', e => {          // Q and E turn the view, R and F tilt it, N sets it as it was (not while something is being written, nor while walking: walk.js has the keys then)
    const el0 = document.activeElement, typing = el0 && (['INPUT', 'TEXTAREA', 'SELECT'].includes(el0.tagName) || el0.isContentEditable);
    if (typing || e.ctrlKey || e.metaKey || e.altKey || walk.on) return;
    const k = e.key.toLowerCase();
    if (k === 'q') turnBy(Math.PI / 8); else if (k === 'e') turnBy(-Math.PI / 8); else if (k === 'r') tiltBy(0.12); else if (k === 'f') tiltBy(-0.12); else if (k === 'n') upright(); else return;
    bus.emit('touched');
  });
  walkHooks({canvas: () => cv, act: () => { const f = play.frames[play.frames.length - 1]; if (f) walkAct({newest: f, drawn: drawnAt, nodes, places}); }});
  requestAnimationFrame(draw);
}
