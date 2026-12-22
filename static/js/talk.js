/* What is written over the picture: names, what is said and what goes through a mind, how a count went, what came
   of a talk; and, from far above, the land as a map with its names. All of it is drawn last and in the window's own
   pixels, on top of the land, so that no tree hides a word and it stays readable from any distance. Whoever draws
   the land (world.js) says where on the screen each head is.
   (The timing of speech and thoughts and the look of the bubbles are those of Tiiny People 8.4.) */
import { A, cap, OFFICE } from './util.js';

const oval = (g, x, y, rx, ry, fill) => { g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
const poly = (g, pts, fill) => { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fillStyle = fill; g.fill(); };
const line = (g, pts, stroke, width = 1) => { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.strokeStyle = stroke; g.lineWidth = width; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); };
export const FONT = 'ui-rounded, "Nunito", "Quicksand", system-ui, sans-serif';
const heard = {}, minded = {}, ended = {};
/* Whoever is no longer there is forgotten. */
export function forget(id) { delete heard[id]; delete minded[id]; }

/* ---- who says what, and for how long ---- */
export function speaks(b, now, t) {
  if (!b.said) { delete heard[b.id]; return null; }
  if (!A.live) return t - b.said_t <= b.hold + 1 ? {text: b.said, t: b.said_t, shown: 1e9} : null;
  let h = heard[b.id];
  if (!h || h.text !== b.said || h.t !== b.said_t) h = heard[b.id] = {text: b.said, t: b.said_t, at: now};
  const stay = Math.max(4200, b.hold * A.W.seconds_per_tick * 1000 + 1500);
  return now - h.at < stay ? {text: b.said, t: b.said_t, shown: Math.floor((now - h.at) / 22)} : null;
}

/* ---- what goes through whose mind ----
   A frame carries each inhabitant's latest thoughts (a plan, an evening thought, what it makes of a neighbour, a passing
   thought) and, while it walks up to someone, what it makes of that one. Each is shown once, one after the other, for
   as long as it takes to read: in real seconds while the town lives, over the moments after it in the past. What is
   said aloud comes first: a thought waits until its owner has spoken. */
const readMs = text => Math.max(3500, Math.min(9000, 1800 + 70 * text.length));
const STILL = 220;              // milliseconds a world minute counts for where the past stands still (a moment that was sought): thoughts stay for the minutes after them
let played = 0;                 // milliseconds a world minute lasts while the past is played (0: it is not being played)
export const playedMs = () => played;
/* Told by whoever plays the past (past.js): how long a world minute lasts on the screen now; 0 when it stops. */
export function setPlayed(ms) { played = Math.max(0, ms || 0); }
/* World minutes something stays to be read for, in the past: as long as reading it takes at the speed that is played. */
const minutesFor = ms => Math.max(played >= 400 ? 2 : 8, Math.min(34, Math.round(ms / (played || STILL))));
function approach(b) {          // on its way to someone: what it makes of that one, or the grudge it carries there
  const v = b.view;
  if (!v) return null;
  const name = A.names[v.of] || 'someone';
  if (v.text) return {key: `to:${v.of}`, kind: 'view', text: v.text.includes(name) ? v.text : `Of ${name}: ${v.text}`, about: v.of, lean: v.lean, sore: !!v.sore};
  return {key: `to:${v.of}`, kind: 'sore', text: `Sore at ${name}: ${v.sore}`, about: v.of, lean: -1, sore: true};
}
export function thinks(b, now, t, speaking) {
  const had = (b.mind || []).map(([at, kind, text, about, lean]) => ({key: `${at}:${kind}:${about}`, t: at, kind, text: kind === 'view' && about && !text.includes(A.names[about] || '\u0000') ? `Of ${A.names[about] || 'someone'}: ${text}` : text, about, lean}));
  const to = approach(b);
  if (!A.live) {                // the past: each thought over the moments after it was had, those of one moment in turn
    let from = -1e9, at = -1;
    for (const th of had) {
      const hold = minutesFor(readMs(th.text)), start = Math.max(th.t, th.t === at ? from : th.t);
      if (t >= start && t < start + hold) return {...th, age: 1e9, stay: 2e9};
      from = start + hold; at = th.t;
    }
    return to ? {...to, age: 1e9, stay: 2e9} : null;
  }
  const M = minded[b.id] || (minded[b.id] = {done: new Set(), wait: [], cur: null, to: null, fresh: true});
  for (const th of had) if (!M.done.has(th.key)) { M.done.add(th.key); if (!M.fresh || t - th.t <= 6) M.wait.push(th); }      // (what was thought before this page was opened isn't news)
  if (to && M.to !== to.key) { M.to = to.key; M.wait.unshift({...to, t}); } else if (!to) M.to = null;
  M.fresh = false;
  if (M.done.size > 60) M.done = new Set([...M.done].slice(-30));
  if (M.cur && speaking) { M.cur.at += now - (M.last || now); M.last = now; return null; }      // while it speaks, its thought waits
  M.last = now;
  if (M.cur && now - M.cur.at > M.cur.stay) M.cur = null;
  while (!M.cur && M.wait.length && !speaking) { const th = M.wait.shift(); if (t - th.t <= 60) M.cur = {...th, at: now, stay: readMs(th.text)}; }
  return M.cur ? {...M.cur, age: now - M.cur.at} : null;
}
/* What came of a talk: shown between the two for a few seconds, once. */
export function outcomes(cur, now) {
  const out = [], here = new Set();
  for (const c of cur.came || []) {
    const key = `${c.t}:${c.a}:${c.b}`;
    here.add(key);
    if (!A.live) { if (cur.t - c.t < minutesFor(readMs(c.text))) out.push({...c, age: 1e9, stay: 2e9}); continue; }
    const e = ended[key] || (ended[key] = {at: cur.t - c.t <= 6 ? now : -1e9, stay: readMs(c.text) - 500});
    if (now - e.at < e.stay) out.push({...c, age: now - e.at, stay: e.stay});
  }
  if (A.live) for (const key of Object.keys(ended)) if (!here.has(key)) delete ended[key];      // (kept for as long as the frames carry it: shown once, also in a town that stands still)
  return out;
}
const fade = x => Math.max(0, Math.min(1, x.age / 220, (x.stay - x.age) / 380));

function wrap(g, text, width, most) {
  const lines = []; let cur = '';
  for (const w of text.split(' ')) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > width && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur);
  if (lines.length > most) { lines.length = most; lines[most - 1] = lines[most - 1].replace(/.{0,2}$/, '…'); }
  return lines;
}

/* The land as a map: seen from far above, the land pales and its names stand on it: the town's own in large letters,
   and round the town the names it gave what it built, each with a thin line to its place. What stands apart from the
   town carries its name beside itself. In screen pixels and on the page only. Returns what it wrote (for whoever checks). */
const SERIF = 'Georgia, "Iowan Old Style", "Times New Roman", serif', INK = '#3a2c1d';
/* view V: {cw, ch (the window), unit (pixels a tile is wide at what the camera looks at), dark, at(x, y, up) (a place
   of the world on the screen: [x, y, depth]), looked (the parts of the land someone has looked around in, as a Set
   of "bx,by"; null in a world without places), places, graves, word (place -> its kind in words), tall (place -> how
   high it stands, metres)}. */
const haze = [document.createElement('canvas'), document.createElement('canvas')];
export function drawMap(g, dpr, cur, k, V) {
  const W = A.W, u = V.unit, cw = V.cw, ch = V.ch, small = cw < 700, c = W.center || [W.size[0] / 2, W.size[1] / 2], wrote = {k: Math.round(k * 100) / 100, town: '', names: [], apart: []};
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = `rgba(247,238,214,${0.13 * k * (1 - 0.6 * V.dark)})`; g.fillRect(0, 0, cw, ch);
  const spot = b => V.at(b.x, b.y, 0);
  const core = cur.buildings.filter(b => Math.abs(b.x - c[0]) + Math.abs(b.y - c[1]) <= 14), pts = (core.length ? core : [{x: c[0], y: c[1]}]).map(spot).filter(p => p[2] > 0);
  const ink = (text, x, y, font, align) => {
    g.font = font; g.textAlign = align; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.globalAlpha = k;
    g.strokeStyle = 'rgba(253,246,227,.94)'; g.lineWidth = 3.6; g.strokeText(text, x, y); g.fillStyle = INK; g.fillText(text, x, y);
    g.globalAlpha = 1; g.textBaseline = 'alphabetic';
  };
  const size = small ? 10.5 : 12.5, font = `italic 600 ${size}px ${SERIF}`, step = size + 6;
  if (V.looked) {                   // what nobody has looked around in yet lies under a haze: the land the town does not know
    const n = W.block || 8, [w, h] = W.size;
    const small1 = haze[0], small2 = haze[1], w1 = Math.max(8, Math.round(cw / 14)), h1 = Math.max(8, Math.round(ch / 14)), w2 = Math.max(4, Math.round(cw / 38)), h2 = Math.max(4, Math.round(ch / 38));
    small1.width = w1; small1.height = h1; small2.width = w2; small2.height = h2;      // (drawn small, made smaller, and large again: a haze has no edges)
    const g1 = small1.getContext('2d'), g2 = small2.getContext('2d');
    g1.scale(w1 / cw, h1 / ch); g1.fillStyle = 'rgb(232,231,222)'; g1.beginPath();
    for (let by = 0; by * n < h; by++) for (let bx = 0; bx * n < w; bx++) {
      if (V.looked.has(bx + ',' + by)) continue;
      const q = [[bx * n, by * n], [Math.min(w, bx * n + n), by * n], [Math.min(w, bx * n + n), Math.min(h, by * n + n)], [bx * n, Math.min(h, by * n + n)]].map(([x, y]) => V.at(x - 0.5, y - 0.5, 0));
      if (q.some(p => p[2] <= 0) || q.every(([x, y]) => x < -60 || x > cw + 60 || y < -60 || y > ch + 60)) continue;
      g1.moveTo(q[0][0], q[0][1]); for (const p of q.slice(1)) g1.lineTo(p[0], p[1]); g1.closePath();
    }
    g1.fill('nonzero');
    g2.imageSmoothingQuality = g.imageSmoothingQuality = 'high'; g2.drawImage(small1, 0, 0, w2, h2);
    g.globalAlpha = 0.27 * k * (1 - 0.5 * V.dark); g.drawImage(small2, 0, 0, cw, ch); g.globalAlpha = 1;
    wrote.unknown = [...Array(Math.ceil(h / n) * Math.ceil(w / n)).keys()].filter(i => !V.looked.has((i % Math.ceil(w / n)) + ',' + Math.floor(i / Math.ceil(w / n)))).length;
  }
  if (!pts.length) return wrote;
  const x0 = Math.min(...pts.map(p => p[0])) - 0.66 * u, x1 = Math.max(...pts.map(p => p[0])) + 0.66 * u, y0 = Math.min(...pts.map(p => p[1])) - 1.1 * u, y1 = Math.max(...pts.map(p => p[1])) + 0.35 * u;
  const named = cur.buildings.filter(b => b.name && b.done).map(b => ({name: b.name, p: spot(b), house: b.kind === 'house', over: 0.5 * u}));
  for (const q of V.places) { const p = V.at(q.x, q.y, 0); named.push({name: q.name || cap(`the ${V.word(q)}`), p, plain: true, over: Math.max(0.3 * u, p[1] - V.at(q.x, q.y, V.tall(q))[1])}); }
  if (V.graves.length) named.push({name: 'The graveyard', p: V.at(V.graves.reduce((s, q) => s + q[0], 0) / V.graves.length, V.graves.reduce((s, q) => s + q[1], 0) / V.graves.length, 0), plain: true, over: 0.3 * u});
  const onScreen = n => n.p[2] > 0 && n.p[0] > -30 && n.p[0] < cw + 30 && n.p[1] > 40 && n.p[1] < ch - 60, within = n => n.p[0] >= x0 && n.p[0] <= x1 && n.p[1] >= y0 && n.p[1] <= y1;
  // (A town of 35 named buildings: the two columns hold what the window has room for. Where it has not, the houses' names give way first: they are
  // read from closer up. And a name that stands apart never lies over a column: it used to, with every house that stood outside the wall.)
  const room = 2 * Math.max(3, Math.floor((ch - 118 - 88) / step) + 1), all = named.filter(n => onScreen(n) && within(n) && !n.plain);
  const kept = all.length <= room ? all : all.filter(n => !n.house).concat(all.filter(n => n.house)).slice(0, room);
  if (kept.length < all.length) wrote.left_out = all.length - kept.length;
  const inside = kept.sort((a, b) => a.p[0] - b.p[0]), half = Math.ceil(inside.length / 2), cy = (y0 + y1) / 2, set = [];
  for (const [col, side] of [[inside.slice(0, half), -1], [inside.slice(half), 1]]) {       // two columns, left and right of the town; each in the order its places stand from top to bottom
    col.sort((a, b) => a.p[1] - b.p[1]);
    g.font = font;
    const widest = Math.max(0, ...col.map(n => g.measureText(n.name).width));
    const x = side < 0 ? Math.max(widest + (small ? 8 : 78), x0 - 14) : Math.min(cw - widest - 8, x1 + 14);
    const top = Math.max(88, Math.min(ch - 118 - (col.length - 1) * step, cy - (col.length - 1) * step / 2));
    col.forEach((n, i) => set.push({n, x, y: top + i * step, side}));
  }
  g.globalAlpha = k * 0.55; g.strokeStyle = INK; g.fillStyle = INK; g.lineWidth = 0.8;
  for (const {n, x, y, side} of set) { const px = n.p[0], py = n.p[1] - 0.3 * u; g.beginPath(); g.moveTo(x - side * 4, y); g.lineTo(px, py); g.stroke(); g.beginPath(); g.arc(px, py, 1.6, 0, 7); g.fill(); }
  g.globalAlpha = 1;
  const taken = [];
  for (const {n, x, y, side} of set) { ink(n.name, x, y, font, side < 0 ? 'right' : 'left'); wrote.names.push(n.name); const w = g.measureText(n.name).width; taken.push([side < 0 ? x - w - 4 : x - 4, y - step / 2, w + 8, step]); }
  const titled = x1 > 0 && x0 < cw && y1 > 60 && y0 < ch - 80;                               // (is the town itself in the picture: then its name stands over it)
  if (titled) {                                                                              // (and no other name is written where the town's own will stand)
    g.font = `700 ${small ? 17 : 25}px ${SERIF}`;
    const tw = g.measureText(String(W.name).toUpperCase()).width + String(W.name).length * (small ? 2 : 4) + 16, ty = Math.max(small ? 96 : 104, y0 - (small ? 22 : 30)), mx = Math.max(90, Math.min(cw - 90, (x0 + x1) / 2));
    taken.push([mx - tw / 2, ty - 18, tw, small ? 42 : 52]);
  }
  for (const n of named.filter(n => onScreen(n) && (!within(n) || n.plain))) {             // what stands apart: its name over it, where there is room
    g.font = font;
    const w = g.measureText(n.name).width, x = Math.max(w / 2 + 6, Math.min(cw - w / 2 - 6, n.p[0]));
    const free = [n.p[1] - n.over - 12, n.p[1] + 0.3 * u + 9].map(y => [x - w / 2 - 4, y - step / 2, w + 8, step])       // over it, or under it where another name stands there already
      .find(box => !taken.some(r => box[0] < r[0] + r[2] && box[0] + box[2] > r[0] && box[1] < r[1] + r[3] && box[1] + box[3] > r[1]));
    if (!free) continue;
    taken.push(free); ink(n.name, x, free[1] + step / 2, font, 'center'); wrote.apart.push(n.name);
  }
  if (titled) {                                                                              // the town's own name over all of it, and what it has grown to
    const ty = Math.max(small ? 96 : 104, y0 - (small ? 22 : 30)), spaced = 'letterSpacing' in g, mx = Math.max(90, Math.min(cw - 90, (x0 + x1) / 2));
    if (spaced) g.letterSpacing = small ? '2px' : '4px';
    ink(String(W.name).toUpperCase(), mx + (spaced ? 2 : 0), ty, `700 ${small ? 17 : 25}px ${SERIF}`, 'center');
    if (spaced) g.letterSpacing = '0px';
    const folk = cur.bots.length, grown = cur.age_name ? `a ${cur.age_name} of ${folk}` : `${folk} live here`;
    ink(grown, mx, ty + (small ? 16 : 21), `italic 500 ${small ? 10.5 : 12.5}px ${SERIF}`, 'center');
    wrote.town = W.name; wrote.grown = grown;
  }
  return wrote;
}

/* Names and words are drawn last and in screen pixels, so that no tree hides them and they stay readable at any zoom. */
export function drawLabels(g, dpr, labels, V) {
  const hits = (boxes, x, y, w, h) => boxes.find(r => x < r[0] + r[2] && x + w > r[0] && y < r[1] + r[3] && y + h > r[1]);
  const tags = [], placed = [];
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  labels.sort((a, b) => (a.say ? a.say.t : -1) - (b.say ? b.say.t : -1));      // whoever spoke last is drawn last, on top
  const latest = {};                                                           // of two who talk, only the one who spoke last is "speaking now"
  const pair = l => l.to === 'all' ? 'all' : [l.id, l.to || l.id].sort().join();      // (of those who call out to everyone, too, only the last one is speaking now)
  for (const l of labels) if (l.say) { const key = pair(l); latest[key] = Math.max(latest[key] || 0, l.say.t); }
  for (const l of labels) {
    const sx = l.sx, sy = l.sy, top = l.top;
    if (l.name && (V.names || l.strong || l.say) && !l.nameless && !(V.eyes && l.say)) {      // (among them, 0.6: over the head, close by only; whoever speaks has the name in the bubble)
      g.font = `${l.strong ? 700 : 600} ${l.strong ? 12 : 11}px ${FONT}`; g.textAlign = 'center';
      const post = l.office && OFFICE[l.office];                                 // whoever holds an office wears its mark by the name
      const word = l.tag || l.name, w = g.measureText(word).width + 12 + (post ? 11 : 0); let ny = V.eyes ? top - 20 : sy + 6;
      for (let i = 0; i < 6 && hits(tags, sx - w / 2, ny, w, 15); i++) ny += 16;
      tags.push([sx - w / 2, ny, w, 15]);
      if (l.hid) g.globalAlpha = 0.42;                                           // (out of sight behind a building: the name is there, faintly)
      g.fillStyle = l.tag ? 'rgba(96,58,22,.9)' : l.strong ? 'rgba(36,28,20,.86)' : 'rgba(36,28,20,.58)'; g.beginPath(); g.roundRect(sx - w / 2, ny, w, 15, 7.5); g.fill();      // (someone from elsewhere: a tag of another colour)
      g.fillStyle = '#fff'; g.fillText(word, sx + (post ? 5.5 : 0), ny + 11);
      if (post) { const mx = sx - w / 2 + 9, my = ny + 7.5; g.fillStyle = post[1]; g.beginPath(); g.moveTo(mx, my - 4.6); g.lineTo(mx + 4.2, my); g.lineTo(mx, my + 4.6); g.lineTo(mx - 4.2, my); g.closePath(); g.fill(); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1; g.stroke(); }
      g.globalAlpha = 1;
    }
    if (!l.say) continue;
    const loud = l.to === 'all', now = latest[pair(l)] === l.say.t, k = (now ? 1 : 0.9) * (loud ? 1.22 : 1), weight = loud ? 700 : 500;      // said to everyone, at the assembly: bigger and bolder
    g.font = `${weight} ${13 * k}px ${FONT}`;
    const full = `${l.name}: ${l.say.text}`, lines = wrap(g, full, 210 * k, 6), lh = 16 * k;
    const bw = Math.max(...lines.map(s => g.measureText(s).width)) + 20 * k, bh = lines.length * lh + 12 * k;
    let bx = sx - bw / 2, by = top - bh - 14;
    for (let i = 0; i < 8; i++) { const hit = hits(placed, bx, by, bw, bh); if (!hit) break; by = hit[1] - bh - 6; bx += (i % 2 ? -1 : 1) * 16; }
    bx = Math.max(6, Math.min(g.canvas.width / dpr - bw - 6, bx));
    if (V.eyes) by = Math.max(70, Math.min(g.canvas.height / dpr - bh - 150, by));      // (among them, a face is near and high: the bubble stays on the screen, clear of the bars)
    placed.push([bx, by, bw, bh]);
    const ink = `hsl(${l.hue} 58% 40%)`;
    g.globalAlpha = now ? 1 : 0.6;
    const tx = Math.max(bx + 14, Math.min(bx + bw - 14, sx));
    g.fillStyle = loud ? 'rgba(255,249,224,.99)' : 'rgba(255,253,246,.98)'; g.strokeStyle = ink; g.lineWidth = (now ? 2 : 1.5) * (loud ? 1.6 : 1);
    if (loud && now) { g.save(); g.globalAlpha = 0.35; g.lineWidth = 1.5; g.beginPath(); g.roundRect(bx - 4, by - 4, bw + 8, bh + 8, 11 * k + 4); g.stroke(); g.restore(); }      // it carries
    g.beginPath(); g.roundRect(bx, by, bw, bh, 11 * k); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(tx - 7, by + bh - 1); g.lineTo(sx, Math.min(top - 2, by + bh + 12)); g.lineTo(tx + 7, by + bh - 1); g.fill();        // the tail points at whoever speaks
    g.beginPath(); g.moveTo(tx - 7, by + bh); g.lineTo(sx, Math.min(top - 2, by + bh + 12)); g.lineTo(tx + 7, by + bh); g.stroke();
    g.textAlign = 'left';
    let left = l.say.shown + l.name.length + 2;                              // the words appear as they are spoken
    lines.forEach((text, i) => {
      const lx = bx + 10 * k, ly = by + 6 * k + (i + 0.78) * lh, part = text.slice(0, Math.max(0, left));
      left -= text.length + 1;
      if (i === 0 && text.startsWith(l.name + ':')) {
        g.font = `700 ${13 * k}px ${FONT}`; g.fillStyle = ink; g.fillText(l.name + ':', lx, ly);
        const nw = g.measureText(l.name + ': ').width; g.font = `${weight} ${13 * k}px ${FONT}`; g.fillStyle = '#2a2219'; g.fillText(part.slice(l.name.length + 2), lx + nw, ly);
      } else { g.fillStyle = '#2a2219'; g.fillText(part, lx, ly); }
    });
    g.globalAlpha = 1;
  }
  const wide = g.canvas.width / dpr;
  for (const l of labels) {                    // what goes through a mind: a cloud, small bubbles leading down to the head, slanted words; never a pointed tail
    const th = l.think;
    if (!th || l.say) continue;
    const sx = l.sx, top = l.top, k = l.strong ? 1 : 0.94, plain = th.kind === 'sore';
    g.font = `${plain ? '600' : 'italic 500'} ${12.5 * k}px ${FONT}`;
    const mark = th.kind === 'passing' ? 0 : 17 * k;      // room for the small picture that says what kind of thought it is
    const lines = wrap(g, th.text, 196 * k, l.strong ? 7 : 4), lh = 15.5 * k;
    const bw = Math.max(...lines.map(s => g.measureText(s).width)) + 22 * k + mark, bh = lines.length * lh + 13 * k;
    let bx = sx - bw / 2, by = top - bh - 24;
    for (let i = 0; i < 8; i++) { const hit = hits(placed, bx, by, bw, bh); if (!hit) break; by = hit[1] - bh - 6; bx += (i % 2 ? -1 : 1) * 16; }
    bx = Math.max(6, Math.min(wide - bw - 6, bx));
    placed.push([bx, by, bw, bh]);
    g.globalAlpha = fade(th) * (l.strong ? 1 : 0.94);
    g.fillStyle = 'rgba(244,241,252,.97)'; g.strokeStyle = `hsl(${l.hue} 30% 46%)`; g.lineWidth = 1.5;
    const tx = Math.max(bx + 16, Math.min(bx + bw - 16, sx)), foot = by + bh, head = Math.min(top - 3, foot + 20);
    for (const [f, r] of [[0.38, 4.4], [0.82, 2.6]]) { g.beginPath(); g.arc(tx + (sx - tx) * f, foot + (head - foot) * f, r, 0, 7); g.fill(); g.stroke(); }
    g.setLineDash([5, 3.2]); g.beginPath(); g.roundRect(bx, by, bw, bh, Math.min(15 * k, bh / 2)); g.fill(); g.stroke(); g.setLineDash([]);
    const mx = bx + 13 * k, my = by + 6.5 * k + lh * 0.55;
    if (th.kind === 'plan') { g.strokeStyle = '#e0a020'; g.lineWidth = 1.3; for (let a = 0; a < 8; a++) { g.beginPath(); g.moveTo(mx + Math.cos(a * 0.785) * 4.6, my + Math.sin(a * 0.785) * 4.6); g.lineTo(mx + Math.cos(a * 0.785) * 6.4, my + Math.sin(a * 0.785) * 6.4); g.stroke(); } oval(g, mx, my, 3.2, 3.2, '#f0b030'); }
    else if (th.kind === 'evening') { oval(g, mx, my, 4.6, 4.6, '#7480c4'); oval(g, mx + 2.2, my - 1.4, 3.9, 3.9, 'rgb(244,241,252)'); }
    else if (th.kind === 'view' || plain) {      // whom it is about, in that one's colour; a small heart if it is fond of it, a small cloud if it is cross
      oval(g, mx, my, 4.2, 4.2, `hsl(${A.hues[th.about] ?? 40} 62% 56%)`);
      if (th.sore || (th.lean != null && th.lean <= -0.5)) for (const [dx, r] of [[-2.4, 1.9], [0, 2.5], [2.4, 1.9]]) oval(g, mx + dx, my + 8.5, r, r * 0.8, '#6f6a66');
      else if (th.lean != null && th.lean >= 0.5) { oval(g, mx - 1.5, my + 8, 1.8, 1.8, '#e0506e'); oval(g, mx + 1.5, my + 8, 1.8, 1.8, '#e0506e'); poly(g, [mx - 3.1, my + 8.7, mx, my + 12, mx + 3.1, my + 8.7], '#e0506e'); }
    }
    g.textAlign = 'left'; g.fillStyle = plain ? '#5c4334' : '#39334f';
    lines.forEach((text, i) => g.fillText(text, bx + 11 * k + mark, by + 6.5 * k + (i + 0.78) * lh));
    g.globalAlpha = 1;
  }
  if (labels.count) {                          // how the count went: over the fire, for as long as the town stands there
    const c = labels.count, sx = c.sx;
    g.font = `700 13px ${FONT}`;
    const head = c.office ? `The town has chosen, ${c.yes} to ${c.no}` : c.kept ? `The town takes ${c.guest ? 'the stranger in' : 'it up'}, ${c.yes} to ${c.no}` : `The town says no, ${c.no} to ${c.yes}`;
    g.font = `500 12px ${FONT}`;
    const lines = wrap(g, `“${c.text}”`, 250, 2); g.font = `700 13px ${FONT}`;
    const bw = Math.max(g.measureText(head).width + 34, ...lines.map(s => { g.font = `500 12px ${FONT}`; return g.measureText(s).width + 26; })), bh = 26 + lines.length * 15;
    let bx = Math.max(6, Math.min(wide - bw - 6, sx - bw / 2)), by = c.top - bh;
    for (let i = 0; i < 8; i++) { const hit = hits(placed, bx, by, bw, bh); if (!hit) break; by = hit[1] - bh - 6; }
    placed.push([bx, by, bw, bh]);
    g.globalAlpha = Math.min(1, c.age / 300);
    g.fillStyle = c.kept ? 'rgba(38,74,40,.93)' : 'rgba(92,40,30,.93)'; g.beginPath(); g.roundRect(bx, by, bw, bh, 12); g.fill();
    const ix = bx + 15, iy = by + 14;
    if (c.kept) { g.fillStyle = '#8fdc7c'; g.beginPath(); g.moveTo(ix - 5, iy + 4); g.quadraticCurveTo(ix - 5.4, iy - 4.6, ix + 5, iy - 4.6); g.quadraticCurveTo(ix + 5.2, iy + 4, ix - 5, iy + 4); g.fill(); }
    else { line(g, [ix - 4, iy - 4, ix + 4, iy + 4], '#ff9d86', 2.4); line(g, [ix + 4, iy - 4, ix - 4, iy + 4], '#ff9d86', 2.4); }
    g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = `700 13px ${FONT}`; g.fillText(head, bx + 27, by + 18.5);
    g.font = `500 12px ${FONT}`; g.fillStyle = 'rgba(255,255,255,.88)'; lines.forEach((text, i) => g.fillText(text, bx + 13, by + 35 + i * 15));
    g.globalAlpha = 1;
  }
  if (labels.banner) {                         // what the town stands together for, when it is no vote: a feast, a burial
    const c = labels.banner, sx = c.sx;
    g.font = `700 13px ${FONT}`;
    const bw = g.measureText(c.text).width + 26, bh = 26;
    let bx = Math.max(6, Math.min(wide - bw - 6, sx - bw / 2)), by = c.top - bh;
    for (let i = 0; i < 8; i++) { const hit = hits(placed, bx, by, bw, bh); if (!hit) break; by = hit[1] - bh - 6; }
    placed.push([bx, by, bw, bh]);
    g.fillStyle = c.feast ? 'rgba(140,84,24,.93)' : 'rgba(52,56,66,.93)'; g.beginPath(); g.roundRect(bx, by, bw, bh, 12); g.fill();
    g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(c.text, bx + bw / 2, by + 17.5);
  }
  const byId = Object.fromEntries(labels.map(l => [l.id, l]));
  for (const c of labels.came || []) {         // what came of a talk: a dark ribbon between the two, in the voice of the name tags, not of anyone speaking
    const two = [byId[c.a], byId[c.b]].filter(Boolean);
    if (!two.length) continue;
    const sx = two.reduce((s, l) => s + l.sx, 0) / two.length, top = Math.min(...two.map(l => l.top));
    if (sx < V.inset.left + 30 || sx > wide - V.inset.right - 30) continue;       // the two stand behind an open card: no ribbon sticking out from under it
    g.font = `600 11.5px ${FONT}`;
    const lines = wrap(g, c.text, 220, 2), lh = 14.5, bw = Math.max(...lines.map(s => g.measureText(s).width)) + 36, bh = lines.length * lh + 9;
    let bx = sx - bw / 2, by = top - bh - 12;
    for (let i = 0; i < 8; i++) { const hit = hits(placed, bx, by, bw, bh); if (!hit) break; by = hit[1] - bh - 5; }
    bx = Math.max(6, Math.min(wide - bw - 6, bx));
    placed.push([bx, by, bw, bh]);
    g.globalAlpha = fade(c);
    g.fillStyle = 'rgba(36,28,20,.86)'; g.beginPath(); g.roundRect(bx, by, bw, bh, Math.min(11, bh / 2)); g.fill();
    const ix = bx + 13, iy = by + bh / 2;       // how it left the two: a heart, a cloud, a bolt, or simply an arrow
    if (c.left === 'quarrel') poly(g, [ix + 1, iy - 6, ix - 3.5, iy + 0.8, ix - 0.4, iy + 0.8, ix - 1.4, iy + 6, ix + 3.6, iy - 1.2, ix + 0.4, iy - 1.2], '#ffd24a');
    else if (c.left === 'words' || c.left === 'apart') for (const [dx, r] of [[-3, 2.4], [0, 3.2], [3, 2.4]]) oval(g, ix + dx, iy, r, r * 0.8, '#b9b3ad');
    else if (c.left === 'made up' || c.left === 'closer') { oval(g, ix - 2.1, iy - 1.2, 2.5, 2.5, '#f0708a'); oval(g, ix + 2.1, iy - 1.2, 2.5, 2.5, '#f0708a'); poly(g, [ix - 4.4, iy - 0.2, ix, iy + 4.6, ix + 4.4, iy - 0.2], '#f0708a'); }
    else line(g, [ix - 4, iy, ix + 3.5, iy, ix + 0.5, iy - 3, ix + 3.5, iy, ix + 0.5, iy + 3], '#e9dfcf', 1.6);
    g.textAlign = 'left'; g.fillStyle = '#fff';
    lines.forEach((text, i) => g.fillText(text, bx + 25, by + 4.5 + (i + 0.78) * lh));
    g.globalAlpha = 1;
  }
}
