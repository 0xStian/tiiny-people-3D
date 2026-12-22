/* Whoever lives there, as people. Each is put together from the same few parts (a body, a head with a face, hair,
   arms and legs in two pieces each, hands, feet, what they wear), set anew for every picture by how they stand, walk
   or work just now. How one looks comes from the world: a she or a he, a child, grown or old, the colour that is
   theirs (their tunic or dress), their build, and from their own number the skin, the hair and how it is worn; the
   cloak, scarf and hat they have made or been given; the trade they are known for. The face shows how they are.

   Nothing here is kept with the world, and nothing is loaded: every part is a shape made in code, and all people
   share them (one shape drawn many times), so a town of forty costs little more than a town of ten.

   In the full picture a body is one smooth piece in its clothes (body.js), and only what it carries is put together
   from parts here; the lighter picture, drawn without a graphics card, puts all of it together from a few parts.

   A figure is measured in metres. It looks along its own z; x is to its left, y up from the soles of its feet. */
import { THREE, lin, picture, lit, lamplit, small } from './kit.js';
import { makeBodies, kindOf, lap, GRIP, SHO, SPAN, BUST } from './body.js';
import { makeGear } from './gear.js';

const SKIN = [[246, 216, 190], [236, 200, 168], [220, 178, 142], [198, 152, 114], [166, 120, 86], [128, 90, 64]];
const HAIR = [[46, 36, 32], [80, 56, 38], [122, 86, 54], [152, 84, 48], [208, 172, 106], [190, 106, 56]];
const CROWD = 4;
const LEGS = [[94, 76, 58], [72, 74, 86], [112, 98, 72], [64, 62, 60], [120, 84, 60]];
const APRON = {smith: [70, 56, 46], heal: [238, 234, 224], stone: [150, 146, 138], build: [176, 140, 92], weave: [222, 204, 170]};
const HEADS = {stone: [143, 140, 133], iron: [207, 216, 224]};
const hsl = (h, s, l) => { const f = n => { const k = (n + h / 30) % 12; return 255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return [f(0), f(8), f(4)]; };
const numberOf = s => { let h = 7; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

/* How a mood shows in a face: the mouth, the eyes, the brows, and what else (as the flat picture had it). */
const FACE = {
  content: {m: 'smile'}, cheerful: {m: 'grin', blush: 1}, proud: {m: 'grin', eyes: 'happy'}, glad: {m: 'grin'},
  joyful: {m: 'open', blush: 1, eyes: 'happy'}, grateful: {m: 'smile', blush: 1}, hungry: {m: 'o'}, starving: {m: 'frown'},
  tired: {m: 'flat', lids: 0.45}, exhausted: {m: 'flat', lids: 0.7}, lonely: {m: 'frown', brows: 1}, hurt: {m: 'frown', brows: 1},
  grieving: {m: 'frown', brows: 1, tear: 1}, angry: {m: 'flat', brows: -1}, relieved: {m: 'smile', blush: 1}, soaked: {m: 'frown'},
  freezing: {m: 'o', brows: 1}, delighted: {m: 'open', eyes: 'happy', blush: 1},
  touched: {m: 'smile', blush: 1}, fulfilled: {m: 'grin', eyes: 'happy', blush: 1}, merry: {m: 'open', blush: 1}, comforted: {m: 'smile'},
  shaken: {m: 'o', brows: 1}, afraid: {m: 'o', brows: 1}, welcome: {m: 'grin', blush: 1},
};

/* How someone looks, from what the world says of them: worked out once, and again when they change (grow up, grow
   old, put on a cloak). */
export function lookOf(b) {
  const n = numberOf(String(b.id) + (b.name || '')), she = b.sex === 'she', kid = b.stage === 'child', old = b.stage === 'elder', hue = b.hue == null ? n % 360 : b.hue;
  const L = b.look || {ears: n % 6, tail: (n >> 3) % 4, belly: (n >> 5) % 3, eyes: (n >> 7) % 3}, wear = Array.isArray(b.wear) ? Object.fromEntries(b.wear.map(x => [x.kind, x.hue])) : b.wear || {};
  const tall = (she ? 1.61 : 1.72) * (0.965 + ((n >>> 9) % 8) / 100) * (kid ? 0.66 : old ? 0.96 : 1), wide = [1.13, 1.07, 0.9, 1][b.shape || 0] * (she ? 0.93 : 1.02) * (kid ? 0.92 : 1);
  const style = she ? ['long', 'bun', 'tail', 'long', 'bob', 'tail'][L.ears % 6] : old && L.ears % 3 === 0 ? 'bald' : ['short', 'short', 'bob', 'short', 'short', 'bob'][L.ears % 6];
  const trade = b.trade || '', guest = b.guest || '';
  return {n, she, kid, old, tall, wide, hue, eyes: L.eyes || 0,
    skin: SKIN[(n >>> 12) % SKIN.length], hair: old ? ((n >>> 5) % 2 ? [208, 206, 200] : [236, 234, 228]) : HAIR[((L.tail || 0) + (n >>> 14)) % HAIR.length], style,
    beard: !she && !kid && (old || (n >>> 16) % 4 === 0),
    tunic: guest ? [124, 104, 84] : hsl(hue, old ? 0.32 : 0.52, 0.46), skirt: hsl(hue, old ? 0.3 : 0.5, 0.37), legs: LEGS[(n >>> 18) % LEGS.length], shoes: [72, 54, 42],
    sleeves: (n >>> 20) % 3 !== 0, belt: L.belly === 1, apron: APRON[trade] || (she && L.belly === 0 ? [232, 226, 210] : null),
    cloak: wear.cloak != null ? hsl(wear.cloak, 0.5, 0.36) : guest === 'traveller' || guest === 'stranger' ? [96, 88, 80] : null, scarf: wear.scarf != null ? hsl(wear.scarf, 0.66, 0.5) : null,
    hat: wear.hat != null ? hsl(wear.hat, 0.5, 0.46) : trade === 'farm' || guest === 'trader' || guest === 'peddler' ? [214, 188, 120] : null, band: wear.hat != null ? hsl((wear.hat + 180) % 360, 0.45, 0.36) : [150, 110, 70], guest, trade};
}

/* -- the parts: each a shape with its joint at its own origin ------------------------------------------------- */
function limb(r0, r1, len, n = 7, round = 3) {      // a piece of an arm or a leg: from its joint down, a little thinner at its far end, round at both (`round`: in how many steps)
  const pts = [];
  for (let i = 0; i <= round; i++) { const a = i / round * Math.PI / 2; pts.push(new THREE.Vector2(Math.sin(a) * r0, r0 * Math.cos(a))); }
  for (let i = 0; i <= round; i++) { const a = i / round * Math.PI / 2; pts.push(new THREE.Vector2(Math.cos(a) * r1, -len - r1 * Math.sin(a))); }
  return new THREE.LatheGeometry(pts.reverse(), n);
}
function shapes(low) {
  const seg = low ? 6 : 9, G = {}, sph = (r, w = seg + 1, h = seg - 2) => new THREE.SphereGeometry(r, w, h);
  // (the lighter picture, drawn without a graphics card: every shape of about half as many faces; from where that picture is looked at, the same people)
  const profile = (low ? [[0.001, -0.02], [0.135, -0.02], [0.154, 0.18], [0.186, 0.365], [0.16, 0.42], [0.001, 0.45]] : [[0.001, -0.02], [0.135, -0.02], [0.148, 0.06], [0.156, 0.2], [0.176, 0.32], [0.182, 0.38], [0.15, 0.425], [0.06, 0.445], [0.001, 0.45]]).map(([x, y]) => new THREE.Vector2(x, y));
  G.torso = new THREE.LatheGeometry(profile, seg + 1).scale(1, 1, 0.62);                     // from the waist up to the shoulders
  G.hips = sph(0.16).scale(1, 0.6, 0.7).translate(0, 0.035, 0);
  G.skirt = new THREE.CylinderGeometry(0.15, 0.3, 1, seg + 1, 1, true).translate(0, -0.5, 0).scale(1, 1, 0.8);      // from the waist down, as long as it is asked to be
  G.hem = new THREE.CylinderGeometry(0.152, 0.185, 1, seg + 1, 1, true).translate(0, -0.5, 0).scale(1, 1, 0.74);      // the lower edge of a tunic
  G.neck = new THREE.CylinderGeometry(0.043, 0.05, 0.1, low ? 5 : 6, 1, low).translate(0, 0.04, 0);
  G.head = sph(0.103).scale(1, 1.15, 1.04).translate(0, 0.1, 0);                                       // its joint is where the neck ends
  const round = low ? 2 : 3;
  G.armU = limb(0.047, 0.04, 0.27, seg - 2, round); G.armL = limb(0.04, 0.033, 0.24, seg - 2, low ? 1 : 3);
  G.hand = (low ? sph(0.043, 5, 3) : sph(0.043, 6, 4)).scale(0.78, 1.15, 0.6).translate(0, -0.045, 0);
  G.legU = limb(0.075, 0.056, 0.42, seg - 1, low ? 1 : 3); G.legL = limb(0.055, 0.042, 0.4, seg - 1, low ? 1 : 3);
  G.foot = new THREE.BoxGeometry(0.082, 0.062, 0.21, 1, 1, 2).translate(0, -0.042, 0.05);
  const cap = (from = 0, to = 1.9) => new THREE.SphereGeometry(low ? 0.121 : 0.111, seg + 1, low ? 3 : 5, 0, 6.2832, from, to - from).scale(1, 1.15, 1.06).rotateX(-0.52).translate(0, 0.1, -0.004);      // hair: a cap, tipped back off the forehead
  const merged = list => { const pos = [], idx = []; let base = 0; for (const g of list) { const f = g.index ? g.toNonIndexed() : g; pos.push(...f.attributes.position.array); } const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.computeVertexNormals(); return out; };
  G.hairShort = cap();
  G.hairBob = merged([cap(), new THREE.CylinderGeometry(0.116, 0.122, 0.15, seg + 1, 1, true, 1.75, 2.78).translate(0, 0.04, 0)]);
  G.hairLong = merged([cap(), new THREE.CylinderGeometry(0.116, 0.128, 0.3, seg + 1, 1, true, 1.75, 2.78).translate(0, -0.035, 0)]);
  G.hairBun = merged([cap(), sph(0.056, 7, 5).translate(0, 0.2, -0.1)]);
  G.hairTail = merged([cap(), new THREE.CylinderGeometry(0.036, 0.022, 0.4, 5).rotateX(0.2).translate(0, -0.06, -0.15)]);
  G.hairBald = cap(0.95, 1.9);
  G.beard = sph(0.072, 7, 5).scale(1.2, 1.15, 0.8).translate(0, 0.012, 0.062);
  G.hat = merged([new THREE.CylinderGeometry(0.21, 0.21, 0.02, seg + 3).translate(0, 0.165, 0), new THREE.CylinderGeometry(0.095, 0.112, 0.1, seg + 1).translate(0, 0.22, 0)]);
  G.band = new THREE.CylinderGeometry(0.114, 0.114, 0.028, seg + 1).translate(0, 0.19, 0);
  G.cloak = new THREE.CylinderGeometry(0.19, 0.34, 0.86, seg + 1, 2, true, 1.45, 3.38).translate(0, -0.43, 0).scale(1, 1, 0.78);      // from the shoulders down the back
  G.scarf = merged([new THREE.TorusGeometry(0.068, 0.03, low ? 4 : 5, seg + 1).rotateX(Math.PI / 2), new THREE.BoxGeometry(0.07, 0.24, 0.025).translate(0.05, -0.13, 0.085)]);
  G.apron = new THREE.BoxGeometry(0.25, 0.62, 0.02).translate(0, -0.2, 0.118);
  G.belt = new THREE.CylinderGeometry(0.156, 0.156, 0.045, seg + 1, 1, true).scale(1, 1, 0.66);
  G.wreath = merged([0, 1, 2, 3, 4, 5, 6, 7].map(i => sph(0.03, 5, 4).translate(Math.cos(i * 0.785) * 0.105, 0.185, Math.sin(i * 0.785) * 0.105)));
  G.blanket = merged([new THREE.BoxGeometry(0.74, 0.1, 1.22, 2, 1, 3), new THREE.CylinderGeometry(0.05, 0.05, 0.74, 6).rotateZ(Math.PI / 2).translate(0, 0.02, -0.6)]);      // over whoever lies in a bed, a fold at its top
  G.face = new THREE.SphereGeometry(0.1045, low ? 5 : 6, low ? 4 : 5, 0.72, 1.7, 0.92, 1.3).scale(1, 1.15, 1.04).translate(0, 0.1, 0);      // the front of the head, to wear the face
  // what a hand holds, its grip at its own origin, standing up from it
  const stick = (len, r = 0.016) => new THREE.CylinderGeometry(r, r, len, 5).translate(0, len / 2 - 0.12, 0);
  G.stick = stick(1); G.axe = new THREE.BoxGeometry(0.03, 0.14, 0.18).translate(0, 0.62, 0.08); G.pick = new THREE.BoxGeometry(0.035, 0.05, 0.46).translate(0, 0.68, 0);
  G.hammer = new THREE.BoxGeometry(0.07, 0.09, 0.16).translate(0, 0.52, 0); G.hoe = new THREE.BoxGeometry(0.14, 0.03, 0.1).translate(0, 1.1, 0.05);
  G.fork = merged([stick(0.16, 0.012).rotateZ(0.6).translate(0.02, 0.72, 0), stick(0.16, 0.012).rotateZ(-0.6).translate(-0.02, 0.72, 0)]);
  G.line = new THREE.CylinderGeometry(0.004, 0.004, 1.5, 3).translate(0, -0.75, 0);
  G.float = sph(0.03, 5, 4);
  G.basket = merged([new THREE.CylinderGeometry(0.15, 0.11, 0.16, 8, 1, true).translate(0, -0.2, 0), new THREE.CylinderGeometry(0.11, 0.11, 0.01, 8).translate(0, -0.275, 0), new THREE.TorusGeometry(0.13, 0.012, 4, 8, Math.PI).translate(0, -0.12, 0)]);
  G.berries = merged([[-0.05, 0.02], [0.05, -0.02], [0, 0.06], [0.02, -0.07]].map(([x, z]) => sph(0.04, 5, 4).translate(x, -0.13, z)));
  G.lantern = merged([new THREE.BoxGeometry(0.1, 0.14, 0.1).translate(0, -0.14, 0), new THREE.ConeGeometry(0.085, 0.05, 4).translate(0, -0.045, 0)]);
  G.glow = new THREE.BoxGeometry(0.075, 0.1, 0.075).translate(0, -0.14, 0);
  G.flame = new THREE.ConeGeometry(0.06, 0.22, 5).translate(0, 0.72, 0);
  G.lute = merged([sph(0.13, 7, 5).scale(1, 1.25, 0.5), new THREE.BoxGeometry(0.04, 0.42, 0.03).translate(0, 0.34, 0)]);
  G.flowers = merged([[-0.03, 0], [0.03, 0.01], [0, -0.03]].map(([x, z]) => sph(0.03, 5, 4).translate(x, 0.2, z)));
  // what a back carries
  const log = (r, len) => new THREE.CylinderGeometry(r, r, len, 6).rotateZ(Math.PI / 2);
  G.wood = merged([log(0.06, 0.62).translate(0, 0.02, 0), log(0.055, 0.6).translate(0, 0.13, 0.01)]);
  G.rock = new THREE.IcosahedronGeometry(0.15, 0).scale(1.1, 0.85, 0.9);
  G.bundle = sph(0.15, 7, 5).scale(1.05, 0.9, 0.8);
  G.sheaf = merged([-0.05, 0, 0.05].map(x => new THREE.CylinderGeometry(0.02, 0.025, 0.72, 4).translate(x, 0.12, 0)));
  G.roll = new THREE.CylinderGeometry(0.075, 0.075, 0.4, 7).rotateZ(Math.PI / 2);
  G.bricks = merged([[-0.09, 0], [0.09, 0], [0, 0.1]].map(([x, y]) => new THREE.BoxGeometry(0.16, 0.09, 0.1).translate(x, y, 0)));
  G.bucket = merged([new THREE.CylinderGeometry(0.11, 0.085, 0.2, 8, 1, true).translate(0, -0.26, 0), new THREE.CylinderGeometry(0.085, 0.085, 0.01, 8).translate(0, -0.355, 0), new THREE.TorusGeometry(0.1, 0.008, 3, 8, Math.PI).translate(0, -0.16, 0)]);
  G.water = new THREE.CylinderGeometry(0.1, 0.1, 0.01, 8).translate(0, -0.19, 0);
  G.bar = new THREE.BoxGeometry(0.34, 0.05, 0.07);
  G.jar = merged([new THREE.CylinderGeometry(0.05, 0.06, 0.14, 6), new THREE.CylinderGeometry(0.03, 0.03, 0.04, 6).translate(0, 0.09, 0)]);
  G.pack = merged([new THREE.BoxGeometry(0.34, 0.46, 0.2).translate(0, 0, 0), new THREE.CylinderGeometry(0.075, 0.075, 0.4, 7).rotateZ(Math.PI / 2).translate(0, 0.3, 0)]);
  G.pot = sph(0.06, 6, 4).translate(0.2, -0.26, 0);
  return G;
}

/* -- how a figure holds itself: every angle of it, for one moment --------------------------------------------- */
const REST = () => ({y: 0, lean: 0, sway: 0, twist: 0, yaw: 0, nod: 0, hipL: 0, hipR: 0, outL: 0.03, outR: 0.03, kneeL: 0, kneeR: 0, shoL: 0, shoR: 0, armL: 0.07, armR: 0.07, elbL: 0.12, elbR: 0.12, tip: 0, roll: 0, flat: 0, lift: 0, toolTilt: 1.25, slide: 0});      // (slide: how far the leading hand has slid down the handle towards the other; flat: how far cloth sinks onto the legs of whoever lies down)
/* How high the hips are over what one stands on, so that the leg that reaches down furthest just does (metres; 0: standing straight). */
const onFeet = P => Math.max(...[[P.hipL, P.kneeL, P.outL], [P.hipR, P.kneeR, P.outR]].map(([h, k, o]) => (0.42 * Math.cos(h) + 0.40 * Math.cos(h - k)) * Math.cos(o))) - 0.82;
/* f: what the page knows of the moment (see sync); t: milliseconds; L: its look. */
export function poseOf(f, t, L) {
  const P = REST(), ph = (f.hue || 0) * 0.7, breath = Math.sin(t / 900 + ph), tool = f.tool || '', slope = clamp(f.slope || 0, -0.5, 0.5);
  if (f.pose === 'seat') {                                   // on a chair, a stool, a bench: the thighs level, the shins down to the floor (`seat`: how high the seat is, metres)
    const s = L.tall / 1.72 * (f.big || 1);
    P.y = ((f.seat || 0.45) + 0.08) / s - 0.87; P.hipL = P.hipR = 1.5; P.kneeL = 1.45; P.kneeR = 1.5; P.outL = P.outR = 0.06; P.lean = 0.06; P.nod = 0.05;
    P.shoL = P.shoR = 0.5 + 0.03 * breath; P.elbL = P.elbR = 0.85;
    if (f.hold === 'eat') { P.shoR = 0.9 + 0.25 * Math.max(0, Math.sin(t / 700 + ph)); P.elbR = 1.6; P.nod = 0.15; }
    else if (f.hold === 'loom' || f.hold === 'wheel') { const k = Math.sin(t / 380 + ph); P.shoL = 1.05 + 0.12 * k; P.shoR = 1.05 - 0.12 * k; P.elbL = P.elbR = 0.75; P.lean = 0.18; P.nod = 0.25; }
    else if (f.hold === 'fire') { P.shoL = P.shoR = 0.95; P.elbL = P.elbR = 0.55; P.armL = P.armR = 0.12; P.lean = 0.12; }      // the hands held out to the warmth
    if (f.speaking) { P.shoR = 0.8 + 0.2 * Math.sin(t / 230 + ph); P.elbR = 1.3; P.nod = 0.05 * Math.sin(t / 310); }
    return P;
  }
  if (f.pose === 'lie') {                                    // on the back; and out of doors two in three on their side, the knees drawn up and a hand under the head
    const how = f.blanket != null ? 0 : Math.floor(Math.abs((f.hue || 0) * 7.3)) % 3, [low, high] = how === 1 ? 'LR' : 'RL';
    P.tip = -Math.PI / 2; P.lift = 0.14; P.flat = 1; P.lean = 0.004 * breath;
    if (!how) { P.armL = P.armR = 0.2; P.kneeL = 0.1; P.kneeR = 0.25; P.hipR = 0.15; P.nod = -0.1; P.splay = 1.0; P.toe = 0.5; if (f.blanket != null) { P.kneeL = P.kneeR = 0.05; P.hipL = P.hipR = 0.03; P.armL = P.armR = 0.10; P.splay = 1.35; P.toe = -0.05; } return P; }
    P.roll = how === 1 ? 1.25 : -1.25; P.lift = 0.185; P.lean += 0.16; P.nod = 0.16;
    P['sho' + low] = 1.70; P['elb' + low] = 2.30; P['arm' + low] = 0.05; P['sho' + high] = 0.42; P['elb' + high] = 1.55; P['arm' + high] = -0.20;
    P['hip' + low] = 0.75; P['knee' + low] = 1.15; P['hip' + high] = 1.0; P['knee' + high] = 1.45;
    return P;
  }
  if (f.pose === 'swim') {
    const s = Math.sin(t / 420 + ph), c = Math.cos(t / 420 + ph);
    P.tip = 1.25; P.lift = 0; P.shoL = 2.6 + 0.5 * s; P.shoR = 2.6 - 0.5 * s; P.armL = 0.4 + 0.5 * Math.max(0, c); P.armR = 0.4 + 0.5 * Math.max(0, -c); P.elbL = P.elbR = 0.3; P.hipL = 0.25 * s; P.hipR = -0.25 * s; P.kneeL = 0.3 + 0.2 * s; P.kneeR = 0.3 - 0.2 * s; P.nod = -0.7;
    return P;
  }
  if (f.pose === 'sit') {
    // (on the ground: one knee drawn up and the other leg further out, both feet on the ground; who wears a skirt kneels, and sits on their heels)
    P.y = L.she ? -0.60 : -0.71; P.hipL = L.she ? 1.13 : 2.20; P.hipR = L.she ? 1.10 : 1.96; P.kneeL = L.she ? 2.58 : 1.76; P.kneeR = L.she ? 2.55 : 1.17; P.outL = L.she ? 0.06 : 0.16; P.outR = L.she ? 0.06 : 0.20; P.lean = L.she ? 0.05 : 0.10; P.shoL = L.she ? 0.16 : 0.55; P.shoR = L.she ? 0.13 : 0.5; P.elbL = L.she ? 0.60 : 0.9; P.elbR = L.she ? 0.66 : 1.0; P.nod = 0.08;
    if (tool === 'rod') { P.shoR = 1.05; P.elbR = 0.5; P.toolTilt = 0.9; }
    if (tool === 'lute') { P.shoL = 0.9; P.elbL = 1.5; P.shoR = 0.5; P.elbR = 1.75 + 0.18 * Math.sin(t / 110); P.armL = 0.25; }
    if (f.stars) { P.nod = -0.5; P.lean = -0.12; }
    if (f.whittle || f.flowers) { P.shoR = 0.75; P.elbR = 1.5 + 0.08 * Math.sin(t / 160); P.nod = 0.3; }
    if (f.speaking) { P.shoR = 0.8 + 0.2 * Math.sin(t / 230 + ph); P.elbR = 1.3; P.nod = 0.05 * Math.sin(t / 310); }
    return P;
  }
  if (f.pose === 'dance') {
    const s = Math.sin(t / 240 + ph), c = Math.cos(t / 240 + ph);
    P.y = Math.abs(s) * 0.07 - 0.02; P.hipL = 0.5 * Math.max(0, s); P.kneeL = 0.9 * Math.max(0, s); P.hipR = 0.5 * Math.max(0, -s); P.kneeR = 0.9 * Math.max(0, -s);
    P.shoL = 2.3 + 0.4 * c; P.shoR = 2.3 - 0.4 * c; P.armL = 0.5; P.armR = 0.5; P.elbL = 0.5 + 0.3 * s; P.elbR = 0.5 - 0.3 * s; P.twist = 0.25 * c; P.sway = 0.08 * s; P.nod = -0.1;
    return P;
  }
  if (f.skate) {                                             // on the ice: long glides from one foot to the other, the hands behind the back
    const s = Math.sin(t / 420 + ph), l = Math.max(0, s), r = Math.max(0, -s);
    P.lean = 0.38; P.hipL = 0.3 - 0.5 * l; P.hipR = 0.3 - 0.5 * r; P.kneeL = 0.5 + 0.25 * r; P.kneeR = 0.5 + 0.25 * l; P.outL = 0.05 + 0.32 * l; P.outR = 0.05 + 0.32 * r;
    P.y = onFeet(P); P.sway = 0.1 * s; P.shoL = P.shoR = -0.6; P.elbL = P.elbR = 0.95; P.armL = P.armR = -0.28; P.nod = -0.25;
    return P;
  }
  if (f.walking) {
    const run = !!f.run, p = f.stride * (run ? 1 : 2), A = (run ? 0.72 : 0.43) * (L.kid ? 1.1 : L.old ? 0.8 : 1), s = Math.sin(p), c = Math.cos(p), up = Math.max(0, slope), late = run ? 0.75 : 0, lift = q => (run ? 1.55 : 0.85) * Math.max(0, Math.cos(q - late)) + 0.1 + up * 0.5;      // (late: who runs brings the knee forward bent, and lands under themselves)
    const on = (run ? 0.24 : 0.10) + up * 0.5; P.hipL = A * s + on; P.hipR = -A * s + on; P.kneeL = lift(p); P.kneeR = lift(p + Math.PI);
    P.y = run ? onFeet(P) * 0.55 + 0.055 * (1 - Math.abs(c)) : onFeet(P) * 0.92; P.lean = (run ? 0.26 : 0.07) + slope * 0.55; P.twist = 0.1 * s; P.sway = 0.025 * c;
    P.shoL = -0.75 * A * s; P.shoR = 0.75 * A * s; P.elbL = (run ? 1.3 : 0.25) + 0.2 * Math.max(0, -s); P.elbR = (run ? 1.3 : 0.25) + 0.2 * Math.max(0, s);
    if (L.old) P.lean += 0.14;
    if (f.load === 'water') { P.shoL *= 0.2; P.elbL = 0.06; P.armL = 0.16; P.sway -= 0.07; }        // a bucket in the hand, and leaning a little against its weight
    else if (f.load) { P.lean += 0.1; P.shoL *= 0.3; P.shoR = 1.0; P.elbR = 1.9; }                  // a hand up at the strap of what is on the back
    if (tool === 'lantern' || tool === 'torch') { P.shoR = 1.25; P.elbR = 0.6; P.toolTilt = 0.5; }
    if (tool === 'crook') { P.shoR = 0.75 + 0.12 * s; P.elbR = 0.85; }
    return P;
  }
  // standing: at work with what the hand holds, talking, or just there; in the end the hips come down as far as the legs are bent
  const down = () => { P.y = onFeet(P) + 0.004 * breath; return P; };
  P.y = 0.004 * breath; P.sway = 0.012 * Math.sin(t / 1700 + ph); P.hipL = 0.03; P.hipR = -0.02; P.shoL = 0.03 * breath; P.shoR = -0.03 * breath;
  if (L.old) { P.lean = 0.16; P.nod = -0.08; P.kneeL = P.kneeR = 0.12; P.hipL = P.hipR = 0.1; }
  const sw = Math.sin(t / 150 + (f.hue || 0)), hit = Math.max(0, sw), back = Math.max(0, -sw);      // the same beat the sound of work keeps
  if (tool === 'axe' || tool === 'pick' || tool === 'hoe' || tool === 'stake') {                      // both hands on the handle: up over the shoulder, and down
    const reach = tool === 'hoe' ? 0.7 : 1;
    P.shoR = 0.9 + 1.5 * back * reach - 0.2 * hit; P.shoL = 0.8 + 1.3 * back * reach - 0.1 * hit; P.armR = -0.12; P.armL = -0.3; P.elbR = 0.9 - 0.5 * hit; P.elbL = 1.25 - 0.5 * hit;
    P.lean = 0.14 + 0.3 * hit - 0.12 * back; P.kneeL = P.kneeR = 0.22 + 0.15 * hit; P.hipL = 0.3 + 0.15 * hit; P.hipR = -0.1; P.y = -0.03 - 0.03 * hit; P.twist = -0.2 * back; P.nod = 0.15;
    P.toolTilt = (tool === 'hoe' ? 2.25 : tool === 'pick' ? 2.05 : 1.86) - (tool === 'hoe' ? 0.65 : tool === 'pick' ? 0.45 : 0.26) * back + (tool === 'pick' ? 0.70 : 0.60) * hit; P.slide = 0.70 * hit;      // (0.9.1: the head behind the back, over, and down before the feet)
  } else if (tool === 'hammer') { P.shoR = 0.8 + 1.1 * back; P.elbR = 1.2 - 0.6 * hit; P.lean = 0.12 + 0.12 * hit; P.shoL = 0.4; P.elbL = 0.9; P.nod = 0.2; P.toolTilt = 2.18 - 0.68 * back + 0.58 * hit; }
  else if (tool === 'basket') { const down = 0.5 + 0.5 * Math.sin(t / 700 + ph); P.lean = 0.3 + 0.55 * down; P.kneeL = P.kneeR = 0.25 + 0.5 * down; P.hipL = P.hipR = 0.2 + 0.45 * down; P.y = -0.05 - 0.14 * down; P.shoL = 0.9 + 0.5 * down; P.elbL = 0.4; P.shoR = 0.3; P.elbR = 0.5; P.nod = 0.25; P.toolTilt = 0; }
  else if (tool === 'rod') { P.shoR = 1.0 + 0.03 * breath; P.elbR = 0.55; P.shoL = 0.5; P.elbL = 1.2; P.lean = 0.05; P.toolTilt = 0.85; }
  else if (tool === 'lantern') { P.shoR = 1.25; P.elbR = 0.6; P.yaw = 0.3 * Math.sin(t / 1400 + ph); }
  else if (tool === 'torch') { P.shoR = 1.5; P.elbR = 0.4; P.toolTilt = 0.4; }
  else if (tool === 'crook') { P.shoR = 0.75; P.elbR = 0.85; }
  else if (tool === 'lute') { P.shoL = 0.9; P.elbL = 1.5; P.armL = 0.25; P.shoR = 0.5; P.elbR = 1.75 + 0.18 * Math.sin(t / 110); P.sway = 0.05 * Math.sin(t / 500); }
  else if (f.speaking) { P.shoR = 0.7 + 0.25 * Math.sin(t / 230 + ph); P.elbR = 1.35 + 0.2 * Math.sin(t / 170); P.armR = 0.2; P.nod = 0.06 * Math.sin(t / 300); P.shoL = 0.15; P.elbL = 0.5; }
  else if (f.mourn) { P.nod = 0.42; P.lean = 0.1; P.shoL = P.shoR = 0.42; P.elbL = P.elbR = 1.25; P.armL = P.armR = -0.22; }
  else if (f.cold) { P.shoL = P.shoR = 0.5; P.elbL = P.elbR = 2.0; P.armL = P.armR = -0.3; P.lean = 0.12; P.sway = 0.02 * Math.sin(t / 40); }
  else if (f.ledge) { P.shoR = 2.4; P.elbR = 0.7; P.armR = 0.3; P.nod = -0.2; }                           // up on a ledge, a hand over the eyes
  return down();
}

/* The face of a moment, painted into one square of the sheet all faces share. */
function paintFace(g, x0, y0, s, L, mood, o) {
  const F = FACE[mood] || FACE.content, k = s / 64, X = x => x0 + x * k, Y = y => y0 + y * k, ink = L.skin[0] < 170 ? '#1c1512' : '#2a2018';
  g.clearRect(x0, y0, s, s);
  g.lineCap = 'round';
  const brow = L.old ? '#b9b6ae' : `rgb(${L.hair.map(v => Math.round(v * 0.75)).join()})`;
  for (const side of [-1, 1]) {
    const ex = 32 + side * 11.5, ey = 25, big = L.kid ? 1.15 : 1;
    if (o.asleep || F.eyes === 'happy') { g.strokeStyle = ink; g.lineWidth = 2.2 * k; g.beginPath(); if (F.eyes === 'happy' && !o.asleep) g.arc(X(ex), Y(ey + 2), 4.2 * k, Math.PI * 1.15, Math.PI * 1.85); else { g.moveTo(X(ex - 4), Y(ey + 1)); g.lineTo(X(ex + 4), Y(ey + 1)); } g.stroke(); }
    else {
      g.fillStyle = '#fbf8f2'; g.beginPath(); g.ellipse(X(ex), Y(ey), 5 * k * big, (L.eyes === 1 ? 5 : 4.2) * k * big, 0, 0, 7); g.fill();
      g.fillStyle = ['#3a2a1e', '#2f4a6a', '#3e5a36'][L.n % 3]; g.beginPath(); g.arc(X(ex + 0.6 * side), Y(ey + 0.4), 2.9 * k * big, 0, 7); g.fill();
      g.fillStyle = '#14100e'; g.beginPath(); g.arc(X(ex + 0.6 * side), Y(ey + 0.4), 1.5 * k * big, 0, 7); g.fill();
      const lid = Math.max(F.lids || 0, L.eyes === 2 ? 0.3 : 0, o.ill ? 0.4 : 0);
      if (lid) { g.fillStyle = `rgb(${L.skin.map(v => Math.round(v * 0.93)).join()})`; g.fillRect(X(ex - 6), Y(ey - 6), 12 * k, 10 * lid * k + 1); }
      g.strokeStyle = ink; g.lineWidth = 1.3 * k; g.beginPath(); g.ellipse(X(ex), Y(ey), 5 * k * big, (L.eyes === 1 ? 5 : 4.2) * k * big, 0, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
    }
    g.strokeStyle = brow; g.lineWidth = 2.4 * k; g.beginPath();
    const tilt = F.brows ? (F.brows < 0 ? -2.6 : 2.2) : 0;
    g.moveTo(X(ex - 5 * side), Y(17 - tilt * (side > 0 ? -1 : 1) * side)); g.lineTo(X(ex + 5 * side), Y(17 + tilt * (side > 0 ? -1 : 1) * side)); g.stroke();
    if (F.blush && !o.asleep) { g.fillStyle = 'rgba(232,110,110,.42)'; g.beginPath(); g.ellipse(X(32 + side * 16), Y(37), 5 * k, 3.4 * k, 0, 0, 7); g.fill(); }
  }
  g.strokeStyle = `rgba(${L.skin.map(v => Math.round(v * 0.72)).join()},.9)`; g.lineWidth = 1.6 * k; g.beginPath(); g.moveTo(X(32), Y(29)); g.lineTo(X(30.5), Y(36)); g.lineTo(X(33.5), Y(36.5)); g.stroke();      // the nose
  g.strokeStyle = '#7a3a34'; g.fillStyle = '#6a2c2a'; g.lineWidth = 2 * k; g.beginPath();
  const m = o.asleep ? 'flat' : o.open ? 'open' : F.m, my = 46;
  if (m === 'smile') { g.arc(X(32), Y(my - 3), 6 * k, 0.18 * Math.PI, 0.82 * Math.PI); g.stroke(); }
  else if (m === 'grin') { g.arc(X(32), Y(my - 4), 7 * k, 0.08 * Math.PI, 0.92 * Math.PI); g.closePath(); g.fill(); }
  else if (m === 'open') { g.ellipse(X(32), Y(my), 4.6 * k, 3.8 * k, 0, 0, 7); g.fill(); }
  else if (m === 'o') { g.ellipse(X(32), Y(my), 2.6 * k, 3 * k, 0, 0, 7); g.fill(); }
  else if (m === 'frown') { g.arc(X(32), Y(my + 5), 6 * k, 1.2 * Math.PI, 1.8 * Math.PI); g.stroke(); }
  else { g.moveTo(X(27.5), Y(my)); g.lineTo(X(36.5), Y(my)); g.stroke(); }
  if (F.tear && !o.asleep) { g.fillStyle = 'rgba(120,180,240,.9)'; g.beginPath(); g.ellipse(X(18), Y(33), 1.8 * k, 3 * k, 0, 0, 7); g.fill(); }
}

/* The same for the modelled heads of the full picture (body.js): what is painted here lies on the eyes, brows and lips that
   are shaped there. Measured as the head is, in metres from where the neck ends; one square is 15 centimetres wide and 16 high. */
function paintLooks(g, x0, y0, s, L, mood, o) {
  const F = FACE[mood] || FACE.content, U = s / 0.15, V = s / 0.16, X = x => x0 + (x + 0.075) * U, Y = y => y0 + s - (y + 0.025) * V, rgb = (c, a = 1) => `rgba(${c.map(v => Math.round(clamp(v, 0, 255))).join()},${a})`, mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  g.save(); g.beginPath(); g.rect(x0, y0, s, s); g.clip(); g.clearRect(x0, y0, s, s); g.lineCap = g.lineJoin = 'round';
  const dark = mix(L.skin, [40, 18, 14], 0.62), line = [34, 22, 18], n = L.n, browC = L.old ? [176, 172, 164] : mix(L.hair, [30, 22, 18], 0.35), blot = (x, y, r, c, a, sq = 1) => { const q = g.createRadialGradient(X(x), Y(y) / 1, 0, X(x), Y(y), r * U); q.addColorStop(0, rgb(c, a)); q.addColorStop(1, rgb(c, 0)); g.save(); g.translate(0, Y(y) * (1 - sq)); g.scale(1, sq); g.fillStyle = q; g.fillRect(x0, y0 - s, s, 3 * s); g.restore(); };
  const stroke = (pts, w, c) => { g.strokeStyle = c; g.lineWidth = w * U; g.beginPath(); g.moveTo(X(pts[0][0]), Y(pts[0][1])); if (pts.length === 3) g.quadraticCurveTo(X(pts[1][0]), Y(pts[1][1]), X(pts[2][0]), Y(pts[2][1])); else for (const [x, y] of pts.slice(1)) g.lineTo(X(x), Y(y)); g.stroke(); };
  if (!L.she && !L.kid && !L.beard && (n >>> 23) % 3 === 0) { blot(0, 0.006, 0.036, browC, 0.24, 0.8); blot(0.032, 0.016, 0.022, browC, 0.18); blot(-0.032, 0.016, 0.022, browC, 0.18); blot(0, 0.041, 0.018, browC, 0.16, 0.4); }      // (not shaved since yesterday)
  if ((n >>> 21) % 6 === 0 && !L.old) for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.034 * Math.sqrt((i + 0.5) / 26), x = Math.cos(a) * r * 1.15, y = 0.066 + Math.sin(a) * r * 0.42; g.fillStyle = rgb(mix(L.skin, [130, 70, 40], 0.45), 0.42); g.beginPath(); g.arc(X(x), Y(y), (0.0007 + 0.0005 * ((i * 7) % 3)) * U, 0, 7); g.fill(); }      // freckles
  if (F.blush && !o.asleep) for (const k of [-1, 1]) blot(k * 0.041, 0.058, 0.018, [222, 82, 78], 0.34);
  if (o.ill && !o.asleep) for (const k of [-1, 1]) blot(k * 0.0315, 0.082, 0.014, [110, 90, 130], 0.35, 0.6);
  // the lines a life draws: round the eyes, across the forehead, from the nose down to the mouth
  const worn = L.old ? 0.36 : L.kid || L.she ? 0 : 0.05 + 0.03 * ((n >>> 4) % 3);
  if (worn) for (const k of [-1, 1]) { stroke([[k * 0.0150, 0.0510], [k * 0.0225, 0.0440], [k * 0.0280, 0.0330]], 0.0013, rgb(dark, worn)); if (L.old) { for (const d of [-0.004, 0.0005, 0.005]) stroke([[k * 0.0480, 0.0930 + d * 0.5], [k * 0.0530, 0.0930 + d], [k * 0.0570, 0.0930 + d * 1.7]], 0.0009, rgb(dark, 0.36)); stroke([[k * 0.022, 0.0800], [k * 0.031, 0.0775], [k * 0.040, 0.0805]], 0.0010, rgb(dark, 0.30)); } }
  if (L.old) for (const y of [0.1260, 0.1335, 0.1405]) stroke([[-0.030, y - 0.001], [0, y + 0.002], [0.030, y - 0.001]], 0.0009, rgb(dark, 0.30));
  else if (F.brows) stroke([[-0.020, 0.1270], [0, 0.1285 + 0.002 * F.brows], [0.020, 0.1270]], 0.0009, rgb(dark, 0.20));
  // the eyes
  const big = (L.kid ? 1.14 : L.she ? 1.06 : 0.98) * (L.eyes === 1 ? 1.06 : 1), iris = [[92, 62, 40], [70, 104, 138], [84, 110, 70], [122, 92, 52]][n % 4], happy = F.eyes === 'happy' && !o.asleep, lids = o.asleep ? 1 : Math.max(F.lids || 0, L.eyes === 2 ? 0.16 : 0, o.ill ? 0.35 : 0, happy ? 0.30 : 0);
  for (const k of [-1, 1]) {
    const cx = 0.0308, cy = 0.0932, hw = 0.0143 * big, up = (0.0076 * big) * (1 - lids * 0.9), low = 0.0053 * big * (happy ? 0.45 : 1), P = (dx, dy) => [X(k * (cx + dx)), Y(cy + dy)], almond = (u, d) => { g.beginPath(); g.moveTo(...P(-hw, -0.0010)); g.bezierCurveTo(...P(-hw * 0.45, u * 1.32), ...P(hw * 0.5, u * 1.30), ...P(hw, 0.0008)); g.bezierCurveTo(...P(hw * 0.5, -d * 1.22), ...P(-hw * 0.45, -d * 1.15), ...P(-hw, -0.0010)); g.closePath(); };
    blot(k * cx, 0.0990, 0.0155, mix(L.skin, [70, 34, 30], 0.5), 0.26, 0.62);                       // (the hollow it lies in)
    if (o.asleep) {
      const y = -0.0016, bow = -0.0052;
      g.strokeStyle = rgb(line, 0.92); g.lineWidth = 0.0019 * U; g.beginPath(); g.moveTo(...P(-hw, y - bow * 0.35)); g.quadraticCurveTo(...P(0, y + bow), ...P(hw, y - bow * 0.35)); g.stroke();
    } else {
      almond(up, low); g.fillStyle = '#f1ece4'; g.fill(); g.save(); g.clip();
      const ix = 0.0004, iy = 0.0004, r = 0.0066 * big, ring = g.createRadialGradient(...P(ix, iy), 0, ...P(ix, iy), r * U); ring.addColorStop(0, rgb(mix(iris, [0, 0, 0], 0.35))); ring.addColorStop(0.45, rgb(mix(iris, [255, 230, 190], 0.18))); ring.addColorStop(0.82, rgb(iris)); ring.addColorStop(1, rgb(mix(iris, [0, 0, 0], 0.62)));
      g.fillStyle = ring; g.beginPath(); g.arc(...P(ix, iy), r * U, 0, 7); g.fill(); g.fillStyle = '#0d0a09'; g.beginPath(); g.arc(...P(ix, iy), 0.0029 * big * U, 0, 7); g.fill();
      const shade = g.createLinearGradient(0, Y(cy + up), 0, Y(cy + up - 0.0062)); shade.addColorStop(0, 'rgba(30,18,16,.62)'); shade.addColorStop(1, 'rgba(30,18,16,0)'); g.fillStyle = shade; g.fillRect(x0, y0, s, s);      // (the lid's shadow on it)
      g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.arc(X(k * cx + 0.0022), Y(cy + 0.0026), 0.00125 * U, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(X(k * cx - 0.0020), Y(cy - 0.0026), 0.0010 * U, 0, 7); g.fill();
      g.restore();
      g.strokeStyle = rgb(line, 0.95); g.lineWidth = (L.she ? 0.0021 : 0.0016) * U; g.beginPath(); g.moveTo(...P(-hw, -0.0010)); g.bezierCurveTo(...P(-hw * 0.45, up * 1.32), ...P(hw * 0.5, up * 1.30), ...P(hw * (L.she ? 1.10 : 1.02), L.she ? 0.0022 : 0.0008)); g.stroke();
      g.strokeStyle = rgb(dark, 0.55); g.lineWidth = 0.0008 * U; g.beginPath(); g.moveTo(...P(-hw * 0.8, -0.0020)); g.quadraticCurveTo(...P(0, -low * 1.25), ...P(hw, 0.0004)); g.stroke();
      g.strokeStyle = rgb(dark, 0.42); g.lineWidth = 0.0009 * U; g.beginPath(); g.moveTo(...P(-hw * 0.82, up * 0.55 + 0.0030)); g.quadraticCurveTo(...P(0, up + 0.0058), ...P(hw * 1.02, up * 0.4 + 0.0034)); g.stroke();      // (the fold over the lid)
    }
    // the brow: hair by hair, thick by the nose and thin at its end; raised or drawn together by the mood
    const t = F.brows || 0, inY = 0.1120 + 0.0042 * Math.max(0, t) + 0.0045 * Math.min(0, t), outY = 0.1128 - 0.0022 * Math.max(0, t) + 0.0022 * Math.max(0, -t), rise = 0.0052 * (L.she ? 1.2 : 0.8), thick = (L.she ? 0.0030 : 0.0042) * (L.kid ? 0.75 : 1) * (L.old ? 1.2 : 1), inX = 0.0170 + 0.0022 * Math.min(0, t);
    for (let i = 0; i <= 26; i++) { const f = i / 26, x = inX + (0.0490 - inX) * f, y = inY + (outY - inY) * f + rise * Math.sin(Math.PI * Math.min(1, f * 0.62 + 0.18)) - rise * 0.55, h = thick * (1 - 0.72 * f * f); g.strokeStyle = rgb(browC, 0.62); g.lineWidth = 0.0011 * U; g.beginPath(); g.moveTo(X(k * x), Y(y - h * 0.55)); g.lineTo(X(k * (x + 0.0022)), Y(y + h * 0.5)); g.stroke(); }
    if (F.tear && !o.asleep) { g.fillStyle = 'rgba(190,224,250,.85)'; g.beginPath(); g.ellipse(X(k * 0.034), Y(0.0730), 0.0016 * U, 0.0036 * V, 0, 0, 7); g.fill(); stroke([[k * 0.0335, 0.0850], [k * 0.0338, 0.0770]], 0.0010, 'rgba(200,228,250,.45)'); }
    g.fillStyle = rgb(dark, 0.60); g.beginPath(); g.ellipse(X(k * 0.0054), Y(0.0482), (L.she || L.kid ? 0.0023 : 0.0027) * U, 0.0012 * V, k * -0.3, 0, 7); g.fill();      // the nostrils
  }
  // the mouth
  const m = o.asleep ? 'flat' : o.open ? 'open' : F.m, up = {smile: 0.0036, grin: 0.0052, frown: -0.0044, flat: -0.0004, open: 0.0016, o: 0}[m] || 0, lipC = mix(L.skin, L.she ? [176, 58, 62] : [150, 74, 66], L.she ? 0.50 : 0.34), my = 0.0262, w = (m === 'o' ? 0.0130 : m === 'grin' ? 0.0245 : m === 'smile' ? 0.0232 : 0.0216) * (L.kid ? 0.86 : 1);
  const gape = m === 'open' ? (o.open && F.m !== 'open' ? 0.0052 : 0.0070) : m === 'o' ? 0.0052 : m === 'grin' ? 0.0034 : 0, curve = (y, bow) => { g.moveTo(X(-w), Y(my + up)); g.bezierCurveTo(X(-w * 0.45), Y(y + bow), X(w * 0.45), Y(y + bow), X(w), Y(my + up)); };
  g.fillStyle = rgb(lipC, 0.80);
  g.beginPath(); g.moveTo(X(-w), Y(my + up)); g.quadraticCurveTo(X(-w * 0.5), Y(my + 0.0062 + gape * 0.6), X(-0.0045), Y(my + 0.0076 + gape * 0.7)); g.lineTo(X(0), Y(my + 0.0066 + gape * 0.7)); g.lineTo(X(0.0045), Y(my + 0.0076 + gape * 0.7)); g.quadraticCurveTo(X(w * 0.5), Y(my + 0.0062 + gape * 0.6), X(w), Y(my + up)); g.quadraticCurveTo(X(0), Y(my - 0.0008), X(-w), Y(my + up)); g.fill();
  g.fillStyle = rgb(mix(lipC, [255, 226, 214], 0.16), 0.80); g.beginPath(); g.moveTo(X(-w * 0.94), Y(my + up * 0.9)); g.bezierCurveTo(X(-w * 0.45), Y(my - 0.0105 - gape), X(w * 0.45), Y(my - 0.0105 - gape), X(w * 0.94), Y(my + up * 0.9)); g.quadraticCurveTo(X(0), Y(my - 0.0012 - up * 0.4), X(-w * 0.94), Y(my + up * 0.9)); g.fill();
  if (gape) {
    g.save(); g.beginPath(); g.moveTo(X(-w * 0.86), Y(my + up * 0.86)); g.bezierCurveTo(X(-w * 0.4), Y(my + gape * 0.95), X(w * 0.4), Y(my + gape * 0.95), X(w * 0.86), Y(my + up * 0.86)); g.bezierCurveTo(X(w * 0.42), Y(my - gape * 1.35), X(-w * 0.42), Y(my - gape * 1.35), X(-w * 0.86), Y(my + up * 0.86)); g.closePath();
    g.fillStyle = '#3a1414'; g.fill(); g.clip(); if (m !== 'o') { g.fillStyle = '#efe7da'; g.fillRect(X(-w), Y(my + gape), 2 * w * U, (m === 'grin' ? gape * 1.25 : gape * 0.62) * V); } g.fillStyle = 'rgba(190,84,80,.85)'; g.beginPath(); g.ellipse(X(0), Y(my - gape * 1.15), w * 0.5 * U, gape * 0.55 * V, 0, 0, 7); g.fill(); g.restore();
  } else { g.strokeStyle = rgb(mix(dark, [70, 16, 16], 0.4), 0.85); g.lineWidth = 0.0014 * U; g.beginPath(); curve(my, m === 'frown' ? 0.0018 : -up * 0.9); g.stroke(); }
  if (up > 0.002) for (const k of [-1, 1]) stroke([[k * (w + 0.0012), my + up + 0.0016], [k * (w + 0.0024), my + up], [k * (w + 0.0014), my + up - 0.0018]], 0.0009, rgb(dark, 0.36));
  g.restore();
}

export function makePeople(land, W, o = {}) {
  const {T} = land, group = new THREE.Group(); group.name = 'people';
  const G = shapes(!!o.low), fine = !o.low, MOST = o.few ? 2 : 96, CELL = o.few ? 256 : fine ? 128 : 64, COLS = o.few ? 2 : 16, ROWS = o.few ? 1 : 12;       // (ninety-six people at the most, two squares of the sheet each; `few`: one figure, for a portrait)
  const mat = lit(new THREE.MeshLambertMaterial({color: 0xffffff})), both = lit(new THREE.MeshLambertMaterial({color: 0xffffff, side: THREE.DoubleSide})), bright = new THREE.MeshBasicMaterial({color: 0xffffff});
  // every face on one sheet: two squares each (the mouth shut, and open for when they speak)
  const sheet = document.createElement('canvas'); sheet.width = COLS * CELL; sheet.height = ROWS * CELL;
  const pen = sheet.getContext('2d'), faces = new THREE.CanvasTexture(sheet); faces.colorSpace = THREE.SRGBColorSpace; faces.anisotropy = 4;
  const faceMat = new THREE.MeshLambertMaterial({map: faces, alphaTest: 0.35, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2});
  faceMat.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aCell;').replace('#include <uv_vertex>', `#include <uv_vertex>\n vMapUv = (uv * vec2(${(1 / COLS).toFixed(6)}, ${(1 / ROWS).toFixed(6)})) + aCell;`);
    lamplit(sh);
  };
  const gear = fine ? makeGear() : {}, gearMat = fine ? lit(new THREE.MeshLambertMaterial({vertexColors: true})) : null;      // (what is held and carried: gear.js)
  for (const k in gear) { G[k].dispose(); G[k] = gear[k]; }
  const inst = (geo, m, cap = MOST, shadow = true) => { const x = new THREE.InstancedMesh(geo, m, o.few ? Math.min(cap, 4) : cap); x.count = 0; x.castShadow = shadow; group.add(small(x)); return x; };
  const I = {};
  for (const k of ['torso', 'hips', 'neck', 'head', 'hairShort', 'hairBob', 'hairLong', 'hairBun', 'hairTail', 'hairBald', 'beard', 'hat', 'band', 'scarf', 'apron', 'wreath', 'wood', 'rock', 'bundle', 'sheaf', 'roll', 'bricks', 'bar', 'jar', 'pack', 'pot', 'lute', 'flowers', 'berries', 'water', 'float', 'blanket']) I[k] = inst(G[k], gear[k] ? gearMat : mat, k.startsWith('hair') || ['torso', 'hips', 'neck', 'head'].includes(k) ? MOST : 48);
  for (const k of ['armU', 'armL', 'hand', 'legU', 'legL', 'foot']) I[k] = inst(G[k], mat, MOST * 2);
  for (const k of ['skirt', 'hem', 'cloak', 'belt', 'basket', 'bucket']) I[k] = inst(G[k], gear[k] ? gearMat : both, MOST);
  for (const k of ['stick', 'axe', 'pick', 'hammer', 'hoe', 'fork', 'line', 'lantern']) I[k] = inst(G[k], gear[k] ? gearMat : mat, 64);
  for (const k of ['glow', 'flame']) I[k] = inst(G[k], bright, 32, false);
  const face = inst(G.face, faceMat, MOST, false), cells = new Float32Array(MOST * 2);
  G.face.setAttribute('aCell', new THREE.InstancedBufferAttribute(cells, 2));
  let reach = Infinity;                                       // (in a crowd the CROWD nearest are made in full; how near that is, metres)
  const bodies = fine ? makeBodies(group, {most: MOST, faces, cell: [1 / COLS, 1 / ROWS]}) : null, torches = []; if (bodies) bodies.now = !!o.few;      // (torches: where they burn just now: fire.js)
  const counts = {people: 0, parts: 0, faces: 0, tools: 0, loads: 0, hats: 0, cloaks: 0};
  const known = new Map();       // id -> {look, sig, cell, mood}
  let nextCell = 0; const free = [];

  // -- the joints of one figure, worked out anew for each
  const M = () => new THREE.Matrix4(), J = {root: M(), pelvis: M(), torso: M(), head: M(), shoL: M(), shoR: M(), elbL: M(), elbR: M(), hanL: M(), hanR: M(), hipL: M(), hipR: M(), kneL: M(), kneR: M(), ankL: M(), ankR: M(), skirt: M(), cloak: M(), tmp: M(), tmp2: M()};
  const T_ = M(), R_ = M(), S_ = M(), c3 = new THREE.Color(), v3 = new THREE.Vector3();
  const mv = (m, x, y, z) => m.multiply(T_.makeTranslation(x, y, z)), rx = (m, a) => (a ? m.multiply(R_.makeRotationX(a)) : m), ry = (m, a) => (a ? m.multiply(R_.makeRotationY(a)) : m), rz = (m, a) => (a ? m.multiply(R_.makeRotationZ(a)) : m);
  const sc = (m, x, y, z) => m.multiply(S_.makeScale(x, y, z));
  const put = (mesh, m, col, sx = 1, sy = 1, sz = 1) => {
    if (mesh.count >= mesh.instanceMatrix.count) return;
    J.tmp.copy(m); if (sx !== 1 || sy !== 1 || sz !== 1) sc(J.tmp, sx, sy, sz);
    mesh.setMatrixAt(mesh.count, J.tmp);
    const l = lin(col); mesh.setColorAt(mesh.count, c3.setRGB(l[0], l[1], l[2])); mesh.count++; counts.parts++;
  };
  const luteAt = m => { m.copy(J.torso); mv(m, -0.02, 0.2, 0.19); return rz(m, -0.9); };
  /* An arm that reaches for something: shoulder, elbow and hand of one side (1: the left, -1: the right) set anew, so
     that the hand closes round the place `to`, on a handle that runs along `way` (both in the world); s: its size. */
  const V3 = () => new THREE.Vector3(), g_ = Array.from({length: 14}, V3), [S0, E0, W0, D0, N0, U0, F0, Xu, Yu, Zu, Xf, Yf, Zf, Q0] = g_, to0 = V3(), way0 = V3(), hx = V3(), hy = V3(), hz = V3();
  function grasp(side, to, way, s) {
    const sho = side > 0 ? J.shoL : J.shoR, elb = side > 0 ? J.elbL : J.elbR, han = side > 0 ? J.hanL : J.hanR, A = 0.27 * s, B = 0.24 * s;
    S0.setFromMatrixPosition(sho); W0.copy(to);
    for (let i = 0; i < 3; i++) {
      D0.copy(W0).sub(S0); const d = Math.min((A + B) * 0.995, Math.max(0.14 * s, D0.length())); D0.normalize();
      // the elbow: below the line from the shoulder to the hand, and a little out from the body
      N0.setFromMatrixColumn(J.torso, 0).normalize().multiplyScalar(0.55 * side).addScaledVector(Q0.setFromMatrixColumn(J.torso, 1).normalize(), -0.80).addScaledVector(Q0.setFromMatrixColumn(J.torso, 2).normalize(), -0.30);
      N0.addScaledVector(D0, -N0.dot(D0)).normalize();
      const near = (A * A + d * d - B * B) / (2 * d), high = Math.sqrt(Math.max(0, A * A - near * near));
      E0.copy(S0).addScaledVector(D0, near).addScaledVector(N0, high); Q0.copy(S0).addScaledVector(D0, d);
      U0.copy(E0).sub(S0).normalize(); F0.copy(Q0).sub(E0).normalize();
      Yu.copy(U0).negate(); Zu.copy(F0).addScaledVector(U0, -F0.dot(U0)); if (Zu.lengthSq() < 1e-6) Zu.setFromMatrixColumn(J.torso, 2); Zu.normalize(); Xu.crossVectors(Yu, Zu).normalize(); Zu.crossVectors(Xu, Yu);
      Yf.copy(F0).negate(); Xf.copy(Xu); Zf.crossVectors(Xf, Yf).normalize();
      hy.copy(Yf); hz.copy(way).addScaledVector(hy, -way.dot(hy)); if (hz.lengthSq() < 0.02) hz.copy(Zf); hz.normalize(); if (hz.dot(Zf) < 0) hz.negate(); hx.crossVectors(hy, hz);
      const W1 = Q0; if (i < 2) W0.copy(to).addScaledVector(hx, -side * GRIP[0] * s).addScaledVector(hy, -GRIP[1] * s).addScaledVector(hz, -GRIP[2] * s); else W0.copy(W1);
    }
    const set = (m, x, y, z, p) => m.makeBasis(Q0.copy(x).multiplyScalar(s), D0.copy(y).multiplyScalar(s), N0.copy(z).multiplyScalar(s)).setPosition(p);
    set(sho, Xu, Yu, Zu, S0); set(elb, Xf, Yf, Zf, E0); set(han, hx, hy, hz, W0);
  }
  function figure(f, L, t, env) {
    const P = poseOf(f, t, L), s = L.tall / 1.72 * (f.big || 1), w = L.wide, kid = L.kid ? 1.22 : 1, hipY = 0.87, X0 = f.x * T, Z0 = f.y * T;
    const lvl = land.water(f.x, f.y)[0], g = land.ground(f.x, f.y), swim = f.pose === 'swim', deck = !swim && land.deckAt ? land.deckAt(f.x, f.y) : null;
    const wet = !Number.isNaN(lvl) && lvl > g + 0.25 && !(deck != null && deck > lvl + 0.05);      // (on a bridge or on the stones of a paved ford nobody stands in the water)
    let y = (f.base != null ? f.base : wet ? (swim ? lvl - 0.22 * s : Math.max(g, lvl - 0.8 * s)) : deck != null && deck > g ? deck : g) + (f.up || 0) + P.lift * s;      // (base: a floor, a bed: inside a house)
    J.root.makeTranslation(X0, y, Z0); ry(J.root, f.head); if (P.tip) rx(J.root, P.tip); if (P.roll) ry(J.root, P.roll); sc(J.root, s, s, s);
    // the middle of the body, and what hangs from it
    J.pelvis.copy(J.root); mv(J.pelvis, 0, hipY + P.y, 0); ry(J.pelvis, P.twist * 0.4);
    J.torso.copy(J.pelvis); mv(J.torso, 0, 0.1, 0); rx(J.torso, P.lean); rz(J.torso, P.sway); ry(J.torso, P.twist);
    J.head.copy(J.torso); mv(J.head, 0, 0.505, 0); ry(J.head, P.yaw); rx(J.head, P.nod - P.lean * 0.5);
    const plain = !bodies;          // (put together from parts: the lighter picture)
    const dress = L.she, long = dress ? (L.kid ? 0.5 : 0.66) : 0.26, sleeve = L.sleeves || env.cold ? L.tunic : L.skin;
    const far = !!env.far;          // (the lighter picture, seen from a way off: a figure of a few parts; nobody could tell its hands from that far)
    if (plain) { put(I.torso, J.torso, L.tunic, w, 1, w * (L.she ? 0.98 : 1.04)); put(I.hips, J.pelvis, dress ? L.skirt : L.legs, w, 1, w); }
    J.tmp2.copy(J.pelvis); mv(J.tmp2, 0, 0.1, 0); rx(J.tmp2, -(lap(P.hipL) + lap(P.hipR)) * 0.43);      // (a skirt goes with the legs: forward over the knees of whoever sits)
    J.skirt.copy(J.tmp2); J.cloak.copy(J.torso); mv(J.cloak, 0, 0.44, -0.01); rx(J.cloak, -P.lean * 0.9 + (f.walking ? (f.run ? 0.30 : 0.14) : 0));
    if (L.hat) counts.hats++; if (L.cloak) counts.cloaks++;
    if (plain) {
    if (dress) put(I.skirt, J.tmp2, L.skirt, w, long, w * (1 + 0.35 * Math.abs(P.hipL - P.hipR))); else put(I.hem, J.tmp2, shade(L.tunic, 0.86), w, long, w * (1 + 0.2 * Math.abs(P.hipL - P.hipR)));
    if (L.belt && !far) put(I.belt, J.tmp2, [70, 52, 40], w * 1.02, 1, w * 1.02);
    if (L.apron) put(I.apron, J.tmp2, L.apron, w, dress ? 1 : 0.8, w);
    if (!far) { J.tmp2.copy(J.torso); mv(J.tmp2, 0, 0.44, 0); put(I.neck, J.tmp2, L.skin); }
    put(I.head, J.head, L.skin, kid, kid, kid);
    const hair = {short: I.hairShort, bob: I.hairBob, long: I.hairLong, bun: I.hairBun, tail: I.hairTail, bald: I.hairBald}[L.style] || I.hairShort;
    put(hair, J.head, L.hair, kid, kid, kid);
    if (L.beard && !far) put(I.beard, J.head, L.hair, kid, kid, kid);
    if (L.hat) { put(I.hat, J.head, L.hat, kid, kid, kid); if (!far) put(I.band, J.head, L.band, kid, kid, kid); }
    if (far) counts.faces++;        // (its face is there, too small to be seen: it is not drawn)
    else if (face.count < MOST) {                                        // the face: which square of the sheet, and whether the mouth is open just now
      const e = known.get(f.id), open = env.mouth || (f.speaking && Math.sin(t / 110) > 0) ? 1 : 0, cell = e.cell + open;
      J.tmp.copy(J.head); sc(J.tmp, kid, kid, kid); face.setMatrixAt(face.count, J.tmp);
      cells[face.count * 2] = (cell % COLS) / COLS; cells[face.count * 2 + 1] = 1 - (Math.floor(cell / COLS) + 1) / ROWS; face.count++; counts.faces++;
    }
    if (L.scarf && !far) { J.tmp2.copy(J.torso); mv(J.tmp2, 0, 0.46, 0); put(I.scarf, J.tmp2, L.scarf); }
    if (L.cloak) { J.tmp2.copy(J.torso); mv(J.tmp2, 0, 0.44, -0.01); rx(J.tmp2, -P.lean * 0.9 + (f.walking ? 0.14 : 0)); put(I.cloak, J.tmp2, L.cloak, w, L.kid ? 0.8 : 1, w); }
    }
    if (f.wreath) put(I.wreath, J.head, [246, 196, 212], kid, kid, kid);
    // arms: shoulder, elbow, hand
    for (const side of [1, -1]) {
      const sho = side > 0 ? J.shoL : J.shoR, elb = side > 0 ? J.elbL : J.elbR, han = side > 0 ? J.hanL : J.hanR, a = side > 0 ? P.shoL : P.shoR, out = side > 0 ? P.armL : P.armR, bend = side > 0 ? P.elbL : P.elbR;
      sho.copy(J.torso); mv(sho, side * (plain ? 0.19 : SPAN[kindOf(L)]) * w, plain ? 0.385 : SHO, 0); rx(sho, -a); rz(sho, side * out);
      elb.copy(sho); mv(elb, 0, -0.27, 0); rx(elb, -bend);
      han.copy(elb); mv(han, 0, -0.24, 0);
      if (!plain) continue;
      if (far) { J.tmp2.copy(sho); rx(J.tmp2, -bend * 0.5); put(I.armU, J.tmp2, L.tunic, w, 1.85, w); }       // (one piece from the shoulder to where the hand is)
      else { put(I.armU, sho, L.tunic, w, 1, w); put(I.armL, elb, sleeve, w, 1, w); put(I.hand, han, L.skin); }
    }
    // legs: hip, knee, ankle
    for (const side of [1, -1]) {
      const hip = side > 0 ? J.hipL : J.hipR, kne = side > 0 ? J.kneL : J.kneR, ank = side > 0 ? J.ankL : J.ankR, a = side > 0 ? P.hipL : P.hipR, out = side > 0 ? P.outL : P.outR, bend = side > 0 ? P.kneeL : P.kneeR;
      hip.copy(J.pelvis); mv(hip, side * 0.085 * w, 0, 0); rx(hip, -a); rz(hip, side * out);
      kne.copy(hip); mv(kne, 0, -0.42, 0); rx(kne, bend);
      ank.copy(kne); mv(ank, 0, -0.4, 0); if (bodies && P.splay) { ry(ank, side * P.splay); rx(ank, P.toe); } else rx(ank, a - bend);      // (asleep on the back, the feet fall outwards)
      if (!plain) continue;
      if (far) { J.tmp2.copy(hip); rx(J.tmp2, bend * 0.5); put(I.legU, J.tmp2, dress ? L.skin : L.legs, w, 1.95, w); }
      else { put(I.legU, hip, dress ? L.skin : L.legs, w, 1, w); put(I.legL, kne, dress ? L.skin : L.legs, w, 1, w); put(I.foot, ank, L.shoes); }
    }
    if (bodies && f.tool) {                                       // the other hand on the handle; both on a lute
      const hand2 = {axe: 0.24, pick: 0.26, hoe: 0.36, rod: 0.30}[f.tool], G2 = J.tmp2;
      if (hand2) { G2.copy(J.hanR); mv(G2, -GRIP[0], GRIP[1], GRIP[2]); rx(G2, P.toolTilt); grasp(1, to0.set(0, hand2 * (1 - P.slide), 0).applyMatrix4(G2), way0.setFromMatrixColumn(G2, 1).normalize(), s); }
      else if (f.tool === 'lute') { luteAt(G2); const beat = Math.sin(t / 110); grasp(1, to0.set(0, 0.34 + 0.05 * Math.sin(t / 700 + f.hue), -0.004).applyMatrix4(G2), way0.setFromMatrixColumn(G2, 1).normalize(), s); grasp(-1, to0.set(0.012 + 0.030 * beat, 0.0, 0.052).applyMatrix4(G2), way0.setFromMatrixColumn(G2, 0).normalize(), s); }
    }
    if (bodies) {
      const e = known.get(f.id), cell = e.cell + (env.mouth || (f.speaking && Math.sin(t / 110) > 0) ? 1 : 0), px = env.eye ? env.k / Math.max(0.5, Math.hypot(env.eye.x - X0, env.eye.y - y - 1.2, env.eye.z - Z0)) * (f.big || 1) : 1e4;      // (how many pixels a metre of them is)
      bodies.add(L, P, J, s, [(cell % COLS) / COLS, 1 - (Math.floor(cell / COLS) + 1) / ROWS], o.few ? BUST : px > 105 && (!env.eye || Math.hypot(env.eye.x - X0, env.eye.z - Z0) <= reach) ? 0 : px > 32 ? 1 : 2, env.cold); counts.faces++;
    }
    // what the right hand holds
    const tool = f.tool, grip = J.tmp2, hold = m => (bodies ? mv(m, -GRIP[0], GRIP[1], GRIP[2]) : mv(m, 0, -0.05, 0));
    if (tool) {
      counts.tools++;
      hold(grip.copy(J.hanR)); rx(grip, P.toolTilt);
      const head = HEADS[f.tier] || null;
      if (tool === 'axe' || tool === 'pick' || tool === 'hammer' || tool === 'hoe' || tool === 'stake') {
        const len = tool === 'hoe' ? 1.25 : tool === 'hammer' || tool === 'stake' ? 0.66 : 0.82;
        put(I.stick, grip, [107, 74, 43], 1, len, 1);
        if (tool === 'stake') put(I.hammer, grip, [138, 133, 124]); else if (!head) { J.tmp.copy(grip); put(I.fork, grip, [107, 74, 43], 1, len / 0.82, 1); } else put(I[tool], grip, head);
      } else if (tool === 'rod') {
        put(I.stick, grip, [122, 90, 58], 0.8, 2.3, 0.8);
        v3.set(0, 2.18, 0).applyMatrix4(grip); J.tmp.makeTranslation(v3.x, v3.y, v3.z); sc(J.tmp, s, Math.max(0.2, (v3.y - (Number.isNaN(lvl) ? g : lvl)) / 1.5), s);
        if (I.line.count < 64) { I.line.setMatrixAt(I.line.count, J.tmp); I.line.setColorAt(I.line.count, c3.setRGB(0.9, 0.9, 0.9)); I.line.count++; }
        J.tmp.makeTranslation(v3.x, (Number.isNaN(lvl) ? g : lvl) + 0.02 + 0.02 * Math.sin(t / 500 + f.hue), v3.z); sc(J.tmp, s, s, s); put(I.float, J.tmp, [208, 69, 94]);
      } else if (tool === 'crook') { J.tmp.copy(J.hanR); if (bodies) hold(J.tmp); rx(J.tmp, P.shoR + P.elbR - P.lean); mv(J.tmp, 0, -1.2, 0); put(I.stick, J.tmp, [122, 90, 58], 1.15, 1.78, 1.15); }      // a shepherd's staff: upright in the hand, its foot by the feet
      else if (tool === 'basket') { J.tmp.copy(J.hanL); if (bodies) { mv(J.tmp, ...GRIP); rx(J.tmp, P.shoL + P.elbL - P.lean); } put(I.basket, J.tmp, [160, 122, 60]); put(I.berries, J.tmp, [194, 47, 75]); }
      else if (tool === 'lantern') { J.tmp.copy(J.hanR); rx(J.tmp, P.shoR + P.elbR - P.lean); const m = J.tmp.clone(); put(I.lantern, m, [74, 58, 42]); if (I.glow.count < 32) { I.glow.setMatrixAt(I.glow.count, m); I.glow.setColorAt(I.glow.count, c3.setRGB(1, 0.84, 0.48)); I.glow.count++; } }
      else if (tool === 'torch') { put(I.stick, grip, [107, 74, 43], 1.3, 0.72, 1.3); if (bodies) { v3.set(0, 0.62, 0).applyMatrix4(grip); torches.push([v3.x, v3.y, v3.z, 0.2 * s]); } else if (I.flame.count < 32) { J.tmp.copy(grip); sc(J.tmp, 1, 1 + 0.25 * Math.sin(t / 70 + f.hue), 1); I.flame.setMatrixAt(I.flame.count, J.tmp); I.flame.setColorAt(I.flame.count, c3.setRGB(1, 0.6, 0.2)); I.flame.count++; } }
      else if (tool === 'lute') { luteAt(J.tmp); put(I.lute, J.tmp, [176, 122, 60]); }
    }
    if (f.flowers) { J.tmp.copy(J.hanR); if (bodies) { hold(J.tmp); rx(J.tmp, P.shoR + P.elbR - P.lean + 0.35); mv(J.tmp, 0, -0.06, 0); } else { rx(J.tmp, -1.3); put(I.stick, J.tmp, [59, 125, 60], 0.6, 0.26, 0.6); } put(I.flowers, J.tmp, [232, 106, 138]); }
    if (f.whittle) { J.tmp.copy(J.hanR); rx(J.tmp, -1.3); put(I.stick, J.tmp, [201, 162, 106], 1.2, 0.3, 1.2); }
    // what the back carries
    const load = f.load, back = J.tmp2;
    if (load) {
      counts.loads++;
      back.copy(J.torso); mv(back, 0, 0.26, -0.19);
      if (load === 'wood') { mv(back, 0, 0.14, 0.04); put(I.wood, back, [138, 93, 54]); }
      else if (load === 'stone' || load === 'ore') put(I.rock, back, load === 'ore' ? [95, 90, 88] : [150, 147, 139]);
      else if (load === 'food') { mv(back, 0, 0.22, -0.02); put(I.basket, back, [160, 122, 60], 1.25, 1.5, 1.1); put(I.berries, back, [194, 47, 75], 1.2, 1.3, 1.1); }
      else if (load === 'reeds' || load === 'herbs') put(I.sheaf, back, load === 'herbs' ? [79, 154, 74] : [185, 162, 92]);
      else if (load === 'clay') put(I.bundle, back, [168, 98, 63], 0.9, 0.8, 0.9);
      else if (load === 'wool') put(I.bundle, back, [241, 237, 227], 1.15, 1.05, 1.1);
      else if (load === 'cloth') { mv(back, 0, 0.12, 0); put(I.roll, back, [217, 83, 79]); }
      else if (load === 'bricks') put(I.bricks, back, [184, 105, 75]);
      else if (load === 'iron') put(I.bar, back, [142, 154, 166]);
      else if (load === 'remedy') put(I.jar, back, [122, 79, 42]);
      else if (load === 'water') { J.tmp.copy(J.hanL); if (bodies) { mv(J.tmp, ...GRIP); rx(J.tmp, P.shoL + P.elbL - P.lean); mv(J.tmp, 0, 0.02, 0); } put(I.bucket, J.tmp, [138, 106, 69]); put(I.water, J.tmp, [95, 168, 216]); }
      else put(I.bundle, back, [185, 162, 122]);
    }
    if (f.blanket != null && f.pose === 'lie') {                // in a bed: under its blanket, from the feet up to the chest
      J.tmp.makeTranslation(X0, y, Z0); ry(J.tmp, f.head); mv(J.tmp, 0, 0.07 * s, -0.66 * s); sc(J.tmp, s * (L.kid ? 0.82 : 1), s, s * (L.kid ? 0.95 : 1));
      put(I.blanket, J.tmp, hsl(f.blanket, 0.42, 0.5));
    }
    const guest = L.guest;
    if (guest === 'trader' || guest === 'peddler') { back.copy(J.torso); mv(back, 0, 0.24, -0.22); put(I.pack, back, [125, 90, 52]); put(I.pot, back, [142, 154, 166]); }
    else if (guest === 'bard' && f.walking) { back.copy(J.torso); mv(back, 0, 0.26, -0.18); rz(back, 0.5); put(I.lute, back, [176, 122, 60]); }
    else if (guest && guest !== 'bard' && f.walking) { back.copy(J.shoR); rx(back, 2.0); put(I.stick, back, [122, 90, 58], 1, 0.9, 1); mv(back, 0, 0.74, 0); put(I.bundle, back, [185, 162, 122], 0.9, 0.9, 0.9); }
    return y;
  }
  /* folk: everyone who is drawn just now. Each: {id, b (as the world tells of them), x, y (tiles), head (which way
     they face: 0 looks south, a quarter turn east), up (metres off the ground), big (how much larger than life, seen
     from afar), walking, run, stride, pose ('', 'sit', 'lie', 'swim', 'dance'), tool, tier, load, speaking, asleep,
     wreath, slope (how steeply the way rises before them), flowers, whittle, stars, mourn, cold}.
     env: {t (milliseconds), cold}. */
  function sync(folk, env = {}) {
    for (const k in I) I[k].count = 0;
    if (bodies) { bodies.start(); torches.length = 0; }
    face.count = 0; counts.parts = counts.faces = counts.tools = counts.loads = counts.hats = counts.cloaks = 0;
    const seen = new Set(folk.map(f => f.id)); let painted = false;
    reach = bodies && env.eye && folk.length > CROWD ? folk.map(f => Math.hypot(env.eye.x - f.x * 8, env.eye.z - f.y * 8)).sort((a, b) => a - b)[CROWD - 1] + 0.01 : Infinity;
    for (const [id, e] of known) if (!seen.has(id)) { free.push(e.cell); known.delete(id); }       // (whoever is gone gives their squares of the sheet back first)
    for (const f of folk) {
      const b = f.b || {id: f.id, hue: f.hue};
      const sig = [b.sex, b.stage, b.shape, b.hue, JSON.stringify(b.wear || 0), b.trade || '', b.guest || ''].join(), mood = [b.mood || '', f.asleep ? 1 : 0, f.ill ? 1 : 0].join();
      let e = known.get(f.id);
      if (!e) { e = {look: null, sig: '', cell: free.length ? free.pop() : (nextCell += 2) - 2, mood: ''}; known.set(f.id, e); }
      if (e.sig !== sig) { e.look = lookOf(b); e.sig = sig; e.mood = ''; }
      if (e.mood !== mood && e.cell + 1 < COLS * ROWS) {
        e.mood = mood;
        for (const open of [0, 1]) (fine ? paintLooks : paintFace)(pen, ((e.cell + open) % COLS) * CELL, Math.floor((e.cell + open) / COLS) * CELL, CELL, e.look, b.mood, {asleep: f.asleep, ill: f.ill, open});
        painted = true;
      }
      figure(f, e.look, env.t || 0, env);
    }
    if (painted) faces.needsUpdate = true;
    if (bodies) counts.skin = bodies.done();
    for (const k in I) { const m = I[k]; m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }      // (a part nobody has just now is left out of the picture altogether)
    face.visible = face.count > 0; face.instanceMatrix.needsUpdate = true; G.face.attributes.aCell.needsUpdate = true;
    counts.people = folk.length;
  }
  /* Someone's look, for whoever draws them elsewhere (a portrait). */
  const lookFor = id => (known.get(id) || {}).look || null;
  return {group, counts, sync, lookFor, sheet, torches: () => torches, whole(now) { if (bodies) bodies.now = now; },
    dispose() { if (bodies) bodies.dispose(); for (const k in G) G[k].dispose(); mat.dispose(); both.dispose(); if (gearMat) gearMat.dispose(); bright.dispose(); faceMat.dispose(); faces.dispose(); }};
}
