/* The animals: the town's sheep and their lambs, a dog at someone's heels, the wolves, a bear, a fox, and what is on
   the page only: a deer at the forest's edge, the town's cat, mice at the store. In the full picture each is a body of
   one piece, modelled as it is built (beasts.js). In the lighter one it is put together from the same few parts (a body,
   legs, a neck, a head with a snout and ears, a tail; wool on a sheep, antlers on a stag), in its own measure and colours.
   Either way it is set anew for every picture: it walks on four legs in step with the ground it covers, lowers its head
   to graze, lies down to sleep.

   An animal is measured in metres. It looks along its own z; y is up from where it stands. */
import { THREE, lin, rough, lit, small } from './kit.js';
import { makeBeasts } from './beasts.js';

/* Each kind: L, B, Wd (how long, high and wide its body is), leg (how long, how thick), neck (how long, how far up it
   is carried: radians over level), head (wide, high, long), snout (thick, long), ear ('up', 'flop' or 'round', how
   large), tail (how long, how thick, how it is carried), its coat, and the colour of its face and legs. */
const KIND = {
  sheep: {L: 0.95, B: 0.5, Wd: 0.46, leg: [0.42, 0.07], neck: [0.26, 0.5], head: [0.15, 0.16, 0.22], snout: [0.085, 0.15], ear: ['flop', 0.09], tail: [0.12, 0.05, -1.2], coat: [226, 220, 208], skin: [66, 58, 52], wool: [238, 234, 224]},
  wolf: {L: 1.15, B: 0.44, Wd: 0.34, leg: [0.44, 0.065], neck: [0.3, 0.45], head: [0.17, 0.16, 0.21], snout: [0.075, 0.2], ear: ['up', 0.085], tail: [0.48, 0.075, -0.95], coat: [122, 124, 130], skin: [100, 102, 108], belly: [168, 168, 170]},
  dog: {L: 0.8, B: 0.34, Wd: 0.28, leg: [0.32, 0.055], neck: [0.22, 0.6], head: [0.13, 0.13, 0.16], snout: [0.065, 0.13], ear: ['flop', 0.07], tail: [0.3, 0.04, 0.5], coat: [176, 132, 84], skin: [150, 108, 66], belly: [240, 234, 222]},
  bear: {L: 1.65, B: 0.85, Wd: 0.74, leg: [0.6, 0.15], neck: [0.3, 0.12], head: [0.27, 0.25, 0.28], snout: [0.12, 0.17], ear: ['round', 0.075], tail: [0.1, 0.07, -0.6], coat: [110, 78, 52], skin: [96, 68, 46], belly: [124, 90, 62]},
  fox: {L: 0.64, B: 0.25, Wd: 0.2, leg: [0.22, 0.04], neck: [0.16, 0.55], head: [0.1, 0.095, 0.12], snout: [0.045, 0.13], ear: ['up', 0.075], tail: [0.42, 0.075, -0.6], coat: [206, 112, 50], skin: [70, 52, 44], belly: [240, 232, 220]},
  deer: {L: 1.35, B: 0.52, Wd: 0.36, leg: [0.7, 0.055], neck: [0.52, 0.95], head: [0.12, 0.13, 0.2], snout: [0.065, 0.16], ear: ['up', 0.11], tail: [0.12, 0.05, -0.5], coat: [168, 124, 82], skin: [140, 100, 66], belly: [224, 206, 178]},
  cat: {L: 0.4, B: 0.16, Wd: 0.14, leg: [0.16, 0.028], neck: [0.06, 0.6], head: [0.085, 0.08, 0.085], snout: [0.03, 0.035], ear: ['up', 0.045], tail: [0.32, 0.024, 0.9], coat: [104, 98, 94], skin: [90, 84, 80], belly: [214, 208, 200]},
  mouse: {L: 0.2, B: 0.1, Wd: 0.1, leg: [0.03, 0.012], neck: [0.02, 0.1], head: [0.055, 0.05, 0.07], snout: [0.02, 0.04], ear: ['round', 0.032], tail: [0.2, 0.008, -0.1], coat: [150, 140, 130], skin: [214, 170, 160]},
};

export function makeAnimals(land, W, o = {}) {
  const {T} = land, group = new THREE.Group(); group.name = 'animals';
  const beasts = o.low ? null : makeBeasts(land, group);
  const seg = o.low ? 6 : 9, mat = lit(new THREE.MeshLambertMaterial({color: 0xffffff})), flat = lit(new THREE.MeshLambertMaterial({color: 0xffffff, flatShading: true}));
  const limb = (() => { const pts = [], r0 = o.low ? 1 : 3, r1 = o.low ? 1 : 2; for (let i = 0; i <= r0; i++) { const a = i / r0 * Math.PI / 2; pts.push(new THREE.Vector2(Math.sin(a), Math.cos(a) * 0.9)); } for (let i = 0; i <= r1; i++) { const a = i / r1 * Math.PI / 2; pts.push(new THREE.Vector2(Math.cos(a) * 0.72, -10 - Math.sin(a) * 0.7)); } return new THREE.LatheGeometry(pts.reverse(), o.low ? 4 : 6).scale(1, 0.1, 1); })();      // a leg, a neck or a tail: from its joint down, one long and one thick, to be stretched
  const G = {body: new THREE.SphereGeometry(0.5, seg + 1, seg - 2), wool: rough(new THREE.IcosahedronGeometry(0.5, 1), 0.1, 3), limb,
    head: new THREE.SphereGeometry(0.5, seg, seg - 3), snout: new THREE.CylinderGeometry(0.34, 0.5, 1, 6).rotateX(Math.PI / 2).translate(0, 0, 0.5),
    earUp: new THREE.ConeGeometry(0.36, 1, 4).translate(0, 0.5, 0), earFlop: new THREE.SphereGeometry(0.5, 5, 4).scale(0.55, 1, 0.3).translate(0, -0.4, 0), earRound: new THREE.SphereGeometry(0.5, 6, 4).scale(1, 1, 0.4),
    antler: (() => { const g = new THREE.BufferGeometry(), b = (x0, y0, x1, y1) => { const m = new THREE.BoxGeometry(0.03, Math.hypot(x1 - x0, y1 - y0), 0.03); m.rotateZ(-Math.atan2(x1 - x0, y1 - y0)); m.translate((x0 + x1) / 2, (y0 + y1) / 2, 0); return m.toNonIndexed().attributes.position.array; };
      const pos = [...b(0, 0, 0.1, 0.3), ...b(0.1, 0.3, 0.05, 0.52), ...b(0.1, 0.3, 0.26, 0.42), ...b(0.06, 0.16, 0.2, 0.2)]; g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g; })()};
  const inst = (geo, m, cap) => { const x = new THREE.InstancedMesh(geo, m, cap); x.count = 0; x.castShadow = true; group.add(small(x)); return x; };
  const I = {body: inst(G.body, mat, 220), wool: inst(G.wool, flat, 140), limb: inst(G.limb, mat, 220 * 6), head: inst(G.head, mat, 220), snout: inst(G.snout, mat, 220), earUp: inst(G.earUp, mat, 220), earFlop: inst(G.earFlop, mat, 300), earRound: inst(G.earRound, mat, 160), antler: inst(G.antler, flat, 8)};
  const counts = {animals: 0, sheep: 0, lambs: 0, dogs: 0, wolves: 0, mice: 0, cat: 0, deer: 0};
  const M = () => new THREE.Matrix4(), R0 = M(), Bm = M(), Nm = M(), Hm = M(), X = M(), T_ = M(), R_ = M(), S_ = M(), c3 = new THREE.Color();
  const mv = (m, x, y, z) => m.multiply(T_.makeTranslation(x, y, z)), rx = (m, a) => (a ? m.multiply(R_.makeRotationX(a)) : m), ry = (m, a) => (a ? m.multiply(R_.makeRotationY(a)) : m), rz = (m, a) => (a ? m.multiply(R_.makeRotationZ(a)) : m);
  const put = (mesh, m, col, sx, sy, sz) => {
    if (mesh.count >= mesh.instanceMatrix.count) return;
    X.copy(m).multiply(S_.makeScale(sx, sy, sz)); mesh.setMatrixAt(mesh.count, X);
    const l = lin(col); mesh.setColorAt(mesh.count, c3.setRGB(l[0], l[1], l[2])); mesh.count++;
  };
  /* One animal. a: {kind, x, y (tiles), head (which way it faces: 0 looks south, a quarter turn east), walking, run,
     stride, asleep, pose ('graze', 'alert', 'sit'), lamb, bare (a shorn sheep), big, stag, coat (a colour of its
     own), seed}. */
  function one(a, t) {
    const K = KIND[a.kind] || KIND.sheep, size = (a.lamb ? 0.58 : 1) * (a.big || 1) * (a.kind === 'mouse' ? 1.6 : 1), seed = a.seed || 0;
    const coat = a.coat || (a.kind === 'sheep' && a.bare ? [214, 200, 186] : K.coat), skin = K.skin, legL = K.leg[0], lie = !!a.asleep || a.pose === 'sit';
    const p = a.stride || 0, A = a.walking ? (a.run ? 0.85 : 0.5) : 0, bob = a.walking ? Math.abs(Math.sin(p)) * 0.03 * legL / 0.4 : 0;
    const y0 = land.top(a.x, a.y) + (a.up || 0);
    R0.makeTranslation(a.x * T, y0, a.y * T); ry(R0, a.head); R0.multiply(S_.makeScale(size, size, size));
    const by = lie ? K.B * 0.42 : legL + K.B * 0.45 + bob;                  // its body: lower when it lies
    Bm.copy(R0); mv(Bm, 0, by, 0); if (a.run) rx(Bm, Math.sin(p) * 0.06);
    put(I.body, Bm, K.wool && !a.bare ? skin : coat, K.Wd, K.B, K.L);
    if (K.wool && !a.bare) { X.copy(Bm); mv(X, 0, K.B * 0.06, -K.L * 0.02); put(I.wool, X, K.wool, K.Wd * 1.22, K.B * 1.2, K.L * 1.08); }
    else if (K.belly) { X.copy(Bm); mv(X, 0, -K.B * 0.12, K.L * 0.02); put(I.body, X, K.belly, K.Wd * 0.82, K.B * 0.82, K.L * 0.9); }
    if (!lie) for (const [sx, sz, ph] of [[1, 1, 0], [-1, 1, Math.PI], [1, -1, Math.PI], [-1, -1, 0]]) {      // four legs, each pair across in step
      X.copy(R0); mv(X, sx * K.Wd * 0.3, legL + bob + K.B * 0.12, sz * K.L * 0.33); rx(X, A * Math.sin(p + ph) * (sz > 0 ? 1 : 0.9));
      put(I.limb, X, skin, K.leg[1], legL + K.B * 0.12, K.leg[1]);
    } else if (a.kind !== 'mouse') for (const sx of [1, -1]) { X.copy(R0); mv(X, sx * K.Wd * 0.3, K.leg[1], K.L * 0.3); rx(X, -Math.PI / 2 + 0.1); put(I.limb, X, skin, K.leg[1], legL * 0.7, K.leg[1]); }      // lying: its forelegs stretched out before it
    // the neck and the head: down to graze, up when something stirs, on the ground asleep
    const graze = a.pose === 'graze', up = a.asleep ? -0.35 : graze ? -0.95 + 0.08 * Math.sin(t / 300 + seed) : a.pose === 'alert' ? K.neck[1] + 0.35 : K.neck[1] + (a.walking ? -0.12 : 0.04 * Math.sin(t / 1100 + seed)), turn = a.asleep || a.walking ? 0 : (a.pose === 'alert' ? 0.5 : 0.25) * Math.sin(t / 1900 + seed * 3);
    Nm.copy(Bm); mv(Nm, 0, K.B * 0.22, K.L * 0.4); ry(Nm, turn); rx(Nm, -(Math.PI / 2 + up));
    put(I.limb, Nm, K.wool && !a.bare ? skin : coat, Math.max(K.head[0] * 0.5, K.leg[1] * 1.5), K.neck[0], Math.max(K.head[0] * 0.55, K.leg[1] * 1.6));
    Hm.copy(Nm); mv(Hm, 0, -K.neck[0], 0); rx(Hm, Math.PI / 2 + up + (graze ? 0.9 : a.asleep ? 0.2 : 0.1));
    put(I.head, Hm, K.wool ? skin : coat, K.head[0], K.head[1], K.head[2]);
    X.copy(Hm); mv(X, 0, -K.head[1] * 0.12, K.head[2] * 0.32); put(I.snout, X, K.wool ? skin : K.belly || coat, K.snout[0] * 2, K.snout[0] * 1.7, K.snout[1]);
    const ear = K.ear[0] === 'up' ? I.earUp : K.ear[0] === 'flop' ? I.earFlop : I.earRound;
    for (const sx of [1, -1]) { X.copy(Hm); mv(X, sx * K.head[0] * (K.ear[0] === 'flop' ? 0.5 : 0.3), K.head[1] * (K.ear[0] === 'flop' ? 0.2 : 0.38), -K.head[2] * 0.12); rz(X, -sx * (K.ear[0] === 'flop' ? 1.1 : 0.25)); put(ear, X, K.wool ? skin : coat, K.ear[1], K.ear[1] * (K.ear[0] === 'up' ? 1.7 : 1.5), K.ear[1]); }
    if (a.stag && I.antler.count < 8) for (const sx of [1, -1]) { X.copy(Hm); mv(X, sx * K.head[0] * 0.2, K.head[1] * 0.4, -K.head[2] * 0.1); if (sx < 0) ry(X, Math.PI); X.multiply(S_.makeScale(1.25, 1.25, 1.25)); I.antler.setMatrixAt(I.antler.count, X); I.antler.setColorAt(I.antler.count, c3.setRGB(0.6, 0.5, 0.36)); I.antler.count++; }
    // the tail
    X.copy(Bm); mv(X, 0, K.B * 0.18, -K.L * 0.46); ry(X, a.kind === 'dog' && !a.asleep ? 0.5 * Math.sin(t / 110) : a.kind === 'cat' ? 0.3 * Math.sin(t / 700 + seed) : 0); rx(X, Math.PI / 2 + K.tail[2] + (a.walking ? 0.1 * Math.sin(p) : 0));
    put(I.limb, X, a.kind === 'fox' ? [226, 150, 84] : K.wool && !a.bare ? K.wool : coat, K.tail[1], K.tail[0], K.tail[1]);
  }
  function sync(list, t, seen = null) {
    for (const k in I) I[k].count = 0;
    if (beasts) beasts.draw(list, t, seen);
    counts.sheep = counts.lambs = counts.dogs = counts.wolves = counts.mice = counts.cat = counts.deer = 0;
    for (const a of list) {
      if (!beasts) one(a, t);
      if (a.kind === 'sheep') { counts.sheep++; if (a.lamb) counts.lambs++; } else if (a.kind === 'wolf') counts.wolves++; else if (a.kind === 'dog') counts.dogs++; else if (a.kind === 'mouse') counts.mice++; else if (a.kind === 'cat') counts.cat++; else if (a.kind === 'deer') counts.deer++;
    }
    counts.animals = list.length;
    for (const k in I) { I[k].visible = I[k].count > 0; I[k].instanceMatrix.needsUpdate = true; if (I[k].instanceColor) I[k].instanceColor.needsUpdate = true; }
  }
  return {group, counts, sync, whole(now) { if (beasts) beasts.whole.now = now; }, dispose() { if (beasts) beasts.dispose(); for (const k in G) G[k].dispose(); mat.dispose(); flat.dispose(); }};
}
