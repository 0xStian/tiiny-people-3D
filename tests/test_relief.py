"""The shape of the land (engine 1001, 1002): a land's heights are kept with the world; its rivers run downhill and
fall; walking takes what the slope makes it, in eight directions, never over a cliff and never across a corner that
something fills; nobody stands where the land lies steeper than one in two, not at the foot of a cliff either (1002:
a world from before walks as it did); whoever stands high sees further, and not through a ridge; what is built
stands on level ground, and a jetty at still water; the past plays again as it was; and a world without heights is
not opened."""
import copy, json, os, sqlite3, tempfile, unittest, zlib
from town import engine, host, mapgen, minds, record, relief, runner
from tests.test_founding import land_rules, turn, founded

LANDS = [(seed, shape) for shape in ("valley", "lakeside", "island") for seed in (3, 11, 41, 77)]


def plain(heights=None, size=32, water=(), rivers=()):
    """A land made by hand for a test: meadow all over, `heights` (a function of x and y, decimetres; level ground
    without one), `water` tiles, and nobody on it but the founders of a world of that size, standing at (2, 2)."""
    rules = land_rules(5, "valley", size=size)
    s = engine.new_world(5, rules, "T")
    w = h = size
    wet = {tuple(t) for t in water}
    s["rows"] = ["".join("~" if (x, y) in wet else "." for x in range(w)) for y in range(h)]
    s["nodes"] = {}
    s["land"] = relief.put({"climate": s["land"]["climate"], "rivers": list(rivers)}, [-20 if (x, y) in wet else (heights(x, y) if heights else 10) for y in range(h) for x in range(w)], w, h)
    s.pop("arriving", None)
    s["center"] = [2, 2]
    for b in s["bots"].values():
        b.update(pos=[2, 2], task=None)
    engine._memo.clear()
    return s, rules


def walked(s, rules, bid, goal) -> int:
    """The ticks it takes someone to walk to a tile (who is led there, and does nothing else)."""
    bot = s["bots"][bid]
    _, prev = engine.reach(s, rules, bot["pos"], far=True)
    bot["task"] = {"kind": "idle", "arg": "", "path": engine._way(s, prev, goal), "left": 10 ** 6, "wait": 0}
    n = 0
    while bot["pos"] != list(goal) and n < 5000:
        engine._step_on(s, rules, bot, bot["task"], engine._costs(s, rules), engine.relief_of(s, rules))
        n += 1
    return n


class Kept(unittest.TestCase):
    def test_heights_are_written_and_read_back(self):
        heights = [-512, -60, -4, 0, 4, 45, 170, 1100, 3583] + list(range(-100, 251))
        w = len(heights)
        rows = relief.encode(heights, w, 1)
        self.assertEqual((len(rows), len(rows[0])), (1, 2 * w))
        self.assertEqual(relief.decode(rows), heights)
        self.assertEqual(relief.decode(relief.encode([-9999, 9999], 2, 1)), [-512, 3583])        # (what lies beyond is cut off, not wrapped round)
        land = relief.put({"rivers": []}, heights, w, 1)
        self.assertTrue(relief.valid(land, w, 1))
        self.assertEqual(land["relief"]["k"], f"{w}x1-{zlib.crc32(rows[0].encode()):08x}")
        for spoil in (lambda l: l["relief"]["rows"].append("AA"), lambda l: l["relief"].update(rows=[l["relief"]["rows"][0][:-1] + "!"]), lambda l: l.pop("relief"),
                      lambda l: l.update(rivers=[{"tiles": [[w, 0]], "surface": [3]}]), lambda l: l.update(rivers=[{"tiles": [[0, 0]], "surface": []}]),
                      lambda l: l.update(rivers="none"), lambda l: l["relief"].update(tile="80")):
            bad = copy.deepcopy(land)
            spoil(bad)
            self.assertFalse(relief.valid(bad, w, 1))
        self.assertFalse(relief.valid(None, w, 1))

    def test_a_land_has_its_heights_and_the_same_seed_the_same(self):
        for seed, shape in LANDS[:6]:
            rules = land_rules(seed, shape)
            a, b = engine.new_world(seed, rules, "T"), engine.new_world(seed, rules, "T")
            self.assertEqual(a["land"], b["land"])
            self.assertTrue(relief.valid(a["land"], *a["size"]))
            self.assertEqual(json.loads(json.dumps(a["land"])), a["land"])                       # (it is kept as it is: nothing in it that a file can't hold)
            rel = engine.relief_of(a, rules)
            w, h = a["size"]
            water = rules["terrain"]["water"]["char"]
            river = relief.river_tiles(a["land"])
            for y in range(h):
                for x in range(w):
                    i, c = y * w + x, a["rows"][y][x]
                    if c == water and (x, y) not in river:
                        self.assertLess(rel.ground[i], 0)                                        # a lake's bed lies under its water, which lies at nought
                        self.assertEqual(rel.water[i], 0)
                    elif c not in (water, ":"):
                        self.assertGreater(rel.ground[i], 0)                                     # and the land over it
                        self.assertIsNone(rel.water[i])
            land = sorted(rel.ground[i] for i in range(w * h) if rel.water[i] is None)
            self.assertLess(land[len(land) // 2], 80)                                            # half the land is low ground,
            self.assertGreater(land[-1], 400)                                                    # and somewhere it rises high

    def test_a_river_runs_down_and_never_up(self):
        falls_seen = 0
        for seed, shape in LANDS:
            rules = land_rules(seed, shape)
            s = engine.new_world(seed, rules, "T")
            rel = engine.relief_of(s, rules)
            w = s["size"][0]
            r = rules["relief"]["river"]
            self.assertTrue(s["land"]["rivers"])
            for river in s["land"]["rivers"]:
                tiles, surface, end = river["tiles"], river["surface"], river["end"]
                self.assertEqual(len(tiles), len(surface))
                self.assertTrue(all(abs(a[0] - b[0]) + abs(a[1] - b[1]) == 1 for a, b in zip(tiles, tiles[1:])))       # tile by tile
                self.assertEqual(surface, sorted(surface, reverse=True))                                               # its water never rises
                self.assertGreaterEqual(surface[-1], end["surface"])
                self.assertEqual(end["surface"], 0 if end["kind"] == "water" else end["surface"])                      # a lake and the sea lie at nought
                self.assertEqual(abs(tiles[-1][0] - end["pos"][0]) + abs(tiles[-1][1] - end["pos"][1]), 0 if end["kind"] == "edge" else 1)
                for (x, y), level in zip(tiles, surface):
                    ford = s["rows"][y][x] == ":"
                    self.assertEqual(rel.ground[y * w + x], level - (r["wade"] if ford else r["depth"]))               # its bed lies under its water
                    self.assertEqual(rel.water[y * w + x], level)
                    for dx, dy in relief.AROUND:                                                                       # and its banks lie low beside it
                        j = (y + dy) * w + x + dx
                        if 0 <= x + dx < w and 0 <= y + dy < s["size"][1] and rel.water[j] is None:
                            beside = max(rel.water[b * w + a] for a in range(x + dx - 1, x + dx + 2) for b in range(y + dy - 1, y + dy + 2)
                                         if 0 <= a < w and 0 <= b < s["size"][1] and (a, b) in relief.river_tiles(s["land"]))
                            self.assertLessEqual(rel.ground[j], beside + r["bank"])
                for i, (x, y) in enumerate(tiles):
                    if s["rows"][y][x] == ":":                                                                         # where it can be waded, the water runs calm
                        self.assertLessEqual(surface[max(0, i - 1)] - surface[min(len(tiles) - 1, i + 1)], r["calm"])
                        (ax, ay), (bx, by) = tiles[i - 1], tiles[i + 1]
                        self.assertEqual((x - ax, y - ay), (bx - x, by - y))                                           # on a straight reach of it,
                        for px, py in ((x - (by - y), y + (bx - x)), (x + (by - y), y - (bx - x))):                    # one steps in on one bank and out on the other
                            self.assertIsNone(rel.water[py * w + px], (seed, shape, x, y))
                            self.assertIn(py * w + px, rel.sides[y * w + x], (seed, shape, x, y))
            found = relief.falls(s["land"], r["fall"])
            falls_seen += len(found)
            for f in found:
                self.assertGreaterEqual(f["drop"], r["fall"])
                self.assertEqual(f["drop"], f["top"] - f["foot"])
                self.assertEqual(abs(f["at"][0] - f["to"][0]) + abs(f["at"][1] - f["to"][1]), 1)
            self.assertEqual(engine.land_view(s, rules)["falls"], found)
        self.assertGreater(falls_seen, len(LANDS))                                                                     # rivers fall, in most lands more than once


class Walking(unittest.TestCase):
    def test_on_level_ground_one_walks_straight_and_across_corners(self):
        s, rules = plain()
        dist, prev = engine.reach(s, rules, [2, 2], far=True)
        w = s["size"][0]
        self.assertEqual(engine._way(s, prev, [12, 12]), [[x, x] for x in range(3, 13)])         # straight across: no staircase
        self.assertEqual((dist[12 * w + 12], dist[2 * w + 12], dist[7 * w + 12]), (14, 10, 12))     # ten steps across corners take as long as fourteen straight ones
        self.assertEqual(walked(s, rules, "b1", [12, 12]), 14)
        s["bots"]["b2"]["pos"] = [2, 2]
        self.assertEqual(walked(s, rules, "b2", [12, 2]), 10)
        self.assertEqual(engine._land(s, rules)[2][12 * w + 12], 14)                             # and the land counts its distances the same way

    def test_a_step_uphill_takes_longer_and_a_cliff_cannot_be_walked(self):
        slope = lambda x, y: 10 + 10 * max(0, x - 5) if x <= 15 else 110                         # level, then a metre up with every tile (a grade of one in eight), then level again
        s, rules = plain(slope)
        rel = engine.relief_of(s, rules)
        w = s["size"][0]
        level, up, down = rel.hop(2 * w + 3, 2 * w + 4), rel.hop(2 * w + 8, 2 * w + 9), rel.hop(2 * w + 9, 2 * w + 8)
        self.assertEqual((level, up, down), ((10, 0), (10, 5), (10, 0)))                         # half a tick more for a metre climbed; down a gentle slope, none
        s["bots"]["b1"]["pos"], s["bots"]["b2"]["pos"] = [5, 2], [15, 2]
        there, back = walked(s, rules, "b1", [15, 2]), walked(s, rules, "b2", [5, 2])
        self.assertEqual((there, back), (15, 10))
        steep = lambda x, y: 10 if x < 10 else 10 + 60 * (x - 9) if x < 13 else 190              # a face that rises six metres with every tile
        s, rules = plain(steep)
        rel = engine.relief_of(s, rules)
        self.assertIsNone(rel.hop(2 * w + 9, 2 * w + 10))
        self.assertIsNone(rel.hop(2 * w + 10, 2 * w + 9))                                        # ... neither up nor down
        dist, _ = engine.reach(s, rules, [2, 2], far=True)
        self.assertEqual(max(dist[y * w + x] for y in range(w) for x in range(10, w)), -1)        # what lies beyond it can't be walked to
        self.assertGreaterEqual(min(dist[y * w + x] for y in range(w) for x in range(10)), 0)
        piece, sizes, steps = engine._land(s, rules)
        self.assertNotEqual(piece[2 * w + 2], piece[2 * w + 20])                                 # the cliff parts the land as water does
        self.assertEqual(steps[2 * w + 20], -1)
        down = lambda x, y: 310 - 30 * x if x <= 10 else 10                                      # three metres down with every tile: one can, but not quickly
        s, rules = plain(down)
        self.assertEqual(engine.relief_of(s, rules).hop(2 * w + 4, 2 * w + 5), (10, (30 - 12) * rules["relief"]["down"] // 10))

    def test_no_step_cuts_a_corner_that_something_fills(self):
        s, rules = plain(water=[(6, 5)])
        w = s["size"][0]
        _, prev = engine.reach(s, rules, [5, 5], far=True)
        self.assertEqual(len(engine._way(s, prev, [4, 4])), 1)                                   # (away from the pond: one step across the corner)
        self.assertEqual(len(engine._way(s, prev, [6, 6])), 2)                                   # past a pond's corner one walks round: one step straight on, then one more
        s, rules = plain(water=[(6, 5), (5, 6)])
        dist, prev = engine.reach(s, rules, [5, 5], far=True)
        way = engine._way(s, prev, [6, 6])
        self.assertGreater(len(way), 1)                                                          # between two ponds that touch at their corners nobody slips through
        self.assertTrue(all(tuple(p) not in ((6, 5), (5, 6)) for p in way))
        s, rules = plain()
        s["buildings"]["h1"] = {"id": "h1", "kind": "store", "pos": [6, 5], "done": True, "progress": 9.0, "need": {}, "by": "b1", "since": 0, "name": ""}
        s["buildings"]["h2"] = {"id": "h2", "kind": "well", "pos": [5, 6], "done": True, "progress": 9.0, "need": {}, "by": "b1", "since": 0, "name": ""}
        engine._memo.clear()
        _, prev = engine.reach(s, rules, [5, 5], far=True)
        self.assertGreater(len(engine._way(s, prev, [6, 6])), 1)                                 # nor between two buildings

    def test_whatever_can_be_reached_across_corners_can_be_reached_without(self):
        for seed, shape in LANDS[:6]:
            s, rules, _ = founded(seed, shape)
            rel = engine.relief_of(s, rules)
            w, h = s["size"]
            cost = engine._costs(s, rules)
            start = s["center"][1] * w + s["center"][0]
            straight, stack = {start}, [start]
            while stack:
                for j in rel.sides[stack.pop()]:
                    if cost[j] and j not in straight:
                        straight.add(j)
                        stack.append(j)
            for b in s["buildings"].values():                                                     # (nobody walks through what stands: left out of both)
                straight.discard(b["pos"][1] * w + b["pos"][0])
            dist, _ = engine.reach(s, rules, s["center"], far=True)
            across = {i for i, d in enumerate(dist) if d >= 0} - {b["pos"][1] * w + b["pos"][0] for b in s["buildings"].values()}
            self.assertEqual(across - straight, set(), (seed, shape))
            self.assertLessEqual(len(straight - across), 12, (seed, shape))                      # (what only a way through a building leads to)

    def test_nobody_stands_where_the_land_lies_steeper_than_one_in_two(self):
        w = 32
        for rise, can in ((36, True), (44, False)):                                              # a slope of 45 percent, and one of 55: no single step on either is too steep to take
            s, rules = plain(lambda x, y: 10 + rise * (max(5, min(x, 20)) - 5))
            rel = engine.relief_of(s, rules)
            self.assertEqual(rel.face[2 * w + 10], rise * 100 // 80)
            self.assertLess(rise * 100, rules["relief"]["climb"] * 80)
            self.assertEqual(rel.hop(2 * w + 10, 2 * w + 11) is not None, can, rise)
            self.assertEqual(rel.hop(10 * w + 12, 10 * w + 11) is not None, can, rise)           # ... neither up nor down
            dist, _ = engine.reach(s, rules, [2, 2], far=True)
            self.assertEqual(dist[2 * w + 25] >= 0, can, rise)                                   # what lies beyond the steep slope is cut off by it
        wall = lambda x, y: 10 if x < 10 else 250                                                # level ground, and a cliff of twenty-four metres
        s, rules = plain(wall)
        rel = engine.relief_of(s, rules)
        self.assertEqual((rel.face[2 * w + 8], rel.face[2 * w + 9]), (0, 150))                   # the tile at its foot lies on its face (as the land is drawn: rising towards it)
        self.assertEqual(rel.links[2 * w + 9], [])                                               # nobody stands there
        self.assertIsNone(rel.hop(2 * w + 8, 2 * w + 9))
        self.assertIsNotNone(rel.hop(2 * w + 7, 2 * w + 8))                                      # a tile further out, one does
        dist, _ = engine.reach(s, rules, [2, 2], far=True)
        self.assertEqual((dist[2 * w + 9], dist[2 * w + 8] >= 0), (-1, True))
        self.assertTrue(all(rel.face[i] <= rules["relief"]["face"] for i in range(w * w) if dist[i] >= 0))
        rules["relief"] = {k: v for k, v in rules["relief"].items() if k != "face"}              # a world from before 0.4.2 has no such rule, and walks as it always did: up to the foot of the cliff
        engine._memo.clear()
        old = engine.relief_of(s, rules)
        self.assertIsNotNone(old.hop(2 * w + 8, 2 * w + 9))
        self.assertIsNone(old.hop(2 * w + 9, 2 * w + 10))                                        # (the cliff itself it never climbed)
        s, rules = plain(lambda x, y: 10 + 44 * (max(5, min(x, 20)) - 5))
        rules["relief"] = {k: v for k, v in rules["relief"].items() if k != "face"}
        engine._memo.clear()
        self.assertIsNotNone(engine.relief_of(s, rules).hop(2 * w + 10, 2 * w + 11))             # and across a slope of 55 percent

    def test_every_land_can_be_lived_on(self):
        for seed, shape in LANDS:
            rules = land_rules(seed, shape)
            s = engine.new_world(seed, rules, "T")
            rel = engine.relief_of(s, rules)
            w, h = s["size"]
            arr = s["arriving"]
            self.assertEqual(len(arr["sites"]), 3, (seed, shape))
            dist, _ = engine.reach(s, rules, arr["at"], far=True)
            for site in arr["sites"]:                                                            # from where they come in, every place they may settle can be walked to
                x, y = site["pos"]
                self.assertGreaterEqual(dist[y * w + x], 0, (seed, shape, site))
                self.assertLessEqual(rel.rough[y * w + x], rules["relief"]["flat"]["site"])      # and lies on level ground
            for b in s["bots"].values():
                self.assertGreaterEqual(dist[b["pos"][1] * w + b["pos"][0]], 0)                  # and nobody begins on a ledge
            land = [i for i in range(w * h) if rel.water[i] is None]
            self.assertGreater(len([i for i in land if dist[i] >= 0]) / len(land), 0.6, (seed, shape))        # most of the land is theirs to walk
            pairs = [(i, j) for i in land for j in (i + 1, i + w) if j < w * h and (j % w) and rel.water[j] is None]
            cliffs = sum(1 for i, j in pairs if j not in rel.sides[i]) / len(pairs)
            self.assertTrue(0.02 < cliffs < 0.36, (seed, shape, cliffs))                         # some of it is too steep: not all, not none (more of it since nobody stands on a steep face)
            face = rules["relief"]["face"]
            self.assertLessEqual(max(rel.face[i] for i in land if dist[i] >= 0), face, (seed, shape))        # wherever they can get to, the land lies no steeper than one in two
            stone = [k for k, n in s["nodes"].items() if n["kind"] == "boulder" and dist[int(k.split(",")[1]) * w + int(k.split(",")[0])] >= 0]
            self.assertGreaterEqual(len(stone), 12, (seed, shape, len(stone)))                   # and there is stone within reach: it lies thicker where one can stand

    def test_a_town_of_stand_in_minds_lives_on_a_land_with_heights_and_its_past_plays_as_it_was(self):
        rules = land_rules(41, "lakeside")
        with tempfile.TemporaryDirectory() as d:
            rec, s = record.Record.create(os.path.join(d, "w.db"), 41, rules, "T")
            town_ = runner.Town(rec, s, minds.Scripted(41))
            got = []
            while s["tick"] < 5 * rules["day"]:
                got += town_.turn()
            rel = engine.relief_of(s, rules)
            self.assertEqual(len(s["bots"]), 10)
            kinds = {b["kind"] for b in s["buildings"].values() if b["done"]}
            self.assertTrue({"shelter", "store"} <= kinds, kinds)
            w = s["size"][0]
            flat = rules["relief"]["flat"]
            for b in s["buildings"].values():                                                    # what was built stands on level ground
                if b["kind"] not in ("bridge",):
                    most = flat["field"] if b["kind"] == "field" else flat["outpost"] if rules["buildings"][b["kind"]].get("outpost") else flat["building"]
                    self.assertLessEqual(rel.rough[b["pos"][1] * w + b["pos"][0]], most, b)
            engine._memo.clear()
            relief._kept.clear()
            self.assertEqual(engine.digest(rec.latest()), engine.digest(s))                      # the past plays again as it was
            self.assertEqual(engine.digest(rec.state_at(rec.first_tick() + 600)), rec.check(rec.first_tick() + 600))
            rec.close()


class Seeing(unittest.TestCase):
    def test_from_a_height_one_sees_further_and_not_through_a_ridge(self):
        hill = lambda x, y: 10 + max(0, 200 - 40 * max(abs(x - 16), abs(y - 16)))                # a hill of twenty metres in the middle of a plain
        s, rules = plain(hill)
        rel = engine.relief_of(s, rules)
        see = rules["relief"]["see"]
        self.assertEqual(rel.outlook(2, 2), see["eye"])                                          # on the plain: an eye's height over it
        self.assertGreater(rel.outlook(16, 16), 150)
        self.assertEqual(rel.sight(2, 2, 2), 2 + see["eye"] // see["per"])
        self.assertGreater(rel.sight(16, 16, 2), 10)
        self.assertEqual(rel.sight(16, 16, 2, raised=1000), see["most"])                         # (never further than the eye reaches)
        self.assertTrue(rel.seen(2, 16, 10, 16))                                                 # across the plain
        self.assertFalse(rel.seen(2, 16, 30, 16))                                                # not through the hill
        self.assertTrue(rel.seen(16, 16, 30, 16))                                                # from its top, down the far side
        self.assertTrue(rel.seen(2, 16, 16, 16))                                                 # and its top is seen from the plain

    def test_a_place_is_found_from_a_height_and_stays_hidden_behind_a_ridge(self):
        hill = lambda x, y: 10 + max(0, 200 - 40 * max(abs(x - 16), abs(y - 16)))
        for where, sees in (([16, 16], True), ([2, 16], False)):                                 # looking around from the hilltop; and from the plain, with the hill between
            s, rules = plain(hill)
            s["marks"] = {"m1": {"id": "m1", "kind": "stones", "pos": [26, 16]}}
            bot = s["bots"]["b1"]
            bot["pos"] = list(where)
            ev = []
            engine._look(s, rules, bot, ev, far=rules["marks"]["find"] + 2)
            self.assertEqual(bool(s["marks"]["m1"].get("found")), sees, where)
        s, rules = plain(hill)
        s["marks"] = {"m1": {"id": "m1", "kind": "stones", "pos": [22, 16]}}
        bot = s["bots"]["b1"]
        bot["pos"] = [16, 16]
        engine._look(s, rules, bot, [])                                                          # only walking by, even up there: a few tiles more than on the plain, no more
        self.assertFalse(s["marks"]["m1"].get("found"))
        s["marks"]["m1"]["pos"] = [16 + rules["marks"]["find"] + rules["relief"]["see"]["passing"], 16]
        engine._look(s, rules, bot, [])
        self.assertTrue(s["marks"]["m1"].get("found"))
        view = engine._view(s, rules, [16, 16], 4)
        flat, rules2 = plain()
        self.assertGreater(len(view), len(engine._view(flat, rules2, [16, 16], 4)))              # and from up there one looks into more of the land

    def test_whoever_looks_around_goes_where_the_view_is_best(self):
        hill = lambda x, y: 10 + max(0, 120 - 30 * max(abs(x - 22), abs(y - 20)))                # a hill beside the middle of one part of the land
        s, rules = plain(hill)
        n = rules["marks"]["block"]
        spot = next(p for bx, by, p in engine._blocks(s, rules) if (bx, by) == (22 // n, 20 // n))
        self.assertEqual(spot, [22, 20])


class Built(unittest.TestCase):
    def test_nothing_is_built_on_a_slope(self):
        bumpy = lambda x, y: 10 + (40 if (x + y) % 2 and x >= 6 else 0)                          # level to the west, a washboard to the east
        s, rules = plain(bumpy)
        for kind in ("shelter", "field", "store"):
            ok, most = engine._level(s, rules, kind)
            self.assertEqual((ok(4, 4), ok(10, 10)), (True, False), kind)
            self.assertEqual(most, rules["relief"]["flat"]["field" if kind == "field" else "building"])
        for kind in ("shelter", "store"):                                                        # (a field wants soil, and this land has none)
            self.assertIsNone(engine._site_for(s, rules, kind, at=[10, 10]))
            self.assertEqual(engine._site_for(s, rules, kind, at=[4, 4]), [4, 4])
            places_ = engine._places(s, rules, kind)
            self.assertTrue(places_)
            for place in places_:
                self.assertLess(place["pos"][0], 6, (kind, place))

    def test_a_bridge_wants_low_banks_and_a_way_on(self):
        lake = [(x, y) for x in range(10, 13) for y in range(0, 32)]
        for bank, wanted in ((10, True), (60, False)):                                           # a metre over the water; and six
            s, rules = plain(lambda x, y: bank if x >= 13 else 10, water=lake)
            s["center"] = [5, 16]
            for b in s["bots"].values():
                b["pos"] = [5, 16]
            engine._memo.clear()
            self.assertEqual(engine._bridge_site(s, rules) is not None, wanted, bank)


    def test_every_place_of_the_land_can_be_walked_to_and_a_land_keeps_its_cave_and_its_crag(self):
        caves = 0
        for seed, shape in LANDS:
            rules = land_rules(seed, shape)
            s = engine.new_world(seed, rules, "T")
            turn(s, rules, [{"settle": 0, "votes": {}}])
            rel = engine.relief_of(s, rules)
            w = s["size"][0]
            dist, _ = engine.reach(s, rules, s["center"], far=True)
            kinds = {m["kind"] for m in s["marks"].values()}
            self.assertIn("crag", kinds, (seed, shape))                                          # where no rock can be reached, the highest ground that can
            caves += "cave" in kinds
            for m in s["marks"].values():
                x, y = m["pos"]
                self.assertGreaterEqual(dist[y * w + x], 0, (seed, shape, m))                    # nobody is sent to a place on a face
                self.assertLessEqual(rel.face[y * w + x], rules["relief"]["face"], (seed, shape, m))
        self.assertGreaterEqual(caves, len(LANDS) - 1)                                           # (a land may have no rock face beside ground one can walk: then it has no cave)

    def test_a_jetty_wants_still_water(self):
        # A lake to the west and, to the east, a stream that runs four metres over it, both with fish and a low bank: an
        # outpost for fishing is founded by the lake. A world from before 0.4.2 took whichever had more fish.
        lake = [(x, y) for x in range(0, 4) for y in range(0, 32)]
        stream = [(27, y) for y in range(0, 32)]
        river = {"tiles": [[27, y] for y in range(32)], "surface": [40] * 32, "end": {"pos": [27, 31], "surface": 40, "kind": "edge"}}
        s, rules = plain(lambda x, y: 44 if x >= 24 else 6, water=lake + stream, rivers=[river], size=32)
        s["center"] = [15, 16]
        for b in s["bots"].values():
            b["pos"] = [15, 16]
        s["age"] = 2
        for y in range(8, 24):
            s["nodes"][f"28,{y}"] = {"kind": "fish", "stock": 8, "back": 0}                        # fish all along the stream's far bank ...
        for y in range(14, 18):
            s["nodes"][f"5,{y}"] = {"kind": "fish", "stock": 8, "back": 0}                         # ... and a few by the lake
        engine._memo.clear()
        rel = engine.relief_of(s, rules)
        self.assertEqual((rel.water[16 * 32 + 27], rel.water[16 * 32 + 2]), (40, 0))
        site = engine._outpost_site(s, rules, "jetty", set(), set())
        self.assertIsNotNone(site)
        self.assertLess(site[0], 8, site)                                                         # by the lake
        rules["relief"] = {k: v for k, v in rules["relief"].items() if k != "still"}
        engine._memo.clear()
        self.assertGreater(engine._outpost_site(s, rules, "jetty", set(), set())[0], 20)          # (before: by the stream, where the fish were)


class Versions(unittest.TestCase):
    def test_a_world_without_heights_is_not_opened(self):
        with tempfile.TemporaryDirectory() as d:
            fake_cfg = os.path.join(d, "none.json")
            h = host.Host(os.path.join(d, "worlds"), fake_cfg, minds="stand-in", pace=0.01)
            wid = h.create({"name": "Riverside", "seed": 5, "minds": "stand-in"})
            path, _ = h.export(wid)
            self.assertEqual(host.check_file(path)["engine"], engine.ENGINE)
            early = os.path.join(d, "early.tiinypeople3d")
            flat = os.path.join(d, "flat.tiinypeople3d")
            for to, change in ((early, lambda db: db.execute("UPDATE meta SET value = '1000' WHERE key = 'engine'")),
                               (flat, lambda db: db.execute("UPDATE snapshots SET state = ?", (zlib.compress(json.dumps(dict(json.loads(record.inflate(
                                   db.execute("SELECT state FROM snapshots ORDER BY tick DESC LIMIT 1").fetchone()[0])), land={"climate": "oak"})).encode()),)))):
                with open(path, "rb") as f, open(to, "wb") as out:
                    out.write(f.read())
                db = sqlite3.connect(to)
                change(db)
                db.commit()
                db.close()
            with self.assertRaises(host.Refused) as no:
                host.check_file(early)
            self.assertIn("0.1", str(no.exception))
            with self.assertRaises(host.Refused) as no:
                host.check_file(flat)
            self.assertIn("damaged", str(no.exception))
            os.replace(early, os.path.join(h.data, "early.db"))                                  # and one that lies in the folder is shown, and not opened
            cards = {c["id"]: c for c in h.worlds()}
            self.assertEqual((cards["early"]["early"], cards["early"]["broken"]), (True, True))
            with self.assertRaises(host.Refused):
                h.open("early")
            h.close()
            os.remove(path)


if __name__ == "__main__":
    unittest.main()
