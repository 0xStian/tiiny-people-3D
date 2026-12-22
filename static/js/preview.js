/* A picture of a world that isn't running: its land in 3D, what grows on it, and its founders where they start.
   Used behind the welcome page and in the world maker (which shows a land before it is made: its mountains, its
   rivers, and the places where its founders may settle). It is drawn by the very parts that draw a running town. */
import { makeScene, TILT } from './3d/scene.js';
import { makeThings } from './3d/things.js';
import { makePeople } from './3d/people.js';
import { lookOf } from './weather.js';

const stages = new WeakMap();        // for each canvas a picture is drawn on: its 3D land, and of which world it is
const FONT = 'ui-rounded, "Nunito", "Quicksand", system-ui, sans-serif';

/* look: what /api/preview answers. cam: {x, y (tiles), z (zoom), turn, tilt}. `still`: no founders (a backdrop).
   `t`: milliseconds, for what moves. */
export function drawPreview(cv, look, cam, t = 0, still = false) {
  const dpr = window.devicePixelRatio || 1, cw = cv.clientWidth, ch = cv.clientHeight;
  if (!cw || !ch || !look || !look.world.land) return;
  if (cv.width !== Math.round(cw * dpr) || cv.height !== Math.round(ch * dpr)) { cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); }
  let e = stages.get(cv);
  if (!e) { e = {S: makeScene(look.world, {level: 'auto'}), look: null, T3: null, P3: null, at: 0, fresh: true}; stages.set(cv, e); }
  if (e.look !== look) {             // another land: set up anew under the same sky
    if (e.T3) { e.S.scene.remove(e.T3.group, e.P3.group); e.T3.dispose(); e.P3.dispose(); }
    if (!e.fresh) e.S.load(look.world);
    e.fresh = false; e.look = look; e.at = 0;
    e.T3 = makeThings(e.S.land, look.world, {low: e.S.low}); e.P3 = makePeople(e.S.land, look.world, {low: e.S.low}); e.S.scene.add(e.T3.group, e.P3.group);
    e.S.plants.setNodes(look.frame.nodes || [], 0);
  }
  const S = e.S, now = performance.now();
  if (S.low && e.at && t && now - e.at < 4000) return;       // (a browser that draws without a graphics card: a still picture, made anew now and then)
  e.at = now;
  S.size(cw, ch, dpr); S.aim({x: cam.x, y: cam.y, z: cam.z, turn: cam.turn || 0, tilt: cam.tilt == null ? 0.62 : cam.tilt});
  const L = lookOf(look.frame, look.world), sites = (look.frame.arriving && look.frame.arriving.sites) || [], big = Math.max(1, Math.min(3.2, 30 / (S.state.px * 1.7)));
  const spot = {}, folk = still ? [] : (look.frame.bots || []).map((b, i) => {       // several on one tile stand side by side
    const k = b.x + ',' + b.y, n = spot[k] = (spot[k] || 0) + 1, off = n === 1 ? [0, 0] : [0.3 * Math.cos(n * 2.1), 0.3 * Math.sin(n * 2.1)];
    return {id: b.id, b, x: b.x + off[0], y: b.y + off[1], hue: b.hue, head: i * 1.3, walking: false, stride: 0, pose: '', up: 0, big};
  });
  e.P3.sync(folk, {t, eye: S.camera.position, k: S.camera.projectionMatrix.elements[5] * S.gl.height / 2});
  e.T3.lights({sites: still ? [] : sites.map(s => [s.x, s.y]), t});
  S.render({minute: 690, season: L.season, from: L.from, mix: L.mix, W: {day: 1440, night: [1320, 360], ...look.world}, moon: 2, sky: 'clear', falls: {rain: 0, snow: 0, fog: 0, gloom: 0, wind: 0.2}, flash: 0, time: t / 1000, L});
  const g = cv.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(S.gl, 0, 0, cv.width, cv.height);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  for (const s of still ? [] : sites) {           // where its founders may settle: each with its number and what it is
    const p = S.project(s.x, s.y, 3.6);
    if (p[2] <= 0) continue;
    g.font = `700 12px ${FONT}`; g.textAlign = 'center';
    const text = `${s.n}` + (s.why ? ` · ${s.why}` : ''), w = g.measureText(text).width + 16;
    g.fillStyle = 'rgba(120,40,30,.9)'; g.beginPath(); g.roundRect(p[0] - w / 2, p[1] - 22, w, 20, 10); g.fill(); g.fillStyle = '#fff'; g.fillText(text, p[0], p[1] - 8);
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
}
/* A canvas a picture was drawn on is taken away: its 3D land goes with it (a browser keeps only so many of them). */
export function endPreview(cv) { const e = cv && stages.get(cv); if (!e) return; if (e.T3) { e.T3.dispose(); e.P3.dispose(); } e.S.dispose(); stages.delete(cv); }
/* How close the picture's camera has to be to show these places (tiles) in a window of this size. */
export function zoomOver(pts, wide, high) {
  const span = Math.hypot(Math.max(...pts.map(p => p[0])) - Math.min(...pts.map(p => p[0])), Math.max(...pts.map(p => p[1])) - Math.min(...pts.map(p => p[1])));
  return Math.max(0.28, Math.min(1.1, Math.min(wide / 1000, high / 640) * 20 / (span + 8)));
}

/* Drag to look around, the right button (or Shift) to turn and tilt, wheel or pinch to come closer. `again` is called
   when the picture has to be drawn anew. */
export function looking(cv, cam, again) {
  const down = new Map(); let pinch = 0, turning = false;
  const lim = (v, a, b) => Math.max(a, Math.min(b, v));
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); down.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; turning = e.button === 2 || e.button === 1 || e.shiftKey || e.ctrlKey; });
  cv.addEventListener('pointermove', e => {
    if (!down.has(e.pointerId)) return;
    const [px, py] = down.get(e.pointerId); down.set(e.pointerId, [e.clientX, e.clientY]);
    if (down.size === 2) { const [a, b] = [...down.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) cam.z = lim(cam.z * d / pinch, 0.2, 6); pinch = d; return again(); }
    const st = (stages.get(cv) || {}).S, dx = e.clientX - px, dy = e.clientY - py;
    if (!st) return;
    if (turning) { cam.turn = (cam.turn || 0) - dx * 0.006; cam.tilt = lim((cam.tilt == null ? 0.62 : cam.tilt) + dy * 0.005, TILT[0], TILT[1]); return again(); }
    const a = st.state.turn, k = 1 / (st.state.px * st.land.T), deep = dy * k / Math.max(0.25, Math.sin(st.state.tilt));
    cam.x += -Math.cos(a) * dx * k - Math.sin(a) * deep; cam.y += Math.sin(a) * dx * k - Math.cos(a) * deep; again();
  });
  for (const ev of ['pointerup', 'pointercancel']) cv.addEventListener(ev, e => down.delete(e.pointerId));
  cv.addEventListener('wheel', e => { e.preventDefault(); cam.z = lim(cam.z * (e.deltaY < 0 ? 1.12 : 1 / 1.12), 0.2, 6); again(); }, {passive: false});
}

/* A world as a stamp: its land seen from an angle, a few pixels a tile, with a dot for every building. */
const LAND = {'.': '#8ebe6c', ',': '#c4a870', 'f': '#5f9a55', '^': '#a8a49c', '~': '#5c9ed4'};
export function stamp(cv, thumb) {
  const [w, h] = thumb.size, dpr = window.devicePixelRatio || 1, k = 152 / (w + h), W = Math.round((w + h) * k), H = Math.round((w + h) * k / 2) + 4;
  cv.style.width = W + 'px'; cv.style.height = H + 'px'; cv.width = W * dpr; cv.height = H * dpr;
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const at = (x, y) => [(x - y + h) * k, (x + y) * k / 2 + 2];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const [px, py] = at(x, y); g.fillStyle = LAND[thumb.rows[y][x]] || LAND['.']; g.fillRect(px - k, py, 2 * k + 0.5, k + 0.5); }
  for (const [x, y, kind] of thumb.marks || []) { const [px, py] = at(x, y); g.fillStyle = kind === 'field' ? '#7b5a36' : '#b0483a'; g.fillRect(px - 2, py - 2, 4, 3); }
}
