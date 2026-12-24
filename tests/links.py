"""Check that every source link in the app still opens: python3 tests/links.py

Run it now and then, and before a release. Official pages move without notice.
Needs only Python and curl. A 200 does not prove the page still says what we cite.
wetten.overheid.nl is never fetched: open those links by hand in a browser. Not run in CI.
"""
import concurrent.futures, re, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BY_HAND = "wetten.overheid.nl"  # never fetched by this script
FILES = ["js/content.js", "js/lessons.js", "js/app.js", "js/exchange.js", "welcome/index.html", "privacy/index.html", "terms/index.html"]
SKIP = ("w3.org", "yazan-hammad0.github.io", "fonts.g", "supabase.co", "goatcounter.com", "gc.zgo.at")


def urls():
    found = set()
    for f in FILES:
        for u in re.findall(r"https://[^\s\"'<>\\)]+", (ROOT / f).read_text()):
            u = u.split("#")[0].rstrip(".,;")
            if not any(s in u for s in SKIP) and not u.endswith("="):
                found.add(u)
    return sorted(found)


def status(u):
    out = subprocess.run(["curl", "--http1.1", "-s", "-o", "/dev/null", "-L", "--max-time", "40",
                          "-A", "Mozilla/5.0", "-w", "%{http_code}", u], capture_output=True, text=True).stdout
    return u, out.strip()


def main():
    all_urls = urls()
    skipped = [u for u in all_urls if BY_HAND in u]
    all_urls = [u for u in all_urls if BY_HAND not in u]
    if skipped:
        print(f"Skipped {len(skipped)} links on {BY_HAND}: not fetched by scripts, open them by hand.")
    with concurrent.futures.ThreadPoolExecutor(4) as pool:
        bad = [(u, s) for u, s in pool.map(status, all_urls) if s != "200"]
    for u, s in bad:
        print(s, u, "(refuses scripts: open it by hand)" if s == "403" else "")
    dead = [u for u, s in bad if s != "403"]
    print(f"{len(all_urls)} links, {len(dead)} dead, {len(bad) - len(dead)} to open by hand")
    sys.exit(1 if dead else 0)


if __name__ == "__main__":
    main()
