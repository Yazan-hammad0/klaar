/* Top-down pictures for driving questions: the junction or road from above, your blue car marked "You",
   the other road users, and arrows for where each one is going. Static: it shows the situation, never the answer.
   Same look as the lesson scenes (css .sc-*). Traffic drives on the right. Each question has a `map` spec:
   {g:"cross"|"tee"|"road"|"lanes"|"round"|"motor"|"exit"|"zip", items:[...], plus ground options}.
   An item sits at a junction arm (at:"S" you, "N" oncoming, "W" from your left, "E" from your right)
   or at x,y with heading r (0 = up, 90 = right). go:"straight"|"left"|"right" or path:"M.." draws its arrow. */
(function(){
"use strict";
var C = 100, ARM = {S:[115, 162, 0], E:[162, 85, -90], N:[85, 38, 180], W:[38, 115, 90]};
var ROT = {S:0, W:90, N:180, E:-90};
var GO = {straight:"M0 -20V-118", left:"M0 -20V-50Q0 -77 -27 -77H-82", right:"M0 -20V-33Q0 -47 14 -47H52",
  uturn:"M0 -20V-46Q0 -62 -20 -62Q-40 -62 -40 -42V0", reverse:"M0 20V70"};
var uid = 0;
function n(v){ return Math.round(v * 10) / 10; }
function g(tf, inner){ return '<g transform="' + tf + '">' + inner + "</g>"; }
function turn(dir, inner){ return ROT[dir] ? g("rotate(" + ROT[dir] + " " + C + " " + C + ")", inner) : inner; }

/* ---- road users, drawn around 0,0 facing up ---- */
var SHAPE = {
  car: function(c){ return '<rect x="-8" y="-14" width="16" height="28" rx="4" class="sc-car ' + c + '"/><rect x="-6" y="-9" width="12" height="6" rx="1.5" class="sc-glass"/>'; },
  police: function(){ return SHAPE.car("c-police") + '<rect x="-6" y="-2" width="5" height="3" class="sc-bluelight"/><rect x="1" y="-2" width="5" height="3" class="sc-bluelight"/>'; },
  bus: function(c){ return '<rect x="-9" y="-24" width="18" height="48" rx="3" class="sc-car ' + (c || "c-bus") + '"/><rect x="-7" y="-21" width="14" height="6" rx="1.5" class="sc-glass"/>'; },
  truck: function(c){ return '<rect x="-9" y="-22" width="18" height="44" rx="3" class="sc-car ' + (c || "c-truck") + '"/><rect x="-7" y="-19" width="14" height="7" rx="1.5" class="sc-glass"/>'; },
  tram: function(){ return '<rect x="-8" y="-34" width="16" height="68" rx="5" class="sc-car c-tram"/><rect x="-6" y="-29" width="12" height="6" rx="1.5" class="sc-glass"/>'; },
  bike: function(){ return '<g transform="scale(1.6)"><rect x="-1.4" y="-13" width="2.8" height="9" rx="1.4" class="sc-bike"/><rect x="-1.4" y="4" width="2.8" height="9" rx="1.4" class="sc-bike"/><rect x="-5" y="-8.5" width="10" height="1.8" rx=".9" class="sc-bike"/><ellipse cx="0" cy="1" rx="5.6" ry="3.4" class="sc-rider"/><circle cx="0" cy="0" r="2.6" class="sc-head"/></g>'; },
  /* thick tyres */
  fat: function(){ return '<g transform="scale(1.6)"><rect x="-2.6" y="-14" width="5.2" height="10" rx="2.4" class="sc-tyre"/><rect x="-2.6" y="4" width="5.2" height="10" rx="2.4" class="sc-tyre"/><rect x="-5" y="-8.5" width="10" height="1.8" rx=".9" class="sc-bike"/><ellipse cx="0" cy="1" rx="5.6" ry="3.4" class="sc-rider"/><circle cx="0" cy="0" r="2.6" class="sc-head"/></g>'; },
  /* three wheels and a box in front, about 90 cm wide */
  cargo: function(){ return '<g transform="scale(1.3)"><rect x="-1.4" y="8" width="2.8" height="10" rx="1.4" class="sc-tyre"/><rect x="-8" y="-13" width="2.6" height="9" rx="1.3" class="sc-tyre"/><rect x="5.4" y="-13" width="2.6" height="9" rx="1.3" class="sc-tyre"/><rect x="-5.6" y="-17" width="11.2" height="15" rx="1.5" class="sc-crate"/><ellipse cx="0" cy="5" rx="5.6" ry="3.4" class="sc-rider"/><circle cx="0" cy="4" r="2.6" class="sc-head"/></g>'; },
  /* a speed pedelec: a bike with a yellow plate at the back and a rider in a helmet */
  pedelec: function(){ return SHAPE.bike() + '<circle r="4.6" class="sc-helmet"/><rect x="-4.5" y="17" width="9" height="6" rx="1" class="sc-plate"/>'; },
  ped: function(c){ return '<g transform="scale(1.1)"><ellipse class="sc-kid ' + (c || "") + '" rx="8.5" ry="4.8"/><circle class="sc-head" r="3.8"/></g>'; },
  blind: function(){ return SHAPE.ped() + '<path class="sc-cane" d="M6 4L15 15"/>'; },
  officer: function(){ return '<circle r="6" class="sc-officer"/><path class="sc-arm" d="M-12 0H12"/>'; },
  /* inside the car (g:"cabin"): people seen from above, child seats, a phone */
  sit: function(c){ return '<ellipse class="mp-occ ' + (c === "c-you" ? "mp-occ-you" : "") + '" rx="11" ry="6.5" cy="2"/><circle class="sc-head" r="5"/>'; },
  kid: function(){ return '<ellipse class="mp-occ mp-occ-kid" rx="7.5" ry="4.5" cy="1.5"/><circle class="sc-head" r="3.8"/>'; },
  cseat: function(){ return '<path class="mp-cseat" d="M-12 -13H-7V7H7V-13H12V13H-12Z"/>' + '<rect class="mp-cseat-in" x="-7" y="-13" width="14" height="20" rx="3"/>'; },
  phone: function(){ return '<rect class="mp-phone" x="-4" y="-7" width="8" height="14" rx="1.6"/><rect class="mp-screen" x="-2.8" y="-5.4" width="5.6" height="9.6" rx=".6"/>'; },
  triangle: function(){ return '<path class="mp-tri" d="M0 -8L7.5 6H-7.5Z"/>'; }
};
/* the arrow head, drawn at the end of a path */
function arrow(d, cls){
  var id = "mk" + (++uid);
  return '<defs><marker id="' + id + '" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0L10 5L0 10Z" class="' + cls + '-h"/></marker></defs>' +
    '<path class="mp-halo" d="' + d + '"/><path class="' + cls + '" d="' + d + '" marker-end="url(#' + id + ')"/>';
}
function place(it){
  if (it.at && ARM[it.at]){ var a = ARM[it.at]; return [it.x != null ? it.x : a[0], it.y != null ? it.y : a[1], it.r != null ? it.r : a[2]]; }
  return [it.x, it.y, it.r || 0];
}
function item(it){
  var p = place(it), you = !!it.you, kind = it.k || "car", out = "";
  var cls = you ? "mp-you" : "mp-go";
  if (it.go && GO[it.go]) out += g("translate(" + n(p[0]) + " " + n(p[1]) + ") rotate(" + p[2] + ")", arrow(GO[it.go], cls));
  if (it.path) out += arrow(it.path, cls);
  var body = SHAPE[kind] ? SHAPE[kind](you ? "c-you" : (it.c || "c-red")) : "";
  if (it.tow) body = '<rect x="-9" y="20" width="18" height="30" rx="3" class="sc-car c-parked"/><path class="sc-post" d="M0 14V20"/>' + body;
  if (it.rope) body = '<path class="sc-post" d="M0 14V' + it.rope + '"/>' + body;
  if (it.hazard) body += '<rect class="sc-ind mp-blink" x="-9" y="-16" width="4" height="4" rx="1"/><rect class="sc-ind mp-blink" x="5" y="-16" width="4" height="4" rx="1"/><rect class="sc-ind mp-blink" x="-9" y="12" width="4" height="4" rx="1"/><rect class="sc-ind mp-blink" x="5" y="12" width="4" height="4" rx="1"/>';
  if (it.kid) body += SHAPE.kid();
  if (it.blink) body += '<rect class="sc-ind mp-blink" x="' + (it.blink === "left" ? -9 : 5) + '" y="' + (kind === "bus" ? -26 : -16) + '" width="4" height="4" rx="1"/>';
  out += g("translate(" + n(p[0]) + " " + n(p[1]) + ") rotate(" + p[2] + ")", body);
  var lbl = you ? "You" : it.lbl;
  if (lbl){ var below = kind === "bus" || kind === "truck" || kind === "cargo" || kind === "pedelec" ? 34 : (kind === "tram" ? 46 : (kind === "car" || kind === "police" ? 27 : 17)), ly = p[1] + (Math.abs(p[2]) === 90 ? 18 : below);
    if (it.lblUp) ly = p[1] - (Math.abs(p[2]) === 90 ? 12 : below - 6);
    /* no room below: put the label beside it */
    if (ly > 194 || it.lblSide) out += '<text class="sc-label" style="text-anchor:start" x="' + n(p[0] + 14) + '" y="' + n(p[1] + 4) + '">' + lbl + "</text>";
    else out += '<text class="sc-label" x="' + n(p[0]) + '" y="' + n(ly) + '">' + lbl + "</text>"; }
  return out;
}
/* order questions: a big tap area and a number badge on each road user that takes a number, drawn on top of everything */
function slot(it){
  if (!it.id) return "";
  var p = place(it), by = p[1] < 34 ? 24 : -24;
  return '<g class="mp-slot" data-id="' + it.id + '" transform="translate(' + n(p[0]) + " " + n(p[1]) + ')"><circle class="mp-hit" r="21"/>' +
    '<g class="mp-bdg"><circle r="10.5" cy="' + by + '"/><text y="' + (by + 4) + '"></text></g></g>';
}

/* spot questions: lettered places to tap. spots:[[x, y, "name shown after answering"], ...] */
function spot(sp, i){
  return '<g class="mp-spot" data-spot="' + i + '" transform="translate(' + n(sp[0]) + " " + n(sp[1]) + ')"><circle class="mp-hit" r="19"/><circle class="mp-sp" r="10.5"/><text y="4.3">' + String.fromCharCode(65 + i) + "</text></g>";
}

/* ---- ground ---- */
function teeth(dir, dist){
  var s = ""; for (var x = 103; x < 129; x += 6.5) s += '<path class="sc-teeth" d="M' + x + " " + (C + dist) + "L" + (x + 5) + " " + (C + dist) + "L" + (x + 2.5) + " " + (C + dist + 7) + 'Z"/>';
  return turn(dir, s);
}
/* shark teeth along any line, tips pointing to one side (side 1 or -1) */
function teethLine(x1, y1, x2, y2, side){
  var L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L, vx = -uy * side, vy = ux * side, s = "";
  for (var t = 0; t + 5 <= L; t += 6.5){ var ax = x1 + ux * t, ay = y1 + uy * t;
    s += '<path class="sc-teeth" d="M' + n(ax) + " " + n(ay) + "L" + n(ax + ux * 5) + " " + n(ay + uy * 5) + "L" + n(ax + ux * 2.5 + vx * 7) + " " + n(ay + uy * 2.5 + vy * 7) + 'Z"/>'; }
  return s;
}
function pedLight(x, y, col){ return '<rect class="mp-lbox" x="' + (x - 5) + '" y="' + (y - 9) + '" width="10" height="18" rx="2.5"/><circle class="' + (col === "red" ? "mp-l-red" : "mp-l-off") + '" cx="' + x + '" cy="' + (y - 4) + '" r="3"/><circle class="' + (col === "green" ? "mp-l-green" : "mp-l-off") + '" cx="' + x + '" cy="' + (y + 4) + '" r="3"/><circle class="sc-kid" cx="' + (x + 11) + '" cy="' + y + '" r="3"/>'; }
function zebraAcross(dir, dist, x1, x2){ var s = ""; for (var x = x1 + 2; x < x2 - 3; x += 9) s += '<rect class="sc-zebra" x="' + x + '" y="' + (C + dist) + '" width="5" height="16"/>'; return turn(dir, s); }
function signAt(dir, kind, dist){
  var sv = window.DRIVE && DRIVE.signSvg ? DRIVE.signSvg(kind) : ""; if (!sv) return "";
  /* signs stay upright: place by the arm, without rotating the drawing */
  var a = {S:[146, C + (dist || 40)], E:[C + (dist || 40), 54], N:[54, C - (dist || 40)], W:[C - (dist || 40), 146]}[dir];
  return '<path class="sc-post" d="M' + a[0] + " " + (a[1] + 6) + "V" + (a[1] + 16) + '"/>' + sv.replace("<svg ", '<svg x="' + (a[0] - 9) + '" y="' + (a[1] - 9) + '" width="18" height="18" ');
}
function lightAt(dir, dist){ return {S:[140, C + (dist || 38)], E:[C + (dist || 38), 60], N:[60, C - (dist || 38)], W:[C - (dist || 38), 140]}[dir]; }
function light(a, col){
  var on = function(c, i){ var lit = col === c || (col === "blink" && c === "amber"); return '<circle class="' + (lit ? "mp-l-" + c + (col === "blink" ? " mp-blink" : "") : "mp-l-off") + '" cx="' + a[0] + '" cy="' + (a[1] - 8 + i * 8) + '" r="3"/>'; };
  return '<rect class="mp-lbox" x="' + (a[0] - 5) + '" y="' + (a[1] - 13) + '" width="10" height="26" rx="2.5"/>' + ["red", "amber", "green"].map(on).join("");
}
var GROUND = {
  cross: function(o){
    var s = '<rect class="sc-road" x="70" y="0" width="60" height="200"/><rect class="sc-road" x="0" y="70" width="200" height="60"/>';
    if (o.cycle) s += '<rect class="sc-cyclelane" x="136" y="0" width="12" height="200"/><path class="mp-cross" d="M136 70V130M148 70V130"/>';
    s += '<path class="sc-dash" d="M100 0V68M100 132V200M0 100H68M132 100H200"/>';
    if (o.rails) s += '<path class="sc-rail" d="M0 111H200M0 119H200"/>';
    if (o.arrow === "left") s += '<path class="sc-solid" style="stroke-width:3" d="M115 166V154Q115 147 109 147"/><path class="sc-zebra" d="M109 141L100 147L109 153Z"/>';
    return s;
  },
  /* a side road (yours, from the bottom) meeting a through road; from: what you come out of */
  tee: function(o){
    var surf = {unpaved:"mp-unpaved", drive:"sc-drive", woonerf:"mp-brick", exit:"mp-brick"}[o.from] || "sc-road";
    var s = '<rect class="sc-road" x="0" y="70" width="200" height="60"/><path class="sc-dash" d="M0 100H200"/><rect class="' + surf + '" x="85" y="130" width="60" height="70"/>';
    if (o.from === "exit") s += '<rect class="mp-pave" x="0" y="130" width="200" height="10"/><rect class="mp-brick" x="85" y="130" width="60" height="10"/><path class="mp-kerbline" d="M85 130H145"/>';
    else if (o.from !== "unpaved") s += '<path class="sc-kerb" d="M85 131H145"/>';
    if (o.where) s += '<text class="sc-mark" x="160" y="' + (o.from === "exit" ? 168 : 160) + '" style="text-anchor:middle">' + o.where + "</text>";
    return s;
  },
  /* a straight two-way road going up: your lane x=120, oncoming x=80 */
  road: function(o){
    var s = '<rect class="sc-road" x="60" y="0" width="80" height="200"/>';
    if (o.tunnel) s = '<path class="mp-wall" d="M0 0H60V200H0ZM140 0H200V200H140Z"/><path class="mp-walledge" d="M58 0V200M142 0V200"/>' + s;
    if (o.park) s += '<rect class="sc-drive" x="140" y="0" width="24" height="200"/>' + (o.park === "both" ? '<rect class="sc-drive" x="36" y="0" width="24" height="200"/>' : "");
    if (o.stop === "marked") s += '<path class="sc-road" d="M140 50L156 62V120L140 132Z"/><path class="mp-kerb-yellowdash" fill="none" d="M141 50V132"/><text class="sc-mark" x="174" y="150" style="text-anchor:middle">Bus stop</text>';
    else if (o.stop) s += '<path class="sc-road" d="M140 50L156 62V120L140 132Z"/><text class="sc-mark" x="174" y="150" style="text-anchor:middle">Bus stop</text>';
    if (o.rails) s += '<path class="sc-rail" d="M96 0V200M104 0V200"/>'; else s += o.centre === "mixed" ? '<path class="sc-solid" d="M98 0V200"/><path class="sc-dash" d="M102.5 0V200"/>' : o.centre === "mixed2" ? '<path class="sc-dash" d="M97.5 0V200"/><path class="sc-solid" d="M102 0V200"/>' : o.centre === "solid" ? '<path class="sc-solid" d="M100 0V200"/>' : '<path class="sc-dash" d="M100 0V200"/>';
    if (o.cycle) s += '<rect class="sc-cyclelane" x="140" y="0" width="14" height="200"/><path class="sc-solid" d="M140 0V200"/>';
    /* a cycle path of its own, with grass between, and its sign */
    if (o.path) s += '<rect class="sc-cyclelane" x="152" y="0" width="16" height="200"/>' + (window.DRIVE && DRIVE.signSvg ? '<path class="sc-post" d="M184 52V70"/>' + DRIVE.signSvg(o.path).replace("<svg ", '<svg x="171" y="26" width="26" height="26" ') : "");
    /* a bridge that can open, closed now: water, the gap between the two halves, a red light and the warning sign before it */
    if (o.bridge) s += '<rect class="mp-water" x="0" y="42" width="60" height="62"/><rect class="mp-water" x="140" y="42" width="60" height="62"/><path class="mp-walledge" d="M60 42V104M140 42V104"/><path class="mp-gap" d="M60 42H140M60 73H140M60 104H140"/>' +
      '<rect class="mp-lbox" x="146" y="110" width="12" height="12" rx="2"/><circle class="mp-l-red mp-blink" cx="152" cy="116" r="3.8"/>' + (window.DRIVE && DRIVE.signSvg ? '<path class="sc-post" d="M160 164V182"/>' + DRIVE.signSvg("j15").replace("<svg ", '<svg x="146" y="138" width="28" height="28" ') : "");
    if (o.buslane) s += '<rect class="sc-road" x="140" y="0" width="26" height="200"/><path class="sc-solid" d="M140 0V200"/><text class="sc-mark" transform="translate(157 150) rotate(-90)">' + o.buslane + '</text><text class="sc-mark" transform="translate(157 50) rotate(-90)">' + o.buslane + '</text>';
    if (o.kerb) s += '<rect class="sc-drive" x="140" y="0" width="16" height="200"/><path class="mp-kerb-' + o.kerb + '" d="M137 0V200"/>';
    return s;
  },
  /* three lanes in your direction (x=80, 120, 160) */
  lanes3: function(){ return '<rect class="sc-road" x="40" y="0" width="140" height="200"/><path class="sc-dash" d="M86 0V200M134 0V200"/><path class="sc-solid" d="M42 0V200"/>'; },
  /* motorway with a peak-hour lane on the right, behind a solid line */
  peak: function(){ return '<rect class="sc-road" x="50" y="0" width="134" height="200"/><path class="sc-dash" d="M96 0V200"/><path class="sc-solid" d="M52 0V200M140 0V200"/>'; },
  /* a level crossing: road going up, tracks across */
  rail: function(o){
    var s = '<rect class="sc-road" x="60" y="0" width="80" height="200"/><path class="sc-dash" d="M100 0V78M100 122V200"/><rect class="mp-ballast" x="0" y="86" width="200" height="28"/>';
    for (var x = 4; x < 200; x += 12) s += '<rect class="sc-sleeper" x="' + x + '" y="88" width="5" height="24"/>';
    s += '<path class="sc-rail" d="M0 94H200M0 106H200"/>';
    if (o.sig === "none") return s;
    if (o.sig === "white") return s + '<rect class="mp-lbox" x="150" y="124" width="12" height="12" rx="2"/><circle class="mp-l-white mp-blink" cx="156" cy="130" r="3.4"/><rect class="mp-lbox" x="38" y="64" width="12" height="12" rx="2"/><circle class="mp-l-white mp-blink" cx="44" cy="70" r="3.4"/>';
    /* barriers across the road, both sides of the crossing */
    if (o.sig === "down") s += '<path class="mp-barrier" d="M54 72H146V77H54ZM54 123H146V128H54Z"/>';
    else
    /* barriers standing up beside the road, lights flashing */
    s += '<rect class="mp-barrier" x="146" y="118" width="4" height="34" rx="2"/><rect class="mp-barrier" x="50" y="48" width="4" height="34" rx="2"/>';
    s += '<rect class="mp-lbox" x="152" y="126" width="16" height="9" rx="2"/><circle class="mp-l-red mp-blink" cx="156" cy="130.5" r="3"/><circle class="mp-l-red mp-blink2" cx="164" cy="130.5" r="3"/>';
    s += '<rect class="mp-lbox" x="32" y="66" width="16" height="9" rx="2"/><circle class="mp-l-red mp-blink" cx="36" cy="70.5" r="3"/><circle class="mp-l-red mp-blink2" cx="44" cy="70.5" r="3"/>';
    return s;
  },
  /* two lanes in your direction */
  lanes: function(o){ var s = '<rect class="sc-road" x="60" y="0" width="80" height="200"/><path class="' + (o && o.solid ? "sc-solid" : "sc-dash") + '" d="M100 0V200"/>';
    /* a hard shoulder on the right, behind a solid line, and a guardrail beside it */
    if (o && o.shoulder) s += '<rect class="sc-road" x="140" y="0" width="28" height="200"/><path class="sc-solid" d="M141 0V200"/>' + (o.guard ? '<path class="mp-guard" d="M173 0V200"/>' : "");
    return s; },
  /* the inside of a car seen from above, front at the top. Seats: driver 78,89; passenger 122,89; back 72/100/128,139; boot 100,174 */
  cabin: function(o){
    var s = '<rect class="mp-body" x="46" y="6" width="108" height="188" rx="30"/><path class="mp-wind" d="M58 30Q100 18 142 30L138 46H62Z"/><rect class="mp-dash" x="58" y="48" width="84" height="10" rx="3"/>' +
      '<ellipse class="mp-wheel" cx="78" cy="64" rx="11" ry="3.2"/>' +
      '<rect class="mp-seat" x="63" y="72" width="30" height="36" rx="7"/><rect class="mp-seat" x="107" y="72" width="30" height="36" rx="7"/>' +
      '<rect class="mp-seat" x="56" y="122" width="88" height="36" rx="8"/><path class="mp-seamline" d="M86 124V156M114 124V156"/>' +
      '<rect class="mp-boot" x="58" y="162" width="84" height="26" rx="6"/>';
    if (o.airbag) s += '<rect class="mp-airbag" x="108" y="49" width="28" height="8" rx="3"/><text class="mp-tag" x="122" y="44" style="text-anchor:middle">Airbag</text>';
    if (o.holder) s += '<path class="mp-hold" d="M100 52V58"/>' + g("translate(100 51)", SHAPE.phone());
    return s;
  },
  /* a tyre seen from the side; bulge: a lump on the sidewall */
  tyre: function(o){
    var s = '<circle class="mp-tyre" cx="100" cy="100" r="80"/>';
    for (var a = 0; a < 360; a += 15) s += '<rect class="mp-tread" x="97" y="20" width="6" height="9" transform="rotate(' + a + ' 100 100)"/>';
    s += '<circle class="mp-wall" cx="100" cy="100" r="66"/><circle class="mp-rim" cx="100" cy="100" r="44"/><circle class="mp-hub" cx="100" cy="100" r="12"/>';
    for (var b = 0; b < 360; b += 72) s += '<circle class="mp-hub" r="3.5" cx="100" cy="76" transform="rotate(' + b + ' 100 100)"/>';
    if (o.bulge) s += '<ellipse class="mp-bulge" cx="148" cy="128" rx="13" ry="10" transform="rotate(-35 148 128)"/>';
    return s;
  },
  round: function(o){
    var s = '<rect class="sc-road" x="70" y="0" width="60" height="200"/><rect class="sc-road" x="0" y="70" width="200" height="60"/>';
    if (o.cycle) s += '<circle class="mp-cring" cx="100" cy="100" r="66"/>';
    s += '<circle class="sc-road" cx="100" cy="100" r="46"/><circle class="mp-island" cx="100" cy="100" r="' + (o.twolane ? 14 : 18) + '"/>';
    if (o.twolane) s += '<circle class="sc-dash" cx="100" cy="100" r="30"/>';
    s += '<path class="sc-dash" d="M100 200V148M100 0V52M0 100H52M200 100H148"/>';
    return s;
  },
  /* motorway going up (lanes x=90 and x=130) with an on-ramp joining from the right */
  motor: function(){ return '<rect class="sc-road" x="70" y="0" width="80" height="200"/><path class="sc-road" d="M150 200V95L150 50L178 95V200Z"/><path class="sc-dash" d="M110 0V200M150 100V200"/><path class="sc-solid" d="M70 0V200"/>'; },
  /* motorway with an exit lane leaving to the right */
  exit: function(){ return '<rect class="sc-road" x="70" y="0" width="80" height="200"/><path class="sc-road" d="M150 0H200V2Q160 22 150 70Z"/><path class="sc-road" d="M150 165L178 120V78Q178 48 200 34V2Q160 22 150 70Z"/><path class="sc-dash" d="M110 0V200M150 72V140"/><path class="sc-solid" d="M70 0V200"/><path class="mp-hatch" d="M152 19L182 12M152 29L171 22M152 39L163 32M152 49L158 42"/><path class="sc-solid" d="M150 0V70Q160 22 200 2"/>'; },
  /* your lane (left) ends; merge into the right lane */
  zip: function(){ return '<rect class="sc-road" x="100" y="0" width="40" height="200"/><path class="sc-road" d="M60 200V95L100 55V200Z"/><path class="sc-dash" d="M100 98V200"/>'; }
};

window.KLAAR_MAP = function(m){
  if (!m || !GROUND[m.g]) return "";
  var s = GROUND[m.g](m), extra = "";
  (m.teeth || []).forEach(function(d){ extra += teeth(d, m.g === "round" ? 48 : 32); });
  if (m.cteeth) m.cteeth.forEach(function(d){ extra += teeth(d, 61); });
  (m.signs || []).forEach(function(x){ extra += signAt(x[0], x[1], m.g === "round" ? 60 : 40); });
  (m.zebra || []).forEach(function(z){ extra += m.g === "road" ? zebraAcross("S", z - C, 60, 140) : zebraAcross(z, 33, 70, 130); });
  (m.lights || []).forEach(function(x){ extra += typeof x[0] === "number" ? light([x[0], x[1]], x[2]) : light(lightAt(x[0], x[2]), x[1]); });
  (m.plights || []).forEach(function(x){ extra += pedLight(x[0], x[1], x[2]); });
  (m.tline || []).forEach(function(x){ extra += teethLine.apply(null, x); });
  (m.matrix || []).forEach(function(b){ var x = b[0];
    extra += '<rect class="mp-mx" x="' + (x - 13) + '" y="6" width="26" height="22" rx="3"/>' +
      (typeof b[1] === "number" ? '<circle class="mp-mx-ring" cx="' + x + '" cy="17" r="9"/><text class="mp-mx-n" x="' + x + '" y="20.6">' + b[1] + "</text>" : b[1] === "warn" ? '<path class="mp-mx-a" d="M' + (x - 5) + ' 12L' + (x + 5) + ' 22M' + (x - 1) + ' 22H' + (x + 5) + 'V16"/>' : b[1] === "x" ? '<path class="mp-mx-x" d="M' + (x - 6) + ' 11L' + (x + 6) + ' 23M' + (x + 6) + ' 11L' + (x - 6) + ' 23"/>' :
       '<path class="' + (b[1] === "green" ? "mp-mx-g" : "mp-mx-a") + '" d="M' + x + ' 24V11M' + (x - 5) + ' 16L' + x + ' 11L' + (x + 5) + ' 16"/>'); });
  if (m.note) extra += '<rect class="mp-note" x="6" y="6" width="' + (m.note.length * 5.6 + 12) + '" height="18" rx="9"/><text class="mp-notet" x="12" y="18.5">' + m.note + "</text>";
  var items = (m.items || []).map(item).join("") + (m.items || []).map(slot).join("") + (m.spots || []).map(spot).join("");
  return '<svg class="mp" viewBox="0 0 200 200" role="img" aria-hidden="true"><rect class="sc-bg" width="200" height="200"/>' + s + extra + items + "</svg>";
};
})();
