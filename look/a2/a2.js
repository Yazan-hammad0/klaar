"use strict";
var MOODS=["evening","night","morning"],m=new URLSearchParams(location.search).get("m");if(MOODS.indexOf(m)<0)m="evening";
document.getElementById("plate").src=m+".webp";
/* where the car and the cyclist stand in the picture, as parts of 390 by 844 */
var AT={me:[70,726],her:[338,748]},R=390/844;
function place(){var w=innerWidth,h=innerHeight,s=Math.max(w/390,h/844),x0=(w-390*s)/2,y0=h-844*s;for(var k in AT){var e=document.getElementById(k);e.style.setProperty("--x",x0+AT[k][0]*s+"px");e.style.setProperty("--y",y0+AT[k][1]*s+"px")}}
addEventListener("resize",place);place();
