/* A place is a small pack that loads when it is needed. It borrows the car, the people, the surfaces and the skies of the drive
   and brings only its own street, mirror pictures and colours (../../studio/place.py). What comes out goes to KlaarDraw and setMood as the drive's files do.
   KLAAR_PLACE.paths = {drive: where the drive's data is, places: where the places are}, seen from the page. */
(function(){
"use strict";
var kept = {};
function get(url){ return fetch(url).then(function(r){ if (!r.ok) throw new Error(url); return r; }); }
/* each file is fetched once and kept; one that failed is tried again next time */
function once(url, how){ return kept[url] || (kept[url] = how(url).catch(function(e){ delete kept[url]; throw e; })); }
function json(url){ return once(url, function(u){ return get(u).then(function(r){ return r.json(); }); }); }
function packed(url){ return once(url, function(u){ return get(u).then(function(r){ return new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(); }); }); }
function image(url){ return once(url, function(u){ return new Promise(function(ok, no){ var i = new Image(); i.onload = function(){ ok(i); }; i.onerror = function(){ no(new Error(u)); }; i.src = u; }); }); }

var P = window.KLAAR_PLACE = {names:["roundabout","shops","homes"], paths:{drive:"../drive/data/", places:""},
  load:function(name){ var d = P.paths.drive, at = P.paths.places + name + "/";
    return Promise.all([json(d + "shared.json"), packed(d + "live.bin.gz"), image(d + "surfaces.webp"), json(at + "place.json"), packed(at + "street.bin.gz")]).then(function(q){
      var D = q[0], own = q[3];
      if (own.drive != D.mats.length) throw new Error(name + " was made for another drive: bake it again");
      return (Object.keys(own.live).length ? packed(at + "live.bin.gz") : Promise.resolve(null)).then(function(more){
        return {shared:Object.assign({}, own, {mats:D.mats.concat(own.mats), live:D.live, more:own.live, layers:D.layers}), street:q[4], live:q[1], more:more, surfaces:q[2]}; }); }); },
  mood:function(name, m){ var d = P.paths.drive, at = P.paths.places + name + "/";
    return Promise.all([json(at + m + ".json"), json(d + m + "-mats.json"), json(at + m + "-mats.json"), image(d + m + "-sky.webp"), image(at + m + "-mirror.webp")]).then(function(q){
      return {mood:m, numbers:q[0], mats:q[1].concat(q[2]), sky:q[3], mirror:q[4]}; }); }
};
})();
