/* The junction, seen from above. 24 units = 1 metre. North is up, everyone keeps right.
   Our street runs up the screen: oncoming lane x 24-96, your lane 96-168, verge 168-190, one-way red cycle
   path 190-240 (same direction as your lane), pavement from 240. The side street goes right, y 108-244:
   the near lane (away from the junction) is the lower half, 176-244. No signs, no shark teeth, no lights:
   the only rule in play is "turning gives way to straight on". */
(function(){
"use strict";
var L = 62;                       /* wheelbase */
/* The front wheels follow a tight right turn, the back wheels are pulled along behind them */
function track(x0, yT, R, dir){
  var pts = [], y, i, n = Math.round(R * Math.PI / 2), out = [], rx = x0, ry = 366;
  for (y = 304; y > yT; y--) pts.push([x0, y]);
  for (i = 0; i <= n; i++) { var a = i / n * Math.PI / 2; pts.push([x0 + dir * (R - R * Math.cos(a)), yT - R * Math.sin(a)]); }
  for (i = 1; i < 300; i++) pts.push([x0 + dir * (R + i), yT - R]);
  pts.forEach(function(p){
    var dx = rx - p[0], dy = ry - p[1], d = Math.sqrt(dx * dx + dy * dy);
    rx = p[0] + dx / d * L; ry = p[1] + dy / d * L;
    var ux = (p[0] - rx) / L, uy = (p[1] - ry) / L;
    /* the middle of the car is 32 behind the front axle */
    out.push([p[0] - ux * 32, p[1] - uy * 32, Math.atan2(ux, -uy) * 180 / Math.PI]);
  });
  return out;
}
var TRACK = track(132, 275, 65, 1), LEFT = track(276, 230, 88, -1);
function carAt(s, left){
  var T = left ? LEFT : TRACK;
  s = Math.max(0, Math.min(T.length - 1.001, s));
  var i = Math.floor(s), f = s - i, a = T[i], b = T[i + 1];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}
var START = 14, WAITL = 44, WAIT = 56, ACROSS = 232, AWAY = 330;
function clamp(x){ return x < 0 ? 0 : x > 1 ? 1 : x; }
function io(x){ x = clamp(x); return x * x * (3 - 2 * x); }
function out(x){ x = clamp(x); return 1 - (1 - x) * (1 - x); }
function inn(x){ x = clamp(x); return x * x; }

/* Everything that moves is a function of time, so any moment can be drawn and checked on its own */
var LEN = {right:3300, wrong:1900, left:4300};
function pose(mode, ms){
  var t = ms / 1000, p = {car:START, bike:354, tilt:0, foot:0, brake:0, leek:0, hey:0, thanks:0, van:-140, pedal:0};
  if (mode === "right") {
    /* you wait before the red. She crosses, and only on the other side does she put a hand up */
    p.car = START + (WAIT - START) * out((t - .1) / 1.0);
    p.brake = t > .25 && t < 2.9 ? 1 : 0;
    var u = Math.max(0, t - .1), v = 158, w = clamp((u - 1.07) / 1.9);
    p.bike = 354 - (u < .5 ? v * u * u : u < 1.07 ? v * (u - .25) : 130 + 154 * (1 - (1 - w) * (1 - w)));
    p.thanks = p.bike < 71.5 ? out((t - 2.75) / .25) : 0;
    p.pedal = Math.min(u, 2.6) * 7;
  } else if (mode === "left") {
    p.car = t < 2.6 ? WAITL * out((t - .1) / .8) : WAITL + (AWAY - WAITL) * io((t - 2.6) / 1.6);
    p.brake = t > .25 && t < 2.6 ? 1 : 0;
    /* she comes the other way too, on her own path */
    p.bike = -10 + Math.max(0, t - .15) * 108; p.pedal = t * 7;
    p.van = -60 + Math.max(0, t - .3) * 215;
  } else if (mode === "wrong") {
    p.car = START + (ACROSS - START) * (t < 1.0 ? .78 * inn(t) : .78 + .22 * out((t - 1.0) / .45));
    p.brake = t > 1.0 ? 1 : 0;
    /* rolls on, sees the car, brakes and stops 1.9 m short of it */
    p.bike = 354 - 11 * inn(t / .55) - 9 * out((t - .55) / .42);
    /* a leek jumps out of the crate */
    p.leek = clamp((t - .72) / .5);
    p.tilt = -7 * Math.sin(Math.PI * clamp((t - .55) / .6)) - 3 * clamp((t - .7) / .3);
    p.foot = io((t - .85) / .2);
    p.hey = out((t - 1.15) / .2);
    p.pedal = Math.min(t, .5) * 7;
  }
  return p;
}
/* for people who asked for less motion: the one picture that tells the story */
var STILL = {right:3300, wrong:LEN.wrong, left:1090};

var CAR = "M-15-51Q0-55 15-51Q21-49 21.5-38L22 38Q21.500 50 16 51.500Q0 54-16 51.500Q-21.500 50-22 38L-21.500-38Q-21-49-15-51Z";
function car(cls, name, left, u){
  return '<g class="' + cls + '"><g class="lamps"><path fill="url(#b' + u + ')" class="beam" d="M-19-49L-46-150Q-24-162-3-150L-9-51ZM19-49L46-150Q24-162 3-150L9-51Z"/></g>' +
    '<path class="body" d="M-22-15h-5q-2 1-1 5l6 1zM22-15h5q2 1 1 5l-6 1z"/><path class="body" d="' + CAR + '"/>' +
    '<path class="glass" d="M-17.500-19Q0-27 17.500-19L14.500-3Q0-8-14.500-3ZM-14.500 29Q0 33 14.500 29L17 41Q0 46-17 41ZM-19.500-15L-16.500-1V11H-19.500ZM19.500-15L16.500-1V11H19.500ZM-19.500 14H-16.500V27L-19.500 34ZM19.500 14H16.500V27L19.500 34Z"/>' +
    '<path class="crease" d="M-11-48L-13-27M11-48L13-27"/>' +
    '<path class="head" d="M-19-46L-9-50.500L-8-47L-17-42ZM19-46L9-50.500L8-47L17-42Z"/><path class="tail" d="M-20 44L-19 49L-8 51.500L-8 48ZM20 44L19 49L8 51.500L8 48Z"/>' +
    (name ? '<text class="roof" x="0" y="19" text-anchor="middle">' + name + '</text>' : "") +
    (name ? '<g class="blink"' + (left ? ' transform="scale(-1 1)"' : "") + '><path d="M15-51L22-43L26-49L20-55ZM16 51L22 44L27 50L20 56ZM23-16h6v7h-6z"/><path class="ray" d="M27-55l7-5M30-47l9-1M27 56l7 5M31 49l9 1"/></g>' : "") + '</g>';
}
/* two leeks in her crate. One of them is the one that falls out */
var LEEKS = '<path class="stalk" d="M-5-14L-4-20"/><path class="leaf" d="M-4-20L-7-31M-4-20L-3-33M-4-20L0-30"/><g class="loose"><path class="stalk" d="M4-14L4-20"/><path class="leaf" d="M4-20L2-32M4-20L6-33M4-20L10-29"/></g>';
var LEEK = '<path class="shade" d="M-15 4H1L17 8L13 0H-15Z"/><path class="stalk big" d="M-14 0H0"/><path class="leaf big" d="M0 0L15-6M0 0L18 0M0 0L14 6"/><path class="root" d="M-16-2L-20-4M-16 0H-21M-16 2L-19 4"/>';
function bike(u){ return '<g class="blight"><path fill="url(#c' + u + ')" class="beam" d="M-3-28L-13-74H13L3-28Z"/></g>' +
  '<path class="wheel" d="M0-28V-9M0 9V28"/><path class="frame" d="M0-12V14"/>' +
  '<path class="bags" d="M-10 14h6v12h-5q-2-5-1-12zM10 14h-6v12h5q2-5 1-12z"/><path class="wheel" d="M0 12V27"/>' +
  '<path class="crate" d="M-8-25h16v11H-8z"/><path class="slat" d="M-8-21.300H8M-8-17.700H8"/>' +
  LEEKS +
  '<path class="leg legL" d="M-4 9L-5-3"/><path class="leg legR" d="M4 9L5-3"/><path class="leg footdown" d="M5 9L16 6M16 8V1"/>' +
  '<path class="bar" d="M-12-7Q-9-12 0-11Q9-12 12-7"/><path class="arm" d="M9 4L11.500-7"/><path class="arm hold" d="M-9 4L-11.500-7"/>' +
  '<path class="coat" d="M-11 5Q-10-1 0-2Q10-1 11 5Q10 12 0 13Q-10 12-11 5Z"/>' +
  '<path class="hair" d="M-6 3Q-6-4 0-4Q6-4 6 3Q6 8 2 9Q3 14 0 14Q-3 14-2 9Q-6 8-6 3Z"/><path class="face" d="M-4-2Q0-6 4-2Q0-1-4-2Z"/>' +
  /* one hand up, straight above her shoulder and close to her head: nobody can take that for a turn signal */
  '<g class="wave"><path class="arm" d="M-9 5L-9.500 1"/><path class="palm" d="M-13.500-1.500L-13-7M-11-2.500L-11-9M-8.500-2.500L-8-8.500M-6.500-.500L-4.500-4"/><circle class="face" cx="-9.800" cy="-.500" r="4.200"/></g>' +
  '<path class="rear" d="M-2 26h4v4h-4z"/>'; }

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

var DEFS = function(u){ return '<linearGradient id="c' + u + '" gradientUnits="userSpaceOnUse" x1="0" y1="-28" x2="0" y2="-74"><stop offset="0" stop-color="#FFF6CF" stop-opacity=".5"/><stop offset="1" stop-color="#FFF6CF" stop-opacity="0"/></linearGradient>' +
  '<linearGradient id="b' + u + '" gradientUnits="userSpaceOnUse" x1="0" y1="-45" x2="0" y2="-155"><stop offset="0" stop-color="#FFF6CF" stop-opacity=".5"/><stop offset="1" stop-color="#FFF6CF" stop-opacity="0"/></linearGradient>' +
  '<pattern id="tile' + u + '" width="15" height="15" patternUnits="userSpaceOnUse"><path class="tile" d="M0 0H15V15H0Z"/><path class="joint" d="M0 .5H15M.5 0V7.500M8 7.500V15M0 8H15"/></pattern>'; };
/* the lesson's own street: you turn left, a car and a cyclist come the other way and go straight on. Oncoming
   lane x 168-240, yours 240-312. On the far left a red one-way cycle path for that same direction, x 98-146, that
   runs on through the side street. The side street goes left; its far half, y 108-176, is the lane you turn into. */
function groundLeft(u){
  var t1 = tree(344, 150, 30), t2 = tree(24, 306, 34);
  return '<defs>' + DEFS(u) + '</defs><path d="M-400-60H790V460H-400Z" fill="url(#tile' + u + ')"/>' +
    '<path class="kerb" d="M164-60H316V460H164V284H94Q94 248 60 248H-400V104H60Q94 104 94 68V-60Z"/>' +
    '<path class="tar" d="M168-60H312V460H168Z"/><path class="tar" d="M-400 108H172V244H-400Z"/><path class="tar" d="M60 109Q98 109 98 68V112H60Z"/><path class="tar" d="M60 243Q98 243 98 288V240H60Z"/><path class="tar" d="M140 74H172V112H140Z"/><path class="tar" d="M140 240H172V286H140Z"/>' +
    '<path class="red" d="M98-60H146V460H98Z"/><path class="redseam" d="M98 96H146M98 256H146"/>' +
    '<path class="verge" d="M146-60H168V84Q152 88 146 98ZM146 460V254Q152 268 168 272V460Z"/>' +
    '<g class="paint"><path class="line" d="' + dashes(240, -60, 88) + dashes(240, 262, 440) + 'M88 176h-34M34 176h-34M-20 176h-34M-74 176h-34"/></g>' +
    '<g class="routes"><path class="rt" d="M204 228V290M122 228V290"/><path class="rh" d="M204 324l15-36h-30zM122 324l15-36h-30z"/><path class="rt" d="M82 142H46"/><path class="rh" d="M12 142l36-15v30z"/><text x="204" y="217" text-anchor="middle">1</text><text x="122" y="217" text-anchor="middle">1</text><text x="-8" y="159" text-anchor="middle">2</text></g>' +
    t1.shadow + t2.shadow + t1.crown + t2.crown;
}
function ground(uid){
  var t1 = tree(330, 40, 30), t2 = tree(352, 330, 34);
  return '<defs>' + DEFS(uid) + '</defs>' +
    '<path class="pave" d="M-400-60H790V460H-400Z" fill="url(#tile' + uid + ')"/>' +
    /* streets: one shape, with the corners rounded where the kerb turns */
    '<path class="kerb" d="M20-60H172V460H20ZM168 104H240Q270 104 270 104H800V248H284Q240 250 240 290H168Z"/>' +
    '<path class="tar" d="M24-60H168V460H24Z"/><path class="tar" d="M160 108H800V244H284Q236 246 236 294H160Z"/>' +
    '<path class="tar" d="M160 70H192V110H160ZM160 240H192V310H160Z"/><path class="tar" d="M236 60Q236 108 270 108H236Z"/>' +
    '<path class="seal" d="M110-60q-6 60 4 96t-8 70q-6 40 6 74M250 160q30-8 60 3t90-4M140 460q4-40-6-70t2-52"/>' +
    '<path class="red" d="M190-60H240V460H190Z"/><path class="redseam" d="M190 96H240M190 256H240"/>' +
    '<path class="verge" d="M168-60H190V84Q186 98 168 98ZM168 460V306Q171 288 190 284V460Z"/>' +
    '<circle class="lid" cx="62" cy="116" r="11"/><path class="lidline" d="M54 112h16M52 116h20M54 120h16"/>' +
    '<g class="paint"><path class="line" d="' + dashes(96, -60, 92) + dashes(96, 262, 440) + '"/><path class="line side" d="M258 176h34M312 176h34M366 176h34M420 176h34M474 176h34M528 176h34M582 176h34"/>' +
    '</g>' +
    t1.shadow + t2.shadow + t1.crown + t2.crown;
}
var uid = 0;
function make(o){
  uid++;
  var el = document.createElement("div");
  el.className = "scene" + (o.lesson ? " is-lesson" : "");
  el.setAttribute("role", "img");
  el.setAttribute("aria-label", o.label);
  var vb = o.view;
  el.style.aspectRatio = vb[2] + "/" + vb[3];
  el.innerHTML = '<svg class="gnd" viewBox="' + vb.join(" ") + '" aria-hidden="true">' + (o.lesson ? groundLeft(uid) : ground(uid)) + '</svg>' +
    '<svg class="traffic" viewBox="' + vb.join(" ") + '" aria-hidden="true">' +
    '<g class="mv vanS">' + '<path class="shade" d="' + CAR + '"/></g><g class="mv van">' + car('other', '', false, uid) + '</g>' +
    '<g class="mv carS"><path class="shade" d="' + CAR + '"/></g><g class="mv bikeS"><path class="shade" d="M-11 5L-3-27H3L11 5L4 28H-4Z"/></g>' +
    '<g class="mv bike"><g class="rider" transform="scale(1.14)">' + '<rect class="hit" x="-24" y="-34" width="48" height="68"/>' + bike(uid) + '</g></g><g class="mv car">' + car("you", "You", o.lesson, uid) + '</g>' +
    '<g class="fallen">' + LEEK + '</g><g class="hey"><path d="M249 330L266 307H336V353H266Z"/><text x="299" y="345" text-anchor="middle">H\u00e9!</text></g>' +
    '<g class="hey thanks"><path d="M249 78L266 55H376V101H264Z"/><text x="318" y="92" text-anchor="middle">Dank je!</text></g>' +
    '<g class="hey mefirst"><path d="M92 76L75 53H-24V99H75Z"/><text x="25" y="90" text-anchor="middle">Me first.</text></g></svg>';
  function q(s){ return el.querySelector(s); }
  var n = {car:q(".car"), carS:q(".carS"), bike:q(".bike"), bikeS:q(".bikeS"), van:q(".van"), vanS:q(".vanS"), legL:q(".legL"), legR:q(".legR"), leek:q(".fallen"), hey:q(".hey"), thanks:q(".thanks"), mefirst:q(".mefirst")};
  function put(g, x, y, r){ g.setAttribute("transform", "translate(" + x.toFixed(2) + " " + y.toFixed(2) + ")" + (r ? " rotate(" + r.toFixed(2) + ")" : "")); }
  el.draw = function(mode, ms){
    var p = pose(mode, ms), c = carAt(p.car, o.lesson), vx = o.lesson ? 204 : 60;
    put(n.car, c[0], c[1], c[2]); put(n.carS, c[0] - 6, c[1] + 7, c[2]);
    var bx = o.lesson ? 122 : 220, br = o.lesson ? 180 : p.tilt;
    put(n.bike, bx, p.bike, br); put(n.bikeS, bx - 5, p.bike + 6, br);
    put(n.van, vx, p.van, 180); put(n.vanS, vx - 6, p.van + 7, 180);
    var k = Math.sin(p.pedal) * 5;
    n.legL.setAttribute("d", "M-4 9L-5 " + (-1 + k).toFixed(1)); n.legR.setAttribute("d", "M4 9L5 " + (-1 - k).toFixed(1));
    el.classList.toggle("braking", !!p.brake);
    el.classList.toggle("stopped", p.foot > .5);
    /* where the leek is: 0 in the crate, 1 on the red asphalt, just in front of her. Next time it is still lying
       there, and she takes it along when she passes */
    var f = mode === "wrong" ? p.leek : el.lost ? 1 - clamp((298 - p.bike) / 34) : 0, up = Math.sin(f * Math.PI) * 26, k2 = out(f);
    n.leek.setAttribute("transform", "translate(" + (224 + 7 * k2).toFixed(1) + " " + ((p.bike - 26) * (1 - k2) + 262 * k2 - (mode === "wrong" ? up * .4 : 0)).toFixed(1) + ") rotate(" + (-90 + 118 * k2).toFixed(1) + ") scale(" + (.9 + up / 60).toFixed(2) + ")");
    n.leek.style.opacity = f > .04 ? 1 : 0; el.classList.toggle("spilt", f > .04); el.leek = f;
    n.hey.style.opacity = p.hey; n.thanks.style.opacity = p.thanks; n.mefirst.style.opacity = o.lesson && ms === STILL.left ? 1 : 0;
    el.classList.toggle("waving", p.thanks > .3);
    el.shown = {mode:mode, ms:ms};
  };
  el.lost = !!o.lost;
  el.blink = function(on){ el.classList.toggle("lit", on); };
  el.draw("idle", 0);
  el.blink(true);
  return el;
}
/* the cyclist and your car on their own, for the other screens */
function rider(spilt){ uid++; return '<svg' + (spilt ? ' class="spilt"' : '') + ' viewBox="-24 -32 48 66" aria-hidden="true"><defs>' + DEFS(uid) + '</defs>' + bike(uid) + '</svg>'; }
function yours(vb){ uid++; return '<svg class="mycar" viewBox="' + vb + '" aria-hidden="true"><defs>' + DEFS(uid) + '</defs>' + car("car", "You", false, uid) + '</svg>'; }
function leek(){ return '<svg class="lying" viewBox="-22 -12 44 24" aria-hidden="true">' + LEEK + '</svg>'; }
/* a Dutch police car, its lights off: the picture must not say which signals count */
function police(){ uid++; return '<svg class="police" viewBox="-31 -58 62 116" aria-hidden="true"><defs>' + DEFS(uid) + '</defs>' + car("cop", "", false, uid) +
  '<path fill="#1B4FA8" d="M-22-12l6 5v8l-6-5zM22-12l-6 5v8l6-5zM-22 14l6 5v8l-6-5zM22 14l-6 5v8l6-5z"/><path fill="#E8502A" d="M-22 1l6 5v8l-6-5zM22 1l-6 5v8l6-5z"/><path fill="#1B4FA8" d="M-14-42L0-34L14-42V-35L0-27L-14-35Z"/><rect x="-14" y="6" width="28" height="7" rx="2" fill="#8D959C" stroke="#17191B" stroke-width="1.200"/>' +
  '<g class="siren"><circle class="glow" cx="-9" cy="9.500" r="19"/><circle class="glow g2" cx="9" cy="9.500" r="19"/><rect x="-14" y="6" width="28" height="7" rx="2" fill="#2F7BFF" stroke="#fff" stroke-width="1.500"/><path class="horn" d="M-14-60Q0-70 14-60M-20-70Q0-84 20-70M-26-80Q0-98 26-80"/></g></svg>'; }
window.SCENE = {leek:leek, police:police, rider:rider, yours:yours, tree:tree, SYMBOL:SYMBOL, make:make, pose:pose, carAt:carAt, CAR:CAR, LEN:LEN, STILL:STILL};
})();
