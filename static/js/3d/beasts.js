/* The animals' bodies: each kind modelled in one piece (sculpt.js) as it is built, with a skull and a muzzle, shoulders
   and haunches, hocks and paws or hooves, and a fleece on a sheep; under it a skeleton of fifteen bones, set for every
   picture by what the animal does (it walks four-footed in step with the ground it covers, grazes, lies down, sits).
   Everything of one kind shares its shape, in three finenesses; what makes one animal that one (how its bones lie, its
   colours) is a row of a small picture the graphics card reads: as the people are drawn (body.js).

   animals.js draws them in the lighter picture, out of a few round parts. */
import { THREE, air, lamplit, lin, small } from './kit.js';
import { ball, rod, soft, join, step, skin } from './sculpt.js';

/* The skeleton: which bone hangs on which. */
const BONE = {rump: 0, chest: 1, neck: 2, head: 3, tail: 4, tip: 5, fl: 6, fL: 7, fr: 8, fR: 9, hl: 10, hL: 11, hr: 12, hR: 13, jaw: 14}, BONES = 15, B = BONE;
/* What a point of the body is made of: fur, fleece, bare and dark (hoof, claw, nose), an eye, horn. */
const FUR = 0, WOOL = 1, BARE = 2, EYE = 3, HORN = 4;

/* ---- how each kind is built. Metres, standing, its feet at 0, looking along +z. ----
   trunk: masses from the haunches to the breast: [y, z, half its width, half its height, half its length]; neck: [y, z] at
   the shoulders, [y, z] at the head, how thick at either end; skull: [y, z, half width, height, length]; muzzle: [y, z, y, z,
   how thick at either end]; ear: {at: [x, y, z], to: [x, y, z], r}; fore, hind: the joints of a leg from the top:
   [[y, z, how thick], …] (shoulder or hip, elbow or knee, wrist or hock, foot), x: how far out they stand; foot: [half width,
   half height, half length]; tail: [y, z, how thick] from its root; eye: [x, y, z, r]. The colours: coat, face, belly, legs, mark. */
const KIND = {
  sheep: {trunk: [[0.60, -0.29, 0.165, 0.175, 0.20], [0.585, -0.03, 0.185, 0.190, 0.30], [0.595, 0.23, 0.165, 0.200, 0.22]], neck: [0.67, 0.33, 0.865, 0.545, 0.105, 0.075], skull: [0.905, 0.615, 0.068, 0.078, 0.095], muzzle: [0.892, 0.665, 0.812, 0.810, 0.056, 0.040], jaw: [0.845, 0.640, 0.785, 0.775, 0.040, 0.026],
    ear: {at: [0.060, 0.930, 0.580], to: [0.185, 0.895, 0.560], r: 0.032, flat: 'y'}, fore: [[0.56, 0.25, 0.066], [0.38, 0.215, 0.046], [0.235, 0.240, 0.027], [0.055, 0.245, 0.021]], hind: [[0.56, -0.27, 0.090], [0.40, -0.225, 0.064], [0.265, -0.360, 0.027], [0.055, -0.325, 0.022]], x: 0.098, foot: [0.030, 0.034, 0.042], hoof: true,
    tail: [[0.665, -0.445, 0.036], [0.60, -0.490, 0.036], [0.50, -0.500, 0.028]], eye: [0.057, 0.925, 0.672, 0.0125], wool: true, coat: [240, 234, 220], face: [66, 58, 52], belly: [226, 216, 200], legs: [66, 58, 52], mark: [44, 38, 34], eyes: [186, 146, 72]},
  shorn: {like: 'sheep', wool: false, coat: [222, 208, 192], belly: [232, 220, 206]},
  wolf: {trunk: [[0.655, -0.34, 0.108, 0.120, 0.18], [0.660, -0.06, 0.108, 0.112, 0.30], [0.620, 0.24, 0.122, 0.192, 0.23]], neck: [0.690, 0.38, 0.860, 0.600, 0.120, 0.090], skull: [0.905, 0.665, 0.084, 0.082, 0.098], muzzle: [0.890, 0.720, 0.845, 0.890, 0.052, 0.033], jaw: [0.860, 0.700, 0.818, 0.855, 0.034, 0.020],
    ear: {at: [0.048, 0.965, 0.625], to: [0.066, 1.075, 0.615], r: 0.034, flat: 'z', sharp: true}, fore: [[0.60, 0.27, 0.074], [0.44, 0.215, 0.048], [0.235, 0.250, 0.030], [0.060, 0.265, 0.025]], hind: [[0.62, -0.33, 0.092], [0.44, -0.270, 0.066], [0.265, -0.430, 0.027], [0.055, -0.375, 0.024]], x: 0.082, foot: [0.036, 0.028, 0.056],
    tail: [[0.690, -0.500, 0.036], [0.560, -0.600, 0.062], [0.360, -0.655, 0.058], [0.270, -0.650, 0.022]], eye: [0.046, 0.918, 0.735, 0.0115], ruff: [0.70, 0.42, 0.135, 0.155, 0.115], coat: [138, 130, 120], face: [150, 142, 130], belly: [218, 211, 198], legs: [182, 168, 148], mark: [44, 41, 42], eyes: [206, 158, 62]},
  dog: {trunk: [[0.422, -0.235, 0.082, 0.088, 0.125], [0.428, -0.04, 0.080, 0.080, 0.20], [0.400, 0.165, 0.094, 0.134, 0.155]], neck: [0.460, 0.250, 0.610, 0.375, 0.074, 0.060], skull: [0.655, 0.420, 0.072, 0.072, 0.082], muzzle: [0.634, 0.470, 0.604, 0.578, 0.046, 0.034], jaw: [0.608, 0.455, 0.582, 0.550, 0.028, 0.018],
    ear: {at: [0.054, 0.690, 0.400], to: [0.092, 0.600, 0.410], r: 0.034, flat: 'x'}, fore: [[0.40, 0.185, 0.050], [0.29, 0.155, 0.034], [0.155, 0.172, 0.023], [0.042, 0.180, 0.020]], hind: [[0.41, -0.225, 0.064], [0.30, -0.185, 0.045], [0.175, -0.290, 0.020], [0.040, -0.258, 0.019]], x: 0.064, foot: [0.028, 0.022, 0.040],
    tail: [[0.465, -0.345, 0.024], [0.560, -0.420, 0.026], [0.640, -0.400, 0.022], [0.670, -0.340, 0.012]], eye: [0.038, 0.662, 0.478, 0.0105], coat: [176, 128, 78], face: [170, 122, 74], belly: [240, 232, 216], legs: [236, 226, 208], mark: [72, 50, 34], eyes: [92, 56, 30]},
  bear: {trunk: [[0.800, -0.46, 0.290, 0.300, 0.34], [0.760, -0.04, 0.305, 0.330, 0.46], [0.830, 0.40, 0.280, 0.325, 0.33]], neck: [0.880, 0.60, 0.900, 0.860, 0.225, 0.165], skull: [0.930, 0.960, 0.140, 0.135, 0.150], muzzle: [0.885, 1.050, 0.850, 1.205, 0.082, 0.058], jaw: [0.835, 1.020, 0.805, 1.140, 0.055, 0.036],
    ear: {at: [0.100, 1.045, 0.900], to: [0.122, 1.095, 0.895], r: 0.045, flat: 'z'}, fore: [[0.78, 0.44, 0.160], [0.52, 0.360, 0.115], [0.260, 0.400, 0.085], [0.080, 0.420, 0.078]], hind: [[0.78, -0.50, 0.195], [0.50, -0.420, 0.140], [0.240, -0.570, 0.078], [0.075, -0.520, 0.076]], x: 0.190, foot: [0.088, 0.055, 0.130], claws: true,
    tail: [[0.930, -0.790, 0.050], [0.880, -0.850, 0.045]], eye: [0.066, 0.955, 1.075, 0.0150], coat: [112, 78, 50], face: [150, 114, 78], belly: [96, 66, 44], legs: [78, 54, 38], mark: [48, 36, 28], eyes: [84, 52, 30]},
  fox: {trunk: [[0.334, -0.190, 0.064, 0.070, 0.105], [0.336, -0.03, 0.064, 0.066, 0.17], [0.320, 0.140, 0.072, 0.104, 0.125]], neck: [0.365, 0.210, 0.455, 0.325, 0.066, 0.050], skull: [0.482, 0.365, 0.052, 0.048, 0.056], muzzle: [0.472, 0.402, 0.448, 0.505, 0.030, 0.0145], jaw: [0.458, 0.390, 0.436, 0.480, 0.020, 0.010],
    ear: {at: [0.033, 0.520, 0.345], to: [0.050, 0.600, 0.338], r: 0.027, flat: 'z', sharp: true}, fore: [[0.31, 0.155, 0.038], [0.225, 0.130, 0.025], [0.120, 0.145, 0.016], [0.030, 0.152, 0.014]], hind: [[0.325, -0.180, 0.050], [0.225, -0.150, 0.034], [0.135, -0.235, 0.0145], [0.030, -0.205, 0.0135]], x: 0.048, foot: [0.020, 0.015, 0.031],
    tail: [[0.360, -0.285, 0.024], [0.285, -0.370, 0.048], [0.205, -0.490, 0.052], [0.175, -0.600, 0.022]], eye: [0.030, 0.488, 0.412, 0.0078], coat: [208, 108, 44], face: [214, 118, 52], belly: [244, 236, 222], legs: [58, 42, 36], mark: [54, 38, 32], eyes: [206, 146, 54]},
  deer: {trunk: [[0.945, -0.42, 0.132, 0.155, 0.22], [0.925, -0.06, 0.138, 0.152, 0.36], [0.905, 0.30, 0.132, 0.208, 0.25]], neck: [1.000, 0.45, 1.340, 0.690, 0.130, 0.060], skull: [1.392, 0.758, 0.069, 0.077, 0.104], muzzle: [1.378, 0.820, 1.300, 0.995, 0.052, 0.036], jaw: [1.338, 0.795, 1.276, 0.952, 0.036, 0.024],
    ear: {at: [0.056, 1.440, 0.705], to: [0.170, 1.500, 0.690], r: 0.036, flat: 'z', sharp: true}, fore: [[0.88, 0.34, 0.078], [0.66, 0.285, 0.050], [0.375, 0.315, 0.0245], [0.065, 0.320, 0.0190]], hind: [[0.92, -0.40, 0.110], [0.68, -0.330, 0.072], [0.440, -0.510, 0.0260], [0.065, -0.450, 0.0195]], x: 0.092, foot: [0.028, 0.040, 0.042], hoof: true,
    tail: [[1.010, -0.620, 0.034], [0.930, -0.665, 0.032], [0.870, -0.665, 0.016]], eye: [0.058, 1.410, 0.812, 0.0150], coat: [170, 116, 70], face: [156, 108, 68], belly: [226, 206, 176], legs: [142, 100, 64], mark: [52, 40, 32], eyes: [58, 36, 22]},
  cat: {trunk: [[0.205, -0.115, 0.048, 0.052, 0.075], [0.200, -0.01, 0.050, 0.054, 0.110], [0.200, 0.095, 0.048, 0.060, 0.080]], neck: [0.225, 0.130, 0.280, 0.185, 0.040, 0.036], skull: [0.300, 0.210, 0.041, 0.038, 0.041], muzzle: [0.290, 0.235, 0.284, 0.250, 0.019, 0.016], jaw: [0.278, 0.225, 0.274, 0.240, 0.014, 0.012],
    ear: {at: [0.026, 0.328, 0.205], to: [0.033, 0.366, 0.200], r: 0.017, flat: 'z', sharp: true}, fore: [[0.19, 0.095, 0.026], [0.135, 0.080, 0.018], [0.070, 0.088, 0.0125], [0.018, 0.092, 0.0115]], hind: [[0.20, -0.110, 0.034], [0.135, -0.085, 0.024], [0.078, -0.140, 0.0115], [0.018, -0.118, 0.0110]], x: 0.030, foot: [0.0155, 0.0110, 0.0220],
    tail: [[0.225, -0.180, 0.013], [0.250, -0.255, 0.0135], [0.330, -0.300, 0.0130], [0.390, -0.275, 0.0085]], eye: [0.0185, 0.306, 0.243, 0.0068], coat: [112, 102, 94], face: [120, 110, 100], belly: [228, 220, 208], legs: [222, 212, 200], mark: [60, 54, 50], eyes: [150, 176, 84]},
  mouse: {trunk: [[0.046, -0.040, 0.034, 0.036, 0.046], [0.045, 0.000, 0.034, 0.036, 0.050], [0.042, 0.040, 0.027, 0.029, 0.036]], neck: [0.045, 0.055, 0.050, 0.078, 0.024, 0.021], skull: [0.052, 0.086, 0.021, 0.020, 0.024], muzzle: [0.047, 0.098, 0.040, 0.120, 0.013, 0.0055], jaw: [0.040, 0.094, 0.037, 0.108, 0.008, 0.005],
    ear: {at: [0.014, 0.066, 0.074], to: [0.024, 0.082, 0.070], r: 0.0135, flat: 'z'}, fore: [[0.034, 0.036, 0.011], [0.024, 0.030, 0.008], [0.013, 0.036, 0.0055], [0.005, 0.042, 0.0050]], hind: [[0.038, -0.038, 0.018], [0.026, -0.028, 0.013], [0.012, -0.046, 0.0062], [0.005, -0.038, 0.0055]], x: 0.020, foot: [0.0062, 0.0046, 0.0110],
    tail: [[0.034, -0.082, 0.0060], [0.020, -0.120, 0.0048], [0.014, -0.180, 0.0038], [0.018, -0.235, 0.0026]], eye: [0.0125, 0.057, 0.097, 0.0036], coat: [142, 128, 114], face: [146, 132, 118], belly: [214, 204, 192], legs: [222, 176, 164], mark: [222, 176, 164], eyes: [20, 16, 14]},
};
for (const k in KIND) if (KIND[k].like) KIND[k] = {...KIND[KIND[k].like], ...KIND[k]};
export const beastOf = a => (a.kind === 'sheep' && a.bare ? 'shorn' : KIND[a.kind] ? a.kind : 'sheep');

/* The masses of one kind, each with the bone it lies on: [bone, how softly it runs into the rest, f, what it is made of]. */
function massesOf(K) {
  const out = [], put = (b, k, f, made = FUR) => out.push([b, k, f, made]), u = K.trunk[1][2], far = K.trunk[0], mid = K.trunk[1], fore = K.trunk[2], both = fn => { fn(1, 0); fn(-1, 2); };
  put(B.rump, 0, ball(0, far[0], far[1], far[2], far[3], far[4])); put(-1, u * 0.7, ball(0, mid[0], mid[1], mid[2], mid[3], mid[4])); put(B.chest, u * 0.7, ball(0, fore[0], fore[1], fore[2], fore[3], fore[4]));      // (-1: half and half, by where it is)
  const [ny, nz, hy, hz, n0, n1] = K.neck; put(B.neck, u * 0.55, rod([0, ny, nz], [0, hy, hz], n0, n1)); if (K.ruff) put(B.neck, u * 0.5, ball(0, ...K.ruff));
  const [sy, sz, sw, sh, sl] = K.skull, [my, mz, ty, tz, m0, m1] = K.muzzle, [jy, jz, ky, kz, j0, j1] = K.jaw;
  put(B.head, n1 * 0.6, ball(0, sy, sz, sw, sh, sl)); put(B.head, sw * 0.45, rod([0, my, mz], [0, ty, tz], m0, m1)); put(B.jaw, sw * 0.25, rod([0, jy, jz], [0, ky, kz], j0, j1)); put(B.head, m1 * 0.35, ball(0, ty + m1 * 0.48, tz + m1 * 0.62, m1 * 0.62, m1 * 0.46, m1 * 0.52), BARE);      // (its nose)
  both((s, o) => {
    put(B.head, sw * 0.35, ball(s * K.eye[0] * 0.92, K.eye[1] + sh * 0.16, K.eye[2] - sl * 0.06, sw * 0.26, sh * 0.15, sl * 0.26));      // the brow over the eye
    const {at, to, r, flat, sharp} = K.ear, thin = sharp ? 0.54 : 0.34, a = [s * at[0], at[1], at[2]], b = [s * to[0], to[1], to[2]], line = rod(a, b, r, sharp ? r * 0.18 : r * 0.72), c = a.map((v, i) => (v + b[i]) / 2);      // an ear: a limb pressed flat
    put(B.head, r * 0.4, flat === 'y' ? (x, y, z) => line(x, a[1] + (b[1] - a[1]) * ((x - a[0]) / (b[0] - a[0])) + (y - (a[1] + (b[1] - a[1]) * ((x - a[0]) / (b[0] - a[0])))) / thin, z) * thin : flat === 'x' ? (x, y, z) => line(c[0] + (x - c[0] - (b[0] - a[0]) * ((y - c[1]) / (b[1] - a[1]))) / thin + (b[0] - a[0]) * ((y - c[1]) / (b[1] - a[1])), y, z) * thin : (x, y, z) => line(x, y, c[2] + (z - c[2]) / thin) * thin);
    const [e, w, h, f] = [K.fore[0], K.fore[1], K.fore[2], K.fore[3]], X = s * K.x, P = (q, inn = 1) => [X * inn, q[0], q[1]];
    put(B.fl + o, u * 0.45, ball(X * 0.80, e[0] * 0.52 + w[0] * 0.48 + e[2] * 0.25, e[1] * 0.55 + w[1] * 0.45, e[2] * 0.66, (e[0] - w[0]) * 0.58 + e[2] * 0.25, e[2] * 1.16)); put(B.fl + o, u * 0.42, rod(P(e, 0.86), P(w), e[2] * 0.9, w[2])); put(B.fl + o, w[2] * 0.5, rod(P(w), P(h), w[2], h[2])); put(B.fL + o, h[2] * 0.7, ball(X, h[0], h[1], h[2] * 1.16, h[2] * 1.3, h[2] * 1.12)); put(B.fL + o, h[2] * 0.6, rod(P(h), P(f), h[2] * 0.94, f[2]));
    const [E, W, H, F] = [K.hind[0], K.hind[1], K.hind[2], K.hind[3]]; put(B.hl + o, u * 0.45, ball(X * 0.80, E[0] * 0.56 + W[0] * 0.44, E[1] * 0.60 + W[1] * 0.40 - E[2] * 0.12, E[2] * 0.62, (E[0] - W[0]) * 0.60 + E[2] * 0.25, E[2] * 1.22)); put(B.hl + o, u * 0.42, rod(P(E, 0.84), P(W), E[2] * 0.86, W[2])); put(B.hl + o, W[2] * 0.5, rod(P(W), P(H), W[2], H[2] * 1.05)); put(B.hL + o, H[2] * 0.7, ball(X, H[0] + H[2] * 0.2, H[1] - H[2] * 0.15, H[2] * 1.1, H[2] * 1.4, H[2] * 1.2)); put(B.hL + o, H[2] * 0.6, rod(P(H), P(F), H[2] * 0.94, F[2]));
    for (const [bone, q] of [[B.fL + o, f], [B.hL + o, F]]) {
      put(bone, q[2] * 0.6, ball(X, K.foot[1] * 0.96, q[1] + K.foot[2] * 0.42, ...K.foot), K.hoof ? HORN : FUR);
      if (K.claws) for (const i of [-0.6, 0, 0.6]) put(bone, 0.004, rod([X + i * K.foot[0], K.foot[1] * 0.7, q[1] + K.foot[2] * 1.28], [X + i * K.foot[0] * 1.06, 0.012, q[1] + K.foot[2] * 1.55], 0.013, 0.006), HORN);
    }
  });
  const t = K.tail, half = Math.ceil((t.length - 1) / 2); for (let i = 0; i < t.length - 1; i++) put(i < half ? B.tail : B.tip, i ? t[i][2] * 0.6 : u * 0.18, rod([0, t[i][0], t[i][1]], [0, t[i + 1][0], t[i + 1][1]], t[i][2], t[i + 1][2]), FUR);
  return out;
}
/* A sheep's fleece: over the body, up the neck to behind the ears and down to the elbows, in lumps. */
function fleeceOf(K) {
  const [a, b, c] = K.trunk, up = 0.040, f = join([[0, ball(0, a[0] + 0.012, a[1] - 0.010, a[2] + up, a[3] + up, a[4] + up)], [0.12, ball(0, b[0] + 0.008, b[1], b[2] + up * 1.15, b[3] + up, b[4] + up)], [0.12, ball(0, c[0] + 0.012, c[1] + 0.006, c[2] + up, c[3] + up, c[4] + up * 0.9)],
    [0.09, rod([0, K.neck[0] - 0.01, K.neck[1] + 0.01], [0, K.neck[2] - 0.035, K.neck[3] - 0.040], 0.142, 0.098)], [0.03, ball(0, K.skull[0] + 0.062, K.skull[1] - 0.045, 0.056, 0.044, 0.058)]]);
  let g = f; for (const s of [1, -1]) { const X = s * K.x, p = g; const q = soft2(rod([X * 0.9, 0.56, 0.24], [X, 0.40, 0.222], 0.098, 0.066), rod([X * 0.88, 0.56, -0.28], [X, 0.40, -0.245], 0.124, 0.084)); g = (x, y, z) => soft(p(x, y, z), q(x, y, z), 0.07); }
  const tail = join([[0, rod([0, 0.665, -0.455], [0, 0.60, -0.500], 0.050, 0.052)], [0.04, rod([0, 0.60, -0.500], [0, 0.49, -0.510], 0.052, 0.036)]]), all = g; g = (x, y, z) => soft(all(x, y, z), tail(x, y, z), 0.035);
  return (x, y, z) => g(x, y, z) - 0.0105 * Math.sin(x * 47 + 1.3 * Math.sin(z * 21)) * Math.sin(y * 43 + 1.1 * Math.sin(x * 23)) * Math.sin(z * 45 + 1.2 * Math.sin(y * 19)) - 0.006 * Math.sin(x * 19 + z * 7) * Math.sin(z * 23 - y * 9);
}
const soft2 = (a, b) => (x, y, z) => Math.min(a(x, y, z), b(x, y, z));

/* One kind's shape: its points with the bones they follow, how much of each colour they have, and what they are made of. */
const kept = new Map(), coming = new Map();
/* It takes a tenth of a second or two to work one out: so that is done a piece at a time, beside the pictures (`work`);
   until it is there, a coarser one stands in for it. */
function shapeOf(kind, level, now = false) {
  const key = kind + ':' + level; if (kept.has(key)) return kept.get(key);
  let it = coming.get(key); if (!it) coming.set(key, it = building(kind, level));
  if (!now) return null;
  while (!it.next().done); coming.delete(key); return kept.get(key);
}
function work(ms) {
  const t0 = performance.now();
  for (const [key, it] of coming) { while (performance.now() - t0 < ms) if (it.next().done) { coming.delete(key); break; } if (performance.now() - t0 >= ms) return; }
}
function* building(kind, level) {
  const key = kind + ':' + level;
  const K = KIND[kind], M = massesOf(K), long = K.trunk[2][1] + K.trunk[2][4] - K.trunk[0][1] + K.trunk[0][4], fine = long * [0.0270, 0.0480, 0.0820][level], pos = [], nor = [], idx = [], bones = [], weights = [], tint = [], made = [];
  const reach = K.muzzle[3] + K.muzzle[5] * 2.2, back = Math.min(...K.tail.map(q => q[1] - q[2])) - fine, top = Math.max(K.ear.at[1], K.ear.to[1]) + K.ear.r + fine, wide = Math.max(K.trunk[1][2], K.ear.to[0] + K.ear.r, K.x + K.foot[0]) + fine * 2, spread = K.x * 0.34, soft0 = K.trunk[1][2] * 0.7;
  /* A piece of it: what lies in the box lo to hi and where `ok` says; `cut`: beyond which it need not be closed (less than 0: inside). Only the masses that reach into the box are asked. */
  const piece = (lo, hi, cell, even, ok, cut) => {
    const c = lo.map((v, q) => (v + hi[q]) / 2), h = Math.hypot(...lo.map((v, q) => (hi[q] - v) / 2)), f = join(M.filter(([, , g]) => g(...c) < h + soft0 + 0.02 * long).map(([, k, g]) => [k, g]));
    return open2(skin(cut ? (x, y, z) => Math.max(f(x, y, z), cut(x, y, z)) : f, lo, hi, cell, even), ok);
  };
  const body = join(M.map(([, k, f]) => [k, f])), eyeAt = (() => { let x = 0; const step1 = K.eye[3] * 0.2; while (x < K.skull[2] * 2 && body(x, K.eye[1], K.eye[2]) < 0) x += step1; return [x - K.eye[3] * 0.42, K.eye[1], K.eye[2]]; })();
  const bonesAt = (x, y, z, only = null) => {                     // which bones a point follows: the nearer it lies to what is on one, the more
    const d = new Float32Array(BONES).fill(9), f = step(-0.16 * long, 0.16 * long, z - K.trunk[1][1]);
    for (const [b, , g] of M) { const v = g(x, y, z); if (b === -1) { d[B.rump] = Math.min(d[B.rump], v + spread * 0.9 * f); d[B.chest] = Math.min(d[B.chest], v + spread * 0.9 * (1 - f)); } else if (v < d[b]) d[b] = v; }
    let least = 9; for (const v of d) if (v < least) least = v;
    const w = []; for (let b = 0; b < BONES; b++) { const k = Math.exp(-(d[b] - least) / spread * 3.2); if (k > 0.03) w.push([b, k]); }
    w.sort((p, q) => q[1] - p[1]); w.length = Math.min(3, w.length); const s = w.reduce((t, q) => t + q[1], 0); while (w.length < 3) w.push([0, 0]); return w.map(([b, k]) => [b, k / s]);
  };
  const mouth = [rod([0, K.muzzle[0], K.muzzle[1]], [0, K.muzzle[2], K.muzzle[3]], K.muzzle[4], K.muzzle[5]), rod([0, K.jaw[0], K.jaw[1]], [0, K.jaw[2], K.jaw[3]], K.jaw[4], K.jaw[5])];
  const tintAt = (x, y, z, n, w, what) => {                       // how much of its coat's colour, its face's, its belly's, its legs', and of the dark marks it has there: what is left over is the first
    const [c, f, bl, l, m] = [0, 1, 2, 3, 4], out = [1, 0, 0, 0, 0], mix = (i, k) => { k = Math.max(0, Math.min(1, k)); for (let j = 0; j < 5; j++) out[j] *= 1 - k; out[i] += k; }, on = b => w.reduce((t, q) => t + (q[0] === b ? q[1] : 0), 0), leg = on(6) + on(7) + on(8) + on(9) + on(10) + on(11) + on(12) + on(13), low = on(7) + on(9) + on(11) + on(13), wavy = 0.5 + 0.25 * Math.sin(x * 31 / long + z * 17 / long) + 0.25 * Math.sin(y * 29 / long - z * 13 / long);
    const under = step(0.10, -0.62, n[1]) * (1 - low), head = on(B.head) + on(B.jaw), tail = on(B.tail) + on(B.tip);
    if (what === HORN || what === BARE) { mix(m, 1); return out; }
    const rim = Math.hypot(Math.abs(x) - eyeAt[0], y - eyeAt[1], z - eyeAt[2]) / K.eye[3], lips = head > 0.5 ? Math.abs(mouth[0](x, y, z) - mouth[1](x, y, z)) : 9, finish = () => { mix(m, 0.9 * step(2.0, 1.25, rim)); mix(m, 0.62 * step(K.jaw[4] * 0.42, K.jaw[4] * 0.10, lips) * step(K.muzzle[1] - 0.02 * long, K.muzzle[1] + 0.05 * long, z)); return out; };
    if (K.wool || kind === 'shorn') { mix(f, step(0.35, 0.75, head)); mix(l, step(0.30, 0.62, (0.42 - y) / 0.10 + wavy * 0.3)); mix(bl, under * 0.6 * (1 - head)); return finish(); }
    mix(bl, under * 0.95 * (kind === 'bear' ? 0.5 : 1)); mix(f, 0.75 * head);
    if (kind === 'wolf') { mix(m, 0.86 * step(0.10, 0.80, n[1] + 0.34 * (wavy - 0.5)) * step(-0.70, -0.30, z) * (1 - head) * (1 - tail * 0.5) * (0.62 + 0.38 * wavy)); mix(m, 0.40 * step(0.55, 0.95, n[1]) * head * step(0.80, 0.66, z)); mix(l, 0.9 * step(0.45, 0.30, y)); mix(bl, step(0.885, 0.850, y + 0.35 * Math.max(0, 0.75 - z)) * head); mix(bl, step(0.60, 0.95, n[2]) * step(0.86, 0.62, y) * on(B.neck)); mix(m, 0.75 * tail * step(0.42, 0.30, y)); mix(m, 0.5 * step(0.95, 1.05, y)); }
    if (kind === 'fox') { mix(l, step(0.17, 0.11, y + 0.04 * wavy) * (1 - tail)); mix(bl, step(0.462, 0.448, y - 0.12 * Math.max(0, z - 0.40)) * head); mix(bl, step(0.35, 0.8, n[2]) * step(0.46, 0.34, y) * (on(B.neck) + on(B.chest))); mix(bl, tail * step(-0.505, -0.545, z)); mix(m, step(0.560, 0.590, y)); }
    if (kind === 'dog') { mix(l, step(0.24, 0.17, y + 0.05 * wavy) * (1 - tail)); mix(bl, step(0.4, 0.8, n[2]) * step(0.62, 0.48, y) * (on(B.neck) + on(B.chest))); mix(bl, step(0.018, 0.008, Math.abs(x)) * step(0.45, 0.49, z) * head); mix(bl, step(0.610, 0.596, y) * head * step(0.47, 0.52, z)); mix(m, 0.8 * step(0.050, 0.062, Math.abs(x)) * step(0.72, 0.60, y) * head * step(0.46, 0.43, z)); mix(bl, tail * step(0.640, 0.664, y)); }
    if (kind === 'deer') { mix(bl, step(-0.50, -0.60, z) * step(0.25, -0.35, n[1]) * (1 - leg * 0.6)); mix(bl, step(0.45, 0.9, n[2]) * step(1.30, 1.10, y) * on(B.neck) * 0.8); mix(m, step(0.955, 0.985, z) * head * 0.8); mix(l, 0.9 * low); }
    if (kind === 'cat') { mix(l, step(0.075, 0.050, y + 0.015 * wavy)); mix(m, 0.72 * step(0.55, 0.85, Math.sin(z * 118 + 9 * Math.abs(x) * 10 + Math.sin(y * 60))) * step(-0.35, 0.25, n[1]) * (1 - head * 0.75) * (1 - 0.6 * low)); mix(bl, step(0.290, 0.281, y) * head * step(0.22, 0.24, z)); mix(bl, step(0.4, 0.8, n[2]) * step(0.27, 0.22, y) * (on(B.neck) + on(B.chest))); }
    if (kind === 'bear') { mix(l, 0.8 * step(0.42, 0.20, y)); mix(m, 0.25 * step(0.3, 0.9, n[1]) * wavy); mix(f, step(1.00, 1.10, z)); }
    if (kind === 'mouse') { mix(m, tail + step(0.012, 0.006, y)); mix(m, 0.8 * step(0.068, 0.078, y)); }
    return finish();
  };
  const lay = (s, what, w0 = null, tone = null) => {
    const from = pos.length / 3; for (let i = 0; i < s.pos.length / 3; i++) {
      const x = s.pos[3 * i], y = s.pos[3 * i + 1], z = s.pos[3 * i + 2], n = [s.nor[3 * i], s.nor[3 * i + 1], s.nor[3 * i + 2]], w = w0 || bonesAt(x, y, z); let is = what;
      if (what === FUR) { let near = 9; for (const [, , f, of] of M) { const v = f(x, y, z); if (v < near) { near = v; is = of; } } }
      pos.push(x, y, z); nor.push(...n); bones.push(w[0][0], w[1][0], w[2][0], is); weights.push(w[0][1], w[1][1], w[2][1]); const t = tone || tintAt(x, y, z, n, w, is); tint.push(t[1], t[2], t[3], t[4]); made.push(is);
    }
    for (const i of s.idx) idx.push(from + i);
  };
  // the trunk with the thighs, the legs under it, the head from the end of the neck on, the tail: each as fine as it is slender
  const legs = Math.max(K.fore[2][0] * 1.35, Math.min(K.fore[1][0] * 0.98, ...K.trunk.map(q => q[0] - q[3] - 0.02 * long))), [ny, nz, hy, hz, , n1] = K.neck, nl = Math.hypot(hy - ny, hz - nz), on = (y, z) => ((y - hy) * (hy - ny) + (z - hz) * (hz - nz)) / nl + n1 * 0.35, tail = (x, y, z) => z < K.tail[0][1] - K.tail[0][2] * 0.6 && y < K.trunk[0][0] + K.trunk[0][3] * 1.6 && z < K.trunk[0][1] - K.trunk[0][4] * 0.86;      // (on: how far beyond the end of the neck a point is)
  const slim = Math.min(K.fore[3][2], K.hind[3][2]) * [0.80, 1.05, 1.30][level], hf = K.skull[2] * [0.150, 0.26, 0.42][level], tl = Math.max(...K.tail.map(q => q[2])), tc = tl * [0.36, 0.62, 0.95][level], mid = K.trunk[0], fore = K.trunk[2], over = fine * 2.6;
  yield; if (!K.wool) lay(piece([-wide, legs - over, mid[1] - mid[4] - fine * 2], [wide, Math.max(hy + n1, mid[0] + mid[3], fore[0] + fore[3]) + fine * 2, Math.max(hz + n1, fore[1] + fore[4]) + fine * 2], fine, fine * 0.4, (x, y, z) => y > legs - fine * 0.55 && on(y, z) < fine * 0.25, (x, y, z) => Math.max(legs - over * 0.8 - y, on(y, z) - over * 0.8)), FUR); yield;
  const lw = K.x + K.foot[0] * 1.2 + slim * 2; for (const s of [1, -1]) for (const q of [K.fore, K.hind]) { const z0 = Math.min(q[1][1] - q[1][2], q[2][1] - q[2][2], q[3][1] - K.foot[2]) - slim * 2, z1 = Math.max(q[1][1] + q[1][2] * 1.5, q[3][1] + K.foot[2] * (K.claws ? 2.0 : 1.6)) + slim * 2; lay(piece([s > 0 ? 0 : -lw, -0.004, z0], [s > 0 ? lw : 0, legs + over, z1], [slim, slim * [1.7, 2.4, 3.2][level], slim], slim * 0.35, (x, y) => y < legs + (K.wool ? over * 0.5 : fine * 0.5), (x, y, z) => y - legs - over * 0.8), FUR); yield; }
  lay(piece([-wide, Math.min(K.jaw[2] - K.jaw[5] * 2, K.muzzle[2] - K.muzzle[5] * 2, hy - n1 * 1.4), hz - n1 * 1.6], [wide, top, reach + hf], hf, hf * 0.4, (x, y, z) => on(y, z) > -hf * (K.wool ? 3 : 0.3), (x, y, z) => -on(y, z) - over * (K.wool ? 1.6 : 0.8)), FUR); yield;
  if (!K.wool) { const T = K.tail, y0 = Math.min(...T.map(q => q[0] - q[2])) - tc, y1 = Math.max(...T.map(q => q[0] + q[2])) + tc, z0 = Math.min(...T.map(q => q[1] - q[2])) - tc, z1 = T[0][1] + T[0][2] * 2, g = join(T.slice(1).map((q, k) => [k ? T[k][2] * 0.6 : 0, rod([0, T[k][0], T[k][1]], [0, q[0], q[1]], T[k][2], q[2])])); lay(skin(g, [-tl - tc, y0, z0], [tl + tc, y1, z1], [tc, tc, tc], tc * 0.4), FUR); yield; }
  if (K.wool) { const f = fleeceOf(K); lay(skin(f, [-0.30, 0.30, -0.60], [0.30, 1.06, 0.66], [0.0270, 0.042, 0.070][level], level ? 0.012 : 0.004), WOOL, null, [1, 0, 0, 0, 0]); yield; }
  if (level < 2) for (const s of [1, -1]) { const g = new THREE.SphereGeometry(K.eye[3], level ? 6 : 12, level ? 4 : 8); g.scale(1, 1, 1); g.translate(s * eyeAt[0], eyeAt[1], eyeAt[2]); lay({pos: g.attributes.position.array, nor: g.attributes.normal.array, idx: Array.from(g.index.array)}, EYE, [[B.head, 1], [0, 0], [0, 0]], [0, 0, 0, 0, 1]); g.dispose(); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3)); g.setAttribute('aBones', new THREE.BufferAttribute(new Float32Array(bones), 4)); g.setAttribute('aWeights', new THREE.BufferAttribute(new Float32Array(weights), 3)); g.setAttribute('aTint', new THREE.BufferAttribute(new Float32Array(tint), 4));
  g.setIndex(pos.length / 3 > 65535 ? new THREE.BufferAttribute(new Uint32Array(idx), 1) : new THREE.BufferAttribute(new Uint16Array(idx), 1)); kept.set(key, g); return g;
}
/* Only those of its faces that lie where one says. */
function open2(s, ok) {
  const idx = []; for (let i = 0; i < s.idx.length; i += 3) { let x = 0, y = 0, z = 0; for (let j = 0; j < 3; j++) { const q = 3 * s.idx[i + j]; x += s.pos[q]; y += s.pos[q + 1]; z += s.pos[q + 2]; } if (ok(x / 3, y / 3, z / 3)) idx.push(s.idx[i], s.idx[i + 1], s.idx[i + 2]); }
  const at = new Map(), pos = [], nor = []; for (let i = 0; i < idx.length; i++) { const o = idx[i]; if (!at.has(o)) { at.set(o, pos.length / 3); pos.push(s.pos[3 * o], s.pos[3 * o + 1], s.pos[3 * o + 2]); nor.push(s.nor[3 * o], s.nor[3 * o + 1], s.nor[3 * o + 2]); } idx[i] = at.get(o); }
  return {pos: Float32Array.from(pos), nor: Float32Array.from(nor), idx};
}
/* A stag's antlers: each a beam that sweeps back and up, with its tines before it. */
function antlersOf() {
  if (kept.has('antlers')) return kept.get('antlers');
  const P = (s, q) => [s * q[0], q[1], q[2]], beam = [[0.030, 1.452, 0.735], [0.085, 1.560, 0.665], [0.165, 1.700, 0.625], [0.185, 1.850, 0.660], [0.150, 1.960, 0.725]], tines = [[1, [0.070, 1.590, 0.800]], [2, [0.200, 1.760, 0.790]], [3, [0.245, 1.945, 0.690]]];
  // (each piece of it a slender cone from joint to joint, with a ball in the joint; round about the foot of the beam a burr)
  const pos = [], nor = [], idx = [], add = g => { const from = pos.length / 3; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); for (const i of g.index.array) idx.push(from + i); g.dispose(); }, up = new THREE.Vector3(0, 1, 0);
  const limb = (a, b, r0, r1) => { const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), l = D.length(), g = new THREE.CylinderGeometry(r1, r0, l, 7, 1, true).translate(0, l / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, D.normalize())); g.translate(A.x, A.y, A.z); add(g); }, knob = (a, r, k = 1) => add(new THREE.SphereGeometry(r, 7, 5).scale(1, k, 1).translate(...a));
  for (const s of [1, -1]) {
    for (let i = 0; i < beam.length - 1; i++) { const r = 0.0200 - 0.0034 * i; limb(P(s, beam[i]), P(s, beam[i + 1]), r, i === beam.length - 2 ? 0.0035 : r - 0.0034); if (i) knob(P(s, beam[i]), r * 1.02); }
    for (const [i, t] of tines) { const q = P(s, beam[i]), r = 0.0150 - 0.0016 * i, e = P(s, t), m = q.map((v, k) => v + (e[k] - v) * 0.55 - (k === 1 ? 0.018 : 0)); limb(q, m, r, r * 0.72); knob(m, r * 0.73); limb(m, e, r * 0.72, 0.0030); }
    knob(P(s, [0.031, 1.456, 0.733]), 0.026, 0.42);
  }
  const n = pos.length / 3, g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3)); g.setAttribute('aBones', new THREE.BufferAttribute(new Float32Array(n * 4).map((v, i) => [B.head, 0, 0, HORN][i % 4]), 4)); g.setAttribute('aWeights', new THREE.BufferAttribute(new Float32Array(n * 3).map((v, i) => (i % 3 ? 0 : 1)), 3)); g.setAttribute('aTint', new THREE.BufferAttribute(new Float32Array(n * 4), 4)); g.setIndex(idx);
  kept.set('antlers', g); return g;
}

/* ---- how one of them holds itself ---- */
const M4 = () => new THREE.Matrix4(), J = Array.from({length: BONES}, M4), t1 = M4(), t2 = M4(), root = M4(), clamp01 = v => Math.min(1, Math.max(0, v));
/* The bone `b` turned about the point (0, y, z) (or x beside it) of the standing animal, on the bone `on`. */
function turn(b, on, x, y, z, rx, ry = 0, rz = 0) { t1.makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')); t2.makeTranslation(-x, -y, -z); J[b].copy(on < 0 ? root : J[on]).multiply(t2.makeTranslation(x, y, z)).multiply(t1).multiply(t2.makeTranslation(-x, -y, -z)); }
/* a: as animals.js has it ({kind, walking, run, stride, asleep, pose, seed …}); t: milliseconds. Sets J (against where it stands, before it is made larger or smaller) and says nothing else. */
function poseOf(a, kind, K, t) {
  const seed = a.seed || 0, p = a.stride || 0, walks = !!a.walking, runs = walks && !!a.run, sits = a.pose === 'sit' && !a.asleep && (kind === 'dog' || kind === 'cat' || kind === 'fox' || kind === 'wolf'), lies = !!a.asleep || (a.pose === 'sit' && !sits), graze = a.pose === 'graze' && !walks, alert = a.pose === 'alert';
  const legL = K.fore[0][0], hipL = K.hind[0][0], A = walks ? (runs ? 0.78 : 0.44) : 0, breath = Math.sin(t / 900 + seed * 2.1), scale = legL / 0.56;
  let down = 0, pitch = runs ? 0.07 * Math.sin(p) : 0;
  if (walks) down = -(runs ? 0.05 : 0.018) * scale * Math.abs(Math.cos(p)) + (runs ? 0.03 : 0.012) * scale;
  if (lies) down = legL - Math.max(K.trunk[1][3] * 0.92, legL - K.fore[1][0] * 0.95);
  root.makeTranslation(0, -down, 0);
  if (sits) { const back = K.trunk[0], drop = back[0] - back[3] * 0.86; root.makeTranslation(0, -drop + 0.012 * scale, 0); turn(B.rump, -1, 0, back[0], back[1], -0.72); J[B.chest].copy(J[B.rump]); turn(B.chest, B.rump, 0, K.trunk[1][0], K.trunk[1][1], 0.10); }
  else { turn(B.rump, -1, 0, K.trunk[1][0], K.trunk[1][1], pitch - (runs ? 0.10 * Math.cos(p) : 0), 0, walks && !runs ? 0.03 * Math.sin(p) : 0); turn(B.chest, -1, 0, K.trunk[1][0], K.trunk[1][1], pitch + (runs ? 0.08 * Math.cos(p) : 0) + (graze ? 0.09 : 0), 0, walks && !runs ? -0.03 * Math.sin(p) : 0); }
  // the neck and the head: down to graze, up when something stirs, on the ground asleep
  const [ny, nz, hy, hz] = K.neck, rise = Math.atan2(hy - ny, hz - nz), reach = Math.hypot(hy - ny, hz - nz), look = a.asleep || walks ? 0 : (alert ? 0.55 : 0.28) * Math.sin(t / 1900 + seed * 3), side = a.asleep ? 0.55 * (seed % 2 ? 1 : -1) : look;
  const bite = 0.05 * Math.sin(t / 260 + seed) + 0.10 * Math.sin(t / 1500 + seed * 1.7), headL = Math.hypot(K.muzzle[2] - hy, K.muzzle[3] - hz), headA = Math.atan2(K.muzzle[2] - hy, K.muzzle[3] - hz); let longer = 0;
  let nk = walks ? 0.10 + (runs ? 0.22 : 0.05 * Math.sin(p * 2)) : alert ? -0.18 : 0.03 * breath, hd = walks ? -0.05 : alert ? 0.10 : -0.02 * breath;
  if (graze) { const drop = ny - 0.05 * scale - headL * 0.95 - 0.05 * scale, to = Math.asin(Math.min(0.96, Math.max(0.25, drop / (reach * 1.22)))); longer = Math.max(0, Math.min(0.24, drop / Math.sin(to) / reach - 1)); nk = rise + to + bite * 0.35; hd = headA - nk + rise * 0 + 1.28 + bite * 0.8; }
  if (a.asleep) { nk = rise + 0.42; hd = -0.10 - rise * 0.55; }
  if (sits) { nk = 0.42; hd = 0.20; }
  turn(B.neck, B.chest, 0, ny, nz, nk, side * 0.5); if (longer) { t2.makeTranslation(0, (hy - ny) * longer * 0.5, (hz - nz) * longer * 0.5); J[B.neck].multiply(t2); } turn(B.head, B.neck, 0, hy, hz, hd, side * 0.6, a.asleep ? 0.1 : look * 0.15);
  if (longer) { t2.makeTranslation(0, (hy - ny) * longer * 0.5, (hz - nz) * longer * 0.5); J[B.head].premultiply(t1.copy(J[B.neck]).multiply(t2).multiply(new THREE.Matrix4().copy(J[B.neck]).invert())); }
  turn(B.jaw, B.head, 0, K.jaw[0], K.jaw[1], graze ? 0.10 + 0.10 * Math.sin(t / 130 + seed) : runs && kind !== 'deer' && kind !== 'sheep' && kind !== 'shorn' ? 0.28 : 0.0);
  // the tail
  const wag = kind === 'dog' && !a.asleep ? 0.55 * Math.sin(t / (walks ? 90 : 120)) : kind === 'cat' ? 0.35 * Math.sin(t / 700 + seed) : (kind === 'sheep' || kind === 'deer') && !a.asleep ? 0.25 * Math.sin(t / 160 + seed) * Math.max(0, Math.sin(t / 2100 + seed)) : 0.10 * Math.sin(t / 900 + seed), tail = K.tail, lift = runs && (kind === 'wolf' || kind === 'fox') ? -0.85 : sits ? (kind === 'dog' ? 0.95 : 1.15) : lies ? -0.55 : 0;
  turn(B.tail, B.rump, 0, tail[0][0], tail[0][1], kind === 'dog' && lies ? 1.3 : -lift * (sits || kind === 'dog' ? -1 : 1) * (lies ? -1 : 1), wag); const mid = tail[Math.ceil((tail.length - 1) / 2)]; turn(B.tip, B.tail, 0, mid[0], mid[1], lies && kind === 'dog' ? 0.5 : 0, wag * 0.8);
  // four legs: at a walk each on its own beat, at a run the hind ones together after the fore ones; the foot lifts as the leg comes forward
  for (const [b, on, q, s, ph, hind] of [[B.fl, B.chest, K.fore, 1, 0, 0], [B.fr, B.chest, K.fore, -1, Math.PI, 0], [B.hl, B.rump, K.hind, 1, runs ? 2.5 : Math.PI * 0.86, 1], [B.hr, B.rump, K.hind, -1, runs ? 2.9 : -Math.PI * 0.14, 1]]) {
    const X = s * K.x, [y0, z0] = q[0], [y1, z1] = q[2], f = p + (runs && !hind ? ph * 0.14 : ph), swing = A * Math.sin(f), comes = Math.max(0, Math.cos(f)); let up = -swing, dn = walks ? (runs ? 1.25 : 0.72) * comes * comes * (hind ? 0.8 : 1) : 0;
    if (graze && !hind) up += (s > 0 ? -0.16 : 0.12) - 0.09;
    if (lies) { up = hind ? -1.28 : kind === 'dog' || kind === 'wolf' || kind === 'fox' || kind === 'cat' ? -1.38 : -1.18; dn = hind ? 2.05 : kind === 'dog' || kind === 'wolf' || kind === 'fox' || kind === 'cat' ? 0.10 : 2.25; }
    if (sits) { up = hind ? -0.62 : 0.60; dn = hind ? 1.12 : 0.02; }
    turn(b, on, X, y0, z0, up, 0, lies ? s * 0.12 : 0); turn(b + 1, b, X, y1, z1, dn);
  }
}

/* ---- how they are drawn ---- */
const WIDE = BONES * 3 + 6, PAL = BONES * 3;      // a row: three points to a bone, five colours, and where it stands and how large it is
const HEAD = `
attribute vec4 aBones; attribute vec3 aWeights; attribute vec4 aTint; attribute float aBeast; uniform highp sampler2D uBeasts;
varying vec3 vRest; varying vec3 vRestN; varying vec3 vTone; varying float vMade; varying float vSize;
vec4 tpRow(int x) { return texelFetch(uBeasts, ivec2(x, int(aBeast + 0.5)), 0); }
vec3 tpBeast(vec3 at, vec3 facing, out vec3 turned) {
  vec4 r0 = vec4(0.0), r1 = vec4(0.0), r2 = vec4(0.0);
  for (int i = 0; i < 3; i++) { float w = aWeights[i]; if (w > 0.0) { int b = 3 * int(aBones[i] + 0.5); r0 += w * tpRow(b); r1 += w * tpRow(b + 1); r2 += w * tpRow(b + 2); } }
  vec4 stands = tpRow(${PAL + 5}); vec4 p = vec4(at, 1.0); turned = normalize(vec3(dot(r0.xyz, facing), dot(r1.xyz, facing), dot(r2.xyz, facing)));
  vRest = at; vRestN = facing; vMade = aBones.w; vSize = stands.w;
  vTone = tpRow(${PAL}).rgb * max(0.0, 1.0 - aTint.x - aTint.y - aTint.z - aTint.w) + tpRow(${PAL + 1}).rgb * aTint.x + tpRow(${PAL + 2}).rgb * aTint.y + tpRow(${PAL + 3}).rgb * aTint.z + tpRow(${PAL + 4}).rgb * aTint.w;
  if (vMade > 2.5 && vMade < 3.5) vTone = vec3(tpRow(${PAL}).a, tpRow(${PAL + 1}).a, tpRow(${PAL + 2}).a);
  if (vMade > 3.5 && aTint.w < 0.1) vTone = vec3(0.40, 0.29, 0.17);
  return stands.xyz + vec3(dot(r0, p), dot(r1, p), dot(r2, p));
}`;
const LOOKS = `
uniform sampler2D uNoise; uniform sampler2D uBumps; uniform float uFine;
varying vec3 vRest; varying vec3 vRestN; varying vec3 vTone; varying float vMade; varying float vSize;
vec3 tpTilt = vec3(0.0); vec3 tpDx; vec3 tpDy; float tpSoft = 0.0; float tpShine = 0.0;
vec3 tpCoat(vec3 tone) {
  vec3 p = vRest, n = normalize(vRestN), an = abs(n) + 0.001; an /= an.x + an.y + an.z; tpDx = dFdx(p); tpDy = dFdy(p);
  float px = max(length(tpDx), length(tpDy)), near = 1.0 - smoothstep(0.004, 0.016, px);
  // hair lies along the body and runs down the legs: long and thin in the picture of it
  vec4 h1 = texture2D(uNoise, p.zy * vec2(1.3, 7.0) * uFine + 0.1) * an.x + texture2D(uNoise, p.zx * vec2(1.3, 7.0) * uFine + 0.6) * an.y + texture2D(uNoise, p.yx * vec2(1.3, 7.0) * uFine + 0.3) * an.z;
  vec4 h2 = texture2D(uNoise, p.zy * vec2(4.2, 21.0) * uFine + 0.4) * an.x + texture2D(uNoise, p.zx * vec2(4.2, 21.0) * uFine + 0.7) * an.y + texture2D(uNoise, p.yx * vec2(4.2, 21.0) * uFine + 0.9) * an.z;
  vec4 c1 = texture2D(uBumps, p.zy * 5.5 + 0.2) * an.x + texture2D(uBumps, p.zx * 5.5 + 0.5) * an.y + texture2D(uBumps, p.xy * 5.5 + 0.8) * an.z;
  vec4 c2 = texture2D(uNoise, p.zy * 9.0 + 0.2) * an.x + texture2D(uNoise, p.zx * 9.0 + 0.5) * an.y + texture2D(uNoise, p.xy * 9.0 + 0.8) * an.z;
  if (vMade < 0.5) { tone *= (0.80 + 0.40 * h1.g) * mix(1.0, 0.72 + 0.56 * h2.r, near); tpTilt += vec3(h2.g - 0.5, h2.r - 0.5, h1.r - 0.5) * 0.55 * near; tpSoft = 0.22; }
  else if (vMade < 1.5) { tone *= 0.80 + 0.36 * c2.g; tone *= mix(1.0, 0.78 + 0.44 * c1.b, near); tpTilt += vec3(c1.r - 0.5, c1.g - 0.5, c1.r + c1.g - 1.0) * 1.1 * near; tpSoft = 0.45; }
  else if (vMade < 2.5) { tone *= 0.85 + 0.2 * c2.g; tpShine = 0.55; }
  else if (vMade < 3.5) { float to = dot(n, normalize(vec3(p.x < 0.0 ? -0.86 : 0.86, 0.10, 0.50))); tone = mix(tone * 0.75, vec3(0.008, 0.006, 0.006), max(smoothstep(0.76, 0.80, to), smoothstep(0.50, 0.30, to))); tpShine = 5.0; }
  else { tone *= 0.72 + 0.5 * h1.r; tpShine = 0.2; }
  return tone;
}`;
const SOFT = THREE.ShaderChunk.lights_lambert_pars_fragment.replace('float dotNL = saturate( dot( geometryNormal, directLight.direction ) );', 'float dotNL = saturate( ( dot( geometryNormal, directLight.direction ) + tpSoft ) / ( 1.0 + tpSoft ) ) + tpShine * pow( saturate( dot( geometryNormal, normalize( directLight.direction + geometryViewDir ) ) ), tpShine > 2.0 ? 120.0 : 18.0 );');
function materials(rows) {
  const own = {uBeasts: {value: rows}, uNoise: air.noise, uBumps: air.bumps, uFine: {value: 1}}, mat = new THREE.MeshLambertMaterial({color: 0xffffff}), depth = new THREE.MeshDepthMaterial();
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, own);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD).replace('#include <beginnormal_vertex>', 'vec3 objectNormal; vec3 tpPlace = tpBeast(position, normal, objectNormal);').replace('#include <begin_vertex>', 'vec3 transformed = tpPlace;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + LOOKS).replace('#include <color_fragment>', 'diffuseColor.rgb = tpCoat(vTone);').replace('#include <lights_lambert_pars_fragment>', SOFT)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 seen = - vViewPosition, sx = dFdx(seen), sy = dFdy(seen), r1 = cross(sy, normal), r2 = cross(normal, sx); float whole = dot(sx, r1);
        vec3 lean = sign(whole) * (dot(tpTilt, tpDx) * r1 + dot(tpTilt, tpDy) * r2);
        if (abs(whole) > 1e-14) normal = normalize(abs(whole) * normal - lean); }`);
    lamplit(sh);
  };
  mat.customProgramCacheKey = () => 'beasts';
  depth.onBeforeCompile = sh => { Object.assign(sh.uniforms, own); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD).replace('#include <begin_vertex>', 'vec3 tpN; vec3 transformed = tpBeast(position, normal, tpN);'); };
  depth.customProgramCacheKey = () => 'beastshade';
  return {mat, depth};
}
/* All of them, in `group`. draw(list, t, seen): list as animals.js has it; seen: {eye (where one looks from), k (how many
   points of the picture a metre at a metre's distance is)}, or nothing: then as fine as they can be. */
export function makeBeasts(land, group, most = 256) {
  const data = new Float32Array(WIDE * most * 4), whole = {now: false}, rows = new THREE.DataTexture(data, WIDE, most, THREE.RGBAFormat, THREE.FloatType), {mat, depth} = materials(rows), meshes = new Map(), T = land.T, R0 = M4(), Q = M4(); let n = 0;
  const meshFor = (key, make) => {
    let m = meshes.get(key); if (m) return m;
    const base = make(), g = new THREE.InstancedBufferGeometry(), who = new THREE.InstancedBufferAttribute(new Float32Array(most), 1); who.setUsage(THREE.DynamicDrawUsage);
    for (const k in base.attributes) g.setAttribute(k, base.attributes[k]); g.setIndex(base.index); g.setAttribute('aBeast', who); g.instanceCount = 0;
    const mesh = new THREE.Mesh(g, mat); mesh.customDepthMaterial = depth; mesh.castShadow = mesh.receiveShadow = true; mesh.name = 'beasts:' + key; group.add(small(mesh)); m = {mesh, who, count: 0}; meshes.set(key, m); return m;
  };
  const texel = (x, a, b, c, d = 0) => { const k = 4 * (n * WIDE + x); data[k] = a; data[k + 1] = b; data[k + 2] = c; data[k + 3] = d; };
  function one(a, t, seen) {
    const kind = beastOf(a), K = KIND[kind], size = (a.lamb ? 0.60 : 1) * (a.big || 1) * (kind === 'mouse' ? 1.6 : 1), x = a.x * T, y = land.top(a.x, a.y) + (a.up || 0), z = a.y * T;
    let level = 0; if (seen) { const d = Math.hypot(seen.eye.x - x, seen.eye.y - y, seen.eye.z - z), px = seen.k / Math.max(0.5, d) * size * (K.trunk[2][0] + 0.3 * K.trunk[1][2]); level = px > 95 ? 0 : px > 26 ? 1 : 2; }
    if (!shapeOf(kind, level, !seen || whole.now)) {                 // (not there yet: the next coarser one there is, else the next finer; and if there is none at all, the coarsest, made at once)
      const other = [level + 1, level + 2, level - 1, level - 2].find(l => kept.has(kind + ':' + l));
      if (other == null) { level = 2; shapeOf(kind, 2, true); } else level = other;
    }
    poseOf(a, kind, K, t);
    R0.makeRotationY(a.head).scale(new THREE.Vector3(size, size, size));
    for (let b = 0; b < BONES; b++) { const e = Q.multiplyMatrices(R0, J[b]).elements; for (let r = 0; r < 3; r++) texel(3 * b + r, e[r], e[r + 4], e[r + 8], e[r + 12]); }
    const seed = a.seed || 0, shade = 0.93 + 0.14 * ((seed * 0.618) % 1), tone = (i, c, k = shade) => { const q = lin(c); texel(PAL + i, q[0] * k, q[1] * k, q[2] * k); }, coat = a.coat || K.coat;
    tone(0, coat); tone(1, a.coat && !K.wool ? mixed(coat, K.face, 0.35) : K.face); tone(2, K.belly); tone(3, K.legs); tone(4, K.mark, 1); texel(PAL + 5, x, y, z, size); { const q = lin(K.eyes || [40, 28, 20]); for (let i = 0; i < 3; i++) data[4 * (n * WIDE + PAL + i) + 3] = q[i]; }
    const m = meshFor(kind + ':' + level, () => shapeOf(kind, level)); m.who.array[m.count++] = n;
    if (a.stag) { const h = meshFor('antlers', antlersOf); h.who.array[h.count++] = n; }
    n++;
  }
  return {
    draw(list, t, seen) {
      n = 0; for (const m of meshes.values()) m.count = 0;
      for (const a of list) if (n < most) one(a, t, seen);
      for (const m of meshes.values()) { m.mesh.visible = m.count > 0; m.mesh.geometry.instanceCount = m.count; if (m.count) { m.who.clearUpdateRanges(); m.who.addUpdateRange(0, m.count); m.who.needsUpdate = true; } }
      rows.needsUpdate = n > 0; work(5);
    },
    meshes, whole, dispose() { for (const m of meshes.values()) m.mesh.geometry.dispose(); mat.dispose(); depth.dispose(); rows.dispose(); },
  };
}
const mixed = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
