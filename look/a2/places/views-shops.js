/* The views of the shopping street. You drive along +x, so your lane is at y below zero. Turns are clockwise from above, 0 looks along +y. */
(function(){
"use strict";
var Q = Math.PI / 2, W = Math.PI, PAINTS = [[.05, .08, .16], [.30, .31, .32], [.62, .62, .60], [.10, .02, .02], [.05, .07, .06]], CREAM = [.78, .70, .50];
function you(x, y, turn, more){ return Object.assign({mesh:"car", x:x, y:y, z:0, turn:turn, half:.92, len:2, dark:.86}, more); }
function car(x, y, turn, c){ return {mesh:"other", x:x, y:y, z:0, turn:turn, half:.92, len:2, dark:.84, coat:PAINTS[c], high:1 + .02 * c}; }
function bus(x, y, turn, more){ return Object.assign({mesh:"bus", x:x, y:y, z:0, turn:turn, half:1.29, len:6, dark:.84, coat:CREAM}, more); }
function behind(q, fov){ var d = [Math.sin(q.turn), Math.cos(q.turn)]; return {eye:[q.x - d[0] * 11.2 + d[1] * .5, q.y - d[1] * 11.2 - d[0] * .5, 4.3], at:[q.x + d[0] * 9 + d[1] * .7, q.y + d[1] * 9 - d[0] * .7, 1.5], fov:fov || 60, shift:.05}; }

function shops(){
  var waiting = bus(33.6, -4.5, Q, {brake:true});
  var coming = you(-55, -1.5, Q), near = you(-20, -1.5, Q), stopped = you(-7.2, -1.5, Q, {brake:true}), past = you(12, -1.5, Q), side = you(60.6, 12, W, {brake:true}), empty = you(17, -1.5, Q);
  return [
    {name:"Into the shopping street", cam:behind(coming), things:[coming, car(-30, 1.5, -Q, 0), car(40, 1.5, -Q, 2), waiting]},
    {name:"The zebra ahead", cam:behind(near), things:[near, car(13, 1.5, -Q, 3), waiting]},
    {name:"Stopped before the zebra", cam:behind(stopped), things:[stopped, car(8.5, 1.5, -Q, 1), waiting]},
    {name:"The bus at its stop", cam:behind(past), things:[past, car(48, 1.5, -Q, 4), waiting]},
    {name:"Coming up to the bus stop", cam:{eye:[7, -.6, 4.6], at:[34, -4.4, .9], fov:56, shift:.05}, things:[empty, car(50, 1.5, -Q, 1)]},
    {name:"From the side street, giving way", cam:{eye:[65.6, 23, 6.2], at:[59.6, 1, .4], fov:62, shift:.05}, things:[side, car(52, -1.5, Q, 2), car(78, 1.5, -Q, 0)]},
    {name:"From above", cam:{eye:[-4, -17, 56], at:[21, 2, 0], fov:64, shift:0}, things:[stopped, waiting, car(9, 1.5, -Q, 1), car(60.6, 12, W, 2)]}
  ];
}
window.KLAAR_VIEWS = Object.assign(window.KLAAR_VIEWS || {}, {shops:{title:"Shopping street", button:"Shops", views:shops}});
})();
