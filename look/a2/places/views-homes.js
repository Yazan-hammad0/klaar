/* The views of the quiet residential street. You drive along +x, so your lane is at y below zero. Turns are clockwise from above, 0 looks along +y. */
(function(){
"use strict";
var Q = Math.PI / 2, W = Math.PI, PAINTS = [[.05, .08, .16], [.30, .31, .32], [.62, .62, .60], [.10, .02, .02], [.05, .07, .06]], WHO = [[.03, .05, .10], [.32, .12, .05]];
function you(x, y, turn, more){ return Object.assign({mesh:"car", x:x, y:y, z:0, turn:turn, half:.92, len:2, dark:.86}, more); }
function car(x, y, turn, c){ return {mesh:"other", x:x, y:y, z:0, turn:turn, half:.92, len:2, dark:.84, coat:PAINTS[c], high:1 + .02 * c}; }
function rider(x, y, turn, c){ return {mesh:"bike" + c * 3, x:x, y:y, z:.006, turn:turn, half:.2, len:.8, dark:.6, coat:WHO[c], look:[1 + 8 * 2 + 64, 4 + 64][c], extra:0}; }
function behind(q, fov){ var d = [Math.sin(q.turn), Math.cos(q.turn)]; return {eye:[q.x - d[0] * 11.2 + d[1] * .5, q.y - d[1] * 11.2 - d[0] * .5, 4.3], at:[q.x + d[0] * 9 + d[1] * .7, q.y + d[1] * 9 - d[0] * .7, 1.5], fov:fov || 60, shift:.05}; }

function homes(){
  var zone = you(-72, -1.2, Q), between = you(-15, -1.2, Q), before = you(19.5, -1.2, Q, {brake:true}), at = you(29.6, -1.2, Q, {brake:true}), drive = you(-35.5, -1.2, Q);
  return [
    {name:"Into the 30 zone", cam:behind(zone), things:[zone, car(-19, 1.2, -Q, 2)]},
    {name:"Between the parked cars", cam:behind(between), things:[between, car(30, 1.2, -Q, 0)]},
    {name:"Before the equal junction", cam:behind(before), things:[before, car(37.25, -6.2, 0, 3), car(62, 1.2, -Q, 1)]},
    {name:"At the equal junction", cam:behind(at), things:[at, car(37.25, -5.4, 0, 3), rider(34.9, 11, W, 0)]},
    {name:"A driveway", cam:{eye:[-43, -7, 7.4], at:[-28.8, 6.2, .4], fov:58, shift:.04}, things:[drive, car(-4, 1.2, -Q, 4)]},
    {name:"From above", cam:{eye:[-30, -16, 58], at:[14, 1, 0], fov:66, shift:0}, things:[before, car(37.25, -10.5, 0, 3), car(62, 1.2, -Q, 1), rider(34.9, 17, W, 1)]}
  ];
}
window.KLAAR_VIEWS = Object.assign(window.KLAAR_VIEWS || {}, {homes:{title:"Quiet street", button:"Homes", views:homes}});
})();
