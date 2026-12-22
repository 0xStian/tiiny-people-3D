/* The playhead: which moment of the world is on the screen just now, and where everyone is at it.

   The living world arrives a tick at a time, and not evenly: a tick in which a mind had to be asked comes late, the
   ones after it in a hurry. So the picture trails the newest moment a little and moves on at the pace the ticks
   really keep; whoever walks is drawn where it was at the playhead's moment, on the tiles it really walked. (Taken
   out of world.js as it was in Tiiny People 8.4: the 3D picture moves by it as the flat one did.) */
const LAG = 0.7;                // ticks the picture trails the newest moment by, at the least
const KEEP = 12;                // moments kept to move between
export const play = {frames: [], at: [], t: 0, last: 0, told: -1, jumps: 0, worst: 0, ms: 0, fps: 0};      // (jumps and worst: for whoever checks how smoothly it runs)

/* A new moment. One that follows on the last (`flow`: the living world, or the past played minute by minute) is
   moved into; any other is shown at once. Returns whether it follows on the last. */
export function take(frame, flow, now, minuteMs) {
  const F = play.frames, newest = F[F.length - 1];
  const next = !!(flow && newest && frame.t > newest.t && frame.t - newest.t <= 5);
  if (next) {
    if (now - play.at[play.at.length - 1] > 4000 + 4 * minuteMs) {      // the world stood still for a while: that says nothing about its pace
      play.at = play.at.map((_, i) => now - (play.at.length - i) * minuteMs);
    }
    F.push(frame); play.at.push(now);
    while (F.length > KEEP) { F.shift(); play.at.shift(); }
  } else if (flow && newest && frame.t === newest.t) F[F.length - 1] = frame;          // the same moment, told again (the town's state changed, not its time)
  else { play.frames = [frame]; play.at = [now]; play.t = frame.t; }
  return next;
}
function pace(minuteMs) {       // ticks per millisecond, as they have really been arriving
  const n = play.frames.length, nominal = 1 / minuteMs;
  if (n < 3) return nominal;
  const span = play.at[n - 1] - play.at[0];
  return span > 40 ? Math.min(4 * nominal, Math.max(nominal / 4, (play.frames[n - 1].t - play.frames[0].t) / span)) : nominal;
}
function wantLag() {            // the more unevenly the ticks come, the further behind the picture stays
  const n = play.at.length;
  if (n < 4) return LAG;
  let worst = 0;
  for (let i = 1; i < n; i++) worst = Math.max(worst, play.at[i] - play.at[i - 1]);
  const mean = (play.at[n - 1] - play.at[0]) / (n - 1);
  return Math.max(LAG, Math.min(3, LAG + (worst / Math.max(1, mean) - 1) * 0.5));
}
export function advance(now, minuteMs, most = 120) {      // (most: the longest a picture may have taken, in milliseconds, and still count as the one before)
  const F = play.frames, newest = F[F.length - 1].t, dt = Math.min(most, now - (play.last || now));
  play.last = now;
  if (F.length < 2) { play.t = newest; return; }
  const lag = newest - play.t, want = wantLag();
  if (lag > want + 5 || lag < 0) play.t = newest - Math.min(want, newest - F[0].t);       // far off (the window was hidden): be there at once
  else play.t = Math.min(newest, play.t + pace(minuteMs) * dt * Math.max(0, 1 + 0.7 * (lag - want)));
  play.t = Math.max(play.t, F[0].t);
}
export function frameAt(tau) {         // the latest moment that has come onto the screen
  const F = play.frames;
  let i = F.length - 1;
  while (i > 0 && F[i].t > tau + 1e-6) i--;
  return F[i];
}

/* Where a creature stands in a frame: on its tile, or part of the way to the next (slow ground takes several ticks a step). */
export const spot = b => b.step ? [b.x + (b.step[0] - b.x) * b.step[2], b.y + (b.step[1] - b.y) * b.step[2]] : [b.x, b.y];
function along(pts, k) {        // the point a part `k` of the way along a line of points
  let total = 0; const len = [];
  for (let i = 1; i < pts.length; i++) { len.push(Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); total += len[i - 1]; }
  let left = k * total;
  for (let i = 0; i < len.length; i++) {
    if (left <= len[i] || i === len.length - 1) { const f = len[i] ? Math.min(1, left / len[i]) : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f]; }
    left -= len[i];
  }
  return pts[pts.length - 1];
}
function raw(id, tau) {         // where a creature was at a moment between the frames we have
  const F = play.frames;
  let i = F.length - 1;
  while (i > 0 && F[i].t > tau) i--;
  const f0 = F[i], f1 = F[Math.min(F.length - 1, i + 1)], b0 = f0.by[id], b1 = f1.by[id];
  if (!b0 || !b1) return b0 || b1 ? spot(b0 || b1) : null;
  const p0 = spot(b0), p1 = spot(b1);
  if (f1 === f0 || tau <= f0.t) return p0;
  if (tau >= f1.t) return p1;
  const k = (tau - f0.t) / (f1.t - f0.t), far = Math.abs(p1[0] - p0[0]) + Math.abs(p1[1] - p0[1]);
  if (far > 1.05) {             // moments in between were missed: along the way it was on, never straight across what stands there
    const at = (b0.way || []).findIndex(w => w[0] === b1.x && w[1] === b1.y);
    if (at >= 0) return along([p0, ...b0.way.slice(0, at + 1), p1], k);
    if (far > 3) return k < 0.5 ? p0 : p1;
  }
  return [p0[0] + (p1[0] - p0[0]) * k, p0[1] + (p1[1] - p0[1]) * k];
}
/* The same, evened out over one tick: that rounds each corner inside its own tile, and lets a walk begin and end gently. */
export function where(id, tau) {
  const F = play.frames, lo = F[0].t, hi = F[F.length - 1].t;
  let x = 0, y = 0;
  for (const d of [-0.5, -0.25, 0, 0.25, 0.5]) { const p = raw(id, Math.max(lo, Math.min(hi, tau + d))); if (!p) return null; x += p[0] / 5; y += p[1] / 5; }
  return [x, y];
}
/* How it has been arriving, for whoever wants to know why the picture is not smooth: seconds between the world's
   minutes, on average and at the longest, of the last dozen. */
export function arriving() {
  const at = play.at, gaps = at.slice(1).map((t, i) => t - at[i]);
  return {every: gaps.length ? Math.round(gaps.reduce((s, v) => s + v, 0) / gaps.length) / 1000 : 0, longest: gaps.length ? Math.round(Math.max(...gaps)) / 1000 : 0};
}
