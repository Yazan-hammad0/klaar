/* Optional accounts: progress follows you to another phone and survives a change of web address.
   Off (and invisible) while js/config.js is empty. Progress always lives on the phone first; the account is a copy that
   two phones merge into, never one that overwrites the other. Everything here fails quietly and tries again later. */
(function(){
"use strict";

/* ---------------- merge: pure, so both phones end up with the same result whatever order they sync in ---------------- */
function num(x){ return typeof x === "number" && isFinite(x) ? x : 0; }
function obj(x){ return x && typeof x === "object" && !Array.isArray(x) ? x : {}; }
function arr(x){ return Array.isArray(x) ? x : []; }
function maxMap(a, b){
  a = obj(a); b = obj(b); var r = {};
  Object.keys(a).concat(Object.keys(b)).forEach(function(k){
    var x = a[k], y = b[k];
    r[k] = x == null ? y : y == null ? x : (typeof x === "string" || typeof y === "string") ? (String(x) >= String(y) ? x : y) : Math.max(num(x), num(y));
  });
  return r;
}
/* a guided lesson: the phone that drove last knows where you are, and what you once reached stays */
function mergeRide(a, b){ var x = num(b.at) > num(a.at) || (num(a.at) === num(b.at) && JSON.stringify(b) > JSON.stringify(a)) ? b : a, r = Object.assign({}, x); ["seen", "tried", "green"].forEach(function(k){ var m = Math.max(num(a[k]), num(b[k])); if (m) r[k] = m; }); return r; }
function mergeTrack(a, b){
  a = obj(a); b = obj(b);
  /* the side that answered more owns the small running values (last 20 answers, combo, anything new) */
  var big = num(b.ans) > num(a.ans) || (num(b.ans) === num(a.ans) && JSON.stringify(b.recent || []) > JSON.stringify(a.recent || [])) ? b : a;
  var r = Object.assign({}, big === a ? b : a, big);
  ["xp", "ans", "ok", "level"].forEach(function(k){ r[k] = Math.max(num(a[k]), num(b[k])); });
  r.combo = num(big.combo);
  r.recent = arr(big.recent).slice(-20);
  r.aiOk = !!(a.aiOk || b.aiOk);
  ["seen", "primers", "days", "right", "drill", "tried"].forEach(function(k){ r[k] = maxMap(a[k], b[k]); });
  if (a.ride || b.ride) r.ride = mergeRide(obj(a.ride), obj(b.ride));
  /* last answer per question: from whichever phone saw it most recently */
  var sa = obj(a.seen), sb = obj(b.seen), la = obj(a.last), lb = obj(b.last), last = {};
  Object.keys(la).concat(Object.keys(lb)).forEach(function(id){
    var inA = la[id] != null, inB = lb[id] != null;
    last[id] = !inB ? la[id] : !inA ? lb[id] : num(sa[id]) > num(sb[id]) ? la[id] : num(sb[id]) > num(sa[id]) ? lb[id] : Math.max(num(la[id]), num(lb[id]));
  });
  r.last = last;
  var ta = obj(a.topics), tb = obj(b.topics), topics = {};
  Object.keys(ta).concat(Object.keys(tb)).forEach(function(k){
    var x = obj(ta[k]), y = obj(tb[k]);
    topics[k] = num(y.a) > num(x.a) || (num(y.a) === num(x.a) && num(y.ok) > num(x.ok)) ? {a: num(y.a), ok: num(y.ok)} : {a: num(x.a), ok: num(x.ok)};
  });
  r.topics = topics;
  var ma = obj(a.mocks), mb = obj(b.mocks), mocks = {};
  Object.keys(ma).concat(Object.keys(mb)).forEach(function(id){
    var seen = {}, list = [];
    arr(ma[id]).concat(arr(mb[id])).forEach(function(x){ if (!x) return; var k = num(x.at) + ":" + num(x.s) + ":" + num(x.n); if (!seen[k]){ seen[k] = 1; list.push(x); } });
    list.sort(function(x, y){ return num(x.at) - num(y.at) || num(x.s) - num(y.s); });
    mocks[id] = list.slice(-20);
  });
  r.mocks = mocks;
  /* questions to try again: one entry per question, the earliest due wins */
  var due = {};
  arr(a.wrong).concat(arr(b.wrong)).forEach(function(w){ if (w && w.id != null && (due[w.id] == null || num(w.due) < due[w.id])) due[w.id] = num(w.due); });
  r.wrong = Object.keys(due).map(function(id){ return {id: id, due: due[id]}; }).sort(function(x, y){ return x.due - y.due || (x.id < y.id ? -1 : x.id > y.id ? 1 : 0); }).slice(-120);
  return r;
}
/* the last time a phone answered a question or finished a mock (opening the app does not count) */
function lastActive(s){
  var m = 0, t = obj(obj(s).t);
  Object.keys(t).forEach(function(k){
    var tr = obj(t[k]), seen = obj(tr.seen), mocks = obj(tr.mocks);
    Object.keys(seen).forEach(function(id){ m = Math.max(m, num(seen[id])); });
    Object.keys(mocks).forEach(function(id){ arr(mocks[id]).forEach(function(x){ m = Math.max(m, num(x && x.at)); }); });
  });
  return m;
}
/* settings come from the phone that changed something last; progress is merged; "Start again" on one phone wins over older progress */
function merge(a, b){
  a = obj(a); b = obj(b);
  var newer = num(b.updated) > num(a.updated) ? b : a;
  /* a phone that was never set up (a new phone, a new web address) does not get to overwrite settings from one that was */
  var pa = !!(a.prof && a.prof.at), pb = !!(b.prof && b.prof.at);
  if (pa !== pb) newer = pa ? a : b;
  var older = newer === a ? b : a;
  var r = Object.assign({}, older, newer);
  r.updated = Math.max(num(a.updated), num(b.updated));
  var wa = num(a.wiped), wb = num(b.wiped);
  r.wiped = Math.max(wa, wb) || undefined;
  if (!r.wiped) delete r.wiped;
  /* "Start again" wins only over a phone that answered nothing since; otherwise both are kept */
  if (wa !== wb){
    var keep = wa > wb ? a : b, other = keep === a ? b : a;
    if (lastActive(other) <= Math.max(wa, wb)){ r.t = JSON.parse(JSON.stringify(obj(keep.t))); r.days = obj(keep.days); r.plan = obj(keep.plan); return r; }
  }
  r.days = maxMap(a.days, b.days);
  r.plan = Object.assign({}, obj(older.plan), obj(newer.plan));
  r.onboarded = !!(a.onboarded || b.onboarded) || undefined;
  if (!r.onboarded) delete r.onboarded;
  var at = obj(a.t), bt = obj(b.t);
  r.t = {};
  Object.keys(at).concat(Object.keys(bt)).forEach(function(k){ r.t[k] = mergeTrack(at[k], bt[k]); });
  return r;
}
/* the same object with keys in a fixed order, so two equal states compare equal */
function canon(x){
  if (Array.isArray(x)) return "[" + x.map(canon).join(",") + "]";
  if (x && typeof x === "object") return "{" + Object.keys(x).sort().filter(function(k){ return x[k] !== undefined; }).map(function(k){ return JSON.stringify(k) + ":" + canon(x[k]); }).join(",") + "}";
  return JSON.stringify(x === undefined ? null : x);
}
/* settings: three-way against what both phones agreed on at the last sync, so opening the app on an old phone
   does not undo a change made on another. Without that base (first sync on this phone) the account's settings win. */
var SETTINGS = ["prof", "goal", "arrived"];
function settle(m, local, remote, base){
  if (!remote) return m;
  SETTINGS.forEach(function(k){
    var lc = base ? canon(local[k]) !== canon(base[k]) : false, rc = base ? canon(remote[k]) !== canon(base[k]) : true;
    var v = lc && !rc ? local[k] : rc && !lc ? remote[k] : m[k];
    if (!base && (remote[k] === undefined || (k === "prof" && !(remote.prof && remote.prof.at)))) v = m[k];
    if (v === undefined) delete m[k]; else m[k] = v;
  });
  var wl = num(local.wiped), wr = num(remote.wiped), wiped = wl !== wr && lastActive(wl > wr ? remote : local) <= Math.max(wl, wr);
  if (!wiped){
    var lp = obj(local.plan), rp = obj(remote.plan), bp = obj(base && base.plan), plan = {};
    Object.keys(lp).concat(Object.keys(rp)).forEach(function(k){
      var lc = base ? lp[k] !== bp[k] : false, rc = base ? rp[k] !== bp[k] : true;
      plan[k] = lc && !rc ? lp[k] : rc && !lc ? rp[k] : obj(m.plan)[k];
      if (plan[k] === undefined) plan[k] = lp[k] !== undefined ? lp[k] : rp[k];
    });
    m.plan = plan;
  }
  return m;
}
function snapshot(s){ var b = {plan: obj(s.plan)}; SETTINGS.forEach(function(k){ if (s[k] !== undefined) b[k] = s[k]; }); return JSON.parse(JSON.stringify(b)); }
/* compare without what stays per phone */
function same(x, y){ return canon(Object.assign({}, x, {track: null, view: null})) === canon(Object.assign({}, y, {track: null, view: null})); }
if (typeof module !== "undefined" && module.exports){ module.exports = {merge: merge, mergeTrack: mergeTrack, canon: canon, settle: settle, lastActive: lastActive}; return; }

/* ---------------- account and sync ---------------- */
var K = window.KLAAR, on = !!(window.Backend && Backend.on && K && K.state);
var OWNER = "klaarOwnerV1", STASH = "klaarStashV1", AUTH = "klaarAuthV1", META = "klaarSyncV1", NUDGE = "klaarNudgeV1";
/* copies app.js keeps aside (before a restore, or unreadable saves). They go when the progress leaves this phone. */
function dropCopies(){ ["klaarStateBeforeRestore", "klaarStateBad", "klaarLicenceCountry", "klaarLicenceSwap", "klaarPractiseAnyway"].forEach(function(k){ put(k, null); }); K.dropExam(); }
function get(k){ try{ return JSON.parse(localStorage.getItem(k) || "null"); }catch(e){ return null; } }
function put(k, v){ try{ if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }
function esc(s){ return String(s == null ? "" : s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }
var sess = on ? get(AUTH) : null, meta = get(META) || {};
if (sess && !(sess.refresh && sess.uid)) sess = null;
var timer = null, busy = null, again = false, fails = 0;

function setSess(s){ sess = s; put(AUTH, s); }
function online(){ return navigator.onLine !== false; }
function later(ms){ clearTimeout(timer); timer = setTimeout(function(){ sync(); }, ms); }

/* read the account copy, merge it with this phone, write both back. One at a time. */
function sync(){
  if (!on || !sess) return Promise.resolve(false);
  if (busy){ again = true; return busy; }
  clearTimeout(timer);
  if (!online()){ later(60000); return Promise.resolve(false); }
  var auth = function(force){ if (force) sess.exp = 0; return Backend.fresh(sess, setSess).catch(function(e){ if (e) e.auth = true; throw e; }); };
  var round = function(sn){
    return Backend.loadProgress(sn).then(function(remote){
      var local = JSON.parse(JSON.stringify(K.state()));
      var m = remote ? settle(merge(local, remote), local, remote, meta.base) : local;
      m.track = local.track; m.view = local.view;
      if (!same(m, local)) K.adopt(m);
      meta.next = snapshot(m);
      if (!remote || !same(m, remote)) return Backend.saveProgress(sn, m);
    });
  };
  busy = auth(false).then(function(sn){
    /* an access token the server no longer accepts: get a new one once and try again */
    return round(sn).catch(function(e){ if (e && e.status === 401 && !e.auth) return auth(true).then(round); throw e; });
  }).then(function(){
    fails = 0; if (sess) put(OWNER, sess.uid); meta.at = Date.now(); meta.err = 0; meta.base = meta.next; delete meta.next; put(META, meta); return true;
  }, function(e){
    /* the sign-in itself ran out or was removed: sign out on this phone, keep the progress */
    if (e && e.auth && (e.status === 400 || e.status === 401 || e.status === 403)){ setSess(null); meta = {gone: 1}; put(META, meta); refresh(); K.toast("You were signed out. Your progress is safe on this phone."); return false; }
    fails++; meta.err = Date.now(); meta.refused = !!(e && e.status >= 400 && e.status < 500 && e.status !== 429); put(META, meta);
    later(Math.min(600000, 30000 * Math.pow(2, Math.min(fails, 5))));
    return false;
  }).then(function(ok){
    busy = null; refresh();
    if (again){ again = false; later(3000); }
    return ok;
  });
  return busy;
}
/* app.js calls this after every save: sync once things go quiet */
function dirty(){ if (on && sess && !busy) later(20000); else if (busy) again = true; }

/* ---------------- whose progress is on this phone ---------------- */
/* Signing out leaves the progress on the phone. If someone else then signs in, it must not flow into their account
   unless they say so. The other person's copy is put aside on this phone and comes back when they sign in again. */
function claim(s){
  var owner = get(OWNER), st = K.state(), mine = !owner || owner === s.uid;
  var something = K.hasProgress() > 0 || !!(st.prof && (st.prof.name || st.prof.exam && st.prof.exam.drive));
  if (mine) return Promise.resolve(true);
  if (!something){
    var back = get(STASH);
    if (back && back.uid === s.uid){ K.replace(back.state); put(STASH, null); }
    return Promise.resolve(true);
  }
  return new Promise(function(done){
    K.sheet('<div class="acct" id="acct-claim"><h2>Progress from another account</h2>' +
      '<p>This phone has progress from a different account than <b translate="no">' + esc(s.email) + '</b>. What should happen with it?</p>' +
      '<button class="btn pop" data-claim="own" style="width:100%">Use only my account</button>' +
      '<p class="acct-hint">The other progress is put aside and not added to your account.</p>' +
      '<button class="btn ghost" data-claim="add" style="width:100%">Add it to my account</button>' +
      '<p class="acct-hint">Choose this if it is your own.</p>' +
      '<button class="link acct-later" data-claim="no">Cancel</button></div>', true);
    var root = document.getElementById("overlay-root");
    var answer = function(a){
      document.removeEventListener("keydown", onEsc);
      if (a === "own"){
        var kept = get(STASH);
        put(STASH, {uid: owner, state: K.state()});
        dropCopies();
        K.replace(kept && kept.uid === s.uid ? kept.state : null);
        put(OWNER, s.uid);
      } else if (a === "add") put(OWNER, s.uid);
      if (a === "no") K.closeSheet();
      done(a !== "no");
    };
    var onEsc = function(e){ if (e.key === "Escape") answer("no"); };
    document.addEventListener("keydown", onEsc);
    root.querySelector("#ov").addEventListener("click", function(e){ if (e.target.id === "ov") answer("no"); });
    Array.prototype.forEach.call(root.querySelectorAll("[data-claim]"), function(b){ b.addEventListener("click", function(){ answer(b.getAttribute("data-claim")); }); });
  });
}
function signedIn(s){
  setSess(s);
  meta = {}; put(META, null);
  var st = K.state(); if (st.wiped){ delete st.wiped; try{ localStorage.setItem("klaarStateV1", JSON.stringify(st)); }catch(e){} }
  return sync();
}

/* ---------------- screens ---------------- */
function nice(e){
  var c = String((e && (e.code || e.message)) || "");
  if ((e && e.name === "AbortError") || e instanceof TypeError || /Failed to fetch|NetworkError|Load failed/i.test(c)) return "No connection. Try again when you are online.";
  if (/email_address_not_authorized/i.test(c)) return "Klaar cannot send email to this address yet. Your progress is safe on this phone.";
  if (/same_password/i.test(c)) return "That is your old password. Pick a new one, or go back and sign in with it.";
  if (/user_already_exists|already registered/i.test(c)) return "That email already has an account. Sign in instead.";
  if (/invalid_credentials|invalid login/i.test(c)) return "Wrong email or password.";
  if (/weak_password|at least/i.test(c)) return "Use a password of at least 8 characters.";
  if (/email_address_invalid|validation_failed|invalid.*email/i.test(c)) return "Check the email address.";
  if (/rate_limit|429/i.test(c)) return "Too many tries. Wait a minute and try again.";
  if (/no_session|email_not_confirmed|signup_disabled|provider_disabled/i.test(c)) return "Accounts are not open yet. Your progress is safe on this phone.";
  return "Something went wrong. Try again in a moment.";
}
var afterSheet = null;
/* the passwords tried first by anyone guessing. The server's own rules are what really count: see docs/SECURITY.md */
function weak(pw){ return /^(.)\1+$/.test(pw) || /^(12345678|123456789|1234567890|password|password1|password123|qwertyui|qwerty123|iloveyou|welcome1|welkom01|wachtwoord|abc12345|11223344|klaar123|klaarklaar)$/i.test(pw); }
function openForm(mode, done){
  afterSheet = done || null;
  var signup = mode !== "in";
  K.sheet('<div class="acct">' +
    '<h2>' + (signup ? "Save your progress" : "Sign in") + '</h2>' +
    '<p>' + (signup ? "A free account keeps your progress safe and brings it to any phone you sign in on. You can keep using Klaar without one." : "Sign in to bring back the progress saved to your account. It joins what is on this phone, nothing is lost.") + '</p>' +
    '<form class="acct-form" novalidate>' +
      '<label class="acct-l" for="acct-email">Email</label><input class="inp" id="acct-email" type="email" autocomplete="email" inputmode="email" autocapitalize="off" spellcheck="false" required>' +
      '<label class="acct-l" for="acct-pw">Password</label><input class="inp" id="acct-pw" type="password" autocomplete="' + (signup ? "new-password" : "current-password") + '" minlength="8" required>' +
      (signup ? '<p class="acct-hint">At least 8 characters.</p>' : '<button type="button" class="link acct-forgot" data-act="acct-forgot">Forgot your password?</button>') +
      '<p class="acct-err" id="acct-err" role="alert"></p>' +
      '<button class="btn pop" type="submit" id="acct-go">' + (signup ? "Create account" : "Sign in") + '</button>' +
    '</form>' +
    '<button class="link acct-swap" data-act="acct-swap">' + (signup ? "I already have an account" : "New here? Create an account") + '</button>' +
    (signup ? '<p class="acct-small">By creating an account you agree to the <a href="terms/" target="_blank" rel="noopener">terms</a>. See what is stored on the <a href="privacy/" target="_blank" rel="noopener">privacy page</a>.</p>' : "") +
    '<button class="link acct-later" data-act="acct-later">Not now</button>' +
  '</div>', true);
  var root = document.getElementById("overlay-root"), f = root.querySelector(".acct-form"), err = root.querySelector("#acct-err"), go = root.querySelector("#acct-go");
  var cancel = function(){ var d = afterSheet; afterSheet = null; if (d) setTimeout(function(){ d(false); }, 260); };
  root.querySelector("#ov").addEventListener("click", function(e){ if (e.target.id === "ov") cancel(); });
  var esc1 = function(e){ if (e.key === "Escape"){ document.removeEventListener("keydown", esc1); cancel(); } };
  document.addEventListener("keydown", esc1);
  root.querySelector('[data-act="acct-swap"]').addEventListener("click", function(){ openForm(signup ? "in" : "up", afterSheet); });
  root.querySelector('[data-act="acct-later"]').addEventListener("click", function(){ var d = afterSheet; afterSheet = null; K.closeSheet(); if (d) d(false); });
  var fg = root.querySelector('[data-act="acct-forgot"]'); if (fg) fg.addEventListener("click", function(){ openForgot(root.querySelector("#acct-email").value.trim()); });
  f.addEventListener("submit", function(e){
    e.preventDefault();
    var email = root.querySelector("#acct-email").value.trim(), pw = root.querySelector("#acct-pw").value;
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){ err.textContent = "Check the email address."; return; }
    if (pw.length < 8){ err.textContent = "Use a password of at least 8 characters."; return; }
    if (signup && weak(pw)){ err.textContent = "That password is too easy to guess. Pick another one."; return; }
    err.textContent = ""; go.disabled = true; go.textContent = signup ? "Creating your account" : "Signing in";
    var here = location.origin + location.pathname;
    var p = signup ? Backend.signUp(email, pw, here).catch(function(e){ if (/user_already_exists/i.test(String(e && e.code))) return Backend.signIn(email, pw); throw e; }) : Backend.signIn(email, pw);
    p.then(function(s){
      if (!s){ openCheckEmail(email); return "stop"; }
      return claim(s).then(function(yes){
        if (!yes){ Backend.signOut(s); var d = afterSheet; afterSheet = null; if (d) d(false); return "stop"; }
        return signedIn(s);
      });
    }).then(function(ok){
      if (ok === "stop") return;
      var d = afterSheet; afterSheet = null;
      K.closeSheet();
      K.toast(ok ? (signup ? "Account made. Your progress is saved." : "Signed in. Your progress is back.") : "Signed in. Your progress will be saved when you are online.");
      refresh();
      if (d) d(true);
    }).catch(function(e){
      if (/email_not_confirmed/i.test(String(e && e.code))){ openCheckEmail(email); return; }
      err.textContent = nice(e); go.disabled = false; go.textContent = signup ? "Create account" : "Sign in";
      if (signup && /user_already_exists|invalid_credentials/i.test(String(e && e.code))) err.textContent = "That email already has an account with another password. Sign in instead.";
    });
  });
}
/* waiting for the link that confirms a new account: never a dead end */
function openCheckEmail(email){
  K.sheet('<div class="acct"><h2>Check your email</h2>' +
    '<p>We sent a link to <b translate="no">' + esc(email) + '</b>. Open it to finish your account. Your progress is safe on this phone meanwhile.</p>' +
    '<p class="acct-hint">Nothing there? Look in your spam folder, check the address, or send it again.</p>' +
    '<p class="acct-err" id="acct-err" role="status"></p>' +
    '<button class="btn pop" data-act="acct-resend" style="width:100%">Send it again</button>' +
    '<button class="link acct-swap" data-act="acct-back">Use another address</button>' +
    '<button class="link acct-later" data-act="acct-later">Close</button></div>', true);
  var root = document.getElementById("overlay-root"), msg = root.querySelector("#acct-err"), again = root.querySelector('[data-act="acct-resend"]');
  var end = function(){ var d = afterSheet; afterSheet = null; if (d) setTimeout(function(){ d(false); }, 260); };
  root.querySelector("#ov").addEventListener("click", function(e){ if (e.target.id === "ov") end(); });
  root.querySelector('[data-act="acct-later"]').addEventListener("click", function(){ K.closeSheet(); end(); });
  root.querySelector('[data-act="acct-back"]').addEventListener("click", function(){ openForm("up", afterSheet); });
  again.addEventListener("click", function(){
    again.disabled = true; msg.textContent = "";
    Backend.resendConfirm(email, location.origin + location.pathname).then(function(){ msg.textContent = "Sent. It can take a few minutes."; }, function(e){ msg.textContent = nice(e); again.disabled = false; });
  });
}
/* ---------------- forgotten password ---------------- */
/* ask for the email, send the link */
function openForgot(email){
  K.sheet('<div class="acct">' +
    '<h2>Reset your password</h2>' +
    '<p>Type the email of your account. We send a link to choose a new password.</p>' +
    '<form class="acct-form" novalidate>' +
      '<label class="acct-l" for="acct-email">Email</label><input class="inp" id="acct-email" type="email" autocomplete="email" inputmode="email" autocapitalize="off" spellcheck="false" required>' +
      '<p class="acct-err" id="acct-err" role="alert"></p>' +
      '<button class="btn pop" type="submit" id="acct-go">Send the link</button>' +
    '</form>' +
    '<p class="acct-small" id="acct-done" role="status"></p>' +
    '<button class="link acct-swap" data-act="acct-back">Back to sign in</button>' +
  '</div>', true);
  var root = document.getElementById("overlay-root"), f = root.querySelector(".acct-form"), inp = root.querySelector("#acct-email"), err = root.querySelector("#acct-err"), go = root.querySelector("#acct-go");
  inp.value = email || "";
  var cancel = function(){ var d = afterSheet; afterSheet = null; if (d) setTimeout(function(){ d(false); }, 260); };
  root.querySelector("#ov").addEventListener("click", function(e){ if (e.target.id === "ov") cancel(); });
  root.querySelector('[data-act="acct-back"]').addEventListener("click", function(){ openForm("in", afterSheet); });
  f.addEventListener("submit", function(e){
    e.preventDefault();
    var v = inp.value.trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)){ err.textContent = "Check the email address."; return; }
    err.textContent = ""; go.disabled = true; go.textContent = "Sending";
    Backend.recover(v, location.origin + location.pathname).then(function(){
      go.textContent = "Sent";
      root.querySelector("#acct-done").textContent = "If that email has an account, a link is on its way. It works once, for one hour. Check your spam folder too.";
    }).catch(function(e){ err.textContent = nice(e); go.disabled = false; go.textContent = "Send the link"; });
  });
}
/* back from the link in the email. The token is kept for this tab only, and nothing is signed in until a new password
   is chosen on a screen that names the account, so a link from someone else cannot quietly sign this phone into theirs. */
var RECOVER = "klaarRecover";
function readRecovery(){
  var h = String(location.hash || "").slice(1), q = {};
  if (/(^|&)(type=recovery|type=signup|error_code=)/.test(h)){
    h.split("&").forEach(function(p){ var i = p.indexOf("="); if (i > 0) try{ q[p.slice(0, i)] = decodeURIComponent(p.slice(i + 1).replace(/\+/g, " ")); }catch(e){} });
    try{ history.replaceState(null, "", location.pathname + location.search); }catch(e){}
    var got = q.access_token && q.refresh_token ? {access_token: q.access_token, refresh_token: q.refresh_token, expires_in: q.expires_in, type: q.type} : {bad: true};
    try{ sessionStorage.setItem(RECOVER, JSON.stringify(got)); }catch(e){}
    return got;
  }
  try{ return JSON.parse(sessionStorage.getItem(RECOVER) || "null"); }catch(e){ return null; }
}
/* setup waits while the reset screen is up; it opens afterwards if this phone and the account have none */
function recoveryDone(){
  try{ sessionStorage.removeItem(RECOVER); sessionStorage.removeItem("klaarSetupLater"); }catch(e){}
  setTimeout(function(){ if (window.KLAAR_SETUP && KLAAR_SETUP.needed()) KLAAR_SETUP.open(false); }, 260);
}
function openRecovery(got){
  var confirming = got.type === "signup";
  K.sheet('<div class="acct" id="acct-rec"><h2>' + (confirming ? "Finish your account" : "Choose a new password") + '</h2><p id="acct-who" role="status">Checking your link.</p></div>', true);
  var root = document.getElementById("overlay-root");
  var closeBtn = function(label){
    var b = document.createElement("button"); b.className = "link acct-later"; b.textContent = label;
    b.addEventListener("click", function(){ K.closeSheet(); recoveryDone(); });
    root.querySelector("#acct-rec").appendChild(b);
  };
  root.querySelector("#ov").addEventListener("click", function(e){ if (e.target.id === "ov") recoveryDone(); });
  var onEsc = function(e){ if (e.key === "Escape"){ document.removeEventListener("keydown", onEsc); recoveryDone(); } };
  document.addEventListener("keydown", onEsc);
  var expired = function(){
    var w = root.querySelector("#acct-who"); if (!w) return;
    w.textContent = "This link has expired or was already used. Ask for a new one from your profile: I already have an account, then Forgot your password.";
    closeBtn("Close");
  };
  if (got.bad){ expired(); return; }
  Backend.whoIs(got.access_token).then(function(u){
    var box = root.querySelector("#acct-rec"); if (!box) return;
    if (confirming){
      box.innerHTML = '<h2>Your email is confirmed</h2><p>Sign in on this phone as <b translate="no">' + esc(u.email) + '</b>?</p><button class="btn pop" data-act="acct-confirm" style="width:100%">Sign in</button>';
      closeBtn("Not now");
      box.querySelector('[data-act="acct-confirm"]').addEventListener("click", function(){
        var sn = {access: got.access_token, refresh: got.refresh_token, uid: u.id, email: u.email, exp: Date.now() + (Number(got.expires_in) || 3600) * 1000};
        try{ sessionStorage.removeItem(RECOVER); }catch(e){}
        if (sess && sess.uid !== sn.uid) setSess(null);
        claim(sn).then(function(yes){
          if (!yes){ Backend.signOut(sn); recoveryDone(); return; }
          return signedIn(sn).then(function(){ K.closeSheet(); recoveryDone(); refresh(); K.toast("Signed in. If Klaar is on your home screen, open it there and sign in."); });
        });
      });
      return;
    }
    box.innerHTML = '<h2>Choose a new password</h2><p>For the account <b translate="no">' + esc(u.email) + '</b>.</p>' +
      (sess && sess.uid !== u.id ? '<p class="acct-err">This phone is signed in as <b translate="no">' + esc(sess.email) + '</b>. This link is for another account. If you did not ask for it, tap Not now.</p>' : "") +
      '<form class="acct-form" novalidate>' +
        '<input type="email" autocomplete="username" value="' + esc(u.email) + '" hidden>' +
        '<label class="acct-l" for="acct-pw">New password</label><input class="inp" id="acct-pw" type="password" autocomplete="new-password" minlength="8" required>' +
        '<p class="acct-hint">At least 8 characters.</p>' +
        '<p class="acct-err" id="acct-err" role="alert"></p>' +
        '<button class="btn pop" type="submit" id="acct-go">Save new password</button>' +
      '</form>';
    closeBtn("Not now");
    var f = box.querySelector("form"), err = box.querySelector("#acct-err"), go = box.querySelector("#acct-go");
    var sn = {access: got.access_token, refresh: got.refresh_token, uid: u.id, email: u.email, exp: Date.now() + (Number(got.expires_in) || 3600) * 1000};
    f.addEventListener("submit", function(e){
      e.preventDefault();
      var pw = box.querySelector("#acct-pw").value;
      if (pw.length < 8){ err.textContent = "Use a password of at least 8 characters."; return; }
      if (weak(pw)){ err.textContent = "That password is too easy to guess. Pick another one."; return; }
      err.textContent = ""; go.disabled = true; go.textContent = "Saving";
      Backend.setPassword(sn, pw).then(function(){
        try{ sessionStorage.removeItem(RECOVER); }catch(e){}
        if (sess && sess.uid !== sn.uid) setSess(null);
        return claim(sn).then(function(yes){
          if (!yes){ Backend.signOut(sn); return; }
          return signedIn(sn).then(function(){ refresh(); });
        });
      }).then(function(){
        if (!sess || sess.uid !== sn.uid){ recoveryDone(); K.toast("New password saved. Sign in with it from your profile."); return; }
        K.sheet('<div class="acct" id="acct-rec"></div>', true);
        box = root.querySelector("#acct-rec");
        root.querySelector("#ov").addEventListener("click", function(e){ if (e.target.id === "ov") recoveryDone(); });
        box.innerHTML = '<h2 tabindex="-1">New password saved</h2><p>You are signed in here. If Klaar is on your home screen, open it there and sign in with the new password.</p>';
        closeBtn("Done");
      }).catch(function(e){ err.textContent = nice(e); go.disabled = false; go.textContent = "Save new password"; });
    });
  }, function(e){
    if (e && (e.status === 401 || e.status === 403)) return expired();
    var w = root.querySelector("#acct-who"); if (!w) return;
    w.textContent = nice(e);
    var again = document.createElement("button"); again.className = "btn pop"; again.style.width = "100%"; again.textContent = "Try again";
    again.addEventListener("click", function(){ openRecovery(got); });
    w.parentNode.appendChild(again);
  });
}
function when(t){
  if (!t) return "";
  var m = Math.round((Date.now() - t) / 60000);
  return m < 1 ? "just now" : m < 60 ? m + " min ago" : m < 1440 ? Math.round(m / 60) + " h ago" : new Date(t).toLocaleDateString("en-GB", {day: "numeric", month: "short"});
}
/* the "Your account" part of the profile */
function profileHtml(){ return on ? '<div id="acct-wrap">' + accountInner() + '</div>' : ""; }
function accountInner(){
  if (!sess) return '<div class="label">Your account</div><div class="ai-box" id="acct-box">' + (meta.gone ? "<p><b>You were signed out.</b> Sign in again to keep saving.</p>" : "") + '<p>Your progress is saved on this phone only.</p><button class="btn ghost" data-act="acct-open" style="width:100%">Save your progress</button><button class="link acct-swap" data-act="acct-in">I already have an account</button></div>';
  var st = meta.err && meta.err > (meta.at || 0) ? (meta.refused ? "Your account did not accept the last save. Save a backup file under More." : "Not saved yet. Klaar tries again when you are online.") : meta.at ? "Last saved " + when(meta.at) + "." : "Saving soon.";
  return '<div class="label">Your account</div><div class="ai-box" id="acct-box"><p>Signed in as <b>' + esc(sess.email || "your account") + '</b></p><p class="note acct-st" id="acct-st">' + esc(st) + '</p>' +
    '<div class="pair"><button class="btn ghost" data-act="acct-out">Sign out</button><button class="btn ghost danger" data-act="acct-del">Delete account</button></div></div>';
}
function wire(v){
  if (!on || !v) return;
  var b = v.querySelector('[data-act="acct-open"]'); if (b) b.addEventListener("click", function(){ openForm("up"); });
  var i = v.querySelector('[data-act="acct-in"]'); if (i) i.addEventListener("click", function(){ openForm("in"); });
  var o = v.querySelector('[data-act="acct-out"]'); if (o) o.addEventListener("click", function(){
    openSignOut();
  });
  var d = v.querySelector('[data-act="acct-del"]'); if (d) d.addEventListener("click", function(){
    if (!d.getAttribute("data-sure")){ d.setAttribute("data-sure", "1"); d.textContent = "Tap again to delete"; return; }
    d.disabled = true; d.textContent = "Deleting";
    Backend.fresh(sess, setSess).then(function(sn){ return Backend.deleteMe(sn); }).then(function(){
      setSess(null); meta = {}; put(META, null); K.toast("Account deleted. Your progress stays on this phone."); refresh();
    }, function(e){ d.disabled = false; d.removeAttribute("data-sure"); d.textContent = "Delete account"; K.toast(nice(e)); });
  });
}
function openSignOut(){
  K.sheet('<div class="acct" id="acct-out"><h2>Sign out</h2><p>Your account keeps your progress. Is this your own phone?</p>' +
    '<button class="btn pop" data-out="keep" style="width:100%">Sign out, keep progress here</button>' +
    '<button class="btn ghost" data-out="clear" style="width:100%;margin-top:10px">Sign out and remove it from this phone</button>' +
    '<p class="acct-err" id="acct-err" role="alert"></p><button class="link acct-later" data-out="no">Cancel</button></div>', true);
  var root = document.getElementById("overlay-root"), all = root.querySelectorAll("[data-out]");
  Array.prototype.forEach.call(all, function(b){ b.addEventListener("click", function(){
    var how = b.getAttribute("data-out");
    if (how === "no") return K.closeSheet();
    Array.prototype.forEach.call(all, function(x){ x.disabled = true; });
    (online() ? sync() : Promise.resolve(false)).then(function(saved){
      if (how === "clear" && !saved){
        Array.prototype.forEach.call(all, function(x){ x.disabled = false; });
        root.querySelector("#acct-err").textContent = "Your latest progress could not be saved to your account, so nothing was removed. Try again when you are online.";
        return;
      }
      if (sess) Backend.signOut(sess);
      setSess(null); meta = {}; put(META, null); K.closeSheet();
      if (how === "clear"){ put(OWNER, null); put(STASH, null); dropCopies(); K.replace(null); }
      K.toast(how === "clear" ? "Signed out and removed from this phone." : "Signed out. Your progress stays on this phone.");
      refresh();
    });
  }); });
}
function refresh(){
  var w = document.getElementById("acct-wrap");
  if (!w) return;
  w.innerHTML = accountInner(); wire(w);
}
/* one gentle nudge, once, after real progress */
function nudgeHtml(){
  if (!on || sess || get(NUDGE) || !K.hasProgress || K.hasProgress() < 30) return "";
  put(NUDGE, Date.now());
  return '<button class="link acct-nudge" data-act="acct-nudge">Save your progress to a free account, so a new phone does not start from zero</button>';
}
function wireNudge(v){ var n = v && v.querySelector('[data-act="acct-nudge"]'); if (n) n.addEventListener("click", function(){ openForm("up"); }); }

/* setup's "I already have an account": sign in first, then skip setup if the account already has it */
function signInFirst(done){ openForm("in", done); }

/* "Delete everything on this phone": sign out here and write nothing more */
function forget(){ clearTimeout(timer); if (sess) Backend.signOut(sess); sess = null; on = false; }
window.KLAAR_SYNC = {forget: forget, on: function(){ return on; }, signedIn: function(){ return !!sess; }, dirty: dirty, sync: sync, profileHtml: profileHtml, wire: wire, nudgeHtml: nudgeHtml, wireNudge: wireNudge, signInFirst: signInFirst, open: openForm};
if (!on) return;

var got = readRecovery();
if (got){
  try{ sessionStorage.setItem("klaarSetupLater", "1"); }catch(e){}
  openRecovery(got);
}

/* Another tab of this browser changed the sign-in. Take its newer tokens (using an old one again ends the session).
   If it signed out or switched account, start over, or this tab would write the old progress back and on to that account. */
window.addEventListener("storage", function(e){
  if (!sess || (e.key !== AUTH && e.key !== null)) return;
  var s = get(AUTH);
  if (s && s.uid === sess.uid){ sess = s; return; }
  sess = null; clearTimeout(timer); location.reload();
});
window.addEventListener("online", function(){ if (sess) later(2000); });
document.addEventListener("visibilitychange", function(){
  if (!sess) return;
  if (document.hidden){ if (timer) sync(); }   /* best effort; opening the app again always syncs */
  else if (!meta.at || Date.now() - meta.at > 120000) later(1500);
});
if (sess) later(1500);
})();
