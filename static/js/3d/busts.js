/* Portraits: someone's head and shoulders, drawn from the same figure that walks through the town, for the faces on
   the left, the cards and wherever else a face is shown. Each is drawn once (by a small 3D picture of its own, with
   one figure in it) and kept until the one it shows looks different: another mood, asleep, a new cloak, grown up.
   Where a browser cannot draw 3D at all, nothing is given back, and the page draws the face the flat way. */
import { THREE } from './kit.js';
import { makePeople, lookOf } from './people.js';

const SIZE = 192, kept = new Map();
let stage = null, failed = false;
function setUp() {
  if (stage || failed) return stage;
  try {
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = SIZE;
    const renderer = new THREE.WebGLRenderer({canvas, alpha: true, antialias: true});
    renderer.setClearColor(0x000000, 0);
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(21, 1, 0.1, 30);
    scene.add(new THREE.HemisphereLight(0xffffff, 0xb8a890, 2.3));
    const key = new THREE.DirectionalLight(0xfff2de, 2.3); key.position.set(1.4, 2.6, 3); scene.add(key);
    const people = makePeople({T: 1, ground: () => 0, top: () => 0, water: () => [NaN, 0]}, {}, {few: true});
    people.group.traverse(o => { o.castShadow = false; });
    scene.add(people.group);
    stage = {canvas, renderer, scene, camera, people};
  } catch (e) { failed = true; stage = null; }
  return stage;
}
const waiting = new Map();          // portraits asked for and not drawn yet: they are drawn a few at a time between other things, so that a row of thirty faces never holds the page up
let pumping = false, ready = () => true;
/* fn(): whether portraits may be drawn yet: the land comes first (world.js), so that nobody waits for it because of the faces beside it. */
export const after = fn => { ready = fn; };
function pump() {
  pumping = false;
  if (!ready()) { pumping = true; setTimeout(pump, 40); return; }
  const began = performance.now();
  while (waiting.size && performance.now() - began < 10) {         // (a hundredth of a second at a time: with a graphics card that is all of them, without one it is one)
    const [sig, w] = waiting.entries().next().value; waiting.delete(sig);
    const pic = draw(sig, w.b, w.o);
    for (const fn of w.calls) { try { fn(pic); } catch (e) { /* (a face that is gone from the page) */ } }
  }
  if (waiting.size) { pumping = true; setTimeout(pump, 0); }
}
/* b: an inhabitant as the page knows them (or anything with a hue, a shape and a mood); o: {asleep, open (the mouth,
   for whoever speaks), ill}. Returns a picture to copy from (a canvas), or null where there is no 3D. With `later`
   (a function): a portrait that is not there yet is not drawn at once: `undefined` is given back, and `later` is
   called with it (or with null) a moment after. */
export function bustOf(b, o = {}, later = null) {
  const sig = [b.id || '', b.name || '', b.sex || '', b.stage || '', b.shape || 0, b.hue, JSON.stringify(b.wear || 0), b.trade || '', b.guest || '', JSON.stringify(b.look || 0), b.mood || '', o.asleep ? 1 : 0, o.open ? 1 : 0, o.ill ? 1 : 0].join('|');
  const had = kept.get(sig);
  if (had) return had;
  if (failed) return null;
  if (!later) return draw(sig, b, o);
  const w = waiting.get(sig) || {b, o, calls: []};
  w.calls.push(later); waiting.set(sig, w);
  if (!pumping) { pumping = true; setTimeout(pump, 0); }
  return undefined;
}
function draw(sig, b, o) {
  const st = setUp();
  if (!st || st.renderer.getContext().isContextLost()) return null;       // (a browser may take a 3D picture away again: then the face is drawn the flat way)
  const L = lookOf(b), s = L.tall / 1.72, top = (1.575 + (L.kid ? 0.03 : 0)) * s, far = L.kid ? 1.5 : 1.72;
  st.people.sync([{id: 'bust:' + (b.id || '') + '|' + (b.name || ''), b, x: 0, y: 0, hue: b.hue || 0, head: 0.38, walking: false, stride: 0, pose: '', asleep: !!o.asleep, ill: !!o.ill, speaking: false}], {t: o.open ? 173 : 0, mouth: !!o.open});
  st.camera.position.set(0.3 * s, top + 0.05 * s, far * s); st.camera.lookAt(0, top - 0.055 * s, 0);
  st.renderer.render(st.scene, st.camera);
  const pic = document.createElement('canvas'); pic.width = pic.height = SIZE;
  pic.getContext('2d').drawImage(st.canvas, 0, 0);
  if (kept.size > 400) kept.clear();
  kept.set(sig, pic);
  return pic;
}
