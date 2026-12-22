"""A long typed talk on the real Tiiny (0.6): whoever walks among them talks with someone for as long as they like.
Twelve lines of theirs, each answered by the chat model as that inhabitant, to see whether the answers stay short, in
character and about the talk, also once it has grown long (from then on the models are given its first two lines and
the latest twelve: society.HAND_KEPT); and how the talk is weighed at its end. A town is made for it (ten people, two
days with stand-in minds): nobody's own world. It looks first, and does not start while the Tiiny is busy; only the
name "Tiiny People 3D" is sent; what this loads it unloads again. About three minutes. usage: longtalkprobe.py OUT"""
import os, sys, time, statistics
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
sys.dont_write_bytecode = True
from town import engine, host, minds, record, runner, scheduler, society, tiiny

LINES = ["Good morning! How are you today?",
         "What are you working on these days?",
         "Is it hard work? You look tired.",
         "I was thinking of building a house down by the river. What do you think?",
         "Who would you say is the best builder in town?",
         "Have you noticed the store is running low on food?",
         "Maybe we could go fishing together tomorrow.",
         "What do you miss most from before the town was built?",
         "Do you ever quarrel with the others?",
         "Someone told me you never share your food. Is that true?",
         "Sorry, I didn't mean to upset you.",
         "Well, I should get going. See you at the fire tonight!"]

out = sys.argv[1]
os.makedirs(out, exist_ok=True)
dev = tiiny.Device()
before, pending = dev.running()
busy = dev.others_busy()
print("loaded before:", len(before), "models | loading:", bool(pending), "| others at work:", busy, flush=True)
if busy or pending:
    sys.exit("the Tiiny is in use: not now")
path = f"{out}/longtalk.db"
if os.path.exists(path):
    os.remove(path)
rules = host.rules_for({"map": {"shape": "valley", "size": 48}, "seed": 31, "bots": 10, "season": "summer", "weather": "none", "wolves": "none"})
rec, state = record.Record.create(path, 31, rules, "Talkby")
town = runner.Town(rec, state, minds.Scripted(31))
t0 = time.time()
while state.get("arriving") or state["tick"] < 2 * rules["day"]:
    town.turn()
print(f"a town of {len(state['bots'])} made in {time.time() - t0:.0f} s (day {state['tick'] // rules['day'] + 1})", flush=True)
ids = sorted(state["bots"], key=lambda k: int(k[1:]))
a, b = ids[0], ids[1]
A, B = state["bots"][a], state["bots"][b]
for x in state["bots"].values():
    x["task"] = None
B["pos"] = [A["pos"][0] + 1, A["pos"][1]] if engine.step_cost(state, rules, A["pos"][0] + 1, A["pos"][1]) else [A["pos"][0], A["pos"][1] + 1]
state["played"] = {"bot": a, "t": state["tick"], "away": False}
print(f"{A['name']} (led) walks over to {B['name']}: {B['name']} is {', '.join(k for k, v in B['traits'].items() if v >= 0.6) or 'nothing much in particular'}; quirk: {engine.botlib.quirk(B) or '-'}", flush=True)

sched = scheduler.Scheduler(dev, roles=("decision", "chat", "embedding"))
sched.meter = rec.note
t = society.Thoughts(sched, rec, seed=11, sync=True)
t._voiced = lambda *x: {}                          # (no voices: only the words)
guards = []
fit = t._fit
def watch(who, to, text, heard=(), plan="", **more):
    why = fit(who, to, text, heard, plan, **more)
    if why:
        guards.append(why); print(f"      (not said, {why}: {text})", flush=True)
    return why
t._fit = watch
try:
    t1 = time.time()
    while True:
        try:
            sched.ready(); break
        except tiiny.Unavailable as e:
            if e.kind != "loading":
                raise
            print("  ", e, flush=True); time.sleep(3)
    print(f"ready after {time.time() - t1:.0f} s", flush=True)
    t._look(state, rules, [])
    t._talk(state, rules, {"a": a, "b": b})
    if not t.hand:
        sys.exit("no talk of the one who is led came about")
    secs, words = [], []
    print(f"\ntopic: {t.hand['job']['topic']}\n", flush=True)
    for i, line in enumerate(LINES):
        if not t.hand_say(line, long=True):
            print(f"  ({i + 1}: not taken)", flush=True); continue
        s0 = time.time()
        t._work_through()
        took = time.time() - s0
        reply = t.hand["said"][-1] if t.hand["said"] and t.hand["said"][-1][0] == b else None
        print(f"[{i + 1:2}] {A['name']}: {line}", flush=True)
        if reply:
            secs.append(took); words.append(len(reply[1].split()))
            print(f"     {B['name']}: {reply[1]}    ({took:.1f} s, {len(reply[1].split())} words)", flush=True)
        else:
            print(f"     {B['name']}: (nothing)    ({took:.1f} s)", flush=True)
    said = list(t.hand["said"])
    t.hand_end()
    s0 = time.time()
    t._work_through()
    bond = next((c for c in t.done if "bond" in c), None)
    print(f"\nweighed in {time.time() - s0:.1f} s: closer or apart {bond['by'] if bond else None:+.2f}" if bond else "\nnot weighed", flush=True)
    if secs:
        print(f"{len(secs)} of {len(LINES)} answered; {statistics.mean(secs):.1f} s an answer (longest {max(secs):.1f}); {statistics.mean(words):.1f} words (longest {max(words)}); lines in the talk: {len(said)}", flush=True)
    print("not said:", guards or "none", flush=True)
    u = rec.used()
    print("asked:", [(r["purpose"], r["n"], r["seconds"], r["written"]) for r in u if r["purpose"] in ("talk", "judge", "memory")], flush=True)
finally:
    gave = sched.close()
    rec.close()
    time.sleep(2)
    after, _ = dev.running()
    print("\nunloaded:", len(gave), "| loaded after:", len(after), "| as found:", sorted(after) == sorted(before), flush=True)
