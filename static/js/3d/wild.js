/* What lives beside the town, on the page only: birds on the wing, a deer at the forest's edge, butterflies over the
   meadow, fireflies where the trees begin, a fish that rises. None of it is part of the world: nobody in the town
   knows of them, and they are never the same twice. Birds cross the picture in small flocks by day (in autumn in a
   wedge); a deer grazes where meadow meets forest, far from everyone, and is off into the trees when someone comes
   near; butterflies come while things are in flower and nothing falls from the sky; fireflies on a summer night; a
   fish rises by day while the water is not frozen over. (As Tiiny People 8.4 had them, now in the land itself.) */
import { THREE, lin } from './kit.js';

export function makeWild(land, W) {
  const {T} = land, group = new THREE.Group(); group.name = 'wild';
  const st = {birds: null, nextBirds: 0, deer: null, nextDeer: 0, edges: null, forced: null, fish: null, nextFish: 0, flies: [], nextFly: 0, glow: [], nextGlow: 0, began: 0};
  const shown = {birds: 0, deer: null, fish: false, flies: 0, glow: 0};
  const inst = (geo, mat, cap) => { const m = new THREE.InstancedMesh(geo, mat, cap); m.count = 0; m.frustumCulled = false; group.add(m); return m; };
  const tri = pts => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.computeVertexNormals(); return g; };
  const plain = new THREE.MeshBasicMaterial({color: 0xffffff, side: THREE.DoubleSide}), lit = new THREE.MeshLambertMaterial({color: 0xffffff, side: THREE.DoubleSide});
  const glowing = new THREE.MeshBasicMaterial({color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false});
  const ringM = new THREE.MeshBasicMaterial({color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide});
  // a bird: its body, a head with a bill, a tail, and wings of two parts (the outer one bends as the wing beats)
  const wing = inst(tri([0, 0, -0.13, 0.3, 0, -0.12, 0.3, 0, 0.1, 0, 0, -0.13, 0.3, 0, 0.1, 0, 0, 0.13]), lit, 40);
  const tip = inst(tri([0, 0, -0.12, 0.36, 0, -0.01, 0, 0, 0.1, 0, 0, 0.1, 0.36, 0, -0.01, 0.3, 0, 0.09]), lit, 40);
  const bird = inst(new THREE.SphereGeometry(0.5, 7, 5).scale(0.15, 0.13, 0.46), lit, 20);
  const pate = inst(new THREE.SphereGeometry(0.065, 6, 4), lit, 20);
  const bill = inst(new THREE.ConeGeometry(0.022, 0.1, 4).rotateX(Math.PI / 2), lit, 20);
  const fan = inst(tri([0, 0, 0, 0.07, 0, -0.2, -0.07, 0, -0.2]), lit, 20);
  const BIRDS = {goose: [[156, 142, 124], [112, 102, 92], [226, 142, 62]], crow: [[52, 54, 62], [40, 42, 50], [70, 70, 70]], gull: [[238, 240, 242], [172, 180, 190], [236, 184, 70]], dove: [[168, 174, 186], [124, 132, 146], [222, 160, 140]]};
  const flap = inst(tri([0, 0, -0.02, 0.2, 0, -0.14, 0.24, 0, 0.02, 0, 0, -0.02, 0.24, 0, 0.02, 0.15, 0, 0.14]), plain, 24);      // a butterfly's wing
  const spark = inst(new THREE.SphereGeometry(0.11, 5, 4), glowing, 40);
  const ring = inst(new THREE.RingGeometry(0.86, 1, 20).rotateX(-Math.PI / 2), ringM, 4);
  const fish = inst(new THREE.SphereGeometry(0.5, 7, 4).scale(0.14, 0.2, 0.56), lit, 2);
  const all = [wing, tip, bird, pate, bill, fan, flap, spark, ring, fish];
  const M = new THREE.Matrix4(), R = new THREE.Matrix4(), S = new THREE.Matrix4(), c3 = new THREE.Color();
  const set = (mesh, m, col) => { if (mesh.count >= mesh.instanceMatrix.count) return; mesh.setMatrixAt(mesh.count, m); const l = lin(col); mesh.setColorAt(mesh.count, c3.setRGB(l[0], l[1], l[2])); mesh.count++; };
  const hsl = (h, s, l) => { const f = n => { const k = (n + h / 30) % 12; return 255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return [f(0), f(8), f(4)]; };
  /* Checks ask for one of them now: {birds: true | 'wedge', deer: [x, y] | true, fish: true, flies: true, glow: true}. */
  function force(what) { st.forced = what; st.nextBirds = st.nextDeer = st.nextFish = st.nextFly = st.nextGlow = 0; if (what && what.deer) st.deer = null; if (what && what.birds) st.birds = null; }
  /* One moment. o: {now (milliseconds), cur (the moment of the world), L (its look: season, sky, wind), dark, at (id ->
     where each inhabitant is drawn), view: [x0, y0, x1, y1] (the tiles in the picture), eye: [x, y, z] (metres: where the camera is), live}. Returns the deer, for
     whoever draws the animals: {x, y, head, pose, run, stag} or null. */
  function step({now, cur, L, dark, at, view, live, eye}) {
    const near = (x, y, z) => (eye ? Math.max(0.16, Math.min(1, Math.hypot(x * T - eye[0], y - eye[1], z * T - eye[2]) / 70)) : 1);      // (from above, small things are drawn larger than they are, or nobody would see them; beside one they have their own size)
    const [x0, y0, x1, y1] = view, rnd = Math.random, forced = st.forced || {}, rows = W.rows, rough = L.sky === 'storm' || (L.sky === 'snow' && L.wind > 0.5), wet = L.sky === 'rain' || L.sky === 'storm' || L.sky === 'snow';
    if (!st.began) { st.began = now; st.nextBirds = now + 6000; st.nextDeer = now + 9000; st.nextFish = now + 3000; }
    for (const m of all) m.count = 0;
    const pick = ch => { for (let i = 0; i < 14; i++) { const x = Math.round(x0 + rnd() * (x1 - x0)), y = Math.round(y0 + rnd() * (y1 - y0)); if ((rows[y] || '')[x] === ch) return [x, y]; } return null; };
    // a fish rises: a ring on the water, and the fish in an arc out of it and back
    if (!st.fish && (forced.fish || (now > st.nextFish && dark < 0.5 && !rough && L.season !== 'winter' && live))) {
      const p = pick('~');
      if (p) st.fish = {x: p[0] + rnd() * 0.5 - 0.25, y: p[1] + rnd() * 0.5 - 0.25, born: now, turn: rnd() * 6.28};
      st.nextFish = now + 3500 + rnd() * 6500;
      if (forced.fish) st.forced = {...st.forced, fish: false};
    }
    if (st.fish) {
      const F = st.fish, f = (now - F.born) / 1300, lvl = land.water(F.x, F.y)[0], y = (Number.isNaN(lvl) ? land.ground(F.x, F.y) : lvl) + 0.04;
      if (f >= 1) st.fish = null;
      else {
        for (const k of [f, Math.max(0, f - 0.25)]) if (k > 0) { M.makeTranslation(F.x * T, y, F.y * T).multiply(S.makeScale(0.5 + k * 2.6, 1, 0.5 + k * 2.6)); set(ring, M, [255 * 0.7 * (1 - k), 255 * 0.7 * (1 - k), 255 * 0.7 * (1 - k)]); }
        if (f < 0.36) { const k = f / 0.36, up = Math.sin(k * Math.PI) * 0.85; M.makeTranslation(F.x * T, y + up - 0.1, F.y * T).multiply(R.makeRotationY(F.turn)).multiply(S.makeTranslation(0, 0, -0.5 + k)).multiply(R.makeRotationX((k - 0.5) * 2.2)); set(fish, M, [159, 180, 196]); }
      }
    }
    // butterflies over the meadow
    const flowering = (L.season === 'spring' || L.season === 'summer') && dark < 0.2 && !wet;
    st.flies = st.flies.filter(q => now < q.until && flowering);
    if ((forced.flies || (flowering && now > st.nextFly && live)) && st.flies.length < (forced.flies ? 5 : 4)) {
      const p = pick('.');
      if (p) st.flies.push({x: p[0], y: p[1], phase: rnd() * 6.28, hue: [48, 20, 200, 300, 0][Math.floor(rnd() * 5)], born: now, until: now + 18000 + rnd() * 22000});
      st.nextFly = now + 2500 + rnd() * 6000;
      if (forced.flies && st.flies.length >= 5) st.forced = {...st.forced, flies: false};
    }
    for (const q of st.flies) {
      const wx = q.x + Math.sin(now / 1300 + q.phase) * 0.9 + Math.sin(now / 370 + q.phase * 2) * 0.15, wy = q.y + Math.cos(now / 1100 + q.phase) * 0.7, a0 = Math.min(1, (now - q.born) / 800, (q.until - now) / 800);
      const y = land.top(wx, wy) + 1.1 + Math.sin(now / 240 + q.phase) * 0.3, a = a0 * near(wx, y, wy), beat = Math.sin(now / 70 + q.phase) * 1.0, head = Math.atan2(Math.cos(now / 1300 + q.phase), -Math.sin(now / 1100 + q.phase)), col = q.hue ? hsl(q.hue, 0.82, 0.62) : [255, 255, 255];
      for (const s of [1, -1]) { M.makeTranslation(wx * T, y, wy * T).multiply(R.makeRotationY(head)).multiply(S.makeScale(s * 1.5 * a, 1.5 * a, 1.5 * a)).multiply(R.makeRotationZ(0.35 + beat * 0.75)); set(flap, M, col); }
    }
    // fireflies at the forest's edge on a summer night
    if (!st.edges) { st.edges = []; const h = rows.length, w = rows[0].length; for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) if (rows[y][x] === '.' && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => rows[y + dy][x + dx] === 'f')) st.edges.push([x, y]); }
    const warm = L.season === 'summer' && dark > 0.5 && !wet;
    if (!warm && !forced.glow) st.glow = [];
    else if ((forced.glow || now > st.nextGlow) && st.glow.length < 30 && st.edges.length) {       // (they come a few at a time, where the trees begin)
      const inView = st.edges.filter(p => p[0] >= x0 && p[0] <= x1 && p[1] >= y0 && p[1] <= y1);
      if (inView.length) { const p = inView[Math.floor(rnd() * inView.length)]; for (let i = 0; i < 3 && st.glow.length < 30; i++) st.glow.push({x: p[0] + (rnd() - 0.5) * 3, y: p[1] + (rnd() - 0.5) * 3, phase: rnd() * 6.28, until: now + 20000 + rnd() * 30000}); }
      st.nextGlow = now + 250 + rnd() * 700;
    }
    st.glow = st.glow.filter(q => now < q.until && q.x >= x0 - 3 && q.x <= x1 + 3 && q.y >= y0 - 3 && q.y <= y1 + 3);
    for (const q of st.glow) {
      const wx = q.x + Math.sin(now / 1900 + q.phase) * 0.5, wy = q.y + Math.cos(now / 1600 + q.phase * 1.3) * 0.5, b = Math.min(1, Math.max(0, Math.sin(now / 620 + q.phase * 3) + 0.25) * 1.3);
      const y = land.top(wx, wy) + 1.0 + Math.sin(now / 800 + q.phase) * 0.45, k = near(wx, y, wy); M.makeTranslation(wx * T, y, wy * T).multiply(S.makeScale(k, k, k)); set(spark, M, [214 * b, 255 * b, 120 * b]);
    }
    // birds: across the picture, from one side to the other
    if (!st.birds && (forced.birds || (now > st.nextBirds && dark < 0.25 && !rough && live))) {
      const wedge = forced.birds === 'wedge' || (L.season === 'autumn' && rnd() < 0.6), n = wedge ? 7 : 3 + Math.floor(rnd() * 3), from = rnd() < 0.5 ? 1 : -1;
      const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, span = Math.max(12, (x1 - x0 + y1 - y0) / 2), slant = (rnd() - 0.5) * 0.5;
      st.birds = {start: [mx - from * span * 0.55, my + from * span * 0.55 * (1 - Math.abs(slant))], dir: [from * (1 + slant), -from * (1 - slant)], born: now, ms: 9000 + span * 260, span: span * 1.1, wedge, kind: wedge ? 'goose' : ['crow', 'gull', 'dove'][Math.floor(rnd() * 3)],
        each: Array.from({length: n}, (_, i) => (wedge ? [-(Math.ceil(i / 2)) * 0.9, (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.75, i * 1.3] : [(rnd() - 0.5) * 3, (rnd() - 0.5) * 3, rnd() * 6]))};
      if (forced.birds) st.forced = {...forced, birds: false};
    }
    if (st.birds) {
      const B = st.birds, f = (now - B.born) / B.ms;
      if (f >= 1) { st.birds = null; st.nextBirds = now + (L.season === 'winter' ? 90000 : 30000) + rnd() * 50000; }
      else {
        const len = Math.hypot(B.dir[0], B.dir[1]), ux = B.dir[0] / len, uy = B.dir[1] / len, head = Math.atan2(ux, uy), [body, wings, beak] = BIRDS[B.kind] || BIRDS.crow, big = {goose: 1.2, gull: 1, crow: 0.85, dove: 0.7}[B.kind] || 1;
        for (const [back, side, phase] of B.each) {
          const wx = B.start[0] + ux * (f * B.span + back) - uy * side, wy = B.start[1] + uy * (f * B.span + back) + ux * side, y = land.top(Math.max(0, Math.min(W.size[0] - 1, wx)), Math.max(0, Math.min(W.size[1] - 1, wy))) + 17 + Math.sin(now / 900 + phase) * 0.8, beat = Math.sin(now / 130 + phase);
          const at = () => M.makeTranslation(wx * T, y + beat * -0.05, wy * T).multiply(R.makeRotationY(head)).multiply(S.makeScale(big, big, big));
          set(bird, at(), body);
          set(pate, at().multiply(S.makeTranslation(0, 0.04, 0.24)), body); set(bill, at().multiply(S.makeTranslation(0, 0.03, 0.34)), beak); set(fan, at().multiply(S.makeTranslation(0, 0.01, -0.2)), wings);
          for (const s of [1, -1]) {             // (the left wing is the right one turned over, not mirrored: a mirrored shape is lit from the wrong side)
            at().multiply(S.makeTranslation(s * 0.05, 0.03, 0.02)).multiply(R.makeRotationZ(s > 0 ? beat * 0.5 : Math.PI - beat * 0.5)); set(wing, M, wings);
            M.multiply(S.makeTranslation(0.3, 0, 0)).multiply(R.makeRotationZ(s * (beat * 0.45 - 0.12))); set(tip, M, wings);
          }
        }
      }
    }
    // a deer, where meadow meets forest
    const folk = (cur.folk || []).map(b => at[b.id] || [b.x, b.y]), far = (p, least) => folk.every(q => Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]) >= least) && cur.buildings.every(b => Math.abs(b.x - p[0]) + Math.abs(b.y - p[1]) >= 5);
    if (!st.deer && (forced.deer || (now > st.nextDeer && dark < 0.6 && !rough && live)) && st.edges.length) {
      const want = forced.deer && forced.deer.length ? [forced.deer] : st.edges.filter(p => far(p, 9));
      const inView = want.filter(p => p[0] >= x0 + 2 && p[0] <= x1 - 2 && p[1] >= y0 + 2 && p[1] <= y1 - 2), pool = inView.length && rnd() < 0.8 ? inView : want;
      if (pool.length) {
        const p = pool[Math.floor(rnd() * pool.length)], wood = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([dx, dy]) => (rows[p[1] + dy] || '')[p[0] + dx] === 'f') || [1, 0];
        st.deer = {x: p[0], y: p[1], wood, born: now, until: now + 50000 + rnd() * 70000, state: 'graze', stag: rnd() < 0.4, head: rnd() * 6.28, fled: 0};
      } else st.nextDeer = now + 20000;
      if (forced.deer) st.forced = {...forced, deer: null};
    }
    let deer = null;
    const D = st.deer;
    if (D) {
      if (D.state !== 'run') {
        const near = folk.reduce((m, q) => Math.min(m, Math.abs(q[0] - D.x) + Math.abs(q[1] - D.y)), 99);
        D.state = near < 9 ? 'alert' : 'graze';
        if (near < 6 || now > D.until || dark > 0.75 || rough) { D.state = 'run'; D.fled = now; D.head = Math.atan2(D.wood[0], D.wood[1]); }
      }
      const k = D.state === 'run' ? Math.min(1, (now - D.fled) / 1500) : 0;
      if (k >= 1) { st.deer = null; st.nextDeer = now + 60000 + rnd() * 90000; }
      else deer = {kind: 'deer', x: D.x + D.wood[0] * k * 5, y: D.y + D.wood[1] * k * 5, head: D.head, pose: D.state === 'run' ? '' : D.state, walking: D.state === 'run', run: D.state === 'run', stride: now / 55, stag: D.stag, big: Math.min(1, (now - D.born) / 900) * (1 - k * k * 0.6), seed: 5};
    }
    for (const m of all) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    shown.birds = st.birds ? st.birds.each.length : 0; shown.deer = st.deer ? [st.deer.x, st.deer.y, st.deer.state] : null; shown.fish = !!st.fish; shown.flies = st.flies.length; shown.glow = st.glow.length;
    return deer;
  }
  return {group, shown, step, force, state: st, dispose() { for (const m of all) m.geometry.dispose(); for (const m of [plain, lit, glowing, ringM]) m.dispose(); }};
}
