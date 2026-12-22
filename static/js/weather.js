/* The sky over the town, in numbers: the look of the moment (the season coming in, the snow that lies), the light of
   the hour, and how hard it rains or snows just now. Nothing here decides the weather: the world does
   (engine.weather); the picture's sky (3d/sky.js) shows it. */
import { A } from './util.js';
import { look } from './models.js';

/* The look of a frame, for everything that is drawn. `frac`: how far the picture is into that frame's tick. */
const ask = new URLSearchParams(location.search);       // /?season=winter&sky=storm&snow=1&wind=0.8 shows that look, whatever the town's own sky does (for whoever changes the drawing)
export function forced(frame) {
  if (!ask.has('season') && !ask.has('sky') && !ask.has('snow')) return frame;
  const sky = {...(frame.sky || {sky: 'clear', wind: 0, snow: 0})};
  if (ask.has('sky')) sky.sky = ask.get('sky');
  if (ask.has('snow')) sky.snow = Number(ask.get('snow'));
  if (ask.has('wind')) sky.wind = Number(ask.get('wind'));
  return {...frame, sky, clock: ask.has('season') ? {...frame.clock, season: ask.get('season')} : frame.clock};
}
export function lookOf(frame, W, frac = 0) {
  frame = forced(frame);
  const c = frame.clock, sd = W.season_days || 7, seasons = W.seasons || ['spring', 'summer', 'autumn', 'winter'];
  const turn = Math.floor(c.day / sd), season = c.season || seasons[(turn + (W.first_season || 0)) % seasons.length];
  const into = (c.day % sd) + (c.minute + frac) / (W.day || 1440);                // days since this season began
  const sky = frame.sky || {sky: 'clear', wind: 0, snow: 0};
  const dry = frame.calamity && frame.calamity.kind === 'drought' && frame.calamity.upon ? 1 : 0;       // (a drought: the land straw-coloured)
  return look(season, {mix: turn === 0 ? 1 : into, snow: sky.snow, wind: sky.wind, sky: sky.sky, rows: W.rows, dry, world: W.look});       // a world's first season was always there (and a world of 8.0 its own look)
}

/* The light of the hour (8.4): how dark it is (0 by day, 1 at night), how warm (the gold before sunset, the pink after
   sunrise: 0 to 1) and which of the two. The town's night is the same all year (that is when the world sleeps), but the
   evening darkens sooner the nearer winter is: a winter's evening is dark long before the town goes to bed, with its
   windows and lanterns lit; a summer's evening is golden until late. Deep night (from an hour after the town's night
   begins) is as it always was. */
export const EARLY = {summer: 0, spring: 40, autumn: 75, winter: 130};          // minutes by which the evening darkens before the town's night
const clamp01 = x => Math.max(0, Math.min(1, x));
export function lightOf(minute, season, W) {
  const [dusk, dawn] = (W && W.night) || [1320, 360], early = EARLY[season] || 0, set = dusk - early;
  let dark = 0;
  if (minute >= set) dark = (minute - set) / (60 + early);               // the evening's twilight, then night: full an hour after the town's night begins
  else if (minute < dawn - 60) dark = 1;
  else if (minute < dawn) dark = (dawn - minute) / 60;
  let warm = 0, kind = '';
  if (minute >= set - 150 && minute < set + 50) { kind = 'dusk'; warm = minute < set ? (minute - set + 150) / 150 : 1 - (minute - set) / 50; }
  else if (minute >= dawn - 20 && minute < dawn + 100) { kind = 'dawn'; warm = minute < dawn + 20 ? (minute - dawn + 20) / 40 : 1 - (minute - dawn - 20) / 80; }
  return {dark: clamp01(dark), warm: clamp01(warm), kind};
}

/* What falls, and how hard: each eases towards what the sky asks for, so that rain sets in and stops. */
const now = {rain: 0, snow: 0, fog: 0, gloom: 0, wind: 0};
let last = 0, flash = 0, nextFlash = 0, onThunder = null;
export function thunder(fn) { onThunder = fn; }       // called when lightning strikes (for the sound of it)
export const falling = () => ({...now});

function want(sky, winter) {
  const s = sky.sky, wind = sky.wind || 0;
  return {rain: s === 'rain' ? 0.55 : s === 'storm' && !winter ? 1 : 0, snow: s === 'snow' ? 0.6 : s === 'storm' && winter ? 1 : 0, fog: s === 'fog' ? 1 : 0,
    gloom: s === 'storm' ? 1 : s === 'rain' || s === 'snow' ? 0.45 : s === 'cloudy' || s === 'fog' ? 0.22 : 0, wind: s === 'storm' ? Math.max(0.7, wind) : wind};
}

/* A sign in the sky, sent by whoever watches the town: a rainbow by day, a light with a long tail by night. `f`: how
   far through its time it is (0 to 1). It comes and goes softly; the comet crosses the sky meanwhile. */
export function drawSign(g, cw, ch, dpr, kind, f, t) {
  const a = Math.max(0, Math.min(1, f * 8, (1 - f) * 8));
  if (!(a > 0)) return;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (kind === 'rainbow') {
    const cx = cw / 2, cy = ch * 1.02, R = Math.max(cw * 0.47, ch * 0.74), band = Math.max(6, R * 0.02);
    g.lineCap = 'butt'; g.lineWidth = band + 0.6;
    ['226,74,74', '240,150,60', '245,214,80', '110,190,100', '90,150,220', '140,110,200'].forEach((c, i) => {
      g.strokeStyle = `rgba(${c},${0.5 * a})`; g.beginPath(); g.ellipse(cx, cy, R - i * band, (R - i * band) * 0.84, 0, Math.PI, 2 * Math.PI); g.stroke();
    });
  } else {                               // from the right to the left, slowly, its tail behind it
    const x = cw * (0.84 - 0.6 * f), y = ch * (0.1 + 0.07 * f), len = Math.min(cw * 0.3, 320), tx = x + len * 0.98, ty = y - len * 0.2;
    const tail = g.createLinearGradient(x, y, tx, ty);
    tail.addColorStop(0, `rgba(255,248,220,${0.85 * a})`); tail.addColorStop(0.25, `rgba(190,220,255,${0.4 * a})`); tail.addColorStop(1, 'rgba(160,200,255,0)');
    g.fillStyle = tail; g.beginPath(); g.moveTo(x, y - 3.2); g.lineTo(tx, ty - 15); g.lineTo(tx, ty + 11); g.lineTo(x, y + 3.2); g.closePath(); g.fill();
    const glow = g.createRadialGradient(x, y, 0, x, y, 26);
    glow.addColorStop(0, `rgba(255,255,240,${a})`); glow.addColorStop(0.3, `rgba(220,235,255,${0.5 * a})`); glow.addColorStop(1, 'rgba(200,225,255,0)');
    g.fillStyle = glow; g.beginPath(); g.arc(x, y, 26, 0, 7); g.fill();
    g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.arc(x, y, 3.2 + 0.5 * Math.sin(t / 180), 0, 7); g.fill();
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
}

/* What falls just now, moved on by one picture: each eases towards what the sky asks for, so that rain sets in and
   stops; in a thunderstorm lightning strikes now and then (and whoever listens is told: thunder()). Returns {rain,
   snow, fog, gloom, wind, flash: how bright the lightning is at this moment, 0 to 1}. The picture's sky draws it. */
export function skyStep(L, season) {
  const ms = performance.now(), dt = Math.min(100, ms - (last || ms)), w = want({sky: L.sky || 'clear', wind: L.wind || 0}, season === 'winter');
  last = ms;
  for (const k of Object.keys(now)) now[k] += (w[k] - now[k]) * Math.min(1, dt / 1400);
  if (now.gloom > 0.85 && now.rain > 0.7) {                                  // a thunderstorm: lightning now and then
    if (!nextFlash) nextFlash = ms + 2500 + Math.random() * 6000;
    if (ms > nextFlash) { flash = ms; nextFlash = ms + 5000 + Math.random() * 11000; if (onThunder) onThunder(); }
  } else nextFlash = 0;
  let glow = 0;
  if (flash && ms - flash < 420) { const f = (ms - flash) / 420; glow = f < 0.12 ? 0.55 : f < 0.25 ? 0.1 : f < 0.36 ? 0.4 : 0.4 * (1 - (f - 0.36) / 0.64); }
  return {...now, flash: glow};
}
