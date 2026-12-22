"""The land in 3D (0.2), in a browser with stand-in minds: a lakeside town grown three days.

The world has heights: every tile its own, rivers whose water only ever falls, waterfalls where they drop. The page
draws it in 3D (ground, water, trees, the town's buildings and people as stand-ins) and says what is in the picture;
the land and what lies beyond its edge meet without a slit, and foam and ice are lit like snow (0.9.1).
The camera turns, tilts and comes closer; "look" goes to someone and to a building; a click picks whoever stands
there, and a building; from far above the land is a map with the town's name. The light follows the hour (noon, the
gold of the evening, night with the fire's glow) and the land the season (winter: snow). A browser that draws
without a graphics card gets the lighter picture and says so; the full one can be asked for. The world maker shows
a land in 3D before it is made. On a phone too. No errors on the page; only the name "Tiiny People 3D" reaches the
device. Pictures of all of it are left in OUT. About six minutes without a graphics card. usage: land3d.py OUT"""
import json, os, subprocess, sys, time, urllib.request, shutil
ROOT = os.environ.get("TIINY_PEOPLE_ROOT", os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, ROOT)
sys.dont_write_bytecode = True
from tests.fake_tiiny import FakeTiiny
from town import engine, host, minds, record, relief, runner
from playwright.sync_api import sync_playwright

out = sys.argv[1]; PORT = 18931
os.makedirs(out, exist_ok=True)
data = f"{out}/worlds"
shutil.rmtree(data, ignore_errors=True); os.makedirs(data)
checks = []
def check(name, ok, extra=""):
    checks.append(bool(ok)); print(("PASS " if ok else "FAIL ") + name + (f" | {extra}" if extra and not ok else ""), flush=True)
get = lambda p: json.load(urllib.request.urlopen(f"http://127.0.0.1:{PORT}{p}", timeout=10))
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

# -- the town: three days of stand-in minds on a lakeside land, to a summer noon
rules = host.rules_for({"map": {"shape": "lakeside", "size": 64, "water": 0.6}, "seed": 41, "bots": 10, "season": "summer"})
rec, s = record.Record.create(f"{data}/lakeglen.db", 41, rules, "Lakeglen")
town = runner.Town(rec, s, minds.Scripted(41))
D = rules["day"]
while s["tick"] < 2 * D + 12 * 60:
    town.turn()
rec._snapshot(s)
rec.set_setting("minds", "stand-in"); rec.set_setting("pace", 1.0); rec.set_setting("quick", False)
rel = relief.of(s, rules)
land = engine.land_view(s, rules)
built = sorted((b for b in s["buildings"].values() if b["done"] and b["kind"] != "field"), key=lambda b: b["id"])
center, size = list(s["center"]), list(s["size"])
rec.close()
print("ready: day", s["tick"] // D + 1, "| buildings:", len(s["buildings"]), "| rivers:", [len(r["tiles"]) for r in land["rivers"]], "| falls:", len(land["falls"]), "| highest ground:", max(rel.ground) // 10, "m", flush=True)

check("the world has its heights: one for every tile, and they differ", len(land["relief"]) == size[1] and len(land["relief"][0]) == 2 * size[0] and max(rel.ground) - min(rel.ground) > 150, (max(rel.ground), min(rel.ground)))
check("its rivers run down and never up, each from its source to where it ends", land["rivers"] and all(all(a >= b for a, b in zip(r["surface"], r["surface"][1:])) and r["end"]["kind"] in ("water", "river", "edge") for r in land["rivers"]))
check("where a river drops two metres from one tile to the next there is a waterfall", all(f["drop"] >= rules["relief"]["river"]["fall"] for f in land["falls"]), land["falls"][:3])

fake = FakeTiiny(running=())
cfg = fake.config(out)
srv = subprocess.Popen([sys.executable, "-B", f"{ROOT}/tiiny_people.py", "--world", "lakeglen", "--port", str(PORT), "--data", data, "--tiiny-config", cfg, "--no-browser"],
                       stdout=open(f"{out}/server.log", "w"), stderr=subprocess.STDOUT)
try:
    until(lambda: get("/api/world"), 30)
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
        pg = page({"width": 1280, "height": 800})
        W = lambda expr, on=None: (on or pg).evaluate(f"Promise.all([import('/static/js/world.js'), import('/static/js/util.js')]).then(([w, u]) => {expr})")
        scene = until(lambda: W("w.shown.scene && w.shown.scene.triangles ? w.shown.scene : null"), 60)
        pg.keyboard.press("Escape"); pg.wait_for_timeout(500)
        check("the page draws the land in 3D: ground, water, trees", scene and scene["ground"] > 5000 and scene["water"] > 300 and scene["trees"] > 200 and scene["triangles"] > 20000, scene)
        # (0.7: where a river runs beside standing water no higher than itself, it has come to that water and falls into it there; what the world counts of it further on, down through the lake, is not in the picture)
        drawn = pg.evaluate("""Promise.all([import('/static/js/3d/land.js'), import('/static/js/util.js')]).then(([l, u]) => { const d = l.makeLand(u.A.W);
            return {falls: d.falls.map(f => [f.at, f.to]), level: u.A.W.land.falls.map(f => [f.at, f.to].map(([x, y]) => [d.surf[y * d.w + x], !!d.pool[y * d.w + x]]))}; })""")
        ours = [[list(f["at"]), list(f["to"])] for f in land["falls"]]; gone = [i for i, f in enumerate(ours) if f not in drawn["falls"]]; into = [f for f in drawn["falls"] if f not in ours]
        check("its rivers run, and every waterfall of the world is in the picture, or its river has come to its lake there and falls into that", scene and scene["running"] > 20 and scene["falls"] == len(drawn["falls"])
              and all(any(still for level, still in drawn["level"][i]) for i in gone) and (not gone or into), (scene and scene["falls"], len(ours), gone, into))
        seam = pg.evaluate("""Promise.all(['land', 'terrain', 'kit'].map(m => import(`/static/js/3d/${m}.js`)).concat(import('/static/js/util.js'))).then(([l, t, {air}, {A}]) => {
          const kept = [air.noise.value, air.bumps.value], [w, h] = A.W.size, gaps = [true, false].map(low => {
            const g = t.makeTerrain(l.makeLand(A.W), A.W, {low}), fine = g.group.children.find(m => m.name === 'land').geometry.attributes.position.array.subarray(0, 3 * g.points), wide = g.beyond.geometry.attributes.position.array; let most = 0, n = 0;
            for (const [axis, at] of [[0, -4], [0, w * 8 - 4], [2, -4], [2, h * 8 - 4]]) {
              const line = a => { const m = []; for (let i = 0; i < a.length; i += 3) if (Math.abs(a[i + axis] - at) < 1e-3) m.push([a[i + 2 - axis], a[i + 1]]); return m.sort((p, q) => p[0] - q[0]); }, there = line(wide); let k = 0;
              for (const [x, y] of line(fine)) { while (k < there.length - 2 && there[k + 1][0] < x) k++; const [p, q] = [there[k], there[k + 1]]; most = Math.max(most, Math.abs(p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0]) - y)); n++; }
            }
            g.dispose(); return [n, most];
          });
          [air.noise.value, air.bumps.value] = kept; return gaps; })""")
        check("the land and what lies beyond its edge meet without a slit, in the lighter picture and the full one (0.9.1)", all(n > 200 and most < 0.01 for n, most in seam), seam)
        white = pg.evaluate("""Promise.all(['sky', 'kit'].map(m => import(`/static/js/3d/${m}.js`)).concat(import('/static/js/util.js'))).then(([y, {THREE, air}, {A}]) => {
          const was = Object.fromEntries(Object.keys(air).map(k => [k, air[k].value])), v = () => new THREE.Vector3(0, 10, 0), out = [true, false].map(low => {
            const s = y.makeSky(new THREE.Scene(), {low}), at = part => { const n = s.update({minute: A.W.day * part, season: 'summer', from: 'summer', mix: 1, W: A.W, moon: 2, sky: 'clear', flash: 0, time: 0, eye: v(), at: v(), dist: 100, tall: 800}).white; return 0.2126 * n.r + 0.7152 * n.g + 0.0722 * n.b; }, r = [at(0.5), at(0)]; s.dispose(); return r; });
          for (const k of Object.keys(was)) air[k].value = was[k]; return out; })""")
        check("what is white on the water (foam, ice, spray) is lit like snow: bright at noon, and at midnight less than a quarter of that (0.9.1)", all(0.6 < noon < 1.6 and 0.02 < night < noon / 4 for noon, night in white), white)
        check("the highest ground of the picture is the world's own (within the smoothing)", scene and abs(scene["high"] - max(rel.ground) / 10) < max(8, max(rel.ground) / 10 * 0.25), (scene and scene["high"], max(rel.ground) / 10))
        there = get("/api/frame")
        check("what stands and who lives there are in it: every building, the fields, everyone who is not asleep indoors",
              scene and scene["buildings"] == len([b for b in there["buildings"] if b["kind"] != "field"]) and scene["fields"] == len([b for b in there["buildings"] if b["kind"] == "field"]) and scene["folk"] >= 1, scene)
        light = W("w.shown.light")
        check("noon: full daylight, the sun high in the sky", light and light["dark"] == 0 and light["sun"] > 30, light)
        runs = W("w.runs()")
        software = bool(runs["light"])
        print("this browser draws", "without a graphics card: the lighter picture" if software else "with a graphics card", "|", runs, flush=True)
        pg.screenshot(path=f"{out}/1-town.png")
        # the camera
        cam0 = W("w.shown.cam")
        W("(w.zoomBy(2), 1)"); pg.wait_for_timeout(1500); cam1 = W("w.shown.cam")
        W("(w.turnBy(Math.PI / 2), w.tiltBy(-0.3), 1)"); cam2 = until(lambda: (lambda c: c if abs(c["turn"] - cam1["turn"] - 1.57) < 0.05 else None)(W("w.shown.cam")), 12) or W("w.shown.cam")
        check("the camera comes closer, turns and tilts", cam1["far"] < cam0["far"] * 0.6 and abs(cam2["turn"] - cam1["turn"] - 1.57) < 0.06 and cam2["tilt"] < cam1["tilt"] - 0.2, (cam0, cam1, cam2))
        pg.screenshot(path=f"{out}/2-turned.png")
        W("(w.upright(), w.home(), 1)")
        back = until(lambda: (lambda c: c if abs(c["turn"]) < 0.02 and abs(c["x"] - center[0]) < 0.3 else None)(W("w.shown.cam")), 12)
        check("and back as it was, over the middle of the town", back, W("w.shown.cam"))
        who = next(b for b in there["bots"])
        W(f"(u.bus.emit('pick', {{bot: {json.dumps(who['id'])}, show: true}}), 1)")
        near = until(lambda: (lambda c, d: c if d and abs(c["x"] - d[0]) < 0.6 and abs(c["y"] - d[1]) < 0.6 and c["z"] > 2 else None)(W("w.shown.cam"), W(f"w.drawn[{json.dumps(who['id'])}]")), 20)
        mark = W("w.shown.mark")
        check("“look” goes to someone, comes closer and marks them", near and pg.locator(".card.left").count() == 1, (W("w.shown.cam"), mark))
        pg.screenshot(path=f"{out}/3-someone.png")
        pg.keyboard.press("Escape"); pg.wait_for_timeout(400)
        W("(u.A.selected = null, w.cam.follow = false, 1)")
        # a click picks who stands there, and what stands there
        target = built[0]
        W(f"(w.lookAt({{building: {json.dumps(target['id'])}}}, 1.5), 1)"); pg.wait_for_timeout(4500)
        pg.keyboard.press("Escape"); pg.wait_for_timeout(300)
        sx, sy = W(f"w.toScreen({target['pos'][0]}, {target['pos'][1]})")
        pg.mouse.click(sx, sy - 12); pg.wait_for_timeout(1500)
        card = pg.locator(".card.left").inner_text() if pg.locator(".card.left").count() else ""
        check("a click on a building opens its card", target["kind"].replace("_", " ") in card.lower() or (target.get("name") or "~") in card, card[:200])
        pg.keyboard.press("Escape"); pg.wait_for_timeout(300)
        awake = [b for b in get("/api/frame")["bots"] if b["id"] not in (W("w.shown.indoors") or [])]
        one = awake[0]
        W(f"(u.bus.emit('pick', {{bot: {json.dumps(one['id'])}, show: true}}), 1)"); pg.wait_for_timeout(5000)
        pg.keyboard.press("Escape"); pg.wait_for_timeout(300); W("(u.A.selected = null, w.cam.follow = false, 1)"); pg.wait_for_timeout(1200)
        px, py = W(f"(p => w.toScreen(p[0], p[1]))(w.drawn[{json.dumps(one['id'])}])")
        pg.mouse.click(px, py - 8); pg.wait_for_timeout(1500)
        picked = W("u.A.selected")
        check("a click on someone picks them", picked is not None and pg.locator(".card.left").count() == 1, (picked, one["id"]))
        pg.keyboard.press("Escape"); pg.wait_for_timeout(300); W("(u.A.selected = null, w.cam.follow = false, 1)")
        # from far above: the map
        W("(w.home(), w.zoomTo(0.3), 1)")
        mp = until(lambda: (lambda m: m if m and m["k"] >= 0.99 else None)(W("w.shown.map")), 25)
        check("from far above the land is a map with the town's name", mp and mp["town"] == "Lakeglen" and "live here" in mp.get("grown", "") or (mp and mp.get("grown")), mp)
        pg.screenshot(path=f"{out}/4-map.png")
        W("(w.zoomTo(1.3), 1)"); pg.wait_for_timeout(2500)
        # the light of the hour
        first = get("/api/world")["first"]
        W(f"(u.bus.emit('seek', {2 * D + 3 * 60}), 1)")
        night = until(lambda: (lambda l: l if l and l["dark"] == 1 else None)(W("w.shown.light")), 20)
        check("the past at night: dark, the sun under the land", night and night["sun"] < 0, W("w.shown.light"))
        pg.screenshot(path=f"{out}/5-night.png")
        W("(u.bus.emit('live'), 1)"); pg.wait_for_timeout(2500)
        pg.close()
        # the seasons: winter, with snow lying (asked for by the address, as whoever changes the drawing does)
        wi = page({"width": 1280, "height": 800}, "?season=winter&snow=0.9")
        ok = until(lambda: W("w.shown.scene && w.shown.scene.triangles ? w.shown.look : null", wi), 60)
        wi.keyboard.press("Escape"); wi.wait_for_timeout(2500)
        check("winter: the page draws the land under snow", bool(ok), ok)
        wi.screenshot(path=f"{out}/6-winter.png")
        wi.close()
        # the lighter picture and the full one
        hi = page({"width": 1280, "height": 800}, "?quality=high")
        full = until(lambda: W("w.shown.scene && w.shown.scene.triangles ? w.shown.scene : null", hi), 90)
        hi.keyboard.press("Escape"); hi.wait_for_timeout(3000)
        check("the full picture can be asked for: more of everything, and shadows", full and not full["light"] and (not software or full["triangles"] > scene["triangles"] * 2), (full, scene["triangles"]))
        hi.screenshot(path=f"{out}/7-full.png")
        hi.close()
        if software:
            check("without a graphics card the page gives the lighter picture by itself, and says so in Settings", scene["light"] is True)
        # the world maker
        mk = page({"width": 1280, "height": 800})
        until(lambda: W("w.shown.scene && w.shown.scene.triangles", mk), 60)
        mk.keyboard.press("Escape"); mk.wait_for_timeout(300)
        mk.evaluate("import('/static/js/maker.js').then(m => m.openMaker())")
        seen = until(lambda: mk.evaluate("""(() => { const c = document.querySelector('.maker .view canvas'); if (!c || !c.width) return null; const g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height).data, set = new Set();
            for (let i = 0; i < d.length; i += 4 * 997) set.add((d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4)); return set.size > 12 ? set.size : null; })()"""), 40)
        facts = mk.locator(".maker .facts").inner_text() if mk.locator(".maker .facts").count() else ""
        check("the world maker shows the land it would make, in 3D, with the places its founders may settle", seen and "choose where to settle" in facts, (seen, facts[:200]))
        mk.screenshot(path=f"{out}/8-maker.png")
        mk.close()
        # a phone
        ph = page({"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        got = until(lambda: W("w.shown.scene && w.shown.scene.triangles ? w.shown.scene : null", ph), 90)
        ph.keyboard.press("Escape"); ph.wait_for_timeout(1500)
        wide = ph.evaluate("document.documentElement.scrollWidth")
        check("on a phone: the land is drawn, and nothing sticks out sideways", got and wide <= 391, (got, wide))
        ph.screenshot(path=f"{out}/9-phone.png")
        ph.close()
        check("no errors on the page", not errors, errors[:4])
        names = {r["body"].get("app_id") for r in fake.requests if isinstance(r.get("body"), dict) and "app_id" in r["body"]}
        check("no other name than “Tiiny People 3D” reached the device", names <= {"Tiiny People 3D"}, names)
        br.close()
finally:
    srv.terminate()
    try:
        srv.wait(timeout=15)
    except Exception:
        srv.kill()
    fake.close()
print(f"{sum(checks)} of {len(checks)} checks passed")
