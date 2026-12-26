/* Can a licence from another country usually be swapped for a Dutch one? Every rule, the country lists and their sources are in this file.
   Read on 24 December 2026. Recheck all of it (the RDW pages first) before changing anything here, and move CHECKED.
   Only the Dutch rules: nothing about driving in or swapping into any other country.
   The answer is always "usually": the RDW and the town hall decide each case. */
(function(){
"use strict";
var CHECKED = "24 December 2026";
var SRC = {
  exchange: "https://www.rdw.nl/en/driving-licence/foreign-driving-licence/exchanging-a-foreign-driving-licence",
  driving: "https://www.rdw.nl/en/driving-licence/foreign-driving-licence/driving-with-a-foreign-driving-licence",
  checklist: "https://www.rdw.nl/het-rijbewijs/buitenlands-rijbewijs/buitenlands-rijbewijs-omwisselen",
  /* Regeling omwisseling niet-Nederlandse rijbewijzen, article 2: the 30% ruling also covers people in the holder's household.
     The RDW pages do not mention family. */
  family: "https://wetten.overheid.nl/BWBR0008041/"
};
var NONE = "none";   /* "I don't have a licence" */

/* EU and EFTA: a licence can always be swapped, even if it has expired. */
var EU = ("Austria|Belgium|Bulgaria|Croatia|Cyprus|Czechia|Denmark|Estonia|Finland|France|Germany|Greece|Hungary|Iceland|Ireland|Italy|Latvia|" +
  "Liechtenstein|Lithuania|Luxembourg|Malta|Norway|Poland|Portugal|Romania|Slovakia|Slovenia|Spain|Sweden|Switzerland").split("|");

/* Outside the EU and EFTA, the RDW swaps only these, and only these categories. */
var ALL = "all categories";
var LISTED = {
  "Andorra":"cars (B)", "Canada: Alberta":"cars (class 5)", "Canada: Québec":"cars (class 5)", "Gibraltar":ALL, "Guernsey":ALL, "Isle of Man":ALL,
  "Israel":"cars (B)", "Japan":"cars (B) and motorcycles (A)", "Jersey":ALL, "Monaco":ALL, "Singapore":"cars (class 3) and motorcycles (class 2)",
  "South Korea":"cars (1st or 2nd class ordinary)", "Taiwan":"cars (B)", "United Kingdom":"all categories (towing with a trailer, BE, only if you passed a separate test for it)",
  "Aruba":ALL, "Bonaire":ALL, "Curaçao":ALL, "Saba":ALL, "Sint Eustatius":ALL, "Sint Maarten":ALL
};
var NOT_PROVISIONAL = ["United Kingdom", "Gibraltar", "Guernsey"];   /* a learner or provisional licence does not count */

/* Every other country and territory, so people can find theirs. */
var OTHER = ("Afghanistan|Albania|Algeria|Angola|Antigua and Barbuda|Argentina|Armenia|Australia|Azerbaijan|Bahamas|Bahrain|Bangladesh|Barbados|Belarus|Belize|Benin|Bermuda|" +
  "Bhutan|Bolivia|Bosnia and Herzegovina|Botswana|Brazil|Brunei|Burkina Faso|Burundi|Cabo Verde|Cambodia|Cameroon|Canada: another province or territory|Cayman Islands|" +
  "Central African Republic|Chad|Chile|China|Colombia|Comoros|Congo|Costa Rica|Côte d’Ivoire|Cuba|Djibouti|Dominica|Dominican Republic|DR Congo|Ecuador|Egypt|El Salvador|" +
  "Equatorial Guinea|Eritrea|Eswatini|Ethiopia|Faroe Islands|Fiji|Gabon|Gambia|Georgia|Ghana|Greenland|Grenada|Guatemala|Guinea|Guinea-Bissau|Guyana|Haiti|Honduras|" +
  "Hong Kong|India|Indonesia|Iran|Iraq|Jamaica|Jordan|Kazakhstan|Kenya|Kiribati|Kosovo|Kuwait|Kyrgyzstan|Laos|Lebanon|Lesotho|Liberia|Libya|Macau|Madagascar|Malawi|" +
  "Malaysia|Maldives|Mali|Marshall Islands|Mauritania|Mauritius|Mexico|Micronesia|Moldova|Mongolia|Montenegro|Morocco|Mozambique|Myanmar|Namibia|Nauru|Nepal|New Zealand|" +
  "Nicaragua|Niger|Nigeria|North Korea|North Macedonia|Oman|Pakistan|Palau|Palestine|Panama|Papua New Guinea|Paraguay|Peru|Philippines|Puerto Rico|Qatar|Russia|Rwanda|" +
  "Saint Kitts and Nevis|Saint Lucia|Saint Vincent and the Grenadines|Samoa|San Marino|São Tomé and Príncipe|Saudi Arabia|Senegal|Serbia|Seychelles|Sierra Leone|" +
  "Solomon Islands|Somalia|South Africa|South Sudan|Sri Lanka|Sudan|Suriname|Syria|Tajikistan|Tanzania|Thailand|Timor-Leste|Togo|Tonga|Trinidad and Tobago|Tunisia|" +
  "Turkey|Turkmenistan|Tuvalu|Uganda|Ukraine|United Arab Emirates|United States|Uruguay|Uzbekistan|Vanuatu|Vatican City|Venezuela|Vietnam|Yemen|Zambia|Zimbabwe").split("|");
var UNLISTED = "My country isn't in the list";

/* other words people search with */
var ALIAS = {"United Kingdom":"uk great britain england scotland wales northern ireland", "United States":"usa us america", "South Korea":"korea", "North Korea":"korea",
  "Taiwan":"chinese taipei", "Czechia":"czech republic", "Turkey":"türkiye", "United Arab Emirates":"uae dubai abu dhabi emirates", "Myanmar":"burma", "Côte d’Ivoire":"ivory coast",
  "North Macedonia":"macedonia", "Eswatini":"swaziland", "Cabo Verde":"cape verde", "DR Congo":"democratic republic congo kinshasa", "Congo":"brazzaville", "Timor-Leste":"east timor",
  "Aruba":"dutch caribbean antilles", "Bonaire":"dutch caribbean antilles", "Curaçao":"dutch caribbean antilles", "Saba":"dutch caribbean antilles",
  "Sint Eustatius":"dutch caribbean antilles statia", "Sint Maarten":"dutch caribbean antilles st maarten", "Russia":"russian federation", "China":"prc mainland"};

var COUNTRIES = EU.concat(Object.keys(LISTED), OTHER).sort(function(a, b){ return a.localeCompare(b, "en"); });
function plain(s){ return String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); }
var WORDS = {};
COUNTRIES.forEach(function(c){ WORDS[c] = plain(c + " " + (ALIAS[c] || "")).split(/[^a-z0-9]+/).filter(Boolean); });
/* every word typed must start a word of the country's name, so "us" finds the United States and not Austria */
function matches(c, typed){
  var q = plain(typed).split(/[^a-z0-9]+/).filter(Boolean);
  return q.every(function(w){ return (WORDS[c] || []).some(function(x){ return x.indexOf(w) === 0; }); });
}
function isEU(c){ return EU.indexOf(c) >= 0; }
function isListed(c){ return Object.prototype.hasOwnProperty.call(LISTED, c); }
function known(c){ return c === NONE || c === UNLISTED || COUNTRIES.indexOf(c) >= 0; }

/* The follow-up questions still needed, in order. a = {country, days:"yes"|"no", extra:"dutch"|"ruling"|"family"|"no"}
   "days" is the 185 days lived in the country in the year the licence was issued. */
function questions(a){
  var c = a.country, q = [];
  if (!c || c === NONE || isEU(c)) return q;
  if (isListed(c)){ q.push("days"); if (a.days === "no") q.push("extra"); return q; }
  q.push("extra"); if (a.extra === "ruling" || a.extra === "family") q.push("days");
  return q;
}
/* {can, route}. Route: eu, listed, dutch, ruling, family; or why not: nolicence, days, country. */
function decide(a){
  var c = a.country, ruling = a.extra === "ruling" || a.extra === "family";
  if (c === NONE) return {can:false, route:"nolicence"};
  if (isEU(c)) return {can:true, route:"eu"};
  if (isListed(c) && a.days === "yes") return {can:true, route:"listed"};
  if (a.extra === "dutch") return {can:true, route:"dutch"};
  if (ruling) return a.days === "yes" ? {can:true, route:a.extra} : {can:false, route:"days"};
  return {can:false, route:isListed(c) ? "days" : "country"};
}
/* the country's name as it reads inside a sentence */
var THE = ["Bahamas", "Cayman Islands", "Central African Republic", "Dominican Republic", "Faroe Islands", "Gambia", "Isle of Man", "Maldives", "Marshall Islands",
  "Philippines", "Seychelles", "Solomon Islands", "United Arab Emirates", "United Kingdom", "United States"];
function fromText(c){
  if (c === UNLISTED) return "your country";
  if (c === "Canada: another province or territory") return "your Canadian province";
  c = String(c).replace("Canada: ", "");
  return THE.indexOf(c) >= 0 ? "the " + c : c;
}
/* The only place the country is kept: this phone. Delete everything, and sign out and remove, both clear it.
   SWAP holds how it can usually be swapped (eu, listed, dutch, ruling or family), so Today can show the right steps.
   ANYWAY is set when the person chose to practise for the exam all the same. */
var KEY = "klaarLicenceCountry", SWAP = "klaarLicenceSwap", ANYWAY = "klaarPractiseAnyway";
var ROUTES = ["eu", "listed", "dutch", "ruling", "family"];
function saved(){ try{ var c = localStorage.getItem(KEY); return c && known(c) ? c : null; }catch(e){ return null; } }
/* a = the answers from setup ({country, days, extra}), or null to forget it all */
function save(a){
  try{
    if (!a || !known(a.country)){ [KEY, SWAP, ANYWAY].forEach(function(k){ localStorage.removeItem(k); }); return; }
    var d = decide(a);
    localStorage.setItem(KEY, a.country);
    if (d.can) localStorage.setItem(SWAP, d.route); else { localStorage.removeItem(SWAP); localStorage.removeItem(ANYWAY); }
  }catch(e){}
}
/* how the saved licence can usually be swapped, or null. A country saved before SWAP existed only says so for the EU and EFTA. */
function savedRoute(){
  var c = saved(), r = null; if (!c) return null;
  try{ r = localStorage.getItem(SWAP); }catch(e){}
  return ROUTES.indexOf(r) >= 0 ? r : (isEU(c) ? "eu" : null);
}
/* the answers that lead to a route, to show its steps again */
function answers(c, route){ return {country:c, days:route === "dutch" ? "no" : "yes", extra:route === "eu" || route === "listed" ? "no" : route}; }
function anyway(on){ try{ if (on) localStorage.setItem(ANYWAY, "1"); return localStorage.getItem(ANYWAY) === "1"; }catch(e){ return false; } }

/* Everything the result screen says. */
function result(a){
  var c = a.country, d = decide(a), from = fromText(c), eu = isEU(c), r = {can:d.can, route:d.route, steps:[], notes:[], links:[]};
  if (d.route === "eu") r.why = "A licence from " + from + " can usually be swapped for a Dutch one, without exams, even if it has expired.";
  else if (d.route === "listed") r.why = "A licence from " + from + " can usually be swapped for a Dutch one, without exams, for " + LISTED[c] + ".";
  else if (d.route === "dutch") r.why = "Because you had a Dutch licence valid after 30 June 1985, you can usually swap yours. You usually get back the categories your Dutch licence had.";
  else if (d.route === "ruling") r.why = "With the 30% ruling you can usually swap a licence from any country, without exams.";
  else if (d.route === "family") r.why = "If someone in your household who lives with you here has the 30% ruling, you can usually swap your licence too. The RDW's pages do not say this, but the Dutch regulation does. Ask your town hall to confirm.";
  else if (d.route === "nolicence") r.why = "Without a licence there is nothing to exchange.";
  else if (d.route === "days") r.why = "The RDW usually only swaps a licence from outside the EU and EFTA if you lived in that country for at least 185 days in the year you got it.";
  else r.why = "A licence from " + from + " can usually not be exchanged.";

  if (d.can){
    r.steps.push("Register at your town hall (gemeente), if you have not yet. You also need to be an EU or EFTA citizen or have a residence permit, not one you are still waiting for.");
    if (d.route === "ruling") r.steps.push("Get your 30% ruling decision from the Belastingdienst (the “Decision on the Evidence Rule”).");
    if (d.route === "family") r.steps.push("Get the 30% ruling decision from the Belastingdienst of the person who has it.");
    if (!eu) r.steps.push("Get a health certificate from the CBR (Gezondheidsverklaring). You can hand it in later.");
    r.steps.push("Go to your town hall with a colour passport photo, your passport or ID, and your licence." +
      (d.route === "dutch" ? " Bring your old Dutch licence too, if you still have it." : "") + " If it is not in Latin letters, bring a certified translation.");
    if (c === "Iceland" || c === "Liechtenstein" || c === "Switzerland") r.steps.push("If your licence has expired, also bring a statement from the authority that issued it that it has no objection.");
    r.steps.push("Fill in the form there and pay the fee. The RDW usually writes within 15 working days. You do not get your old licence back.");
    if (!eu) r.notes.push("Your licence must not have expired, so start before it does.");
    if (NOT_PROVISIONAL.indexOf(c) >= 0) r.notes.push("A learner or provisional licence does not count.");
  }
  if (c === "Ukraine") r.notes.push("With temporary protection (residence permit 46) you may keep driving on your Ukrainian licence, even if it has expired. Without it, the next rule applies.");
  if (d.route !== "nolicence"){
    if (eu) r.notes.push("You can usually drive on it until 15 years after the date it was issued (cars and motorcycles). If it is older than that, 2 more years after you move here. If it was issued while you already lived here, you may not drive on it.");
    else r.notes.push("You can usually drive on it for your first 185 days after moving here. After that you need a Dutch licence, even while an application is still being handled.");
  }

  if (d.route !== "nolicence") r.links.push([SRC.exchange, "Exchanging a licence (rdw.nl)"], [SRC.checklist, "Check your own case (rdw.nl, Dutch)"], [SRC.driving, "Driving on it meanwhile (rdw.nl)"]);
  if (d.route === "family") r.links.push([SRC.family, "The 30% and family rule (wetten.overheid.nl, Dutch)"]);
  return r;
}

/* What can be said on the licence plan page. With a saved route: that route's answer and steps. Without one, only what the country says.
   can: "yes", "no", or "maybe" when it still depends on the 185 days. */
function summary(c, route){
  if (route){ var x = result(answers(c, route)); return {can:"yes", text:x.why, notes:x.notes, links:x.links, steps:x.steps}; }
  var eu = isEU(c), listed = isListed(c), r = result({country:c, days:"yes", extra:"no"});
  var text = r.why;
  if (listed) text += " You usually need to have lived there for at least 185 days in the year you got it.";
  else if (!eu && c !== NONE) text += " An earlier Dutch licence, or the 30% ruling in your household, can make it possible.";
  return {can:eu ? "yes" : (listed ? "maybe" : "no"), text:text, notes:r.notes, links:r.links};
}

window.KLAAR_EXCHANGE = {summary:summary, checked:CHECKED, sources:SRC, NONE:NONE, UNLISTED:UNLISTED, countries:COUNTRIES, eu:EU, listed:LISTED,
  matches:matches, from:fromText, questions:questions, decide:decide, result:result, saved:saved, save:save, route:savedRoute, anyway:anyway};
})();
