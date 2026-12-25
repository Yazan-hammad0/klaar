"""Look C, the tile wall in look/: python3 tests/look.py

Taps through all seven screens and the finished wall, in light, dark and with reduced motion. Checks the wrong
and the right answer, that nothing is asked of another server, tap targets, sideways scroll at 375 px and at
200% text, and the traffic: in every moment of every scene the car keeps to its lane, the cyclist and the car
never touch, and whoever goes straight on is past before the car crosses the cycle path (or brakes, if you were wrong).
"""
import json, sys, time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from browser import Browser

failures = []


def check(ok, what):
    if not ok:
        failures.append(what)


def media(p, dark, calm):
    p.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": "dark" if dark else "light"},
                                                   {"name": "prefers-reduced-motion", "value": "reduce" if calm else "no-preference"}])


def tap(p, selector):
    p.wait(f"!!document.querySelector({json.dumps(selector)})")
    p.js(f"document.querySelector({json.dumps(selector)}).scrollIntoView({{block:'center'}})")
    x, y, hit = p.js(f"(function(){{var e=document.querySelector({json.dumps(selector)}),r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,h=document.elementFromPoint(x,y);return [x,y,!!h&&(e===h||e.contains(h))]}})()")
    check(hit, f"{selector} is covered by something else")
    for kind in ("touchStart", "touchEnd"):
        p.call("Input.dispatchTouchEvent", type=kind, touchPoints=[{"x": x, "y": y}] if kind == "touchStart" else [])


SMALL = "Array.from(document.querySelectorAll('button,a')).filter(function(e){var r=e.getBoundingClientRect();return r.width&&(r.height<43.9||r.width<43.9)}).map(function(e){return e.textContent})"


def screen(p, name, where):
    p.wait(f"LOOK.state.screen === {json.dumps(name)}")
    check(p.js("document.documentElement.scrollWidth <= innerWidth"), f"{where} {name}: scrolls sideways")
    small = p.js(SMALL)
    check(not small, f"{where} {name}: tap targets under 44 px: {small}")
    check(p.js("!!document.querySelector('h1') && document.title.length > 5"), f"{where} {name}: no heading or title")


def start(b, dark=False, calm=False, width=390, height=844):
    p = b.page()
    media(p, dark, calm)
    p.call("Emulation.setDeviceMetricsOverride", width=width, height=height, deviceScaleFactor=2, mobile=True)
    p.open("look/index.html")
    p.wait("document.documentElement.dataset.ready === '1'")
    return p


def done(p, where):
    out = p.js("performance.getEntriesByType('resource').map(function(e){return e.name}).filter(function(n){return n.indexOf(location.origin) !== 0 && n.indexOf('data:') !== 0})")
    check(not out, f"{where}: asked another server for {out}")
    check(p.js("navigator.serviceWorker.getRegistrations().then(function(r){return r.length})") == 0, f"{where}: registered a service worker")
    check(p.js("localStorage.length") == 0, f"{where}: wrote to storage")
    check(not p.errors, f"{where}: page errors {p.errors}")


def right(b):
    where = "right answer"
    p = start(b, width=375, height=667)
    screen(p, "today", where)
    check("23 days until your exam" in p.js("document.getElementById('tram').getAttribute('aria-label')") and "9 of 10 today" in p.js("document.body.innerText"), "today: no days to the exam or no progress")
    tap(p, "[data-go=learn]"); screen(p, "learn", where)
    names = p.js("Array.from(document.querySelectorAll('[data-lesson]')).map(function(e){return e.dataset.lesson})")
    check(names == p.js("LESSON_ORDER.drive"), "learn: the lessons are not in the app's order")
    text = p.js("Array.from(document.querySelectorAll('[data-lesson]')).map(function(e){return e.getAttribute('aria-label')}).join()")
    check(all(w in text for w in ("Done, 9 of 10 right", "Read, 7 of 9 right", "Next lesson", "Not started")), "learn: a state is not said in words")
    tap(p, "[data-lesson='Traffic controllers']")
    check("Next lesson" in p.js("document.getElementById('plate').innerText"), "learn: a tapped tile does not say its name and state")
    check(p.js("document.querySelector('.soon').textContent") == "Next", "learn: the dotted tile does not say Next")
    tap(p, "[data-lesson=Priority]"); tap(p, "#plate [data-act=go-lesson]"); screen(p, "lesson", where)
    step = p.js("(function(){var s=LESSONS.drive.Priority.filter(function(s){return s.scene==='turnStraight'})[0];return [s.h,s.t,s.why,s.src]})()")
    text = p.js("document.querySelector('main').textContent")
    check(all(s in text for s in step[:3]) and p.js("document.querySelector('.src').href") == step[3], "lesson: not the app's own text and source")
    tap(p, "[data-act=go-question]"); screen(p, "question", where)
    q = p.js("(function(){var q=DRIVE.QUESTIONS.filter(function(q){return q&&/^You turn right. A cyclist on the separate/.test(q.q)})[0];return [q.q,q.o,q.c,q.e,q.source]})()")
    check(p.js("document.getElementById('q').textContent") == q[0], "question: text differs from the app")
    check(p.js("Array.from(document.querySelectorAll('.target')).map(function(e){return e.tagName + ' ' + e.getAttribute('aria-label')})") == ["BUTTON You go first", "BUTTON The cyclist goes first"], "question: the car and the rider are not two named buttons")
    check(p.js("document.querySelectorAll('.crack').length") == 0 and "goes first." not in p.js("document.getElementById('scene').getAttribute('aria-label')"), "question: the picture gives the answer away")
    p.wait("LOOK.stage().last && LOOK.stage().last.car > -2.5")
    check(p.js("(function(){var a=document.querySelectorAll('.target'),s=document.getElementById('scene').getBoundingClientRect();return Array.from(a).every(function(e){var r=e.querySelector('span').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=s.top&&r.bottom<=s.bottom})})()"), "question: a label is outside the picture")
    tap(p, f"[data-ans='{q[2]}']")
    check(p.js("document.querySelectorAll('.ember').length") <= 1, "right answer: more than one tile glows")
    p.wait("!!document.getElementById('verdict')", 8)
    text = p.js("document.getElementById('panel').textContent")
    check("Correct." in text and q[3] in text and p.js("document.querySelector('.src').href") == q[4], "right answer: no reason or source")
    p.wait("document.getElementById('live').textContent.indexOf('Correct.') === 0")
    p.wait("Array.from(document.querySelectorAll('.veil')).every(function(e){return e.style.opacity === '0'})", 5)
    screen(p, "question", where + " shown")
    tap(p, "[data-act=go-result]"); screen(p, "result", where)
    check("8 out of 10" in p.js("document.querySelector('h1').textContent"), "result: score is not 8 out of 10")
    check(p.js("document.getElementById('drop').offsetWidth > 2.8 * document.querySelector('.set .mini').offsetWidth"), "result: the new tile is not the big one")
    check(p.js("!document.querySelector('[data-act=go-words]')"), "result: still links to a demo question")
    tap(p, "[data-act=go-learn]"); screen(p, "learn", where + " after")
    check("4 of 27 done" in p.js("document.querySelector('main').innerText"), "learn: the new tile is not counted")
    tap(p, "[data-act=go-finished]"); screen(p, "finished", where)
    check(p.js("document.querySelectorAll('.mini').length") == 27 and p.js("!!document.querySelector('.light')"), "finished wall: not 27 tiles and a light")
    p.wait("document.getElementById('greenlight').style.opacity === '1'", 6)
    p.wait("LOOK.clock.list.length === 0", 8)
    check(p.js("(function(){var r=document.querySelector('.rider').getBoundingClientRect(),l=document.querySelector('.light').getBoundingClientRect();return r.right>l.left+l.width*.8&&r.left>=0})()"), "finished wall: he does not reach the light")
    tap(p, "[data-act=mock]")
    check("mock exam" in p.js("document.getElementById('note').textContent"), "finished wall: the mock exam button says nothing")
    p.js("LOOK.go('words')"); screen(p, "words", where)
    w = p.js("(function(){var q=DRIVE.QUESTIONS.filter(function(q){return q&&/only amber is flashing/.test(q.q)})[0];return [q.q,q.o,q.c,q.e]})()")
    check(p.js("document.getElementById('q').textContent") == w[0] and p.js("Array.from(document.querySelectorAll('.ans>span')).map(function(e){return e.textContent})") == w[1], "written answers: text differs from the app")
    tap(p, f"[data-word='{(w[2] + 1) % 4}']")
    text = p.js("document.querySelector('main').textContent")
    check("Wrong." in text and w[3] in text and "Not this" in text, "written answers: the wrong answer is not explained")
    check("Right" in p.js("document.querySelector('.ans.good').textContent") and p.js("!!document.querySelector('.ans.good svg') && !!document.querySelector('.ans.bad svg')"), "written answers: right and wrong differ by colour alone")
    check(p.js("document.elementFromPoint(document.querySelector('.back').getBoundingClientRect().left+20, 22) === document.querySelector('.back')"), "written answers: Stop has scrolled out of reach")
    check("Next question" in text, "written answers: no Next question")
    lamp = p.js("""(function(){ var box = document.getElementById('amber').getBoundingClientRect(), n = 0;
      document.querySelectorAll('#amber canvas').forEach(function(c){ if (n > 40 || !c.width) return; var r = c.getBoundingClientRect(), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, m = 0;
        for (var y = 0; y < c.height; y += 2) for (var x = 0; x < c.width; x += 2){ var i = (y * c.width + x) * 4, Y = r.top + y * r.height / c.height; if (d[i + 3] > 200 && d[i] > 210 && d[i + 1] > 140 && d[i + 1] < 215 && d[i + 2] < 90 && Y > Math.max(60, box.top) && Y < Math.min(innerHeight, box.bottom)) m++; } n = Math.max(n, m); });
      return n; })()""")
    check(lamp > 40, f"written answers: the lit amber lamp is out of the picture ({lamp})")
    tap(p, "[data-act=go-question]"); screen(p, "question", where + " next")
    done(p, where)


def wrong(b):
    where = "wrong answer, dark, reduced motion"
    p = start(b, dark=True, calm=True)
    screen(p, "today", where)
    tap(p, "[data-act=go-lesson]"); screen(p, "lesson", where)
    tap(p, "[data-act=go-question]"); screen(p, "question", where)
    tap(p, "[data-ans='0']")
    p.wait("!!document.getElementById('verdict')", 3)
    check(p.js("LOOK.clock.list.length") == 0, "reduced motion: something still moves")
    check(p.js("LOOK.stage().last.brake === true && document.querySelectorAll('.crack').length === 1"), "wrong answer: no braking cyclist or no broken tile")
    check(p.js("(function(){var c=document.querySelector('.crack'),r=c.getBoundingClientRect(),s=LOOK.stage(),b=s.box.getBoundingClientRect(),q=JUNCTION.pr(4.9,s.last.bike+5),x=b.left+(q[0]-s.left)*s.k,y=b.top+(q[1]-s.up)*s.k;return x>r.left&&x<r.right&&y>r.top+20&&y<r.bottom-20&&c.style.zIndex==='0'})()"), "wrong answer: the broken tile is not under the place where they meet")
    check("Wrong. The cyclist had to brake." in p.js("document.getElementById('live').textContent"), "wrong answer: not announced")
    tap(p, "[data-act=retry]"); tap(p, "[data-ans='1']")
    p.wait("(document.getElementById('verdict')||{}).textContent.indexOf('Correct.') === 0", 3)
    check(p.js("document.querySelectorAll('.ember, #scene .shine').length") == 0, "reduced motion: a flash over the picture")
    check("first answer" in p.js("document.getElementById('panel').textContent"), "second try: does not say that the first answer counts")
    tap(p, "[data-act=go-result]"); screen(p, "result", where)
    check("7 out of 10" in p.js("document.querySelector('h1').textContent"), "result: a second try changed the score")
    done(p, where)


def traffic(b):
    p = start(b)
    bad = p.js("""(function(){
      var out = [], CAR = 2.35, HALF = 1.01, BIKE = 2.2, X = LOOK.bikeX;           /* half length and half width of the car, half a bike */
      function corners(c){ var a = c.h * Math.PI / 180, s = Math.sin(a), k = Math.cos(a), o = [], i, j; for (i = -8; i <= 8; i++) for (j = -4; j <= 4; j++){ var v = CAR * i / 8, u = HALF * j / 4; o.push([c.x + u * k + v * s, c.y - u * s + v * k]); } return o; }
      ["arrive", "right", "wrong", "lesson"].forEach(function(n){ var P = LOOK.plays[n];
        for (var t = 0; t <= P.ms / 1000 + .001; t += .02){ var o = P.at(t), c = LOOK.onPath(o.car), k = corners(c), at = n + " " + t.toFixed(2) + ": ";
          if (k.some(function(q){ return Math.abs(q[0] - X) < .35 && Math.abs(q[1] - o.bike) < BIKE; })) out.push(at + "car and cyclist touch");
          if (k.some(function(q){ return q[0] < 0; })) out.push(at + "car over the centre line");
          if (k.some(function(q){ return q[0] > 7.3 && (q[1] < JUNCTION.N || q[1] > JUNCTION.M); })) out.push(at + "car outside the near lane of the side street");
          if (k.some(function(q){ return q[0] > 3.1 && q[0] < 6 && q[1] < JUNCTION.N && Math.hypot(q[0] - 6, q[1] + 3 - JUNCTION.N) < 2.95; })) out.push(at + "car over the kerb");
          var on = k.some(function(q){ return q[0] > 3.8 && q[0] < 5.8; });
          if (on && n !== "wrong" && o.bike < 2) out.push(at + "car on the cycle path before the cyclist is past");
          if (o.walk != null && k.some(function(q){ return Math.abs(q[0] - LOOK.walkX) < .6 && Math.abs(q[1] - o.walk) < .6; })) out.push(at + "car and walker touch");
          if (o.walk != null && (LOOK.walkX - .45 < 5.8 || LOOK.walkX + .45 > 7.5)) out.push(at + "walker off the line of the pavement");
          if (on && o.walk != null && o.walk < 3) out.push(at + "car on the cycle path before the walker is past");
          if (o.tip && (o.bike < 5 || k.some(function(q){ return q[0] > 3.8 && q[0] < 5.8 && q[1] > o.bike; }))) out.push(at + "a hand off the bars in front of the car");
          if (o.other != null && k.some(function(q){ return q[0] < -.4 && Math.abs(q[1] - o.other) < 2.4; })) out.push(at + "cars touch"); } });
      var w = LOOK.plays.wrong.at(2.3); if (!w.brake || w.skid !== 1) out.push("wrong: the cyclist does not end up braked");
      return out.slice(0, 6); })()""")
    check(not bad, f"traffic: {bad}")
    spill = p.js("""(function(){ var s = LOOK.stage(), P = LOOK.plays.arrive, bad = []; LOOK.go('question', true); LOOK.clock.manual = true; LOOK.clock.list = []; s = LOOK.stage();
      for (var t = 0; t <= P.ms / 1000; t += .05){ s.put(P.at(t), t); var low = s.box.getBoundingClientRect().bottom; document.querySelectorAll('.target span').forEach(function(e){ if (getComputedStyle(e).visibility !== 'hidden' && e.getBoundingClientRect().bottom > low + 1) bad.push(e.textContent + ' ' + t.toFixed(2)); }); }
      return bad.concat(Array.from(document.querySelectorAll('.target span')).filter(function(e){ return getComputedStyle(e).visibility === 'hidden'; }).map(function(e){ return e.textContent + ' stays hidden'; })); })()""")
    check(not spill, f"question: a label lies over the question text: {spill}")
    # the room between you and him when you are wrong: on the ground, in metres, and in what is drawn, pixel by pixel
    p.js("LOOK.go('question', true); LOOK.clock.manual = true; LOOK.clock.list = []")
    gap = p.js("""(function(){
      var W = LOOK.plays.wrong, X = LOOK.bikeX, least = 99, touch = 0, ahead = 0, s = LOOK.stage();
      function rect(cx, cy, h, u0, u1, v0, v1){ var a = h * Math.PI / 180, S = Math.sin(a), K = Math.cos(a), o = []; for (var i = 0; i <= 20; i++) for (var j = 0; j <= 10; j++){ if (i % 20 && j % 10) continue; var v = v0 + (v1 - v0) * i / 20, u = u0 + (u1 - u0) * j / 10; o.push([cx + u * K + v * S, cy - u * S + v * K]); } return o; }
      for (var t = 0; t <= 2.301; t += .02){ var o = W.at(t), c = LOOK.onPath(o.car), a = rect(c.x, c.y, c.h, -1.01, 1.01, -2.35, 2.35), b = rect(X, o.bike, 0, -.85, .85, -2.2, 2.1), d = 99; a.forEach(function(p){ b.forEach(function(q){ d = Math.min(d, Math.hypot(p[0] - q[0], p[1] - q[1])); }); }); least = Math.min(least, d); ahead = d; }
      function mask(e){ var m = new DOMMatrix(getComputedStyle(e).transform); return {x:Math.round(m.e * e.width / e.offsetWidth), y:Math.round(m.f * e.width / e.offsetWidth), w:e.width, h:e.height, d:e.getContext("2d").getImageData(0, 0, e.width, e.height).data}; }
      function solid(m, x, y){ x -= m.x; y -= m.y; return x >= 0 && y >= 0 && x < m.w && y < m.h && m.d[(y * m.w + x) * 4 + 3] > 200; }
      var room = 999; for (t = 0; t <= 2.301; t += .1){ s.put(W.at(t), t); var A = mask(s.car), B = mask(s.bike), n = 0; for (var y = B.y; y < B.y + B.h; y += 2) for (var x = B.x; x < B.x + B.w; x += 2) if (solid(B, x, y) && solid(A, x, y)) n++; touch = Math.max(touch, n); }
      for (x = B.x; x < B.x + B.w; x += 2){ var top = -1, low = -1; for (y = B.y; y < B.y + B.h; y++) if (solid(B, x, y)){ top = y; break; } for (y = A.y + A.h; y > A.y; y--) if (solid(A, x, y)){ low = y; break; } if (top > 0 && low > 0) room = Math.min(room, top - low); }
      return [least, ahead, touch, room / (s.car.width / s.car.offsetWidth)]; })()""")
    print("wrong answer: smallest gap %.2f m, %.2f m where they stop, %d drawn pixels touch, %.0f px of street between them" % tuple(gap))
    check(gap[0] >= 1.75 and gap[1] >= 3, f"wrong answer: car and cyclist come too close: {gap}")
    check(gap[2] == 0 and gap[3] >= 20, f"wrong answer: the drawings touch: {gap}")
    p.js("document.documentElement.style.fontSize = '200%'")
    for s in ("today", "learn", "lesson", "question", "words", "result", "finished"):
        p.js(f"LOOK.go('{s}', true)")
        check(p.js("document.documentElement.scrollWidth <= innerWidth"), f"200% text, {s}: scrolls sideways")
        check(not p.js(SMALL) and p.js("Array.from(document.querySelectorAll('.target')).every(function(e){return e.offsetWidth>=44})"), f"200% text, {s}: a tap target is too small")
    done(p, "traffic")


def main():
    began = time.time()
    with Browser() as b:
        for part in (right, wrong, traffic):
            try:
                part(b)
            except Exception as e:
                failures.append(f"{part.__name__}: {e}")
            b.close_pages()
    for f in failures:
        print("FAIL", f)
    print(f"look: {'ok' if not failures else 'failed'} in {time.time() - began:.0f} s")
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    main()
