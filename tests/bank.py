"""Question bank integrity: python3 tests/bank.py

Loads the real bank in the app and checks ids, sources, answers, duplicates, answer balance and form,
pictures, the held-back list (js/untaught.js), that practice only asks about signs its lesson shows, and lesson sources. It does not open any link
(tests/links.py does) and cannot tell whether an answer is true.
"""
import json, re, sys
from pathlib import Path
from urllib.parse import urlparse

sys.path.insert(0, str(Path(__file__).parent))
from browser import Browser

failures = []

# Official pages, plus the well-known bodies CLAUDE.md and the lessons accept. A subdomain counts.
DOMAINS = ("government.nl", "rijksoverheid.nl", "cbr.nl", "rdw.nl", "wetten.overheid.nl",
           "zoek.officielebekendmakingen.nl", "rijkswaterstaat.nl", "om.nl", "prorail.nl",
           "anwb.nl", "milieucentraal.nl", "alcoholinfo.nl")

NO_SOURCE_OK = {}  # id: reason. Empty: every driving question has a source today.

# Reads like a situation on the road but has no picture. id: why that is accepted for now.
NO_PICTURE_OK = {
    "x-d-1vvjvin": "what adaptive cruise control does: about the system, not who goes where",
    "x-d-1jyauji": "how to override lane keep assist: about the system, not the road",
}

# The built-in questions are saved on phones as d0, d1, ... (their place in DRIVE.QUESTIONS).
# One entry per slot: the hash of the question text, or None for a removed question whose slot stays.
# Add new ones at the end. Change a line only when you reword a question without changing what it asks.
SLOTS = [None if h == "-" else h for h in """
s8uja3 kw02hc 1b9phg3 17e1g1o 1dtipns oztwdo grfqvp dd3xgh 4lte0k 132hth1 n0ytq7 tiy3s 1doyvb3
3ign5h 1fmg2me ytxpwp 1yv2hbd 1630nyh 1yt0hlk 1a4xc0f naxwzi hjabv2 9wf6t6 12850ue 19bkq8f xnpod8
10wg5ok pqnkba 3dnmse 1lhhtj2 1tc7xso 1yforjx fcph05 1kwlijo eg411l 105dl9a 1ia2h5e 6pa21m zm44k7
14r5089 gq9o89 dhkn7z 1m6p8c6 - 1xzq95a siztbs 12k2ymm 6djl9z 13lx8f2 vy131z 1y72cj8 1xtjh6a 1ec908w
sbxfj 1dht3k7 rr7cq1 1i7lm9y 3hfszw plvzkc ehn6bd vnmyri v7emrx dhjkho mdlw5v v7emrx 1oppavx f1notr
""".split()]


def check(ok, what):
    if not ok:
        failures.append(what)


# the id rules of js/app.js, run inside the page on the loaded bank
LOAD = r"""
(function(){
  function hashId(s){ var h = 5381; s = String(s); for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
  function kind(q){ return q.kind === "order" || q.kind === "multi" || q.kind === "spot" ? q.kind : (q.num ? "num" : (q.hz ? "hazard" : "mc")); }
  var drive = [], seen = {}, civic = [];
  DRIVE.QUESTIONS.forEach(function(q, i){ if (q) drive.push(Object.assign({}, q, {id: "d" + i, kind: kind(q)})); });
  EXTRA.drive.forEach(function(q){
    var id = q.id || "x-d-" + hashId(q.q);
    if (seen[id]) id = "x-d-" + hashId(q.q + "|" + (q.sign || JSON.stringify(q.map || q.view || "")));
    seen[id] = 1;
    drive.push(Object.assign({}, q, {id: id, kind: kind(q)}));
  });
  if (window.CIVIC){
    CIVIC.QUESTIONS.forEach(function(q, i){ civic.push("c" + i); });
    CIVIC.STAGES.forEach(function(s){ s.qs.forEach(function(q, i){ civic.push("s-" + s.id + "-" + i); }); });
    (EXTRA.civic || []).forEach(function(q){ civic.push("x-c-" + hashId(q.q)); });
  }
  /* which of the asked-about signs each step draws: the same drawing, whatever its size */
  function body(svg){ return svg.slice(svg.indexOf(">") + 1, svg.lastIndexOf("</svg>")); }
  var kinds = {}; drive.forEach(function(q){ if (q.sign) kinds[q.sign] = body(DRIVE.signSvg(q.sign)); });
  var lessons = [];
  Object.keys(LESSONS.drive).forEach(function(t){ LESSONS.drive[t].forEach(function(s, i){
    var drawn = ((s.scene && LESSON_SCENE(s.scene)) || "").match(/<svg x=[^>]*>[\s\S]*?<\/svg>/g) || [];
    var signs = Object.keys(kinds).filter(function(k){ return kinds[k] && drawn.some(function(d){ return body(d) === kinds[k]; }); });
    lessons.push({topic: t, i: i, h: s.h, t: s.t, src: s.src || "", signs: signs});
  }); });
  var w = LESSON_PATHS.drive, path = {pick: w.pick, covers: w.covers, ids: w.ids, steps: w.steps().map(function(s){ return s ? s.h : null; })};
  return {path: path, drive: drive, civic: civic, lessons: lessons, topics: Object.keys(LESSONS.drive), untaught: UNTAUGHT,
          guide: (function(){ var G = KLAAR_GUIDE_LESSON, runs = {}; ['WATCH', 'TRY'].forEach(function(b){ runs[b] = {}; Object.keys(G[b]).forEach(function(r){ runs[b][r] = Object.keys(G[b][r].run); }); });
            return {order: G.ORDER, halves: G.HALVES, runs: runs, tries: G.TRIES, needs: G.NEEDS, steps: LESSONS.drive.Priority.map(function(x){ return {scene: x.scene, src: x.src}; })}; })(),
          slots: DRIVE.QUESTIONS.map(function(q){ return q ? hashId(q.q) : null; })};
})()
"""


def official(url):
    u = urlparse(url or "")
    return u.scheme == "https" and any(u.hostname == d or (u.hostname or "").endswith("." + d) for d in DOMAINS)


def pic(q):
    return q.get("sign") or q.get("map") or q.get("view")


def is_int(x, n):
    return type(x) is int and 0 <= x < n


def answers(q):
    """Exactly valid answer indexes for each kind of question, and no option twice."""
    i, kind, o = q["id"], q["kind"], q.get("o")
    if kind in ("mc", "hazard", "multi"):
        check(isinstance(o, list) and 2 <= len(o) <= 5 and all(isinstance(x, str) and x.strip() for x in o), f"{i}: bad options {o}")
        if not isinstance(o, list):
            return
        same = [re.sub(r"\W+", " ", str(x)).strip().lower() for x in o]
        check(len(set(same)) == len(same), f"{i}: the same option twice: {o}")
        if kind == "multi":
            cs = q.get("cs")
            check(isinstance(cs, list) and 1 <= len(cs) < len(o) and len(set(cs)) == len(cs) and all(is_int(x, len(o)) for x in cs),
                  f"{i}: bad answer list cs={cs}")
        else:
            check(is_int(q.get("c"), len(o)), f"{i}: answer c={q.get('c')} is not one of {len(o)} options")
    elif kind == "num":
        a = q.get("a")
        # the app compares digits only, and shows the first answer as the right one
        check(isinstance(a, list) and a and re.fullmatch(r"\d+([.,]\d+)?", str(a[0])), f"{i}: bad number answer {a}")
    elif kind == "order":
        items = [it["id"] for it in (q.get("map") or {}).get("items", []) if it.get("id")]
        ans = q.get("ans") or []
        check(len(items) >= 2 and len(set(items)) == len(items) and sorted(ans) == sorted(items), f"{i}: order {ans} does not match the picture {items}")
    elif kind == "spot":
        spots = (q.get("view") or q.get("map") or {}).get("spots", [])
        check(len(spots) >= 2 and is_int(q.get("c"), len(spots)), f"{i}: spot c={q.get('c')} with {len(spots)} places")


def balance(qs):
    """Options are shuffled on screen, so these guard against habits in writing, with room to spare."""
    one = [q for q in qs if q["kind"] in ("mc", "hazard")]
    four = [q for q in one if len(q["o"]) == 4]
    shares = [sum(q["c"] == k for q in four) / len(four) for k in range(4)]
    print("answer position A to D: " + ", ".join(f"{s:.0%}" for s in shares) + f" of {len(four)} questions")
    check(all(0.10 <= s <= 0.40 for s in shares), f"answer position is lopsided: {shares}")
    for name, pick, most in (("longest", max, 0.30), ("shortest", min, 0.30)):
        hit = 0
        for q in one:
            lengths = [len(x) for x in q["o"]]
            hit += lengths[q["c"]] == pick(lengths) and lengths.count(pick(lengths)) == 1
        share = hit / len(one)
        print(f"the right answer is the one {name} option in {share:.0%} of {len(one)} questions (at most {most:.0%})")
        check(share <= most, f"the right answer is too often the {name} option: {share:.0%}")


def form(qs):
    """The right answer may not stand out by its first word: the only No against two times Yes, or the only one that does not start with "Only"."""
    for q in qs:
        if q["kind"] not in ("mc", "hazard") or len(q["o"]) < 3:
            continue
        first = [re.split(r"\W+", x.strip().lower())[0] for x in q["o"]]
        right, rest = first[q["c"]], [f for n, f in enumerate(first) if n != q["c"]]
        other = {"yes": "no", "no": "yes"}.get(right)
        check(not other or right in rest or rest.count(other) < 2, f"{q['id']}: the right answer is the only one with {right!r}: {q['o']}")
        check(right in rest or len(set(rest)) > 1 or rest[0] in ("a", "the", "you"), f"{q['id']}: all wrong answers start with {rest[0]!r}, the right one does not: {q['o']}")

    # an answer that starts with "Only" is right about as often as any other answer: neither a sure miss nor a sure hit
    only = lambda x: bool(re.match(r"only\b", x.strip().lower()))
    have = [q for q in qs if q["kind"] in ("mc", "hazard") and any(map(only, q["o"]))]
    hits, even = sum(only(q["o"][q["c"]]) for q in have), sum(sum(map(only, q["o"])) / len(q["o"]) for q in have)
    print(f'"Only" starts an answer in {len(have)} questions and is right in {hits} (by chance: {even:.0f})')
    check(0.6 * even <= hits <= 1.5 * even, f'an answer that starts with "Only" is right in {hits} of {len(have)} questions, by chance it would be {even:.0f}')


SIGN_CODE = re.compile(r"\b[A-HJ-L]\d{1,2}\b")


def signs_taught(qs, held, lessons):
    """Teach before you quiz, for signs: every sign a practice question shows is drawn in its topic's lesson,
    and every sign code it mentions (C19, J2) is named there. Until then, hold the question back in js/untaught.js."""
    drawn, named = {}, {}
    for s in lessons:
        drawn.setdefault(s["topic"], set()).update(s["signs"])
        named.setdefault(s["topic"], set()).update(SIGN_CODE.findall(s["h"] + " " + s["t"]))
    for q in qs:
        if q["id"] in held:
            continue
        if q.get("sign"):
            check(q["sign"] in drawn.get(q["t"], ()), f"{q['id']}: asks about sign {q['sign']}, which the {q['t']} lesson does not show")
        text = " ".join([q["q"], str(q.get("e") or "")] + [str(x) for x in q.get("o") or []])
        missing = sorted(set(SIGN_CODE.findall(text)) - named.get(q["t"], set()))
        check(not missing, f"{q['id']}: mentions sign {', '.join(missing)}, which the {q['t']} lesson does not name")


SITUATION = re.compile(r"\b(junction|roundabout|crossing|lane|sign|tram|cyclist|pedestrian)\b", re.I)
YOU_THERE = re.compile(r"\b(you (drive|are|approach|come|turn|want|go|reach|follow|cross|join|leave)|your lane|this sign|a (car|tram) (comes|from))", re.I)


def pictures(qs):
    """A rough net: hazard questions, "this sign", and questions that put you somewhere on the road."""
    bare = set()
    for q in qs:
        text = q["q"]
        if pic(q):
            continue
        if q["t"] == "Hazard perception" or "this sign" in text.lower() or (SITUATION.search(text) and YOU_THERE.search(text)):
            bare.add(q["id"])
            check(q["id"] in NO_PICTURE_OK, f"{q['id']}: a situation without a picture: {text[:100]}")
    for i in NO_PICTURE_OK:
        check(i in bare, f"NO_PICTURE_OK lists {i}, which no longer needs it")


def guided(g, qs, held):
    """The guided lesson (js/guide.js): every drive shows a rule of the lesson, and the test asks nothing the lesson has not shown."""
    src = {x["scene"]: x["src"] for x in g["steps"]}
    check(g["order"] == [x["scene"] for x in g["steps"]], f"the drives {g['order']} are not the steps of the lesson {list(src)}")
    check([r for h in g["halves"] for r in g["order"][h[1]:h[2]]] == g["order"], "the two halves do not hold every rule once")
    for beat, runs in g["runs"].items():
        check(sorted(runs) == sorted(g["order"]), f"{beat}: drives for {sorted(runs)}, not for every rule")
        for r, kinds in runs.items():
            check("good" in kinds and (beat == "TRY" or "bad" in kinds), f"{beat} {r}: no right and wrong drive: {kinds}")
    tries = {t["rule"]: t for t in g["tries"]}
    check(len(tries) == len(g["tries"]) and sorted(tries) == sorted(g["order"]), "TRY: not one question for every rule")
    for r, t in tries.items():
        check(official(t["source"]), f"{t['id']}: source is not official: {t['source']}")
        # the same page as the lesson step; the step on turning cites the law, the same article is on page 26 of the booklet
        check(t["source"] == src[r] or (r == "turnStraight" and "wetten.overheid.nl" in src[r] and t["source"] == src["leftWaits"]), f"{t['id']}: not from the source of its rule: {t['source']} / {src[r]}")
        check(t.get("review") is True or t.get("reviewed"), f"{t['id']}: new text that is not marked for review")
        check(len(t["o"]) == 3 and len({o[0] for o in t["o"]}) == 3, f"{t['id']}: not three different answers")
        check(t["o"][0][1] == "good" and all(o[1] != "good" for o in t["o"][1:]), f"{t['id']}: the first answer, and only that one, must be right")
        check(all(o[1] in g["runs"]["TRY"][r] and o[2] for o in t["o"]), f"{t['id']}: an answer with nothing to see")
    ids = {q["id"] for q in qs if q["t"] == "Priority" and q["id"] not in held}
    check(set(g["needs"]) == ids, f"NEEDS in js/guide.js and the Priority questions differ: {sorted(set(g['needs']) ^ ids)}")
    for i, rules in g["needs"].items():
        check(rules and all(r in src for r in rules), f"{i}: needs a rule the lesson has not shown: {rules}")
    for r in g["order"]:
        check(any(rules[0] == r for rules in g["needs"].values()), f"the test has no question for the rule {r}")


def main():
    with Browser() as b:
        p = b.page()
        p.open()
        p.wait("!!window.KLAAR")
        app_ids = set(p.js("window.KLAAR.poolIds('drive')"))
        # the archived inburgering files, loaded only to check its half of js/untaught.js
        for f in ("civic-content", "civic-lessons"):
            p.js("new Promise((ok, no) => { var s = document.createElement('script'); s.src = 'archive/inburgering/js/%s.js';"
                 " s.onload = () => ok(true); s.onerror = () => no(new Error(s.src)); document.head.appendChild(s) })" % f)
        d = p.js(LOAD)
        check(not p.errors, f"page errors: {p.errors[:3]}")

    qs = d["drive"]
    ids = [q["id"] for q in qs]
    check(len(set(ids)) == len(ids), f"ids used twice: {sorted({i for i in ids if ids.count(i) > 1})}")
    held = set(d["untaught"]["drive"])
    check(app_ids == set(ids) - held, "the ids worked out here differ from the app's: " +
          str(sorted(app_ids ^ (set(ids) - held))[:8]))

    guided(d["guide"], qs, held)

    slots = d["slots"]
    check(len(slots) >= len(SLOTS), f"built-in questions were cut off the end: {len(slots)} slots, {len(SLOTS)} expected")
    for n, want in enumerate(SLOTS[:len(slots)]):
        check(slots[n] == want, f"d{n} is not the question it was (now {slots[n]}, was {want}). Saved progress is kept by place.")
    check(len(slots) == len(SLOTS), f"add the new slots to SLOTS in tests/bank.py: {slots[len(SLOTS):]}")

    seen = {}
    for q in qs:
        i = q["id"]
        check(isinstance(q.get("t"), str) and q["t"] in d["topics"], f"{i}: topic {q.get('t')!r} has no lesson")
        check(isinstance(q.get("q"), str) and len(q["q"]) >= 8, f"{i}: no question text")
        check(str(q.get("e") or "").strip(), f"{i}: no explanation")
        if not q.get("source"):
            check(i in NO_SOURCE_OK, f"{i}: no source: {q['q'][:100]}")
        else:
            check(official(q["source"]), f"{i}: source is not on the list: {q['source']}")
        answers(q)
        key = (re.sub(r"\s+", " ", q["q"]).strip().lower(), json.dumps(pic(q), sort_keys=True))
        check(key not in seen, f"{i}: same question and picture as {seen.get(key)}")
        seen[key] = i

    balance(qs)
    form(qs)
    pictures(qs)
    signs_taught(qs, held, d["lessons"])

    for track, known in (("drive", set(ids)), ("civic", set(d["civic"]))):
        gone = sorted(set(d["untaught"][track]) - known)
        check(not gone, f"js/untaught.js ({track}) lists ids that do not exist: {gone}")

    for s in d["lessons"]:
        check(official(s["src"]), f"lesson {s['topic']} step {s['i'] + 1} ({s['h']}): source missing or not on the list: {s['src']!r}")

    # "What's different here": every step and question exists, and a lesson it marks as done is really in it, whole
    path = d["path"]
    check(all(path["steps"]) and len(path["steps"]) <= 12, f"the path has a missing step or more than 12: {path['steps']}")
    check(path["ids"] and set(path["ids"]) <= set(ids) - held, f"the path asks questions that do not exist or are held back: {sorted(set(path['ids']) - (set(ids) - held))}")
    for t in path["covers"]:
        whole = [s["h"] for s in d["lessons"] if s["topic"] == t]
        check(whole and set(whole) <= set(path["steps"]), f"the path marks {t} as done but does not show all of it")

    print(f"{len(qs)} driving questions, {len(held)} held back from practice, {len(d['lessons'])} lesson steps")
    for f in failures:
        print("FAIL", f)
    print("OK" if not failures else f"{len(failures)} failure(s)")
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    main()
