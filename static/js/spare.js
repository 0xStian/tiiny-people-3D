/* What the picture leaves out when the computer is too slow for all of it, a step at a time, until about 45 pictures a
   second are held:
     1. green   the grass reaches less far, and the leaves on the trees are fewer and larger
     2. shade   the shadows are drawn anew with every third picture only
     3. at      the 3D picture is made of fewer pixels than the screen has and stretched (the names and words over it
                stay sharp), in three steps
   A step that does not help is taken back. If fewer pixels do not help either, it is the screen itself that is slow:
   then the picture stays sharp, and nothing more is tried. Where there is time to spare for a while, the last step is
   taken back and watched; if that cannot be held, it waits longer before it tries again. */
export const STEPS = [1, 0.8, 0.66, 0.5];
export function makeGuard() {
  const Q = {at: 0, green: false, shade: false, auto: true, force: false, seen: 0, gap: 0, slow: 0, fine: 0, since: 0, was: 0, step: '', back: null, none: {}, tried: 0, wait: 60000, stuck: false, set: false};
  const now3 = () => [Q.at, Q.green, Q.shade], back = () => { [Q.at, Q.green, Q.shade] = Q.back; };
  /* Everything back in the picture, and all to be found out anew (another picture was chosen in Settings). */
  Q.fresh = () => Object.assign(Q, {at: 0, green: false, shade: false, slow: 0, fine: 0, was: 0, tried: 0, none: {}, stuck: false, set: false});
  /* Called with every picture (now: milliseconds). Returns how sharp it is to be: 1 as sharp as the screen. */
  Q.next = now => {
    const gap = now - Q.seen;
    Q.seen = now;
    if (Q.stuck) return STEPS[Q.at];
    if (gap <= 0 || gap > 250 || document.hidden) { Q.slow = Q.fine = 0; return STEPS[Q.at]; }          // (the page was not being shown: that says nothing)
    if (now - Q.since < 1500 && (Q.was || Q.tried)) { Q.gap = 0; return STEPS[Q.at]; }      // (just changed: those pictures say nothing)
    Q.gap = Q.gap ? Q.gap + (gap - Q.gap) * 0.05 : gap;
    const fps = 1000 / Q.gap;
    if (Q.was) {
      if (now - Q.since > 4000) {                  // a step down was taken four seconds ago: did it help?
        if (fps < Q.was * (Q.step === 'at' ? 1.1 : 1.05)) { if (Q.step === 'at') Q.stuck = true; else for (const [i, k] of [[1, 'green'], [2, 'shade']]) if (Q[k] && !Q.back[i]) Q.none[k] = true; back(); }       // no: it is not that
        Q.was = 0; Q.slow = Q.fine = 0;
      }
      return STEPS[Q.at];
    }
    if (Q.tried) {                                 // the fuller picture is being tried
      if (now - Q.tried > 3500 && fps < 45) { back(); Q.wait = Math.min(600000, Q.wait * 2); Q.tried = 0; Q.since = now; Q.slow = Q.fine = 0; }       // it cannot be held: back, and wait longer before the next try
      else if (now - Q.tried > 10000) { Q.tried = 0; Q.slow = Q.fine = 0; }
      return STEPS[Q.at];
    }
    Q.slow = fps < 42 ? Q.slow + gap : 0;
    Q.fine = fps > 56 ? Q.fine + gap : 0;
    const step = !Q.green && !Q.none.green ? 'green' : !Q.shade && !Q.none.shade ? 'shade' : Q.at < STEPS.length - 1 ? 'at' : '';
    if (step && Q.slow > (step === 'green' ? 3000 : 1500)) {                 // too slow for three seconds: something goes
      Q.was = fps; Q.back = now3(); Q.step = step;
      if (step === 'at') {                         // as many fewer pixels as should bring it to fifty a second, a step at the least
        const want = STEPS[Q.at] * Math.sqrt(fps / 50), i = STEPS.findIndex(k => k <= want);
        Q.at = Math.max(Q.at + 1, i < 0 ? STEPS.length - 1 : i);
      } else { Q[step] = true; if (fps < 32 && !Q.none.shade) Q.shade = true; }       // (far too slow: both at once)
      Q.since = now; Q.slow = 0; Q.gap = 0;
    } else if (Q.fine > 20000 && now - Q.since > Q.wait && (Q.at > 0 || Q.shade || Q.green)) {
      Q.back = now3(); if (Q.at > 0) Q.at--; else if (Q.shade) Q.shade = false; else Q.green = false;
      Q.tried = now; Q.since = now; Q.fine = 0; Q.gap = 0;
    }
    return STEPS[Q.at];
  };
  return Q;
}
