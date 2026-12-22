"""The unit tests, several at a time: the same ones as `python3 -m unittest` runs one after the other, in a fraction of
the time.
usage: python3 tests/run.py [-j N] [WORD ...]     -j: how many at once (left out: one less than the processors)
                                                  WORD: only the test classes with one of these words in their name

Every test class runs in a Python of its own. One that fails is run once more at the end, by itself, because a few
tests look at how long something takes: if it passes then, that is said and it counts as passed."""
import argparse
import os
import re
import subprocess
import sys
import time
import unittest
from concurrent.futures import ThreadPoolExecutor, as_completed

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LONGEST = 1500          # seconds a class may take


def classes() -> dict:
    """{a test class: how many tests it has}, those with the most tests first."""
    sys.path.insert(0, ROOT)
    loader, found = unittest.TestLoader(), {}

    def walk(suite):
        for t in suite:
            if isinstance(t, unittest.TestSuite):
                walk(t)
            else:
                name = f"{type(t).__module__}.{type(t).__qualname__}"
                found[name] = found.get(name, 0) + 1
    walk(loader.discover(os.path.join(ROOT, "tests"), top_level_dir=ROOT))
    if loader.errors:
        sys.exit("\n".join(loader.errors))
    return dict(sorted(found.items(), key=lambda kv: -kv[1]))


def run(name: str, tests: int) -> tuple:
    """(passed, seconds, what it printed) of one class. One that runs fewer tests than it has did not pass."""
    t0 = time.time()
    try:
        r = subprocess.run([sys.executable, "-m", "unittest", name], cwd=ROOT, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=LONGEST)
        said, code = r.stdout.decode("utf-8", "replace"), r.returncode
    except subprocess.TimeoutExpired as e:
        said, code = (e.stdout or b"").decode("utf-8", "replace") + f"\nstill running after {LONGEST} seconds", 1
    ran = re.search(r"^Ran (\d+) tests? in", said, re.M)
    return code == 0 and bool(ran) and int(ran.group(1)) == tests, time.time() - t0, said


def main() -> int:
    p = argparse.ArgumentParser(description="The unit tests, several at a time.")
    p.add_argument("-j", type=int, default=max(1, (os.cpu_count() or 2) - 1), help="how many test classes at once")
    p.add_argument("words", nargs="*", help="only the classes with one of these words in their name")
    o = p.parse_args()
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(errors="replace")            # (a console that cannot show every letter)
    todo = {n: k for n, k in classes().items() if not o.words or any(w.lower() in n.lower() for w in o.words)}
    if not todo:
        sys.exit("no test class of that name")
    t0, failed, alone, longest = time.time(), [], [], []
    with ThreadPoolExecutor(max_workers=max(1, o.j)) as pool:
        at = {pool.submit(run, n, k): n for n, k in todo.items()}
        for job in as_completed(at):
            ok, secs, said = job.result()
            longest.append((secs, at[job]))
            print(f"{'ok    ' if ok else 'FAILED'} {secs:6.1f} s  {at[job]}  ({todo[at[job]]})", flush=True)
            if not ok:
                failed.append(at[job])
    broken = []
    for n in failed:
        ok, secs, said = run(n, todo[n])
        (alone if ok else broken).append(n)
        if not ok:
            print(f"\n==== {n}, by itself:\n{said}", flush=True)
    print(f"\n{sum(todo.values())} tests in {len(todo)} classes, {o.j} at a time, {time.time() - t0:.0f} seconds; the longest: "
          + ", ".join(f"{n.split('.', 1)[-1]} {s:.0f} s" for s, n in sorted(longest, reverse=True)[:3]))
    if alone:
        print("failed beside the others, passed by itself: " + ", ".join(alone))
    print("all passed" if not broken else "FAILED: " + ", ".join(broken))
    return 1 if broken else 0


if __name__ == "__main__":
    sys.exit(main())
