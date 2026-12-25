/* Small pictures: one for each of the 27 lessons, the light, the big cyclist, the tram. Units: a 100 by 100 field, middle at 0,0 */
(function(){
"use strict";
var P = window.PAINT, el = P.el, poly = P.poly;
function sh(b, x0, x1, y){ b.wash("M" + x0 + " " + y + "Q" + (x0 + x1) / 2 + " " + (y - 4) + " " + x1 + " " + y + "Q" + (x0 + x1) / 2 + " " + (y + 6) + " " + x0 + " " + y + "Z", .5, {a:.45, streak:.2, pool:0}); }
function grass(b, x0, x1, y){ for (var x = x0; x < x1; x += 5) b.line("M" + x + " " + y + "Q" + (x + 1) + " " + (y - 4) + " " + (x + 3) + " " + (y - 6), 1, {tone:.6, wob:0}); }
function text(b, s, x, y, size, col, sans){ if (b instanceof P.Pounce || b instanceof P.Press) return; var c = b.c, p = b.tr([x, y]), k = Math.hypot(b.t[0], b.t[1]); c.save(); c.fillStyle = col || b.m.ink; c.font = "700 " + size * k + "px " + (sans ? "'Atkinson Hyperlegible Next'" : "'Grenze Gotisch'"); c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(s, p[0], p[1]); c.restore(); }
function post(b, x, y0, y1){ b.body("M" + (x - 1.6) + " " + y0 + "L" + (x + 1.6) + " " + y0 + "L" + (x + 1.6) + " " + y1 + "L" + (x - 1.6) + " " + y1 + "Z", .3, .8); }
/* a car from the side, facing right; w is its colour depth */
function sidecar(b, t, o){ o = o || {}; var n = b.mode === "night" ? .1 : (t > .5 ? .2 : .8);
  sh(b, -44, 48, 16);
  b.body("M-41 12Q-44 0 -39 -5L-30 -8Q-24 -23 -14 -24L6 -24Q14 -23 23 -8Q37 -7 41 -1Q43 6 41 12Z", t, 1.5, {dir:.1});
  b.wash("M-25 -8Q-20 -19 -13 -20L-5 -20L-5 -8Z", t > .5 ? .05 : .75, {streak:.25}); b.wash("M-1 -20L5 -20Q11 -19 18 -8L-1 -8Z", t > .5 ? .05 : .75, {streak:.25});
  if (o.hat){ b.wash("M-1.5 -13L11 -13L8 -14.4L7.4 -18.6L2 -18.6L1.6 -14.4Z", .95, {flat:1}); b.wash(el(4.6, -10.4, 2.4, 2.6), .3, {flat:1}); }
  b.line("M-38 -2Q0 -5 39 -2M-3 -8L-3 9M4 -4H9", .8, {tone:n});
  [-24, 25].forEach(function(x){ b.wash(el(x, 12, 9, 9), 1, {flat:1}); b.line(el(x, 12, 9, 9), 1); b.wash(el(x, 12, 4.6, 4.6), .06, {flat:1}); b.line("M" + (x - 4) + " 12H" + (x + 4) + "M" + x + " 8V16", .7, {tone:.7}); });
  b.body(el(40, 0, 2, 3), 0, .7, {color:b.m.window || null}); b.wash("M-42 -3L-39 -3L-39 2L-42 2Z", .4, {red:1, flat:1});
}
function head(b, mood){
  var i, a;
  /* ruff */
  b.body(el(-2, -101, 17, 6.4, -.06), 0, 1.3, {}); for (i = 0; i < 17; i++){ a = i / 17 * 6.283; b.line("M" + (-2 + Math.cos(a) * 6) + " " + (-101 + Math.sin(a) * 2) + "L" + (-2 + Math.cos(a) * 15.6) + " " + (-101 + Math.sin(a) * 5.6), .9, {tone:.6, wob:0}); }
  /* a face with an opinion */
  b.body("M-10 -106R-12 -118 -8 -126 6 -126 9 -119 14 -114 9.6 -112 9 -106 2 -103Z", .04, 1.3, {});
  b.line(mood === "glare" ? "M5.6 -118.4L10 -117.8" : mood === "tip" ? "M5.6 -118.4Q7.6 -120.4 9.4 -118.2" : "M6.4 -118.6L9 -118.4", 2); b.line(mood === "glare" ? "M1.6 -124.4L10.8 -119.8" : mood === "tip" ? "M3 -124.4Q6.6 -127.4 10 -123.6" : "M3.4 -122.6Q7 -124.4 10 -121.6", mood === "glare" ? 2.2 : 1.5); b.line(mood === "tip" ? "M3 -112.4R7.6 -109 13.6 -113" : "M4 -110.6R7.6 -112.4 13 -110", 2.2); if (mood === "glare") b.line("M5 -107.6Q8 -109.6 11 -107.4", 1.3); b.body("M4 -106L10 -107L7.4 -100Z", .8, .7); b.wash(el(3, -113.4, 2.6, 1.8), .1, {red:1, a:mood === "glare" ? 1 : .5, streak:0, pool:0});
  b.wash("M-11 -106R-16 -114 -11 -124 -4 -124 -5 -114 -7 -106Z", .75, {}); b.line("M-6 -122R-8 -114 -10 -106M-10 -122R-13 -114 -12 -107", .9, {tone:.2});
  if (mood === "tip") b.body("M-12 -121R-10 -131 -1 -133 7 -129 7 -124 -2 -126Z", .75, 1);
  /* hat and plume: off for a driver who waited, bald of its feather after an emergency stop */
  function hat(){
  b.body("M-14 -126L-10 -146Q2 -152 12 -145L14 -127Z", .84, 1.5, {dir:1.4}); b.body(el(1, -126, 28, 5.6, -.07), .92, 1.5, {}); b.body("M-13.6 -132Q0 -127 14 -133L14 -128Q0 -122 -14 -127Z", .5, .8, {red:1});
  if (mood === "glare") b.line("M-8 -136R-13 -141 -14 -146M-10 -138L-15 -139", 1.6, {tone:.05}); else {
  b.body("M-8 -138R-22 -156 -42 -150 -50 -136 -38 -140 -40 -130 -28 -134 -12 -130Z", .06, 1.3, {dir:.5}); b.line("M-10 -133R-24 -146 -44 -141M-20 -146L-24 -136M-28 -149L-32 -137M-14 -141L-17 -133", .9, {tone:.6});
  }
  }
  if (mood !== "tip") return hat();
  b.at(13, -24, 1, function(){ b.at(0, -128, 1, function(){ b.at(0, 128, 1, hat); }, .3); });
  if (b.mode === "night") b.line("M20 -66R46 -84 46 -112 37 -139", 14.4, {taper:0}); /* cream edge, or his sleeve is lost in the dark */
  b.line("M20 -66R46 -84 46 -112 37 -139", 11, {tone:.8, taper:0}); b.line("M50 -106R49 -120 43 -134", 1.2, {tone:.3}); b.body("M32 -138L44 -142L43 -133L34 -130Z", 0, .9); b.body(el(37, -144, 6, 5), .06, 1.1);
}
/* close by, and always about the rule. "tip": thanks to a driver who waited. "sign": he points at what still counts.
   "judge": the heron takes over when you were wrong, in the man's own ruff. "sigh": the same heron, looking away. "glare": he had to brake */
function judge(b, away){
  b.body("M-46 -54R-44 -78 -24 -92 2 -88 16 -76 22 -54Z", .5, 1.6, {dir:-.6, bw:6}); b.line("M-38 -56R-30 -76 -12 -82M-26 -56R-20 -70 -4 -76M-12 -56R-6 -64 6 -68", 1.3, {tone:.95});
  b.body("M-14 -84R-4 -96 -10 -106 -16 -118 -14 -134 2 -138 6 -128 0 -120 6 -106 10 -92 6 -82Z", .05, 1.5, {dir:1.4}); b.line("M-2 -114L0 -108M1 -106L4 -99M4 -96L5 -90", 1.4, {tone:.7});
  b.body(el(-2, -88, 21, 7, -.05), 0, 1.3); for (var i = 0; i < 17; i++){ var a = i / 17 * 6.283; b.line("M" + (-2 + Math.cos(a) * 8) + " " + (-88 + Math.sin(a) * 2.4) + "L" + (-2 + Math.cos(a) * 19) + " " + (-88 + Math.sin(a) * 6), .9, {tone:.6, wob:0}); }
  b.body("M-16 -130R-15 -143 -2 -146 11 -141 12 -130 4 -124 -8 -124Z", .04, 1.5); b.body("M8 -139L" + (away ? "50 -146" : "46 -118") + "L7 -127Z", .3, 1.3, {color:b.m.yellow, streak:.2, pool:0}); b.line(away ? "M9 -133L42 -142" : "M9 -132L38 -120", 1);
  b.body("M9 -143R0 -150 -18 -144 -40 -128 -46 -114 -28 -126 -12 -134 2 -139Z", .92, 1.1);
  if (away) b.line("M-3 -134Q1 -130.6 5.4 -133.6", 2); else { b.wash(el(2, -133.6, 4.2, 3.8), 0, {color:b.m.yellow, streak:0, pool:0}); b.wash(el(3, -132.8, 1.8, 2), 1, {flat:1}); b.line("M-5 -139.6L9.4 -134.6", 2.6); }
}
function bust(b, mood){
  if (mood === "judge" || mood === "sigh") return judge(b, mood === "sigh");
  if (mood === "sign") return b.at(-9, 0, 1, function(){ man(b, "");
    b.body("M46.6 -118L50 -118L50 -54L46.6 -54Z", .3, 1); b.body(poly([[30, -142], [67, -142], [48.5, -111]], 4), .5, 1.5, {red:1}); b.body(poly([[38, -137.4], [59, -137.4], [48.5, -120]], 2), 0, .8, {});
    b.line("M18 -72R30 -66 38 -72 46 -84", 11, {tone:.8, taper:0}); b.body("M39 -84L50 -78L53 -86L43 -91Z", 0, .9); b.body(el(49, -91, 5.4, 4.8), .06, 1.1); });
  man(b, mood);
}
function man(b, mood){
  b.body("M-42 -54R-38 -84 -18 -97 4 -97 22 -88 30 -54Z", .8, 1.6, {dir:1.4, bw:6}); for (var i = 0; i < 4; i++) b.wash(el(13 + i * .6, -88 + i * 9, 1.7, 1.7), 0, {flat:1});
  b.body("M-44 -54R-42 -84 -22 -99 -8 -98 -10 -84 -20 -54Z", .52, 1.5, {red:1, dir:1.3}); b.line("M-16 -92R-28 -78 -30 -56", 1.2, {red:1, tone:1});
  head(b, mood);
}
/* the big cyclist: rides to the right, 200 wide, wheels on y = 30 */
function burgher(b, o){
  o = o || {}; var k = {tone:b.mode === "night" ? 0 : 1}, i, a;
  sh(b, -80, 92, 31);
  [-44, 46].forEach(function(x){ b.line(el(x, 0, 29, 29), 3.2); b.line(el(x, 0, 25.4, 25.4), .8, {tone:b.mode === "night" ? .15 : .5}); for (i = 0; i < 14; i++){ a = i / 14 * 6.283 + .1; b.line("M" + (x + Math.cos(a) * 3) + " " + Math.sin(a) * 3 + "L" + (x + Math.cos(a + .1) * 25) + " " + Math.sin(a + .1) * 25, .6, {tone:b.mode === "night" ? .15 : .6, wob:.1}); } b.body(el(x, 0, 3.6, 3.6), .5, 1); });
  /* far leg, far crank */
  b.line("M-12 -52R8 -42 4 -18", 11, {tone:.95}); b.line("M4 -20L-6 -12", 5, {tone:.12}); b.line("M-10 -9L4 -9", 4, k); b.line("M-4 6L-3 -8", 2, k);
  /* frame, all swan neck and gloss */
  b.line("M46 0Q42 -26 33 -48L31 -58", 3.6); b.line("M34 -44R14 -22 -4 6", 3.8); b.line("M-17 -46L-4 6", 3.4); b.line("M-44 0L-15 -34", 2.2); b.line("M-44 0L-4 6", 2.4);
  b.body("M-50 -5Q-46 -9 -38 -7L0 -3Q8 6 0 14L-40 7Q-50 6 -50 -5Z", .8, 1, {dir:.1}); b.line("M-42 -3L-4 1", 1, {tone:.15});
  b.line(el(-44, 0, 33, 33, 0, 3.35, 5.7), 2.8); b.line(el(46, 0, 33, 33, 0, 3.6, 5.5), 2.8); b.wash("M-74 -8L-78 -9L-78 0L-74 1Z", .5, {red:1});
  b.line("M-20 -37L-74 -37M-70 -37L-46 -2", 2.2);
  b.body("M-25 -49Q-16 -54 -2 -48Q-10 -44 -16 -44Q-24 -44 -25 -49Z", .9, 1);
  /* crate and its passenger */
  if (o.heron) window.JUNCTION.heron(b, -56, -46, 1.7, true);
  b.body("M-78 -60L-32 -60L-34 -38L-76 -38Z", .22, 1.5, {dir:0}); b.line("M-77 -53H-33M-77 -46H-34M-64 -60L-63 -38M-48 -60L-48 -38", 1.3); b.hatch("M-46 -60L-32 -60L-34 -38L-47 -38Z", 1.2, 3.4, .7, {tone:.7});
  /* cloak, streaming */
  b.body("M-6 -99R-24 -96 -44 -86 -66 -88 -58 -76 -66 -66 -46 -66 -26 -58 -10 -56 -2 -76Z", .5, 1.6, {red:1, dir:.4, bw:6}); b.line("M-12 -94R-30 -84 -56 -80M-12 -84R-28 -74 -52 -70M-10 -72R-20 -66 -34 -64", 1.2, {tone:1, red:1});
  /* breeches, stocking, shoe */
  b.body("M-24 -50R-22 -62 -8 -62 10 -56 24 -44 22 -34 12 -32 -6 -40Z", .86, 1.5, {dir:.5, bw:5}); b.line("M-14 -56R2 -52 16 -38M-10 -60R6 -56 21 -41M-18 -52R-4 -46 10 -34", 1.1, {tone:b.mode === "night" ? .15 : .3});
  b.line("M17 -38R14 -14 6 12", 8, {tone:.04}); b.line("M20.6 -36R18 -12 10 12M13 -38R10 -16 3 10", 1.1); b.body("M12 -40L23 -38L22 -32L11 -34Z", .55, .9, {red:1});
  b.line("M-4 6L4 18", 2.6); b.body("M-2 12L10 11Q14 16 22 17L22 21L-3 21Z", 1, .8); b.body("M4 11L10 9L11 14L5 15Z", 0, .7);
  /* doublet */
  b.body("M-18 -60R-20 -80 -14 -98 2 -99 9 -84 9 -62 -4 -56Z", .78, 1.6, {dir:1.4, bw:5}); for (i = 0; i < 5; i++) b.wash(el(6 - i * .4, -91 + i * 6.6, 1.3, 1.3), 0, {flat:1}); b.line("M-17 -64Q-4 -58 9 -65", 2.4, {tone:.05});
  /* arm to the bars */
  b.line("M22 -57Q30 -66 34 -58L20 -56", 2.8); if (o.mood !== "tip"){ b.line("M-4 -92R4 -76 20 -62", 11, {tone:.9, taper:.2}); b.line("M-1 -94R9 -78 22 -66", 1.1, {tone:b.mode === "night" ? .1 : .3}); b.body("M14 -70L21 -64L16 -57L9 -64Z", 0, .9); b.body(el(22, -59, 4, 3.4), .1, 1); }
  head(b, o.mood);
}
/* tram 23, 300 long, rails on y = 0, going right */
function tram(b, num){
  var i, ink = {tone:b.mode === "night" ? 0 : .9}, on = b.m.window;
  b.wash("M-150 1L150 1L142 5L-144 5Z", .9, {a:.5});
  b.line("M-30 -62L-18 -78L-34 -78M-18 -78L6 -78", 1.8);
  [[-148, -54], [-50, 44], [48, 146]].forEach(function(s, j){
    var x0 = s[0], x1 = s[1], d = j === 2 ? "M" + x0 + " -4L" + x0 + " -58L" + (x1 - 26) + " -58Q" + (x1 - 8) + " -54 " + (x1 - 2) + " -26Q" + x1 + " -10 " + (x1 - 4) + " -4Z" : j === 0 ? "M" + x1 + " -4L" + x1 + " -58L" + (x0 + 14) + " -58Q" + (x0 + 2) + " -56 " + x0 + " -30L" + (x0 + 2) + " -4Z" : "M" + x0 + " -4L" + x0 + " -58L" + x1 + " -58L" + x1 + " -4Z";
    b.body(d, .08, 1.6, {dir:.02, streak:.25});
    b.wash("M" + (x0 + (j ? 0 : 2)) + " -20L" + (x1 - (j === 2 ? 1 : 0)) + " -20L" + (x1 - (j === 2 ? 4 : 0)) + " -5L" + (x0 + (j ? 0 : 3)) + " -5Z", .82, {dir:.02});
    b.line("M" + x0 + " -58.6L" + (x1 - (j === 2 ? 24 : 0)) + " -58.6", 3);
    var xs = j === 2 ? [4, 27, 50] : [j ? 5 : 9, 30, 53, 74];
    xs.forEach(function(u, n){ var w = 18, x = x0 + u, door = n === 1;
      b.wash("M" + x + " -49L" + (x + w) + " -49L" + (x + w) + " " + (door ? -7 : -26) + "L" + x + " " + (door ? -7 : -26) + "Z", on ? 0 : .6, on ? {color:on, pool:0, streak:0} : {streak:.4, dir:.8}); b.line("M" + x + " -49L" + (x + w) + " -49L" + (x + w) + " " + (door ? -7 : -26) + "L" + x + " " + (door ? -7 : -26) + "Z", 1, {taper:0});
      if (door){ b.line("M" + (x + 9) + " -49V-7", 1); return; }
      /* passengers in hats and ruffs */
      var hx = x + 9, q = (j + n) % 3; b.wash("M" + (hx - 7) + " -26Q" + (hx - 6) + " -33 " + hx + " -33Q" + (hx + 6) + " -33 " + (hx + 7) + " -26Z", .95, {flat:1}); b.wash(el(hx, -33.4, 5.4, 1.7), 0, {flat:1}); b.wash(el(hx, -37.4, 2.9, 3.3), .12, {flat:1});
      if (q === 0) b.wash("M" + (hx - 8) + " -39.6L" + (hx + 8) + " -39.6L" + (hx + 3.6) + " -41L" + (hx + 3.2) + " -45.4L" + (hx - 3.2) + " -45.4L" + (hx - 3.6) + " -41Z", .97, {flat:1}); else if (q === 1) b.wash("M" + (hx - 4) + " -36R" + (hx - 4.6) + " -42 " + hx + " -43 " + (hx + 4.6) + " -42 " + (hx + 4) + " -36L" + (hx + 2.6) + " -39L" + (hx - 2.6) + " -39Z", 0, {flat:1}); else b.wash("M" + (hx - 3) + " -38Q" + (hx - 3) + " -42.4 " + hx + " -42.4Q" + (hx + 3.6) + " -42 " + (hx + 3) + " -38Z", .8, {flat:1}); });
  });
  /* driver's window and destination */
  b.wash("M124 -49Q132 -48 139 -26L124 -26Z", on ? .15 : .7, {streak:.4}); b.line("M124 -49Q132 -48 139 -26L124 -26Z", 1);
  [-52, 46].forEach(function(x){ b.body("M" + (x - 3) + " -57H" + (x + 3) + "V-5H" + (x - 3) + "Z", .75, .8); b.line("M" + (x - 1) + " -56V-6M" + (x + 1.2) + " -56V-6", .7, {tone:.2}); });
  [-128, -106, -12, 8, 70, 104].forEach(function(x){ b.wash(el(x, -2, 6.4, 6.4), .98, {flat:1}); b.wash(el(x, -2, 2.4, 2.4), .3, {flat:1}); });
  b.body("M141 -20L145 -20L145 -15L141 -15Z", 0, .7, {color:on || null}); b.wash("M-148 -22L-145 -22L-145 -15L-148 -15Z", .4, {red:1, flat:1});
}
/* houses in a row, seen from the front, base at y = 0 */
function row(b, list, x){ list.forEach(function(h){ var w = h[0], H = h[1], t = h[2], g = h[3], i, j, top = g === "s" ? "L" + [[x, -H], [x + w * .16, -H], [x + w * .16, -H - 6], [x + w * .32, -H - 6], [x + w * .32, -H - 12], [x + w * .68, -H - 12], [x + w * .68, -H - 6], [x + w * .84, -H - 6], [x + w * .84, -H], [x + w, -H]].join("L") : g === "b" ? "L" + x + " " + -H + "Q" + (x + w * .26) + " " + (-H - 1) + " " + (x + w * .3) + " " + (-H - 9) + "Q" + (x + w * .5) + " " + (-H - 19) + " " + (x + w * .7) + " " + (-H - 9) + "Q" + (x + w * .74) + " " + (-H - 1) + " " + (x + w) + " " + -H : "L" + x + " " + -H + "L" + (x + w / 2) + " " + (-H - 15) + "L" + (x + w) + " " + -H;
    var d = ("M" + x + " 0" + top + "L" + (x + w) + " 0Z").replace(/,/g, " "); b.body(d, t, 1.2, {dir:1.4, streak:.25});
    var c = 2, f = 3; for (j = 0; j < f; j++) for (i = 0; i < c; i++){ var a = x + w * (.16 + i * .4), y = -H + 5 + j * (H - 4) / f, ww = w * .27, hh = (H - 4) / f * .58, lit = b.m.window && (i + j * 2 + Math.round(w)) % 3 === 0; b.wash("M" + a + " " + y + "h".replace("h", "L") + (a + ww) + " " + y + "L" + (a + ww) + " " + (y + hh) + "L" + a + " " + (y + hh) + "Z", t > .4 ? .03 : .75, lit ? {color:b.m.window, streak:0, pool:0} : {streak:.2}); b.line("M" + (a + ww / 2) + " " + y + "V" + (y + hh) + "M" + a + " " + (y + hh * .45) + "H" + (a + ww), .6, {tone:t > .4 && !lit ? .7 : .1, wob:0, taper:0}); }
    x += w + 1; }); }
function duck(b, x, y, s, flip, fly){ b.at(x, y, s, function(){ if (fly) b.body("M2 -6R-2 -22 -14 -34 -30 -36 -22 -28 -24 -22 -16 -18 -12 -4Z", .55, 1.2, {dir:1}); b.body("M-14 -2R-12 -9 -2 -8 5 -10 5 -17 11 -19 14 -14 11 -9 12 -2 2 4 -10 3Z", .35, 1.2, {dir:.3}); b.wash("M4.8 -11R5 -18 11 -19 14 -14 11 -10Z", .85, {streak:0}); b.line("M4.6 -10Q8 -8 11.4 -9.4", 1.4, {tone:0}); b.body("M13 -15L19 -13.4L13.4 -12Z", 0, .7, {color:b.m.yellow, streak:0}); b.line("M-10 -5R-4 -8 2 -4 -2 0 -8 0", 1); b.wash(el(10.6, -15.4, .9, .9), 0, {flat:1}); b.line("M-18 4Q-8 7 0 4.6M4 6Q12 8 20 5", 1, {tone:.55}); }, 0, flip); }
function ring(b, r, inner){ b.body(el(0, -6, r, r), .5, 1, {red:1}); b.body(el(0, -6, r * .78, r * .78), inner == null ? 0 : inner, .8, {}); }
function tri(b, y, up){ var k = up ? -1 : 1, a = [[-31, y - 18 * k], [31, y - 18 * k], [0, y + 34 * k]]; b.body(poly(a, 7), .5, 1.2, {red:1}); var c = [[-20.5, y - 12 * k], [20.5, y - 12 * k], [0, y + 22 * k]]; b.body(poly(c, 3), 0, .8); }

/* the 27 lessons, in the app's own order, then the light */
var T = {
"Priority":function(b, o){ b.at(-1, 26, .52, function(){ b.at(0, 14, 1, function(){ burgher(b, {mood:o && o.mood}); }); }); },
"Priority: roundabouts and lights":function(b){ post(b, 0, 20, 46); sh(b, -10, 14, 46); b.body(el(0, -8, 33, 33), .78, 1.4, {dir:.7}); for (var i = 0; i < 3; i++) b.at(0, -8, 1, function(){ b.line(el(0, 0, 18, 18, 0, 1.5, .1), 7, {tone:0, taper:0, wob:0, color:"#FDFDF8"}); b.wash("M10 -4L26 -4L17.6 -15Z", 0, {flat:1, color:"#FDFDF8"}); }, i * 2.094); },
"Priority: special manoeuvres":function(b){ b.at(-26, 26, 1, function(){ row(b, [[34, 42, .5, "s"]], -14); }); b.at(14, 28, .72, function(){ sidecar(b, .1, {hat:1}); }, 0, true); b.line("M-44 41Q0 36 46 41", 1.2, {tone:.5}); },
"Priority: crossings and buses":function(b){ sh(b, -44, 46, 27); b.body("M-42 22L-42 -22Q-42 -27 -36 -27L36 -27Q41 -27 42 -20L43 22Z", .72, 1.5, {dir:.05}); [-37, -21, -5].forEach(function(x){ b.wash("M" + x + " -18H" + (x + 13) + "V-2H" + x + "Z", b.m.window ? 0 : .05, b.m.window ? {color:b.m.window, streak:0} : {}); b.wash("M" + (x + 3) + " -2Q" + (x + 6.5) + " -9 " + (x + 10) + " -2Z", .9, {flat:1}); b.wash(el(x + 6.5, -9.5, 2.4, 2.8), .4, {flat:1}); b.wash("M" + (x + 1.5) + " -11H" + (x + 11.5) + "L" + (x + 8.6) + " -15H" + (x + 4.4) + "Z", .97, {flat:1}); }); b.wash("M12 -18H25V20H12Z", .05); b.line("M18.5 -18V20", 1); b.wash("M29 -18H38Q40 -8 40 0H29Z", .05); b.line("M-41 8H11M26 8H42", 1.6, {tone:.05}); [-25, 31].forEach(function(x){ b.wash(el(x, 22, 8, 8), 1, {flat:1}); b.wash(el(x, 22, 3.6, 3.6), .05, {flat:1}); }); b.wash("M-44 31L46 31L42 43L-48 43Z", .62, {dir:.05}); for (var i = 0; i < 6; i++) b.wash("M" + (-40 + i * 14.4) + " 32L" + (-32 + i * 14.4) + " 32L" + (-35.5 + i * 14.4) + " 42L" + (-43.5 + i * 14.4) + " 42Z", 0, {flat:1, color:"#FDFDF8"}); },
"Traffic controllers":function(b){
  /* as an underdrawing: one clear outline, dot after dot, and the sash */
  if (b instanceof P.Pounce) return b.dots("M-9 -36L-7 -46L8 -46L10 -36" + el(0, -33, 20, 4.4) + "M-7 -28L-6 -20L6 -20L7 -28M6 -17L14 -14L17 -24L15 -40M23 -40L25 -20L18 -5L13 2L14 4L19 14L13 24L15 44L4 44L2 26L-3 26L-4 44L-14 44L-12 24L-20 14L-14 3L-20 4L-21 -6L-14 -14L-6 -17" + el(19, -43, 4.6, 5) + "M-10 -9L11 7", 4, 1.2, {color:b.color});
  sh(b, -18, 22, 44); b.line("M-5 20L-7 42M6 20L8 42", 7, {tone:.08, taper:0}); b.line("M-9.4 22L-10.8 40M9.6 22L11.6 40", 1); b.body("M-14 44L-12 34L-3 34L-3 44ZM4 44L4 34L13 34L16 44Z", .97, .8); b.body("M-14 4R-20 16 -12 25 0 22 12 25 19 16 13 4Z", .86, 1.4, {bw:4}); b.body("M-13 6R-14 -10 -10 -16 10 -16 14 -10 13 6 0 9Z", .72, 1.5, {dir:1.4}); b.body("M-12 -10L-7 -15L13 2L12 8Z", .5, 1, {red:1}); b.body("M-14 2H14V6H-14Z", .05, .8); b.line("M11 -12R20 -20 19 -38", 8, {tone:.75, taper:0}); b.body("M15 -36L23 -36L22 -31L15 -31Z", 0, .8); b.body("M15 -37R14 -43 16 -47 22 -47 23.6 -42 22.6 -37Z", .08, 1.2); b.line("M-11 -12R-20 -2 -15 8", 8, {tone:.75, taper:0}); b.body(el(0, -17, 13, 4.6), 0, 1.1); b.body("M-6 -19R-7 -28 -4 -32 5 -32 7 -26 5 -19Z", .04, 1.1); b.line("M-2 -26H-.6M3 -26H4.4M-3 -22R0 -24 4 -22", 1.4); b.body(el(0, -32, 18, 4.6, .05), .92, 1.2); b.body("M-9 -33L-7 -43Q0 -46 8 -43L10 -33Z", .85, 1.2); b.line("M-9 -35Q0 -32 10 -35", 1.8, {tone:.05}); },
"Convoys and processions":function(b){ b.wash("M-46 14Q0 6 46 14L46 32Q0 38 -46 32Z", .3, {dir:.05}); duck(b, 18, 14, 1.3); duck(b, -9, 19, .74); duck(b, -26, 21, .74); duck(b, -41, 22, .74); b.line("M-44 -14Q-38 -24 -30 -14Q-24 -26 -12 -18Q0 -26 8 -16", 1.1, {tone:.4}); },
"Signs":function(b){ post(b, 0, 16, 46); sh(b, -10, 14, 46); tri(b, -12, false); },
"Ban and order signs":function(b){ post(b, 0, 24, 46); sh(b, -10, 14, 46); ring(b, 33, .74); b.body("M-22 -26L-17 -31L23 9L18 14Z", .5, .8, {red:1}); },
"Warning and road signs":function(b){ post(b, 0, 20, 46); sh(b, -10, 14, 46); tri(b, 4, true); b.wash("M-14 12L-9 12Q-6 1 0 1Q6 1 9 12L14 12L14 15L-14 15Z", .98, {flat:1}); },
"Bikes, plates and bridges":function(b){ b.wash("M-46 26Q0 21 46 26L46 40Q0 44 -46 40Z", .42, {dir:.05}); b.body("M-46 16L-20 14L-18 30L-46 30Z", .25, 1.2); b.body("M46 16L22 14L20 30L46 30Z", .25, 1.2); b.at(0, 0, 1, function(){ b.line("M-20 14L24 -10", 4.4, {tone:.8}); b.line("M-20 14L-20 -30M-27 15L-27 -30", 3.4); b.line("M-40 -40L16 -26", 4.2); b.line("M-28 -30H-18", 3); b.line("M15 -26L20 -8M-39 -40L-40 13", 1.1); b.body("M-46 -42L-35 -39L-37 -31L-47 -34Z", .85, 1); b.line("M-18 9L-14 0M-8 3L-4 -6M2 -3L6 -12M-15 1L8 -12", 1); }); b.line("M-30 34Q-20 31 -10 34M4 36Q16 32 28 36", 1.2, {tone:.05}); duck(b, 6, 31, .6); },
"Road markings":function(b){ b.wash("M-13 -40L13 -40L44 42L-44 42Z", .5, {dir:1.4, bw:7}); b.line("M-13 -40L-44 42M13 -40L44 42", 1.5); [[-34, -28, 3], [-16, -8, 4], [6, 18, 5]].forEach(function(d){ b.wash("M" + -d[2] * .4 + " " + d[0] + "L" + d[2] * .4 + " " + d[0] + "L" + d[2] * .55 + " " + d[1] + "L" + -d[2] * .55 + " " + d[1] + "Z", 0, {flat:1, color:"#FDFDF8"}); }); for (var i = 0; i < 5; i++) b.wash("M" + (4 + i * 6.4) + " 24L" + (9 + i * 6.4) + " 24L" + (6.8 + i * 6.7) + " 33Z", 0, {flat:1, color:"#FDFDF8"}); grass(b, -48, -30, 6); grass(b, 30, 46, 2); },
"Speed limits":function(b){ sh(b, -40, 42, 27); b.body("M-42 26R-20 18 10 16 24 8 26 -8 34 -10 38 -2 34 16 24 26Z", .12, 1.4, {dir:.2}); b.line("M30 -9L27 -24M35 -8L40 -22", 1.4); b.wash(el(27, -25, 2, 2), 1, {flat:1}); b.wash(el(40.4, -23, 2, 2), 1, {flat:1}); b.body("M-26 20R-34 0 -20 -24 6 -26 20 -8 14 14 -4 22Z", .6, 1.6, {bw:5}); b.line("M-22 14R-28 -2 -16 -18 4 -19 12 -5 6 9 -8 11 -14 0 -6 -9 2 -4 -1 2", 2.2); b.line("M31 3Q35 4 36 1", 1.2); b.line("M-46 32Q0 28 46 32", 1.2, {tone:.5}); },
"Distances":function(b){ b.at(-26, 18, .56, function(){ sidecar(b, .8, {}); }); b.body("M10 22V-24H46V22Z", .1, 1.4, {dir:.05}); b.line("M10 -17H46M10 16H46", 1); [18, 36].forEach(function(x){ b.wash(el(x, 24, 5.6, 5.6), 1, {flat:1}); b.wash(el(x, 24, 2.2, 2.2), .1, {flat:1}); }); b.wash("M10 8H13V13H10Z", .4, {red:1, flat:1}); b.line("M-5 34L9 34M-5 31V37M9 31V37", 1.4); b.line("M-46 31H46", 1, {tone:.4}); },
"Lane use":function(b){ /* two abreast, or here one behind the other: two riders, one long bike, nothing else */
  sh(b, -40, 42, 30); [-29, 29].forEach(function(x){ b.line(el(x, 17, 12.5, 12.5), 2.4); b.wash(el(x, 17, 2.4, 2.4), .9, {flat:1}); });
  b.line("M-29 17L-16 0L-6 17L-29 17M-16 0L12 0L-6 17M12 0L18 17L-6 17M12 0L20 -3L29 17M20 -3L22 -8L27 -9", 2.1); b.line("M-4 -7L2 -8", 1.8);
  [-16, 12].forEach(function(x){ b.line("M" + x + " -4L" + (x + 11) + " 2L" + (x + 7) + " 17", 5, {tone:.9, taper:0}); b.body("M" + (x - 6) + " -2L" + (x - 5) + " -20L" + (x + 4) + " -22L" + (x + 7) + " -4Z", .55, 1.3, {red:1}); b.line("M" + (x + 1) + " -17L" + (x + 15) + " -9", 4.2, {tone:.8, taper:0});
    b.body(el(x + 2, -27, 5, 5.6), .04, 1.2); b.body(el(x + 2, -31.6, 11, 3, -.06), .92, 1.1); b.body("M" + (x - 3) + " -32L" + (x - 2) + " -39L" + (x + 6) + " -39.6L" + (x + 7) + " -32.6Z", .85, 1.1); }); },
"Stopping & parking":function(b){ post(b, -28, -8, 30); b.body("M-42 -36H-14V-8H-42Z", .78, 1.3, {}); text(b, "P", -28, -21, 27, "#FDFDF8", true); b.at(12, 22, .68, function(){ sidecar(b, .7, {}); }); b.line("M-46 34H46", 1, {tone:.5}); },
"Lights & visibility":function(b){ b.wash("M4 -28L48 -44L48 -10Z", .1, b.m.window ? {color:b.m.window, a:.75, streak:0, pool:0} : {a:.9}); b.wash("M-4 -28L-48 -40L-48 -14Z", .1, b.m.window ? {color:b.m.window, a:.75, streak:0, pool:0} : {a:.9}); b.body("M-11 34L-7 -20H7L11 34Z", .06, 1.5, {dir:1.4}); [[-20, -8], [4, 17], [27, 34]].forEach(function(q, i){ var w0 = 7 + (q[0] + 20) * .075, w1 = 7 + (q[1] + 20) * .075; b.body("M" + -w0 + " " + q[0] + "H" + w0 + "L" + w1 + " " + q[1] + "H" + -w1 + "Z", .5, .8, {red:1}); }); b.body("M-9 -20H9V-23H-9Z", .8, 1); b.body("M-5 -23H5V-34H-5Z", 0, 1, {color:b.m.yellow, streak:0}); b.body("M-8 -34Q0 -46 8 -34Z", .85, 1.1); b.line("M0 -41V-47", 1.4); b.wash("M-44 36Q0 28 44 36Q0 46 -44 36Z", .5, {dir:.05}); },
"Railway crossings":function(b){ post(b, 0, 2, 46); sh(b, -10, 14, 46); [[1, .5], [-1, .5]].forEach(function(k){ b.at(0, -10, 1, function(){ b.body("M-40 -6.5H40V6.5H-40Z", 0, 1.4, {}); b.wash("M-40 -6.5H-26V6.5H-40ZM26 -6.5H40V6.5H26Z", .5, {red:1}); b.line("M-40 -6.5H40V6.5H-40Z", 1.2); }, k[0] * k[1]); }); b.body("M-12 14H12V28H-12Z", .95, 1); b.wash(el(-5.4, 21, 3.8, 3.8), .4, {red:1, flat:1}); b.wash(el(5.4, 21, 3.8, 3.8), .4, {red:1, flat:1}); },
"Motorway":function(b){ sh(b, -46, 46, 28); b.body("M-44 20V-26H16V20Z", .14, 1.5, {dir:.04}); b.line("M-34 -26V20M-24 -26V20M-14 -26V20M-4 -26V20M6 -26V20", .8, {tone:.5}); b.body("M18 20V-12Q18 -16 24 -16H32Q38 -14 41 0L43 6V20Z", .82, 1.5); b.wash("M25 -10H31Q35 -8 37 1H25Z", .05); b.wash("M26 1Q29 -5 33 1Z", .95, {flat:1}); [-32, -20, 8, 32].forEach(function(x){ b.wash(el(x, 21, 7, 7), 1, {flat:1}); b.wash(el(x, 21, 3, 3), .1, {flat:1}); }); b.line("M-46 34H-28M-16 34H4M16 34H36", 2.4, {tone:.35}); },
"Seatbelts":function(b){ b.body("M-44 -30L-32 -40L12 6L0 16Z", .7, 1.5, {dir:.8}); b.line("M-40 -27L4 13M-35 -34L9 9", 1, {tone:.1}); b.body("M-4 10L8 -2L20 8L8 22Z", .1, 1.4); b.body("M12 14L20 6L30 16L22 24Z", .35, 1.2); b.body("M20 18R30 8 42 18 44 32 32 42 18 34Z", .9, 1.5); b.body("M28 22L36 20L38 29L30 32Z", .5, 1, {red:1}); },
"Mobile phones":function(b){ sh(b, -30, 34, 38); b.body(poly([[-20, -38], [20, -38], [20, 36], [-20, 36]], 7), .9, 1.6); b.body(poly([[-16, -30], [16, -30], [16, 26], [-16, 26]], 2), .06, 1); b.at(0, 9, .3, function(){ b.at(0, 20, 1, function(){ b.body(el(-2, -101, 22, 9), 0, 1.4); b.body("M-12 -106R-14 -130 0 -134 12 -128 13 -106 0 -100Z", .05, 1.6); b.line("M-5 -118H-3M5 -118H7M-6 -109R0 -106 7 -110", 2.4); b.body("M-34 -52R-28 -88 -10 -94 8 -94 26 -88 32 -52Z", .85, 2); b.body(el(0, -130, 30, 7), .92, 1.6); b.body("M-14 -131L-11 -152Q0 -157 12 -152L15 -131Z", .85, 1.5); }); }); b.line("M-6 31H6", 1.4, {tone:.1}); b.line("M-32 -44L32 42", 3.4, {tone:.5, red:1}); },
"Alcohol limit":function(b){ sh(b, -24, 28, 42); b.body("M-22 -36R-26 -12 -12 2 12 2 26 -12 22 -36Z", .06, 1.6); b.wash("M-23 -22R-22 -8 -11 0 11 0 22 -8 23 -22Z", .5, {red:1}); b.line(el(0, -22, 23, 3.6), 1); b.body("M-8 2L8 2L9 24L-9 24Z", .18, 1.3); [[-4, 8], [4, 8], [-4.6, 16], [4.6, 16]].forEach(function(p){ b.body(el(p[0], p[1], 3, 3), 0, .8); }); b.body("M-9 24Q-22 38 -24 41L24 41Q22 38 9 24Z", .2, 1.4); b.line("M-14 34H14M-18 38H18", .8, {tone:.6}); b.line("M-17 -31R-19 -18 -13 -8", 1.8, {tone:0}); },
"Vehicle condition":function(b){ sh(b, -30, 38, 40); b.body(el(0, 0, 38, 38), .95, 1.4); for (var i = 0; i < 24; i++){ var a = i / 24 * 6.283; b.line("M" + Math.cos(a) * 33 + " " + Math.sin(a) * 33 + "L" + Math.cos(a + .1) * 38 + " " + Math.sin(a + .1) * 38, 1.4, {tone:.35, wob:0}); } b.body(el(0, 0, 24, 24), .06, 1.4); for (i = 0; i < 5; i++){ a = i / 5 * 6.283 - 1.57; b.body(poly([[Math.cos(a - .2) * 6, Math.sin(a - .2) * 6], [Math.cos(a - .24) * 21, Math.sin(a - .24) * 21], [Math.cos(a + .24) * 21, Math.sin(a + .24) * 21], [Math.cos(a + .2) * 6, Math.sin(a + .2) * 6]], 3), .6, 1); } b.body(el(0, 0, 6, 6), .3, 1); },
"Eco driving":function(b){ sh(b, -24, 26, 42); b.body("M-4 42Q-2 20 -4 0L4 0Q3 20 5 42Z", .5, 1.3); b.line("M0 14R-10 4 -18 0M1 10R12 0 20 -4", 2); var r = P.rng(3), B = [[-18, -8, 14], [18, -11, 15], [0, -14, 16], [-11, -26, 14], [12, -28, 14], [0, -36, 10]]; B.forEach(function(q){ b.wash(el(q[0], q[1], q[2], q[2] * .84), .3, {}); }); for (var i = 0; i < 90; i++){ var q = B[Math.floor(r() * 6)], a = r() * 6.283, R = Math.sqrt(r()) * q[2] * 1.05, X = q[0] + Math.cos(a) * R, Y = q[1] + Math.sin(a) * R * .84, low = (Y + 46) / 50 + (X + 20) / 90; b.line("M" + X + " " + Y + "Q" + (X + 2) + " " + (Y - 3) + " " + (X + 5) + " " + (Y - 1), 2, {tone:low > 1 ? .95 : low > .55 ? .6 : .1, wob:0}); } },
"Dashboard lights":function(b){ sh(b, -34, 36, 26); b.body("M-22 24V-4L-6 -12H18V24Z", .72, 1.6, {}); b.body("M18 -4L42 -20L44 -15L18 10Z", .6, 1.3); b.line("M-22 0R-42 -4 -40 14 -22 18", 4); b.body("M-2 -12V-20H10V-12Z", .5, 1.1); b.line("M-14 2V16M-8 0V18", 1.2, {tone:.1}); b.body("M42 -9R37 0 42 5 47 0Z", .5, 1.1, {red:1}); },
"Driver-assist systems":function(b){ b.body("M-44 0Q0 -40 44 0Q0 34 -44 0Z", .02, 2); b.body(el(0, -3, 18, 18), .62, 1.5, {bw:4}); for (var i = 0; i < 20; i++){ var a = i / 20 * 6.283; b.line("M" + Math.cos(a) * 9 + " " + (-3 + Math.sin(a) * 9) + "L" + Math.cos(a) * 16 + " " + (-3 + Math.sin(a) * 16), 1, {tone:.1, wob:0}); } b.wash(el(0, -3, 8, 8), 1, {flat:1}); b.wash(el(4, -8, 3.4, 3), 0, {flat:1}); b.line("M-46 -14Q0 -52 46 -14", 3); [-30, -16, 0, 16, 30].forEach(function(x){ b.line("M" + x + " " + (-33 + Math.abs(x) * .32) + "L" + x * 1.2 + " " + (-44 + Math.abs(x) * .36), 1.6); }); b.hatch("M-44 0Q0 -40 44 0L30 -2Q0 -28 -30 -2Z", .5, 4, .8, {tone:.6}); },
"Safety":function(b){ sh(b, -36, 38, 34); var t = [[-36, 28], [36, 28], [0, -36]], u = [[-19, 19], [19, 19], [0, -16]]; b.body(poly(t, 7), .5, 1.6, {red:1}); b.wash(poly(u, 3), 0, {color:b.m.paper, streak:0, pool:0}); b.line(poly(u, 3), 1.2); b.line("M-28 24L-6 -18M28 24L6 -18M-22 24H22", 1, {tone:0, red:1}); b.line("M-30 30L-38 37M30 30L38 37", 3); },
"Hazard perception":function(b){ sh(b, -26, 34, 36); b.body(el(0, 6, 30, 30), .06, 1.7); b.body("M-29 0R-14 -8 0 -8 14 -8 29 0 30 8 29 13 14 5 0 5 -14 5 -29 13 -30 8Z", .5, 1.1, {red:1}); b.wash("M-22 -13Q0 -34 22 -13Q0 -20 -22 -13Z", .7); b.wash("M-23 25Q0 46 23 25Q0 17 -23 25Z", .7); b.line("M-17 -8R-20 -14 -12 -18", 1.8, {tone:0}); b.line("M-46 -10H-38M-48 2H-36M-46 14H-38", 1.6); },
"light":function(b, o){ post(b, 0, 24, 47); sh(b, -12, 16, 47); b.body(poly([[-17, -46], [17, -46], [17, 26], [-17, 26]], 5), .97, 1.6); var on = (o && o.on) || "red"; [["red", -32], ["amber", -10], ["green", 12]].forEach(function(l){ var lit = on === l[0], col = l[0] === "red" ? "#D8452F" : l[0] === "amber" ? b.m.yellow : "#1FB866"; b.body(el(0, l[1], 9, 9), .8, 1, lit ? {color:col, streak:0, pool:0, ink:b.mode === "day" ? "#EAF0FF" : null} : {}); if (lit) b.wash(el(-3, l[1] - 3, 2.6, 2.2), 0, {flat:1, a:.8}); b.line("M-11 " + (l[1] - 5) + "Q0 " + (l[1] - 16) + " 11 " + (l[1] - 5), 2, {tone:.35}); }); }
};
/* corner: a quarter of a bicycle wheel, so four tiles make one whole wheel */
function corner(b, x, y, r, a){
  b.at(x, y, 1, function(){ b.line(el(0, 0, r, r, 0, 0, 1.571), 2.2, {taper:.2}); b.line(el(0, 0, r * .83, r * .83, 0, 0, 1.571), .8, {tone:b.mode === "night" ? .15 : .55, taper:0}); for (var i = 0; i < 5; i++){ var q = (i + .5) / 5 * 1.571; b.line("M" + Math.cos(q) * 3.4 + " " + Math.sin(q) * 3.4 + "L" + Math.cos(q + .08) * r * .83 + " " + Math.sin(q + .08) * r * .83, .7, {tone:b.mode === "night" ? .15 : .6, wob:.1}); } b.wash("M0 0" + el(0, 0, 3.6, 3.6, 0, 0, 1.571).replace("M", "L") + "Z", .85, {flat:1}); }, a);
}
function corners(b, w, h, r, inset){ var k = inset == null ? -.5 : inset; corner(b, k, k, r, 0); corner(b, w - k, k, r, Math.PI / 2); corner(b, w - k, h - k, r, Math.PI); corner(b, k, h - k, r, -Math.PI / 2); }
window.TILES = {T:T, bust:bust, burgher:burgher, tram:tram, row:row, duck:duck, sidecar:sidecar, corners:corners, text:text, shadow:sh};
})();
