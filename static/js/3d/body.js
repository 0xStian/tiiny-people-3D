/* The people's bodies: modelled in one piece (sculpt.js), with a head that has a face, hands that have fingers, and
   clothes that lie on them: a tunic with its skirt and trousers in boots, or a dress; hair as it is worn; a beard, an
   apron, a belt, a cloak, a scarf, a hat. Under them is a skeleton of seventeen bones, set for every picture by how
   someone stands, walks or works (people.js, poseOf); every point of the skin follows the one or two bones it lies on,
   so that elbows, knees and shoulders bend and do not come apart. Cloth that hangs goes with the legs under it, falls
   over the knees of whoever sits, and is never pierced by them.

   All of it is worked out once, in three finenesses: for whoever stands before one, for across the square, and for a
   figure of a few dozen points at the far end of the town. Everybody shares these shapes. What makes someone who they
   are (their colours, their face, how their bones lie just now) is one row of a small picture that the graphics card
   reads, so that forty people are drawn in as many steps as one. Folds, seams and strands of hair are not modelled:
   the light is told of them as it falls. */
import { THREE, air, lamplit, lin, small, shadeOnly } from './kit.js';
import { ball, rod, slab, ring, soft, less, both, join, step, skin, hung, mirrored, moved } from './sculpt.js';

/* ---- the skeleton, as it stands while the body is modelled: the arms a little away from it ---- */
export const BONE = {pelvis: 0, torso: 1, head: 2, shoL: 3, elbL: 4, hanL: 5, shoR: 6, elbR: 7, hanR: 8, hipL: 9, kneL: 10, ankL: 11, hipR: 12, kneR: 13, ankR: 14, skirt: 15, cloak: 16};
/* How far cloth goes along with a thigh that is lifted so far (radians): all the way until it is level; a knee drawn up
   higher slips out from under it, and it falls down between the legs. */
export const lap = h => (h < 1.6 ? h : Math.max(0.3, 1.6 - (h - 1.6) * 4));
export const kindOf = L => (L.kid ? (L.she ? 'girl' : 'boy') : L.she ? 'woman' : 'man');
export const SPAN = {man: 0.170, woman: 0.155, boy: 0.158, girl: 0.154};      // how far out the shoulders are
export const SHO = 0.372;                          // … and how high above the waist
const SHO_Y = 0.97 + SHO, ARM = 0.62, LEG = 0.03, B = BONE, NECK = 1.475, SIN = Math.sin(ARM), COS = Math.cos(ARM);
const T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z), Rz = a => new THREE.Matrix4().makeRotationZ(a), rests = {};
function restOf(kind) {
  if (rests[kind]) return rests[kind];
  const m = [], X = SPAN[kind]; m[B.pelvis] = T(0, 0.87, 0); m[B.torso] = T(0, 0.97, 0); m[B.head] = T(0, NECK, 0); m[B.skirt] = T(0, 0.97, 0); m[B.cloak] = T(0, 1.41, -0.01);
  for (const [s, a, b, c, d, e, f] of [[1, B.shoL, B.elbL, B.hanL, B.hipL, B.kneL, B.ankL], [-1, B.shoR, B.elbR, B.hanR, B.hipR, B.kneR, B.ankR]]) {
    m[a] = T(s * X, SHO_Y, 0).multiply(Rz(s * ARM)); m[b] = m[a].clone().multiply(T(0, -0.27, 0)); m[c] = m[b].clone().multiply(T(0, -0.24, 0));
    m[d] = T(s * 0.085, 0.87, 0).multiply(Rz(s * LEG)); m[e] = m[d].clone().multiply(T(0, -0.42, 0)); m[f] = m[e].clone().multiply(T(0, -0.40, 0));
  }
  const at = i => new THREE.Vector3().setFromMatrixPosition(m[i]).toArray();
  return rests[kind] = {m, undo: m.map(k => k.clone().invert()), hip: at(B.hipL), knee: at(B.kneL), ank: at(B.ankL), X,
    on: a => [X + SIN * a, SHO_Y - COS * a, 0], along: (x, y) => (Math.abs(x) - X) * SIN - (y - SHO_Y) * COS};      // (a place along the left arm, so many metres from the shoulder; and how far along an arm a point is)
}

/* What a point of the body is made of: which of someone's colours it has. */
export const PAL = {skin: 0, tunic: 1, skirt: 2, legs: 3, shoes: 4, hair: 5, belt: 6, apron: 7, cloak: 8, scarf: 9, hat: 10, band: 11};

/* ---- the masses ---- */
const BUILD = {      // half as wide and as deep as each part is (in its clothes)
  man: {chest: [0.151, 0.105], waist: [0.134, 0.101], hips: [0.144, 0.110], yoke: 0.116, yokeR: 0.052, neck: 0.0475, sleeve: [0.0535, 0.0455], fore: [0.0350, 0.0245], hand: 1, bust: 0},
  woman: {chest: [0.127, 0.089], waist: [0.105, 0.081], hips: [0.146, 0.109], yoke: 0.101, yokeR: 0.0415, neck: 0.0395, sleeve: [0.0455, 0.0395], fore: [0.0290, 0.0210], hand: 0.90, bust: 1},
  child: {chest: [0.132, 0.096], waist: [0.124, 0.099], hips: [0.132, 0.105], yoke: 0.103, yokeR: 0.0435, neck: 0.0405, sleeve: [0.0485, 0.0430], fore: [0.0315, 0.0230], hand: 0.93, bust: 0},
};
const buildOf = kind => BUILD[kind === 'man' || kind === 'woman' ? kind : 'child'], faceOf = kind => FACES[kind === 'man' || kind === 'woman' ? kind : 'child'];
function trunkOf(q) {
  const r = q.yokeR / 0.055, side = s => rod([0, 1.448, -0.018], [s * q.yoke * 0.86, 1.384, -0.018], 0.043 * r, 0.035 * r), list = [
    [0, ball(0, 1.262, -0.004, q.chest[0], 0.175, q.chest[1])], [0.075, ball(0, 1.07, 0.004, q.waist[0], 0.16, q.waist[1])], [0.085, ball(0, 0.925, 0, q.hips[0], 0.125, q.hips[1])],
    [0.07, rod([-q.yoke, 1.356, -0.012], [q.yoke, 1.356, -0.012], q.yokeR)], [0.05, side(1)], [0.05, side(-1)]];
  if (q.bust) for (const s of [1, -1]) list.push([0.06, ball(s * 0.052, 1.256, 0.047, 0.050, 0.054, 0.045)]);
  return join(list);
}
/* A head, its joint (where the neck ends) at 0, 0, 0: skull and jaw, brow, cheeks, nose, lips, ears, and the neck. */
const FACES = {
  man: {face: 0.0595, jaw: [0.0540, 0.0180], chin: [0.0270, 0.0195, 0.0205], brow: 0.0095, cheek: [0.0410, 0.066, 0.0205], full: 0, nose: [0.0062, 0.0092, 0.1095], lips: 0.0040, neck: 0.0475, apple: 1},
  woman: {face: 0.0575, jaw: [0.0480, 0.0150], chin: [0.0205, 0.0175, 0.0180], brow: 0, cheek: [0.0395, 0.064, 0.0215], full: 0.0250, nose: [0.0050, 0.0076, 0.1060], lips: 0.0049, neck: 0.0395, apple: 0},
  child: {face: 0.0605, jaw: [0.0460, 0.0165], chin: [0.0205, 0.0165, 0.0175], brow: 0, cheek: [0.0375, 0.050, 0.0270], full: 0.0270, nose: [0.0044, 0.0072, 0.1015], lips: 0.0044, neck: 0.0385, apple: 0},
};
const skullOf = q => join([[0, ball(0, 0.128, -0.012, 0.0765, 0.0885, 0.0955)], [0.034, ball(0, 0.056, 0.030, q.face, 0.080, 0.062)]]);
function jawOf(q) {                               // skull, jaw, chin and cheeks: a head before it has a face
  const list = [[0, skullOf(q)], [0.022, ball(0, -0.002, 0.066, ...q.chin)]];
  for (const s of [1, -1]) { list.push([0.030, rod([s * q.jaw[0], 0.030, -0.006], [s * 0.018, -0.007, 0.060], q.jaw[1], q.jaw[1] * 0.8)], [0.032, ball(s * q.cheek[0], q.cheek[1], 0.057, q.cheek[2])]); if (q.full) list.push([0.032, ball(s * 0.030, 0.033, 0.0475, q.full)]); }
  if (q.brow) list.push([0.020, rod([-0.034, 0.1125, 0.079], [0.034, 0.1125, 0.079], q.brow)]);
  return join(list);
}
function headOf(q) {
  const bare = jawOf(q), nz = q.nose[2], w = q.nose[1];
  const nose = join([[0, rod([0, 0.104, nz - 0.0245], [0, 0.0615, nz - 0.0040], q.nose[0], w * 0.90)], [0.008, ball(0, 0.0560, nz - 0.0005, w)], [0.007, ball(w * 1.14, 0.0520, nz - 0.0100, w * 0.74)], [0.007, ball(-w * 1.14, 0.0520, nz - 0.0100, w * 0.74)]]);
  const socket = [1, -1].map(s => ball(s * 0.0312, 0.0945, 0.1052, 0.0205, 0.0145, 0.0170)), eye = [1, -1].map(s => ball(s * 0.0308, 0.0932, 0.0768, 0.0130));
  const r = q.lips, lips = join([[0, rod([-0.0200, 0.0270, 0.0862], [-0.0050, 0.0318, 0.0938], r * 0.7, r)], [0.004, rod([0.0200, 0.0270, 0.0862], [0.0050, 0.0318, 0.0938], r * 0.7, r)], [0.0025, rod([-0.0160, 0.0232, 0.0870], [0, 0.0200, 0.0925], r * 0.8, r * 1.2)], [0.0025, rod([0.0160, 0.0232, 0.0870], [0, 0.0200, 0.0925], r * 0.8, r * 1.2)]]);
  const ear = [1, -1].map(s => { const a = ball(s * 0.0765, 0.0880, -0.014, 0.0098, 0.0275, 0.0160), b = ball(s * 0.0870, 0.0905, -0.009, 0.0078, 0.0185, 0.0090); return (x, y, z) => less(a(x, y, z), b(x, y, z), 0.005); });
  const neck = rod([0, -0.115, -0.028], [0, 0.030, -0.018], q.neck * 1.04, q.neck * 0.97), apple = ball(0, -0.050, 0.023, 0.010, 0.013, 0.010);
  return (x, y, z) => {
    let d = bare(x, y, z);
    if (z > 0.04 && y > -0.03 && y < 0.14) {
      d = soft(d, nose(x, y, z), 0.012);
      const i = x > 0 ? 0 : 1; d = less(d, socket[i](x, y, z), 0.015); d = soft(d, eye[i](x, y, z), 0.003);
      d = soft(d, lips(x, y, z), 0.007);
    }
    if (Math.abs(x) > 0.055) d = soft(d, ear[x > 0 ? 0 : 1](x, y, z), 0.008);
    if (y < 0.06) { d = soft(d, neck(x, y, z), 0.028); if (q.apple) d = soft(d, apple(x, y, z), 0.016); }
    return d;
  };
}
/* How far inside the hair a place on the head is (metres; less than nothing: where none grows): past the line that runs
   over the forehead, down the temples, round the ears (`ear`) and across the nape. */
function roots(x, y, z, ear = true, nape = -0.012) {
  const X = Math.abs(x), a = X / 0.0690, b = Math.abs(y - 0.060) / (y > 0.060 ? 0.1065 : 0.110), k = Math.pow(a ** 2.6 + b ** 2.6, 1 / 2.6);
  let d = soft(Math.max((k - 1) * 0.069 + 0.0022 * Math.sin(x * 96 + 0.8) + 0.0020 * Math.sin(x * 43 + 2.2), 0.004 - z), y - (nape + (0.054 - nape) * step(-0.060, -0.022, z)), 0.012);
  if (ear && X > 0.05) d = soft(d, (Math.hypot((y - 0.086) / 0.034, (z + 0.013) / 0.0215) - 1) * 0.0215, 0.009);
  return d;
}
/* Hair, as it is worn. It grows out of the head: at its edge it lies under the skin, and is thicker the farther in one goes. Under a hat it is flat. */
function hairOf(style, q, hat) {
  const skull = skullOf(q), grown = (T, ear, nape, slow = 0) => (x, y, z) => { const t = T * (hat ? 1 - 0.75 * step(0.130, 0.165, y) : 1 + 0.40 * step(0.12, 0.20, y)); return skull(x, y, z) + 0.006 - (t + 0.006) * step(-0.012, 0.032 + (slow ? slow * step(0.10, 0.16, y) : 0), roots(x, y, z, ear, nape)); };
  if (style === 'bob' || style === 'long') {
    const c = grown(0.0135, false, -0.02), full = ball(0, 0.080, -0.022, 0.0965, hat ? 0.095 : 0.128, 0.1000), floor = style === 'bob' ? -0.006 : -0.030, neck = ball(0, -0.030, 0.036, 0.060, 0.075, 0.072);
    const open = (x, y, z) => { const a = x / 0.0645, b = (y - 0.050) / 0.1130, k = Math.pow(Math.abs(a) ** 1.8 + Math.abs(b) ** 1.8, 1 / 1.8); return Math.max((k - 1) * 0.0645, 0.010 - z); };      // (parted in the middle, falling to both sides of the face)
    const locks = style === 'long' ? join([-0.064, -0.034, 0, 0.034, 0.064].flatMap((x, i) => [[0.022, rod([x, 0.060, -0.072 + 0.4 * Math.abs(x)], [x * 1.05, -0.085, -0.096 + 0.35 * Math.abs(x)], 0.032, 0.029)], [0.022, rod([x * 1.05, -0.085, -0.096 + 0.35 * Math.abs(x)], [x * 0.92 + 0.004 * (i % 2 ? 1 : -1), -0.225 - 0.014 * (i % 3), -0.131 + 0.3 * Math.abs(x)], 0.028, 0.011)]])) : null;
    return (x, y, z) => {
      let h = both(full(x, y, z), floor - y + 0.004 * Math.sin(x * 120), 0.012); if (locks) h = soft(h, locks(x, y, z), 0.02);
      return soft(c(x, y, z), less(less(h, open(x, y, z), 0.016), neck(x, y, z), 0.014), 0.016);
    };
  }
  if (style === 'bun' || style === 'tail') {
    const c = grown(0.0078, true, 0.000), low = hat ? 0.052 : 0, knot = style === 'bun' ? join([[0, ball(0, 0.168 - low, -0.105, 0.041, 0.037, 0.034)], [0.010, ring(0, 0.162 - low, -0.094, 0.026, 0.0115, 1.2)]])
      : join([[0, ball(0, 0.136 - low, -0.106, 0.023)], [0.016, rod([0, 0.136 - low, -0.112], [0, 0.082 - low * 0.5, -0.146], 0.020, 0.028)], [0.016, rod([0, 0.082 - low * 0.5, -0.146], [0.004, -0.045, -0.150], 0.028, 0.025)], [0.016, rod([0.004, -0.045, -0.150], [-0.004, -0.185, -0.132], 0.025, 0.007)]]);
    return (x, y, z) => soft(c(x, y, z), knot(x, y, z), 0.013);
  }
  const c = grown(0.0095, true, -0.012, 0.022), quiff = join([[0, ball(0.017, 0.1925, 0.022, 0.049, 0.0285, 0.050)], [0.022, ball(-0.050, 0.1720, 0.004, 0.026, 0.0300, 0.054)], [0.030, ball(0.0, 0.187, -0.045, 0.058, 0.0320, 0.050)]]), parting = join([[0, rod([-0.041, 0.2030, 0.066], [-0.037, 0.2210, 0.020], 0.0030)], [0.004, rod([-0.037, 0.2210, 0.020], [-0.026, 0.2260, -0.045], 0.0030, 0.0010)]]);
  if (style === 'bald') return (x, y, z) => skull(x, y, z) + 0.006 - 0.0155 * step(-0.012, 0.032, soft(roots(x, y, z), 0.130 - y - 0.25 * z, 0.012));
  return hat ? c : (x, y, z) => less(soft(c(x, y, z), quiff(x, y, z), 0.026), parting(x, y, z), 0.009);
}
function beardOf(long, q) {
  const jaw = jawOf(q), T = 0.0085, tip = long ? join([[0, rod([0, -0.010, 0.062], [0, -0.100, 0.068], 0.037, 0.014)], [0.02, rod([0.020, -0.010, 0.055], [0.011, -0.082, 0.060], 0.028, 0.011)], [0.02, rod([-0.020, -0.010, 0.055], [-0.011, -0.082, 0.060], 0.028, 0.011)]]) : ball(0, -0.016, 0.066, 0.029, 0.021, 0.024);
  return (x, y, z) => {
    const X = Math.abs(x), v = X - 0.036, top = 0.0385 + 0.52 * (v + Math.sqrt(v * v + 0.00012)) + 0.0050 * step(0.030, 0.010, X) + 0.010 * step(0.030, 0.005, z);      // (its upper edge: under the nose, down past the corners of the mouth, and up the cheeks to the hair before the ears)
    let d = soft(soft(top - y, z + 0.006, 0.010), y + 0.040, 0.012); if (z > 0.06) d = soft(d, (Math.hypot(x / 0.0225, (y - 0.0258) / 0.0080) - 1) * 0.0080, 0.004);
    const f = jaw(x, y, z) + 0.0045 - (T * (1 - 0.62 * step(0.048, 0.070, X)) + 0.0045) * step(-0.005, 0.015, d);
    return y < 0.018 ? soft(f, tip(x, y, z), 0.018) : f;
  };
}
/* A hand, hanging from its wrist at 0, 0, 0 with the palm towards the body (-x: the left one's), half closed, as a hand is that
   has nothing to do; whatever it holds goes through it (GRIP). */
export const GRIP = [-0.030, -0.096, 0.002];
function handOf(rough) {
  const palm = join([[0, slab(-0.001, -0.052, 0.001, 0.0125, 0.040, 0.0355, 0.012)], [0.02, rod([0, 0.045, 0], [0, -0.012, 0], 0.0245, 0.0235)], [0.02, ball(-0.008, -0.045, 0.024, 0.014, 0.030, 0.017)]]), list = [[0, palm]];
  [[0.0300, 0.066, 0.0085], [0.0103, 0.074, 0.0089], [-0.0098, 0.069, 0.0085], [-0.0288, 0.055, 0.0075]].forEach(([z, L, r], i) => {
    const p = [[0.001, -0.086, z]]; let a = 0.30 + 0.05 * i; for (const f of [0.44, 0.32, 0.24]) { const q = p[p.length - 1]; p.push([q[0] - Math.sin(a) * L * f, q[1] - Math.cos(a) * L * f, q[2] - 0.02 * L]); a += 0.62; }
    for (let j = 0; j < 3; j++) list.push([rough ? 0.012 : 0.004, rod(p[j], p[j + 1], r * (1 - 0.07 * j) + (rough ? 0.003 : 0), r * (0.93 - 0.07 * j) + (rough ? 0.003 : 0))]);
  });
  list.push([0.012, rod([-0.004, -0.022, 0.026], [-0.013, -0.056, 0.047], 0.0130, 0.0104)], [0.006, rod([-0.013, -0.056, 0.047], [-0.027, -0.086, 0.044], 0.0102, 0.0080)]);
  return join(list);
}
function bootOf(high) {                           // its ankle at 0, 0, 0, the ground 0.05 under it
  const list = [[0, ball(0, -0.014, -0.034, 0.034, 0.041, 0.042)], [0.03, rod([0, -0.002, -0.012], [0.003, -0.020, 0.088], 0.037, 0.0275)], [0.025, ball(0.005, -0.022, 0.112, 0.0405, 0.027, 0.057)], [0.03, rod([0, high ? 0.13 : 0.035, -0.004], [0, 0, 0], high ? 0.052 : 0.041, 0.041)]];
  if (high) list.push([0.010, ring(0, 0.140, -0.004, 0.049, 0.0075)]);
  const f = join(list), under = (x, y, z) => soft(ball(0, -0.044, -0.034, 0.037, 0.04, 0.045)(x, y, z), ball(0.005, -0.044, 0.086, 0.0435, 0.04, 0.089)(x, y, z), 0.05), top = high ? 0.148 : 0.046;
  return (x, y, z) => Math.min(Math.max(both(f(x, y, z), -0.044 - y, 0.004), y - top), both(under(x, y, z), Math.max(-0.0505 - y, y + 0.0385), 0.003));
}

/* ---- how each point goes with the bones ---- */
const oneBone = i => () => [[i, 1]];
const spine = y => step(0.995, 1.17, y), trunkW = y => { const t = spine(y); return [[B.torso, t], [B.pelvis, 1 - t]]; };      // (a back bends along the whole of its lower part, over the belt)
function armW(R, trunk) {                         // a sleeve: from the trunk over into the arm, and round the elbow
  return (x, y, z) => {
    const a = R.along(x, y), h = Math.max(0, a), far = Math.sqrt((Math.abs(x) - R.X - SIN * h) ** 2 + (y - SHO_Y + COS * h) ** 2 + z * z) - 0.054, w = trunk ? step(-0.034, 0.034, trunk(x, y, z) - far) * step(-0.05, 0.05, a + 0.02) : 1, low = step(0.232, 0.308, a), hand = step(0.492, 0.525, a);
    const [sho, elb, han] = x < 0 ? [B.shoR, B.elbR, B.hanR] : [B.shoL, B.elbL, B.hanL];
    return [...trunkW(y).map(([b, v]) => [b, v * (1 - w)]), [sho, w * (1 - low)], [elb, w * low * (1 - hand)], [han, w * low * hand]];
  };
}
const legW = (x, y) => {
  const up = step(0.80, 0.95, y), left = step(-0.022, 0.022, x), low = step(0.495, 0.405, y), foot = step(0.105, 0.045, y);
  return [[B.pelvis, up], [B.hipL, (1 - up) * left * (1 - low)], [B.hipR, (1 - up) * (1 - left) * (1 - low)], [B.kneL, (1 - up) * left * low * (1 - foot)], [B.kneR, (1 - up) * (1 - left) * low * (1 - foot)], [B.ankL, (1 - up) * left * low * foot], [B.ankR, (1 - up) * (1 - left) * low * foot]];
};
const headW = (x, y) => { const t = step(1.395, 1.470, y); return [[B.head, t], [B.torso, 1 - t]]; };
const skirtW = (x, y) => { const t = spine(y), k = step(0.80, 0.95, y) * (1 - t); return [[B.skirt, 1 - t - k], [B.pelvis, k], [B.torso, t]]; };

/* Several shapes as one, each with what it is made of (`pal`), how far each point is from the edge of its cloth (`edge`), and its bones. */
function assemble(parts) {
  let n = 0, k = 0; for (const p of parts) { n += p.pos.length / 3; k += p.idx.length; }
  const pos = new Float32Array(3 * n), nor = new Float32Array(3 * n), bones = new Uint8Array(4 * n), weights = new Float32Array(4 * n), pal = new Float32Array(2 * n), idx = n > 65535 ? new Uint32Array(k) : new Uint16Array(k);
  let at = 0, i0 = 0;
  for (const p of parts) {
    const m = p.pos.length / 3; pos.set(p.pos, 3 * at); nor.set(p.nor, 3 * at); for (let i = 0; i < p.idx.length; i++) idx[i0 + i] = p.idx[i] + at;
    for (let i = 0; i < m; i++) {
      const x = p.pos[3 * i], y = p.pos[3 * i + 1], z = p.pos[3 * i + 2], w = p.weigh(x, y, z).filter(q => q[1] > 0.004).sort((a, b) => b[1] - a[1]).slice(0, 3), sum = w.reduce((s, q) => s + q[1], 0) || 1;
      w.forEach(([b, v], j) => { bones[4 * (at + i) + j] = b; weights[4 * (at + i) + j] = v / sum; });
      pal[2 * (at + i)] = p.pal; pal[2 * (at + i) + 1] = p.edge ? p.edge(x, y, z, i) : p.pal === PAL.skin ? -1 : 9;
    }
    at += m; i0 += p.idx.length;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('aBones', new THREE.BufferAttribute(bones, 4)); g.setAttribute('aWeights', new THREE.BufferAttribute(weights, 4)); g.setAttribute('aPal', new THREE.BufferAttribute(pal, 2));
  g.setIndex(new THREE.BufferAttribute(idx, 1)); g.userData.parts = parts.map(p => [p.pal, p.idx.length / 3]);
  return g;
}
const both2 = p => [p, {...mirrored(p), edge: p.edge && ((x, y, z, i) => p.edge(-x, y, z, i))}];      // the left one and the right one
function only(s, ok) {                            // those of its faces that lie where one says, and the points they need
  const idx = [], to = new Int32Array(s.pos.length / 3).fill(-1), pos = [], nor = [], put = i => { if (to[i] < 0) { to[i] = pos.length / 3; pos.push(s.pos[3 * i], s.pos[3 * i + 1], s.pos[3 * i + 2]); nor.push(s.nor[3 * i], s.nor[3 * i + 1], s.nor[3 * i + 2]); } return to[i]; };
  for (let i = 0; i < s.idx.length; i += 3) { const a = s.idx[i], b = s.idx[i + 1], c = s.idx[i + 2], m = j => (s.pos[3 * a + j] + s.pos[3 * b + j] + s.pos[3 * c + j]) / 3; if (ok(m(0), m(1), m(2))) idx.push(put(a), put(b), put(c)); }
  return {pos: Float32Array.from(pos), nor: Float32Array.from(nor), idx};
}
const between = (list, y) => { let i = 0; while (i < list.length - 2 && y < list[i + 1][0]) i++; const [y0, a0, b0] = list[i], [y1, a1, b1] = list[i + 1], t = Math.min(1, Math.max(0, (y0 - y) / (y0 - y1))); return [a0 + (a1 - a0) * t, b0 + (b1 - b0) * t]; };
/* How far out from the middle a shape's surface is at a height, in a direction. */
const reach = (f, y, dx, dz, from = 0.45) => { let r = from; for (let i = 0; i < 40; i++) { const d = f(dx * r, y, dz * r); if (d < 0.0004) break; r -= d * 0.9; if (r < 0) return 0; } return r; };

/* The cloth from the waist down: how wide and how deep at each height (above it lies on the body). */
const CUT = {
  man: {top: 1.010, end: 0.690, at: [[0.93, 0.160, 0.125], [0.86, 0.173, 0.136], [0.66, 0.199, 0.160]], fold: 0.75},
  woman: {top: 1.012, end: 0.285, at: [[0.90, 0.166, 0.131], [0.60, 0.214, 0.188], [0.27, 0.280, 0.258]], fold: 1},
  boy: {top: 1.010, end: 0.690, at: [[0.93, 0.149, 0.119], [0.86, 0.163, 0.132], [0.66, 0.194, 0.160]], fold: 0.7},
  girl: {top: 1.012, end: 0.440, at: [[0.93, 0.154, 0.125], [0.70, 0.206, 0.182], [0.42, 0.265, 0.247]], fold: 1},
};
const cuts = {};
function cutOf(kind) {
  if (cuts[kind]) return cuts[kind];
  const c = CUT[kind], t = trunkOf(buildOf(kind)), at = (y, more) => [y, reach(t, y, 1, 0) + more, Math.max(reach(t, y, 0, 1), reach(t, y, 0, -1)) + more];
  return cuts[kind] = {...c, at: [at(1.022, -0.005), at(0.998, 0.004), at(0.975, 0.0065), ...c.at]};
}
function clothAt(cut, y, a, more = 0) {
  const [w, d] = between(cut.at, y), f = Math.min(1, Math.max(0, (0.93 - y) / 0.45)) * cut.fold, k = 1 + f * (0.050 * Math.sin(7 * a + 1.1) + 0.034 * Math.sin(12 * a + 2.3));
  return [Math.sin(a) * (w * k + more), y, Math.cos(a) * (d * k + more)];
}
/* A band along a line that lies on the body: points [x, y, z], which way is out at each, half its width, how thick it is. */
function band(at, out, half, thick, round = false) {
  const pos = [], idx = [], n = at.length, v = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], ROWS = [[-1, -0.3], [-0.72, 1], [0.72, 1], [1, -0.3]];
  for (let i = 0; i < n; i++) {
    const t = v(at[round ? (i + 1) % n : Math.min(n - 1, i + 1)], at[round ? (i + n - 1) % n : Math.max(0, i - 1)]), o = out[i]; let w = [t[1] * o[2] - t[2] * o[1], t[2] * o[0] - t[0] * o[2], t[0] * o[1] - t[1] * o[0]]; const l = Math.hypot(...w) || 1; w = w.map(k => k / l);
    for (const [a, b] of ROWS) pos.push(...at[i].map((k, j) => k + w[j] * a * half + o[j] * b * thick));
  }
  for (let i = 0; i < (round ? n : n - 1); i++) for (let j = 0; j < 3; j++) { const a = 4 * i + j, b = 4 * ((i + 1) % n) + j; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const s = {pos: g.attributes.position.array, nor: g.attributes.normal.array, idx}; g.dispose();
  const m = 4 * Math.floor(n / 2) + 1, o = out[Math.floor(n / 2)]; if (s.nor[3 * m] * o[0] + s.nor[3 * m + 1] * o[1] + s.nor[3 * m + 2] * o[2] < 0) { for (let i = 0; i < idx.length; i += 3) { const k = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = k; } for (let i = 0; i < s.nor.length; i++) s.nor[i] = -s.nor[i]; }      // (its outer side out)
  return s;
}
const slope = (f, [x, y, z], e = 0.004) => { const g = [f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)], l = Math.hypot(...g) || 1; return g.map(v => v / l); };
const drawnTo = (f, p, lift = 0) => { let q = p; for (let i = 0; i < 6; i++) { const g = slope(f, q), d = f(...q) - lift; q = q.map((v, j) => v - g[j] * d * 0.9); } return q; };      // (a point near a shape, moved onto it)
/* What closes a dress from below: an underskirt, straight across, a little above its hem. */
function under(cut, y, seg) {
  const pos = [0, y + 0.02, 0], nor = [0, -1, 0], idx = [];
  for (let i = 0; i < seg; i++) { const p = clothAt(cut, y, i / seg * Math.PI * 2, -0.004); pos.push(...p); nor.push(0, -1, 0); idx.push(0, 1 + (i + 1) % seg, 1 + i); }
  return {pos: Float32Array.from(pos), nor: Float32Array.from(nor), idx};
}

const FINE = [      // how fine each part is made: for close by, across the square, far away, and for a portrait (whose head alone is looked at closely) (metres to a face; the cloth: points round it, rows)
  {trunk: [0.024, 0.030, 0.024], leg: [0.022, 0.045, 0.022], boot: [0.0150, 0.0130, 0.0200], face: 0.0056, skull: 0.0150, hand: [0.0074, 0.0082, 0.0074], arm: [0.015, 0.034, 0.015], hair: 0.0122, beard: 0.0090, cloth: [40, 8], small: 0.0115},
  {trunk: [0.040, 0.058, 0.038], leg: [0.034, 0.085, 0.034], boot: [0.028, 0.026, 0.040], face: 0.0165, skull: 0, hand: [0.018, 0.022, 0.018], arm: [0.024, 0.070, 0.024], hair: 0.0220, beard: 0.0180, cloth: [22, 4], small: 0.021},
  {trunk: [0.060, 0.095, 0.056], leg: [0.050, 0.150, 0.050], boot: [0.044, 0.044, 0.072], face: 0.0330, skull: 0, hand: [0.034, 0.045, 0.034], arm: [0.034, 0.120, 0.034], hair: 0.0370, beard: 0.0300, cloth: [12, 2], small: 0.034},
  {trunk: [0.032, 0.046, 0.030], leg: [0.050, 0.150, 0.050], boot: [0.044, 0.044, 0.072], face: 0.0072, skull: 0.0180, hand: [0.034, 0.045, 0.034], arm: [0.030, 0.100, 0.030], hair: 0.0140, beard: 0.0105, cloth: [22, 4], small: 0.0150},
];
export const BUST = 3;
const kept = new Map(), once = (key, make) => { let g = kept.get(key); if (!g) { g = make(); kept.set(key, g); } return g; };      // (each shape is made when it is first needed, and then kept)
const keyOf = (name, kind, level) => name + ':' + kind + ':' + level;

/* Someone's body in what they always wear. kind: man, woman, boy, girl; made: 0 near, 1, 2 far, or BUST. */
function bodyOf(kind, made) {
  const level = made === BUST ? 1 : made, q = buildOf(kind), h = faceOf(kind), F = FINE[made], R = restOf(kind), dress = kind === 'woman' || kind === 'girl', trunk = trunkOf(q), cut = cutOf(kind), parts = [];
  // the trunk and the sleeves down to the elbows, open at the neck
  const sleeve = rod(R.on(0.010), R.on(0.262), q.sleeve[0], q.sleeve[1]), hole = ball(0, 1.474, 0.012, q.neck + 0.016, 0.056, q.neck + 0.024), whole = (x, y, z) => { const X = Math.abs(x); return soft(trunk(x, y, z), both(sleeve(X, y, z), R.along(X, y) - 0.270, 0.016), 0.05); };
  parts.push({...skin((x, y, z) => less(whole(x, y, z), hole(x, y, z) + 0.014, 0.008), [-0.42, 0.80, -0.14], [0.42, 1.52, 0.15], F.trunk, 0.006), pal: PAL.tunic, weigh: armW(R, trunk)});
  const neckline = [], turns = [28, 16, 10][level], throat = rod([0, 1.36, -0.028], [0, 1.505, -0.018], h.neck * 1.03, h.neck * 0.96), chest = (x, y, z) => soft(trunk(x, y, z), throat(x, y, z), 0.030); for (let i = 0; i < turns; i++) { const a = i / turns * Math.PI * 2, dx = Math.sin(a), dz = Math.cos(a); let lo = 1.36, hi = 1.47; for (let j = 0; j < 14; j++) { const y = (lo + hi) / 2, r = reach(trunk, y, dx, dz, 0.2); if (hole(dx * r, y, dz * r) > 0) lo = y; else hi = y; } const r = reach(trunk, lo, dx, dz, 0.2); neckline.push([dx * r, lo, dz * r]); }      // (where the opening's edge runs: a band is sewn along it)
  parts.push({...band(neckline, neckline.map(p => slope(trunk, p)), 0.0080, 0.0034, true), pal: PAL.tunic, weigh: (x, y) => trunkW(y), edge: () => 0});
  const bare = {pos: [], nor: [], idx: []}, deep = level ? 2 : 4; for (let j = 0; j <= deep; j++) for (let i = 0; i < turns; i++) { const a = i / turns * Math.PI * 2, t = j / deep, c = neckline[i], r = h.neck * 0.90, to = [Math.sin(a) * r, 1.468, -0.020 + Math.cos(a) * r], m = drawnTo(chest, c.map((v, k) => v + (to[k] - v) * t), 0.0016), o = slope(chest, m); bare.pos.push(...m); bare.nor.push(...o); if (j < deep) { const e = j * turns + i, f = j * turns + (i + 1) % turns; bare.idx.push(e, f, e + turns, f, f + turns, e + turns); } }
  parts.push({...bare, pal: PAL.skin, weigh: (x, y) => trunkW(y)});
  // the ends of the sleeves
  const round = [16, 10, 6][level], cuff = Array.from({length: round}, (_, i) => { const a = i / round * Math.PI * 2, c = R.on(0.262), r = q.sleeve[1] - 0.0005; return [c[0] + COS * Math.sin(a) * r, c[1] + SIN * Math.sin(a) * r, Math.cos(a) * r]; }); parts.push(...both2({...band(cuff, cuff.map(p => { const c = R.on(0.262), l = q.sleeve[1]; return p.map((v, k) => (v - c[k]) / l); }), 0.0095, 0.0032, true), pal: PAL.tunic, weigh: armW(R, null), edge: () => 0}));
  // forearm and hand
  const fore = join([[0, rod([0, -0.225, 0], [0, -0.500, 0], q.fore[0], q.fore[1])], [0.02, ball(0.002, -0.312, 0.003, q.fore[0] * 1.04, 0.048, q.fore[0] * 0.98)]]);
  parts.push(...both2({...moved(skin(fore, [-0.05, -0.54, -0.05], [0.05, -0.18, 0.05], F.arm), R.m[B.shoL]), pal: PAL.skin, weigh: armW(R, null)}));
  parts.push(...both2({...moved(skin(handOf(level > 0), [-0.078, -0.170, -0.050], [0.024, 0.030, 0.066], F.hand), R.m[B.hanL].clone().multiply(new THREE.Matrix4().makeScale(q.hand, q.hand, q.hand))), pal: PAL.skin, weigh: armW(R, null)}));
  // legs, and what is on the feet
  if (dress) {
    const leg = join([[0, rod(R.hip, R.knee, 0.072, 0.049)], [0.03, rod(R.knee, [R.ank[0], R.ank[1] + 0.02, 0], 0.046, 0.033)], [0.04, ball(R.knee[0] + 0.002, 0.345, -0.015, 0.044, 0.092, 0.046)]]);
    parts.push(...both2({...skin((x, y, z) => Math.max(leg(x, y, z), y - 0.62), [0.02, 0.03, -0.09], [0.19, 0.64, 0.09], F.leg), pal: PAL.skin, weigh: legW}));
  } else {
    const seat = ball(0, 0.915, 0, q.hips[0] * 0.97, 0.115, q.hips[1] * 0.96), leg = join([[0, rod(R.hip, R.knee, 0.087, 0.062)], [0.03, rod(R.knee, [R.ank[0], 0.13, 0], 0.059, 0.049)], [0.04, ball(R.knee[0], 0.350, -0.012, 0.050, 0.090, 0.053)]]);
    parts.push({...skin((x, y, z) => soft(seat(x, y, z), leg(Math.abs(x), y, z), 0.045) + 0.024 * step(0.80, 0.90, y), [-0.20, 0.08, -0.13], [0.20, 1.04, 0.13], F.leg), pal: PAL.legs, weigh: legW});
  }
  parts.push(...both2({...moved(skin(bootOf(!dress), [-0.072, -0.056, -0.092], [0.072, 0.168, 0.186], F.boot), R.m[B.ankL]), pal: PAL.shoes, weigh: (x, y) => { const t = step(0.045, 0.115, y), s = x > 0; return [[s ? B.ankL : B.ankR, 1 - t], [s ? B.kneL : B.kneR, t]]; }, edge: (x, y) => Math.max(0, y + 0.0005)}));
  // the skirt of the tunic, or of the dress
  const [seg, rows] = F.cloth, tall = cut.top - cut.end;
  parts.push({...hung((t, a) => clothAt(cut, cut.top - tall * t, a), seg, dress ? rows : Math.max(2, Math.round(rows * 0.6)), {thick: 0.006}), pal: PAL.skirt, weigh: skirtW, edge: (x, y) => Math.max(0, y - cut.end)});
  parts.push({...hung((t, a) => { const [w, d] = between(cut.at, 0.998), r = 0.0030 + 0.0020 * Math.sin(Math.PI * t); return [Math.sin(a) * (w + r), 1.016 - 0.030 * t, Math.cos(a) * (d + r)]; }, seg, level ? 1 : 2, {thick: 0.008, deep: 0.5}), pal: dress ? PAL.skirt : PAL.tunic, weigh: skirtW});      // (sewn together at the waist)
  if (dress) parts.push({...under(cut, cut.end + 0.11, seg), pal: PAL.skirt, weigh: skirtW, edge: () => -1});
  // the head
  const head = headOf(h), place = T(0, NECK, 0), lo = [-0.094, -0.13, -0.115], hi = [0.094, 0.225, 0.128], hairline = (x, y, z) => (y < 1.45 ? -1 : roots(x, y - NECK, z));
  if (F.skull) {
    parts.push({...moved(only(skin(head, [-0.096, -0.03, -0.045], [0.096, 0.19, 0.128], F.face, 0.0034), (x, y, z) => (z > 0.018 && y > -0.018 && y < 0.172) || (Math.abs(x) > 0.068 && z > -0.036)), place), pal: PAL.skin, weigh: headW, edge: hairline});
    parts.push({...moved(only(skin(head, lo, hi, F.skull, 0.005), (x, y, z) => z < 0.026 || y < -0.008 || y > 0.162), place), pal: PAL.skin, weigh: headW, edge: hairline});
  } else parts.push({...moved(skin(head, lo, hi, F.face, 0.005), place), pal: PAL.skin, weigh: headW, edge: hairline});
  return assemble(parts);
}
/* What not everybody has. name: 'cuffs' (long sleeves), 'hair:…' ('hair:…^': under a hat), 'beard', 'beardLong', 'belt', 'apron', 'cloak', 'scarf', 'hat'. */
function wornOf(name, kind, made) {
  const level = made === BUST ? 1 : made, q = buildOf(kind), h = faceOf(kind), F = FINE[made], R = restOf(kind), cut = cutOf(kind), up = T(0, NECK, 0), [seg, rows] = F.cloth;
  if (name === 'cuffs') {                         // (they come out from under the wider sleeve of the shoulder, over its end)
    const s = q.sleeve, f = join([[0, rod([0, -0.090, 0], [0, -0.262, 0], s[0] - 0.007, s[1] + 0.0060)], [0.03, rod([0, -0.262, 0], [0, -0.440, 0], s[1] + 0.0050, q.fore[1] + 0.0125)], [0.02, rod([0, -0.420, 0], [0, -0.470, 0], q.fore[1] + 0.0125, q.fore[1] + 0.0150)]]);
    return assemble(both2({...moved(skin((x, y, z) => Math.max(f(x, y, z), -0.484 - y), [-0.065, -0.51, -0.065], [0.065, -0.05, 0.065], F.arm), R.m[B.shoL]), pal: PAL.tunic, weigh: armW(R, null), edge: (x, y) => 1.7 * Math.max(0, 0.484 - R.along(x, y))}));
  }
  if (name.startsWith('hair:')) {
    const hat = name.endsWith('^'), s = name.slice(5, hat ? -1 : undefined), low = s === 'long' ? -0.255 : s === 'tail' ? -0.205 : -0.05, drawn = s === 'bun' || s === 'tail', f = hairOf(s, h, hat), hides = s === 'long' || s === 'bob';
    const g = skin(f, [-0.115, low, -0.185], [0.115, 0.245, 0.118], F.hair, 0.004), seen = level < 2 ? only(g, (x, y, z) => (hides && (Math.abs(x) > 0.05 || z < 0)) || y < -0.03 || z < -0.112 || roots(x, y, z, !hides, hides ? -0.02 : drawn ? 0 : -0.012) > -0.016) : g;      // (what lies under the skin is left out)
    return assemble([{...moved(seen, up), pal: PAL.hair, weigh: (x, y) => { const t = 0.75 * step(1.44, 1.27, y); return [[B.head, 1 - t], [B.torso, t]]; }, edge: (x, y, z) => (drawn ? (z < -0.085 ? 2 : 1) : 0)}]);
  }
  if (name === 'beard' || name === 'beardLong') return assemble([{...moved(only(skin(beardOf(name === 'beardLong', h), [-0.085, -0.13, -0.02], [0.085, 0.10, 0.125], F.beard, 0.003), (x, y, z) => z > -0.014), up), pal: PAL.hair, weigh: oneBone(B.head), edge: () => 0}]);
  if (name === 'belt') {
    const y0 = 0.990, tie = hung((t, a) => { const [w, d] = between(cut.at, y0), r = 0.0090 + 0.003 * Math.sin(Math.PI * t); return [Math.sin(a) * (w + r), y0 + 0.024 - 0.048 * t, Math.cos(a) * (d + r)]; }, seg, level ? 1 : 2, {thick: 0.010, deep: 0.5}), d = between(cut.at, y0)[1] + 0.0115;
    const parts = [{...tie, pal: PAL.belt, weigh: skirtW}];
    if (!level) parts.push({...skin((x, y, z) => less(slab(0, y0, d, 0.024, 0.026, 0.005, 0.004)(x, y, z), slab(0, y0, d + 0.004, 0.014, 0.016, 0.006, 0.003)(x, y, z), 0.002), [-0.03, y0 - 0.032, d - 0.012], [0.03, y0 + 0.032, d + 0.012], 0.0068), pal: PAL.band, weigh: skirtW}, {...skin(rod([0.018, y0 - 0.004, d], [0.046, y0 - 0.140, d + 0.012], 0.0100, 0.0090), [0, y0 - 0.17, d - 0.02], [0.07, y0 + 0.02, d + 0.03], F.small), pal: PAL.belt, weigh: skirtW});      // (its buckle, and its end, hanging down)
    return assemble(parts);
  }
  if (name === 'apron') {                         // tied round the waist: a cloth down the front, a bib up to the chest, and straps over the shoulders
    const trunk = trunkOf(q), march = (x, y, s) => { let z = 0.30; for (let i = 0; i < 30; i++) { const d = trunk(x, y, s * z); if (d < 0.0006) break; z -= d * 0.85; } return s * z; }, low = kind === 'man' || kind === 'boy' ? 0.60 : 0.44, top = 1.245, tall = top - low;
    const half = y => (y > 1.0 ? 0.086 - 0.014 * step(1.0, 1.24, y) : 0.086 + 0.072 * step(1.0, 0.94, y) + 0.045 * step(0.94, low, y));
    const sheet = hung((t, a) => {
      const y = top - tall * t, k = a / 0.8, x = half(y) * k; const off = 0.008 + 0.007 * step(1.10, 1.03, y); if (y > 1.02) return [x, y, march(x, y, 1) + off];
      const [w] = between(cut.at, y), p = clothAt(cut, y, Math.asin(Math.min(0.97, half(y) / w)) * k, [0.0115, 0.0160, 0.0210][level]), c = y > 0.94 ? march(p[0], y, 1) + off : 0; return [p[0], y, Math.max(p[2], c)];
    }, Math.max(6, Math.round(seg * 0.36)), Math.max(4, rows + 1), {from: -0.8, to: 0.8, thick: 0.004, deep: 0.98});
    const tie = hung((t, a) => { const [w, d] = between(cut.at, 0.99); return [Math.sin(a) * (w + 0.0095), 1.008 - 0.020 * t, Math.cos(a) * (d + 0.0095)]; }, seg, 1, {thick: 0.007, deep: 0.5});
    const parts = [{...sheet, pal: PAL.apron, weigh: skirtW, edge: (x, y) => (y > 0.93 ? 9 : Math.max(0, y - low))}, {...tie, pal: PAL.apron, weigh: skirtW}];
    if (level < 2) {
      const p = [], N = level ? 5 : 9; for (let i = 0; i <= N; i++) p.push(drawnTo(trunk, [0.066 + 0.014 * i / N, 1.232 + 0.150 * i / N, 0.12 - 0.05 * i / N], 0.001)); for (const [y, z] of [[1.42, 0.034], [1.43, -0.012], [1.42, -0.056]]) p.push(drawnTo(trunk, [0.082, y, z], 0.001));
      for (let i = 0; i <= N; i++) p.push(drawnTo(trunk, [0.080 - 0.035 * i / N, 1.360 - 0.360 * i / N, -0.12], 0.001));
      parts.push(...both2({...band(p, p.map(k => slope(trunk, k)), 0.0125, 0.0045), pal: PAL.apron, weigh: (x, y) => trunkW(y)}));
    }
    return assemble(parts);
  }
  if (name === 'cloak') {                         // from the shoulders down the back, open in front, gathered in folds
    const AT = [[1.452, 0.075, 0.078, -0.012], [1.436, 0.124, 0.096, -0.010], [1.412, 0.182, 0.110, -0.008], [1.372, 0.232, 0.122, -0.008], [1.300, 0.264, 0.136, -0.010], [1.050, 0.282, 0.160, -0.018], [0.80, 0.300, 0.190, -0.024], [0.40, 0.345, 0.235, -0.032]], end = 0.400, top = 1.452, trunk = trunkOf(q), shoulder = ball(R.X, SHO_Y, 0, q.sleeve[0] + 0.004), body = (x, y, z) => soft(trunk(x, y, z), shoulder(Math.abs(x), y, z), 0.05);
    const at = (y, a) => {                        // (a: from the back, 0, round to the front, +- 2.6)
      let i = 0; while (i < AT.length - 2 && y < AT[i + 1][0]) i++; const p = AT[i], r = AT[i + 1], t = Math.min(1, Math.max(0, (p[0] - y) / (p[0] - r[0]))), k = q.chest[0] / 0.151 * 0.5 + 0.5, w = (p[1] + (r[1] - p[1]) * t) * k, d = p[2] + (r[2] - p[2]) * t, f = Math.min(1, Math.max(0, (1.34 - y) / 0.5)), g = 1 + f * (0.052 * Math.sin(8 * a + 0.6) + 0.032 * Math.sin(13 * a + 2.0)), z0 = p[3] + (r[3] - p[3]) * t;
      let x = -Math.sin(a) * w * g, z = -Math.cos(a) * d * g; const l = Math.hypot(x, z), in_ = y > 1.15 ? reach((X, Y, Z) => body(X, Y, Z + z0), y, x / l, z / l) + 0.010 : 0; if (in_ > l) { x *= in_ / l; z *= in_ / l; }      // (never inside whoever wears it)
      return [x, y, z + z0];
    };
    const wide = y => 2.60 - 0.76 * step(1.40, 0.55, y), sheet = hung((t, a) => { const y = top - (top - end) * Math.pow(t, 1.75); return at(y, a * wide(y)); }, Math.round(seg * 0.9), rows + 4, {from: -1, to: 1, thick: 0.007, deep: 0.98});
    const hood = join([[0, ring(0, 1.440, -0.022, q.neck + 0.030, 0.021, 0.30, 0.95)], [0.03, ball(0, 1.408, -0.110, 0.080, 0.056, 0.030)]]);
    const parts = [{...sheet, pal: PAL.cloak, weigh: (x, y) => { const t = step(1.20, 1.38, y); return [[B.cloak, 1 - t], [B.torso, t]]; }, edge: (x, y) => Math.max(0, y - end)}, {...skin((x, y, z) => less(hood(x, y, z), ball(0, 1.45, 0.115, 0.055, 0.08, 0.055)(x, y, z), 0.02), [-0.12, 1.32, -0.16], [0.12, 1.50, 0.10], F.small * 1.5), pal: PAL.cloak, weigh: (x, y) => trunkW(y)}];
    if (level < 2) { const z = reach(trunk, 1.392, 0, 1) + 0.006; parts.push({...skin(ball(0, 1.392, z + 0.004, 0.0135, 0.0135, 0.007), [-0.02, 1.37, z - 0.012], [0.02, 1.414, z + 0.02], 0.0085), pal: PAL.band, weigh: oneBone(B.torso)}, {...skin(join([[0, rod([-0.082, 1.424, z - 0.040], [-0.034, 1.400, z - 0.006], 0.0062)], [0.004, rod([-0.034, 1.400, z - 0.006], [0, 1.392, z], 0.0062)], [0.004, rod([0, 1.392, z], [0.034, 1.400, z - 0.006], 0.0062)], [0.004, rod([0.034, 1.400, z - 0.006], [0.082, 1.424, z - 0.040], 0.0062)]]), [-0.10, 1.375, z - 0.06], [0.10, 1.44, z + 0.015], 0.0095), pal: PAL.band, weigh: oneBone(B.torso)}); }      // (a clasp, and the cord it is on)
    return assemble(parts);
  }
  if (name === 'scarf') {
    const z = reach(trunkOf(q), 1.30, 0, 1) + 0.010, f = join([[0, ring(0, 1.456, -0.004, q.neck + 0.018, 0.0225, 0.20)], [0.014, ring(0.004, 1.434, 0.002, q.neck + 0.027, 0.0200, 0.28)], [0.02, rod([0.040, 1.428, q.neck + 0.028], [0.054, 1.330, z], 0.0215, 0.016)], [0.014, slab(0.058, 1.225, z + 0.002, 0.030, 0.105, 0.0070, 0.006)]]);
    return assemble([{...skin(f, [-0.12, 1.11, -0.10], [0.12, 1.50, 0.16], F.small * 1.15, 0.004), pal: PAL.scarf, weigh: (x, y) => { const t = 0.35 * step(1.43, 1.47, y); return [[B.torso, 1 - t], [B.head, t]]; }, edge: (x, y) => Math.max(0, y - 1.120)}]);
  }
  // a hat of straw or felt, with a band
  const wave = a => 0.007 * Math.sin(2 * a + 0.7) + 0.005 * Math.sin(3 * a), HAT = [[0.000, 0.240], [0.050, 0.241], [0.077, 0.233], [0.089, 0.212], [0.0945, 0.174], [0.099, 0.160], [0.128, 0.155], [0.168, 0.151], [0.200, 0.144]], pts = HAT.length - 1, tilt = T(0, 0.004, -0.010).multiply(new THREE.Matrix4().makeRotationX(-0.09));
  const crown = (t, a) => { const f = t * pts, i = Math.min(pts - 1, Math.floor(f)), k = f - i, r = HAT[i][0] + (HAT[i + 1][0] - HAT[i][0]) * k, y = HAT[i][1] + (HAT[i + 1][1] - HAT[i][1]) * k, out = Math.max(0, r - 0.10) / 0.10; return [Math.sin(a) * r, y + wave(a) * out, Math.cos(a) * r * 1.10]; };
  const ribbon = (t, a) => [Math.sin(a) * 0.0975, 0.192 - 0.026 * t, Math.cos(a) * 0.0975 * 1.10], m = up.clone().multiply(tilt), round = Math.max(12, Math.round(seg * 0.7));
  return assemble([{...moved(hung(crown, round, pts, {thick: 0.005, deep: 0.55}), m), pal: PAL.hat, weigh: oneBone(B.head)}, {...moved(hung(ribbon, round, 1, {thick: 0.003, deep: 0.5}), m), pal: PAL.band, weigh: oneBone(B.head)}]);
}
export const shapeOf = (name, kind, level) => made(name, kind, level);
const made = (name, kind, level) => once(keyOf(name, kind, level), () => (name === 'body' ? bodyOf(kind, level) : wornOf(name, kind, level)));

/* ---- how they are drawn ---- */
const ROW = {pal: 51, face: 63, trim: 64, joints: 65, go: 71, sit: 72, at: 73, wide: 74};      // what lies where in someone's row of the picture: three points to a bone, then the colours; the face's square and how large one is; the colour of the seams; hips, knees, ankles; how the skirt goes with the legs, and how it falls over the knees; where they stand (all of it is measured from there)
const HEAD = `
attribute vec4 aBones; attribute vec4 aWeights; attribute vec2 aPal; attribute float aFig;
uniform highp sampler2D uFigs;
varying vec3 vRest; varying vec3 vRestN; varying vec3 vTone; varying vec3 vSeam; varying vec4 vWhat;
vec4 tpFig(int x) { return texelFetch(uFigs, ivec2(x, int(aFig + 0.5)), 0); }
void tpBone(int b, float w, inout vec4 r0, inout vec4 r1, inout vec4 r2) { r0 += w * tpFig(3 * b); r1 += w * tpFig(3 * b + 1); r2 += w * tpFig(3 * b + 2); }
void tpPush(inout vec3 p, vec3 a, vec3 b, float ra, float rb, float s) {      // out of the way of a leg
  vec3 ab = b - a; float h = clamp(dot(p - a, ab) / max(dot(ab, ab), 0.0001), 0.0, 1.0); vec3 c = p - a - ab * h; float d = max(length(c), 0.0001), over = mix(ra, rb, h) * s - d, k = 0.045 * s;
  if (over > -k) p += c / d * (over > k ? over : (over + k) * (over + k) / (4.0 * k));
}
vec3 tpBody(vec3 at, vec3 facing, out vec3 turned) {
  vec4 r0 = vec4(0.0), r1 = vec4(0.0), r2 = vec4(0.0);
  tpBone(int(aBones.x + 0.5), aWeights.x, r0, r1, r2);
  if (aWeights.y > 0.0) tpBone(int(aBones.y + 0.5), aWeights.y, r0, r1, r2);
  if (aWeights.z > 0.0) tpBone(int(aBones.z + 0.5), aWeights.z, r0, r1, r2);
  int pal = int(aPal.x + 0.5); bool cloth = pal == ${PAL.skirt} || pal == ${PAL.apron}, hangs = cloth || (pal == ${PAL.cloak} && at.y < 1.2);
  if (cloth) {                                    // the side of a skirt that a leg goes towards goes with it; over the knees of whoever sits it falls down
    vec4 k = tpFig(${ROW.go}), sit = tpFig(${ROW.sit}); float down = smoothstep(0.0, 0.24, 0.955 - at.y), left = smoothstep(-0.10, 0.10, at.x), front = smoothstep(-0.07, 0.07, at.z), low = smoothstep(0.50, 0.40, at.y);
    at.z *= 1.0 - 0.55 * sit.z * down; at.x *= 1.0 - 0.30 * tpFig(${ROW.at}).w * down;            // (and lies flat on the legs)
    if (pal == ${PAL.apron}) at.z += (0.004 + 0.014 * sit.z) * smoothstep(1.02, 0.97, at.y);
    float wl = down * left * mix(k.y, k.x, front), wr = down * (1.0 - left) * mix(k.w, k.z, front), kl = low * left * sit.x, kr = low * (1.0 - left) * sit.y, over = 1.0 - kl - kr, rest = (1.0 - wl - wr) * over;
    if (wl + wr + kl + kr > 0.0005) { r0 *= rest; r1 *= rest; r2 *= rest; tpBone(${B.hipL}, wl * over, r0, r1, r2); tpBone(${B.hipR}, wr * over, r0, r1, r2); tpBone(${B.kneL}, kl, r0, r1, r2); tpBone(${B.kneR}, kr, r0, r1, r2); }
  }
  vec4 q = vec4(at, 1.0); vec3 p = vec3(dot(r0, q), dot(r1, q), dot(r2, q));
  turned = normalize(vec3(dot(r0.xyz, facing), dot(r1.xyz, facing), dot(r2.xyz, facing)));
  if (hangs && aPal.y > -0.5) {
    float s = tpFig(${ROW.face}).z, room = 0.026 * tpFig(${ROW.sit}).w, more = pal == ${PAL.cloak} ? 0.022 : pal == ${PAL.apron} ? 0.014 : 0.0; vec3 hl = tpFig(${ROW.joints}).xyz, kl = tpFig(${ROW.joints + 1}).xyz, al = tpFig(${ROW.joints + 2}).xyz, hr = tpFig(${ROW.joints + 3}).xyz, kr = tpFig(${ROW.joints + 4}).xyz, ar = tpFig(${ROW.joints + 5}).xyz;
    if (at.y < 0.93 || pal == ${PAL.cloak}) { tpPush(p, hl, kl, 0.100 + more + room, 0.080 + more, s); tpPush(p, hr, kr, 0.100 + more + room, 0.080 + more, s); if (at.y < 0.62) { tpPush(p, kl, al, 0.078 + more, 0.064 + more, s); tpPush(p, kr, ar, 0.078 + more, 0.064 + more, s); } }
    if (pal == ${PAL.cloak}) { float low = smoothstep(1.2, 0.4, at.y); p.xz += low * low * s * (0.012 + 0.07 * uWind) * vec2(sin(uTime * 2.1 + at.x * 7.0 + aFig), cos(uTime * 1.7 + at.x * 5.0 + aFig * 1.7)); }
  }
  return p + tpFig(${ROW.at}).xyz;
}`;
const LOOKS = `
uniform sampler2D uNoise; uniform sampler2D uBumps; uniform sampler2D uFaces; uniform vec2 uCell;
varying vec3 vRest; varying vec3 vRestN; varying vec3 vTone; varying vec3 vSeam; varying vec4 vWhat;
vec3 tpTilt = vec3(0.0); vec3 tpDx; vec3 tpDy; float tpSoft = 0.0; float tpShine = 0.0; vec3 tpHairWay = vec3(0.0, 1.0, 0.0);
/* A row of folds: h high, their phase at this place, and which way that grows how fast. */
float tpFolds(float h, float at, vec3 grows) { tpTilt += h * cos(at) * grows; return h * sin(at); }
vec3 tpMade(vec3 tone) {
  vec3 p = vRest, n = normalize(vRestN), an = abs(n); an /= an.x + an.y + an.z; float what = floor(vWhat.x + 0.5), edge = vWhat.y, side = p.x < 0.0 ? -1.0 : 1.0;
  tpDx = dFdx(p); tpDy = dFdy(p); float px = max(length(tpDx), length(tpDy)), near = 1.0 - smoothstep(0.008, 0.020, px);      // (px: how large one point of the picture is here)
  vec2 u = vec2(p.x + p.z * 0.72, p.y); vec4 a = texture2D(uNoise, u * vec2(1.15, 0.60) + 0.13), b = texture2D(uBumps, u * vec2(2.3, 1.5) + 0.41), c = texture2D(uNoise, u * vec2(6.1, 5.3));
  float fuzz = texture2D(uNoise, (p.xy - vec2(0.0, 1.475)) * 9.0 + p.z * 7.0).r;      // (every picture is looked up out here, before it is known what this is a piece of: inside a branch a graphics card may take the wrong size of it)
  // which way hair falls: from the crown of the head down all round it; or drawn back to where it is tied
  vec3 q = p - vec3(0.0, 1.475, 0.0); bool drawn = edge > 0.5 && edge < 1.5; float fall = drawn ? q.y - 0.150 : q.z + (edge > 1.5 ? 0.150 : 0.030 + 0.30 * (q.y - 0.120)), round2 = max(q.x * q.x + fall * fall, 0.0009), turn = atan(abs(q.x), fall);
  vec3 grows = (drawn ? vec3(side * fall, -abs(q.x), 0.0) : vec3(side * fall, edge > 1.5 ? 0.0 : -0.30 * abs(q.x), -abs(q.x))) / round2; float way = drawn ? q.z : q.y;
  vec4 hs = texture2D(uNoise, vec2(turn * 0.62, way * 0.55) + 0.2), hf = texture2D(uNoise, vec2(turn * 2.3, way * 0.9) + 0.6);
  vec2 f = (p.xy - vec2(-0.075, 1.450)) / vec2(0.150, 0.160); vec4 pic = texture2D(uFaces, vWhat.zw + clamp(f, 0.012, 0.988) * uCell);
  if (what < 0.5) {                              // skin; in front of the head the face; and fine hairs where the hair begins
    vec2 k = vec2(abs(p.x) - 0.040, q.y - 0.056); vec3 tip = q - vec3(0.0, 0.056, 0.107); float warm = 0.5 * exp(-dot(k, k) / 0.00050) * step(0.03, p.z) + 0.5 * exp(-dot(tip, tip) / 0.00016) + 0.45 * smoothstep(0.075, 0.085, abs(p.x)) * step(1.5, p.y);
    tone = mix(tone, tone * vec3(1.05, 0.80, 0.77), warm * 0.8) * (0.975 + 0.05 * c.g);
    float here = step(abs(f.x - 0.5), 0.485) * step(abs(f.y - 0.5), 0.485) * smoothstep(0.034, 0.046, p.z);
    tone = mix(tone, vSeam, 0.72 * smoothstep(-0.0030, 0.0065, edge + 0.004 * (fuzz - 0.5)));
    tone = mix(tone, pic.rgb, pic.a * here); tpSoft = 0.30;
  } else if (what > ${PAL.hair - 0.5} && what < ${PAL.hair + 0.5}) {
    float n1 = 1.0 - smoothstep(0.004, 0.010, px), n2 = 1.0 - smoothstep(0.0015, 0.0045, px), h = tpFolds(0.0011 * n1, turn * 21.0 + 4.0 * hs.r + 6.0 * way, 21.0 * grows) + tpFolds(0.0005 * n2, turn * 57.0 + 5.0 * hs.g, 57.0 * grows);
    tone *= mix(0.98, 0.80 + 0.36 * hf.g, n1) * (1.0 + 95.0 * h); tpShine = 0.50; tpSoft = 0.14; tpHairWay = drawn ? vec3(0.0, 0.25, 0.97) : normalize(mix(vec3(0.0, 1.0, 0.0), vec3(0.0, 0.1, 1.0), smoothstep(0.35, 0.8, an.y)));
  } else if (what > ${PAL.shoes - 0.5} && what < ${PAL.shoes + 0.5}) {
    float h = tpFolds(0.0014 * near * smoothstep(0.03, 0.09, p.y), p.y * 120.0 + 3.0 * sin(p.z * 46.0), vec3(0.0, 120.0, 138.0 * cos(p.z * 46.0)));
    tone *= (0.84 + 0.30 * c.g) * mix(0.50, 1.0, smoothstep(0.0110, 0.0140, edge)) * (0.80 + 0.20 * smoothstep(0.0, 0.10, edge)) * (1.0 + 70.0 * h);
  } else if (what > ${PAL.hat - 0.5} && what < ${PAL.hat + 0.5}) {      // plaited straw
    float r = length(p.xz - vec2(0.0, -0.012)); tone *= 0.88 + 0.20 * c.g + 0.10 * sin(r * 620.0) * (1.0 - smoothstep(0.0016, 0.0042, px));
  } else {
    float soft = max(px * 0.6, 0.0006), seam = 1.0 - smoothstep(0.0180 - soft, 0.0180 + soft, edge), line = smoothstep(0.0240, 0.0252, edge) * (1.0 - smoothstep(0.0278, 0.0290, edge)) * (1.0 - smoothstep(0.0015, 0.0040, px)), h = 0.0, r2 = max(dot(p.xz, p.xz), 0.0025), ph = atan(p.x, p.z); vec3 dph = vec3(p.z, 0.0, -p.x) / r2;
    if (what > ${PAL.skirt + 0.5} && what < ${PAL.apron - 0.5}) seam = line = 0.0;      // (trousers and belts have none)
    if (what > ${PAL.apron - 0.5} && what < ${PAL.apron + 0.5}) { seam = 0.0; tone *= 1.0 - 0.22 * smoothstep(0.010, 0.0112, edge) * (1.0 - smoothstep(0.0128, 0.0140, edge)) * (1.0 - smoothstep(0.0012, 0.0030, px)); line = 0.0; }
    if (what > ${PAL.cloak - 0.5} && what < ${PAL.cloak + 0.5}) line = 0.0;
    if (what > ${PAL.scarf - 0.5} && what < ${PAL.scarf + 0.5}) { seam = step(0.5, fract(edge * 14.0)) * step(edge, 0.09); line = 0.0; }
    if (what < ${PAL.tunic + 0.5}) {             // gathered at the waist; and round the arms, above the elbow and the wrist
      float w = (p.y - 1.0) / 0.085, g = exp(-w * w) * (1.0 - smoothstep(0.19, 0.21, abs(p.x))), l = dot(vec2(abs(p.x) - 0.17, p.y - ${SHO_Y.toFixed(3)}), vec2(${SIN.toFixed(4)}, -${COS.toFixed(4)})), arm = smoothstep(0.04, 0.12, l) * smoothstep(0.19, 0.22, abs(p.x)) * (0.45 + 0.55 * max(smoothstep(0.13, 0.22, l) * smoothstep(0.34, 0.27, l), smoothstep(0.36, 0.45, l)));
      h += tpFolds(0.0024 * near * g, 17.0 * ph + 1.6 * sin(3.0 * ph) + 2.5 * a.r, 17.0 * dph) + tpFolds(0.0021 * near * arm, l * 84.0 + 2.4 * sin(p.z * 44.0 + side) + 6.0 * a.g, vec3(side * ${(84 * SIN).toFixed(2)}, -${(84 * COS).toFixed(2)}, 105.0 * cos(p.z * 44.0 + side)));
      h += tpFolds(0.0011 * near * (1.0 - arm) * smoothstep(1.06, 1.20, p.y) * smoothstep(0.35, 0.65, a.g), (abs(p.x) * 0.9 - p.y) * 40.0 + 4.0 * a.r, vec3(side * 36.0, -40.0, 0.0));
    } else if (what > ${PAL.legs - 0.5} && what < ${PAL.legs + 0.5}) {
      float w = (p.y - 0.45) / 0.09, v = (p.y - 0.20) / 0.07, g = exp(-w * w) + exp(-v * v); h += tpFolds(0.0017 * near * (0.04 + g) * smoothstep(0.30, 0.75, a.g), p.y * 88.0 + 2.8 * sin(p.z * 34.0 + p.x * 26.0) + 13.0 * a.r, vec3(73.0 * cos(p.z * 34.0 + p.x * 26.0), 88.0, 95.0 * cos(p.z * 34.0 + p.x * 26.0)));
    } else if (what < ${PAL.skirt + 0.5} || what > ${PAL.apron - 0.5}) {
      float g = 0.35 + 0.65 * smoothstep(1.0, 0.85, p.y); if (what > ${PAL.cloak - 0.5}) g = smoothstep(1.40, 1.15, p.y); if (what > ${PAL.scarf - 0.5}) g = 0.0;
      h += tpFolds(0.0019 * near * g, 23.0 * ph + 2.4 * a.r, 23.0 * dph) + tpFolds(0.0009 * near * g, 38.0 * ph + 3.0 * a.g, 38.0 * dph);
      if (what > ${PAL.scarf - 0.5}) h += tpFolds(0.0016 * near, (p.x * 0.35 + p.y) * 150.0 + 4.0 * a.r, vec3(52.0, 150.0, 0.0));
    }
    tone = mix(tone, vSeam, max(seam, line));
    tone *= (0.92 + 0.16 * a.g) * (0.96 + 0.08 * c.g) * (1.0 + 62.0 * h); tpTilt += vec3(b.r - 0.5, b.g - 0.5, b.r - 0.5) * 0.10 * near; tpSoft = 0.06;
    if (edge < -0.5) tone *= 0.35;               // (inside a skirt)
  }
  return tone;
}`;
const SOFT = THREE.ShaderChunk.lights_lambert_pars_fragment.replace('float dotNL = saturate( dot( geometryNormal, directLight.direction ) );', 'float dotNL = saturate( ( dot( geometryNormal, directLight.direction ) + tpSoft ) / ( 1.0 + tpSoft ) ) * ( 1.0 + tpShine * pow( max( 0.0, 1.0 - pow( dot( normalize( directLight.direction + geometryViewDir ), normalize( ( viewMatrix * vec4( tpHairWay, 0.0 ) ).xyz ) ), 2.0 ) ), 24.0 ) );');
function materials(o) {
  const own = {uFigs: {value: o.figs}, uFaces: {value: o.faces}, uCell: {value: new THREE.Vector2(...o.cell)}, uNoise: air.noise, uBumps: air.bumps, uWind: air.wind, uTime: air.time};
  const mat = new THREE.MeshLambertMaterial({color: 0xffffff});
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, own);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uWind; uniform float uTime;\n' + HEAD)
      .replace('#include <beginnormal_vertex>', `vec3 objectNormal; vec3 tpPlace = tpBody(position, normal, objectNormal); vRest = position; vRestN = normal; vTone = tpFig(${ROW.pal} + int(aPal.x + 0.5)).rgb; vSeam = aPal.x < 0.5 ? tpFig(${ROW.trim + 0}).a > 0.5 ? tpFig(${ROW.pal + PAL.hair}).rgb : vTone : tpFig(${ROW.trim}).rgb; vWhat = vec4(aPal, tpFig(${ROW.face}).xy);`)
      .replace('#include <begin_vertex>', 'vec3 transformed = tpPlace;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + LOOKS).replace('#include <color_fragment>', 'diffuseColor.rgb = tpMade(vTone);').replace('#include <lights_lambert_pars_fragment>', SOFT)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 seen = - vViewPosition, sx = dFdx(seen), sy = dFdy(seen), r1 = cross(sy, normal), r2 = cross(normal, sx); float whole = dot(sx, r1);
        vec3 lean = sign(whole) * (dot(tpTilt, tpDx) * r1 + dot(tpTilt, tpDy) * r2);
        if (abs(whole) > 1e-14) normal = normalize(abs(whole) * normal - lean); }`);
    lamplit(sh);
  };
  mat.customProgramCacheKey = () => 'people';
  const depth = new THREE.MeshDepthMaterial();
  depth.onBeforeCompile = sh => { Object.assign(sh.uniforms, own); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uWind; uniform float uTime;\n' + HEAD).replace('#include <begin_vertex>', 'vec3 tpN; vec3 transformed = tpBody(position, normal, tpN); vRest = position; vRestN = normal; vTone = vec3(0.0); vSeam = vec3(0.0); vWhat = vec4(0.0);'); };
  depth.customProgramCacheKey = () => 'peopleshade';
  return {mat, depth};
}

/* Everybody's bodies, in `group`. o: {most, faces (the sheet they share), cell ([how wide, how high one square of it is])}.
   A shape takes a few hundredths of a second to make when it is first needed. While the picture runs they are made a few at a
   time, and until then someone is drawn a little coarser; `all.now = true` makes them all at once (a portrait, a single picture). */
export function makeBodies(group, o) {
  const data = new Float32Array(ROW.wide * o.most * 4), figs = new THREE.DataTexture(data, ROW.wide, o.most, THREE.RGBAFormat, THREE.FloatType);
  const {mat, depth} = materials({figs, faces: o.faces, cell: o.cell}), meshes = new Map(), m4 = new THREE.Matrix4(), wideM = new THREE.Matrix4();
  let n = 0, spent = 0, foot = [0, 0, 0];
  const wear = (name, kind, level, unseen = false) => {        // (unseen: for the shadow alone. Whoever is drawn in full throws the shadow of the next coarser shape: nobody sees the difference)
    if (level === 0 && !all.now && !kept.has(keyOf(name, kind, 1))) level = 1;
    if (!all.now && !kept.has(keyOf(name, kind, level))) {
      if (spent > 9) { let l = level; while (l < 2 && !kept.has(keyOf(name, kind, l))) l++; if (!kept.has(keyOf(name, kind, l))) l = 2; level = l; }
      if (!kept.has(keyOf(name, kind, level))) { const t = performance.now(); made(name, kind, level); spent += performance.now() - t; }
    }
    const key = keyOf(name, kind, level) + (unseen ? ':shade' : ''); let m = meshes.get(key);
    if (!m) {
      const base = made(name, kind, level), g = new THREE.InstancedBufferGeometry(), who = new THREE.InstancedBufferAttribute(new Float32Array(o.most), 1); who.setUsage(THREE.DynamicDrawUsage);
      for (const k in base.attributes) g.setAttribute(k, base.attributes[k]); g.setIndex(base.index); g.setAttribute('aFig', who); g.instanceCount = 0;
      const mesh = new THREE.Mesh(g, mat); mesh.customDepthMaterial = depth; mesh.castShadow = level > 0; mesh.receiveShadow = true; mesh.name = 'people:' + key; group.add(small(mesh)); if (unseen) shadeOnly(mesh, 0);
      meshes.set(key, m = {mesh, who, count: 0, unseen});
    }
    m.who.array[m.count++] = n;
    if (level === 0) wear(name, kind, 1, true);
  };
  const texel = (x, a, b, c, d = 0) => { const k = 4 * (n * ROW.wide + x); data[k] = a; data[k + 1] = b; data[k + 2] = c; data[k + 3] = d; };
  const bone = (i, J, undo, sx, sy, sz) => {
    m4.copy(J); if (sx !== 1 || sy !== 1 || sz !== 1) m4.multiply(wideM.makeScale(sx, sy, sz)); m4.multiply(undo[i]);
    const e = m4.elements; for (let r = 0; r < 3; r++) texel(3 * i + r, e[r], e[r + 4], e[r + 8], e[r + 12] - foot[r]);
  };
  const mixed = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), clamp = v => Math.min(1, Math.max(0, v));
  const all = {
    now: false, meshes,
    start() { n = 0; spent = 0; for (const m of meshes.values()) m.count = 0; },
    /* One more of them. L: their look; P: how they hold themselves; J: their joints; s: how large they are (1: 1.72 m);
       cell: where their face is on the sheet; level: how fine; cold: whether everybody has long sleeves just now. */
    add(L, P, J, s, cell, level, cold) {
      if (n >= o.most) return;
      const w = L.wide, kid = L.kid ? 1.22 : 1, kind = kindOf(L), d = w * (L.she ? 0.98 : 1.04), {undo} = restOf(kind);
      foot = J.root.elements.slice(12, 15); texel(ROW.at, foot[0], foot[1], foot[2], P.roll ? P.flat : 0);
      bone(B.pelvis, J.pelvis, undo, w, 1, w); bone(B.torso, J.torso, undo, w, 1, d); bone(B.head, J.head, undo, kid, kid, kid); bone(B.skirt, J.skirt, undo, w, 1, w); bone(B.cloak, J.cloak, undo, w, 1, w);
      for (const [a, b, c, e, f, g, S2] of [['shoL', 'elbL', 'hanL', 'hipL', 'kneL', 'ankL', 0], ['shoR', 'elbR', 'hanR', 'hipR', 'kneR', 'ankR', 3]]) {
        bone(B[a], J[a], undo, w, 1, w); bone(B[b], J[b], undo, w, 1, w); bone(B[c], J[c], undo, 1, 1, 1); bone(B[e], J[e], undo, w, 1, w); bone(B[f], J[f], undo, w, 1, w); bone(B[g], J[g], undo, 1, 1, 1);
        [e, f, g].forEach((k, i) => { const q = J[k].elements; texel(ROW.joints + S2 + i, q[12] - foot[0], q[13] - foot[1], q[14] - foot[2]); });
      }
      const go = (a, b) => Math.min(0.92, Math.max(0, (a - b) / 0.42)), hl = lap(P.hipL), hr = lap(P.hipR), sk = (hl + hr) * 0.43, bent = (h, k) => clamp((h - 0.45) / 0.55) * clamp((k - 0.35) / 0.7) * clamp((2.3 - k) / 0.4) * clamp((1.75 - h) / 0.2);      // (over the knees of whoever sits on a chair it falls down; whoever kneels has it before their knees on the ground)
      texel(ROW.go, go(hl, sk), go(sk, hl), go(hr, sk), go(sk, hr)); texel(ROW.sit, bent(P.hipL, P.kneeL), bent(P.hipR, P.kneeR), Math.max(P.flat, clamp((Math.min(hl, hr) - 0.6) / 0.5)), clamp((Math.max(P.hipL, P.hipR) - 0.35) / 0.4));
      const tone = (i, c) => { const q = lin(c); texel(ROW.pal + i, q[0], q[1], q[2]); };
      tone(PAL.skin, L.skin); tone(PAL.tunic, L.tunic); tone(PAL.skirt, L.she ? L.skirt : L.tunic.map(v => v * 0.92)); tone(PAL.legs, L.legs); tone(PAL.shoes, L.shoes); tone(PAL.hair, L.hair); tone(PAL.belt, [78, 56, 40]); tone(PAL.apron, L.apron || [232, 226, 210]); tone(PAL.cloak, L.cloak || L.tunic); tone(PAL.scarf, L.scarf || L.tunic); tone(PAL.hat, L.hat || [214, 188, 120]); tone(PAL.band, L.hat ? L.band : [196, 164, 92]);
      const c = lin(L.trim || mixed(L.tunic, [240, 230, 204], 0.62)); texel(ROW.trim, c[0], c[1], c[2], L.style === 'bald' ? 0 : 1); texel(ROW.face, cell[0], cell[1], s);
      wear('body', kind, level);
      if (L.sleeves || cold) wear('cuffs', kind, level);
      wear('hair:' + (L.style || 'short') + (L.hat ? '^' : ''), kind, level);
      if (L.beard) wear(L.old ? 'beardLong' : 'beard', kind, level);
      if (L.belt && !L.apron) wear('belt', kind, level);
      if (L.apron) wear('apron', kind, level);
      if (L.cloak) wear('cloak', kind, level);
      if (L.scarf) wear('scarf', kind, level);
      if (L.hat) wear('hat', kind, level);
      n++;
    },
    done() {
      let faces = 0; for (const m of meshes.values()) { m.mesh.visible = m.count > 0; m.mesh.geometry.instanceCount = m.count; if (m.count) { m.who.clearUpdateRanges(); m.who.addUpdateRange(0, m.count); m.who.needsUpdate = true; if (!m.unseen) faces += m.count * m.mesh.geometry.index.count / 3; } }
      figs.needsUpdate = n > 0;
      return faces;
    },
    dispose() { for (const m of meshes.values()) m.mesh.geometry.dispose(); mat.dispose(); depth.dispose(); figs.dispose(); },
  };
  return all;
}
