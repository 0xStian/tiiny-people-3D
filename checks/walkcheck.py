"""Walking among them (0.6), in a browser against the stand-in Tiiny: a prepared town at noon (Strollby). You lead
Nefa and walk her yourself:
  - "Walk" in the bar puts the camera at her eyes (her card goes, she is not in the picture); the keys walk her, as fast
    as the world walks anyone there (but at a walking pace, whatever the town's speed), and the world's tile follows
    her, a few steps behind at the most;
  - (0.7) the keys alone are enough: A and D turn, with Shift they step aside, the space bar walks on; and so is
    pointing: a click on the ground, on a house, on someone takes her there by herself, dragging and two fingers look
    round; the help says so, and holds the choices;
  - she does not walk into the water, nor through the wall of a house; she goes in at its door, and the room is seen
    from inside, with whoever is at work in it; out again, it closes behind her;
  - E before someone begins a talk at once; what she says and the answers are over their heads and in the bar, more
    lines than a talk otherwise holds; walking away ends it, and it is weighed like any talk;
  - V: over her shoulder (in a room the camera stays in it); Esc: back above the town, which kept the pace set;
  - on a phone a thumb pad walks her; the full picture at her eyes; what a picture costs; no errors on the page.
Pictures are left in OUT. About eight minutes without a graphics card.   usage: walkcheck.py OUT"""
import json, math, os, shutil, subprocess, sys, time, urllib.request
ROOT = os.environ.get("TIINY_PEOPLE_ROOT", os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, ROOT)
sys.dont_write_bytecode = True
from tests.fake_tiiny import FakeTiiny
from town import engine, host, minds, record, runner
from playwright.sync_api import sync_playwright

out = sys.argv[1]; PORT = 18953
os.makedirs(out, exist_ok=True)
checks = []
def check(name, ok, extra=""):
    checks.append(bool(ok)); print(("PASS " if ok else "FAIL ") + name + (f" | {extra}" if extra and not ok else ""), flush=True)
get = lambda p: json.load(urllib.request.urlopen(f"http://127.0.0.1:{PORT}{p}", timeout=10))
post = lambda p, body: json.load(urllib.request.urlopen(urllib.request.Request(f"http://127.0.0.1:{PORT}{p}", data=json.dumps(body).encode(), headers={"Content-Type": "application/json"}, method="POST")))
def until(fn, secs, step=0.4):
    end = time.time() + secs
    while time.time() < end:
        try:
            got = fn()
            if got:
                return got
        except Exception:
            pass
        time.sleep(step)
    return None


def prepare():
    """A town of ten on a valley land, founded by stand-in minds and then set up at noon: a house, a shelter, a store, a
    smithy with its smith at the forge, a weaver's, a tavern. Nefa (led) stands on open ground near them; Koro stands
    about a few steps off; everyone else is at something for a good while, away from them."""
    data = f"{out}/strollby"
    shutil.rmtree(data, ignore_errors=True); os.makedirs(data)
    rules = host.rules_for({"map": {"shape": "valley", "size": 48}, "seed": 29, "bots": 10, "season": "summer", "weather": "none", "wolves": "none"})
    rec, s = record.Record.create(f"{data}/strollby.db", 29, rules, "Strollby")
    town = runner.Town(rec, s, minds.Scripted(29))
    while s.get("arriving") or s["tick"] < 400:
        town.turn()
    D, sd = rules["day"], rules.get("season_days", 7)
    t = s["tick"] = next(d for d in range(40, 400) if engine.clock(dict(s, tick=d * D + 660), rules)["season"] == "summer" and d % sd >= 3) * D + 660
    s["age"] = 2
    ids = sorted(s["bots"], key=lambda k: int(k[1:]))
    made = {}
    def stand(key, kind, **more):
        pos = engine._site_for(s, rules, kind)
        hid = f"h{s['next']}"; s["next"] += 1
        made[key] = s["buildings"][hid] = dict({"id": hid, "kind": kind, "pos": list(pos), "done": True, "progress": 9999.0, "by": ids[0], "since": t - 20 * D, "name": "", "touched": t - 20 * D}, **more)
        engine._memo.clear()
    stand("fire", "meeting_place"); stand("store", "store", goods={"food": 160, "wood": 60, "stone": 40})
    stand("house", "house", owners=[ids[0]], level=1); stand("shelter", "shelter")
    for kind in ("smithy", "weaver", "tavern"):
        stand(kind, kind)
    names = {ids[0]: "Nefa", ids[1]: "Brann", ids[2]: "Koro"}
    for k, n in names.items():
        s["bots"][k]["name"] = n
    s["bots"][ids[0]]["sex"], s["bots"][ids[1]]["sex"], s["bots"][ids[2]]["sex"] = "she", "he", "he"
    for k in ids:
        s["bots"][k].update(hunger=6.0, energy=95.0, pack={"food": 4}, home=made["house"]["id"], born=t - 300 * D, task={"kind": "idle", "arg": "", "path": [], "left": 900, "wait": 0})
    smithy = made["smithy"]
    s["bots"][ids[1]].update(pos=list(smithy["pos"]), task={"kind": "make", "arg": "iron", "path": [], "left": 10 ** 6, "wait": 0, "at": smithy["id"]})
    W_, H_ = s["size"]
    dist, _ = engine.reach(s, rules, smithy["pos"])
    taken = {tuple(b["pos"]) for b in s["buildings"].values()}
    open_ground = {t["char"] for t in rules["terrain"].values() if t["cost"] == 1}       # (meadow, sand: a step a minute)
    free = lambda x, y: 0 <= x < W_ and 0 <= y < H_ and (x, y) not in taken and s["rows"][y][x] in open_ground and dist[y * W_ + x] > 0 and engine.relief_of(s, rules).face[y * W_ + x] < 20
    start = min(((x, y) for y in range(H_) for x in range(W_) if free(x, y) and free(x + 2, y) and 2 <= abs(x - smithy["pos"][0]) + abs(y - smithy["pos"][1]) <= 4),
                key=lambda p: (abs(p[0] - smithy["pos"][0]) + abs(p[1] - smithy["pos"][1]), p))
    s["bots"][ids[0]].update(pos=list(start), task=None)
    s["bots"][ids[2]].update(pos=[start[0] + 2, start[1]], task={"kind": "idle", "arg": "", "path": [], "left": 2000, "wait": 0})
    far = [b for b in s["buildings"].values() if b["kind"] == "meeting_place"][0]["pos"]
    for k in ids[3:]:                                                # (the others, at the fire, out of the way)
        s["bots"][k]["pos"] = list(far)
    with rec.lock:
        rec.db.execute("INSERT OR REPLACE INTO meta VALUES ('first', ?)", (str(t),))
        rec.db.execute("INSERT OR REPLACE INTO meta VALUES ('last', ?)", (str(t),))
    rec._snapshot(s)
    rec.set_setting("pace", 2.0); rec.set_setting("quick", False)
    water = rules["terrain"]["water"]["char"]
    town = {"data": data, "world": "strollby", "me": ids[0], "smith": ids[1], "friend": ids[2], "start": list(start), "made": {k: b["id"] for k, b in made.items()},
            "rows": s["rows"], "water": water, "size": [W_, H_], "pos": {k: list(b["pos"]) for k, b in made.items()}}
    rec.close()
    return town


town = prepare()
me, smith, friend = town["me"], town["smith"], town["friend"]
print(f"prepared: Strollby at noon; Nefa at {town['start']}, the smithy at {town['pos']['smithy']}", flush=True)
fake = FakeTiiny(running=())
fake.vary = True
fake.lean = {"company": 0.02, "attend": 0.02}                       # (they leave the talking to whoever walks)
fake.delay = {"/v1/systemone": 0.02, "/v1/chat/completions": 0.3}
cfg = fake.config(out)
srv = subprocess.Popen([sys.executable, "-B", f"{ROOT}/tiiny_people.py", "--world", town["world"], "--port", str(PORT), "--data", town["data"], "--tiiny-config", cfg, "--minds", "tiiny", "--no-browser"],
                       stdout=open(f"{out}/server.log", "w"), stderr=subprocess.STDOUT)
until(lambda: get("/api/world"), 40)
frame = lambda: get("/api/frame")
bot = lambda k, f=None: next(b for b in (f or frame())["bots"] if b["id"] == k)
wet = lambda x, y: town["rows"][y][x] == town["water"]
try:
    with sync_playwright() as p:
        br = p.chromium.launch(executable_path=os.environ.get("TIINY_PEOPLE_BROWSER") or "/usr/lib64/chromium-browser/headless_shell", args=["--no-sandbox"])
        errors = []
        def page(view, query="?quality=low", **more):
            pg = br.new_page(viewport=view, **more)
            pg.set_default_timeout(120000)                           # (without a graphics card, and with other checks beside it, one picture can take half a minute)
            pg.on("pageerror", lambda e: errors.append(str(e)))
            pg.on("console", lambda m: errors.append("console: " + m.text) if m.type == "error" else None)
            pg.goto(f"http://127.0.0.1:{PORT}/{query}")
            return pg
        pg = page({"width": 1280, "height": 800})
        W = lambda expr, on=None: (on or pg).evaluate(f"Promise.all([import('/static/js/world.js'), import('/static/js/util.js')]).then(([w, u]) => {expr})")
        st = lambda on=None: (on or pg).evaluate("walkInput.state()")
        def still(on=None, secs=25):     # how she stands once nothing moves any more: the same for two and a half seconds (without a graphics card a picture comes once a second, and the last of a turn or a step with the next one)
            was, same, end = st(on), time.time(), time.time() + secs
            while time.time() < end and time.time() - same < 2.5:
                time.sleep(0.3)
                now = st(on)
                if [now[k] for k in ("x", "y", "yaw")] != [was[k] for k in ("x", "y", "yaw")]:
                    was, same = now, time.time()
            return st(on)
        until(lambda: W("w.shown.scene && w.shown.scene.triangles && Object.keys(w.shown.built || {}).length ? 1 : 0"), 90)
        pg.keyboard.press("Escape"); pg.wait_for_timeout(500)

        glances = set()                                              # whoever looked up as she came by
        def walk_to(tx, ty, secs=60, near=0.08, on=None):
            """Her own feet to a point (tiles): looking at it, W held; round what is in the way by a step aside now and then."""
            on = on or pg
            t1, best, since = time.time(), 1e9, time.time()
            while time.time() - t1 < secs:
                s1 = st(on)
                d = math.hypot(s1["x"] - tx, s1["y"] - ty)
                if d < near:
                    break
                if d < best - 0.03:
                    best, since = d, time.time()
                elif time.time() - since > 4:                        # stuck: a step aside, and on
                    on.evaluate(f"walkInput.hold('w', false); walkInput.side({1 if int(time.time()) % 2 else -1}, 900)"); on.wait_for_timeout(1000); since = time.time()
                if d < 0.45:                                         # (close by: a short press, as long as the rest of the way takes, so that she does not run past it)
                    ms = max(60, int(d * 8 / (2.1 if s1["inside"] else 4.2) * 1000))
                    on.evaluate(f"walkInput.face({tx}, {ty}); walkInput.hold('w'); setTimeout(() => walkInput.hold('w', false), {ms})"); on.wait_for_timeout(ms + 260); continue
                on.evaluate(f"walkInput.face({tx}, {ty}); walkInput.hold('w')"); on.wait_for_timeout(400)
            glances.update(W("w.shown.glances || []", on) or [])
            on.evaluate("walkInput.hold('w', false)")
            return st(on)

        def back_to_start(on=None):
            """To the open ground where she stood, by herself, as after a click there: out of a house first, if she has gone into one meanwhile."""
            on = on or pg
            on.evaluate(f"walkInput.go({{x: {town['start'][0]}, y: {town['start'][1]}}})"); on.wait_for_timeout(400)
            until(lambda: not st(on)["goal"], 60)
            return walk_to(town["start"][0], town["start"][1], secs=60, near=0.1, on=on)

        # ---- leading, and walking
        W(f"(u.bus.emit('lead', {json.dumps(me)}), 1)"); pg.wait_for_timeout(2500)
        bar = pg.evaluate("[...document.querySelectorAll('#playbar button')].map(b => b.textContent.trim())")
        check("leading someone, the bar offers to walk as her", "Walk" in bar, bar)
        pg.evaluate("[...document.querySelectorAll('#playbar button')].find(b => b.textContent.trim() === 'Walk').click()")
        ok = until(lambda: W("w.shown.walk && w.shown.walk.mode ? w.shown.walk : null"), 15)
        sw = W("w.shown.walk") or {}
        check("“Walk”: the camera is at her eyes (a wide view, from her height), her card is gone, and she is not in the picture",
              ok and sw.get("fov") == 70 and sw.get("near") == 0.1 and not pg.locator(".card.left").count() and not sw.get("drawn"), sw)
        pg.screenshot(path=f"{out}/1-eyes.png")
        helps = pg.locator("#walkhelp").inner_text() if pg.locator("#walkhelp").count() and pg.locator("#walkhelp").is_visible() else ""
        check("the first time, a panel says how to walk: by pointing, or by the keys", "Click the ground" in helps and "Turn" in helps and "Dragging" in helps, helps[:300])
        pg.keyboard.press("h"); pg.wait_for_timeout(400); gone = not pg.locator("#walkhelp").is_visible()
        pg.keyboard.press("h"); pg.wait_for_timeout(400); again = pg.locator("#walkhelp").is_visible(); pg.keyboard.press("h"); pg.wait_for_timeout(300)
        check("H puts the help away, and brings it back", gone and again and not pg.locator("#walkhelp").is_visible(), (gone, again))

        # ---- walking: as fast as the world walks anyone, the world's tile following
        back_to_start()                                              # (open ground to the east of her)
        pg.wait_for_timeout(1500)
        s0 = st(); world0 = bot(me)
        samples, lag = [], 0
        pg.evaluate(f"walkInput.face({s0['x'] + 4}, {s0['y']}); walkInput.hold('w')")
        t1 = time.time()
        for _ in range(12):
            pg.wait_for_timeout(500)
            s1, b = st(), bot(me)
            samples.append((time.time() - t1, s1["x"], s1["y"]))
            if s1["tile"]:
                lag = max(lag, max(abs(s1["tile"][0] - b["x"]), abs(s1["tile"][1] - b["y"])))
        pg.evaluate("walkInput.hold('w', false)")
        moved = math.hypot(samples[-1][1] - s0["x"], samples[-1][2] - s0["y"])
        speed = max(math.hypot(b_[1] - a_[1], b_[2] - a_[2]) / (b_[0] - a_[0]) for a_, b_ in zip(samples, samples[2:]))      # (over a second, where she walked freely)
        check("the keys walk her, about as fast as the world walks anyone on open ground (half a tile a second at the usual speed)", moved > 1.2 and 0.35 < speed < 0.65, (moved, speed, samples[:4]))
        followed = until(lambda: (lambda s1, b: s1["logical"] and [b["x"], b["y"]] == s1["logical"])(st(), bot(me)), 12)
        check("the world has her where the page has her, a moment later; a few steps behind at the most", followed and lag <= 4, (st(), bot(me), lag))
        check("no step was refused on open ground", st()["refused"] == 0, st())
        hint = pg.locator("#walkhint").text_content() or ""
        check("a line says how she is steered", "W A S D" in hint and "Click" in hint and not pg.locator("#walkhint").is_hidden(), hint)

        # ---- (0.7) the keys alone: turning, stepping aside, walking on
        until(lambda: not st()["moving"], 6, 0.1); pg.wait_for_timeout(500)      # (she stands: where pictures come slowly, the last step after a key is let go is seen a moment later)
        s0 = still(); pg.keyboard.down("d"); pg.wait_for_timeout(1200); pg.keyboard.up("d"); s1 = still()
        pg.keyboard.down("a"); pg.wait_for_timeout(1200); pg.keyboard.up("a"); s2 = still()
        check("D turns her to the right and A back to the left, on the spot", s1["yaw"] - s0["yaw"] < -0.5 and s2["yaw"] - s1["yaw"] > 0.5 and math.hypot(s2["x"] - s0["x"], s2["y"] - s0["y"]) < 0.02, (s0, s1, s2, bot(me)))
        pg.keyboard.down("Shift"); pg.keyboard.down("d"); pg.wait_for_timeout(900); pg.keyboard.up("d"); pg.keyboard.up("Shift"); s3 = still()
        dx, dy = s3["x"] - s2["x"], s3["y"] - s2["y"]
        check("with Shift she steps aside, looking the same way", math.hypot(dx, dy) > 0.12 and abs(s3["yaw"] - s2["yaw"]) < 0.02 and abs(dx * math.sin(s2["yaw"]) + dy * math.cos(s2["yaw"])) < 0.05, (dx, dy, s2["yaw"], s3["yaw"]))
        pg.evaluate(f"walkInput.face({town['start'][0]}, {town['start'][1]})")
        pg.keyboard.press("Space"); pg.wait_for_timeout(2500); s4 = st(); pg.keyboard.press("Space"); pg.wait_for_timeout(800); s5 = st(); pg.wait_for_timeout(700); s6 = st()
        check("the space bar walks her on without a key held; pressed again, she stands", s4["cruise"] and math.hypot(s4["x"] - s3["x"], s4["y"] - s3["y"]) > 0.5 and not s5["cruise"] and math.hypot(s6["x"] - s5["x"], s6["y"] - s5["y"]) < 0.05, (s3, s4, s5, s6))
        post("/api/pace", {"pace": 0.5}); pg.wait_for_timeout(600)
        s0, t1 = st(), time.time(); pg.evaluate(f"walkInput.face({town['start'][0] - (1 if s0['x'] > town['start'][0] else -1) * 3}, {town['start'][1]}); walkInput.hold('w')"); pg.wait_for_timeout(3000); s1, t2 = st(), time.time(); pg.evaluate("walkInput.hold('w', false)")
        fast = math.hypot(s1["x"] - s0["x"], s1["y"] - s0["y"]) / (t2 - t1)
        check("at four times the usual speed she still walks at a walking pace (half a tile a second)", 0.2 < fast < 0.62, fast)
        post("/api/pace", {"auto": True}); pg.wait_for_timeout(2500)
        calm = until(lambda: get("/api/world")["seconds_per_tick"] == 2.0, 12)
        check("on Auto the town takes its time while somebody walks in it", calm, get("/api/world")["seconds_per_tick"])
        post("/api/pace", {"auto": False, "pace": 2.0})

        # ---- (0.7) by pointing alone: a click on the ground, dragging, two fingers
        back_to_start(); pg.wait_for_timeout(800)
        pg.evaluate(f"walkInput.face({town['start'][0] + 4}, {town['start'][1]})"); pg.wait_for_timeout(900)
        s0 = st(); goal = (s0["x"] + 1.4, s0["y"] + 0.25)
        px, py = W(f"w.toScreen({goal[0]}, {goal[1]})")
        pg.mouse.move(px, py); pg.wait_for_timeout(500); pg.mouse.click(px, py); pg.wait_for_timeout(500)
        going = st()["goal"]; pg.screenshot(path=f"{out}/1b-click.png")
        until(lambda: not st()["goal"], 20); s1 = st()
        check("a click on the ground: she walks there by herself, and stops there", going and not s1["goal"] and math.hypot(s1["x"] - goal[0], s1["y"] - goal[1]) < 0.15, (going, goal, s1))
        s0 = st(); pg.mouse.move(640, 420); pg.mouse.down(); pg.mouse.move(700, 420, steps=3); pg.mouse.move(840, 420, steps=5); pg.mouse.up(); pg.wait_for_timeout(900); s1 = st()
        check("dragging looks round: the picture comes along with the pointer, and she stays where she is", s1["yaw"] - s0["yaw"] > 0.4 and not s1["goal"] and math.hypot(s1["x"] - s0["x"], s1["y"] - s0["y"]) < 0.02, (s0["yaw"], s1["yaw"], s1["goal"]))
        for _ in range(4):
            pg.mouse.wheel(40, 6); pg.wait_for_timeout(60)
        pg.wait_for_timeout(900); s2 = st()
        check("two fingers on a touchpad look round too", s2["yaw"] - s1["yaw"] < -0.2 and not s2["behind"], (s1["yaw"], s2["yaw"], s2["behind"]))
        b0 = town["pos"]["smithy"]
        pg.evaluate(f"walkInput.go({{building: {json.dumps(town['made']['smithy'])}}})")
        until(lambda: not st()["goal"], 60); pg.wait_for_timeout(600); s1 = st()
        check("sent to the smithy, she walks round to its door and in", s1["inside"] == town["made"]["smithy"], s1)
        offered = until(lambda: "Smithy" in (pg.evaluate("document.querySelector('#playbar .play-near') && document.querySelector('#playbar .play-near').textContent") or ""), 6)
        check("there, the bar says what can be done with it", offered, pg.evaluate("document.querySelector('#playbar').textContent"))
        out0 = (town["start"][0], town["start"][1])
        pg.evaluate(f"walkInput.go({{x: {out0[0]}, y: {out0[1]}}})"); until(lambda: not st()["goal"], 60); s1 = st()
        check("and a click outside takes her out by the door again", not s1["inside"] and math.hypot(s1["x"] - out0[0], s1["y"] - out0[1]) < 0.15, s1)

        # ---- (0.9) round what stands in her way: the fire with its stones
        def watch(to, secs=60):                                      # she is sent there: where she has been on the way
            pg.evaluate(f"walkInput.go({{x: {to[0]}, y: {to[1]}}})"); seen, end = [], time.time() + secs
            while time.time() < end:
                s1 = st(); seen.append((s1["x"], s1["y"]))
                if not s1["goal"]: break
                time.sleep(0.08)
            return seen
        fx, fy = town["pos"]["fire"]
        pg.evaluate(f"walkInput.go({{x: {fx - 0.62}, y: {fy + 0.02}}})"); until(lambda: not st()["goal"], 120); s0 = st()
        seen = watch((fx + 0.62, fy + 0.02)); nearest = min(math.hypot(x - fx, y - fy) for x, y in seen) * 8
        check("to the other side of the town's fire she walks round it, not through it", math.hypot(s0["x"] - fx + 0.62, s0["y"] - fy) < 0.3 and math.hypot(seen[-1][0] - fx - 0.62, seen[-1][1] - fy) < 0.3 and nearest > 1.0, (s0, nearest, seen[-1]))
        pg.screenshot(path=f"{out}/1c-fire.png")

        # ---- the water's edge
        sx, sy = round(st()["x"]), round(st()["y"])
        shore = min(((x, y) for y in range(town["size"][1]) for x in range(town["size"][0]) if not wet(x, y) and any(wet(x + dx, y + dy) for dx, dy in engine.SIDES if 0 <= x + dx < town["size"][0] and 0 <= y + dy < town["size"][1])),
                    key=lambda p: abs(p[0] - sx) + abs(p[1] - sy))
        lake = next((shore[0] + dx, shore[1] + dy) for dx, dy in engine.SIDES if 0 <= shore[0] + dx < town["size"][0] and 0 <= shore[1] + dy < town["size"][1] and wet(shore[0] + dx, shore[1] + dy))
        walk_to(*shore, secs=120, near=0.2)
        pg.evaluate(f"walkInput.face({lake[0]}, {lake[1]}); walkInput.hold('w')"); pg.wait_for_timeout(5000); pg.evaluate("walkInput.hold('w', false)")
        s1 = st(); pg.wait_for_timeout(3000); b = bot(me)
        check("at the water's edge she stops: neither she nor the world's tile is in the water", s1["tile"] and not wet(*s1["tile"]) and not wet(*s1["logical"]) and not wet(b["x"], b["y"]) and math.hypot(s1["x"] - lake[0], s1["y"] - lake[1]) < 1.6, (s1, b["x"], b["y"], shore, lake))
        pg.screenshot(path=f"{out}/2-shore.png")

        # ---- a house: not through its wall; in at its door; the room from inside, and who is at work in it; out again
        smithy = town["made"]["smithy"]
        f = W(f"w.footOf({json.dumps(smithy)})")
        ca, sa = math.cos(f["turn"]), math.sin(f["turn"])
        wx = lambda lx, lz: (f["x"] + (lx * ca + lz * sa) / 8, f["y"] + (-lx * sa + lz * ca) / 8)
        d = f["doors"][0]
        back_wall = wx(-d["nx"] * (f["a"] + 1.6), -d["nz"] * (f["c"] + 1.6))      # behind it, on the side without a door
        for corner in (wx(d["nz"] * (f["a"] + 2.2) + d["nx"] * (f["a"] + 2.2), d["nx"] * (f["c"] + 2.2) + d["nz"] * (f["c"] + 2.2)), wx(d["nz"] * (f["a"] + 2.2) - d["nx"] * (f["a"] + 2.2), -d["nx"] * (f["c"] + 2.2) - d["nz"] * (f["c"] + 2.2))):
            walk_to(*corner, secs=90, near=0.2)                     # (round its side, clear of its door)
        walk_to(*back_wall, secs=150, near=0.15)
        check("(she has come round to the back of the smithy, outside it)", not st()["inside"] and math.hypot(st()["x"] - back_wall[0], st()["y"] - back_wall[1]) < 0.4, (st(), back_wall))
        pg.evaluate(f"walkInput.face({f['x']}, {f['y']}); walkInput.hold('w')"); pg.wait_for_timeout(5000); pg.evaluate("walkInput.hold('w', false)")
        s1 = st()
        lx, lz = ((s1["x"] - f["x"]) * 8 * ca - (s1["y"] - f["y"]) * 8 * sa), ((s1["x"] - f["x"]) * 8 * sa + (s1["y"] - f["y"]) * 8 * ca)
        check("walking into the back wall of the smithy, she stops at it: not inside", not s1["inside"] and (abs(lx) > f["a"] - 0.05 or abs(lz) > f["c"] - 0.05), (s1, lx, lz, f))
        front = wx(d["x"] + d["nx"] * 2.4, d["z"] + d["nz"] * 2.4)
        walk_to(*front, secs=150, near=0.08)
        pg.wait_for_timeout(1500)
        o = W("w.shown.inside") or {}
        check("at the door the smithy opens for her: its walls and roof stand, its door is open", o.get("id") == smithy and o.get("by") == "walk" and o.get("open") == 1, o)
        pg.screenshot(path=f"{out}/3-door.png")
        inn = wx(d["x"] - d["nx"] * 1.3, d["z"] - d["nz"] * 1.3)
        walk_to(*inn, secs=40, near=0.07)
        ok = until(lambda: (lambda s1, b: s1["inside"] == smithy and [b["x"], b["y"]] == town["pos"]["smithy"])(st(), bot(me)), 12)
        check("through the door she is inside, and the world has her in the smithy", ok, (st(), bot(me)))
        pg.evaluate(f"walkInput.face({f['x'] - d['nx'] * 0.3 / 8}, {f['y']}); walkInput.look(0, -0.2)"); pg.wait_for_timeout(2500)
        o = W("w.shown.inside") or {}
        check("inside, the smith is at the forge", (o.get("people") or {}).get(smith) == "work", o)
        pg.screenshot(path=f"{out}/4-inside.png")
        # (0.9) and across the room: round what stands in it
        things = (W(f"w.footOf({json.dumps(smithy)})") or {}).get("stand") or []
        own = lambda x, y: ((x - f["x"]) * 8 * ca - (y - f["y"]) * 8 * sa, (x - f["x"]) * 8 * sa + (y - f["y"]) * 8 * ca)
        hits = lambda p, by: any(q[0] - by < p[0] < q[1] + by and q[2] - by < p[1] < q[3] + by for q in things)
        a0 = own(st()["x"], st()["y"])
        free = [p for i in range(-20, 21) for j in range(-20, 21) for p in [(i / 20 * (f["a"] - 0.6), j / 20 * (f["c"] - 0.6))] if not hits(p, 0.36)]
        between = lambda a, b: sum(hits((a[0] + (b[0] - a[0]) * k / 40, a[1] + (b[1] - a[1]) * k / 40), 0.0) for k in range(1, 40))
        most, goal = max(((between(a0, p), p) for p in free), default=(0, None))      # (a free place on the floor with something standing between it and her)
        if goal and most < 3:                                        # (from just here everything lies open: she goes to another free place first)
            some = free[::max(1, len(free) // 60)]
            watch(wx(*max((between(a, b), a) for a in some for b in some)[1]), 40); a0 = own(st()["x"], st()["y"]); most, goal = max((between(a0, p), p) for p in free)
        goal = goal if most > 2 else None
        seen = [own(*q) for q in watch(wx(*goal), 40)] if goal else []
        check("across the smithy she walks round the anvil and what else stands there, not through it", goal and len(seen) > 4 and math.hypot(seen[-1][0] - goal[0], seen[-1][1] - goal[1]) < 0.4 and not any(hits(p, -0.02) for p in seen), (len(things), len(free), most, a0, goal, seen[-1:], [p for p in seen if hits(p, -0.02)][:3]))
        pg.evaluate(f"walkInput.go({{x: {inn[0]}, y: {inn[1]}}})"); until(lambda: not st()["goal"], 40)
        pg.evaluate(f"walkInput.face({f['x'] - d['nx'] * 0.3 / 8}, {f['y']}); walkInput.look(0, -0.2)"); pg.wait_for_timeout(1500)
        pg.evaluate("walkInput.behind(true)"); pg.wait_for_timeout(2000)
        sw = W("w.shown.walk") or {}
        check("V: over her shoulder she is in the picture, and in a room the camera stays in it", sw.get("behind") and sw.get("drawn") and pg.evaluate("walkInput.state()")["inside"] == smithy and W("w.shown.walk.inside") == smithy, sw)
        pg.screenshot(path=f"{out}/5-shoulder.png")
        pg.evaluate("walkInput.behind(false)")
        walk_to(*wx(d["x"] + d["nx"] * 2.2, d["z"] + d["nz"] * 2.2), secs=40, near=0.08)
        walk_to(*wx(d["x"] + d["nx"] * 12, d["z"] + d["nz"] * 12), secs=60, near=0.15)
        pg.wait_for_timeout(1500)
        check("out again and away, the smithy is closed up", not (W("w.shown.inside") or {}).get("id") and not st()["open"], (W("w.shown.inside"), st()))

        # ---- the town keeps the pace that was set while she is walked, also while she stands between two steps
        post("/api/pace", {"pace": 1.0})
        idle = until(lambda: (lambda b: b["task"] is None and b)(bot(me)), 30)
        pg.wait_for_timeout(2500)
        kept = get("/api/world")["seconds_per_tick"]
        check("at twice the usual speed, the town keeps that pace while she stands between two steps (it does not wait for her)", idle and abs(kept - 1.0) < 0.01, (idle and idle["task"], kept))

        # ---- E before someone: a talk at once; as many lines as she likes; walking away ends it
        k = W(f"w.drawn[{json.dumps(friend)}]")
        walk_to(k[0] - 0.32, k[1], secs=120, near=0.12)
        k = W(f"w.drawn[{json.dumps(friend)}]")
        pg.evaluate(f"walkInput.face({k[0]}, {k[1]})"); pg.wait_for_timeout(600)
        t_talk = frame()["t"]
        pg.evaluate("walkInput.act()")
        talking = until(lambda: (lambda b: b["task"] == "talk" and b["arg"] == friend)(bot(me)), 15)
        check("E before Koro: she talks with him at once", talking, bot(me))
        field = until(lambda: pg.locator("#playbar .play-say input").count() and not pg.locator("#playbar .play-say input").is_disabled(), 30)
        check("the bar has the field to type in (the pointer let go)", field and not pg.evaluate("!!document.pointerLockElement"), pg.evaluate("document.querySelector('#playbar') && document.querySelector('#playbar').textContent"))
        said, overhead = 0, set()
        for i in range(6):
            q = pg.locator("#playbar .play-say input")
            if not until(lambda: (overhead.update(x["id"] for x in W("w.wordsShown()") if x["id"] in (me, friend)), q.count() and not q.is_disabled())[1], 40, step=0.3):
                break
            q.fill(f"This is line {i + 1} of what Nefa says.")
            q.press("Enter"); said += 1
            for _ in range(4):
                overhead.update(x["id"] for x in W("w.wordsShown()") if x["id"] in (me, friend)); pg.wait_for_timeout(300)
        answered = until(lambda: (lambda h: h and len(h["lines"]) >= 2 * said and h["left"] is None and h)(get(f"/api/options?bot={me}&walking=1")["hand"]), 40)
        lines = (get(f"/api/options?bot={me}&walking=1")["hand"] or {}).get("lines", [])
        check("more lines than a talk otherwise holds (four): each of hers answered by Koro", said == 6 and answered, (said, lines))
        mine = set()
        pg.evaluate("walkInput.behind(true)")
        q = pg.locator("#playbar .play-say input")
        if until(lambda: q.count() and not q.is_disabled(), 40):
            q.fill("And one more, seen over my shoulder."); q.press("Enter")
            until(lambda: (mine.update(x["id"] for x in W("w.wordsShown()") if x["id"] == me), me in mine)[1], 15, step=0.3)
        pg.screenshot(path=f"{out}/6b-talk-shoulder.png")
        pg.evaluate("walkInput.behind(false)")
        check("his words are over his head; hers in the bar, and over her head when seen over her shoulder", friend in overhead and me in mine, (overhead, mine))
        pg.screenshot(path=f"{out}/6-talk.png")
        x0 = st()
        if pg.evaluate("document.activeElement && document.activeElement.tagName") == "INPUT":
            pg.keyboard.press("Escape")                             # (out of the words, back to walking)
        pg.evaluate(f"walkInput.face({x0['x'] - 3}, {x0['y'] + 0.5})"); pg.wait_for_timeout(300)
        pg.keyboard.down("w"); pg.wait_for_timeout(4500); pg.keyboard.up("w")
        x1 = st()
        ended = until(lambda: not get(f"/api/options?bot={me}&walking=1")["hand"], 20)
        theirs = lambda: [e for e in get(f"/api/events?from={t_talk}&kinds=meet,bond")["events"] if {e.get("a"), e.get("b"), e.get("bot"), e.get("other")} >= {me, friend}]
        until(lambda: {"meet", "bond"} <= {e["k"] for e in theirs()}, 30); met = theirs()      # (what became of it is written down once it has been weighed)
        check("walking away (Esc out of the words, then W) ends the talk, and it is weighed like any talk", ended and any(e["k"] == "meet" for e in met) and any(e["k"] == "bond" for e in met) and math.hypot(x1["x"] - x0["x"], x1["y"] - x0["y"]) > 1, (ended, met, x0, x1))
        check("whoever stood nearby looked up as she came by", friend in glances, glances)

        # ---- back above: Esc; standing there for her next choice, the town waits for it at the usual speed again
        pg.keyboard.press("Escape"); pg.wait_for_timeout(1500)
        check("Esc: back above the town", not st()["on"] and not W("w.shown.walk") and "Walk" in pg.evaluate("[...document.querySelectorAll('#playbar button')].map(b => b.textContent.trim())"), st())
        slowed = until(lambda: bot(me)["task"] is None and get("/api/world")["seconds_per_tick"] == 2.0, 40)
        check("no longer walked, she waits for her next choice, and the town at the usual speed with her", slowed, (bot(me)["task"], get("/api/world")["seconds_per_tick"]))
        post("/api/pace", {"pace": 2.0})
        runs_low = W("w.runs()")

        # ---- the full picture at her eyes
        full = page({"width": 1280, "height": 800}, "?quality=high")
        until(lambda: W("w.shown.scene && w.shown.scene.triangles ? 1 : 0", full), 90)
        full.keyboard.press("Escape"); full.wait_for_timeout(500)
        full.evaluate("[...document.querySelectorAll('#playbar button')].find(b => b.textContent.trim() === 'Walk') ? 1 : 0") or W(f"(u.bus.emit('lead', {json.dumps(me)}), 1)", full)
        full.wait_for_timeout(2500)
        full.evaluate("(() => { const b = [...document.querySelectorAll('#playbar button')].find(b => b.textContent.trim() === 'Walk'); if (b) b.click(); })()")
        ok = until(lambda: W("w.shown.walk ? 1 : 0", full), 20)
        full.wait_for_timeout(6000)
        runs_high = W("w.runs()", full)
        check("the full picture at her eyes", ok and not W("w.shown.scene.light", full), runs_high)
        full.screenshot(path=f"{out}/7-full.png")
        full.evaluate("walkInput.state().on") and full.keyboard.press("Escape")
        full.close()

        # ---- a phone: a thumb pad walks her
        ph = page({"width": 390, "height": 844}, "?quality=low", is_mobile=True, has_touch=True, device_scale_factor=2)
        until(lambda: W("w.shown.scene && w.shown.scene.triangles ? 1 : 0", ph), 90)
        ph.keyboard.press("Escape"); ph.wait_for_timeout(600)
        ph.wait_for_timeout(2000)
        ph.evaluate("(() => { const b = [...document.querySelectorAll('#playbar button')].find(b => b.textContent.trim() === 'Walk'); if (b) b.click(); })()")
        until(lambda: W("w.shown.walk ? 1 : 0", ph), 20)
        ph.wait_for_timeout(1500)
        pad = ph.locator(".walkpad-ring")
        ok = pad.count() and pad.is_visible() and ph.locator(".walkact").is_visible()
        s0 = st(ph)
        box = pad.bounding_box() if ok else None
        if box:
            cx, cy = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
            ph.evaluate(f"""(() => {{ const r = document.querySelector('.walkpad-ring'), o = {{pointerId: 7, pointerType: 'touch', isPrimary: true, bubbles: true}};
                r.dispatchEvent(new PointerEvent('pointerdown', {{...o, clientX: {cx}, clientY: {cy}}})); r.dispatchEvent(new PointerEvent('pointermove', {{...o, clientX: {cx}, clientY: {cy - 50}}})); }})()""")
            ph.wait_for_timeout(4000)
            ph.evaluate(f"(() => {{ const r = document.querySelector('.walkpad-ring'); r.dispatchEvent(new PointerEvent('pointerup', {{pointerId: 7, pointerType: 'touch', bubbles: true, clientX: {cx}, clientY: {cy - 50}}})); }})()")
        s1 = st(ph)
        check("on a phone: a thumb pad and a button for E; the pad walks her", ok and math.hypot(s1["x"] - s0["x"], s1["y"] - s0["y"]) > 0.3, (ok, s0, s1))
        ph.screenshot(path=f"{out}/8-phone.png")
        ph.close()

        print(f"what a picture costs: lighter picture {runs_low['ms']} ms ({runs_low['fps']} a second); full picture {runs_high['ms']} ms ({runs_high['fps']} a second), without a graphics card", flush=True)
        check("no errors on the page", not errors, errors[:5])
        br.close()
finally:
    srv.terminate()
    try:
        srv.wait(timeout=15)
    except Exception:
        srv.kill()
    fake.close()
    told = {r["body"].get("app_id") for r in fake.requests if isinstance(r.get("body"), dict) and "app_id" in r["body"]}
    check("only the name “Tiiny People 3D” reached the (stand-in) Tiiny", told == {"Tiiny People 3D"}, told)
print(f"{sum(checks)}/{len(checks)} checks passed", flush=True)
sys.exit(0 if all(checks) else 1)
