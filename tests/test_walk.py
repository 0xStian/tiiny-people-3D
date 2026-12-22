"""Walking by hand (Tiiny People 3D 0.6, engine 1004): whoever leads an inhabitant walks it on their page, and the
world takes it a step at a time. Each step is a command with the tile it stands in there, which the world checks
(water, a slope too steep, the edge of the land, a few steps at most, what can't be left half done); it walks at the
pace anyone would, a step under way going on where it was; it stands a little where it was walked to, and nothing is
told of it; walking off ends a talk; the bell does not call it away; the page is shown the ground as the world walks
it; the town keeps the pace that was set; and the past plays the same."""
import json, os, tempfile, threading, time, unittest, urllib.error, urllib.request
from town import engine, minds, record, runner, server
from tests.test_relief import plain
from tests.test_founding import founded
from tests.test_growth import RULES, stands
from tests.test_thoughts import WithThoughts

DAY = RULES["day"]


def walk(s, rules, bid, to):
    return engine.command(s, rules, {"bot": bid, "intent": "walk", "to": to, "model": "you"})


def minutes(s, rules, n=1):
    ev = []
    for _ in range(n):
        ev += engine.step(s, rules)
    return ev


def told(ev, bid):
    """What the story would tell of this one: a choice, a task done, a refusal."""
    return [e["k"] for e in ev if e.get("bot") == bid and e["k"] in ("choose", "done", "refused")]


class Steps(unittest.TestCase):
    def setUp(self, **land):
        self.s, self.rules = plain(**land)
        self.rules.pop("weather", None)            # (a clear sky: no storm keeps the town in, no cold drives anyone home)
        ids = sorted(self.s["bots"], key=lambda k: int(k[1:]))
        self.a, self.b = ids[:2]
        for i, bid in enumerate(ids):              # (the others stand out of the way, fed and rested)
            self.s["bots"][bid].update(pos=[2 + i, 24], hunger=5.0, energy=95.0, task=None)
        self.me, self.other = self.s["bots"][self.a], self.s["bots"][self.b]
        self.me["pos"] = [10, 10]
        engine.command(self.s, self.rules, {"play": self.a})

    def test_a_step_at_a_time(self):
        s, rules, me = self.s, self.rules, self.me
        self.assertEqual(walk(s, rules, self.a, [11, 10]), [])                                  # nothing is told of a step
        self.assertEqual((me["task"]["kind"], me["task"]["path"], me["task"]["left"]), ("walk", [[11, 10]], 3))
        ev = minutes(s, rules)
        self.assertEqual(me["pos"], [11, 10])                                                   # a minute a step on level meadow, as for anyone
        ev += minutes(s, rules, 2)
        self.assertEqual(me["task"]["kind"], "walk")                                            # it stands a little where it was walked to
        ev += minutes(s, rules)
        self.assertIsNone(me["task"])                                                           # and the walk is over
        self.assertEqual(told(ev, self.a), [])
        self.assertFalse(engine.walked_off(me))
        # walked to where it stands: it stops there
        walk(s, rules, self.a, [12, 10])
        walk(s, rules, self.a, [11, 10])
        self.assertEqual((me["task"]["path"], me["task"]["wait"]), ([], 0))

    def test_a_step_under_way_goes_on_where_it_was(self):
        """Two steps across corners take three minutes (1.4 each). Sent one at a time, as the page sends them, they
        take what they take sent together: the world keeps up with the page."""
        s, rules, me = self.s, self.rules, self.me
        walk(s, rules, self.a, [11, 11])
        minutes(s, rules)
        self.assertEqual(me["pos"], [10, 10])                                                   # half-way there
        walk(s, rules, self.a, [12, 12])                                                        # on the page it is there already
        self.assertEqual(me["task"]["path"], [[11, 11], [12, 12]])
        minutes(s, rules)
        self.assertEqual(me["pos"], [11, 11])
        minutes(s, rules)
        self.assertEqual(me["pos"], [12, 12])                                                   # three minutes in all, not four
        s2, rules2 = plain()
        for x in s2["bots"].values():
            x.update(pos=[2, 24], hunger=5.0, energy=95.0, task=None)
        s2["bots"][self.a]["pos"] = [10, 10]
        engine.command(s2, rules2, {"play": self.a})
        walk(s2, rules2, self.a, [12, 12])
        minutes(s2, rules2, 3)
        self.assertEqual(s2["bots"][self.a]["pos"], [12, 12])

    def test_turning_back(self):
        """Turned back half-way: it never got there, so it is where it was, and the new step takes what it takes."""
        s, rules, me = self.s, self.rules, self.me
        walk(s, rules, self.a, [11, 11])
        minutes(s, rules)
        walk(s, rules, self.a, [9, 10])
        self.assertEqual((me["task"]["path"], me["task"]["wait"]), ([[9, 10]], 0))
        minutes(s, rules)
        self.assertEqual(me["pos"], [9, 10])

    def test_what_is_refused(self):
        self.setUp(water=[(11, 10)], heights=lambda x, y: 0 if x < 20 else 400)
        s, rules, me = self.s, self.rules, self.me
        no = lambda to, bid=self.a: told(walk(s, rules, bid, to), bid) == ["refused"]
        self.assertTrue(no([11, 10]))                                                           # into the water
        self.assertTrue(all(no(to) for to in ([-1, 10], [10, 32], [10], "10,11", [10.5, 11], [True, 10], None)))       # off the land, or nowhere
        self.assertTrue(no([10, 16]))                                                           # six steps: the page is never so far ahead
        self.assertEqual(walk(s, rules, self.a, [10, 15]), [])                                  # five are taken (round a house it can take that many)
        self.assertTrue(no([9, 10], bid=self.b))                                                # not someone who isn't led
        me.update(pos=[19, 10], task=None)
        self.assertTrue(no([20, 10]))                                                           # up a cliff
        for task in ({"kind": "rest", "arg": "", "path": [], "left": 10, "wait": 0, "reflex": True},           # its body has taken over
                     {"kind": "eat", "arg": "", "path": [], "left": 3, "wait": 0, "reflex": True},
                     {"kind": "raise", "arg": self.b, "path": [], "left": 99, "wait": 0},                    # what can't be left half done
                     {"kind": "herd", "arg": "", "path": [], "left": 8, "wait": 0, "out": True},
                     {"kind": "race", "arg": "i1", "path": [], "left": 10 ** 6, "wait": 0}):
            me["task"] = dict(task)
            self.assertTrue(no([18, 10]), task["kind"])
            self.assertEqual(me["task"], task)
        me["task"] = None
        engine.command(s, rules, {"play": self.a, "away": True})                               # away: it goes on by itself
        self.assertTrue(no([18, 10]))

    def test_it_walks_away_from_work_and_from_sleep(self):
        s, rules, me = self.s, self.rules, self.me
        for task in ({"kind": "gather", "arg": "wood", "path": [[11, 10]], "left": 9, "wait": 0, "spot": [11, 10], "got": 0},
                     {"kind": "rest", "arg": "", "path": [], "left": 30, "wait": 0},
                     {"kind": "make", "arg": "cloak", "path": [], "left": 20, "wait": 0, "at": "h1"},
                     {"kind": "attend", "arg": "", "path": [], "left": 1, "wait": 0, "spot": [10, 10]}):
            me["task"] = dict(task)
            self.assertEqual(walk(s, rules, self.a, [10, 11]), [])
            self.assertEqual((me["task"]["kind"], me["task"]["path"]), ("walk", [[10, 11]]), task["kind"])
            me["pos"] = [10, 10]

    def test_another_choice_puts_the_walk_aside(self):
        s, rules, me = self.s, self.rules, self.me
        walk(s, rules, self.a, [11, 10])
        self.assertEqual(engine.options(s, rules, self.a), [])                                  # (busy, for the minds' list)
        got = engine.command(s, rules, {"bot": self.a, "intent": "idle", "model": "you"})
        self.assertEqual(([e["k"] for e in got], me["task"]["kind"]), (["choose"], "idle"))

    def test_walking_off_ends_a_talk(self):
        s, rules, me, other = self.s, self.rules, self.me, self.other
        # it came over for the talk: the talk is over at once, as talks end, and the other goes on its way
        other.update(pos=[11, 10], task=None, pause=10)
        me["task"] = {"kind": "talk", "arg": self.b, "path": [], "left": 10, "wait": 0, "met": True}
        self.assertEqual(walk(s, rules, self.a, me["pos"]), [])                                # (standing where it stands, it talks on)
        self.assertEqual((me["task"]["kind"], other["pause"]), ("talk", 10))
        got = walk(s, rules, self.a, [9, 10])
        self.assertEqual([(e["k"], e.get("what"), e.get("a"), e.get("b")) for e in got], [("meet", None, self.a, self.b), ("done", "talk", None, None)])
        self.assertEqual((me["task"]["kind"], me["task"]["path"], other["pause"]), ("walk", [[9, 10]], 0))
        # the other came over: standing where it stands, it listens on; walking off, the other's talk ends by the next minute
        me.update(pos=[10, 10], task=None, pause=10)
        other.update(pos=[11, 10], task={"kind": "talk", "arg": self.a, "path": [], "left": 10, "wait": 0, "met": True}, pause=0)
        self.assertEqual(walk(s, rules, self.a, [10, 10]), [])
        self.assertEqual((me["pause"], other["task"]["left"]), (10, 10))
        self.assertEqual(walk(s, rules, self.a, [9, 10]), [])
        self.assertEqual((me["pause"], other["task"]["left"], engine.walked_off(me)), (0, 1, True))
        engine.command(s, rules, {"bot": self.b, "wait": self.a})                               # words still on their way don't hold it
        engine.command(s, rules, {"bot": self.b, "say": "Wait, there is more!", "to": self.a})
        self.assertEqual((me["pause"], other["task"]["left"]), (0, 1))
        ev = minutes(s, rules)
        self.assertEqual([(e["a"], e["b"]) for e in ev if e["k"] == "meet"], [(self.b, self.a)])
        self.assertEqual((other["task"], me["pos"]), (None, [9, 10]))
        # someone comes over while it is walked: it stops, and the talk is held like any other
        other.update(pos=[9, 12], task={"kind": "talk", "arg": self.a, "path": [], "left": 10, "wait": 0})
        walk(s, rules, self.a, [10, 9])
        ev = minutes(s, rules)
        self.assertEqual(([(e["a"], e["b"]) for e in ev if e["k"] == "greet"], me["pause"] > 0, engine.walked_off(me)), ([(self.b, self.a)], True, False))
        was = list(me["pos"])
        engine.command(s, rules, {"bot": self.b, "say": "Good morning!", "to": self.a, "hold": 30})
        self.assertGreaterEqual((other["task"]["left"], me["pause"]), (30, 30))
        walk(s, rules, self.a, [11, 8])                                                          # (it walks on: the talk ends)
        minutes(s, rules, 2)
        self.assertEqual((me["pos"] != was, other["task"], me["pause"]), (True, None, 0))

    def test_the_bell_does_not_call_it_away(self):
        s, rules, me = self.s, self.rules, self.me
        at = rules["assembly"]["at"]
        s["tick"] = (s["tick"] // DAY + 1) * DAY + at - 1
        s["buildings"]["h900"] = {"id": "h900", "kind": "meeting_place", "pos": [12, 14], "done": True, "progress": 999.0, "by": self.b, "since": 0, "name": "", "touched": 0}
        self.other.update(pos=[8, 8], task={"kind": "idle", "arg": "", "path": [], "left": 20, "wait": 0})
        engine._memo.clear()
        walk(s, rules, self.a, [10, 10])
        ev = minutes(s, rules, 2)
        self.assertIn("bell", [e["k"] for e in ev])
        self.assertEqual((me["task"]["kind"], self.other["task"]), ("walk", None))             # (the other, at nothing much, was called)

    def test_the_ground_as_the_world_walks_it(self):
        """walk_view gives the page every step the world allows, and what it takes: never one that reach refuses."""
        s, rules, _ = founded(seed=11)
        w = s["size"][0]
        cx, cy = s["center"]
        dist, _ = engine.reach(s, rules, [cx, cy])
        spot = next([cx + dx, cy + dy] for dx, dy in ((2, 1), (-2, 1), (1, -2), (-1, 2), (2, -2), (3, 0)) if dist[(cy + dy) * w + cx + dx] > 0)
        stands(s, "shelter", [spot[0] - cx, spot[1] - cy], hid="h800")
        v = engine.walk_view(s, rules, cx, cy, 6)
        self.assertEqual((v["x"], v["y"], v["w"], v["h"], len(v["steps"])), (cx - 6, cy - 6, 13, 13, 13 * 13 * 8))
        houses = {(b["pos"][0], b["pos"][1]) for b in s["buildings"].values() if b["kind"] not in engine.OPEN}
        self.assertEqual({tuple(p) for p in v["walls"]}, {p for p in houses if abs(p[0] - cx) <= 6 and abs(p[1] - cy) <= 6})
        self.assertTrue(v["walls"])
        cost, checked = engine._costs(s, rules), 0
        for ty in range(v["y"], v["y"] + v["h"]):
            for tx in range(v["x"], v["x"] + v["w"]):
                dist, prev = engine.reach(s, rules, [tx, ty])
                row = v["steps"][((ty - v["y"]) * v["w"] + tx - v["x"]) * 8:][:8]
                for (dx, dy), c in zip(engine.STEPS8, row):
                    x, y = tx + dx, ty + dy
                    if not (0 <= x < w and 0 <= y < s["size"][1]):
                        self.assertEqual(c, 0)
                        continue
                    if c:                                    # a step there: the world walks it, and no quicker
                        self.assertTrue(cost[y * w + x] > 0 and 0 <= dist[y * w + x] <= (c + 5) // 10, (tx, ty, dx, dy, c))
                        checked += 1
                    else:                                    # none: the world doesn't take that step either
                        self.assertNotEqual(engine._way(s, prev, [x, y]) if dist[y * w + x] >= 0 else None, [[x, y]], (tx, ty, dx, dy))
        self.assertGreater(checked, 400)

    def test_the_past_plays_the_same(self):
        """Steps walked by hand are commands like a model's: played again from the record they give the same world."""
        with tempfile.TemporaryDirectory() as tmp:
            s, rules, _ = founded(seed=3)
            rec, _ = record.Record.create(os.path.join(tmp, "w.db"), 3, rules, "Walkton")
            try:
                rec._snapshot(s)
                rec.db.execute("INSERT OR REPLACE INTO meta VALUES ('first', ?)", (str(s["tick"]),))
                rec.db.execute("INSERT OR REPLACE INTO meta VALUES ('last', ?)", (str(s["tick"]),))
                town = runner.Town(rec, s, minds.Scripted(3))
                a = sorted(s["bots"], key=lambda k: int(k[1:]))[0]
                town.apply([{"play": a}])
                seen, sent = {}, 0
                for t in range(120):
                    me, extra = s["bots"][a], []
                    if engine.led(s) == a and (me["task"] is None or me["task"]["kind"] == "walk") and t % 2 == 0:
                        dist, _ = engine.reach(s, rules, me["pos"])
                        w = s["size"][0]
                        near = [[me["pos"][0] + dx, me["pos"][1] + dy] for dx, dy in engine.STEPS8 if 0 <= dist[(me["pos"][1] + dy) * w + me["pos"][0] + dx] <= 2]
                        if near:
                            extra.append({"bot": a, "intent": "walk", "to": near[(t // 2) % len(near)], "model": "you"})
                            sent += 1
                    town.apply(server.Live.mix(town.think(), extra))
                    seen[s["tick"]] = engine.digest(s)
                self.assertGreater(sent, 20)
                for tick in sorted(seen)[::17]:
                    self.assertEqual(engine.digest(rec.state_at(tick)), seen[tick], tick)
            finally:
                rec.close()


class Page(unittest.TestCase):
    """The page's side of it: steps sent, only the newest waiting for the next minute; what it could do while walked;
    the town's pace; nobody left to itself while walked; the ground as the world walks it."""

    def setUp(self):
        self.dir = tempfile.TemporaryDirectory()
        self.addCleanup(self.dir.cleanup)
        engine._memo.clear()
        rules = plain()[1]
        rec, s = record.Record.create(os.path.join(self.dir.name, "p.db"), 14, rules, "Walkfield")
        self.addCleanup(rec.close)
        self.town = runner.Town(rec, s, minds.Scripted(14))
        self.live = server.Live(self.town, pace=0.5)
        httpd = server.serve(self.live, 0)
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
        self.addCleanup(lambda: (httpd.shutdown(), httpd.server_close()))
        self.port, self.s = httpd.server_address[1], s

    def ask(self, path, body=None):
        req = urllib.request.Request(f"http://127.0.0.1:{self.port}{path}", data=None if body is None else json.dumps(body).encode(), headers={"Content-Type": "application/json"}, method="GET" if body is None else "POST")
        try:
            with urllib.request.urlopen(req, timeout=10) as r:
                return r.status, json.loads(r.read())
        except urllib.error.HTTPError as e:
            with e:
                return e.code, json.loads(e.read() or b"{}")

    def turn(self):
        live = self.live
        with live.lock:
            live.absent()
            extra, live.extra = live.extra, []
            live.town.apply(live.mix(live.town.think(), extra))
        return live.town.last_events

    def test_walking_from_the_page(self):
        s, live = self.s, self.live
        if s.get("arriving"):                      # (a world of 8.0: its founders settle first)
            self.town.apply([{"settle": 0, "votes": {}}])
            for _ in range(200):
                self.turn()
        a = sorted(s["bots"], key=lambda k: int(k[1:]))[0]
        self.ask("/api/play", {"bot": a})
        self.turn()
        me = s["bots"][a]
        me.update(task=None, hunger=5.0, energy=95.0, pause=0)
        x, y = me["pos"]
        w = s["size"][0]
        dist, _ = engine.reach(s, live.rules, me["pos"])
        one, two = [[x + dx, y + dy] for dx, dy in engine.SIDES if 0 < dist[(y + dy) * w + x + dx] <= 2][:2]
        self.assertEqual(self.ask("/api/play", {"bot": a, "intent": "walk"})[0], 400)            # walk where?
        self.assertEqual(self.ask("/api/play", {"bot": a, "intent": "walk", "to": "here"})[0], 400)
        self.assertEqual(self.ask("/api/play", {"bot": a, "intent": "walk", "to": one}), (200, {"ok": True}))
        self.assertEqual(self.ask("/api/play", {"bot": a, "intent": "walk", "to": two}), (200, {"ok": True}))
        self.assertEqual([c.get("to") for c in live.extra if c.get("intent") == "walk"], [two])          # only the newest waits for the next minute
        got = self.turn()
        self.assertEqual(([e for e in got if e.get("bot") == a and e["k"] in ("choose", "refused")], me["task"]["kind"], me["task"]["path"]), ([], "walk", [two]))
        # what it could do meanwhile: as if it stood free; and the page says it walks
        d = self.ask(f"/api/options?bot={a}&walking=1")[1]
        self.assertEqual((d["walking"], d["free"], d["doing"]["kind"], d["pos"]), (True, True, "walk", me["pos"]))
        self.assertEqual([o["id"] for o in d["options"]], [o["id"] for o in engine.options(dict(s, bots=dict(s["bots"], **{a: dict(me, task=None)})), live.rules, a)])
        self.assertTrue(d["options"])
        # the town keeps the pace that was set, also while it stands between two steps; and it is not left to itself
        for _ in range(6):
            self.turn()
        self.assertIsNone(me["task"])
        self.assertEqual(live.speed(), 0.5)
        live.auto = True                                                                         # (0.7) a town that chooses its own speed takes its time while someone walks in it by hand
        self.assertEqual(live.speed(), server.UNHURRIED)
        walked, live.walking = live.walking, 0.0
        me["task"] = {"kind": "idle", "arg": "", "path": [], "left": 5, "wait": 0}                # (at something, so that it does not wait for a choice)
        self.assertEqual(live.speed(), server.BRISK)
        me["task"], live.auto, live.walking = None, False, walked
        live.led_chose = live.led_idle = time.monotonic() - server.IDLE - 5
        self.turn()
        self.assertEqual(engine.led(s), a)
        live.walking = 0.0                                                                       # no longer walked: it waits at the usual speed, and in a while it is left to itself
        self.assertEqual(live.speed(), server.UNHURRIED)
        live.led_idle = None
        self.turn()
        live.led_idle = live.led_chose = time.monotonic() - server.IDLE - 5
        self.assertEqual([e["what"] for e in self.turn() if e["k"] == "led"], ["away"])
        # the ground round a tile, for the page
        code, v = self.ask(f"/api/walkmap?x={x}&y={y}&r=3")
        self.assertEqual((code, v), (200, json.loads(json.dumps(engine.walk_view(s, live.rules, x, y, 3)))))
        self.assertEqual([self.ask(q)[0] for q in ("/api/walkmap", f"/api/walkmap?x={w}&y=0", "/api/walkmap?x=a&y=1")], [400, 400, 400])


class Talks(WithThoughts):
    """A typed talk while walked by hand: walking off ends it on both sides, and what was said is weighed."""

    def pair(self, lead_first=True, name="w.db"):
        town = self.town(name=name)
        s, T = town.state, self.thoughts
        a, b = sorted(s["bots"])[:2]
        for x in s["bots"].values():
            x.update(task=None, pos=[0, 0])
        s["bots"][a]["pos"], s["bots"][b]["pos"] = list(s["center"]), [s["center"][0] + 1, s["center"][1]]
        mine = a if lead_first else b
        town.apply([{"play": mine}, {"bot": a, "intent": f"talk:{b}"}])
        for _ in range(4):
            if T.hand:
                break
            town.turn()
        return town, s, T, a, b, mine

    def away_from(self, s, mine):
        x, y = s["bots"][mine]["pos"]
        dist, _ = engine.reach(s, RULES, [x, y])
        w = s["size"][0]
        return next([x + dx, y + dy] for dx, dy in ((-1, 0), (0, 1), (0, -1), (-1, 1), (-1, -1)) if dist[(y + dy) * w + x + dx] > 0)

    def test_walking_off_from_a_talk_it_came_over_for(self):
        town, s, T, a, b, mine = self.pair()
        self.assertTrue(T.hand_say("Good morning. How is the field coming on?"))
        for _ in range(10):
            town.turn()
        self.assertEqual(len(T.hand["said"]), 2)
        t0 = s["tick"]
        town.apply([{"bot": mine, "intent": "walk", "to": self.away_from(s, mine), "model": "you"}])
        for _ in range(4):
            town.turn()
        self.assertIsNone(T.hand)
        self.assertEqual([(e["a"], e["b"]) for e in town.record.events(t0, 10 ** 9, kinds=["meet"]) if a in (e["a"], e["b"])], [(a, b)])
        for _ in range(6):
            town.turn()
        self.assertEqual([(e["bot"], e["other"]) for e in town.record.events(t0, 10 ** 9, kinds=["bond"]) if {e["bot"], e["other"]} == {a, b}], [(a, b)])

    def test_walking_off_from_someone_who_came_over(self):
        town, s, T, a, b, mine = self.pair(lead_first=False)
        for _ in range(10):
            town.turn()
        self.assertTrue(T.hand and T.hand["said"])
        self.assertTrue(T.hand_say("Not now, I am on my way."))
        town.turn()
        town.apply([{"bot": mine, "intent": "walk", "to": self.away_from(s, mine), "model": "you"}])
        for _ in range(4):
            town.turn()
        talk = s["bots"][a]["task"]
        self.assertEqual((T.hand, bool(talk and talk["kind"] == "talk" and talk["arg"] == mine), s["bots"][mine].get("pause")), (None, False, 0))
        self.assertEqual([(e["a"], e["b"]) for e in town.record.events(0, 10 ** 9, kinds=["meet"]) if mine in (e["a"], e["b"])], [(a, b)])

    def test_a_talk_lasts_as_long_as_they_like_while_walking(self):
        """Walking among them, a talk has no last word but theirs: more lines than a talk otherwise holds, each answered;
        the models are given a long talk's first two lines and its latest ones."""
        town, s, T, a, b, mine = self.pair()
        self.assertIsNone(T.hand_state(long=True)["left"])
        self.assertEqual(T.hand_state()["left"], T.HAND_LINES)
        for i in range(T.HAND_LINES + 5):
            self.assertTrue(T.hand_say(f"Line number {i + 1} of mine.", long=True), i)
            for _ in range(8):
                town.turn()
                if not T.hand["waiting"]:
                    break
        lines = T.hand_state(long=True)["lines"]
        self.assertEqual((len(lines), sum(1 for w, _ in lines if w == mine)), (2 * (T.HAND_LINES + 5), T.HAND_LINES + 5))
        self.assertTrue(T.hand_say("And one more, though nobody has touched a key for a while.", long=False))      # (a talk begun among them stays as long as they like)
        names = {a: "Ann", b: "Bo"}
        said = [(a if i % 2 == 0 else b, f"line {i}") for i in range(20)]
        text = T._lines(said, names, 12)
        self.assertEqual(text.split("\n"), ["Ann: line 0", "Bo: line 1", "(…)"] + [f"{names[a if i % 2 == 0 else b]}: line {i}" for i in range(8, 20)])
        self.assertEqual(T._lines(said[:15], names, 12).count("\n"), 14)                      # (short enough: all of it)
        asked = [c["messages"][1]["content"] for c in self.chats() if "What has been said so far:" in c["messages"][1]["content"]]
        self.assertTrue("(…)" in asked[-1] and "Line number 1 of mine." in asked[-1] and "Line number 2 of mine." not in asked[-1] and "Line number 9 of mine." in asked[-1], asked[-1][-900:])
        town2, s2, T2, a2, b2, mine2 = self.pair(name="w2.db")
        for i in range(T2.HAND_LINES):
            self.assertTrue(T2.hand_say(f"Line {i + 1}.", long=False))
            for _ in range(8):
                town2.turn()
                if not T2.hand["waiting"]:
                    break
        self.assertEqual((T2.hand_say("A fifth line.", long=False), T2.hand_state()["left"]), (False, 0))      # (never walked: four lines, as ever)

    def test_a_line_in_small_letters_is_written_as_spoken(self):
        """The Tiiny's chat model wrote a long talk in small letters (2026-12-09): each sentence begins with a capital, and
        "i" is "I"; a line written as it should be stays as it is."""
        from town import society
        self.assertEqual(society.tidy("the fire sleeps. i am proud of the meeting place."), "The fire sleeps. I am proud of the meeting place.")
        self.assertEqual(society.tidy("i’m tired, i'll rest. you too?"), "I’m tired, I'll rest. You too?")
        for fine in ("Good morning, Talo. I am well.", "...and then it rained.", "We need wood, iron and stone."):
            self.assertEqual(society.tidy(fine), fine)


if __name__ == "__main__":
    unittest.main()
