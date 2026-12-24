/* The junction, seen from above. 24 units = 1 metre. North is up, everyone keeps right.
   Our street runs up the screen: oncoming lane x 24-96, your lane 96-168, verge 168-190, one-way red cycle
   path 190-240 (same direction as your lane), pavement from 240. The side street goes right, y 108-244:
   the near lane (away from the junction) is the lower half, 176-244. No signs, no shark teeth, no lights:
   the only rule in play is "turning gives way to straight on". */
(function(){
"use strict";
var L = 62;                       /* wheelbase */
/* The front wheels follow a tight right turn, the back wheels are pulled along behind them */
var TRACK = (function(){
  var pts = [], y, i, n = 102, R = 65, x0 = 132, yT = 275, out = [], rx = x0, ry = 366;
  for (y = 304; y > yT; y--) pts.push([x0, y]);
  for (i = 0; i <= n; i++) { var a = i / n * Math.PI / 2; pts.push([x0 + R - R * Math.cos(a), yT - R * Math.sin(a)]); }
  for (i = 1; i < 260; i++) pts.push([x0 + R + i, yT - R]);
  pts.forEach(function(p){
    var dx = rx - p[0], dy = ry - p[1], d = Math.sqrt(dx * dx + dy * dy);
    rx = p[0] + dx / d * L; ry = p[1] + dy / d * L;
    var ux = (p[0] - rx) / L, uy = (p[1] - ry) / L;
    /* the middle of the car is 32 behind the front axle */
    out.push([p[0] - ux * 32, p[1] - uy * 32, Math.atan2(ux, -uy) * 180 / Math.PI]);
  });
  return out;
})();
function carAt(s){
  s = Math.max(0, Math.min(TRACK.length - 1.001, s));
  var i = Math.floor(s), f = s - i, a = TRACK[i], b = TRACK[i + 1];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}
var WAIT = 84, ACROSS = 186, AWAY = 300;
function clamp(x){ return x < 0 ? 0 : x > 1 ? 1 : x; }
function io(x){ x = clamp(x); return x * x * (3 - 2 * x); }
function out(x){ x = clamp(x); return 1 - (1 - x) * (1 - x); }
function inn(x){ x = clamp(x); return x * x; }

/* Everything that moves is a function of time, so any moment can be drawn and checked on its own */
var LEN = {right:4000, wrong:1900};
function pose(mode, ms){
  var t = ms / 1000, p = {car:0, bike:372, tilt:0, foot:0, brake:0, skid:0, hey:0, van:-140, pedal:0};
  if (mode === "right") {
    p.car = t < 2.25 ? WAIT * out((t - .1) / 1.15) : WAIT + (AWAY - WAIT) * io((t - 2.25) / 1.7);
    p.brake = t > .25 && t < 2.2 ? 1 : 0;
    var u = Math.max(0, t - .1), v = 158;
    p.bike = 372 - (u < .5 ? v * u * u : v * (u - .25));
    p.van = -80 + Math.max(0, t - .5) * 210;
    p.pedal = u * 7;
  } else if (mode === "wrong") {
    p.car = ACROSS * (t < 1.0 ? .78 * inn((t + .15) / 1.15) / 1 : .78 + .22 * out((t - 1.0) / .45));
    if (t <= 0) p.car = 0;
    p.brake = t > 1.0 ? 1 : 0;
    /* rolls 34 units, sees the car, brakes over 28 and stops 1.2 m short of it */
    p.bike = 372 - 34 * inn(t / .55) - 28 * out((t - .55) / .42);
    p.skid = out((t - .58) / .4);
    p.tilt = -7 * Math.sin(Math.PI * clamp((t - .55) / .6)) - 3 * clamp((t - .7) / .3);
    p.foot = io((t - .85) / .2);
    p.hey = out((t - 1.15) / .2);
    p.pedal = Math.min(t, .5) * 7;
  }
  return p;
}
/* for people who asked for less motion: the one picture that tells the story */
var STILL = {right:1500, wrong:LEN.wrong};

var CAR = "M-15-51Q0-55 15-51Q21-49 21.5-38L22 38Q21.500 50 16 51.500Q0 54-16 51.500Q-21.500 50-22 38L-21.500-38Q-21-49-15-51Z";
function car(cls, name){
  return '<g class="' + cls + '"><g class="lamps"><path class="beam" d="M-19-49L-46-150Q-24-162-3-150L-9-51ZM19-49L46-150Q24-162 3-150L9-51Z"/></g>' +
    '<path class="body" d="M-22-15h-5q-2 1-1 5l6 1zM22-15h5q2 1 1 5l-6 1z"/><path class="body" d="' + CAR + '"/>' +
    '<path class="glass" d="M-17.500-19Q0-27 17.500-19L14.500-3Q0-8-14.500-3ZM-14.500 29Q0 33 14.500 29L17 41Q0 46-17 41ZM-19.500-15L-16.500-1V11H-19.500ZM19.500-15L16.500-1V11H19.500ZM-19.500 14H-16.500V27L-19.500 34ZM19.500 14H16.500V27L19.500 34Z"/>' +
    '<path class="crease" d="M-11-48L-13-27M11-48L13-27"/>' +
    '<path class="head" d="M-19-46L-9-50.500L-8-47L-17-42ZM19-46L9-50.500L8-47L17-42Z"/><path class="tail" d="M-20 44L-19 49L-8 51.500L-8 48ZM20 44L19 49L8 51.500L8 48Z"/>' +
    (name ? '<text class="roof" x="0" y="19" text-anchor="middle">' + name + '</text>' : "") +
    (name ? '<g class="blink"><path d="M15-51L22-43L26-49L20-55ZM16 51L22 44L27 50L20 56ZM23-16h6v7h-6z"/><path class="ray" d="M27-55l7-5M30-47l9-1M27 56l7 5M31 49l9 1"/></g>' : "") + '</g>';
}
var BIKE = '<g class="blight"><path class="beam" d="M-3-28L-13-74H13L3-28Z"/></g>' +
  '<path class="wheel" d="M0-28V-9M0 9V28"/><path class="frame" d="M0-12V14"/>' +
  '<path class="bags" d="M-10 14h6v12h-5q-2-5-1-12zM10 14h-6v12h5q2-5 1-12z"/><path class="wheel" d="M0 12V27"/>' +
  '<path class="crate" d="M-8-25h16v11H-8z"/><path class="slat" d="M-8-21.300H8M-8-17.700H8"/>' +
  '<path class="leek" d="M-4-24L2-15M0-25L5-16"/>' +
  '<path class="leg legL" d="M-4 9L-5-3"/><path class="leg legR" d="M4 9L5-3"/><path class="leg footdown" d="M5 9L16 6M16 8V1"/>' +
  '<path class="bar" d="M-12-7Q-9-12 0-11Q9-12 12-7"/><path class="arm" d="M-9 4L-11.500-7M9 4L11.500-7"/>' +
  '<path class="coat" d="M-11 5Q-10-1 0-2Q10-1 11 5Q10 12 0 13Q-10 12-11 5Z"/>' +
  '<path class="hair" d="M-6 3Q-6-4 0-4Q6-4 6 3Q6 8 2 9Q3 14 0 14Q-3 14-2 9Q-6 8-6 3Z"/><path class="face" d="M-4-2Q0-6 4-2Q0-1-4-2Z"/>' +
  '<path class="rear" d="M-2 26h4v4h-4z"/>';

/* the cycle path symbol: a side view of a bike, painted to be read by the riders coming up */
var SYMBOL = '<g class="symbol"><circle cx="-9.500" cy="6" r="6.500"/><circle cx="9.500" cy="6" r="6.500"/><path d="M-9.500 6L-4-6H6L0 6H-9.500M0 6L-5-9M-8-9.500H-2M9.500 6L5-11H10"/></g>';

function tree(x, y, r){
  var d = "", n = 11, i, a, q;
  for (i = 0; i <= n; i++) {
    a = i / n * Math.PI * 2; q = r * (i % n % 2 ? .88 : 1.04);
    d += (i ? "A" + (r * .34).toFixed(1) + " " + (r * .34).toFixed(1) + " 0 0 1 " : "M") + (x + q * Math.cos(a)).toFixed(1) + " " + (y + q * Math.sin(a)).toFixed(1);
  }
  return {shadow:'<path class="shade" transform="translate(-13 15)" d="' + d + '"/>', crown:'<path class="crown" d="' + d + 'Z"/><path class="twig" d="M' + x + " " + y + 'l' + (-r * .5) + " " + (-r * .3) + 'M' + x + " " + y + 'l' + (r * .55) + " " + (-r * .2) + 'M' + x + " " + y + 'l' + (r * .05) + " " + (r * .6) + 'M' + x + " " + y + 'l' + (-r * .1) + " " + (-r * .65) + '"/>'};
}
function dashes(x, y0, y1){ var s = "", y; for (y = y1; y > y0; y -= 54) s += "M" + x + " " + y + "v-34"; return s; }

function ground(uid, lesson){
  var t1 = tree(330, 40, 30), t2 = tree(352, 330, 34);
  return '<defs><pattern id="tile' + uid + '" width="15" height="15" patternUnits="userSpaceOnUse"><path class="tile" d="M0 0H15V15H0Z"/><path class="joint" d="M0 .5H15M.5 0V7.500M8 7.500V15M0 8H15"/></pattern></defs>' +
    '<path class="pave" d="M0-60H390V460H0Z" fill="url(#tile' + uid + ')"/>' +
    /* streets: one shape, with the corners rounded where the kerb turns */
    '<path class="kerb" d="M20-60H172V460H20ZM168 104H240Q270 104 270 104H400V248H284Q240 250 240 290H168Z"/>' +
    '<path class="tar" d="M24-60H168V460H24Z"/><path class="tar" d="M160 108H400V244H284Q236 246 236 294H160Z"/>' +
    '<path class="tar" d="M160 70H192V110H160ZM160 240H192V310H160Z"/><path class="tar" d="M236 60Q236 108 270 108H236Z"/>' +
    '<path class="seal" d="M110-60q-6 60 4 96t-8 70q-6 40 6 74M250 160q30-8 60 3t90-4M140 460q4-40-6-70t2-52"/>' +
    '<path class="red" d="M190-60H240V460H190Z"/><path class="redseam" d="M190 96H240M190 256H240"/>' +
    '<path class="verge" d="M168-60H190V84Q186 98 168 98ZM168 460V306Q171 288 190 284V460Z"/><path class="tuft" d="M175 20l2-6 2 6M182 52l2-6 2 6M174 74l2-6 2 6M174 318l2-6 2 6M182 352l2-6 2 6M175 380l2-6 2 6M181 304l2-6 2 6"/>' +
    '<circle class="lid" cx="62" cy="116" r="11"/><path class="lidline" d="M54 112h16M52 116h20M54 120h16"/>' +
    '<g class="paint"><path class="line" d="' + dashes(96, -60, 92) + dashes(96, 262, 440) + '"/><path class="line side" d="M258 176h34M312 176h34M366 176h34"/>' +
    (lesson ? "" : '<g transform="translate(215 74)">' + SYMBOL + '</g>') + '</g>' +
    t1.shadow + t2.shadow + t1.crown + t2.crown;
}
/* the lesson may show the order: 1 straight on, 2 the turn. The question never does. */
var ROUTES = '<g class="routes"><path class="rt" d="M215 262V170"/><path class="rh" d="M215 138l15 34h-30z"/>' +
  '<path class="rt" d="M262 210H306"/><path class="rh" d="M338 210l-34 15v-30z"/>' +
  '<text x="215" y="130" text-anchor="middle">1</text><text x="357" y="227" text-anchor="middle">2</text></g>';

var uid = 0;
function make(o){
  uid++;
  var el = document.createElement("div");
  el.className = "scene" + (o.lesson ? " is-lesson" : "");
  el.setAttribute("role", "img");
  el.setAttribute("aria-label", o.label);
  var vb = o.view;
  el.style.aspectRatio = vb[2] + "/" + vb[3];
  el.innerHTML = '<svg class="gnd" viewBox="' + vb.join(" ") + '" aria-hidden="true">' + ground(uid, o.lesson) + (o.lesson ? ROUTES : "") + '</svg>' +
    '<svg class="traffic" viewBox="' + vb.join(" ") + '" aria-hidden="true"><path class="skid" d="M215 402V338"/>' +
    '<g class="mv vanS">' + '<path class="shade" d="' + CAR + '"/></g><g class="mv van">' + car("other") + '</g>' +
    '<g class="mv carS"><path class="shade" d="' + CAR + '"/></g><g class="mv bikeS"><path class="shade" d="M-11 5L-3-27H3L11 5L4 28H-4Z"/></g>' +
    '<g class="mv bike"><g class="rider" transform="scale(1.14)">' + BIKE + '</g></g><g class="mv car">' + car("you", "You") + '</g>' +
    '<g class="hey"><path d="M247 291L264 268H334V314H264Z"/><text x="297" y="306" text-anchor="middle">H\u00e9!</text></g></svg>';
  function q(s){ return el.querySelector(s); }
  var n = {car:q(".car"), carS:q(".carS"), bike:q(".bike"), bikeS:q(".bikeS"), van:q(".van"), vanS:q(".vanS"), legL:q(".legL"), legR:q(".legR"), skid:q(".skid"), hey:q(".hey")};
  function put(g, x, y, r){ g.setAttribute("transform", "translate(" + x.toFixed(2) + " " + y.toFixed(2) + ")" + (r ? " rotate(" + r.toFixed(2) + ")" : "")); }
  el.draw = function(mode, ms){
    var p = pose(mode, ms), c = carAt(p.car);
    put(n.car, c[0], c[1], c[2]); put(n.carS, c[0] - 6, c[1] + 7, c[2]);
    put(n.bike, 215, p.bike, p.tilt); put(n.bikeS, 210, p.bike + 6, p.tilt);
    put(n.van, 60, p.van, 180); put(n.vanS, 54, p.van + 7, 180);
    var k = Math.sin(p.pedal) * 5;
    n.legL.setAttribute("d", "M-4 9L-5 " + (-1 + k).toFixed(1)); n.legR.setAttribute("d", "M4 9L5 " + (-1 - k).toFixed(1));
    el.classList.toggle("braking", !!p.brake);
    el.classList.toggle("stopped", p.foot > .5);
    n.skid.setAttribute("d", "M215 " + (372 + 28 - 34) + "V" + (372 + 28 - 34 - 28 * p.skid).toFixed(1)); n.skid.style.opacity = p.skid ? 1 : 0;
    n.hey.style.opacity = p.hey;
    el.shown = {mode:mode, ms:ms};
  };
  el.blink = function(on){ el.classList.toggle("lit", on); };
  el.draw("idle", 0);
  el.blink(true);
  return el;
}
window.SCENE = {make:make, pose:pose, carAt:carAt, CAR:CAR, LEN:LEN, STILL:STILL};
})();
