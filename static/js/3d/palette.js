/* The colours of the land in the 3D picture, for a moment of the year: what grass, earth, a forest's floor, rock and
   the shore look like there, before light falls on them. The flat pictures (the maker's land, the cards) keep their
   own lighter ones (models.js); both are turned by the world's own look, so that a world is recognised in either.
   The grass on the ground (terrain.js), its blades (grass.js) and the leaves over it (plants.js) all ask here: they
   have to go together. */
import { retint } from '../models.js';
import { mix3 } from './kit.js';

const YEAR = {
  spring: {lush: [112, 154, 76], thin: [156, 172, 100], floor: [104, 120, 66], litter: [134, 114, 80], soil: [158, 132, 98], rock: [160, 156, 148], blade: [128, 172, 80], tip: [186, 206, 122]},
  summer: {lush: [104, 142, 70], thin: [162, 166, 100], floor: [88, 108, 62], litter: [130, 110, 78], soil: [168, 140, 104], rock: [162, 158, 149], blade: [116, 156, 74], tip: [190, 196, 118]},
  autumn: {lush: [132, 140, 78], thin: [184, 170, 112], floor: [116, 106, 68], litter: [146, 110, 72], soil: [154, 128, 96], rock: [158, 153, 144], blade: [148, 150, 84], tip: [208, 190, 124]},
  winter: {lush: [144, 144, 108], thin: [178, 168, 132], floor: [126, 116, 92], litter: [130, 110, 86], soil: [146, 126, 102], rock: [156, 154, 152], blade: [164, 156, 114], tip: [204, 192, 152]},
};
const DRIED = {lush: [168, 152, 86], thin: [194, 172, 108], floor: [134, 118, 70], litter: [146, 116, 74], soil: [168, 138, 98], rock: [158, 152, 142], blade: [188, 168, 98], tip: [214, 194, 128]};
const OF = {lush: '.', thin: '.', floor: 'f', litter: 'f', soil: ',', rock: '^', blade: '.', tip: '.'};       // which of the world's tints each of them takes
export const SAND = [212, 198, 164], GRAVEL = [150, 144, 132], BED = [78, 94, 86], ALP = [158, 152, 118];
/* Leaves on the ground, of an autumn. */
export const FALLEN = [[184, 122, 62], [152, 86, 52], [204, 168, 88]];

/* The leaves of each kind of tree by season (in autumn each tree turns its own colour); a pine is green the year round. */
export const LEAF = {
  round: {spring: [[116, 146, 64], [108, 140, 62]], summer: [[88, 120, 54], [96, 126, 56], [82, 114, 56]], autumn: [[182, 118, 54], [160, 86, 50], [188, 150, 66], [132, 126, 64]]},
  birch: {spring: [[148, 176, 86]], summer: [[124, 154, 72]], autumn: [[208, 174, 74], [214, 186, 88]]},
  willow: {spring: [[150, 172, 90]], summer: [[128, 152, 80]], autumn: [[184, 166, 90]]},
  pine: {spring: [[74, 106, 64]], summer: [[70, 102, 62]], autumn: [[68, 98, 60]], winter: [[60, 88, 62]]},
  bush: {spring: [[132, 168, 84]], summer: [[116, 152, 76]], autumn: [[184, 140, 76]]},
};
/* L: the look of the moment (models.js look()). Returns each colour as [r, g, b] up to 255. */
export function landColours(L) {
  const a = YEAR[L.from] || YEAR.summer, b = YEAR[L.season] || YEAR.summer, out = {}, tint = (L.world && L.world.tint) || {};
  for (const k of Object.keys(YEAR.summer)) {
    let c = mix3(a[k], b[k], L.mix);
    if (tint[OF[k]]) c = retint(c, tint[OF[k]]);
    out[k] = L.dry && DRIED[k] ? mix3(c, DRIED[k], L.dry * 0.8) : c;
  }
  out.shore = (L.world && L.world.shore) || SAND;
  out.rockDark = out.rock.map((v, i) => v * [0.60, 0.59, 0.60][i]);
  return out;
}
/* How much of a season shows just now, 0 to 1. */
export const partOf = (L, season) => (L.season === season ? L.mix : L.from === season ? 1 - L.mix : 0);
