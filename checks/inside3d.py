"""Inside the houses (0.5), in a browser with stand-in minds: a prepared town at night and the same town by day.

Hearthby at night: a family of three sleeps in its house of two floors, a child in a shelter. The house's card offers
"Look inside": the roof fades away, the walls in the way come down to the knee, and the room with the beds shows,
the family in them under their blankets, a sign of sleep over each head. Downstairs the hearth burns and lights the
room. "Close it up" brings the roof back, and the family is out of sight again. Coming close with the camera opens the
building one has come to (the shelter, its child in a bed). Every kind of building that has a room opens, and has
places in it for people; and for whoever walks in no doorway is barred. The same town at noon (Benchby): the smith works at the forge, inside the smithy; the weaver
sits at the loom. The full picture shows the same; on a phone the card fits. No errors on the page; only the name
"Tiiny People 3D" reaches the device. Pictures of all of it are left in OUT. About five minutes without a graphics
card. usage: inside3d.py OUT"""
import json, os, subprocess, sys, time, urllib.request, shutil
ROOT = os.environ.get("TIINY_PEOPLE_ROOT", os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, ROOT)
sys.dont_write_bytecode = True
from tests.fake_tiiny import FakeTiiny
from town import engine, host, minds, record, runner
from playwright.sync_api import sync_playwright

out = sys.argv[1]; PORT = 18936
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
# every kind of building with a room, at each of its three sizes, built as for whoever walks in: how much of the room stands in its doorway
DOORWAYS = """async () => {
  const S = await import('/static/js/3d/structures.js'), R = await import('/static/js/3d/rooms.js'), {THREE} = await import('/static/js/3d/kit.js'), out = {}, box = new THREE.Box3(), way = new THREE.Box3(), v = (x, y, z) => new THREE.Vector3(x, y, z);
  for (const kind of R.ROOMY) for (let level = 1; level <= 3; level++) {
    const [a, c] = S.SIZE[kind] || [2.3, 2.6], [side, u, w] = R.doorOf(kind), front = side === 's', e = {n: 3, k: 1, G: level, laws: {}, ground: () => 0, open: {cut: {s: false, n: false, e: false, w: false}, storey: 0, walk: true}}, K = S.kit(e);
    K.lv.base = 0; K.lv.ceil = 2.6; K.doors.push({side, a, c, u, w, h: 2.0});
    R.furnish(K, {id: 'x', kind, level, done: true, hue: 30, x: 0, y: 0, goods: {food: 20, wood: 20}}, e, a, c); K.finish();
    const x = front ? u : a - S.TH, z = front ? c - S.TH : u, wide = w / 2 - 0.08;      // (from the sill to over a head, a hand to both sides of the wall's inner face)
    way.set(v(front ? x - wide : x - 0.1, 0.3, front ? z - 0.1 : z - wide), v(front ? x + wide : x + 0.1, 1.8, front ? z + 0.1 : z + wide));
    out[kind + ' ' + level] = K.inner.filter(([g, m]) => { g.computeBoundingBox(); box.copy(g.boundingBox); if (m) box.applyMatrix4(m); return box.intersectsBox(way); }).length;
  }
  return out;
}"""
ROOMY = ("house", "shelter", "store", "workshop", "weaver", "smithy", "healer", "tavern", "lodge", "hut", "mill", "school")


def prepare(name, minute):
    """A town of ten on a valley land, founded by stand-in minds and then set up: every kind of building with a room,
    a family at home in its house of two floors, a child in a shelter, a smith at the forge, a weaver at the loom."""
    data = f"{out}/{name.lower()}"
    shutil.rmtree(data, ignore_errors=True); os.makedirs(data)
    rules = host.rules_for({"map": {"shape": "valley", "size": 48}, "seed": 29, "bots": 10, "season": "summer", "weather": "none", "wolves": "none"})
    rec, s = record.Record.create(f"{data}/{name.lower()}.db", 29, rules, name)
    town = runner.Town(rec, s, minds.Scripted(29))
    while s.get("arriving") or s["tick"] < 400:                   # the founders walk to the place they choose
        town.turn()
    D, sd = rules["day"], rules.get("season_days", 7)
    t = s["tick"] = next(d for d in range(40, 400) if engine.clock(dict(s, tick=d * D + minute), rules)["season"] == "summer" and d % sd >= 3) * D + minute
    s["age"] = 2
    ids = sorted(s["bots"], key=lambda k: int(k[1:]))
    made = {}
    def stand(key, kind, **more):
        pos = engine._site_for(s, rules, kind)
        if not pos:
            return None
        hid = f"h{s['next']}"; s["next"] += 1
        b = s["buildings"][hid] = dict({"id": hid, "kind": kind, "pos": list(pos), "done": True, "progress": 9999.0, "by": ids[0], "since": t - 20 * D, "name": "", "touched": t - 20 * D}, **more)
        engine._memo.clear()
        made[key] = b
        return b
    stand("fire", "meeting_place")
    stand("store", "store", goods={"food": 160, "wood": 60, "stone": 40, "reeds": 20, "clay": 20, "ore": 10, "cloth": 12, "bricks": 30})
    stand("shelter", "shelter"); stand("timber", "house", owners=[ids[0]], level=1); stand("brick", "house", owners=[ids[1]], level=2)
    stand("two", "house", owners=[ids[2], ids[3]], level=3)
    for kind in ("workshop", "weaver", "smithy", "healer", "tavern", "lodge", "hut"):
        stand(kind, kind)
    stand("mill", "mill", level=3); stand("school", "school", level=3)
    homes = {ids[2]: made["two"], ids[3]: made["two"], ids[8]: made["two"], ids[9]: made["shelter"]}
    for i, k in enumerate(ids):
        b = s["bots"][k]
        b.update(hunger=8.0, energy=90.0, pack={"food": 4}, home=(homes.get(k) or made["timber"])["id"], born=t - (300 if i < 8 else 3) * D,
                 task={"kind": "idle", "arg": "", "path": [], "left": 900, "wait": 0})
    night = minute >= 22 * 60
    for k, h in homes.items():                                     # asleep in their beds: the family, and a child in the shelter
        if night:
            s["bots"][k].update(pos=list(h["pos"]), energy=40.0, task={"kind": "rest", "arg": "", "path": [], "left": 10 ** 6, "wait": 0, "reflex": True})
    workers = {}
    if not night:                                                  # at work: a smith at the forge, a weaver at the loom
        for k, key, what in ((ids[4], "smithy", "iron"), (ids[5], "weaver", "cloth")):
            s["bots"][k].update(pos=list(made[key]["pos"]), task={"kind": "make", "arg": what, "path": [], "left": 10 ** 6, "wait": 0, "at": made[key]["id"]})
            workers[key] = k
    with rec.lock:
        rec.db.execute("INSERT OR REPLACE INTO meta VALUES ('first', ?)", (str(t),))
        rec.db.execute("INSERT OR REPLACE INTO meta VALUES ('last', ?)", (str(t),))
    rec._snapshot(s)
    rec.set_setting("minds", "stand-in"); rec.set_setting("pace", 1.0); rec.set_setting("quick", False)
    town = {"data": data, "world": name.lower(), "made": {k: dict(id=b["id"], kind=b["kind"], pos=b["pos"], level=b.get("level", 1)) for k, b in made.items()},
            "family": [ids[2], ids[3], ids[8]], "child": ids[9], "workers": workers, "day": t // D + 1}
    rec.close()
    return town


night, noon = prepare("Hearthby", 23 * 60 + 30), prepare("Benchby", 12 * 60)
M = night["made"]
print(f"prepared: Hearthby at night on day {night['day']} ({len(M)} buildings: {sorted(set(b['kind'] for b in M.values()))}), and the same town at noon as Benchby", flush=True)
fake = FakeTiiny(running=())
cfg = fake.config(out)
def serve(town):
    srv = subprocess.Popen([sys.executable, "-B", f"{ROOT}/tiiny_people.py", "--world", town["world"], "--port", str(PORT), "--data", town["data"], "--tiiny-config", cfg, "--no-browser"],
                           stdout=open(f"{out}/server-{town['world']}.log", "w"), stderr=subprocess.STDOUT)
    until(lambda: get("/api/world"), 30)
    post("/api/pace", {"hold": True})                                  # (the world waits while it is looked into)
    return srv
def stop(srv):
    srv.terminate()
    try:
        srv.wait(timeout=15)
    except Exception:
        srv.kill()

srv = serve(night)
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
        buttons = lambda on=None: (on or pg).evaluate("[...document.querySelectorAll('.card.left button')].map(b => b.textContent.trim())")
        press = lambda text, on=None: (on or pg).evaluate(f"(() => {{ const b = [...document.querySelectorAll('.card.left button')].find(b => b.textContent.trim() === {json.dumps(text)}); if (b) b.click(); return !!b; }})()")
        inside = lambda on=None: W("w.shown.inside", on)
        opened = lambda hid, by=None, on=None: until(lambda: (lambda x: x if x and x["id"] == hid and x["open"] >= 0.95 and x["spots"] and (not by or x["by"] == by) else None)(inside(on)), 15)

        # ---- Hearthby at night
        pg = page({"width": 1280, "height": 800})
        ready(); pg.keyboard.press("Escape"); pg.wait_for_timeout(800)
        two, fam = M["two"]["id"], night["family"]
        check("by night the family sleeps at home, out of sight, a sign of sleep over its roof", until(lambda: all(k in W("w.shown.indoors") for k in fam), 15), W("w.shown.indoors"))
        W(f"(u.bus.emit('pick', {{building: {json.dumps(two)}}}), 1)"); pg.wait_for_timeout(1500)
        check("the card of a house offers to look inside it", "Look inside" in buttons(), buttons())
        press("Look inside")
        x = opened(two)
        check("looked into, the roof fades away and the room shows: upstairs, where the beds are, while they sleep", x and x["storey"] == 1 and x["by"] == "card", inside())
        pg.wait_for_timeout(1200)
        x = inside() or {}
        check("the family lies in its beds", all(x.get("people", {}).get(k) == "bed" for k in fam) and all(W(f"w.shown.folk[{json.dumps(k)}] && w.shown.folk[{json.dumps(k)}].pose") == "lie" for k in fam), (x, {k: W(f"w.shown.folk[{json.dumps(k)}]") for k in fam}))
        check("a sign of sleep over each head, no longer over the roof", all(W("w.shown.signs")[k] == "zzz" for k in fam) and not any(k in W("w.shown.indoors") for k in fam), (W("w.shown.signs"), W("w.shown.indoors")))
        check("the card now offers to close it up, and to go downstairs", "Close it up" in buttons() and ("Downstairs" in buttons() or "Upstairs" in buttons()), buttons())
        pg.screenshot(path=f"{out}/1-upstairs.png")
        W("(w.upstairs(false), 1)"); pg.wait_for_timeout(2500)
        x = until(lambda: (lambda y: y if y and y["storey"] == 0 and y["open"] >= 0.95 else None)(inside()), 15) or inside()
        check("downstairs the hearth burns and lights the room at night", x and x.get("storey") == 0 and W("w.shown.scene.hearth") > 0, (x, W("w.shown.scene.hearth")))
        check("and the family, asleep upstairs, is out of sight", until(lambda: all(k in W("w.shown.indoors") for k in fam), 15), W("w.shown.indoors"))
        pg.screenshot(path=f"{out}/2-downstairs.png")
        press("Close it up")
        closed = until(lambda: (lambda y: True if not y or y["open"] == 0 else None)(inside()), 10)
        pg.wait_for_timeout(800)
        check("closed up, the roof comes back, and the family is out of sight again", closed and until(lambda: all(k in W("w.shown.indoors") for k in fam) and W("w.shown.scene.open") == 0, 15), (inside(), W("w.shown.scene.open")))
        pg.keyboard.press("Escape"); pg.wait_for_timeout(600)
        sh = M["shelter"]
        W(f"(w.flyTo({sh['pos'][0]}, {sh['pos'][1]}), w.zoomTo(7), 1)")
        x = opened(sh["id"], "near")
        pg.wait_for_timeout(1500)
        check("coming close with the camera opens the building one has come to, and its child sleeps in a bed", x and (inside() or {}).get("people", {}).get(night["child"]) == "bed", inside())
        pg.screenshot(path=f"{out}/3-near.png")
        W("(w.zoomTo(2), 1)")
        check("going away closes it again", until(lambda: (lambda y: True if not y else None)(inside()), 12), inside())
        kinds = {}
        for key, b in sorted(M.items()):
            if b["kind"] not in ROOMY:
                continue
            W(f"(w.lookInside({json.dumps(b['id'])}), 1)")
            y = opened(b["id"], "card")
            kinds[key] = (y or {}).get("spots", 0)
            pg.screenshot(path=f"{out}/4-{key}.png")
        check("every kind of building with a room opens, and has places in it for people", kinds and all(n > 0 for n in kinds.values()) and {M[k]["kind"] for k in kinds} >= set(ROOMY), kinds)
        barred = pg.evaluate(DOORWAYS)
        check("for whoever walks in every doorway is free: nothing of the room stands across it, at any size", len(barred) == 3 * len(ROOMY) and not any(barred.values()), {k: n for k, n in barred.items() if n} or len(barred))
        W("(w.lookInside(null, false), 1)")
        pg.close()

        # ---- on a phone: the card with its buttons fits
        ph = page({"width": 390, "height": 844}, is_mobile=True, has_touch=True)
        ready(ph); ph.keyboard.press("Escape"); ph.wait_for_timeout(600)
        W(f"(u.bus.emit('pick', {{building: {json.dumps(two)}}}), 1)", ph); ph.wait_for_timeout(1500)
        press("Look inside", ph)
        x = opened(two, None, ph)
        fits = ph.evaluate("(() => { const c = document.querySelector('.card.left'); if (!c) return false; const r = c.getBoundingClientRect(); return r.left >= -1 && r.right <= innerWidth + 1 && [...c.querySelectorAll('button')].every(b => b.getBoundingClientRect().right <= innerWidth + 1); })()")
        check("on a phone the card fits, with its buttons, and the house opens", fits and x, (fits, inside(ph)))
        ph.screenshot(path=f"{out}/5-phone.png")
        ph.close()
        # ---- the full picture
        hi = page({"width": 1280, "height": 800}, "?quality=high")
        ready(hi); hi.keyboard.press("Escape"); hi.wait_for_timeout(800)
        W(f"(w.lookInside({json.dumps(two)}), 1)", hi)
        x = opened(two, "card", hi)
        hi.wait_for_timeout(1500)
        check("the full picture shows the same room", x and not W("w.shown.scene.light", hi) and all((inside(hi) or {}).get("people", {}).get(k) == "bed" for k in fam), (inside(hi), W("w.shown.scene.light", hi)))
        hi.screenshot(path=f"{out}/6-full.png")
        hi.close()
        br.close()
finally:
    stop(srv)

srv = serve(noon)
try:
    with sync_playwright() as p:
        br = p.chromium.launch(executable_path=os.environ.get("TIINY_PEOPLE_BROWSER") or "/usr/lib64/chromium-browser/headless_shell", args=["--no-sandbox"])
        pg = br.new_page(viewport={"width": 1280, "height": 800})
        pg.on("pageerror", lambda e: errors.append(str(e)))
        pg.on("console", lambda m: errors.append("console: " + m.text) if m.type == "error" else None)
        pg.goto(f"http://127.0.0.1:{PORT}/")
        ready(); pg.keyboard.press("Escape"); pg.wait_for_timeout(800)
        N = noon["made"]
        smith, weaver = noon["workers"]["smithy"], noon["workers"]["weaver"]
        W(f"(w.lookInside({json.dumps(N['smithy']['id'])}), 1)")
        x = opened(N["smithy"]["id"]); pg.wait_for_timeout(1500)
        check("by day the smith works at the forge, inside the smithy, hammer in hand", (inside() or {}).get("people", {}).get(smith) == "work" and W("w.shown.tools")[smith] == "hammer", (inside(), W("w.shown.tools")))
        pg.screenshot(path=f"{out}/7-smithy.png")
        W(f"(w.lookInside({json.dumps(N['weaver']['id'])}), 1)")
        x = opened(N["weaver"]["id"]); pg.wait_for_timeout(1500)
        check("the weaver sits at the loom", (inside() or {}).get("people", {}).get(weaver) == "work" and W(f"w.shown.folk[{json.dumps(weaver)}].pose") == "seat", (inside(), W(f"w.shown.folk[{json.dumps(weaver)}]")))
        pg.screenshot(path=f"{out}/8-weaver.png")
        check("no errors on the page", not errors, errors[:5])
        br.close()
finally:
    stop(srv)

names = {r["body"].get("app_id") for r in fake.requests if isinstance(r.get("body"), dict) and "app_id" in r["body"]}
check("no other name than “Tiiny People 3D” reached the device", names <= {"Tiiny People 3D"}, names)
fake.close()
print(f"{sum(checks)} of {len(checks)} checks passed", flush=True)
sys.exit(0 if all(checks) else 1)
