/* The pictures made in advance for the app: the first thing you see before the live street is there, and all there is on a phone
   without WebGL. It opens the real app and photographs the street alone. Run: node look/studio/stills.mjs [name ...]
   Writes street/stills/<name>-<mood>.webp. Run it again after a change of the street, the camera places or a drive. */
import {createRequire} from "module"; import http from "http"; import fs from "fs"; import path from "path"; import os from "os"; import {execFileSync} from "child_process";
const require = createRequire(import.meta.url), {chromium} = require(process.env.PLAYWRIGHT || "playwright"), root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../.."), out = path.join(root, "street/stills"), only = process.argv.slice(2), tmp = fs.mkdtempSync(path.join(os.tmpdir(), "stills-"));   /* pictures first go to a folder of their own, so two runs can work side by side */
const type = {".html":"text/html", ".js":"text/javascript", ".css":"text/css", ".json":"application/json", ".webp":"image/webp", ".woff2":"font/woff2"};
const server = http.createServer((q, r) => { let p = root + decodeURI(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; try { r.setHeader("content-type", type[path.extname(p)] || "application/octet-stream"); r.end(fs.readFileSync(p)); } catch { r.statusCode = 404; r.end(); } }).listen(0);
fs.mkdirSync(out, {recursive:true});
const b = await chromium.launch({args:["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]});
/* 3 by 5: wide enough for every phone; a taller phone cuts the sides, never the top or bottom */
await Promise.all(["evening", "night", "morning", "misty"].map(async mood => {
  if (mood !== "morning" && only.length && only.every(o => o.startsWith("drive"))) return;   /* the drives have one set of pictures */
  const p = await (await b.newContext({viewport:{width:540, height:900}, deviceScaleFactor:1.4, serviceWorkers:"block"})).newPage(); await p.goto(`http://localhost:${server.address().port}/`);
  await p.evaluate(m => { localStorage.klaarMood = m; }, mood); await p.reload(); await p.waitForFunction(() => window.KLAAR_STREET && KLAAR_STREET.live(), null, {timeout:60000});
  const shots = await p.evaluate(m => KLAAR_ROAD.stills(m).map(x => x[0]), mood); await p.addStyleTag({content:"body > :not(#street){display:none!important}"});
  for (const n of shots) { if (only.length && !only.some(o => n.startsWith(o))) continue;
    await p.evaluate(([n, m]) => { KLAAR_STREET.show(KLAAR_ROAD.stills(m).find(x => x[0] === n)[1], n); KLAAR_STREET.now(); }, [n, mood]); const f = path.join(tmp, `${n}-${mood}.png`); await p.waitForTimeout(80); await p.screenshot({path:f}); }
}));
await b.close(); server.close();
execFileSync("python3", ["-c", `
import sys, glob, os
from PIL import Image
for f in glob.glob(sys.argv[2] + "/*.png"):
    i = Image.open(f).convert("RGB"); i.save(sys.argv[1] + "/" + os.path.basename(f)[:-3] + "webp", quality=62, method=6)
    if "/today-" in f: w = i.width; i.crop((0, int(w * .22), w, int(w * .22 + w * 5 / 8))).resize((240, 150), Image.LANCZOS).save(sys.argv[1] + "/" + os.path.basename(f).replace("today-", "mood-")[:-3] + "webp", quality=70, method=6)
    os.remove(f)
`, out, tmp], {stdio:"inherit"}); fs.rmSync(tmp, {recursive:true});
