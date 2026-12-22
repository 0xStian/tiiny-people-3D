"""The shape of the land (Tiiny People 3D, engine 1001).

A land has heights: the ground of every tile, in decimetres over the level of its lakes and its sea. Rivers run down
it, each with a water surface that only ever falls on its way, and where one drops steeply there is a waterfall.
The heights matter to whoever lives there: a step uphill takes longer, a slope that is too steep cannot be walked
at all, and whoever stands high sees further.

Kept with the world, in state["land"], made once by mapgen.make_land() and never changed:

  "relief": {"v": 1, "tile": 80, "k": key, "rows": [...]}       one height per tile, two characters each, row by row
  "rivers": [{"tiles": [[x, y], …], "surface": [dm, …],         each from its source to its mouth; `end`: the tile of
              "end": {"pos", "surface", "kind"}}, …]            the lake, the sea or the river it runs into ("edge":
                                                                 it leaves the land)

Nothing here asks a clock, a model or a random number. What is worked out from a relief (the links between tiles,
how rough the ground is, how far one sees) is kept beside it while the program runs, and is never part of the state.
"""

from __future__ import annotations

import zlib

DIGITS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"
VALUE = {c: i for i, c in enumerate(DIGITS)}
BASE = 512                 # added to a height before it is written: nothing lies deeper than 51 m, or higher than 358 m
AROUND = ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (1, -1), (-1, 1), (-1, -1))      # the four sides first, then the corners


# -- writing and reading ------------------------------------------------------------------------------------------------
def encode(heights, w: int, h: int) -> list:
    """Heights (decimetres, one flat list) as rows of text, two characters a tile."""
    out = []
    for y in range(h):
        row = []
        for x in range(w):
            v = max(0, min(4095, heights[y * w + x] + BASE))
            row.append(DIGITS[v >> 6] + DIGITS[v & 63])
        out.append("".join(row))
    return out


def decode(rows) -> list:
    """The heights of encode()'s rows, as one flat list."""
    out = []
    for row in rows:
        out += [(VALUE[row[i]] << 6 | VALUE[row[i + 1]]) - BASE for i in range(0, len(row), 2)]
    return out


def put(land: dict, heights, w: int, h: int, tile: int = 80) -> dict:
    """Give a land its relief (and the key under which what is worked out from it is kept)."""
    rows = encode(heights, w, h)
    land["relief"] = {"v": 1, "tile": tile, "k": f"{w}x{h}-{zlib.crc32(''.join(rows).encode()):08x}", "rows": rows}
    return land


def valid(land, w: int, h: int) -> bool:
    """Is this a relief for a land of w by h tiles? (A world's file comes from someone else's computer.)"""
    r = land.get("relief") if isinstance(land, dict) else None
    if not isinstance(r, dict) or not isinstance(r.get("rows"), list) or len(r["rows"]) != h or not isinstance(r.get("tile"), int) or not 10 <= r["tile"] <= 1000:
        return False
    if not all(isinstance(row, str) and len(row) == 2 * w and all(c in VALUE for c in row) for row in r["rows"]):
        return False
    rivers = land.get("rivers")
    if not isinstance(rivers, list) or len(rivers) > 64:
        return False
    for river in rivers:
        if not isinstance(river, dict) or not isinstance(river.get("tiles"), list) or not isinstance(river.get("surface"), list) or len(river["tiles"]) != len(river["surface"]):
            return False
        if not all(isinstance(t, list) and len(t) == 2 and all(isinstance(v, int) and not isinstance(v, bool) for v in t) and 0 <= t[0] < w and 0 <= t[1] < h for t in river["tiles"]):
            return False
        if not all(isinstance(s, int) and not isinstance(s, bool) and -BASE <= s <= 4095 - BASE for s in river["surface"]):
            return False
    return True


# -- making it (for mapgen) ------------------------------------------------------------------------------------------------
def _at(s: float, curve) -> int:
    """A value on a line through the points of `curve` ([[where, value], …], rising in `where`), as a whole number."""
    if s <= curve[0][0]:
        return int(curve[0][1])
    for (a, va), (b, vb) in zip(curve, curve[1:]):
        if s <= b:
            v = va + (vb - va) * (s - a) / (b - a) if b > a else vb
            return int(v + 0.5) if v >= 0 else -int(-v + 0.5)
    return int(curve[-1][1])


def shape(rules, raw, sea: float, top: float, paths) -> tuple:
    """A land's heights and its rivers, from what the land maker worked with: `raw` (its own height field, rows of
    numbers), `sea` and `top` (below the one lies water, above the other rock) and `paths` (the rivers it traced, each
    a list of (x, y) from the source down). Returns (heights in decimetres as one flat list, the rivers as they are
    kept, and for each of them the places along it where it can be waded).

    A tile's height follows from its rank among the land's tiles, so that every land has its share of low ground,
    of hills and, where there is rock, of mountains (rules["relief"]["curve"]); under water the bed sinks with the
    rank likewise ("bed"). A river's surface lies a little under the ground it runs through and never rises on its
    way; its bed is cut under that, and the banks beside it are taken down to it, so that a river lies in a valley
    of its own and not in a slit."""
    rule = rules["relief"]
    r = rule["river"]
    h, w = len(raw), len(raw[0])
    land = sorted((raw[y][x], y, x) for y in range(h) for x in range(w) if raw[y][x] >= sea)
    wet = sorted((-raw[y][x], y, x) for y in range(h) for x in range(w) if raw[y][x] < sea)        # the shallowest first
    H = [0] * (w * h)
    n = len(land)
    low = sum(1 for v, _, _ in land if v <= top)
    ur = low / n if n else 1.0
    for i, (_, y, x) in enumerate(land):
        u = i / (n - 1) if n > 1 else 0.0
        s = (u / ur if ur > 0 else 1.0) if u <= ur else 1 + (u - ur) / (1 - ur)
        H[y * w + x] = _at(s, rule["curve"])
    for i, (_, y, x) in enumerate(wet):
        H[y * w + x] = _at(i / (len(wet) - 1) if len(wet) > 1 else 0.0, rule["bed"])
    # the rivers: a surface that only falls, from the source to wherever it goes, and that never stands over the land
    # beside it: where the ground at its side lies lower, the river has cut itself down to it (water runs along the
    # lowest line, not along a hillside); beside a lake or the sea it lies at their level
    def beside(x, y):
        return [(x + dx, y + dy) for dx, dy in AROUND if 0 <= x + dx < w and 0 <= y + dy < h]
    level_of, rivers = {}, []
    for path in paths:
        tiles, surface, end, level = [], [], None, None
        own = set(map(tuple, path))
        for x, y in path:
            if raw[y][x] < sea:                    # into a lake or the sea
                end = {"pos": [x, y], "surface": 0, "kind": "water"}
                break
            if (x, y) in level_of:                 # into a river that was there before it
                end = {"pos": [x, y], "surface": level_of[(x, y)], "kind": "river"}
                break
            here = max(0, H[y * w + x] - r["under"])
            around = beside(x, y)
            if any(raw[b][a] < sea for a, b in around):
                here = 0
            else:
                banks_ = [H[b * w + a] for a, b in around if (a, b) not in own and (a, b) not in level_of]
                here = max(0, min([here] + [v - 1 for v in banks_]))
            level = here if level is None else min(level, here)
            tiles.append([x, y])
            surface.append(level)
        if not tiles:
            continue
        if end is None:
            end = {"pos": list(tiles[-1]), "surface": surface[-1], "kind": "edge"}
        surface = [max(s, end["surface"]) for s in surface]            # (never under what it runs into)
        for (x, y), s in zip(tiles, surface):
            level_of[(x, y)] = s
        rivers.append({"tiles": tiles, "surface": surface, "end": end})
    # the beds, and the banks beside them
    for river in rivers:
        for (x, y), s in zip(river["tiles"], river["surface"]):
            H[y * w + x] = s - r["depth"]
    near1, near2 = {}, {}
    for (x, y), s in level_of.items():
        for dy in (-2, -1, 0, 1, 2):
            for dx in (-2, -1, 0, 1, 2):
                a, b = x + dx, y + dy
                if (dx or dy) and 0 <= a < w and 0 <= b < h and raw[b][a] >= sea and (a, b) not in level_of:
                    ring = near1 if max(abs(dx), abs(dy)) == 1 else near2
                    if s > ring.get((a, b), -10 ** 9):
                        ring[(a, b)] = s
    for (a, b), s in near2.items():
        if (a, b) not in near1 and H[b * w + a] > s + r["bank2"]:
            H[b * w + a] = s + r["bank2"]
    for (a, b), s in near1.items():
        if H[b * w + a] > s + r["bank"]:
            H[b * w + a] = s + r["bank"]
        elif H[b * w + a] <= s:                    # (where a river could not cut down, held up by what it runs into, its bank stands a little over it)
            H[b * w + a] = s + 1
    # where each can be waded: once in every stretch, on a straight reach of it where the water runs calmest and there
    # is a bank to step onto on either side (in a bend the inner bank only touches at a corner)
    limit = rule["climb"] * rule["tile"] // 100

    def banks(river, i) -> bool:
        (x, y), s = river["tiles"][i], river["surface"][i]
        (ax, ay), (bx, by) = river["tiles"][i - 1], river["tiles"][i + 1]
        if (x - ax, y - ay) != (bx - x, by - y):
            return False
        for px, py in ((x - (by - y), y + (bx - x)), (x + (by - y), y - (bx - x))):
            if not (0 <= px < w and 0 <= py < h) or raw[py][px] < sea or (px, py) in level_of or abs(H[py * w + px] - (s - r["wade"])) > limit:
                return False
        return True
    stretch, fords = rules["land"].get("ford", 15), []
    for river in rivers:
        s, m, mine = river["surface"], len(river["tiles"]), []
        drop = lambda i: s[max(0, i - 1)] - s[min(m - 1, i + 1)]
        k = stretch // 2
        while k < m:
            near = [i for i in range(k - 4, k + 5) if 4 < i < m - 4 and banks(river, i)]
            if near:
                best = min(near, key=lambda i: (drop(i), abs(i - k), i))
                if drop(best) <= r["calm"]:
                    mine.append(best)
            k += stretch
        fords.append(mine)
        for i in mine:
            x, y = river["tiles"][i]
            H[y * w + x] = s[i] - r["wade"]
    return H, rivers, fords


def falls(land: dict, least: int) -> list:
    """Where a land's rivers fall `least` decimetres or more from one tile to the next: [{"river", "at": the tile
    above, "to": the tile below, "top", "foot" (the water's surface above and below), "drop"}], along each river in
    its order."""
    out = []
    for k, river in enumerate(land.get("rivers") or ()):
        tiles, s = river["tiles"], river["surface"]
        steps = [(tiles[i], tiles[i + 1], s[i], s[i + 1]) for i in range(len(tiles) - 1)]
        end = river.get("end") or {}
        if tiles and end.get("kind") in ("water", "river"):
            steps.append((tiles[-1], end["pos"], s[-1], end["surface"]))
        out += [{"river": k, "at": list(a), "to": list(b), "top": hi, "foot": lo, "drop": hi - lo} for a, b, hi, lo in steps if hi - lo >= least]
    return out


def river_tiles(land) -> set:
    """Every tile of a land's rivers, as (x, y)."""
    return {(t[0], t[1]) for river in (land or {}).get("rivers") or () for t in river["tiles"]}


# -- reading it (for the engine) ------------------------------------------------------------------------------------------------
class Relief:
    """A land's relief, worked out once: `ground` (every tile's ground or bed), `water` (the surface of the water on
    a tile, None on dry land), `walk` (the height feet are at: the ground, a ford's bed, the deck a bridge would
    have over water), `links` (for every tile the tiles one step away that the slope allows: (tile, run, extra,
    corner, corner); a step straight on has a run of 10, one across a corner 14, in tenths of what the ground costs;
    `extra` is what the climb or the steep way down adds, in tenths of a tick; the corners are the two tiles a
    diagonal step passes between, -1 for a straight one), `rough` (how uneven the ground is round a tile)."""

    def __init__(self, land: dict, rows, rules: dict):
        rule = rules["relief"]
        self.rule = rule
        self.key = land["relief"]["k"]
        self.h, self.w = len(rows), len(rows[0])
        w, h = self.w, self.h
        self.tile = land["relief"]["tile"]
        self.ground = decode(land["relief"]["rows"])
        chars = {name: t["char"] for name, t in rules["terrain"].items()}
        wet, ford = chars["water"], chars.get("ford", "")
        self.water = [None] * (w * h)
        for river in land.get("rivers") or ():
            for (x, y), s in zip(river["tiles"], river["surface"]):
                self.water[y * w + x] = s
        self.walk = list(self.ground)
        self.level = list(self.ground)                # what one looks out over: the ground, or the water that lies on it
        for y in range(h):
            row = rows[y]
            for x in range(w):
                i = y * w + x
                if row[x] == wet:
                    if self.water[i] is None:
                        self.water[i] = 0
                    self.walk[i] = self.water[i] + rule["deck"]
                    self.level[i] = self.water[i]
                elif row[x] == ford:
                    self.level[i] = self.water[i] if self.water[i] is not None else self.ground[i]
                else:
                    self.water[i] = None
        self.face = self._faces()
        self.links = self._links()
        self.sides = [[j for j, run, _, _, _ in ln if run == 10] for ln in self.links]
        dry = [self.water[i] is None for i in range(w * h)]
        self.rough = [0] * (w * h)
        for y in range(h):
            for x in range(w):
                i = y * w + x
                self.rough[i] = max([abs(self.ground[j] - self.ground[i]) for j in self._around(x, y) if dry[j]] or [0])
        self._sums = None

    def _around(self, x, y):
        w, h = self.w, self.h
        return [(y + dy) * w + x + dx for dx, dy in AROUND if 0 <= x + dx < w and 0 <= y + dy < h]

    def _faces(self) -> list:
        """How steeply the land lies at every tile, in percent: the slope across it from the tiles on either side (east
        to west, north to south), taken together. That is the slope a smooth land has at the tile's middle: a tile at
        the foot of a cliff lies on its face, though its own height is low. Water counts at its surface."""
        w, h, L, tile = self.w, self.h, self.level, self.tile
        out = [0] * (w * h)
        for y in range(h):
            for x in range(w):
                ex = L[y * w + min(w - 1, x + 1)] - L[y * w + max(0, x - 1)]
                ey = L[min(h - 1, y + 1) * w + x] - L[max(0, y - 1) * w + x]
                out[y * w + x] = int((ex * ex + ey * ey) ** 0.5 * 100 / (2 * tile))
        return out

    def _links(self) -> list:
        w, h, W, rule = self.w, self.h, self.walk, self.rule
        tile, climb, up, down, gentle = self.tile, rule["climb"], rule["up"], rule["down"], rule["gentle"]
        diag = int(tile * 1.41421356 + 0.5)
        face, F = rule.get("face"), self.face          # (a world from before 0.4.2 has no such rule: its people walk wherever each step can be taken)

        def step(i, j, length):
            """What the slope adds to a step from i to j, in tenths of a tick; None if it cannot be walked: the step
            itself is too steep, or the land lies too steeply at either end of it to stand there."""
            rise = W[j] - W[i]
            if abs(rise) * 100 > climb * length or (face and (F[i] > face or F[j] > face)):
                return None
            steep = -rise - length * gentle // 100
            return (rise * up if rise > 0 else steep * down if steep > 0 else 0) // 10

        out = []
        for y in range(h):
            for x in range(w):
                i, mine = y * w + x, []
                for dx, dy in AROUND:
                    a, b = x + dx, y + dy
                    if not (0 <= a < w and 0 <= b < h):
                        continue
                    j = b * w + a
                    if dx and dy:                # across a corner: only where one could also walk round it, either way
                        c1, c2 = y * w + a, b * w + x
                        extra = step(i, j, diag)
                        if extra is None or None in (step(i, c1, tile), step(c1, j, tile), step(i, c2, tile), step(c2, j, tile)):
                            continue
                        mine.append((j, 14, extra, c1, c2))
                    else:
                        extra = step(i, j, tile)
                        if extra is not None:
                            mine.append((j, 10, extra, -1, -1))
                out.append(mine)
        return out

    def hop(self, i: int, j: int):
        """(run, extra) of the step from tile i to tile j; None when the slope allows none."""
        for k, run, extra, _, _ in self.links[i]:
            if k == j:
                return run, extra
        return None

    # -- how far one sees --------------------------------------------------------------------------------------------
    def _mean(self, x, y, r) -> int:
        """The mean level of the land round a tile, r tiles each way."""
        if self._sums is None:
            w, h, L = self.w, self.h, self.level
            s = [[0] * (w + 1) for _ in range(h + 1)]
            for b in range(h):
                run, row, above = 0, s[b + 1], s[b]
                for a in range(w):
                    run += L[b * w + a]
                    row[a + 1] = above[a + 1] + run
            self._sums = s
        s, w, h = self._sums, self.w, self.h
        x0, y0, x1, y1 = max(0, x - r), max(0, y - r), min(w - 1, x + r), min(h - 1, y + r)
        total = s[y1 + 1][x1 + 1] - s[y0][x1 + 1] - s[y1 + 1][x0] + s[y0][x0]
        return total // ((x1 - x0 + 1) * (y1 - y0 + 1))

    def outlook(self, x: int, y: int, raised: int = 0) -> int:
        """How far over the land round it an eye at this tile is (decimetres; `raised`: on a tower)."""
        see = self.rule["see"]
        return max(0, self.level[y * self.w + x] + see["eye"] + raised - self._mean(x, y, see["around"]))

    def sight(self, x: int, y: int, base: int, raised: int = 0) -> int:
        """How many tiles one sees from here, when on level ground it would be `base`."""
        see = self.rule["see"]
        return min(max(base, see["most"]), base + self.outlook(x, y, raised) // see["per"])

    def seen(self, ax: int, ay: int, bx: int, by: int, raised: int = 0) -> bool:
        """Can an eye at a see what is at b, or does the land between rise into the way?"""
        w, L, eye = self.w, self.level, self.rule["see"]["eye"]
        dx, dy = abs(bx - ax), abs(by - ay)
        n = max(dx, dy)
        if n <= 1:
            return True
        e0, e1 = L[ay * w + ax] + eye + raised, L[by * w + bx] + eye
        sx, sy = (1 if bx > ax else -1), (1 if by > ay else -1)
        x, y, err = ax, ay, dx - dy
        for k in range(1, n):                     # the tiles of the straight line between the two
            e2 = 2 * err
            if e2 > -dy:
                err -= dy
                x += sx
            if e2 < dx:
                err += dx
                y += sy
            if (x, y) == (bx, by):
                break
            if L[y * w + x] * n > e0 * (n - k) + e1 * k:
                return False
        return True


_kept = {}          # the reliefs worked out so far, by their key (a handful: the worlds that are open, and a test's)


def of(state: dict, rules: dict):
    """The relief of a world's land, worked out (once for each land); None for a land without one."""
    land = state.get("land")
    if not land or "relief" not in land or "relief" not in rules:
        return None
    key = land["relief"]["k"]
    hit = _kept.get(key)
    if hit is not None and (hit.rule is rules["relief"] or hit.rule == rules["relief"]) and hit.rows is state["rows"]:
        return hit
    if hit is not None and hit.rule == rules["relief"] and hit.rows == state["rows"]:
        hit.rows = state["rows"]
        return hit
    if len(_kept) >= 12:
        _kept.pop(next(iter(_kept)))
    made = Relief(land, state["rows"], rules)
    made.rows = state["rows"]
    _kept[key] = made
    return made
