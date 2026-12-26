/* Copies the questions of the test drive, word for word, from the app's own bank.   node look/studio/questions.mjs > look/a2/drive/questions.js */
import fs from "node:fs"; import vm from "node:vm";
const c = vm.createContext({window:{}}); vm.runInContext(fs.readFileSync(new URL("../../js/content.js", import.meta.url), "utf8"), c);
const all = vm.runInContext("DRIVE.QUESTIONS.concat(EXTRA.drive)", c), want = ["You turn right. A cyclist on the separate cycle path beside you goes straight on. Who goes first?", "May you stop on a cycle lane (fietsstrook) to let a passenger out?", "A junction with no signs or road markings. A tram comes from your left. Who goes first?"];
const got = want.map(w => { const q = all.find(q => q && q.q === w); if (!q) throw new Error("not in the bank: " + w); return {t:q.t, q:q.q, o:q.o, c:q.c, e:q.e, source:q.source}; });
process.stdout.write("/* Three questions from js/content.js, word for word. Made by look/studio/questions.mjs; tests/drive.py checks that they stay the same. */\nwindow.DRIVE_QUESTIONS = " + JSON.stringify(got, null, 1) + ";\n");
