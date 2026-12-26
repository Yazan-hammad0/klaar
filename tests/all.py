"""Everything in one go: python3 tests/all.py

Runs every test in this folder, walks through the app as three new people at iPhone size and saves a
picture of every screen in screenshots/ (tests/walk.py). One line per test, the output of the ones that fail, and an exit code
of 1 if any fails. About four minutes. Needs only Python and Chrome.

Not run, and it says so: rls_live.py creates accounts on the live database, and links.py opens about a hundred
official pages. Add --links to run links.py too.
"""
import concurrent.futures, os, subprocess, sys, time
from pathlib import Path

HERE = Path(__file__).resolve().parent
HELPERS = {"all", "browser"}
BY_HAND = {"rls_live": "creates accounts on the live database, run it by hand",
           "links": "opens every source page on the internet, add --links"}


def run(name):
    start = time.time()
    r = subprocess.run([sys.executable, str(HERE / f"{name}.py")], capture_output=True, text=True, cwd=HERE.parent, env=os.environ)
    return name, r.returncode, (r.stdout + r.stderr).strip(), time.time() - start


def main():
    names = sorted(f.stem for f in HERE.glob("*.py") if f.stem not in HELPERS)
    skip = {n: why for n, why in BY_HAND.items() if n in names and not (n == "links" and "--links" in sys.argv)}
    failed = []
    # a test that CI never runs goes stale without anyone noticing
    ci = (HERE.parent / ".github/workflows/check.yml").read_text()
    for n in names:
        if n not in BY_HAND and f"tests/{n}.py" not in ci:
            failed.append(n)
            print(f"FAIL  {n:10} is not in .github/workflows/check.yml")
    with concurrent.futures.ThreadPoolExecutor(3) as pool:
        for name, code, out, secs in pool.map(run, [n for n in names if n not in skip]):
            print(f"{'ok  ' if code == 0 else 'FAIL'}  {name:10} {secs:4.0f} s", flush=True)
            if code:
                failed.append(name)
                print("      " + "\n      ".join(out.splitlines()[-25:]))
    for n, why in skip.items():
        print(f"--    {n:10} not run: {why}")
    print("Pictures: screenshots/index.html")
    print("All tests pass" if not failed else "FAILED: " + ", ".join(dict.fromkeys(failed)))
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
