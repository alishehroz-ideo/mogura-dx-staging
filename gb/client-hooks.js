// GameBull hooks into the client's page (もぐらたたきDX, source/game.js: ONE classic script). This classic script is put right
// AFTER their game.js at build time, so their files stay exactly as delivered: their top-level functions (start, rollStage,
// beginRound, setupAdventure, hit, add, extra, finish) are globals that this file can wrap (their own calls go through the global
// name, so they reach the wrappers), and their top-level `let`s (score, end, warningAt, scene, sound, audio, playing, ending,
// preparing, adventure, combo, hits, bombs, maxCombo, schedule) are shared with every classic script. The GameBull shell
// (main.tsx, a module) only talks to window.MDClient below.
//
// A GameBull run (tournament / Score Challenge / solo / room), the client's design kept:
//  - their own start(): their stage draw, their 3, 2, 1, GO! with the stage name, then their 30 s round (a challenge time limit
//    under 30 s moves their one `end`, and their last-5-s `warningAt` with it);
//  - fairness: with a GameBull seed, their own Math.random draws that decide the run (the stage in rollStage, the hole schedule in
//    beginRound's waves, the event and the thief's holes in setupAdventure) come from the seed, so every player of a tournament or
//    challenge gets the same stage, schedule and event; their effects (stars, the bomb's noise, the mounds' direction) stay random.
//    A fingerprint of the run is logged every time;
//  - their holes, points, combo, grades, thief, event, 先読み, their +500 at the end and every effect are theirs;
//  - their run end is their own finish() (their +500, their top 5, their achievements): the score is read after it and handed to the
//    shell; their result screen (#shade: rank title, radar chart, name box, ランキング) never shows: the GameBull board replaces it;
//  - board rows: every add() of theirs and their +500 are tallied by source, and the rows must add up to their total exactly
//    (`score check ok` every run);
//  - Score Challenge: when their score reaches the target, their clock ends (their own end, at once): nothing scores after it.
(function () {
  "use strict";
  var hooks = { onEnd: null, onGo: null };   // set by the shell: onEnd(facts), onGo() (their GO: the clock runs)
  var log = function (m) { console.log("[MD-GB] " + m); };
  var el = function (id) { return document.getElementById(id); };
  var root = document.documentElement;

  // ---- the run ----
  var run = null;       // the current GameBull run (null under the lobby)
  var locked = true;    // no scoring: under the lobby, and after the end
  var RUN_MS = 30000;   // their 30 s (beginRound: end = now + 30000)
  var GRADES = ["GOOD", "GREAT", "PERFECT"];
  var STAGE_NAMES = stages.map(function (s) { return s[0]; });

  function newTally() {
    return { mole: { n: 0, pts: 0 }, gold: { n: 0, pts: 0 }, helmet: { n: 0, pts: 0 },
      speed: { n: 0, pts: 0, perfect: 0, great: 0 }, combo: { pts: 0 }, bomb: { n: 0, pts: 0 },
      thief: { stolen: 0, caught: 0, pts: 0 }, event: { n: 0, pts: 0 }, predict: { n: 0, pts: 0 }, bonus: { pts: 0 }, other: { n: 0, pts: 0 } };
  }

  // ---- seeding: their own draws, from the GameBull seed, only while their run-deciding code runs ----
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  var seeded = null, draws = 0;
  function withSeed(fn, self, args) {
    if (!seeded) return fn.apply(self, args);
    var own = Math.random;
    Math.random = function () { draws++; return seeded(); };
    try { return fn.apply(self, args); } finally { Math.random = own; }
  }
  // Their stage draw excludes the stage they saw last (scene, from their mogura-stage save), which differs per player: in a seeded
  // run the draw is made over all 7 stages, so the seed alone decides it. Their save is still written by their code.
  var clientRollStage = rollStage;
  rollStage = function () {
    if (run && seeded) scene = -1;
    var r = withSeed(clientRollStage, this, arguments);
    if (run) run.stage = scene;
    return r;
  };
  var clientBeginRound = beginRound;
  beginRound = function () {
    if (!run) return clientBeginRound.apply(this, arguments);
    var r = withSeed(clientBeginRound, this, arguments);
    fingerprint();
    log("GO: their round runs, " + (end - run.t0) / 1000 + " s on their clock" + (run.target ? ", challenge target " + run.target : "") +
      "; sound " + (sound ? "on" : "off") + ".");
    if (hooks.onGo) hooks.onGo();
    return r;
  };
  // setupAdventure is the last thing their beginRound does before its first frame(): the run length is applied here, after their
  // schedule and event are made with their own 30 s end (so the seed decides the same run whatever the limit), and before the
  // first frame draws their clock.
  var clientSetupAdventure = setupAdventure;
  setupAdventure = function () {
    var r = clientSetupAdventure.apply(this, arguments);
    if (run) {
      run.t0 = end - RUN_MS;
      if (run.limitMs < RUN_MS) { end = run.t0 + run.limitMs; warningAt = end - 5000; }
    }
    return r;
  };

  function hash(s) { var h = 2166136261 >>> 0; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return ("0000000" + h.toString(16)).slice(-8); }
  function fingerprint() {
    var t0 = run.t0, a = adventure;
    var rel = function (t) { return Math.round(t - t0); };
    var parts = schedule.map(function (e) { return holes.indexOf(e.h) + ":" + e.t + ":" + rel(e.at) + ":" + rel(e.until) + (e.special ? "s" : "") + (e.burrow ? "b" : ""); });
    var s = run.stage + "|" + a.kind + "|" + rel(a.at) + "|" + parts.join(",");
    run.fp = hash(s);
    var n = function (t) { return schedule.filter(function (e) { return e.t === t; }).length; };
    log("Run fingerprint " + run.fp + " (" + (seeded ? "seed " + run.seed + ", " + draws + " seeded draws" : "no seed: their own random run") +
      "): stage " + run.stage + " " + STAGE_NAMES[run.stage] + ", event " + events[a.kind] + " at " + (rel(a.at) / 1000).toFixed(2) + " s, " +
      schedule.length + " appearances (もぐら " + n(0) + ", 金もぐら " + n(1) + ", 爆弾 " + n(2) + ", ヘルメット " + n(3) + ", 泥棒 " + n(5) +
      "), thief holes " + a.moves.map(function (m) { return holes.indexOf(m.h) + 1; }).join("-") + ", 先読み " + a.tracks.length + ".");
  }

  // ---- scoring: every add() of theirs, by source ----
  var hitCtx = null;      // the hole being hit (their hit()), so add() knows what scored
  var lastExtra = null;   // their extra(h) for the hit being scored: 先読み and the event bonus, measured from their own counters
  var clientHit = hit;
  hit = function (h, e) {
    if (locked) return;                    // under the lobby and after the end (their own check also refuses after `end`)
    hitCtx = { t: h.t };
    try { return clientHit.apply(this, arguments); } finally { hitCtx = null; lastExtra = null; }
  };
  var clientExtra = extra;
  extra = function (h) {
    var a = adventure, p0 = a.predict, b0 = a.bonus;
    var r = clientExtra.apply(this, arguments);
    lastExtra = { predict: (a.predict - p0) * 50, event: a.bonus - b0, total: r };
    return r;
  };
  var clientAdd = add;
  add = function (p, where, quick) {
    var m = mult(combo);
    var r = clientAdd.apply(this, arguments);
    if (run && run.live) {
      tally(p, quick, m);
      if (run.target > 0 && !run.targetAt && score >= run.target && playing) {
        run.targetAt = performance.now();
        end = run.targetAt;               // their clock ends now: their next frame runs their own finish(); a tap after this is refused
        log("Challenge target " + run.target + " reached at " + score + ": their clock ends now (their finish() on the next frame).");
      }
    }
    return r;
  };
  function tally(p, quick, m) {
    var T = run.tally;
    if (hitCtx && quick) {
      var t = hitCtx.t, g = GRADES.indexOf(quick), base = points[t], x = lastExtra || { predict: 0, event: 0, total: 0 };
      var kind = t === 0 ? "mole" : t === 1 ? "gold" : t === 3 ? "helmet" : null;
      lastExtra = null;
      if (!kind || g < 0 || (base + g * 10) * m + x.total !== p) {
        T.other.n++; T.other.pts += p;
        log("WARNING: a hit scored " + p + " that does not split as (base + grade) x combo + extra (type " + t + ", " + quick + ", x" + m + ", extra " + x.total + ").");
        return;
      }
      T[kind].n++; T[kind].pts += base;
      if (g > 0) { T.speed.n++; T.speed.pts += g * 10; if (g === 2) T.speed.perfect++; else T.speed.great++; }
      T.combo.pts += (base + g * 10) * (m - 1);
      if (x.predict) { T.predict.n++; T.predict.pts += x.predict; }
      if (x.event) { T.event.n++; T.event.pts += x.event; }
    } else if (hitCtx && hitCtx.t === 5 && p === 700) { T.thief.caught++; T.thief.pts += p; }
    else if (hitCtx && hitCtx.t === 2 && p < 0) { T.bomb.n++; T.bomb.pts += p; }
    else if (!hitCtx && p === -500) { T.thief.stolen++; T.thief.pts += p; }
    else { T.other.n++; T.other.pts += p; log("WARNING: an add(" + p + ") from an unknown source."); }
  }

  // ---- their end: finish() (their +500 bonus is added inside it, not through add()) ----
  var clientFinish = finish;
  finish = function () {
    if (!run || !run.live) return clientFinish.apply(this, arguments);
    var before = score, rule = bombs === 0 && hits >= 20 ? 500 : 0;
    var r = clientFinish.apply(this, arguments);
    run.live = false; locked = true;
    var bonus = score - before;
    run.tally.bonus.pts = bonus;
    if (bonus !== rule) log("WARNING: their finish() added " + bonus + ", their rule says " + rule + ".");
    var f = facts(run.targetAt ? "target" : "time");
    log("Their finish(): " + (f.reason === "target" ? "challenge target" : "time up") + ", score " + f.total + " (" + f.hits + " hits, " + f.bombs + " bombs, max combo " +
      f.maxCombo + ", 完全回避ボーナス " + bonus + "); their top 5 and achievements written by their code; their result screen stays hidden.");
    if (hooks.onEnd) hooks.onEnd(f);
    return r;
  };
  function facts(reason) {
    var T = run.tally;
    return { reason: reason, total: score, hits: hits, bombs: bombs, maxCombo: maxCombo, stage: run.stage, stageName: STAGE_NAMES[run.stage],
      eventKind: adventure ? adventure.kind : -1, eventName: adventure ? events[adventure.kind] : "", fingerprint: run.fp, seed: run.seed,
      tally: JSON.parse(JSON.stringify(T)) };
  }

  // ---- sound ----
  // GameBull mute = their own ♫ button (#sound: their `sound`, beeps and their stage tune together; aria-pressed = sound on). Their
  // game starts with sound on and does not save it; GameBull's default is sound on too, and the player's choice (their button, or
  // the GameBull lobby's) is remembered in MoguraDX_Muted.
  var MUTE_KEY = "MoguraDX_Muted";
  var pref = false, saved = null;             // pref: the player wants sound OFF
  try { saved = localStorage.getItem(MUTE_KEY); } catch (e) { /* private mode */ }
  pref = saved === "1";
  function savePref() { try { localStorage.setItem(MUTE_KEY, pref ? "1" : "0"); } catch (e) { /* private mode */ } }
  var btn = el("sound"), internal = false;
  // Put their switch in the wanted state with their own click handler.
  function setTheirs(wantOn) {
    if (sound === wantOn) return;
    internal = true;
    try { btn.click(); } finally { internal = false; }
  }
  btn.addEventListener("click", function () {
    if (internal) return;
    pref = !sound; savePref();
    log("Their ♫ button: " + (pref ? "muted" : "sound on") + " (remembered).");
  });
  setTheirs(!pref);
  log("Sound " + (pref ? "OFF" : "ON") + (saved === null ? " (default: sound on, as their game, until the player chooses)." : " (the player's choice)."));
  // iPhone / Safari: a Web Audio context only starts inside a tap, and a run that begins after a server call is outside the tap.
  // Their AudioContext (their `audio`, which their start() would create) is created on the player's taps instead (the lobby's Join,
  // the tutorial's プレイ開始, Play Again, their holes) and resumed on every tap (again after an iOS interruption); one silent sample
  // primes it. Their start() keeps it (audio ??= ...). Audio session "playback" (iOS 16.4+): the silent switch does not mute it.
  try { if (navigator.audioSession) { navigator.audioSession.type = "playback"; log("Audio session set to playback."); } } catch (e) { /* n/a */ }
  var primed = false, unlockedLogged = false;
  function unlockTap() {
    try {
      if (!audio) { if (!window.AudioContext) return; audio = new AudioContext(); }
      if (!primed) {
        primed = true;
        var s = audio.createBufferSource(); s.buffer = audio.createBuffer(1, 1, 22050); s.connect(audio.destination); s.start(0);
      }
      if (audio.state !== "running") audio.resume().then(function () { ready(); }, function () {});
      else ready();
    } catch (e) { /* no Web Audio */ }
  }
  function ready() {
    if (unlockedLogged || !audio || audio.state !== "running") return;
    unlockedLogged = true; log("Their audio unlocked by a tap (their AudioContext running).");
  }
  ["touchend", "pointerup", "click", "keydown"].forEach(function (t) { document.addEventListener(t, unlockTap, { capture: true, passive: true }); });

  // ---- their page under the GameBull screens ----
  function closeDialog() { var d = el("collection"); if (d && d.open) d.close(); }   // their 実績帳 <dialog> (top layer, trap W16)
  function park() {
    run = null; locked = true; seeded = null;
    root.classList.add("md-parked");        // gamebull.css: their <main> is not drawn under the lobby
    closeDialog();
  }

  // ---- free spots on their page (page pixels), measured from their own elements ----
  function box(r) { return r ? { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height } : null; }
  function rect(sel) { var e = document.querySelector(sel); if (!e) return null; var r = e.getBoundingClientRect(); return r.width ? r : null; }

  window.MDClient = {
    hooks: hooks,
    park: park,
    // A run = their own start() (their stage draw, their 3, 2, 1, GO!, their round). opts: { limitMs, target, seed }.
    start: function (opts) {
      if (playing || ending || preparing) {     // their own guard: 650 ms after their finish() they refuse a start
        log("Their start() is still closing the last run; starting again in 0.2 s.");
        setTimeout(function () { window.MDClient.start(opts); }, 200);
        return;
      }
      closeDialog();
      root.classList.remove("md-parked");
      var seed = typeof opts.seed === "number" ? opts.seed : null;
      run = { live: true, seed: seed, limitMs: Math.min(RUN_MS, opts.limitMs || RUN_MS), target: opts.target || 0, tally: newTally(), t0: 0, fp: "", stage: -1, targetAt: 0 };
      seeded = seed === null ? null : mulberry32(seed); draws = 0;
      locked = false;
      setTheirs(!pref);
      start();                                  // their start(): stage, countdown (prepareRound), then their beginRound at GO
      // A shorter challenge limit: their clock and time bar show it during their countdown already (their prepareRound wrote 30 and
      // a full bar; their frame() draws both from their moved end from GO on).
      if (run.limitMs < RUN_MS) { el("time").textContent = String(Math.ceil(run.limitMs / 1000)); el("bar").style.transform = "scaleX(" + run.limitMs / RUN_MS + ")"; }
      if (opts.limitMs && opts.limitMs > RUN_MS) log("A " + opts.limitMs / 1000 + " s limit is longer than their 30 s round: their 30 s run (their schedule ends at 30 s).");
      log("Their start(): stage " + scene + " " + STAGE_NAMES[scene] + (seed === null ? " (their own random draw)" : " (from seed " + seed + ")") +
        ", their 3, 2, 1, GO! then " + run.limitMs / 1000 + " s" + (run.target ? ", challenge target " + run.target : "") + "; sound " + (sound ? "on" : "off") + ".");
    },
    score: function () { return typeof score === "number" ? score : 0; },
    preparing: function () { return !!preparing; },
    isRunning: function () { return !!(run && run.live && playing); },
    remainingMs: function () { return run && playing ? Math.max(0, end - performance.now()) : 0; },
    muted: function () { return pref; },
    setMuted: function (v) { pref = !!v; savePref(); setTheirs(!pref); },
    // Their <main>, their ♫ button, their HUD / bar / board / legend, the plain grass strip between their last row of holes and their
    // legend bar, the window.
    spots: function () {
      var m = rect("main"); if (!m) return null;
      var cqw = m.width / 100;
      var snd = rect("#sound"), hud = rect("#hud"), track = rect("#track"), legend = rect("#legend"), board = rect("#board");
      var soil = holes[9] ? holes[9].el.querySelector(".soil") : null, sr = soil ? soil.getBoundingClientRect() : null;
      // Their ♫ and legend bar have ring shadows (style.css: up to 1.5 cqw around, 0.9 cqw more below the ♫).
      var under = snd && hud && track ? { left: Math.max(hud.right + 1.6 * cqw, snd.left - 1.6 * cqw), top: snd.bottom + 2.6 * cqw, right: m.right - 0.6 * cqw, bottom: track.top - 0.8 * cqw } : null;
      var strip = sr && legend ? { left: m.left + 4 * cqw, top: sr.bottom + 0.6 * cqw, right: m.right - 4 * cqw, bottom: legend.top - 1.7 * cqw } : null;
      [under, strip].forEach(function (b) { if (b) { b.width = b.right - b.left; b.height = b.bottom - b.top; } });
      return { game: box(m), sound: box(snd), hud: box(hud), board: box(board), legend: box(legend), underSound: under, strip: strip,
        cqw: cqw, viewW: root.clientWidth, viewH: root.clientHeight };
    },
    // Their lobby legend (their own characters and values: +10 +50 −500 +100), for the challenge tutorial.
    legendHtml: function () { var e = el("introPoints"); return e ? e.innerHTML : ""; },
    // Localhost tests only (gamebull/ui/DevAuto.tsx and the kit): the holes that are up, as their own state says.
    up: function () {
      var now = performance.now();
      return holes.map(function (h, i) { return { i: i, t: h.t, hp: h.hp, up: !!(h.until && h.until > now) }; }).filter(function (x) { return x.up; });
    },
    hole: function (i) { var r = holes[i].el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * 0.55 }; },
    tap: function (i) { hit(holes[i]); },     // their own hit() (the keyboard path of their hole buttons), through the wrapper
  };
  park();
  window.dispatchEvent(new Event("mdclient-ready"));
})();
