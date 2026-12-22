"""The people in 3D (0.4), in a browser with stand-in minds: a prepared town on a land with heights, at noon and at night.

Thornby at noon on a summer day: everyone who is out of doors is drawn as a person, each with a face; a child is
small, the old have white hair, a she wears a dress and a he a tunic, and whoever has a cloak, a scarf or a hat wears
it; what someone carries is on their back. The faces on the left and the portrait on a card are drawn from the same
figures. The animals are there as animals: the sheep in the pen with their lamb, the wild flock, the dog, mice at the
store. What lives beside the town comes when asked for: a wedge of birds, a deer at the forest's edge, butterflies, a
fish that rises. Then the town goes on: people walk, without a jump and without walking through each other. A click
on someone picks them. The full picture shows the same people; on a phone too. Emberby, the same town late at night:
fireflies come where the trees begin, the cat sits before the store, and whoever sleeps out of doors lies down. (The
lighter picture draws a person in full from close by, and as a figure of fewer parts from a way off.) No errors on
the page; only the name "Tiiny People 3D" reaches the device. Pictures of all of it are left in OUT. About
three minutes without a graphics card. usage: people3d.py OUT"""
import json, os, subprocess, sys, time, urllib.request, shutil
ROOT = os.environ.get("TIINY_PEOPLE_ROOT", os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, ROOT)
sys.dont_write_bytecode = True
from tests.fake_tiiny import FakeTiiny
from town import engine, host, minds, record, runner
from playwright.sync_api import sync_playwright

out = sys.argv[1]; PORT = 18936
os.makedirs(out, exist_ok=True)
# a second of work with each tool: which way its handle points at its highest and at its lowest (from straight up, in radians: under 0 behind, over 1.57 below level before them)
SWING = """async () => {
  const {poseOf} = await import('/static/js/3d/people.js'), out = {};
  for (const tool of ['axe', 'pick', 'hoe', 'stake', 'hammer']) {
    const way = []; for (let t = 0; t < 1000; t += 20) { const P = poseOf({tool, hue: 0}, t, {tall: 1.7}); way.push(P.lean - P.shoR - P.elbR + P.toolTilt); }
    out[tool] = {up: Math.min(...way), down: Math.max(...way)};
  }
  return out;
}"""
checks = []
def check(name, ok, extra=""):
    checks.append(bool(ok)); print(("PASS " if ok else "FAIL ") + name + (f" | {extra}" if extra and not ok else ""), flush=True)
get = lambda p: json.load(urllib.request.urlopen(f"http://127.0.0.1:{PORT}{p}", timeout=10))
post = lambda p, body: json.load(urllib.request.urlopen(urllib.request.Request(f"http://127.0.0.1:{PORT}{p}", data=json.dumps(body).encode(), headers={"Content-Type": "application/json"}, method="POST")))
def until(fn, secs, step=0.5):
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
idle = lambda left: {"kind": "idle", "arg": "", "path": [], "left": left, "wait": 0}


def prepare(name, minute):
    """A town of ten on a valley land, founded by stand-in minds and then set up: two children, two of the old, some
    in cloak and hat, one with wood on the back; a pen with two sheep (one a lamb), a wild flock, a dog; mice at the
    store by day, the town's cat by night."""
    data = f"{out}/{name.lower()}"
    shutil.rmtree(data, ignore_errors=True); os.makedirs(data)
    rules = host.rules_for({"map": {"shape": "valley", "size": 48}, "seed": 23, "bots": 10, "season": "summer", "weather": "none", "wolves": "none"})
    rec, s = record.Record.create(f"{data}/{name.lower()}.db", 23, rules, name)
    town = runner.Town(rec, s, minds.Scripted(23))
    while s.get("arriving") or s["tick"] < 400:
        town.turn()
    D, sd = rules["day"], rules.get("season_days", 7)
    t = s["tick"] = next(d for d in range(40, 400) if engine.clock(dict(s, tick=d * D + minute), rules)["season"] == "summer" and d % sd >= 3) * D + minute
    s["age"] = 2
    ids = sorted(s["bots"], key=lambda k: int(k[1:]))
    def stand(kind, **more):
        hid = f"h{s['next']}"; s["next"] += 1
        b = s["buildings"][hid] = dict({"id": hid, "kind": kind, "pos": list(engine._site_for(s, rules, kind)), "done": True, "progress": 9999.0, "by": ids[len(s["buildings"]) % len(ids)], "since": t - 20 * D, "name": "", "touched": t - 20 * D}, **more)
        engine._memo.clear()
        return b
    fire = stand("meeting_place"); store = stand("store", goods={"food": 160, "wood": 60, "stone": 40}); stand("well")
    homes = [stand("shelter")["id"], stand("shelter")["id"], stand("house", owners=[ids[0]], level=2, by=ids[0])["id"]]
    pen = stand("pen"); stand("field", planted=t - 1000, grown=600); stand("workshop")
    night = minute > 22 * 60
    if night:
        s.setdefault("tales", {"n": 0, "stir": [], "last": {}, "had": {}, "now": [], "asks": [], "treasures": []})["cat"] = {"t": t - D, "store": store["id"]}
    else:
        store["mice"] = 3
    fx, fy = fire["pos"]
    spots = [(fx + dx, fy + dy) for dx, dy in ((2, 1), (-2, 1), (2, -1), (1, 2), (-1, 2), (-2, -1), (3, 0), (0, 3), (-3, 0), (1, -2)) if not engine.building_at(s, fx + dx, fy + dy) and s["rows"][fy + dy][fx + dx] in ".,"]
    for i, k in enumerate(ids):
        b = s["bots"][k]
        b.update(hunger=8.0, energy=90.0, pack={"food": 3}, home=homes[i % 3], pos=list(spots[i % len(spots)]), task=idle(900 if night else 8), born=t - (3 if i in (8, 9) else 600 if i in (6, 7) else 200) * D,
                 wear={"cloak": [20 + 33 * i, t + 20 * D], "hat": [200 + 20 * i, t + 20 * D]} if i in (1, 3) else {"scarf": [300, t + 20 * D]} if i == 2 else {})
    s["bots"][ids[4]]["pack"] = {"wood": 6, "food": 3}                    # one with wood on the back
    if night:                                                             # one who has lain down to sleep by the fire
        s["bots"][ids[5]].update(task={"kind": "rest", "arg": "", "path": [], "left": 400, "wait": 0}, energy=20.0)
    px, py = pen["pos"]
    s["beasts"] = {}
    for i in range(2):
        s["beasts"][f"s{i + 1}"] = dict({"id": f"s{i + 1}", "kind": "sheep", "pos": [px, py], "flock": [px, py], "pen": pen["id"], "wool": t - 1 if i < 1 else t + 3 * D}, **({"lamb": t - 200} if i == 1 else {}))
    w, h = s["size"]
    held = [b["pos"] for b in s["buildings"].values()]
    mx, my = next((x, y) for r in range(6, 16) for x in range(fx - r, fx + r) for y in range(fy - r, fy + r) if 3 < x < w - 4 and 3 < y < h - 4
                  and all(s["rows"][y + dy][x + dx] == "." for dx in (-1, 0, 1) for dy in (-1, 0, 1)) and all(abs(x - p[0]) + abs(y - p[1]) >= 5 for p in held))
    for i in range(3):
        s["beasts"][f"s{i + 4}"] = {"id": f"s{i + 4}", "kind": "sheep", "pos": [mx + i - 1, my], "flock": [mx, my], "pen": "", "wool": 0}
    owner = ids[0]
    s["beasts"]["d1"] = {"id": "d1", "kind": "dog", "pos": [s["bots"][owner]["pos"][0] + 1, s["bots"][owner]["pos"][1]], "owner": owner, "name": "Bramble", "since": t - 2 * D}
    with rec.lock:
        rec.db.execute("INSERT OR REPLACE INTO meta VALUES ('first', ?)", (str(t),))
        rec.db.execute("INSERT OR REPLACE INTO meta VALUES ('last', ?)", (str(t),))
    rec._snapshot(s)
    rec.set_setting("minds", "stand-in"); rec.set_setting("pace", 1.0); rec.set_setting("quick", False)
    edge = next(([x, y] for r in range(4, 30) for x in range(max(3, fx - r), min(w - 3, fx + r)) for y in range(max(3, fy - r), min(h - 3, fy + r))
                 if s["rows"][y][x] == "." and any(s["rows"][y + dy][x + dx] == "f" for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))), None)
    town = {"data": data, "world": name.lower(), "ids": ids, "fire": [fx, fy], "store": store["id"], "kids": ids[8:], "old": ids[6:8], "edge": edge, "day": t // D + 1}
    rec.close()
    return town


noon, night = prepare("Thornby", 12 * 60), prepare("Emberby", 23 * 60 + 30)
print(f"prepared: Thornby at noon on day {noon['day']}, and the same town late at night as Emberby; the nearest edge of a wood is at {noon['edge']}", flush=True)
fake = FakeTiiny(running=())
cfg = fake.config(out)
def serve(town):
    srv = subprocess.Popen([sys.executable, "-B", f"{ROOT}/tiiny_people.py", "--world", town["world"], "--port", str(PORT), "--data", town["data"], "--tiiny-config", cfg, "--no-browser"],
                           stdout=open(f"{out}/server-{town['world']}.log", "w"), stderr=subprocess.STDOUT)
    until(lambda: get("/api/world"), 30)
    post("/api/pace", {"hold": True})                                  # (the world waits while what stands still is looked at)
    return srv
def stop(srv):
    srv.terminate()
    try:
        srv.wait(timeout=15)
    except Exception:
        srv.kill()

srv = serve(noon)
try:
    with sync_playwright() as p:
        br = p.chromium.launch(executable_path=os.environ.get("TIINY_PEOPLE_BROWSER") or "/usr/lib64/chromium-browser/headless_shell", args=["--no-sandbox"])
        errors = []
        def page(view, query="", **more):
            pg = br.new_page(viewport=view, **more)
            pg.set_default_timeout(120000)                           # (without a graphics card, and with other checks beside it, one picture can take half a minute)
            pg.on("pageerror", lambda e: errors.append(str(e)))
            pg.on("console", lambda m: errors.append("console: " + m.text) if m.type == "error" else None)
            pg.goto(f"http://127.0.0.1:{PORT}/{query}")
            return pg
        W = lambda expr, on=None: (on or pg).evaluate(f"Promise.all([import('/static/js/world.js'), import('/static/js/util.js')]).then(([w, u]) => {expr})")
        ready = lambda on=None: until(lambda: W("w.shown.scene && w.shown.scene.triangles && w.shown.folk && Object.keys(w.shown.folk).length ? w.shown.scene : null", on), 90)

        # ---- Thornby at noon
        pg = page({"width": 1280, "height": 800})
        scene = ready()
        pg.keyboard.press("Escape"); pg.wait_for_timeout(800)
        fx, fy = noon["fire"]
        W(f"(w.flyTo({fx}, {fy}), w.zoomTo(6.2), 1)"); pg.wait_for_timeout(3500)                    # (from close by: the lighter picture draws a person in full only then)
        there, scene, folk = get("/api/frame"), W("w.shown.scene"), W("w.shown.folk")
        bots = {b["id"]: b for b in there["bots"] + (there.get("guests") or [])}           # (with whoever is on a visit: a trader comes on this day)
        check("everyone who is out of doors is drawn as a person, each with a face", scene["people"] == len(bots) == len(folk) and scene["faces"] == scene["people"] and scene["parts"] >= 16 * scene["people"], scene)
        check("a child is small, the grown are not", all(folk[k]["child"] and folk[k]["tall"] < 1.25 for k in noon["kids"]) and all(1.45 < v["tall"] < 1.95 for k, v in folk.items() if k not in noon["kids"]), {k: v["tall"] for k, v in folk.items()})
        check("the old are drawn old; she and he as the world has them", all(folk[k]["old"] for k in noon["old"]) and all(v["she"] == (bots[k]["sex"] == "she") for k, v in folk.items()), {k: (v["old"], v["she"], bots[k]["sex"], bots[k]["stage"]) for k, v in folk.items()})
        worn = {k: sorted((b.get("wear") or {}).keys()) for k, b in bots.items()}
        check("whoever has a cloak, a scarf or a hat wears it", all((v["cloak"], v["scarf"]) == ("cloak" in worn[k], "scarf" in worn[k]) and ("hat" not in worn[k] or v["hat"]) for k, v in folk.items()) and scene["cloaks"] == 2 and scene["hats"] >= 2, (worn, scene))
        loads = W("w.shown.loads")
        check("what someone carries is on their back", loads.get(noon["ids"][4]) == "wood" and scene["loads"] == len(loads) and folk[noon["ids"][4]]["load"] == "wood", (loads, scene["loads"]))
        W(f"(p => (w.flyTo(p[0] + 0.5, p[1] + 0.2), 1))(w.drawn[{json.dumps(noon['ids'][1])}])"); pg.wait_for_timeout(2500)       # (for the picture: the one in cloak and hat, and whoever stands beside)
        pg.screenshot(path=f"{out}/1-people.png")
        W(f"(w.flyTo({fx}, {fy}), w.zoomTo(2), 1)"); pg.wait_for_timeout(3500)
        far = W("w.shown.scene")
        check("in the lighter picture, from a way off, a person is a figure of fewer parts", far["light"] and far["people"] == scene["people"] == far["faces"] and far["parts"] < scene["parts"] * 0.75, (far["parts"], scene["parts"], far["people"]))
        pg.screenshot(path=f"{out}/1b-from-afar.png")
        drawn = pg.evaluate("[...document.querySelectorAll('.face canvas')].map(c => c.dataset.drawn)")
        check("the faces on the left are drawn from the same figures", len(drawn) >= len(there["bots"]) and all(d == "3d" for d in drawn), drawn)
        W(f"(u.bus.emit('pick', {{bot: {json.dumps(noon['ids'][1])}, show: true}}), 1)"); pg.wait_for_timeout(2500)
        big = pg.evaluate("(() => { const c = document.querySelector('.card.left .face.big canvas'); if (!c) return null; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 200) n++; return {drawn: c.dataset.drawn, filled: n / (d.length / 4)}; })()")
        check("and so is the portrait on a card", big and big["drawn"] == "3d" and 0.15 < big["filled"] < 0.9, big)
        pg.screenshot(path=f"{out}/2-card.png")
        pg.keyboard.press("Escape"); pg.wait_for_timeout(400); W("(u.A.selected = null, w.cam.follow = false, 1)")
        beasts = there.get("beasts") or []
        check("the animals are there as animals: the sheep and their lamb, the dog", scene["sheep"] == len([q for q in beasts if q["kind"] == "sheep"]) == 5 and scene["lambs"] == 1 and scene["animals"] >= len(beasts) and scene["dogs"] == 1, (scene, len(beasts)))
        check("mice run round the store", scene["mice"] == 3 and W("w.shown.tales").get("mice") == [noon["store"]], (scene["mice"], W("w.shown.tales")))
        # what lives beside the town
        ex, ey = noon["edge"]
        W(f"(w.flyTo({ex}, {ey}), w.zoomTo(2.2), w.ambientForce({{birds: 'wedge', deer: [{ex}, {ey}], flies: true, fish: true}}), 1)")
        wild = until(lambda: (lambda v: v if v["birds"] == 7 and v["deer"] else None)(W("w.shown.wild")), 20)
        check("asked for, a wedge of birds crosses the picture and a deer stands at the forest's edge", wild and wild["deer"][:2] == [ex, ey] and W("w.shown.scene").get("deer") == 1, W("w.shown.wild"))
        flies = until(lambda: W("w.shown.wild.flies >= 1 ? w.shown.wild : null"), 20)
        check("butterflies come over the meadow", bool(flies), W("w.shown.wild"))
        swing = pg.evaluate(SWING)
        check("at work the axe, the pick, the hoe and the hammer go up behind the head and come down before the feet", len(swing) == 5 and all(v["up"] < -0.5 and v["down"] > 1.45 for v in swing.values()), swing)
        pg.wait_for_timeout(1500); pg.screenshot(path=f"{out}/3-wild.png")
        # the town goes on: people walk
        W(f"(w.flyTo({fx}, {fy}), w.zoomTo(2.6), 1)"); pg.wait_for_timeout(1500)
        post("/api/pace", {"hold": False})
        walked, closest, fastest, before, far, pair = set(), 9.0, 0.0, None, {}, None
        end = time.time() + 60
        while time.time() < end and (len(walked - set(noon["kids"])) < 3 or max(far.values(), default=0) < 2):
            snap = W("({folk: w.shown.folk, at: w.drawn, now: w.play.t})")                  # (now: the moment of the world the picture shows, in its minutes)
            ids_ = [k for k in snap["folk"] if snap["folk"][k]["pose"] != "lie"]
            for k in ids_:
                if snap["folk"][k]["walking"]:
                    walked.add(k)
            for i, a in enumerate(ids_):
                for c in ids_[i + 1:]:
                    d = ((snap["at"][a][0] - snap["at"][c][0]) ** 2 + (snap["at"][a][1] - snap["at"][c][1]) ** 2) ** 0.5
                    if d < closest:
                        closest, pair = d, (a, c, snap["folk"][a]["pose"], snap["folk"][c]["pose"], snap["folk"][a]["walking"], snap["folk"][c]["walking"])
            if before:                                                 # how far each of the grown was drawn to move since the last look, over what a walk covers in that much of the world's time (a tile and a half a minute at the most) and the little by which a figure trails
                minutes = max(0.0, snap["now"] - before["now"])
                for k in ids_:
                    if k in before["at"] and k not in noon["kids"]:
                        d = ((snap["at"][k][0] - before["at"][k][0]) ** 2 + (snap["at"][k][1] - before["at"][k][1]) ** 2) ** 0.5
                        fastest = max(fastest, d - 1.5 * minutes); far[k] = far.get(k, 0) + d
            before = snap
            pg.wait_for_timeout(250)
        grown = walked - set(noon["kids"])
        check("the town goes on and the grown walk off to their work", len(grown) >= 3 and max(far.values(), default=0) >= 2, (sorted(walked), far))
        check("at a walk: nobody is drawn to jump from one place to the next", fastest < 0.45, fastest)
        check("nobody walks through anybody: two who come close step aside", closest >= 0.06, (closest, pair, noon["kids"]))      # (half a pace: where three meet they stand closer than two would)
        pg.screenshot(path=f"{out}/4-walking.png")
        post("/api/pace", {"hold": True}); pg.wait_for_timeout(1500)
        # a click on someone
        one = next(k for k in W("Object.keys(w.shown.folk)"))
        W(f"(u.bus.emit('pick', {{bot: {json.dumps(one)}, show: true}}), 1)"); pg.wait_for_timeout(4500)
        pg.keyboard.press("Escape"); pg.wait_for_timeout(300); W("(u.A.selected = null, w.cam.follow = false, 1)"); pg.wait_for_timeout(1200)
        tall = W(f"w.shown.folk[{json.dumps(one)}].tall")
        sx, sy = W(f"(p => w.toScreen(p[0], p[1], {tall * 0.6}))(w.drawn[{json.dumps(one)}])")
        pg.mouse.click(sx, sy); pg.wait_for_timeout(1500)
        check("a click on someone picks them", W("u.A.selected") == one and pg.locator(".card.left").count() == 1, (W("u.A.selected"), one))
        pg.keyboard.press("Escape"); pg.wait_for_timeout(300)
        pg.close()
        # the full picture, and a phone
        hi = page({"width": 1280, "height": 800}, "?quality=high")
        full = ready(hi); hi.keyboard.press("Escape"); hi.wait_for_timeout(800)
        W(f"(w.flyTo({fx}, {fy}), w.zoomTo(5.5), w.tiltBy(-0.25), 1)", hi); hi.wait_for_timeout(4000)
        full = W("w.shown.scene", hi)
        check("the full picture shows the same people and animals", full and not full["light"] and full["people"] == full["faces"] >= 8 and full["sheep"] == 5, full)
        hi.screenshot(path=f"{out}/5-full.png")
        hi.close()
        ph = page({"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        got = ready(ph); ph.keyboard.press("Escape"); ph.wait_for_timeout(1500)
        check("on a phone: the people are drawn, and nothing sticks out sideways", got and got["people"] >= 8 and ph.evaluate("document.documentElement.scrollWidth") <= 391, got)
        ph.screenshot(path=f"{out}/6-phone.png")
        ph.close()
        stop(srv)

        # ---- Emberby: the same town late at night
        srv = serve(night)
        pg = page({"width": 1280, "height": 800})
        nscene = ready(); pg.keyboard.press("Escape"); pg.wait_for_timeout(1200)
        ex, ey = night["edge"]
        W(f"(w.flyTo({ex}, {ey}), w.zoomTo(3), w.ambientForce({{glow: true}}), 1)")
        glow = until(lambda: W("w.shown.wild.glow >= 2 ? w.shown.wild : null"), 25)
        check("on a summer night fireflies come where the trees begin, and no butterflies", glow and glow["flies"] == 0 and W("w.shown.light").get("dark") == 1, (W("w.shown.wild"), W("w.shown.light")))
        pg.wait_for_timeout(1200); pg.screenshot(path=f"{out}/7-fireflies.png")
        fx, fy = night["fire"]
        W(f"(w.flyTo({fx}, {fy}), w.zoomTo(4), 1)"); pg.wait_for_timeout(3500)
        nscene, nfolk = W("w.shown.scene"), W("w.shown.folk")
        check("the town's cat sits before the store", nscene["cat"] == 1 and W("w.shown.tales").get("cat") == night["store"], (nscene["cat"], W("w.shown.tales")))
        check("whoever sleeps out of doors lies down", nfolk.get(night["ids"][5], {}).get("pose") == "lie", nfolk.get(night["ids"][5]))
        pg.screenshot(path=f"{out}/8-night.png")
        pg.close()
        check("no errors on the page", not errors, errors[:4])
        names = {r["body"].get("app_id") for r in fake.requests if isinstance(r.get("body"), dict) and "app_id" in r["body"]}
        check("no other name than “Tiiny People 3D” reached the device", names <= {"Tiiny People 3D"}, names)
        br.close()
finally:
    stop(srv)
    fake.close()
print(f"{sum(checks)} of {len(checks)} checks passed")
