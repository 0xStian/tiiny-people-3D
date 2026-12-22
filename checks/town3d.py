"""The town in 3D (0.3), in a browser with stand-in minds: a prepared town on a land with heights, at noon and at night.

Ashcombe at noon on a summer day: every kind of building stands as a structure of its own (a house of timber, of
brick with a chimney, of two floors; the great works in their stages, the mill's sails turning; workshops, the well,
the shrine, the tavern, what people built for themselves, the outposts), each on a footing that takes up the slope
under it and with its door turned to the middle of the town; a site is marked out, then scaffolded while its walls go
up; a house is raised; one burns, one is scorched; the years show (damp, moss on the roofs, ivy, a trade's sign) and
things gather round the homes (a woodpile, a bench, flowers, what a trade leaves at the door); the town's customs show
(doors in one colour, lanterns, flowers, the flag); the wall stands in parts and rises in one; a bridge lies over the
water; what the town keeps lies by its fire; smoke rises from the chimneys. A click on a building opens its card.
Under snow the roofs are white and a snowman stands where a child lives. The same town late at night (Duskcombe):
the windows of whoever is up are lit, the lanterns burn, the lighthouse's beams go round. (Since 0.4.1: the wall has
a post wherever its plan turns a corner; a paved way crosses a ford on slabs of stone and whoever stands there stands
on them; a trodden way crosses on stepping stones; whoever is on the bridge is on its planks.) The lighter picture and
the full one show the same town; on a phone too. (Since 0.9.1: each of the dead has a stone of their own, twenty of them
on the fifteen spots of a graveyard; what is built is drawn where it stands, and not a hair nearer; a feast's lanterns
have a light in them.) No errors on the page; only the name "Tiiny People 3D" reaches the device. Pictures of all of it are left in OUT. About seven minutes without a graphics card. usage: town3d.py OUT"""
import json, math, os, subprocess, sys, time, urllib.request, shutil
ROOT = os.environ.get("TIINY_PEOPLE_ROOT", os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, ROOT)
sys.dont_write_bytecode = True
from tests.fake_tiiny import FakeTiiny
from town import engine, host, minds, record, relief, runner
from playwright.sync_api import sync_playwright

out = sys.argv[1]; PORT = 18934
os.makedirs(out, exist_ok=True)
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
    """A town of ten on a valley land, founded by stand-in minds and then set up: every kind of building, in every state."""
    data = f"{out}/{name.lower()}"
    shutil.rmtree(data, ignore_errors=True); os.makedirs(data)
    rules = host.rules_for({"map": {"shape": "valley", "size": 48}, "seed": 23, "bots": 10, "season": "summer", "weather": "none", "wolves": "none"})
    rec, s = record.Record.create(f"{data}/{name.lower()}.db", 23, rules, name)
    town = runner.Town(rec, s, minds.Scripted(23))
    while s.get("arriving") or s["tick"] < 400:                   # the founders walk to the place they choose
        town.turn()
    D, sd = rules["day"], rules.get("season_days", 7)
    t = s["tick"] = next(d for d in range(40, 400) if engine.clock(dict(s, tick=d * D + minute), rules)["season"] == "summer" and d % sd >= 3) * D + minute
    s["age"] = 2
    ids = sorted(s["bots"], key=lambda k: int(k[1:]))
    made = {}
    def stand(key, kind, pos=None, age=20, **more):
        pos = pos or engine._site_for(s, rules, kind)
        if not pos:
            return None
        hid = f"h{s['next']}"; s["next"] += 1
        b = s["buildings"][hid] = dict({"id": hid, "kind": kind, "pos": list(pos), "done": True, "progress": 9999.0, "by": ids[len(s["buildings"]) % len(ids)], "since": t - age * D, "name": "", "touched": t - age * D}, **more)
        engine._memo.clear()
        made[key] = b
        return b
    site = lambda kind, p, need=None: {"done": False, "progress": rules["buildings"][kind]["work"] * p, "need": need or {r: 0 for r in rules["buildings"][kind]["cost"]}}
    levels, stages = rules["houses"]["levels"], (rules.get("works") or {}).get("stages") or [{}, {}, {}]
    rising = lambda level, p, work: {"level": level, "need": {}, "progress": work * p, "work": work, "by": ids[1], "since": t - 300, "touched": t}
    stand("fire", "meeting_place"); stand("store", "store", goods={"food": 160, "wood": 60, "stone": 40, "reeds": 20, "clay": 20, "ore": 10}); stand("well", "well")
    stand("shelter", "shelter", age=30); stand("shelter2", "shelter", age=30)
    stand("timber", "house", owners=[ids[0]], level=1, by=ids[0]); stand("brick", "house", owners=[ids[1]], level=2, by=ids[1]); stand("two", "house", owners=[ids[2], ids[3]], level=3, by=ids[2])
    stand("raised", "house", owners=[ids[4]], level=2, by=ids[4], up=rising(3, 0.5, levels[2]["work"]))
    stand("marked", "house", owners=[ids[5]], level=1, by=ids[5], age=0, **site("house", 0, {"wood": 12}))
    stand("rising", "house", owners=[ids[6]], level=1, by=ids[6], age=0, **site("house", 0.5))
    stand("roofing", "workshop", age=0, **site("workshop", 0.85))
    for kind in ("workshop", "weaver", "kiln", "smithy", "healer", "shrine", "monument", "pen", "tavern", "garden", "lookout", "bench", "cairn", "hut", "lodge", "quarry", "jetty"):
        stand(kind, kind, age=25)
    stand("orchard", "orchard", age=25, goods={"food": 4})
    for key, grown in (("green", 600), ("ripe", 99999)):
        stand(key, "field", planted=t - 1000, grown=grown)
    stand("burning", "shelter", age=12, fire={"t": t, "heat": 70.0, "burnt": 30.0, "by": []}); stand("scorched", "shelter", age=12, scorched=t - 200)
    stand("school", "school", level=1); stand("mill", "mill", level=3)
    stand("light", "lighthouse", level=2, up=rising(3, 0.5, (stages[2] if len(stages) > 2 else {}).get("work", 400) or 400))
    stand("lamp", "lighthouse", level=3)
    span = engine._bridge_site(s, rules)
    if span:
        stand("bridge", "bridge", pos=span["foot"], span=span["span"], far=span["far"], to=span["to"], saves=0, work=rules["bridges"]["work"] * len(span["span"]))
    homes = [made[k]["id"] for k in ("timber", "brick", "two", "two", "raised", "shelter", "shelter", "shelter2", "shelter2", "brick")]
    trades = list(rules["skills"]["trades"])
    for i, k in enumerate(ids):
        s["bots"][k].update(hunger=8.0, energy=90.0, pack={"food": 4}, home=homes[i], skill={trades[i % len(trades)]: 60 + i} if i < 8 else {}, task=idle(900), born=t - (300 if i < 8 else 3) * D)
    for key, colour in (("doors", "blue"), ("lanterns", 1), ("flowers", 1), ("flag", "red")):
        cat = rules["laws"]["kinds"][key]
        s.setdefault("laws", {})[key] = dict({"t": t - 2 * D, "by": ids[1], "text": cat["text"].replace("{colour}", str(colour))}, **({"colour": colour} if cat.get("colour") else {}))
    fx, fy = made["fire"]["pos"]                                   # what the town keeps by its fire: an old thing someone dug up, and a star that fell
    s.setdefault("tales", {"n": 0, "stir": [], "last": {}, "had": {}, "now": [], "asks": [], "treasures": []})["treasures"] += [
        {"kind": "relic", "name": "an old bronze cup", "pos": [fx, fy], "where": "fire", "by": ids[0], "t": t - D}, {"kind": "star", "pos": [fx + 1, fy], "where": "fire", "by": ids[1], "t": t - D}]
    # two fords: a paved way over one, a trodden one over the other (each with the bank on either side), and someone
    # standing on the paved one; someone on the bridge
    w_, h_ = s["size"]
    fords = []
    for y in range(2, h_ - 2):
        for x in range(2, w_ - 2):
            if s["rows"][y][x] == ":":
                for dx, dy in ((1, 0), (0, 1)):
                    if s["rows"][y + dy][x + dx] in ".," and s["rows"][y - dy][x - dx] in ".,":
                        fords.append(((x - dx, y - dy), (x, y), (x + dx, y + dy)))
    fords.sort(key=lambda f: abs(f[1][0] - s["center"][0]) + abs(f[1][1] - s["center"][1]))
    crossing = {"paved": None, "trod": None, "bridge": None}
    if fords:
        crossing["paved"] = [list(q) for q in fords[0]]
        for q in fords[0]:
            s.setdefault("paved", {})[f"{q[0]},{q[1]}"] = t - D
        s["bots"][ids[5]]["pos"] = list(fords[0][1])
    far = [f for f in fords[1:] if not set(f) & set(fords[0])]
    if far:
        crossing["trod"] = [list(q) for q in far[0]]
        for q in far[0]:
            s.setdefault("trails", {})[f"{q[0]},{q[1]}"] = rules["trails"]["trail"] + 4
    if span:
        crossing["bridge"] = list(span["span"][0])
        s["bots"][ids[4]]["pos"] = list(span["span"][0])
    plan = engine._plan_wall(s, rules)
    n = len(plan["parts"]) if plan else 0
    if plan:
        s["wall"] = dict(plan, t=t - 2000, by=ids[6], closed=False)
        for q in plan["parts"][: n * 2 // 3]:
            q.update(done=True, progress=q["work"], need={r: 0 for r in q["need"]})
        plan["parts"][n * 2 // 3].update(begun=True, progress=plan["parts"][n * 2 // 3]["work"] * 0.5, need={r: 0 for r in plan["parts"][n * 2 // 3]["need"]})
    with rec.lock:
        rec.db.execute("INSERT OR REPLACE INTO meta VALUES ('first', ?)", (str(t),))
        rec.db.execute("INSERT OR REPLACE INTO meta VALUES ('last', ?)", (str(t),))
    rec._snapshot(s)
    rec.set_setting("minds", "stand-in"); rec.set_setting("pace", 1.0); rec.set_setting("quick", False)
    rel = relief.of(s, rules)
    w = s["size"][0]
    drop = lambda b: max(abs(rel.ground[b["pos"][1] * w + b["pos"][0]] - rel.ground[(b["pos"][1] + dy) * w + b["pos"][0] + dx]) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
    town = {"data": data, "world": name.lower(), "center": list(s["center"]), "yard": engine._graveyard(dict(s), rules), "made": {k: dict(id=b["id"], kind=b["kind"], pos=b["pos"]) for k, b in made.items()}, "wall": n, "kids": [k for k in ids[8:]], "homes": dict(zip(ids, homes)),
            "trades": {who: work for work, who in engine.trades(s, rules).items()}, "steepest": max(drop(b) for b in made.values()) / 10, "day": t // D + 1,
            "walled": sum(len(q["tiles"]) for q in plan["parts"][: n * 2 // 3 + 1]) if plan else 0, "crossing": crossing, "ids": ids}
    rec.close()
    return town


noon, night = prepare("Ashcombe", 12 * 60), prepare("Duskcombe", 23 * 60 + 30)
M = noon["made"]
print(f"prepared: Ashcombe at noon on day {noon['day']} ({len(M)} buildings, the wall in {noon['wall']} parts, the steepest site falls {noon['steepest']} m to the tile beside it), and the same town at night as Duskcombe", flush=True)
fake = FakeTiiny(running=())
cfg = fake.config(out)
def serve(town):
    srv = subprocess.Popen([sys.executable, "-B", f"{ROOT}/tiiny_people.py", "--world", town["world"], "--port", str(PORT), "--data", town["data"], "--tiiny-config", cfg, "--no-browser"],
                           stdout=open(f"{out}/server-{town['world'].replace(' ', '-')}.log", "w"), stderr=subprocess.STDOUT)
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
        ready = lambda on=None: until(lambda: W("w.shown.scene && w.shown.scene.triangles && w.shown.built && Object.keys(w.shown.built).length ? w.shown.scene : null", on), 90)
        def look(key, z=1.6, ms=3500, on=None):
            W(f"(w.lookAt({{building: {json.dumps(M[key]['id'])}}}, {z}), 1)", on); (on or pg).wait_for_timeout(ms)
            (on or pg).keyboard.press("Escape")
        def pixel(key, up, on=None):                                 # the colour of the picture where a point of a building lies: [r, g, b]
            return W(f"(([x, y]) => {{ const c = w.canvas(), r = c.getBoundingClientRect(), k = c.width / r.width; return [...c.getContext('2d').getImageData(Math.round((x - r.left) * k), Math.round((y - r.top) * k), 1, 1).data].slice(0, 3); }})(w.toScreen({M[key]['pos'][0]}, {M[key]['pos'][1]}, {up}))", on)

        # ---- Ashcombe at noon
        pg = page({"width": 1280, "height": 800})
        scene = ready()
        pg.keyboard.press("Escape"); pg.wait_for_timeout(800)
        there = get("/api/frame")
        B = W("w.shown.built")
        stands = [b for b in there["buildings"] if b["kind"] != "field"]
        check("the page draws the town: every building and every field of the world", scene and scene["buildings"] == len(stands) and scene["fields"] == len(there["buildings"]) - len(stands) and len(B) == len(there["buildings"]), scene)
        tall = lambda key: B[M[key]["id"]]["tall"]
        runs = W("w.runs()")
        print("this browser draws", "without a graphics card: the lighter picture" if runs["light"] else "with a graphics card", "|", runs, flush=True)
        pg.screenshot(path=f"{out}/1-town.png")
        check("each kind has its own shape: the lighthouse over the mill, the mill over the tavern, the tavern over a house, a house over the well, the well over a bench",
              tall("lamp") > tall("mill") > tall("tavern") > tall("timber") > tall("well") > tall("bench") > 0.5, {k: tall(k) for k in ("lamp", "mill", "tavern", "timber", "well", "bench")})
        check("a house in its three kinds: of timber; of brick, with a chimney that smokes; of two floors", tall("two") > tall("brick") + 1.5 and tall("brick") > tall("timber") and B[M["brick"]["id"]]["smoke"] >= 1, {k: B[M[k]["id"]] for k in ("timber", "brick", "two")})
        check("a site is marked out while it waits for what it needs; scaffolded while its walls go up; nearly as high as it will be under its rafters",
              tall("marked") < 2.2 and not B[M["marked"]["id"]]["scaffold"] and B[M["rising"]["id"]]["scaffold"] and tall("marked") < tall("rising") < tall("timber") - 1 and B[M["roofing"]["id"]]["scaffold"] and tall("roofing") > tall("rising") + 0.8,
              {k: B[M[k]["id"]] for k in ("marked", "rising", "roofing")})
        check("a house that is being raised stands in its scaffold, its walls higher than one floor, its roof off", B[M["raised"]["id"]]["scaffold"] and 3.7 < tall("raised") < tall("two") - 1, (B[M["raised"]["id"]], tall("two")))
        check("the great works in their stages: the school's first walls, the lighthouse rising in its scaffold, the mill with its sails turning",
              tall("school") < 2 and B[M["light"]["id"]]["scaffold"] and tall("lamp") > tall("light") > 10 and B[M["mill"]["id"]]["moves"] == "sails" and scene["moving"] >= 2, {k: B[M[k]["id"]] for k in ("school", "light", "lamp", "mill")})
        walled = [k for k in ("timber", "brick", "two", "shelter", "shelter2", "workshop", "weaver", "smithy", "healer", "tavern", "store") if k in M]
        cx, cy = noon["center"]
        def faces(key):
            x, y = M[key]["pos"]; dx, dy = cx - x, cy - y
            want = 0 if abs(dx) < 0.5 and abs(dy) < 0.5 else (math.pi / 2 if dx > 0 else -math.pi / 2) if abs(dx) > abs(dy) else 0 if dy > 0 else math.pi
            return abs(B[M[key]["id"]]["turn"] - want) < 0.02
        check("every door looks towards the middle of the town", all(faces(k) for k in walled), {k: (M[k]["pos"], B[M[k]["id"]]["turn"]) for k in walled})
        foot = {k: B[M[k]["id"]]["footing"] for k in walled}
        check("each stands on a footing of stone that takes up the slope under it", all(v >= 0.24 for v in foot.values()) and max(foot.values()) > 0.35 and scene["footings"] >= 1, (foot, noon["steepest"]))
        wear = W("w.shown.wear"); kinds = {x for v in wear.values() for x in v}
        check("the years show: damp at the foot of the walls, moss on the old roofs, a sign where a trade has worked a while", {"damp", "roof moss", "sign"} <= kinds and "sign" in wear.get(M["workshop"]["id"], []) and M["marked"]["id"] not in wear, wear)
        patina = W("w.shown.patina"); things = [x for v in patina.values() for x in v]
        homes = {M[k]["id"] for k in ("timber", "brick", "two", "shelter", "shelter2")}
        kind_of = {b["id"]: b["kind"] for b in there["buildings"]}
        told = {b["id"]: b.get("trade") or "" for b in there["bots"]}
        signs = {hid: [x for x in got if x in ("wood", "stone", "build", "farm", "fish", "weave", "smith", "herd", "heal")] for hid, got in patina.items()}
        check("things gather round the homes: a woodpile, a bench; and what a trade leaves at the door of whoever is known for it",
              "woodpile" in things and "bench" in things and all(kind_of[h] in ("shelter", "house") for h in patina) and any(signs.values()) and all(set(v) <= {told[k] for k, h in noon["homes"].items() if h == hid} for hid, v in signs.items()), (patina, told))
        check("the town's customs show: every door in one colour, a lantern at every door, flowers at the windows, the flag", there.get("laws") == {"doors": "blue", "lanterns": 1, "flowers": 1, "flag": "red"} and scene["lanterns"] >= 5, (there.get("laws"), scene))
        check("the wall stands in its parts, and one is rising: every tile of them is in the picture", noon["wall"] > 3 and scene["wall"] == noon["walled"], (scene["wall"], noon["walled"], noon["wall"]))
        # the wall as a chain of tiles: where the one before and the one after lie round a corner, its halves meet at a post
        whole = get("/api/frame?nodes=1")
        chain = [(tuple(q), i) for i, part in enumerate(whole["wall"]["parts"]) for q in part["tiles"]]
        up = {i for i, part in enumerate(whole["wall"]["parts"]) if part["done"]} | {q[0] for q in whole.get("walling") or []}
        step = lambda a, c: (c[0] - a[0], c[1] - a[1]) if abs(c[0] - a[0]) + abs(c[1] - a[1]) == 1 else None
        bends = sum(1 for n, (q, i) in enumerate(chain) if i in up and step(chain[n - 1][0], q) and step(q, chain[(n + 1) % len(chain)][0]) and step(chain[n - 1][0], q) != step(q, chain[(n + 1) % len(chain)][0]))
        check("the wall runs from tile to tile, whichever way it turns: at each corner its two halves meet at a post", scene["corners"] == bends and bends >= 2, (scene["corners"], bends))
        X = noon["crossing"]
        folk3 = W("w.shown.folk")
        check("a paved way crosses the water on slabs of stone, on piers, and whoever stands there stands on them", bool(X["paved"]) and scene["fords"] >= 1 and folk3[noon["ids"][5]]["deck"] is True, (X, scene["fords"], folk3.get(noon["ids"][5])))
        check("a trodden way crosses on stepping stones", not X["trod"] or scene["stones"] >= 2, (X["trod"], scene["stones"]))
        check("whoever is on the bridge walks on its planks, not through the water under them", not X["bridge"] or folk3[noon["ids"][4]]["deck"] is True, (X["bridge"], folk3.get(noon["ids"][4])))
        check("what the town keeps lies by its fire: an old thing on a stone, and the star that fell", scene["left"] == 2 and len((there.get("tales") or {}).get("treasures") or []) == 2, (scene["left"], there.get("tales")))
        check("the bridge lies over the water, plank by plank", "bridge" not in M or scene["decks"] == len(next(b for b in there["buildings"] if b["kind"] == "bridge")["span"]), scene)
        check("smoke rises: from the brick houses' chimneys, the workshops, the kiln, the mill's oven, and from what burns", scene["smoke"] >= 6 and scene["puffs"] >= 30 and W("w.shown.fires") == [M["burning"]["id"]] and scene["fires"] >= 3, scene)
        look("two", 2.4); pg.screenshot(path=f"{out}/2-house.png")
        look("mill", 1.9); pg.screenshot(path=f"{out}/3-mill.png")
        look("rising", 2.2); pg.screenshot(path=f"{out}/4-site.png")
        look("burning", 2.0); pg.screenshot(path=f"{out}/5-fire.png")
        look("lamp", 1.4); pg.screenshot(path=f"{out}/6-lighthouse.png")
        # a click on a building, up on its wall
        W(f"(w.lookAt({{building: {json.dumps(M['tavern']['id'])}}}, 1.6), 1)"); pg.wait_for_timeout(4500)
        pg.keyboard.press("Escape"); pg.wait_for_timeout(300)
        sx, sy = W(f"w.toScreen({M['tavern']['pos'][0]}, {M['tavern']['pos'][1]}, {tall('tavern') * 0.45})")
        pg.mouse.click(sx, sy); pg.wait_for_timeout(1500)
        card = pg.locator(".card.left").inner_text() if pg.locator(".card.left").count() else ""
        check("a click on a building, up on its wall, opens its card", "tavern" in card.lower(), card[:200])
        # (0.9) its picture is the building itself, as it stands there: drawn by the land's own picture, from its door's side
        pic = until(lambda: (lambda q: q if q and q["drawn"] else None)(pg.evaluate("""(() => { const c = document.querySelector('.card.left canvas.place-pic'); if (!c) return null; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, seen = new Set(); let n = 0; for (let i = 0; i < d.length; i += 404) { seen.add((d[i] >> 3) * 1024 + (d[i + 1] >> 3) * 32 + (d[i + 2] >> 3)); n += d[i + 3] > 0; } return {drawn: Number(c.dataset.drawn || 0), tones: seen.size, filled: n / Math.ceil(d.length / 404), label: c.getAttribute('aria-label')}; })()""")), 20)
        check("its card shows it in 3D, as it looks now", pic and pic["tones"] > 40 and pic["filled"] > 0.98 and "as it looks now" in pic["label"], pic)
        pg.screenshot(path=f"{out}/7-card.png")
        pg.keyboard.press("Escape"); pg.wait_for_timeout(300)
        pg.close()
        # under snow
        wi = page({"width": 1280, "height": 800}, "?season=winter&snow=0.9")
        ready(wi); wi.keyboard.press("Escape"); wi.wait_for_timeout(1500)
        look("two", 2.6, 4500, wi)
        roofs = [pixel("two", tall("two") - down, wi) for down in (1.1, 1.35, 1.6)]       # (three points under the ridge, all on the roof: one may lie on its slope away from the sun)
        roof, wall_ = max(roofs, key=lambda c: min(c) if c else -1), pixel("two", 1.6, wi)
        wp = W("w.shown.patina", wi); wthings = [x for v in wp.values() for x in v]
        kid_homes = {noon["homes"][k] for k in noon["kids"]}
        check("under snow the roofs are white", roof and min(roof) > 170 and (not wall_ or min(roof) > min(wall_) + 25), (roof, wall_))
        check("in winter: no flowers at the windows; a snowman where a child lives, and nowhere else", "flowers" not in wthings and kid_homes and all(("snowman" in wp.get(h, [])) == (h in kid_homes) for h in homes), (wp, kid_homes))
        wi.screenshot(path=f"{out}/8-winter.png")
        wi.close()
        # the full picture
        hi = page({"width": 1280, "height": 800}, "?quality=high")
        full = ready(hi); hi.keyboard.press("Escape"); hi.wait_for_timeout(2500)
        check("the full picture shows the same town", full and not full["light"] and full["buildings"] == scene["buildings"] and full["wall"] == scene["wall"], full)
        look("two", 2.4, 4000, hi); hi.screenshot(path=f"{out}/9-full.png")
        gx, gy = noon["yard"]                                       # twenty dead: the world has fifteen spots for them, so five spots have two
        W(f"(w.setWays([], -7, null, Array.from({{length: 20}}, (_, i) => [{gx} - 2 + i % 5, {gy} - 1 + Math.floor(i / 5) % 3, 'dead' + i, 'Dead ' + i, i * 18])), w.lookAt({{pos: [{gx}, {gy}]}}, 1.6, false))", hi)
        hi.wait_for_timeout(5000)
        yard = W("w.theGraves().map(g => [g[0], g[1], g[2]])", hi)
        near = min(math.dist(a[:2], b[:2]) for i, a in enumerate(yard) for b in yard[:i]) * 8 if len(yard) > 1 else 0
        spots = W("w.theGraves().map(g => { const p = w.toScreen(g[0], g[1], 0.4), e = document.elementFromPoint(p[0], p[1]); return [p[0], p[1], !!e && e.tagName === 'CANVAS']; })", hi)
        open_ = [i for i, q in enumerate(spots) if q[2]]            # (those that no panel of the page covers)
        first = next((i for i in range(5) if i in open_ and i + 15 in open_), None)      # (this one and the fifteenth after it stand on one spot)
        ask, named = [] if first is None else [first, first + 15, next(i for i in open_ if 5 <= i < 15)], []
        for i in ask:
            hi.mouse.move(spots[i][0], spots[i][1]); until(lambda: W("w.shown.over", hi) == f"grave:dead{i}", 20); named.append(W("w.shown.over", hi))
        check("each of the dead has a stone of their own: twenty on the graveyard's fifteen spots, none in another, and each says whose it is", len(yard) == 20 and near > 2 and len(ask) == 3 and named == [f"grave:dead{i}" for i in ask] and W("w.shown.scene.graves", hi) == 20, (len(yard), round(near, 2), ask, named, [[round(v) for v in q[:2]] + q[2:] for q in spots]))
        pulled = hi.evaluate("""Promise.all(['buildings', 'land', 'terrain', 'kit'].map(m => import(`/static/js/3d/${m}.js`)).concat(import('/static/js/util.js'))).then(([b, l, t, {air}, {A}]) => {
          const kept = [air.noise.value, air.bumps.value], land = l.makeLand(A.W), out = [true, false].map(low => {
            const B = b.makeBuildings(land, A.W, {low}), G = t.makeTerrain(land, A.W, {low}); let upright = 0, meshes = 0;
            B.sync(A.cur, {t: A.cur.t, laws: A.cur.laws, season: 'summer', parts: {summer: 1}, snow: 0, lit: {}, dark: 0, time: 1, wind: 0, pop: () => 1, open: null, eye: [0, 0, 0], cold: false});
            B.group.traverse(o => { if (!o.isMesh) return; meshes++; const m = o.material, q = o.geometry.attributes.position, ix = o.geometry.index; if (!m.polygonOffset || m.polygonOffsetFactor >= 0) return;
              const at = i => { const k = ix ? ix.getX(i) : i; return [q.getX(k), q.getY(k), q.getZ(k)]; };
              for (let i = 0; i + 2 < (ix || q).count; i += 3) { const [a, c, d] = [at(i), at(i + 1), at(i + 2)], u = c.map((v, n) => v - a[n]), v = d.map((w, n) => w - a[n]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
                if (Math.abs(n[1]) < 0.3 * Math.hypot(...n) && Math.max(a[1], c[1], d[1]) - Math.min(a[1], c[1], d[1]) > 0.3) upright++; } });
            const land_ = G.group.children.find(m => m.name === 'land').material, at = {x: A.cur.buildings[0].x, y: A.cur.buildings[0].y}, seen = name => B.group.children.find(m => m.name === name);
            B.feastOf(at, 0); const day = seen('halo').visible; B.feastOf(at, 1); const night = seen('halo').visible, paper = seen('lanterns').geometry.attributes, one = paper.position.count / 24, lit = [];
            for (let i = 0; i < one; i++) lit.push([paper.position.getY(i), paper.color.getX(i) + paper.color.getY(i) + paper.color.getZ(i)]);
            lit.sort((a, b) => a[0] - b[0]); const mid = Math.max(...lit.map(q => q[1])), feast = [B.counts.garland, B.strung().length, day, night, lit[0][1] / mid, lit[one - 1][1] / mid]; B.feastOf(null, 1); feast.push(!seen('halo') && B.strung().length === 0);
            const r = [meshes, upright, land_.polygonOffset ? land_.polygonOffsetFactor : 0, feast]; G.dispose(); return r; });
          [air.noise.value, air.bumps.value] = kept; return out; })""")
        check("what is built is drawn where it stands and not a hair nearer (its thin edges would come through the wall before them): it is the ground that gives way (0.9.1)", all(meshes > 40 and upright == 0 and ground > 0 for meshes, upright, ground, feast in pulled), pulled)
        check("a feast's lanterns are paper with a light in it: twenty-four, dark above and below, after dark with a glow round each; when the feast is over they are gone (0.9.1)", all(n == 24 and strings == 8 and not day and night and low < 0.4 and high < 0.4 and gone for n, strings, day, night, low, high, gone in (r[3] for r in pulled)), pulled)
        hi.screenshot(path=f"{out}/9-graves.png")
        hi.close()
        # a phone
        ph = page({"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        got = ready(ph); ph.keyboard.press("Escape"); ph.wait_for_timeout(1500)
        check("on a phone: the town is drawn, and nothing sticks out sideways", got and got["buildings"] == scene["buildings"] and ph.evaluate("document.documentElement.scrollWidth") <= 391, got)
        ph.screenshot(path=f"{out}/10-phone.png")
        ph.close()
        stop(srv)

        # ---- the same town at night
        srv = serve(night)
        M = night["made"]
        pg = page({"width": 1280, "height": 800})
        nscene = ready(); pg.keyboard.press("Escape"); pg.wait_for_timeout(1500)
        light = W("w.shown.light")
        nB = W("w.shown.built")
        lit = W("w.shown.lit")
        check("at night the windows of whoever is up are lit", light and light["dark"] == 1 and nscene["lit"] >= 3 and len(lit) >= 3, (light, nscene, lit))
        check("the lanterns burn at the doors; the tavern's and the hut's windows are lit of themselves", W("w.shown.lanterns") >= 5 and nscene["lanterns"] >= 5 and nscene["lit"] > len([i for i in lit if i in nB]) - 1, (W("w.shown.lanterns"), nscene))
        check("the lighthouse's beams go round", nB[M["lamp"]["id"]]["moves"] == "beam" and nB[M["light"]["id"]]["moves"] == "", (nB[M["lamp"]["id"]], nB[M["light"]["id"]]))
        look("tavern", 1.8); pg.screenshot(path=f"{out}/11-night.png")
        look("lamp", 1.2); pg.screenshot(path=f"{out}/12-beams.png")
        pg.close()
        check("no errors on the page", not errors, errors[:4])
        names = {r["body"].get("app_id") for r in fake.requests if isinstance(r.get("body"), dict) and "app_id" in r["body"]}
        check("no other name than “Tiiny People 3D” reached the device", names <= {"Tiiny People 3D"}, names)
        br.close()
finally:
    stop(srv)
    fake.close()
print(f"{sum(checks)} of {len(checks)} checks passed")
