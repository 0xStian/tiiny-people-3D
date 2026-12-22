/* How to walk (0.7): a small panel that says how the one who is led is steered, and holds the choices there are about
   it. It is there the first time somebody walks, and goes by itself once they have found their feet; H, or the button
   in the bar, brings it back. */
import { $, el, bus, kept } from './util.js';
import { icon } from './icons.js';
import { walk, hand, setHand, walkHooks } from './walk.js';

const key = (...names) => el('span', 'keys', names.flatMap((n, i) => [i ? ' ' : null, el('kbd', '', n)]));
const row = (what, ...how) => el('tr', '', el('th', '', what), el('td', '', ...how));
let box = null, from = 0;

function choice(label, options, now, set) {      // a few buttons in a row, one of them on
  const seg = el('span', 'seg'); seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', label);
  for (const [value, text, title] of options) {
    const b = el('button', 'btn small' + (value === now() ? ' on' : ''), text); b.type = 'button'; if (title) b.title = title; b.setAttribute('aria-pressed', String(value === now()));
    b.onclick = () => { set(value); for (const o of seg.children) { const on = o === b; o.classList.toggle('on', on); o.setAttribute('aria-pressed', String(on)); } b.blur(); };
    seg.append(b);
  }
  return el('label', 'walkhelp-set', el('span', '', label), seg);
}

function draw() {
  const touch = matchMedia('(pointer: coarse)').matches, t = el('table', 'walkhelp-keys'), more = el('table', 'walkhelp-keys');
  if (touch) t.append(row('Go there', 'Tap the ground, someone, a house. Or use the pad.'), row('Look round', 'Drag over the picture.'), row('Do something', 'The round E button: with what is in front of you.'), row('From behind', 'Two fingers together.'));
  else {
    t.append(
      row('Go there', 'Click the ground, someone (to talk), a house (to go in), a tree …'),
      row('Look round', 'Drag over the picture, or move two fingers on the touchpad.'),
      row('Do something', key('E'), ' with what is in front of you'));
    more.append(
      row('Walk', key('W', 'S'), ' or ', key('↑', '↓')),
      row('Turn', key('A', 'D'), ' or ', key('←', '→')),
      row('Step aside', key('Shift'), ' with ', key('A', 'D')),
      row('Keep walking', key('Space')),
      row('Look up, down', key('R', 'F')),
      row('From behind', key('V'), ' or the mouse wheel'),
      row('Mouse look', key('M'), ' as in games'),
      row('Stop walking', key('Esc')));
  }
  const speed = el('input'); speed.type = 'range'; speed.min = -1; speed.max = 1; speed.step = 0.1; speed.value = Math.log2(hand.look); speed.setAttribute('aria-label', 'How fast you turn');
  speed.oninput = () => setHand('look', Math.round(2 ** Number(speed.value) * 100) / 100);
  speed.onchange = () => speed.blur();
  const shut = el('button', 'btn small round', icon('close', 14)); shut.type = 'button'; shut.title = 'Close (H)'; shut.setAttribute('aria-label', 'Close'); shut.onclick = () => close(true);
  return [el('div', 'walkhelp-top', el('b', '', 'How to walk'), shut), t, touch ? null : el('div', 'walkhelp-or', 'or with the keys'), touch ? null : more,
    el('label', 'walkhelp-set', el('span', '', 'Turning'), el('span', 'walkhelp-speed', el('span', 'tiny', 'slow'), speed, el('span', 'tiny', 'fast'))),
    choice('Dragging', [['pull', 'pulls the picture', 'Drag to the right, and the picture comes along to the right'], ['turn', 'turns your head', 'Drag to the right, and you look to the right']], () => hand.drag, v => setHand('drag', v))].filter(Boolean);
}
function open() {
  if (!box) { box = el('section', 'panel walkhelp'); box.id = 'walkhelp'; box.setAttribute('aria-label', 'How to walk'); $('hud').append(box); }
  box.replaceChildren(...draw()); box.hidden = false; from = walk.metres;
  bus.emit('walkhelp', true);
}
function close(known = false) {
  if (!box || box.hidden) return false;
  box.hidden = true;
  if (known) kept.set('.walkhelp', 'known');
  bus.emit('walkhelp', false);
  return true;
}
export const helpOpen = () => !!box && !box.hidden;
export const toggleHelp = () => { if (helpOpen()) close(true); else open(); };
/* H opens and closes it; false: closed, if it was open (was it?). */
walkHooks({help: on => { if (on === false) return close(true); toggleHelp(); return true; }});
bus.on('walking', on => { if (on && kept.get('.walkhelp') !== 'known') open(); else if (!on) close(); });
/* The first time it stays until they have walked a good way: then they know. */
bus.on('frame', () => { if (helpOpen() && walk.on && kept.get('.walkhelp') !== 'known' && walk.metres - from > 60) close(true); });
