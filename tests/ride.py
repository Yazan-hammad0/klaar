"""The traffic of the three rides (js/ride.js): python3 tests/ride.py

Every street of Watch, Try and Test, from the way in to the way out, for the right choice and for every wrong one. Nothing is drawn, so this is quick.
 - nobody ever comes closer than 55 cm to anybody (two cars that pass in a narrow street), nobody jumps, nobody drives faster than 45 km/h
 - nobody drives into a street that is not there (three of the junctions have only three streets)
 - who has priority goes first in the picture, and you only go after them; after a wrong choice the one you forgot has to brake or wait
 - Try and Test ask every rule in situations that Watch, and each other, do not show; new ones come from the official page of their rule and wait for review
 - a ride in a new order every time holds every street once, goes through all the places and never asks the same rule twice in a row
"""
import concurrent.futures, json, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from browser import Browser

failures = []
NEAR = 0.55


def check(ok, what):
    if not ok:
        failures.append(what)


DRIVE = r"""
(function(name, part, of){ var R = KLAAR_RIDE, out = [];
  R[name].forEach(function(m, nr){ if (nr % of !== part) return; var n = name + " " + (m.id || m.rule || "quiet " + nr), b = R.build(m); if (!m.quiet) b.first.forEach(function(i){ b.wrong(i); });
    var row = {n:n, first:b.first, ids:b.ids, quiet:!!m.quiet, runs:{}};
    Object.keys(b.runs).forEach(function(h){ var r = {near:9, at:0, who:"", fast:0, jump:0, slow:{}, off:{}}, last = null, v = {};
      for (var t = -R.PRE; t <= b.runs[h].T; t += .05){ var l = b.at(h, t);
        for (var i = 0; i < l.length; i++) for (var j = i + 1; j < l.length; j++){ var g = R.gap(l[i], l[j]); if (g < r.near){ r.near = g; r.at = t; r.who = l[i].id + " and " + l[j].id; } }
        if (last) l.forEach(function(q, i){ var s = Math.hypot(q.x - last[i].x, q.y - last[i].y) / .05; r.fast = Math.max(r.fast, s); if (v[q.id] != null) r.jump = Math.max(r.jump, Math.abs(s - v[q.id]) / .05); if (t > .3) r.slow[q.id] = Math.min(r.slow[q.id] == null ? 99 : r.slow[q.id], s); if (r.off[q.id] == null && t > 0 && s > .4) r.off[q.id] = t; v[q.id] = s; }); last = l; }
      row.runs[h] = r; });
    out.push(row); });
  return out; })
"""

EXIT = {("S", "straight"): "N", ("S", "left"): "W", ("S", "right"): "E", ("N", "straight"): "S", ("N", "left"): "E", ("N", "right"): "W",
        ("E", "straight"): "W", ("E", "left"): "S", ("E", "right"): "N", ("W", "straight"): "E", ("W", "left"): "N", ("W", "right"): "S"}
CLOSED = {"S": "N", "E": "W", "W": "E"}     # the street with the shark teeth: there is none across from it

RULES = r"""
(function(){ var R = KLAAR_RIDE, G = KLAAR_GUIDE_LESSON, steps = {}; LESSONS.drive.Priority.forEach(function(s){ steps[s.scene] = s.src; });
  function slim(m){ return {id:m.id || m.rule || null, rule:m.rule || null, quiet:!!m.quiet, src:m.src || null, why:m.why || "", from:m.from || "", review:m.review === true || !!m.reviewed, map:JSON.stringify(m.map), place:R.build(m).place, choices:m.quiet ? 0 : R.build(m).ids.length - 1, first:m.quiet ? 0 : R.build(m).first.length}; }
  function shuffle(a){ for (var i = a.length - 1; i > 0; i--){ var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  var many = {}; ["WATCH", "TRY", "TEST"].forEach(function(n){ many[n] = []; for (var i = 0; i < 12; i++) many[n].push(G.mixed(R[n], shuffle).map(function(k){ var m = G.moment(k); return [k, m.rule || "", m.quiet ? 1 : 0, R.build(m).pack]; })); });
  return {steps:steps, order:G.ORDER, WATCH:R.WATCH.map(slim), TRY:R.TRY.map(slim), TEST:R.TEST.map(slim), many:many}; })()
"""


def traffic(name, part, of):
    with Browser() as b:
        p = b.page()
        p.open("?still")
        rows = p.js(f"{DRIVE}({name!r}, {part}, {of})")
        check(not p.errors, f"{name}: page errors: {p.errors[:3]}")
    for r in rows:
        for how, d in r["runs"].items():
            n = f"{r['n']}, {how}"
            check(d["near"] >= NEAR, f"{n}: {d['who']} come within {d['near']:.2f} m at {d['at']:.1f} s")
            check(d["fast"] <= 12.6, f"{n}: somebody moves at {d['fast'] * 3.6:.0f} km/h")
            check(d["jump"] <= 60, f"{n}: somebody jumps or stops dead: {d['jump']:.0f} m/s2")
            if how == "good" and not r["quiet"]:
                for i in r["first"]:
                    check(d["off"].get(i, 99) < d["off"].get("you", 99), f"{n}: {i} has priority and leaves after you: {d['off']}")
            if how.startswith("bad-"):
                check(d["slow"].get(how[4:], 9) < 2.5, f"{n}: the one you forgot does not have to brake: {d['slow']}")
    return rows


def rules():
    with Browser() as b:
        p = b.page()
        p.open("?still")
        d = p.js(RULES)
        check(not p.errors, f"rules: page errors: {p.errors[:3]}")
    check([m["rule"] for m in d["WATCH"]] == list(d["steps"]), "Watch is not the lesson, rule by rule")
    maps = [m["map"] for m in d["WATCH"]]
    for ride in ("WATCH", "TRY", "TEST"):
        for m in d[ride]:
            j = json.loads(m["map"])
            if j["g"] == "cross" and j.get("teeth"):
                shut = CLOSED[j["teeth"][0]]
                for i in j["items"]:
                    check(i.get("at") != shut and EXIT.get((i.get("at"), i.get("go"))) != shut, f"{ride} {m['id']}: {i['id']} uses a street that is not there")
    for ride in ("TRY", "TEST"):
        asked = [m for m in d[ride] if not m["quiet"]]
        check({m["rule"] for m in asked} == set(d["order"]), f"{ride}: not every rule is asked: {sorted({m['rule'] for m in asked})}")
        check(any(m["quiet"] for m in d[ride]), f"{ride}: no street where nothing is asked")
        check(len({m["place"] for m in d[ride]}) >= 4, f"{ride}: only through {sorted({m['place'] for m in d[ride]})}")
        check(any(m["first"] < m["choices"] for m in asked) and any(m["first"] == 0 for m in d["TRY"] if not m["quiet"]), f"{ride}: whoever ticks everybody is always right")
        for m in asked:
            law = "wetten.overheid.nl" in m["src"]
            check(m["src"] in d["steps"].values() or law, f"{m['id']}: not from the source of a rule of the lesson: {m['src']}")
            check(m["review"] or m["from"], f"{m['id']}: a new situation that is not marked for review")   # from: tests/bank.py compares it with that question
            check(0 < len(m["why"]) <= 90, f"{m['id']}: why is not one short line: {m['why']!r}")
            check(m["map"] not in maps, f"{m['id']}: the same situation as before")
        maps += [m["map"] for m in asked]
    for ride, lots in d["many"].items():
        want = sorted(x[0] for x in lots[0])
        check(len(want) == len(d[ride]), f"{ride}: a ride of {len(want)} streets, not {len(d[ride])}")
        for r in lots:
            check(sorted(x[0] for x in r) == want, f"{ride}: a street is missing or comes twice")
            if ride != "WATCH":
                check(not r[0][2] and not r[-1][2], f"{ride}: begins or ends with a street where nothing is asked")
                check(sum(a[1] == b[1] and a[1] != "" for a, b in zip(r, r[1:])) <= 1, f"{ride}: the same rule again and again: {[x[1] for x in r]}")
        if ride != "WATCH":
            check(len({tuple(x[0] for x in r) for r in lots}) > 6, f"{ride}: always the same order")


def main():
    parts = [("WATCH", 0, 1), ("TRY", 0, 2), ("TRY", 1, 2), ("TEST", 0, 2), ("TEST", 1, 2)]
    with concurrent.futures.ThreadPoolExecutor(3) as pool:
        r = pool.submit(rules)
        rows = [x for got in pool.map(lambda a: traffic(*a), parts) for x in got]
        r.result()
    runs = [(d["near"], f"{x['n']}, {h}") for x in rows for h, d in x["runs"].items()]
    check(len(rows) >= 29, f"only {len(rows)} streets")
    print(f"{len(rows)} streets, {len(runs)} drives; the closest is {min(runs)[0]:.2f} m in {min(runs)[1]}")
    for f in failures:
        print("FAIL", f)
    print("OK" if not failures else f"{len(failures)} failure(s)")
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    main()
