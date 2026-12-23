/* Archived inburgering lessons, moved out of js/lessons.js on 23 Dec 2026. Not loaded by the app. See ../README.md to bring it back. */
(function(){
"use strict";
var K = window.LESSON_KIT, civ = K.civ, ctext = K.ctext;
var SRC = {
  insurance: "https://www.rijksoverheid.nl/onderwerpen/immigratie-naar-nederland/vraag-en-antwoord/moet-ik-een-zorgverzekering-afsluiten-als-ik-in-nederland-ga-werken",
  referral: "https://www.rijksoverheid.nl/onderwerpen/eerstelijnszorg/vraag-en-antwoord/wanneer-heb-ik-een-verwijsbrief-van-mijn-huisarts-nodig-en-wanneer-mag-hij-deze-weigeren",
  eigenRisico: "https://www.rijksoverheid.nl/documenten/vraag-en-antwoord/zorgverzekering/eigen-risico-zorgverzekering",
  call112: "https://www.rijksoverheid.nl/vraag-en-antwoord/alarmnummer-112/wanneer-112-bellen",
  probation: "https://www.rijksoverheid.nl/onderwerpen/arbeidsovereenkomst-en-cao/vraag-en-antwoord/hoelang-duurt-een-proeftijd",
  holidayPay: "https://www.rijksoverheid.nl/onderwerpen/vakantiedagen-en-vakantiegeld/vraag-en-antwoord/hoe-hoog-is-mijn-vakantiegeld",
  sickPay: "https://www.rijksoverheid.nl/vraag-en-antwoord/ziekteverzuim-van-het-werk/hoeveel-loon-krijg-ik-doorbetaald-als-ik-ziek-ben",
  ww: "https://www.uwv.nl/nl/ww/ww-aanvragen",
  bsn: "https://www.rijksoverheid.nl/documenten/vraag-en-antwoord/privacy-en-persoonsgegevens/hoe-kom-ik-aan-een-burgerservicenummer-bsn",
  birth: "https://www.rijksoverheid.nl/documenten/vraag-en-antwoord/zwangerschap-en-geboorte/checklist-kind-krijgen",
  toeslagChange: "https://www.belastingdienst.nl/wps/wcm/connect/bldcontentnl/belastingdienst/prive/toeslagen/wijzigingen_doorgeven/wijzigingen_doorgeven",
  digid: "https://www.digid.nl/en/security/tips-secure-login",
  /* KNM: government, housing, education. Checked on 17 Nov 2026 */
  seats: "https://www.rijksoverheid.nl/themas/overheid-en-democratie/parlement/zetelverdeling-parlement",
  parliament: "https://prodemos.nl/kennis/informatie-over-politiek/nederland/het-parlement/",
  ministers: "https://wetten.overheid.nl/jci1.3:c:BWBR0001840&hoofdstuk=2&artikel=42",
  article1: "https://wetten.overheid.nl/jci1.3:c:BWBR0001840&hoofdstuk=1&artikel=1",
  mayor: "https://www.rijksoverheid.nl/themas/overheid-en-democratie/gemeenten/burgemeesters",
  voteTK: "https://www.kiesraad.nl/verkiezingen/tweede-kamer/stemmen/kiesgerechtigdheid",
  voteLocal: "https://www.kiesraad.nl/verkiezingen/gemeenteraden/stemmen/kiesgerechtigdheid",
  localEvery4: "https://www.kiesraad.nl/verkiezingen/gemeenteraden",
  europe5: "https://www.kiesraad.nl/verkiezingen/europees-parlement",
  deposit: "https://www.rijksoverheid.nl/documenten/vraag-en-antwoord/woning-huren/woning-huren-waarborgsom",
  repairs: "https://www.rijksoverheid.nl/documenten/vraag-en-antwoord/woning-huren/welke-kosten-zijn-voor-de-huurder-en-welke-voor-de-verhuurder",
  smoke: "https://www.rijksoverheid.nl/onderwerpen/gezond-en-veilig-wonen/vraag-en-antwoord/hoeveel-rookmelders-moet-ik-in-mijn-huis-hebben",
  repairWrite: "https://www.rijksoverheid.nl/onderwerpen/woning-huren/vraag-en-antwoord/hoe-zorg-ik-ervoor-dat-de-verhuurder-slecht-onderhoud-aanpakt",
  rentRise: "https://www.rijksoverheid.nl/vraag-en-antwoord/woning-huren/welke-regels-gelden-er-voor-een-huurverhoging",
  rentEnd: "https://www.rijksoverheid.nl/onderwerpen/woning-huren/vraag-en-antwoord/huur-opzeggen-woning",
  schoolAge: "https://www.rijksoverheid.nl/onderwerpen/leerplicht/leerplicht-en-kwalificatieplicht",
  schoolLeave: "https://www.rijksoverheid.nl/onderwerpen/leerplicht/vraag-en-antwoord/leerplicht-schoolvakanties",
  parentFee: "https://www.rijksoverheid.nl/onderwerpen/financiering-onderwijs/vraag-en-antwoord/is-de-vrijwillige-ouderbijdrage-op-de-basisschool-en-middelbare-school-verplicht",
  tracks: "https://www.rijksoverheid.nl/onderwerpen/voortgezet-onderwijs/vraag-en-antwoord/hoe-lang-mogen-leerlingen-doen-over-het-voortgezet-onderwijs",
  studyGrant: "https://duo.nl/particulier/studiefinanciering/",
  /* KNM: society, history and holidays. Checked on 17 Nov 2026 */
  forcedMarriage: "https://www.rijksoverheid.nl/themas/recht-veiligheid-en-defensie/huwelijksdwang",
  civilFirst: "https://wetten.overheid.nl/jci1.3:c:BWBR0002656&boek=1&titeldeel=5&artikel=68",
  sameSex: "https://www.rijksoverheid.nl/actueel/nieuws/2025/09/05/het-eise-eisinga-planetarium-en-25-jaar-openstelling-van-het-huwelijk-themas-nieuwe-munten-2026",
  veiligThuis: "https://www.rijksoverheid.nl/contact/contactgids/veilig-thuis",
  may4: "https://www.4en5mei.nl/herdenken/",
  may5: "https://www.4en5mei.nl/vieren",
  flagDays: "https://www.rijksoverheid.nl/documenten/vraag-en-antwoord/grondwet-en-statuut/wanneer-kan-ik-de-vlag-uithangen-en-wat-is-de-vlaginstructie",
  prinsjesdag: "https://www.rijksoverheid.nl/onderwerpen/prinsjesdag-traditie-en-ceremonie/vraag-en-antwoord/wat-is-prinsjesdag",
  ketiKoti: "https://www.rijksoverheid.nl/themas/migratie-en-reizen/discriminatie-en-racisme/veelgestelde-vragen-herdenkingsjaar-slavernijverleden",
  delta: "https://www.rijkswaterstaat.nl/water/waterbeheer/bescherming-tegen-het-water/waterkeringen/deltawerken",
  /* Dutch: Onze Taal and Taaladvies for grammar, Wiktionary for word meanings. Checked on 17 Nov 2026 */
  presentT: "https://onzetaal.nl/taalloket/d-t-of-dt",
  kofschip: "https://onzetaal.nl/taalloket/t-kofschip",
  irregular: "https://onzetaal.nl/taalloket/sterk-zwak-onregelmatig-werkwoord",
  email: "https://taaladvies.net/opmaak-van-een-zakelijke-e-mail-algemeen/",
  wKind: "https://en.wiktionary.org/wiki/kind#Dutch", wOpstaan: "https://en.wiktionary.org/wiki/opstaan", wMij: "https://en.wiktionary.org/wiki/mij", wHelaas: "https://en.wiktionary.org/wiki/helaas", wSpoor: "https://en.wiktionary.org/wiki/spoor", wKwartier: "https://en.wiktionary.org/wiki/kwartier", wTerugbellen: "https://en.wiktionary.org/wiki/terugbellen",
  wMaandag: "https://en.wiktionary.org/wiki/maandag", wZonnig: "https://en.wiktionary.org/wiki/zonnig", wToets: "https://en.wiktionary.org/wiki/toets", wUitdoen: "https://en.wiktionary.org/wiki/uitdoen", wKeer: "https://en.wiktionary.org/wiki/keer", wVertraging: "https://en.wiktionary.org/wiki/vertraging",
  /* Dutch language: the ANS (the reference grammar of Dutch), Taaladvies, Onze Taal, and the official exam pages */
  clock: "https://e-ans.ivdnt.org/topics/pid/topic-19079431619093292",
  numbers: "https://e-ans.ivdnt.org/topics/pid/topic-16981467104435191",
  wordOrder: "https://onzetaal.nl/taalloket/woordvolgorde-in-bijzinnen-en-hoofdzinnen",
  inversion: "https://taaladvies.net/termen-inversie/",
  nietGeen: "https://taaladvies.net/hij-spreekt-niet-of-geen-goed-nederlands/",
  deHet: "https://taaladvies.net/woordgeslacht-algemeen/",
  a2exams: "https://www.inburgeren.nl/examen-doen/inhoud-taalexamens-a2-b1-b2.jsp"
};
function calendar(x, y, big, small){ return '<rect class="cv-card" x="' + (x - 34) + '" y="' + (y - 30) + '" width="68" height="66" rx="8"/><rect class="cv-red" x="' + (x - 34) + '" y="' + (y - 30) + '" width="68" height="16" rx="8"/><rect class="cv-red" x="' + (x - 34) + '" y="' + (y - 22) + '" width="68" height="8"/>' + ctext(x, y + 18, big, "cv-big") + ctext(x, y + 32, small, "cv-s"); }
/* a clock face showing h:m, with a caption under it */
function clockFace(cx, cy, r, h, m, cap){
  var ma = m / 60 * 2 * Math.PI, ha = ((h % 12) + m / 60) / 12 * 2 * Math.PI, t = "";
  for (var i = 0; i < 12; i++){ var a = i / 12 * 2 * Math.PI; t += '<path class="cv-tick" d="M' + (cx + Math.sin(a) * r * 0.82).toFixed(1) + " " + (cy - Math.cos(a) * r * 0.82).toFixed(1) + "L" + (cx + Math.sin(a) * r * 0.94).toFixed(1) + " " + (cy - Math.cos(a) * r * 0.94).toFixed(1) + '"/>'; }
  return '<circle class="cv-card" cx="' + cx + '" cy="' + cy + '" r="' + r + '"/>' + t +
    '<path class="cv-hand-h" d="M' + cx + " " + cy + "L" + (cx + Math.sin(ha) * r * 0.5).toFixed(1) + " " + (cy - Math.cos(ha) * r * 0.5).toFixed(1) + '"/>' +
    '<path class="cv-hand-m" d="M' + cx + " " + cy + "L" + (cx + Math.sin(ma) * r * 0.78).toFixed(1) + " " + (cy - Math.cos(ma) * r * 0.78).toFixed(1) + '"/>' +
    '<circle class="cv-pin" cx="' + cx + '" cy="' + cy + '" r="3"/>' + (cap ? [].concat(cap).map(function(line, k){ return ctext(cx, cy + r + 16 + k * 15, line, "cv-nl"); }).join("") + ctext(cx, cy + r + 16 + [].concat(cap).length * 15, (h < 10 ? "0" : "") + h + ":" + (m < 10 ? "0" : "") + m, "cv-s") : "");
}
/* a row of word blocks; hi = index of the block to highlight */
function blocks(y, words, hi){
  var w = words.map(function(x){ return Math.max(34, x.length * 7.4 + 14); }), gap = 6, total = w.reduce(function(a, b){ return a + b; }, 0) + gap * (w.length - 1), x = 100 - total / 2, out = "";
  words.forEach(function(word, i){ out += '<rect class="' + (i === hi ? "cv-blue" : "cv-card") + '" x="' + x.toFixed(1) + '" y="' + y + '" width="' + w[i].toFixed(1) + '" height="28" rx="7"/>' + ctext((x + w[i] / 2).toFixed(1), y + 19, word, i === hi ? "cv-wnl" : "cv-nl"); x += w[i] + gap; });
  var k = total > 186 ? 186 / total : 1;  /* a long sentence shrinks to fit */
  return k < 1 ? '<g transform="translate(100 ' + (y + 14) + ') scale(' + k.toFixed(3) + ') translate(-100 -' + (y + 14) + ')">' + out + '</g>' : out;
}
Object.assign(K.SCENES, {
  /* civic: healthcare */
  insCard: function(){ return civ("ic", '<rect class="cv-card" x="18" y="44" width="104" height="68" rx="9"/><rect class="cv-blue" x="18" y="44" width="104" height="20" rx="9"/><rect class="cv-blue" x="18" y="56" width="104" height="8"/>' +
    ctext(70, 58, "Zorgverzekering", "cv-w") + '<path class="cv-plus" d="M44 82V100M35 91H53"/><path class="cv-line" d="M64 84H110M64 96H98"/>' + calendar(150, 120, "4", "months") + ctext(100, 178, "Within 4 months", "cv-t")); },
  referralPath: function(){ return civ("rp", '<rect class="cv-card" x="10" y="70" width="48" height="48" rx="6"/><path class="cv-plus" d="M34 82V106M22 94H46"/>' +
    '<path class="cv-arrow" d="M62 94H76M71 89L77 94L71 99"/><rect class="cv-card" x="80" y="78" width="40" height="30" rx="3"/><path class="cv-line" d="M80 79L100 95L120 79"/>' +
    '<path class="cv-arrow" d="M124 94H138M133 89L139 94L133 99"/><rect class="cv-blue" x="142" y="58" width="50" height="60" rx="4"/>' + ctext(167, 98, "H", "cv-hbig") +
    ctext(34, 136, "Huisarts", "cv-s") + ctext(100, 136, "Verwijsbrief", "cv-s") + ctext(167, 136, "Hospital", "cv-s")); },
  eigenRisico: function(){ return civ("er", '<rect class="cv-card" x="16" y="74" width="168" height="32" rx="8"/><rect class="cv-warm" x="16" y="74" width="64" height="32" rx="8"/><rect class="cv-warm" x="60" y="74" width="20" height="32"/>' +
    ctext(48, 95, "€385", "cv-w") + ctext(132, 95, "Insurer pays", "cv-t") + ctext(48, 128, "You pay", "cv-s") + ctext(100, 160, "Huisarts: €0", "cv-t") + ctext(100, 178, "Under 18: €0", "cv-t")); },
  phone112: function(){ return civ("p1", '<rect class="cv-dark" x="62" y="22" width="76" height="140" rx="14"/><rect class="cv-card" x="68" y="36" width="64" height="108" rx="6"/>' +
    ctext(100, 98, "112", "cv-num") + ctext(100, 180, "Not urgent: 0900-8844", "cv-s")); },

  /* civic: work */
  probationBars: function(){
    function bar(y, w, a, b){ return '<rect class="cv-card" x="20" y="' + y + '" width="160" height="26" rx="6"/><rect class="cv-blue" x="20" y="' + y + '" width="' + w + '" height="26" rx="6"/>' + ctext(100, y - 6, a, "cv-s") + ctext(100, y + 18, b, "cv-tb"); }
    return civ("pb", bar(40, 30, "6 months or less", "No proeftijd") + bar(98, 80, "6 months to 2 years", "1 month at most") + bar(156, 160, "2 years or permanent", "2 months at most"));
  },
  holidayPay: function(){ return civ("hp", '<circle class="cv-warm" cx="100" cy="86" r="52"/>' + ctext(100, 102, "8%", "cv-hbig") + ctext(100, 166, "At least, once a year", "cv-t") + ctext(100, 184, "Often in May or June", "cv-s")); },
  sickPay: function(){ return civ("sp", '<rect class="cv-card" x="16" y="74" width="168" height="40" rx="8"/><rect class="cv-blue" x="16" y="74" width="84" height="40" rx="8"/><rect class="cv-blue" x="80" y="74" width="20" height="40"/><rect class="cv-blue2" x="100" y="74" width="84" height="40" rx="8"/><rect class="cv-blue2" x="100" y="74" width="20" height="40"/>' +
    ctext(58, 99, "70%", "cv-w") + ctext(142, 99, "70%", "cv-w") + ctext(58, 136, "Year 1", "cv-s") + ctext(142, 136, "Year 2", "cv-s") + ctext(58, 152, "min. wage", "cv-s")); },
  wwWeek: function(){
    var d = ""; for (var i = 0; i < 7; i++) d += '<rect class="' + (i === 0 ? "cv-warm" : "cv-card") + '" x="' + (16 + i * 25) + '" y="78" width="20" height="28" rx="4"/>';
    return civ("ww", d + ctext(26, 70, "Day 1", "cv-s") + '<path class="cv-arrow" d="M18 120H182M176 114L183 120L176 126"/>' + ctext(100, 146, "Apply within 1 week", "cv-t") + ctext(100, 166, "UWV", "cv-s"));
  },

  /* civic: administration */
  bsnCard: function(){ return civ("bc", '<rect class="cv-card" x="24" y="52" width="152" height="92" rx="10"/><circle class="cv-blue2" cx="62" cy="92" r="20"/><rect class="cv-blue2" x="44" y="114" width="36" height="16" rx="8"/>' +
    ctext(132, 84, "BSN", "cv-t") + '<path class="cv-line" d="M98 100H166M98 114H150"/>' + ctext(100, 172, "Gemeente → BRP → BSN", "cv-s")); },
  birthDays: function(){ return civ("bd", calendar(100, 82, "3", "work days") + ctext(100, 160, "Report the birth", "cv-t") + ctext(100, 178, "at the gemeente", "cv-s")); },
  toeslagWeeks: function(){ return civ("tw", calendar(100, 82, "4", "weeks") + ctext(100, 160, "New job, income or address?", "cv-t") + ctext(100, 178, "Tell the Belastingdienst", "cv-s")); },
  digidLock: function(){ return civ("dl", '<path class="cv-dark2" d="M74 86V68a26 26 0 0 1 52 0V86" fill="none"/><rect class="cv-blue" x="60" y="84" width="80" height="62" rx="10"/>' + ctext(100, 121, "DigiD", "cv-w") +
    ctext(100, 172, "Never share it", "cv-t") + ctext(100, 188, "Use DigiD Machtigen", "cv-s")); },

  /* Dutch: listening */
  halfTen: function(){ return civ("ht", clockFace(100, 82, 56, 9, 30, "half tien")); },
  quarters: function(){ return civ("qu", clockFace(54, 70, 40, 7, 15, ["kwart over", "zeven"]) + clockFace(146, 70, 40, 7, 45, ["kwart voor", "acht"])); },
  tienVoorHalf: function(){ return civ("tv", clockFace(54, 70, 40, 2, 20, ["tien voor", "half drie"]) + clockFace(146, 70, 40, 2, 35, ["vijf over", "half drie"])); },
  unitsFirst: function(){ return civ("uf", blocks(46, ["vier", "en", "zestig"], 0) + '<path class="cv-arrow" d="M100 86V110M95 104L100 111L105 104"/>' + ctext(100, 156, "64", "cv-big2") + ctext(100, 180, "4 first, then the tens", "cv-s")); },
  /* Dutch: grammar */
  verbSecond: function(){ return civ("vs", blocks(44, ["Ik", "werk", "morgen."], 1) + blocks(100, ["Morgen", "werk", "ik."], 1) + ctext(100, 156, "The verb stays in place 2", "cv-t")); },
  verbFirst: function(){ return civ("vf", blocks(60, ["Werk", "je", "morgen?"], 0) + ctext(100, 120, "Yes/no question:", "cv-t") + ctext(100, 138, "the verb comes first", "cv-s")); },
  geenNiet: function(){ return civ("gn", blocks(40, ["Ik", "heb", "geen", "auto."], 2) + ctext(100, 84, "geen + noun", "cv-s") + blocks(104, ["Ik", "werk", "vandaag", "niet."], 3) + ctext(100, 148, "niet for the rest", "cv-s")); },
  deHet: function(){ return civ("dh", '<rect class="cv-card" x="14" y="44" width="80" height="80" rx="10"/><rect class="cv-card" x="106" y="44" width="80" height="80" rx="10"/>' +
    ctext(54, 80, "de", "cv-big") + ctext(54, 104, "huizen", "cv-nl") + ctext(146, 80, "het", "cv-big") + ctext(146, 104, "huisje", "cv-nl") + ctext(54, 146, "every plural", "cv-s") + ctext(146, 146, "every -je word", "cv-s")); },
  /* Dutch: reading */
  questionFirst: function(){ return civ("qf", '<rect class="cv-card" x="30" y="30" width="140" height="110" rx="8"/><path class="cv-line" d="M44 52H156M44 66H140M44 80H150M44 94H120M44 108H146M44 122H100"/><rect class="cv-warm" x="96" y="88" width="54" height="12" rx="3" opacity=".55"/>' +
    '<rect class="cv-blue" x="40" y="150" width="120" height="30" rx="8"/>' + ctext(100, 170, "Question first", "cv-w")); },
  smallWords: function(){ return civ("sw", blocks(30, ["niet", "geen", "wel"], -1) + blocks(76, ["verplaatst", "gaat niet door"], -1) + blocks(122, ["vanaf", "tot"], -1) + ctext(100, 178, "They change the meaning", "cv-s")); },

  /* Dutch: more listening */
  fiveOClock: function(){ return civ("fo", clockFace(54, 70, 40, 17, 0, ["vijf uur", "'s middags"]) + clockFace(146, 70, 40, 14, 30, ["half drie", "'s middags"])); },
  teensTens: function(){ return civ("tt", blocks(40, ["veertien", "14"], 1) + blocks(86, ["veertig", "40"], 1) + ctext(100, 148, "-tien: 13 to 19", "cv-t") + ctext(100, 166, "-tig: 20, 30, 40 ...", "cv-t")); },
  overKwartier: function(){ return civ("ok", clockFace(100, 74, 46, 9, 0, null) + '<path class="cv-blue" d="M100 74L100 28A46 46 0 0 1 146 74Z" opacity=".35"/>' + ctext(100, 150, "over een kwartier", "cv-nl") + ctext(100, 170, "in 15 minutes from now", "cv-s")); },
  nietMaar: function(){ return civ("nm", blocks(40, ["niet", "spoor 5"], -1) + '<path class="cv-red" d="M104 50L176 62" stroke="#C0392B" stroke-width="3"/>' + blocks(96, ["maar", "spoor 8"], 1) + ctext(100, 160, "The second one is the real one", "cv-t")); },
  taskLast: function(){ return civ("tl", '<rect class="cv-card" x="24" y="34" width="152" height="40" rx="8"/><rect class="cv-card" x="24" y="80" width="152" height="40" rx="8"/><rect class="cv-blue" x="24" y="126" width="152" height="40" rx="8"/>' +
    ctext(100, 58, "Hallo, met Mark.", "cv-nl") + ctext(100, 104, "Ik sta in de winkel ...", "cv-nl") + ctext(100, 150, "Bel me even terug.", "cv-wnl") + ctext(100, 186, "The task comes last", "cv-s")); },
  weekDays: function(){ var d = ["ma", "di", "wo", "do", "vr", "za", "zo"], o = ""; d.forEach(function(x, i){ o += '<rect class="' + (i === 3 ? "cv-blue" : "cv-card") + '" x="' + (10 + i * 26.5) + '" y="50" width="22" height="34" rx="5"/>' + ctext(21 + i * 26.5, 72, x, i === 3 ? "cv-wnl" : "cv-nl"); });
    return civ("wd", o + '<path class="cv-arrow" d="M74 96C80 112 100 112 106 96M101 100L106 95L109 102"/>' + ctext(100, 140, "verplaatst naar donderdag", "cv-nl") + ctext(100, 160, "moved to Thursday", "cv-s")); },
  dayWeather: function(){ return civ("dw", '<circle class="cv-warm" cx="146" cy="62" r="22"/><path class="cv-blue2" d="M30 74a18 18 0 0 1 34-6a14 14 0 1 1 6 26H36a12 12 0 0 1-6-20Z"/><path class="cv-line" d="M40 104l-4 10M54 104l-4 10M68 104l-4 10"/>' +
    ctext(54, 138, "'s ochtends", "cv-nl") + ctext(54, 156, "regen", "cv-s") + ctext(146, 138, "'s middags", "cv-nl") + ctext(146, 156, "droog en zonnig", "cv-s")); },
  phoneMenu: function(){ var o = ""; for (var i = 0; i < 9; i++){ var x = 70 + (i % 3) * 30, y = 40 + Math.floor(i / 3) * 30; o += '<rect class="' + (i === 1 ? "cv-blue" : "cv-card") + '" x="' + (x - 12) + '" y="' + (y - 12) + '" width="24" height="24" rx="5"/>' + ctext(x, y + 5, String(i + 1), i === 1 ? "cv-wnl" : "cv-nl"); }
    return civ("pm", o + ctext(100, 150, "Voor verhuizen, kies 2", "cv-nl") + ctext(100, 170, "toets 2 = press 2", "cv-s")); },
  coatShoes: function(){ return civ("cs", '<path class="cv-dark2" d="M40 40H90" fill="none"/><path class="cv-blue2" d="M52 44L66 44L76 104H42Z"/><path class="cv-warm" d="M118 104h26a8 8 0 0 0 8-8v-4h-20l-8-12h-6Z"/><path class="cv-warm" d="M150 104h26a8 8 0 0 0 8-8v-4h-20l-8-12h-6Z" opacity=".7"/>' +
    ctext(58, 126, "jas", "cv-nl") + ctext(58, 142, "ophangen", "cv-nl") + ctext(150, 126, "schoenen", "cv-nl") + ctext(150, 142, "uitdoen", "cv-nl") + ctext(100, 174, "Wilt u ... ? = Please ...", "cv-t")); },
  pillTimes: function(){ return civ("pt", '<rect class="cv-card" x="40" y="30" width="120" height="76" rx="10"/><circle class="cv-blue2" cx="70" cy="68" r="10"/><circle class="cv-blue2" cx="100" cy="68" r="10"/><circle class="cv-blue2" cx="130" cy="68" r="10"/>' +
    ctext(100, 134, "drie keer per dag", "cv-nl") + ctext(100, 152, "na het eten, met water", "cv-nl")); },
  cancelled: function(){ return civ("cn", blocks(36, ["gaat niet door"], 0) + ctext(100, 82, "cancelled", "cv-s") + blocks(98, ["vertraging"], 0) + ctext(100, 144, "delay", "cv-s") + ctext(100, 176, "dicht / gesloten = closed", "cv-t")); },
  /* Dutch: verbs and writing */
  verbT: function(){ return civ("vt", blocks(30, ["ik", "woon"], 1) + blocks(74, ["hij", "woont"], 1) + blocks(118, ["Woon", "jij?"], 0) + ctext(100, 178, "jij after the verb: no -t", "cv-s")); },
  pastTense: function(){ return civ("pp", blocks(30, ["werken", "werkte"], 1) + blocks(74, ["wonen", "woonde"], 1) + blocks(118, ["gaan", "ging"], 1) + ctext(100, 178, "t k f s ch p: -te, the rest: -de", "cv-s")); },
  perfectTense: function(){ return civ("pf2", blocks(40, ["Ik", "heb", "gebeld."], 2) + blocks(96, ["Ik", "heb", "gelezen."], 2) + ctext(100, 160, "heb + ge- ... -d, -t or -en", "cv-t")); },
  plurals: function(){ return civ("pl", blocks(40, ["stoel", "stoelen"], 1) + blocks(96, ["kind", "kinderen"], 1) + ctext(100, 160, "Most words: -en", "cv-t") + ctext(100, 178, "Some are irregular", "cv-s")); },
  splitVerb: function(){ return civ("sv", blocks(40, ["opstaan"], 0) + '<path class="cv-arrow" d="M100 76V92M95 86L100 93L105 86"/>' + blocks(104, ["Hij", "staat", "om 7 uur", "op."], 1) + ctext(100, 168, "op goes to the end", "cv-t")); },
  formalMail: function(){ return civ("fm", '<rect class="cv-card" x="26" y="20" width="148" height="150" rx="8"/>' + ctext(100, 46, "Geachte heer/mevrouw,", "cv-nl") + '<path class="cv-line" d="M44 66H156M44 80H150M44 94H128M44 108H144"/>' +
    ctext(100, 134, "Met vriendelijke groet,", "cv-nl") + ctext(100, 154, "Sara Ahmadi", "cv-s")); },
  helaas: function(){ return civ("hl", blocks(56, ["Helaas", "kan", "ik", "niet", "komen."], 0) + ctext(100, 128, "helaas = unfortunately", "cv-t") + ctext(100, 146, "Polite way to say no", "cv-s")); },
  verbEnd: function(){ return civ("ve", blocks(40, ["Ik", "ben", "ziek."], 1) + blocks(96, ["omdat", "ik", "ziek", "ben"], 3) + ctext(100, 160, "After omdat, dat, als:", "cv-t") + ctext(100, 178, "the verb goes to the end", "cv-s")); },
  objectWords: function(){ return civ("ow", blocks(28, ["ik", "mij"], 1) + blocks(66, ["jij", "jou"], 1) + blocks(104, ["hij", "hem"], 1) + blocks(142, ["zij", "haar"], 1) + ctext(100, 188, "Kun je mij helpen?", "cv-nl")); },
  writeExam: function(){ return civ("we", '<rect class="cv-card" x="30" y="26" width="64" height="80" rx="6"/><rect class="cv-card" x="106" y="26" width="64" height="80" rx="6"/><path class="cv-line" d="M40 46H84M40 60H80M40 74H84M116 46H160M116 60H150M116 74H156"/>' +
    ctext(62, 96, "Letter", "cv-s") + ctext(138, 96, "Form", "cv-s") + ctext(100, 136, "4 tasks, 40 minutes", "cv-t") + ctext(100, 154, "Pen and paper", "cv-s")); },

  /* civic: society, history and holidays */
  equalPair: function(){ return civ("eq", '<circle class="cv-blue" cx="56" cy="62" r="18"/><path class="cv-blue" d="M28 120c0-22 12-32 28-32s28 10 28 32Z"/><circle class="cv-warm" cx="144" cy="62" r="18"/><path class="cv-warm" d="M116 120c0-22 12-32 28-32s28 10 28 32Z"/>' +
    ctext(100, 100, "=", "cv-big2") + ctext(100, 152, "Equal rights, equal say", "cv-t") + ctext(100, 170, "You choose who you marry", "cv-s")); },
  twoWeddings: function(){ return civ("tw2", '<rect class="cv-blue" x="14" y="44" width="78" height="56" rx="8"/><rect class="cv-card" x="108" y="44" width="78" height="56" rx="8"/>' + ctext(53, 68, "1. Gemeente", "cv-w") + ctext(53, 86, "civil wedding", "cv-w") +
    ctext(147, 68, "2. Then a", "cv-t") + ctext(147, 86, "religious one", "cv-t") + '<path class="cv-arrow" d="M94 72H104M99 67L105 72L99 77"/>' + ctext(100, 134, "Since 2001: also for two men", "cv-s") + ctext(100, 150, "or two women", "cv-s")); },
  helpLine: function(){ return civ("hl2", '<rect class="cv-dark" x="62" y="22" width="76" height="124" rx="14"/><rect class="cv-card" x="68" y="36" width="64" height="92" rx="6"/>' + ctext(100, 78, "0800", "cv-t") + ctext(100, 98, "2000", "cv-t") +
    ctext(100, 168, "Veilig Thuis: free, day and night", "cv-t")); },
  mayDays: function(){ return civ("md", calendar(54, 70, "4", "mei") + calendar(146, 70, "5", "mei") + ctext(54, 128, "20.00: two", "cv-s") + ctext(54, 142, "minutes silence", "cv-s") + ctext(146, 128, "Liberation", "cv-s") + ctext(146, 142, "in 1945", "cv-s")); },
  kingsDay: function(){ return civ("kd", '<rect class="cv-card" x="62" y="30" width="76" height="72" rx="8"/><rect class="cv-red" x="62" y="30" width="76" height="16" rx="8"/><rect class="cv-red" x="62" y="38" width="76" height="8"/>' + ctext(100, 82, "27", "cv-big2") + ctext(100, 96, "april", "cv-s") + ctext(100, 128, "Koningsdag", "cv-t") + ctext(100, 146, "On a Sunday? Then 26 April", "cv-s")); },
  throneSpeech: function(){ return civ("ts", '<path class="cv-warm" d="M62 66L70 36L86 54L100 30L114 54L130 36L138 66Z"/><rect class="cv-card" x="66" y="76" width="68" height="44" rx="4"/><path class="cv-line" d="M74 88H126M74 100H118M74 112H122"/>' +
    ctext(100, 146, "Prinsjesdag: 3rd Tuesday", "cv-t") + ctext(100, 162, "of September, Troonrede", "cv-s")); },
  ketiKoti: function(){ return civ("kk", calendar(100, 66, "1", "juli") + '<path class="cv-dark2" d="M62 128h22m32 0h22" stroke-linecap="round"/><circle class="cv-card" cx="92" cy="128" r="8"/><circle class="cv-card" cx="108" cy="128" r="8"/>' +
    ctext(100, 160, "Keti Koti: end of slavery, 1863", "cv-t")); },
  deltaWorks: function(){ return civ("dw2", '<path class="cv-blue2" d="M10 110H86V150H10Z"/><rect class="cv-dark" x="86" y="70" width="18" height="80"/><path class="cv-warm" d="M104 120H190V150H104Z" opacity=".5"/>' +
    ctext(48, 100, "Sea", "cv-s") + ctext(147, 112, "Land", "cv-s") + ctext(100, 50, "1953 flood, then the Deltawerken", "cv-t") + ctext(100, 176, "Dams and storm barriers", "cv-s")); },

  /* civic: government and elections */
  twoChambers: function(){ return civ("tc", '<rect class="cv-blue" x="14" y="30" width="82" height="70" rx="10"/><rect class="cv-blue2" x="104" y="30" width="82" height="70" rx="10"/>' +
    ctext(55, 60, "150", "cv-hbig") + ctext(55, 78, "Tweede", "cv-w") + ctext(55, 92, "Kamer", "cv-w") + ctext(145, 60, "75", "cv-hbig") + ctext(145, 78, "Eerste", "cv-w") + ctext(145, 92, "Kamer", "cv-w") +
    ctext(55, 122, "Debates, can amend", "cv-s") + ctext(145, 122, "Yes or no only", "cv-s") + ctext(55, 138, "You vote for it", "cv-s") + ctext(145, 138, "Provinciale Staten", "cv-s") + ctext(145, 152, "choose it", "cv-s") + ctext(100, 182, "Together: the Staten-Generaal", "cv-t")); },
  kingMinisters: function(){ return civ("km", '<path class="cv-warm" d="M62 70L70 40L86 58L100 34L114 58L130 40L138 70Z"/><rect class="cv-warm" x="62" y="72" width="76" height="12" rx="3"/>' +
    ctext(100, 108, "King: head of state", "cv-t") + '<path class="cv-arrow" d="M100 118V134M95 128L100 135L105 128"/>' + ctext(100, 156, "Ministers are responsible", "cv-t") + ctext(100, 174, "to parliament", "cv-s")); },
  whoVotes: function(){ return civ("wv", '<rect class="cv-card" x="56" y="22" width="88" height="62" rx="8"/><rect class="cv-dark" x="80" y="18" width="40" height="8" rx="3"/>' + ctext(100, 68, "18+", "cv-big2") +
    ctext(100, 110, "Tweede Kamer: Dutch citizens", "cv-t") + ctext(100, 132, "Gemeenteraad: also EU citizens,", "cv-t") + ctext(100, 148, "and others after 5 years", "cv-t") + ctext(100, 164, "of legal residence", "cv-t")); },
  everyYears: function(){ return civ("ey", calendar(54, 74, "4", "years") + calendar(146, 74, "5", "years") + ctext(54, 132, "Tweede Kamer", "cv-s") + ctext(54, 146, "Gemeenteraad", "cv-s") + ctext(146, 132, "European", "cv-s") + ctext(146, 146, "Parliament", "cv-s")); },
  mayorCrown: function(){ return civ("mc", '<rect class="cv-card" x="20" y="44" width="70" height="56" rx="8"/>' + ctext(55, 70, "Gemeenteraad", "cv-s") + ctext(55, 86, "recommends", "cv-s") +
    '<path class="cv-arrow" d="M94 72H106M101 67L107 72L101 77"/><rect class="cv-blue" x="110" y="44" width="70" height="56" rx="8"/>' + ctext(145, 70, "De Kroon", "cv-w") + ctext(145, 86, "appoints", "cv-w") +
    ctext(100, 132, "Burgemeester", "cv-t") + ctext(100, 150, "Appointed, not elected", "cv-s")); },
  article1: function(){ return civ("a1", '<rect class="cv-card" x="34" y="24" width="132" height="116" rx="8"/><rect class="cv-blue" x="34" y="24" width="132" height="24" rx="8"/><rect class="cv-blue" x="34" y="38" width="132" height="10"/>' +
    ctext(100, 41, "Grondwet, artikel 1", "cv-w") + ctext(100, 76, "Equal cases:", "cv-t") + ctext(100, 94, "equal treatment", "cv-t") + ctext(100, 122, "No discrimination", "cv-s") + ctext(100, 168, "Applies to everyone here", "cv-t")); },

  /* civic: housing */
  depositMax: function(){ return civ("dm", '<rect class="cv-warm" x="30" y="40" width="60" height="70" rx="8"/><rect class="cv-warm" x="110" y="40" width="60" height="70" rx="8"/>' +
    ctext(60, 82, "1", "cv-hbig") + ctext(140, 82, "2", "cv-hbig") + ctext(100, 136, "Borg: at most 2 months", "cv-t") + ctext(100, 154, "of kale huur (rent without costs)", "cv-s") + ctext(100, 176, "Contracts from 1 July 2023", "cv-s")); },
  whoRepairs: function(){ return civ("wr", '<rect class="cv-card" x="12" y="36" width="84" height="100" rx="8"/><rect class="cv-blue" x="104" y="36" width="84" height="100" rx="8"/>' +
    ctext(54, 58, "You", "cv-t") + ctext(54, 84, "Tap washer", "cv-s") + ctext(54, 100, "Toilet seat", "cv-s") + ctext(54, 116, "Small jobs", "cv-s") +
    ctext(146, 58, "Landlord", "cv-w") + ctext(146, 84, "Windows", "cv-w") + ctext(146, 100, "Smoke alarms", "cv-w") + ctext(146, 116, "Big repairs", "cv-w") + ctext(100, 168, "Who fixes what", "cv-t")); },
  rentOnce: function(){ return civ("ro", calendar(100, 74, "12", "months") + ctext(100, 132, "Rent goes up at most", "cv-t") + ctext(100, 150, "once every 12 months", "cv-t") + ctext(100, 170, "Usually on 1 July", "cv-s")); },
  registered: function(){ return civ("rg", '<rect class="cv-card" x="40" y="40" width="120" height="78" rx="6"/><path class="cv-line" d="M40 42L100 86L160 42"/><rect class="cv-red" x="112" y="92" width="44" height="18" rx="3"/>' +
    ctext(134, 105, "R", "cv-w") + ctext(100, 144, "Aangetekende brief", "cv-t") + ctext(100, 162, "You get proof it arrived", "cv-s")); },

  /* civic: education */
  schoolAges: function(){ return civ("sa", '<rect class="cv-card" x="14" y="62" width="172" height="34" rx="8"/><rect class="cv-blue" x="14" y="62" width="110" height="34" rx="8"/><rect class="cv-blue" x="108" y="62" width="16" height="34"/><rect class="cv-blue2" x="124" y="62" width="62" height="34" rx="8"/><rect class="cv-blue2" x="124" y="62" width="14" height="34"/>' +
    ctext(16, 54, "5", "cv-t") + ctext(124, 54, "16", "cv-t") + ctext(184, 54, "18", "cv-t") + ctext(69, 84, "Leerplicht", "cv-w") + ctext(155, 84, "Diploma", "cv-w") +
    ctext(100, 128, "From 16: school until 18,", "cv-t") + ctext(100, 144, "or until a havo, vwo or mbo 2 diploma", "cv-s")); },
  schoolTracks: function(){
    function bar(y, w, a, b){ return '<rect class="cv-blue" x="56" y="' + y + '" width="' + w + '" height="24" rx="6"/>' + ctext(32, y + 16, a, "cv-t") + ctext(56 + w + 22, y + 16, b, "cv-s"); }
    return civ("st", bar(40, 64, "vmbo", "4 yrs") + bar(76, 80, "havo", "5 yrs") + bar(112, 96, "vwo", "6 yrs") + ctext(100, 166, "vwo prepares for university", "cv-t"));
  },
  askDirector: function(){ return civ("ad", calendar(100, 70, "8", "weeks") + ctext(100, 128, "Holiday in school time?", "cv-t") + ctext(100, 146, "Ask the school director first", "cv-s") + ctext(100, 162, "Only if no school holiday is possible", "cv-s")); },
  parentFee: function(){ return civ("pf", '<rect class="cv-card" x="40" y="34" width="120" height="72" rx="8"/>' + ctext(100, 62, "Ouderbijdrage", "cv-t") + ctext(100, 86, "Vrijwillig", "cv-big2") +
    ctext(100, 140, "Not paying? Your child", "cv-t") + ctext(100, 158, "still goes on the trip", "cv-t")); }
});
Object.assign(window.LESSONS, {
  civic: {
    "Listening": [
      {scene:"halfTen", h:"Half tien is 9:30, not 10:30",
       t:"Dutch counts the half hour towards the next hour. Half tien is half an hour before ten, so 9:30. Half drie is 2:30.",
       say:[["half tien", "9:30"], ["half drie", "2:30"], ["om half acht", "at 7:30"]],
       why:"English counts from the hour you are in. Dutch looks ahead to the next one.", src:SRC.clock},
      {scene:"quarters", h:"Kwart over and kwart voor",
       t:"Kwart is a quarter of an hour. Kwart over zeven is 7:15. Kwart voor acht is 7:45.",
       say:[["kwart over zeven", "7:15"], ["kwart voor acht", "7:45"]],
       why:"Over means past, voor means to: the same idea as in English.", src:SRC.clock},
      {scene:"tienVoorHalf", h:"From 20 past, count from the half hour",
       t:"Between 20 past and 20 to, Dutch counts from the half hour. Tien voor half drie is 2:20. Vijf over half drie is 2:35.",
       say:[["tien voor half drie", "2:20"], ["vijf over half drie", "2:35"]],
       why:"Dutch uses whichever point is closest: the full hour or the half hour.", src:SRC.clock},
      {scene:"unitsFirst", h:"Numbers: the units come first",
       t:"From 21 to 99 you hear the units first, then en, then the tens. Vierenzestig is 64: four and sixty. When you write a number down, wait for the tens.",
       say:[["eenentwintig", "21"], ["vierenzestig", "64"], ["achtennegentig", "98"]],
       why:"Hearing vier first makes you want to write 4 at the front. The tens come last.", src:SRC.numbers},
      {scene:"fiveOClock", h:"Vijf uur in the afternoon is 17.00",
       t:"People say times on a 12-hour clock, but notices and exam answers use 24 hours. In the afternoon, vijf uur is 17.00 and half drie is 14.30. 's Middags means in the afternoon, 's avonds in the evening. A shift van zeven tot drie runs from 7.00 to 15.00. Dicht means closed.",
       say:[["De bibliotheek gaat om vijf uur dicht.", "The library closes at 17.00."], ["'s middags om half drie", "at 14.30"], ["van zeven tot drie", "from 7.00 to 15.00"]],
       why:"The answer options are often written as 17.00 or 15.00, so turn what you hear into the 24-hour time.", src:SRC.clock},
      {scene:"teensTens", h:"Veertien is 14, veertig is 40",
       t:"Numbers ending in -tien are 13 to 19. Numbers ending in -tig are the tens: twintig, dertig, veertig. Listen for the end of the word. A volwassene is an adult; kinderen are children. Ophalen bij de buren means to pick up from the neighbours.",
       say:[["veertien", "14"], ["veertig", "40"], ["Een kaartje voor een volwassene kost veertien euro.", "An adult ticket costs 14 euros."]],
       why:"Tien and tig sound alike, and exam questions use exactly this trap.", src:SRC.numbers},
      {scene:"overKwartier", h:"Over een kwartier means in 15 minutes",
       t:"Over with a time means from now: over een kwartier is in 15 minutes, over een uur is in an hour. A kwartier is a quarter of an hour.",
       say:[["Over een kwartier sluit de winkel.", "The shop closes in 15 minutes."]],
       why:"Over here does not mean past, so it is easy to misread.", src:SRC.wKwartier},
      {scene:"nietMaar", h:"Niet ..., maar ...: the second one counts",
       t:"Announcements often correct themselves: niet van spoor vijf, maar van spoor acht. The part after maar is the real one. Spoor means platform at a station.",
       say:[["De trein vertrekt niet van spoor vijf, maar van spoor acht.", "The train leaves from platform 8, not 5."]],
       why:"You hear both numbers, and the wrong one is always an answer option.", src:SRC.wSpoor},
      {scene:"taskLast", h:"In a voicemail, the task comes last",
       t:"A phone message starts with who is calling and why, and ends with what you should do. Bel me even terug means call me back.",
       say:[["Bel me even terug.", "Call me back."]],
       why:"Questions like Wat moet je doen? are about that last sentence, so keep listening to the end.", src:SRC.wTerugbellen}
    ],
    "Grammar": [
      {scene:"verbSecond", h:"The verb is always in second place",
       t:"In a normal sentence the verb comes second: Ik werk morgen. If you start with another word, the verb stays second and the subject moves behind it: Morgen werk ik.",
       say:[["Ik werk morgen.", "I work tomorrow."], ["Morgen werk ik.", "Tomorrow I work."]],
       why:"Keep the verb in place 2 and the other words can move around it.", src:SRC.wordOrder},
      {scene:"verbFirst", h:"Yes/no questions start with the verb",
       t:"To ask a yes or no question, put the verb first: Werk je morgen? Heb je tijd?",
       say:[["Werk je morgen?", "Do you work tomorrow?"], ["Heb je tijd?", "Do you have time?"]],
       why:"Dutch has no do or does for questions. Moving the verb to the front does that job.", src:SRC.inversion},
      {scene:"geenNiet", h:"Geen before a noun, niet for the rest",
       t:"Use geen for not a or no before a noun: Ik heb geen auto. Use niet for everything else: Ik werk vandaag niet.",
       say:[["Ik heb geen auto.", "I don't have a car."], ["Ik werk vandaag niet.", "I'm not working today."]],
       why:"Geen is the no-form of een, so it goes where een or a plural noun would go.", src:SRC.nietGeen},
      {scene:"deHet", h:"De or het: two rules that always work",
       t:"Every plural takes de: de huizen. Every small word ending in -je takes het: het huisje, het meisje. For other words, learn the article together with the word.",
       say:[["het huis, de huizen", "the house, the houses"], ["het meisje", "the girl"]],
       why:"Most words have no rule, so these two save you from guessing.", src:SRC.deHet},
      {scene:"verbT", h:"Present tense: ik woon, hij woont",
       t:"With ik you use the stem: ik woon, ik werk. With hij, zij, het and u you add -t: hij woont, zij fietst. With jij you add -t too, unless jij comes after the verb: jij woont, but Woon jij? Willen is irregular: ik wil, jij wilt, hij wil, and Wil jij?",
       say:[["Ik woon in Rotterdam.", "I live in Rotterdam."], ["Hij fietst naar zijn werk.", "He cycles to work."], ["Wil jij koffie?", "Do you want coffee?"]],
       why:"The stem is the base. You only add a -t, so learn the stem first.", src:SRC.presentT},
      {scene:"pastTense", h:"Past tense: -te or -de, and a few irregulars",
       t:"Does the stem end in t, k, f, s, ch or p (remember: 't kofschip)? Add -te: ik werkte, wij werkten. Otherwise add -de: ik woonde. Some common verbs are irregular: gaan becomes ging, kopen becomes kocht (wij kochten), zijn becomes was.",
       say:[["Gisteren ging ik naar de dokter.", "Yesterday I went to the doctor."], ["Vorige week kochten wij een bank.", "Last week we bought a sofa."]],
       why:"Regular verbs follow the kofschip rule, so you only have to learn the irregular ones by heart.", src:SRC.kofschip},
      {scene:"perfectTense", h:"Perfect tense: heb + ge-",
       t:"For something you did, use heb or heeft plus a form with ge-: ik heb gebeld, ik heb gewerkt. Regular verbs end in -d or -t (the kofschip rule again). Many irregular verbs end in -en: gelezen, gegeten.",
       say:[["Ik heb mijn moeder gebeld.", "I called my mother."], ["Ik heb het boek gelezen.", "I have read the book."]],
       why:"Spoken Dutch uses this form far more than the past tense, so you will need it every day.", src:SRC.irregular},
      {scene:"plurals", h:"Plurals: mostly -en",
       t:"Most words add -en for more than one: stoel, stoelen. Many words ending in -el, -er or -je add -s: tafels, meisjes. A few are irregular: kind becomes kinderen.",
       say:[["een stoel, twee stoelen", "one chair, two chairs"], ["een kind, twee kinderen", "one child, two children"]],
       why:"Kinderen comes up all the time in everyday life, and in the exam.", src:SRC.wKind},
      {scene:"splitVerb", h:"Split verbs: opstaan becomes staat ... op",
       t:"Some verbs start with a small word like op, uit or mee. In a normal sentence that small word goes to the end: opstaan becomes Hij staat om 7 uur op. Ophangen becomes Ik hang mijn jas op.",
       say:[["Hij staat om zeven uur op.", "He gets up at seven."]],
       why:"The verb stays in place 2, so the rest of it has to go somewhere: the end.", src:SRC.wOpstaan}
    ],
    "Reading": [
      {scene:"questionFirst", h:"Read the question first, then find the answer",
       t:"In the A2 reading exam you read short texts on a computer and answer questions about them, in 65 minutes. Read the question first, then look in the text only for what it asks. You don't need to know every word.",
       why:"Looking for one thing is much faster than trying to understand everything.", src:SRC.a2exams},
      {scene:"smallWords", h:"Small words that change everything",
       t:"Notices often turn on one small word. Niet and geen mean not. Wel means it does. Verplaatst means moved, gaat niet door means is cancelled. Vanaf means from, tot means until.",
       say:[["De les gaat niet door.", "The class is cancelled."], ["De afspraak is verplaatst.", "The appointment has been moved."], ["Open vanaf negen uur tot vijf uur.", "Open from nine until five."]],
       why:"Exam questions often test exactly these words, because they flip the meaning.", src:SRC.a2exams}
    ],
    "Words you hear": [
      {scene:"weekDays", h:"Days, and appointments that move",
       t:"The days are maandag, dinsdag, woensdag, donderdag, vrijdag, zaterdag and zondag. Verplaatst naar or verzet naar means moved to: the new day comes after naar.",
       say:[["maandag, dinsdag, woensdag", "Monday, Tuesday, Wednesday"], ["donderdag, vrijdag, zaterdag, zondag", "Thursday, Friday, Saturday, Sunday"], ["Uw afspraak is verplaatst naar donderdag.", "Your appointment has moved to Thursday."]],
       why:"Exam messages often move an appointment, and both days are in the answers.", src:SRC.wMaandag},
      {scene:"dayWeather", h:"Parts of the day and the weather",
       t:"'s Ochtends is in the morning, 's middags in the afternoon, 's avonds in the evening. Weather words: regen (rain), droog (dry), zonnig (sunny), bewolkt (cloudy).",
       say:[["'s ochtends regen, 's middags droog en zonnig", "rain in the morning, dry and sunny in the afternoon"]],
       why:"A forecast often changes during the day, and the question asks about one part of it.", src:SRC.wZonnig},
      {scene:"phoneMenu", h:"Phone menus: kies 2, toets 2",
       t:"A phone menu says what each key is for: Voor verhuizen, kies 2. Toets 2 means press 2. Listen for your topic first, then the number after it.",
       say:[["Voor verhuizen, kies 2.", "For moving house, choose 2."], ["Heeft u een vraag over uw rekening? Toets 1.", "A question about your bill? Press 1."]],
       why:"The number comes after the topic, so wait for the topic before you listen for the number.", src:SRC.wToets},
      {scene:"coatShoes", h:"Wilt u ...? is a polite instruction",
       t:"Wilt u ...? sounds like a question, but it means please do this. Wilt u uw jas ophangen? means please hang up your coat. Schoenen uitdoen means take off your shoes.",
       say:[["Wilt u uw jas ophangen?", "Please hang up your coat."], ["Wilt u uw schoenen uitdoen?", "Please take off your shoes."]],
       why:"Instructions are often wrapped in polite questions, but you still have to do them.", src:SRC.wUitdoen},
      {scene:"pillTimes", h:"Medicine: how often and when",
       t:"Drie keer per dag means three times a day. Voor het eten is before eating, na het eten after eating. Met water means with water, niet met melk means not with milk.",
       say:[["Neem de tabletten drie keer per dag, na het eten.", "Take the tablets three times a day, after eating."]],
       why:"Taking medicine the wrong way can be harmful, which is why this comes up in the exam.", src:SRC.wKeer},
      {scene:"cancelled", h:"Gaat niet door, vertraging, dicht",
       t:"Gaat niet door means it is cancelled. Vertraging means delay: twintig minuten vertraging is 20 minutes late. Dicht and gesloten both mean closed.",
       say:[["De les gaat niet door.", "The class is cancelled."], ["De bus heeft twintig minuten vertraging.", "The bus is 20 minutes late."]],
       why:"These short words change the whole message, and they are easy to miss when people speak fast.", src:SRC.wVertraging}
    ],
    "Writing": [
      {scene:"writeExam", h:"The A2 writing exam: 4 tasks on paper",
       t:"The A2 writing exam takes 40 minutes, with pen and paper. You get 4 writing tasks, for example a short letter or a form to fill in.",
       why:"Knowing the format means you can practise exactly what you will be asked to do.", src:SRC.a2exams},
      {scene:"formalMail", h:"A formal e-mail: Geachte ... Met vriendelijke groet",
       t:"To the gemeente, a landlord or anyone you don't know, start with Geachte heer/mevrouw, (or Geachte mevrouw De Vries,). End with Met vriendelijke groet, and your name. To a friend, Hoi or Beste is fine.",
       say:[["Geachte heer/mevrouw,", "Dear Sir or Madam,"], ["Met vriendelijke groet,", "Kind regards,"]],
       why:"The opening and the closing are the first things a reader sees, and they are easy marks in the exam.", src:SRC.email},
      {scene:"helaas", h:"Saying no politely: helaas",
       t:"Helaas means unfortunately. Use it to cancel or say no politely: Helaas kan ik morgen niet komen. Then give a reason and, if you can, a new time.",
       say:[["Helaas kan ik morgen niet komen.", "Unfortunately I can't come tomorrow."]],
       why:"A cancellation with helaas sounds polite. Without it, Dutch can sound blunt.", src:SRC.wHelaas},
      {scene:"verbEnd", h:"After omdat, dat and als, the verb goes last",
       t:"In a main sentence the verb is second: Ik ben ziek. After omdat (because), dat (that) and als (if, when), the verb moves to the end: Ik blijf thuis, omdat ik ziek ben. Ik denk dat de winkel morgen open is.",
       say:[["Ik blijf thuis, omdat ik ziek ben.", "I'm staying home because I'm ill."], ["Ik denk dat de winkel morgen open is.", "I think the shop is open tomorrow."]],
       why:"This is the most common word-order mistake in writing, and examiners look for it.", src:SRC.wordOrder},
      {scene:"objectWords", h:"Mij, jou, hem, haar after the verb",
       t:"When someone gets something done to them, use the object form: ik becomes mij (or me), jij becomes jou, hij becomes hem, zij becomes haar. Kun je mij helpen? Ik bel hem morgen.",
       say:[["Kun je mij helpen?", "Can you help me?"], ["Ik bel hem morgen.", "I'll call him tomorrow."]],
       why:"Ik and mij both mean I or me in English, so you have to choose by the place in the sentence.", src:SRC.wMij}
    ],
    "Society": [
      {scene:"equalPair", h:"Men and women are equal",
       t:"Article 1 of the Grondwet forbids discrimination because of sex, too. Your manager can be a woman, and you treat her as you would a man. You decide yourself who you marry. Forcing someone to marry is huwelijksdwang, and nobody may do that to you.",
       why:"Equal rights are the base of Dutch law, and KNM tests them with everyday situations.", src:SRC.forcedMarriage},
      {scene:"twoWeddings", h:"First the gemeente, then a religious wedding",
       t:"A marriage only counts in law when it happens at the gemeente (the civil wedding). A religious ceremony, for example in a church or mosque, may only come after that. Since 2001 two men or two women can marry too: the Netherlands was the first country in the world to allow it.",
       why:"The state, not a religion, decides who is married. That protects both partners.", src:SRC.civilFirst},
      {scene:"helpLine", h:"Violence at home? Call Veilig Thuis",
       t:"Veilig Thuis helps with domestic violence and child abuse. Call 0800 2000: it is free and open 24 hours a day, 7 days a week. You can also call about someone else, like a neighbour. In danger right now? Call 112.",
       why:"Violence at home is often hidden. One free number makes it easier to ask for help.", src:SRC.veiligThuis}
    ],
    "History and holidays": [
      {scene:"mayDays", h:"4 May: silence. 5 May: freedom",
       t:"On 4 May at 20.00 most people are silent for two minutes to remember the war dead (Dodenherdenking). On 5 May the Netherlands celebrates its liberation in 1945 (Bevrijdingsdag).",
       why:"First remembering, then celebrating: the order is on purpose, and the exam often asks it.", src:SRC.may5},
      {scene:"kingsDay", h:"Koningsdag is 27 April",
       t:"Koningsdag is the King's birthday, on 27 April. If 27 April falls on a Sunday, it moves to Saturday 26 April.",
       why:"Sunday is a day of rest for many people, so the party moves to the day before.", src:SRC.flagDays},
      {scene:"throneSpeech", h:"Prinsjesdag: the King reads the Troonrede",
       t:"Prinsjesdag is the 3rd Tuesday of September. The King reads the Troonrede (speech from the throne) with the government's plans for the coming year.",
       why:"It starts the new year in parliament and shows what the government wants to do with your money.", src:SRC.prinsjesdag},
      {scene:"ketiKoti", h:"1 July, Keti Koti: the end of slavery",
       t:"On 1 July 1863 the Netherlands abolished slavery by law in Suriname and the Caribbean islands. On Keti Koti people remember this and celebrate freedom.",
       why:"Slavery is part of Dutch history, and the Dutch government now remembers it every year.", src:SRC.ketiKoti},
      {scene:"deltaWorks", h:"After the 1953 flood: the Deltawerken",
       t:"In 1953 a huge flood hit Zeeland, Zuid-Holland and Noord-Brabant. After that the Netherlands built the Deltawerken: dams and storm barriers against the sea.",
       why:"Much of the country lies low, so protection against water shapes Dutch life and politics.", src:SRC.delta}
    ],
    "Government": [
      {scene:"kingMinisters", h:"A king, but parliament decides",
       t:"The Netherlands is a constitutional monarchy. The King is head of state, but the ministers are responsible for what the government does, and they answer to parliament.",
       why:"The King cannot be held to account, so the ministers who can be are the ones who decide.", src:SRC.ministers},
      {scene:"twoChambers", h:"Two chambers: 150 and 75 seats",
       t:"The Tweede Kamer has 150 members and you elect them directly. It debates bills and can change them (amend). The Eerste Kamer has 75 members, chosen by the members of the Provinciale Staten. It can only accept or reject a bill as a whole.",
       why:"The Tweede Kamer does the real work on a law. The Eerste Kamer is a last check.", src:SRC.parliament},
      {scene:"whoVotes", h:"Who may vote",
       t:"For the Tweede Kamer you must be Dutch and 18 or older. For the gemeenteraad (municipal council) EU citizens living there may vote too, and people from outside the EU after 5 years of legal residence.",
       why:"Your town affects your daily life, so you get a say there before you become Dutch.", src:SRC.voteLocal},
      {scene:"everyYears", h:"Elections: every 4 or 5 years",
       t:"The gemeenteraad is elected every 4 years, and so is the Tweede Kamer in a normal term. The Dutch members of the European Parliament are elected every 5 years.",
       why:"Knowing the rhythm helps you spot the odd one out: Europe is the 5.", src:SRC.localEvery4},
      {scene:"mayorCrown", h:"The burgemeester is appointed",
       t:"You do not elect your burgemeester (mayor). The gemeenteraad recommends a candidate and the Crown (the King and a minister) appoints them, for 6 years.",
       why:"It surprises many newcomers, so exams like to ask it.", src:SRC.mayor},
      {scene:"article1", h:"Article 1: everyone is treated equally",
       t:"Article 1 of the Grondwet (constitution) says everyone in the Netherlands is treated equally in equal cases. Discrimination because of religion, belief, politics, race, sex or anything else is not allowed. A landlord who refuses you because of your background breaks this rule.",
       why:"It is the first article on purpose: the rest of the law builds on it.", src:SRC.article1}
    ],
    "Housing": [
      {scene:"depositMax", h:"A deposit (borg) is at most 2 months' rent",
       t:"For a rental contract signed from 1 July 2023, the landlord may ask a deposit (borg) of at most 2 months of kale huur: the rent without service costs.",
       why:"A higher deposit is against the rules, so you can say no to it.", src:SRC.deposit},
      {scene:"whoRepairs", h:"Small jobs are yours, big repairs are the landlord's",
       t:"As a tenant you do the small daily jobs, like a new washer (leertje) in a dripping tap or a new toilet seat. Big repairs, like a broken window, are for the landlord.",
       why:"Small things wear out from normal use, so they are yours. The building itself is the landlord's.", src:SRC.repairs},
      {scene:"registered", h:"Landlord not fixing it? Write first",
       t:"First send your landlord a letter or e-mail listing what is broken, and ask for it to be repaired within 6 weeks. If nothing happens, you can go to the Huurcommissie.",
       why:"A letter or e-mail proves you reported it, which you need if you go to the Huurcommissie later.", src:SRC.repairWrite},
      {scene:"whoRepairs", h:"Smoke alarms: the landlord puts them in",
       t:"Every floor with a living room, bedroom or kitchen needs a smoke alarm. In a rented home, the owner or landlord must put them in.",
       why:"Smoke alarms save lives, so the law makes the owner responsible, not the tenant.", src:SRC.smoke},
      {scene:"rentOnce", h:"The rent goes up at most once a year",
       t:"Your landlord may raise the rent once every 12 months, usually on 1 July. Huurtoeslag (rent benefit) comes from Dienst Toeslagen, part of the Belastingdienst, not from your landlord.",
       why:"Twice in one year is usually not allowed, and you can object to it.", src:SRC.rentRise},
      {scene:"registered", h:"Ending your rental: send a registered letter",
       t:"To end your rental, send your landlord an aangetekende brief (registered letter). You get proof that it arrived. Usually you give 1 month's notice.",
       why:"With proof of the date, nobody can say you gave notice too late.", src:SRC.rentEnd}
    ],
    "Education": [
      {scene:"schoolAges", h:"School is compulsory from 5",
       t:"Children must go to school from age 5 to 16 (leerplicht). Most start at 4. From 16 to 18 they must keep learning until they have a havo, vwo or mbo level 2 diploma (startkwalificatie).",
       why:"Without a basic diploma it is much harder to find work, so the law keeps young people learning until they have one.", src:SRC.schoolAge},
      {scene:"schoolTracks", h:"Three secondary tracks: vmbo, havo, vwo",
       t:"Secondary school has three main tracks. Vmbo takes 4 years and leads to mbo. Havo takes 5 years and leads to a hogeschool. Vwo takes 6 years and prepares for university.",
       why:"The track a child takes decides which studies are open later.", src:SRC.tracks},
      {scene:"askDirector", h:"Holiday outside school holidays? Ask the director",
       t:"Only if your work means you cannot go away in any school holiday, ask the school director for permission, at least 8 weeks before. Without permission, taking your child out of school is not allowed.",
       why:"School time is protected by law. The director decides on the exceptions.", src:SRC.schoolLeave},
      {scene:"parentFee", h:"The parents' contribution is voluntary",
       t:"Schools may ask a vrijwillige ouderbijdrage (voluntary parents' contribution) for extras like a school trip. You do not have to pay it, and the school may not leave your child out if you don't.",
       why:"Every child should be able to join in, whatever the parents can pay.", src:SRC.parentFee},
      {scene:"schoolTracks", h:"Student finance comes from DUO",
       t:"Students at an mbo, hogeschool or university apply for studiefinanciering (student finance) at DUO.",
       why:"DUO handles both student money and the integration exams, so you will meet it more than once.", src:SRC.studyGrant}
    ],
    "Healthcare": [
      {scene:"insCard", h:"Health insurance is a must: arrange it within 4 months",
       t:"When you start working here, take out Dutch basic health insurance (zorgverzekering) within 4 months. People who live here need it too.",
       why:"Care is only paid from the day your insurance starts, so starting late means you pay the bills yourself.", src:SRC.insurance},
      {scene:"referralPath", h:"Start at the huisarts",
       t:"Register with a huisarts (GP) near your home soon after you arrive. For a specialist in a hospital you need a referral letter (verwijsbrief) from the huisarts.",
       why:"Without a valid referral you may have to pay for the specialist yourself.", src:SRC.referral},
      {scene:"eigenRisico", h:"Eigen risico: the first €385 a year is yours",
       t:"From age 18 you pay the first €385 a year of most basic-package care yourself (2026 and 2027). Visits to the huisarts and the huisartsenpost don't count, and children under 18 pay nothing.",
       why:"So you know which bills to expect: a hospital visit can cost you money, a visit to the huisarts does not.", src:SRC.eigenRisico},
      {scene:"phone112", h:"112 only when every second counts",
       t:"Call 112 when a life is in danger or you see a crime happening, for example a fire, a serious accident or a strong smell of gas. For police matters that aren't urgent, call 0900-8844.",
       why:"112 lines must stay free for people who need help right now.", src:SRC.call112}
    ],
    "Work life": [
      {scene:"probationBars", h:"A probation period (proeftijd) depends on the contract",
       t:"A contract of 6 months or less may have no probation period. Longer than 6 months but under 2 years: at most 1 month. A permanent contract, or one of 2 years or longer: at most 2 months.",
       why:"The shorter the contract, the less time an employer gets to try you out.", src:SRC.probation},
      {scene:"holidayPay", h:"Holiday pay (vakantiegeld): at least 8%",
       t:"You get at least 8% of your gross yearly salary as holiday pay, paid at least once a year. Most people get it in May or June.",
       why:"It is part of your pay, saved up for you through the year.", src:SRC.holidayPay},
      {scene:"sickPay", h:"Ill? Your employer keeps paying",
       t:"If you are ill, your employer pays at least 70% of your wage in the first and the second year. In the first year it is never less than the minimum wage.",
       why:"During those 2 years your employer is responsible for you, so you are not left without income.", src:SRC.sickPay},
      {scene:"wwWeek", h:"Lost your job? Apply for WW within 1 week",
       t:"Apply for unemployment benefit (WW) at UWV no later than 1 week after your first day without work.",
       why:"The deadline is short, so apply as soon as you know your last working day.", src:SRC.ww}
    ],
    "Administration": [
      {scene:"bsnCard", h:"Your BSN comes when you register at the gemeente",
       t:"You get your citizen service number (BSN) once you are registered in the Personal Records Database (BRP), which you do at your gemeente. You need it for work, tax and healthcare.",
       why:"Every government office finds you by this one number.", src:SRC.bsn},
      {scene:"birthDays", h:"A baby is born: report it within 3 working days",
       t:"Report the birth within 3 working days at the gemeente where your baby was born. The day of birth does not count. If the mother lives in the Netherlands, the baby then gets a BSN automatically.",
       why:"This first registration gives your child the BSN that everything else needs.", src:SRC.birth},
      {scene:"toeslagWeeks", h:"Toeslagen: report changes within 4 weeks",
       t:"Do you get a toeslag, such as zorgtoeslag or huurtoeslag? Report changes like a new job, a higher income or a move to the Belastingdienst within 4 weeks.",
       why:"Your toeslag is based on your situation. If it is based on old information, you may have to pay money back later.", src:SRC.toeslagChange},
      {scene:"digidLock", h:"Never share your DigiD",
       t:"Never give your DigiD login, PIN or app to anyone, not even family. If someone helps you with things online, authorise them with DigiD Machtigen.",
       why:"With your DigiD, someone can act as you at every government office.", src:SRC.digid}
    ]
  }
});
window.LESSON_ORDER.civic = ["Listening", "Words you hear", "Reading", "Grammar", "Writing", "Administration", "Healthcare", "Work life", "Housing", "Education", "Government", "Society", "History and holidays"];
/* exam-section topics that share a lesson with a skill */
window.LESSON_ALIAS.civic = {"A2 Luisteren":"Listening", "A2 Lezen":"Reading", "A2 Schrijven":"Grammar", "Elections":"Government", "History":"History and holidays", "Holidays":"History and holidays"};
})();
