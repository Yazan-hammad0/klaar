"""Accessibility checks: python3 tests/a11y.py

iPhone size, light and dark, on the main screens: every button, link and input has a name,
drawings are named or hidden, each screen has a heading, text contrast (WCAG AA), 44px tap
targets, and where focus goes in dialogs. A screen reader on a real phone still has to confirm.
"""
import json, sys, time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from browser import Browser
from smoke import STATE

failures = []

ROLES = ("button", "link", "checkbox", "radio", "textbox", "combobox", "spinbutton", "slider", "switch",
         "tab", "menuitem", "Date", "image", "img", "DisclosureTriangle")

# Runs in the page on what is on screen now. An open dialog hides the rest.
AUDIT = r"""
(function(){
  var out = {names: [], heads: [], contrast: [], taps: [], h1: 0};
  var root = document.querySelector('#overlay-root .overlay') || document.querySelector('#onb') ||
             document.querySelector('#setup') || document.body;
  function shown(e){
    if (!e.getClientRects().length || e.closest('[inert]')) return false;
    if (e.checkVisibility && !e.checkVisibility({opacityProperty: true, visibilityProperty: true})) return false;
    var r = e.getBoundingClientRect();
    return r.width > 1 && r.height > 1 && r.right > 0 && r.left < innerWidth;
  }
  function tag(e){ return e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).join('.') : ''); }
  function label(e){ return tag(e) + ' "' + (e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 40) + '"'; }
  root.querySelectorAll('img, svg').forEach(function(e){
    if (!shown(e) || e.closest('[aria-hidden="true"], button, a[href], summary, [role="img"][aria-label]')) return;
    if (e.ownerSVGElement) return;
    if (e.tagName === 'IMG' ? !e.hasAttribute('alt') : !(e.getAttribute('aria-label') || e.querySelector('title')))
      out.names.push('drawing with no name and not hidden: ' + tag(e.parentElement) + ' > ' + tag(e));
  });
  out.h1 = [].filter.call(root.querySelectorAll('h1'), shown).length;
  out.heads = [].filter.call(root.querySelectorAll('h1, h2, h3, .qtext'), shown).map(tag);

  function rgb(s){
    var m = /^rgba?\(([^)]+)\)/.exec(s);
    if (m){ var p = m[1].split(/[, \/]+/).map(Number); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; }
    m = /^color\(srgb ([^)]+)\)/.exec(s);
    if (m){ var q = m[1].split(/[ \/]+/).map(Number); return [q[0] * 255, q[1] * 255, q[2] * 255, q.length > 3 ? q[3] : 1]; }
    return null;
  }
  function over(top, under){ var a = top[3]; return [0, 1, 2].map(function(i){ return top[i] * a + under[i] * (1 - a); }).concat(1); }
  /* the colour behind an element, or null when it is a picture or a gradient */
  function behind(e){
    var layers = [];
    for (; e; e = e.parentElement){
      var s = getComputedStyle(e);
      if (s.backgroundImage !== 'none') return null;
      var c = rgb(s.backgroundColor);
      if (!c) return null;
      if (c[3] > 0){ layers.push(c); if (c[3] === 1) break; }
    }
    var base = rgb(getComputedStyle(document.body).backgroundColor) || [255, 255, 255, 1];
    if (base[3] < 1) base = [255, 255, 255, 1];
    return layers.reverse().reduce(function(u, t){ return over(t, u); }, base);
  }
  function lum(c){ var v = [0, 1, 2].map(function(i){ var x = c[i] / 255; return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; }
  var seen = new Set();
  var walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (var n; (n = walk.nextNode());){
    var e = n.parentElement;
    if (!n.textContent.trim() || seen.has(e) || !shown(e) || e.closest('svg, [aria-hidden="true"], :disabled, .toast')) continue;
    seen.add(e);
    var s = getComputedStyle(e), fg = rgb(s.color), bg = behind(e);
    if (!fg || !bg) continue;
    var alpha = 1; for (var x = e; x; x = x.parentElement) alpha *= +getComputedStyle(x).opacity;
    fg = over([fg[0], fg[1], fg[2], fg[3] * alpha], bg);
    var a = lum(fg), b = lum(bg), ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    var px = parseFloat(s.fontSize), big = px >= 24 || (px >= 18.66 && +s.fontWeight >= 700);
    if (ratio < (big ? 3 : 4.5) - 0.02) out.contrast.push(ratio.toFixed(2) + ':1 ' + label(e));
  }

  root.querySelectorAll('button, a[href], input:not([type=hidden]), select, textarea, summary').forEach(function(e){
    if (!shown(e) || e.disabled) return;
    if (e.matches('.term')) return;                       /* a word inside a sentence (WCAG inline exception) */
    if (e.matches('a') && getComputedStyle(e).display === 'inline' && e.parentElement.textContent.trim() !== e.textContent.trim()) return;
    var r = e.getBoundingClientRect(), box = e.closest('label');
    if (box){ var l = box.getBoundingClientRect(); r = {width: Math.max(r.width, l.width), height: Math.max(r.height, l.height)}; }
    /* some small links widen their tap area with an invisible ::after */
    var after = getComputedStyle(e, '::after');
    if (after.content !== 'none' && after.position === 'absolute')
      r = {width: Math.max(r.width, parseFloat(after.width) || 0), height: Math.max(r.height, parseFloat(after.height) || 0)};
    if (r.height < 43.5 || r.width < 43.5) out.taps.push(Math.round(r.width) + 'x' + Math.round(r.height) + ' ' + label(e));
  });
  return out;
})()
"""


def check(ok, what):
    if not ok:
        failures.append(what)


def click(p, selector):
    p.wait(f"!!document.querySelector({json.dumps(selector)})")
    p.js(f"document.querySelector({json.dumps(selector)}).click()")
    time.sleep(0.3)


def unnamed(p):
    out = []
    for node in p.call("Accessibility.getFullAXTree")["nodes"]:
        role = node.get("role", {}).get("value")
        if role in ROLES and not node.get("ignored") and not str(node.get("name", {}).get("value", "")).strip():
            html = ""
            if node.get("backendDOMNodeId"):
                html = p.call("DOM.getOuterHTML", backendNodeId=node["backendDOMNodeId"])["outerHTML"][:120]
            out.append(f"{role} with no name: {html}")
    return out


def audit(p, tag):
    p.wait("!document.querySelector('.intro')")  # the start animation covers the first screen
    time.sleep(0.2)
    r = p.js(AUDIT)
    where = f"{tag}:"
    for x in unnamed(p) + r["names"]:
        check(False, f"{where} {x}")
    check(r["heads"], f"{where} no heading on screen")
    check(r["h1"] <= 1, f"{where} {r['h1']} h1 headings")
    for x in r["contrast"]:
        check(False, f"{where} low contrast {x}")
    for x in r["taps"]:
        check(False, f"{where} tap target under 44px {x}")


def dialog(p, tag, opener):
    """A dialog takes focus, has a name, shuts out the page behind it, and gives focus back."""
    p.js(f"var o=document.querySelector({json.dumps(opener)}); o.focus(); o.click()")
    time.sleep(0.4)
    got = p.js("(function(){var d=document.querySelector('#overlay-root [role=dialog]'); if(!d) return null;"
               " return {modal:d.getAttribute('aria-modal'), name:!!(d.getAttribute('aria-labelledby')||d.getAttribute('aria-label')),"
               " inside:d.contains(document.activeElement), inert:document.querySelector('main').closest('[inert]')!==null}})()")
    check(got == {"modal": "true", "name": True, "inside": True, "inert": True}, f"{tag}: dialog {opener}: {got}")
    if not got:
        return
    audit(p, f"{tag} dialog {opener}")
    p.js("document.dispatchEvent(new KeyboardEvent('keydown', {key:'Escape', bubbles:true}))")
    time.sleep(0.6)
    check(not p.js("!!document.querySelector('#overlay-root [role=dialog]')"), f"{tag}: Escape does not close {opener}")
    check(p.js(f"document.activeElement === document.querySelector({json.dumps(opener)})"),
          f"{tag}: focus not back on {opener} after closing: " + p.js("document.activeElement.outerHTML.slice(0,80)"))


def calm(p, dark):
    p.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": "dark" if dark else "light"},
                                                    {"name": "prefers-reduced-motion", "value": "reduce"}])
    p.call("DOM.enable")


def to_picker(p):
    for _ in range(3):  # tapping Practice again goes back to the picker
        click(p, ".tab[data-view=feed]")
        if p.js("!!document.querySelector('#v-feed [data-pk=mix]')"):
            return


def licence_screens(p, mode):
    """The setup screens for someone who has driven in another country."""
    def country(name):
        click(p, f'#setup [data-c="{name}"]')

    click(p, "#setup .su-opt")  # Yes, in another country
    audit(p, f"{mode} licence country")
    country("Japan")
    audit(p, f"{mode} 185 days")
    click(p, "#setup .su-opt[data-i='1']")  # No
    audit(p, f"{mode} licence extra questions")
    click(p, "#setup .su-opt[data-i='3']")  # none of these
    audit(p, f"{mode} Dutch exams needed")
    for _ in range(3):
        click(p, "#setup .su-back")
    country("Switzerland")
    audit(p, f"{mode} can exchange")


def screens(b, dark):
    mode = "dark" if dark else "light"
    p = b.page(dark=dark)
    calm(p, dark)
    p.open()
    p.wait("!!window.KLAAR && !!document.querySelector('#setup, #onb')")
    audit(p, f"{mode} first run")
    licence_screens(p, mode)

    p = b.page(dark=dark, storage=STATE)
    calm(p, dark)
    p.open()
    p.wait("!!window.KLAAR && !document.getElementById('setup')")
    audit(p, f"{mode} today")
    dialog(p, mode, "#v-home [data-act=ready-what]")
    click(p, "#v-home [data-act=your-plan]")
    p.js("document.querySelectorAll('#v-home details').forEach(d => d.open = true)")
    audit(p, f"{mode} licence plan")

    click(p, ".tab[data-view=learn]")
    audit(p, f"{mode} learn")
    click(p, "#v-learn [data-ln]")
    if p.js("!!document.querySelector('#overlay-root [role=dialog]')"):
        audit(p, f"{mode} lesson sheet")
        click(p, "[data-act=ln-read]")
    audit(p, f"{mode} lesson")

    p.open()  # an open lesson keeps the Practice tab to itself
    p.wait("!!window.KLAAR")
    to_picker(p)
    audit(p, f"{mode} practice picker")
    for _ in range(20):  # the mix is random and may open on a picture question; draw again
        to_picker(p)
        click(p, "#v-feed [data-pk=mix]")
        if p.js("!!document.querySelector('#v-feed .opt[data-o]:not([disabled])')"):
            break
    audit(p, f"{mode} question")
    click(p, "#v-feed .opt[data-o]")
    audit(p, f"{mode} answered question")

    p.open()
    p.wait("!!window.KLAAR")
    click(p, ".tab[data-view=learn]")
    click(p, "#v-learn [data-ln='Signs']")
    click(p, "[data-act=ln-go]")
    p.wait("!!document.querySelector('#v-feed .visual svg')")
    audit(p, f"{mode} sign question")

    click(p, ".tab[data-view=exams]")
    audit(p, f"{mode} exams")
    click(p, "#v-exams .row[data-m=quick]")
    click(p, "#v-exams [data-act=mark]")
    click(p, "#v-exams [data-act=grid]")
    audit(p, f"{mode} mock question")
    click(p, "#v-exams .xg[data-go='19']")
    click(p, "#v-exams [data-act=fwd]")
    audit(p, f"{mode} mock result")

    click(p, "#prof-btn")
    audit(p, f"{mode} profile")
    click(p, ".tab[data-view=learn]")
    click(p, "#v-learn [data-act=glossary]")
    audit(p, f"{mode} words to know")
    check(not p.errors, f"{mode}: page errors: {p.errors[:3]}")
    print("checked", mode)


def main():
    for dark in (False, True):
        with Browser() as b:  # its own profile, so the first run screen starts empty
            screens(b, dark)
    for f in dict.fromkeys(failures):
        print("FAIL", f)
    print("OK" if not failures else f"{len(dict.fromkeys(failures))} failure(s)")
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    main()
