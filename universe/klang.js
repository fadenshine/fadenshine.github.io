/* Universum · Raumklang.
   Der Raum klingt aus eigenen Aufnahmen: fünf Klangflächen, jede auf einer leeren Saite der Gitarre (E A D G H).
   Benachbarte Orte vertragen sich so auch im Übergang. Das Fahrtrauschen ist gerechnet.
   Fehlen die Aufnahmen (kein Netz, Doppelklick auf die Datei), spielen wie früher ein paar gerechnete Schwingungen. */
(function (W) {
'use strict';
var T = W.U.klang = { an: true, laut: 0 }, c, aus, o = [], fil, ra, rf, rg, tg, mus, mf, t0 = 0, frisch = 0;
/* n: Länge der Schleife in Bildern zu 48 kHz. Davor liegen 3 s, dahinter 1 s Überhang aus derselben Schleife, damit die Naht nie am Dateirand sitzt.
   db: Pegel gegen die anderen, hell: wie weit die Höhen offen sind (Hz) */
var F = {
  heimat: { saite: 'D', n: 15269888, db: 0, hell: 2400 },   /* Sonnensystem, Saturn */
  flug: { saite: 'A', n: 15826944, db: -1, hell: 1300 },    /* zwischen den Sternen, im Nebel */
  welt: { saite: 'H', n: 15171584, db: 0, hell: 3200 },     /* bei fremden Sternen und Welten */
  land: { saite: 'G', n: 14974976, db: -1, hell: 6000 },    /* unten in der Landschaft */
  loch: { saite: 'E', n: 15564800, db: -1, hell: 620 }      /* beim Schwarzen Loch */
}, VOR = 2.5, WECHSEL = 12, eben = 1, PEGEL = .4, kand = null, seit = 0, aktiv = null, lz = 0, versuche = 0, pause = 0;
Object.keys(F).forEach(function (k) { F[k].lage = 0; F[k].x = 0; F[k].mal = 0; });
function hol(k) { /* laden und auspacken; 24 kHz genügen, über 10 kHz ist nichts drauf, und es spart die Hälfte Speicher */
  var f = F[k]; f.lage = 1; var O = W.OfflineAudioContext || W.webkitOfflineAudioContext;
  Promise.resolve().then(function () { return fetch('klang/' + k + '.m4a'); }).then(function (a) { if (!a.ok) throw Error(a.status); return a.arrayBuffer(); }).then(function (b) { return new Promise(function (ja, nein) { new O(2, 1, 24000).decodeAudioData(b, ja, nein); }); }).then(function (b) {
    if (b.duration < VOR + f.n / 48000) throw Error('zu kurz');
    var s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; s.loopStart = VOR; s.loopEnd = VOR + f.n / 48000; g.gain.value = 0; s.connect(g); g.connect(mf); s.start(0, VOR + (f.mal++ * .382 % 1) * f.n / 48000); f.s = s; f.g = g; f.x = 0; f.lage = 2; f.hoehe = null; versuche = 0;
  }).catch(function () { f.lage = 0; versuche++; pause = c.currentTime + 20; });
}
function weg(f) { try { f.s.stop(); } catch (e) {} f.s.disconnect(); f.g.disconnect(); f.s = f.g = null; f.lage = 0; }
/* zehnmal je Sekunde: welcher Ort klingt, wie weit ist der Übergang */
function raum(t, tempo, farbe, still, ort, tiefe) {
  if (t - lz < .1) return; var dt = Math.min(.25, t - lz), k, f, solo, kraft = 0, l; lz = t;
  if (ort !== kand) { kand = ort; seit = t; }
  if (kand && F[kand] && (!aktiv || t - seit > 1.5)) { f = F[kand]; if (f.lage === 0 && T.an && versuche < 4 && t > pause) hol(kand); if (f.lage === 2) aktiv = kand; }
  /* nahe Licht wandert alles gemeinsam höher, höchstens gut zwei Halbtöne; rote Sterne ziehen eine Spur tiefer, blaue höher */
  var h = Math.pow(2, (tempo > .45 ? 220 * Math.pow(Math.min(1, (tempo - .45) / .55), 1.5) : 0) / 1200 + (farbe ? Math.max(-.02, Math.min(.02, Math.log2(farbe / 5772) * .014)) : 0));
  solo = !Object.keys(F).some(function (k) { return k !== aktiv && F[k].lage === 2; }); /* die allererste blüht schneller auf */
  /* wird ein Übergang vom nächsten überholt, hält eben die Lautheit trotzdem gleich */
  for (k in F) if (F[k].lage === 2) { l = Math.sin(F[k].x * F[k].x * (3 - 2 * F[k].x) * Math.PI / 2); kraft += l * l; } eben += ((solo ? 1 : Math.min(2.5, 1 / Math.sqrt(kraft + 1e-4))) - eben) * Math.min(1, dt / .7);
  for (k in F) { f = F[k]; if (f.lage !== 2) continue; f.x = Math.max(0, Math.min(1, f.x + (k === aktiv ? dt * (solo ? 2.2 : 1) : -dt) / WECHSEL)); if (k !== aktiv && f.x <= 0) { weg(f); continue; }
    var x = f.x * f.x * (3 - 2 * f.x); f.g.gain.setTargetAtTime(Math.sin(x * Math.PI / 2) * Math.pow(10, f.db / 20) * eben, t, .12); if (f.hoehe === null) f.s.playbackRate.value = h; else f.s.playbackRate.setTargetAtTime(h, t, 2.5); f.hoehe = h; }
  /* der gerechnete Klang tritt zurück, sobald die Aufnahmen da sind */
  var rueck = !aktiv && (versuche || t - t0 > 7) ? 1 : 0; tg.gain.setTargetAtTime(rueck * .36, t, 1.2) /* gleich laut wie die Aufnahmen */; T.rueckfall = rueck;
  if (aktiv) mf.frequency.setTargetAtTime(Math.max(110, F[aktiv].hell * (1 + 1.6 * tempo * tempo) * Math.pow(.17, tiefe || 0)), t, tiefe ? .8 : 4);
}
T.lage = function () { var l = {}; for (var k in F) if (F[k].lage) l[k] = F[k].lage === 1 ? 'lädt' : +F[k].x.toFixed(2); return { ort: kand, klingt: aktiv, flaechen: l, rueckfall: T.rueckfall, laeuft: c && c.state }; };
T.start = function () {
  if (c) { if (c.state === 'suspended') c.resume(); return; } var A = W.AudioContext || W.webkitAudioContext; if (!A) return; try { c = new A(); } catch (e) { return; } t0 = c.currentTime; lz = t0 - 1; frisch = performance.now();
  aus = c.createGain(); aus.gain.value = 0; aus.connect(c.destination); fil = c.createBiquadFilter(); fil.type = 'lowpass'; fil.frequency.value = 220; fil.Q.value = .4;
  tg = c.createGain(); tg.gain.value = 0; tg.connect(fil); mus = c.createGain(); mus.gain.value = 0; mus.connect(c.destination); mf = c.createBiquadFilter(); mf.type = 'lowpass'; mf.frequency.value = 900; mf.Q.value = .3; mf.connect(mus);
  /* langer, dunkler Nachhall aus gerechnetem Rauschen */
  var n = c.sampleRate * 5, b = c.createBuffer(2, n, c.sampleRate), i, k; for (k = 0; k < 2; k++) { var d = b.getChannelData(k), l = 0; for (i = 0; i < n; i++) { l += ((Math.random() * 2 - 1) - l) * .12; d[i] = l * Math.pow(1 - i / n, 2.6); } } var h = c.createConvolver(); h.buffer = b; var hg = c.createGain(); hg.gain.value = .8; fil.connect(aus); fil.connect(h); h.connect(hg); hg.connect(aus);
  [[41.2, .5, 'sine', .031], [61.8, .30, 'sine', .047], [82.5, .16, 'triangle', .023], [123.9, .07, 'sine', .061], [185.2, .035, 'sine', .037]].forEach(function (p) { var s = c.createOscillator(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain(); s.type = p[2]; s.frequency.value = p[0]; g.gain.value = p[1]; l.frequency.value = p[3]; lg.gain.value = p[1] * .5; l.connect(lg); lg.connect(g.gain); s.connect(g); g.connect(tg); s.start(); l.start(); o.push({ s: s, f: p[0] }); });
  var rb = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), q = rb.getChannelData(0), y = 0; for (i = 0; i < q.length; i++) { y += ((Math.random() * 2 - 1) - y) * .03; q[i] = y * 2.4; } for (i = 0; i < 4000; i++) q[i] = q[i] * i / 4000 + q[q.length - 4000 + i] * (1 - i / 4000); ra = c.createBufferSource(); ra.buffer = rb; ra.loop = true; ra.loopEnd = (q.length - 4000) / c.sampleRate; rf = c.createBiquadFilter(); rf.type = 'bandpass'; rf.frequency.value = 160; rf.Q.value = .7; rg = c.createGain(); rg.gain.value = 0; ra.connect(rf); rf.connect(rg); rg.connect(fil); ra.start();
};
/* tempo 0..1, farbe Temperatur des nahen Sterns, still 0..1, ort Name aus F, tiefe 0..1 im Fall ins Loch */
T.halte = function (tempo, farbe, still, ort, tiefe) {
  if (!c || c.state !== 'running') return; var t = c.currentTime, z = T.an ? .20 * (1 - still) : 0, st = Math.pow(2, tempo * .58 + (farbe ? Math.max(-.12, Math.min(.16, Math.log2(farbe / 5772) * .09)) : 0));
  var tau = still > .5 ? .06 : T.an ? .8 : .15; raum(t, tempo, farbe, still, ort, tiefe); aus.gain.setTargetAtTime(z, t, tau); mus.gain.setTargetAtTime(T.an ? PEGEL * (1 - still) : 0, t, tau); o.forEach(function (p, i) { p.s.frequency.setTargetAtTime(p.f * (1 + (st - 1) * (1 + i * .015)), t, 1.2); }); fil.frequency.setTargetAtTime(170 + 900 * tempo * tempo, t, .8); rg.gain.setTargetAtTime(.05 + .5 * tempo * tempo, t, .9); rf.frequency.setTargetAtTime(120 + 420 * tempo, t, .9);
};
/* ist M die allererste Taste, soll der Klang angehen und nicht gleich wieder aus */
T.schalte = function () { if (T.an && performance.now() - frisch < 400) return true; T.an = !T.an; return T.an; };
})(window);
