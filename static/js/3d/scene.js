/* The 3D picture: the land with its water, its sky and what grows on it, the camera that looks at it, and what turns
   a place of the world into a place on the screen and back. It is drawn with three.js (static/vendor/three, copied
   into this folder: nothing is fetched from anywhere) onto a canvas of its own, which the page then sets under its
   names and speech bubbles (world.js).

   Measures: the world counts in tiles; the picture in metres (a tile is eight of them), x east, y up, z south. */
import { THREE, air } from './kit.js';
import { makeLand } from './land.js';
import { makeTerrain } from './terrain.js';
import { makeGround } from './ground.js';
import { makeWater } from './water.js';
import { makeSky } from './sky.js';
import { makePlants } from './plants.js';
import { makeGrass } from './grass.js';

export const FAR = 230;          // metres between the camera and what it looks at, at zoom 1
export const FOV = 32;           // degrees the picture is high
export const LENS = 24;          // … and the small ones on the cards
export const ZOOM = [0.14, 14];  // from the whole land in one picture to the height of a roof
export const TILT = [0.14, 1.5]; // how steeply the camera looks down, in radians: along the ground, to straight from above

let slowKnown = null;
/* Does this browser draw 3D without a graphics card? (Then the processor works every picture out by itself, slowly.) */
export function slowGraphics() {
  if (slowKnown != null) return slowKnown;
  try {
    const c = document.createElement('canvas'), ctx = c.getContext('webgl2') || c.getContext('webgl');
    const ext = ctx && ctx.getExtension('WEBGL_debug_renderer_info'), name = ctx ? String(ext ? ctx.getParameter(ext.UNMASKED_RENDERER_WEBGL) : ctx.getParameter(ctx.RENDERER)) : '';
    slowKnown = !ctx || /swiftshader|llvmpipe|software|basic render/i.test(name);
    const lose = ctx && ctx.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext();
  } catch (e) { slowKnown = true; }
  return slowKnown;
}

/* o.level: 'auto' (a lighter picture where the browser draws without a graphics card), 'low' (the lighter picture: no
   shadows, a coarser ground, fewer and plainer trees), 'high'. */
export function makeScene(W, o = {}) {
  const low = o.level === 'low' || (o.level !== 'high' && slowGraphics());
  if (low) o = {shadows: false, smooth: false, sub: 2, ...o};
  const gl = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({canvas: gl, antialias: o.smooth !== false, alpha: false, powerPreference: 'high-performance'});
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = o.shadows !== false; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = low ? THREE.NeutralToneMapping : THREE.CustomToneMapping; renderer.toneMappingExposure = 1;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, 1, 20000), sky = makeSky(scene, {low});
  let lowest = -1e4, land = null, T = 8, terrain = null, earth = null, water = null, plants = null, grass = null;
  const api = {};
  /* The land of a world set up (and what was there of another taken away): the same sky stays over it. */
  function load(world) {
    for (const part of [terrain, water, plants, grass]) if (part) { scene.remove(part.group); part.dispose(); }
    if (earth) earth.dispose();
    land = makeLand(world, o.sub); T = land.T;
    terrain = makeTerrain(land, world, {low}); earth = makeGround(land, world, terrain.thick, {low}); terrain.lay(earth.tex); water = makeWater(land, world, {low, sky: sky.uniforms}); plants = makePlants(land, world, {low});
    grass = low ? null : makeGrass(land, earth, terrain.uniforms); if (grass) scene.add(grass.group);      // (the lighter picture has only the ground's own pattern)
    scene.add(terrain.group, water.group, plants.group);
    state.groundY = null; lowest = Infinity; for (let y = 0; y < land.h; y++) for (let x = 0; x < land.w; x++) lowest = Math.min(lowest, land.ground(x, y)); lowest -= 8;
    Object.assign(api, {land, terrain, earth, water, plants, grass});
  }
  const sun = sky.sun;
  sun.castShadow = o.shadows !== false; sun.shadow.mapSize.set(o.shadowSize || 2048, o.shadowSize || 2048);
  const at = new THREE.Vector3(), eye = new THREE.Vector3(), v = new THREE.Vector3(), v2 = new THREE.Vector3();
  const state = {cw: 1, ch: 1, dist: FAR, tilt: 0.6, turn: 0, groundY: null, px: 1, time: 0, drawn: 0, green: false, shade: false, stale: 0};
  load(W);

  function size(cw, ch, ratio = 1) {
    const pw = Math.max(1, Math.round(cw * ratio)), ph = Math.max(1, Math.round(ch * ratio));
    if (gl.width !== pw || gl.height !== ph) renderer.setSize(pw, ph, false);
    state.cw = cw; state.ch = ch;
    camera.aspect = cw / ch;
  }
  /* The camera set to look at a place: cam {x, y (tiles), z (zoom), turn (radians from the usual side, the south-east),
     tilt (radians it looks down)}; inset: the parts of the window that panels cover (it looks at the middle of the rest). */
  function aim(cam, inset = null, lift = 0) {
    const gy = land.top(cam.x, cam.y) + lift;
    state.groundY = state.groundY == null || Math.abs(gy - state.groundY) > 60 ? gy : state.groundY + (gy - state.groundY) * 0.1;
    const d = FAR / Math.max(ZOOM[0], Math.min(ZOOM[1], cam.z)), a = Math.PI / 4 + (cam.turn || 0), e = Math.max(TILT[0], Math.min(TILT[1], cam.tilt == null ? 0.6 : cam.tilt));
    at.set(cam.x * T, state.groundY, cam.y * T);
    eye.set(at.x + d * Math.cos(e) * Math.sin(a), at.y + d * Math.sin(e), at.z + d * Math.cos(e) * Math.cos(a));
    const floor = land.top(eye.x / T, eye.z / T) + 1.4 + d * 0.012;          // never under the ground: over a hill the camera rides up
    if (eye.y < floor) eye.y = floor;
    camera.position.copy(eye); camera.up.set(0, 1, 0); camera.lookAt(at);
    camera.fov = FOV; camera.near = Math.max(0.5, d * 0.03); camera.far = d * 5 + 16000;
    if (inset) camera.setViewOffset(state.cw, state.ch, -(inset.left - inset.right) / 2, -(inset.top - inset.bottom - (inset.bar || 0)) / 2, state.cw, state.ch); else camera.clearViewOffset();
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    state.dist = eye.distanceTo(at); state.tilt = e; state.turn = a; state.eyes = false;
    state.px = state.ch / (2 * Math.tan(FOV * Math.PI / 360) * state.dist);       // pixels to a metre, at what it looks at
    fly(false);
  }
  /* (0.7) From above the town down to someone's eyes, and up again: a short flight, not a cut (where pictures come too
     slowly for one, it is a cut). Called at the end of either aim, with which of the two it is. */
  let flight = null, was = null;
  const p0 = new THREE.Vector3(), q0 = new THREE.Quaternion();
  function fly(eyes) {
    const now = performance.now(), gap = was ? now - was.at : 1e9;
    if (was && was.eyes !== eyes && gap < 90) flight = {from: was.p.clone(), turn: was.q.clone(), fov: was.fov, at: now, ms: eyes ? 900 : 700};
    if (flight && gap > 200) flight = null;
    was = was || {p: new THREE.Vector3(), q: new THREE.Quaternion()};
    if (flight) {
      const f = Math.min(1, (now - flight.at) / flight.ms), k = f * f * (3 - 2 * f);
      if (f >= 1) flight = null;
      else {
        p0.copy(flight.from).lerp(camera.position, k); q0.copy(flight.turn).slerp(camera.quaternion, k);
        const floor = land.top(p0.x / T, p0.z / T) + 1; if (p0.y < floor) p0.y = floor;
        camera.position.copy(p0); camera.quaternion.copy(q0); eye.copy(p0);
        camera.fov = flight.fov + (camera.fov - flight.fov) * k; camera.near = Math.max(0.3, Math.min(camera.near, 2)); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      }
    }
    was.p.copy(camera.position); was.q.copy(camera.quaternion); was.fov = camera.fov; was.eyes = eyes; was.at = now;
  }
  /* (0.6) The camera at someone's eyes, as they walk: o {x, y (tiles), h (metres: the height of the eyes), yaw (radians:
     0 looks south, along +y; more turns to the east), pitch (radians up), back (metres behind the eyes: over the
     shoulder), fov (degrees the picture is high)}. The sun's shadows, the fog and the rain are worked out round a spot
     some way ahead, where the eyes look. */
  function aimEye(o) {
    const back = o.back || 0, pitch = (o.pitch || 0) - 0.16 * Math.min(1, back / 2), fov = o.fov || 70;      // (over the shoulder: a little above, looking a little down past the head)
    const cy = Math.cos(pitch), dx = Math.sin(o.yaw) * cy, dy = Math.sin(pitch), dz = Math.cos(o.yaw) * cy;
    eye.set(o.x * T - Math.sin(o.yaw) * back, o.h + back * 0.22, o.y * T - Math.cos(o.yaw) * back);
    if (back) { const floor = land.top(eye.x / T, eye.z / T) + 0.4; if (eye.y < floor) eye.y = floor; }
    eye.x += 0.017; eye.z += 0.011;       // (never exactly over a corner of the ground's net, as in the very middle of a tile: the pieces of ground round that corner then lose their pattern)
    camera.position.copy(eye); camera.up.set(0, 1, 0);
    at.set(eye.x + dx * 10, eye.y + dy * 10, eye.z + dz * 10); camera.lookAt(at);
    camera.fov = fov; camera.near = 0.1; camera.far = 6000;
    camera.clearViewOffset(); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    const ahead = 30;       // (where the shadows and the weather are worked out: some way ahead, on the ground)
    at.set(o.x * T + Math.sin(o.yaw) * ahead, 0, o.y * T + Math.cos(o.yaw) * ahead); at.y = land.top(at.x / T, at.z / T);
    state.groundY = at.y; state.dist = 40; state.tilt = 0.25; state.turn = o.yaw; state.eyes = true;
    state.px = state.ch / (2 * Math.tan(fov * Math.PI / 360) * 10);       // pixels to a metre, ten metres off
    fly(true);
  }
  /* What is left out of the picture where a computer is slow (spare.js): grass and leaves; shadows with every picture. */
  const cast = {q: new THREE.Quaternion(), p: new THREE.Vector3()};
  function spare(green, shade) { state.green = green; state.shade = shade; if (!shade) state.stale = 0; }
  /* One picture. env: what the sky needs of the moment (sky.js update), with L (the look of the moment: models.js
     look()) and rise (metres the water stands higher: a flood). Returns the sky's light of the moment. */
  function render(env) {
    state.time = env.time;
    terrain.recolor(env.L); plants.recolor(env.L); plants.view(camera, state.ch, state.green);
    if (grass) { grass.recolor(terrain.colours, env.L); grass.view(camera, at, state.eyes, state.ch, state.green); }
    air.snow.value = env.L.snow || 0; air.wind.value = (env.falls && env.falls.wind) || env.L.wind || 0; air.time.value = env.time;
    const light = sky.update({...env, eye, at, dist: state.dist, tall: state.ch, far: camera.far}); last = env;
    const winter = env.L.season === 'winter' ? env.L.mix : env.L.from === 'winter' ? 1 - env.L.mix : 0;
    water.update({time: env.time, beam: light.sunDir, beamCol: light.sunCol, glare: Math.min(1, light.shadow * 1.2), light: light.light, white: light.white, haze: scene.fog ? scene.fog.far : 0, land: terrain.colours, snow: env.L.snow || 0, ice: winter > 0.3 ? Math.min(1, (winter - 0.3) * 1.4) * (0.55 + 0.4 * (env.L.snow || 0)) : 0,
      rise: env.rise || 0, rough: 0.5 * air.wind.value, tall: state.ch});
    if (sun.castShadow) {                                         // (the sharp shadows: as far as what is looked at and a little beyond; the wide ones: as far as one sees)
      const near = state.eyes ? 42 : state.dist * 1.3, far = state.eyes ? 420 : Math.min(9000, state.dist * (2.4 + 3.2 * (1 - Math.min(1, state.tilt))) + 200);
      // (left out where a computer is slow: then they are drawn anew with every third picture, or when the view has turned or moved on)
      const anew = !state.shade || state.stale >= 2 || cast.q.angleTo(camera.quaternion) > 0.2 || cast.p.distanceTo(camera.position) > 0.08 * state.dist;
      sun.shadow.autoUpdate = false; sun.shadow.needsUpdate = anew; state.stale = anew ? 0 : state.stale + 1;
      sun.shadow.floor = lowest; sun.shadow.loose = state.shade ? 0.22 : 0;
      if (anew) { sun.shadow.reach(near, far); sun.shadow.normalBias = 0.02 + near / 1500; cast.q.copy(camera.quaternion); cast.p.copy(camera.position); }
    }
    renderer.render(scene, camera);
    if (!state.stale) state.drawn = renderer.info.render.triangles;
    return light;
  }
  /* (0.9) A small picture beside the big one, of one spot and from elsewhere: for the card of a building or a place. It
     goes onto a corner of the same canvas, after the page has taken the big picture off it, and the next big one is
     drawn over it. o {x, y (tiles), up (metres over the ground there: what it looks at), dist, tilt, turn, near
     (metres: what stands closer to the camera is left out)}; w, h: its size in points. Answers where on the canvas it
     is: [x, y, w, h], or null (nothing has been drawn yet). */
  let last = null;
  const lens = new THREE.PerspectiveCamera(LENS, 1, 1, 9000), lensAt = new THREE.Vector3();
  function snap(o, w, h) {
    if (!last) return null;
    w = Math.min(gl.width, Math.round(w)); h = Math.min(gl.height, Math.round(h));
    lensAt.set(o.x * T, land.top(o.x, o.y) + o.up, o.y * T);
    lens.position.set(lensAt.x + o.dist * Math.cos(o.tilt) * Math.sin(o.turn), lensAt.y + o.dist * Math.sin(o.tilt), lensAt.z + o.dist * Math.cos(o.tilt) * Math.cos(o.turn));
    lens.aspect = w / h; lens.near = Math.max(0.5, o.near || 1); lens.lookAt(lensAt); lens.updateProjectionMatrix(); lens.updateMatrixWorld();
    plants.view(lens, h, state.green); if (grass) grass.view(lens, lensAt, false, h, state.green);
    const light = sky.update({...last, eye: lens.position, at: lensAt, dist: o.dist, tall: h, far: lens.far}), bright = renderer.toneMappingExposure;
    if (sun.castShadow) { sun.shadow.needsUpdate = true; sun.shadow.floor = lowest; sun.shadow.loose = 0; sun.shadow.reach(o.dist * 1.4, o.dist * 9); sun.shadow.normalBias = 0.05; state.stale = 9; }
    renderer.setViewport(0, 0, w, h); renderer.setScissor(0, 0, w, h); renderer.setScissorTest(true);
    if (!low) renderer.toneMappingExposure = bright * (1 + 1.5 * (light.dark || 0));      // (by night a card's picture is taken with the shutter open longer: one wants to see what it is about)
    renderer.render(scene, lens); renderer.toneMappingExposure = bright;
    renderer.setScissorTest(false); renderer.setViewport(0, 0, gl.width, gl.height);
    return [0, gl.height - h, w, h];
  }
  /* Where a place of the world is on the screen: [x, y (CSS pixels), depth (metres from the camera; 0 or less: behind it),
     pixels a metre there]. `up`: metres over the ground (or the water) there; `flat`: over this height instead. */
  function project(x, y, up = 0, flat = null) {
    v.set(x * T, (flat == null ? land.top(x, y) : flat) + up, y * T);
    v2.copy(v).applyMatrix4(camera.matrixWorldInverse);
    const depth = -v2.z;
    v.project(camera);
    return [(v.x + 1) / 2 * state.cw, (1 - v.y) / 2 * state.ch, depth, depth > 0 ? state.ch / (2 * Math.tan(camera.fov * Math.PI / 360) * depth) : 0];
  }
  /* The line of sight through a point of the window (CSS pixels): from the camera (o), one long (d), in metres. */
  function ray(px, py) {
    v.set(px / state.cw * 2 - 1, 1 - py / state.ch * 2, 0.5).unproject(camera).sub(camera.position).normalize();
    return {o: camera.position.clone(), d: v.clone()};
  }
  /* The place on the land under a point of the window (CSS pixels): [x, y] in tiles, or null where the sky is. */
  function ground(px, py) {
    v.set(px / state.cw * 2 - 1, 1 - py / state.ch * 2, 0.5).unproject(camera).sub(camera.position).normalize();
    const o = camera.position;
    let t0 = 0, t = Math.max(1, camera.near), below = false;
    for (let i = 0; i < 700 && t < camera.far * 0.5; i++) {
      const y = o.y + v.y * t;
      if (y < land.top((o.x + v.x * t) / T, (o.z + v.z * t) / T)) { below = true; break; }
      t0 = t; t += Math.max(0.6, t * 0.012);
    }
    if (!below) return null;
    for (let i = 0; i < 14; i++) { const m = (t0 + t) / 2; if (o.y + v.y * m < land.top((o.x + v.x * m) / T, (o.z + v.z * m) / T)) t = m; else t0 = m; }
    return [(o.x + v.x * t) / T, (o.z + v.z * t) / T];
  }
  return Object.assign(api, {gl, renderer, scene, camera, sky, state, low, load, size, aim, aimEye, spare, render, snap, project, ground, ray,
    dispose() { terrain.dispose(); earth.dispose(); water.dispose(); sky.dispose(); plants.dispose(); if (grass) grass.dispose(); renderer.dispose(); const lose = renderer.getContext().getExtension('WEBGL_lose_context'); if (lose) lose.loseContext(); }});
}
