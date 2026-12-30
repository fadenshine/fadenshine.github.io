/* Universum · Ablauf: Flug, Uhren, Kamera, Aufbruch, Vorführung, Speichern. */
(function (W) {
'use strict';
var U = W.U, K = U.kern, V = K.V, Q = K.Q, S = U.sterne, Y = U.systeme, B = U.bild, E = U.eingabe, A = U.anzeige, T = U.klang, N = U.landung, O = U.wunder, P = U.spiel = {}, $ = function (i) { return document.getElementById(i); };
var arg = new URLSearchParams(location.search), Z = P.Z = { w: 0, v: 0, vw: 0, wunsch: 0, bord: 0, heim: 0, raff: 1 / K.JAHR, modus: 'frei', q: [0, 0, 0, 1], e: [0, 0, -1], blickX: 0, blickY: 0, versuch: false, zeit: 0, bel: 1, belW: 1, schwarz: 1, fov: 60 * Math.PI / 180, dreh: [0, 0, 0], om: [0, 0, 0], gl: [0, 0], mz: [0, 0], lenk: { x: 0, y: 0, r: 0, zieht: false }, eile: 1 };
var SP = 'universum.v1', sp = { namen: {}, log: [], stand: null };
P.sp = sp;
function lade() { try { var x = JSON.parse(localStorage.getItem(SP + '.' + S.zahl) || 'null'); if (x && x.namen && Array.isArray(x.log)) { sp.namen = x.namen; sp.log = x.log; sp.stand = x.stand; } } catch (e) {} }
function sichere() { if (Z.film || P.still) return; try { localStorage.setItem(SP + '.' + S.zahl, JSON.stringify(sp)); } catch (e) { if (sp.log.length > 20) { sp.log.slice(20).forEach(function (l) { delete l.bild; }); try { localStorage.setItem(SP + '.' + S.zahl, JSON.stringify(sp)); } catch (x) {} } } }
var ZU = 'sol:2';
/* ---------- Namen ---------- */
P.name = function (s, p) { var k = p ? p.key : s.key; if (sp.namen[k]) return sp.namen[k]; if (p) { if (p.name) return p.name; return P.name(s) + ' ' + (p.mond ? (p.von.nr + 1) + String.fromCharCode(97 + p.nr) : p.nr + 1); } return s.name || S.nummer(s.key); };
/* ---------- Sternsystem in der Nähe ---------- */
var cache = {}; function sysVon(s) { if (!cache[s.key]) { var k = Object.keys(cache); if (k.length > 12) delete cache[k[0]]; cache[s.key] = Y.aus(s); } return cache[s.key]; }
P.sysVon = sysVon;
function setzSys(s) { if (s && (s.nebel || s.galaxie)) s = null; if ((Z.sys && Z.sys.stern.key) === (s && s.key)) return; Z.sys = s ? sysVon(s) : null; S.verstecke(s && !s.echt ? s.key : null); if (Z.sys) orte(); }
function orte() { if (Z.sys) Z.sys.koerper.forEach(function (p) { p.pos = Y.ort(Z.sys, p, zt()); }); }
/* Uhren: nach Millionen Jahren gingen in einer einzigen Zahl die Sekunden verloren. Darum läuft der Rest mit, und die Welten kreisen nach zt(),
   derselben Zeit ohne volle 65.536 Jahre. Davor ist beides gleich. */
var RUND = 65536;
function zt() { if (Z.heim !== Z.hs) { Z.hs = Z.heim; Z.hr = 0; Z.t = Z.heim % RUND; } if (Z.t > RUND && !Z.sys) Z.t %= RUND; return Z.t; }
function ticke(b, h) { zt(); Z.t += h; var x = h + Z.hr, n = Z.heim + x; Z.hr = x - (n - Z.heim); Z.heim = Z.hs = n; if (Z.bord !== Z.bs) Z.br = 0; x = b + Z.br; n = Z.bord + x; Z.br = x - (n - Z.bord); Z.bord = Z.bs = n; }
/* Sterne ringsum merken, damit ihr Abstand in jedem Schritt stimmt und nicht nur alle paar Bilder */
var zaehl = 0, nb = null, kat = null;
function nachbarn() {
  var n = S.naechster(Z.ort), l = [], roh = []; S.jeder(function (x, y, z, d2, T, L, s, nr) { if (d2 < 64) roh.push([s, nr]); }); roh.forEach(function (q) { var s = S.hole(q[0], q[1]); if (s) l.push(s); });
  S.echte.forEach(function (s) { var v = K.weg(Z.ort, s.ort); if (V.dot(v, v) < 64) l.push(s); });
  if (S.echteZahl) { var i, h = K.weg(K.SONNE, Z.ort), x, y, z; if (!kat) { kat = new Float64Array(S.echteZahl * 3); for (i = 0; i < S.echteZahl; i++) kat.set(K.weg(K.SONNE, S.echter(i).ort), i * 3); }
    for (i = 0; i < S.echteZahl; i++) { x = kat[i * 3] - h[0]; y = kat[i * 3 + 1] - h[1]; z = kat[i * 3 + 2] - h[2]; if (x * x + y * y + z * z < 64 && l.indexOf(S.echter(i)) < 0) l.push(S.echter(i)); } }
 if (n.stern && n.d < 8 && !l.some(function (s) { return s.key === n.stern.key; })) l.push(n.stern);
  var lo = O.um(Z.ort).find(function (e) { return e.s.loch; }); if (lo && V.len(K.weg(Z.ort, lo.s.ort)) < 8) l.push(lo.s); nb = { ort: Z.ort, l: l, d: n.d }; zaehl = 0;
}
function naechst() { var b = Infinity, s = null; nb.l.forEach(function (q) { var d = V.len(K.weg(Z.ort, q.ort)); if (d < b) { b = d; s = q; } }); return { d: s ? b : nb.d, s: s }; }
/* unterwegs durch die Weite zählen nur Abflug und Ziel */
function fernAb() { return Z.modus === 'auto' && Z.ziel && Z.ab && Z.ab.d > 1.5 ? { hin: V.len(K.weg(Z.ort, Z.ziel.stern.ort)), her: V.len(K.weg(Z.ab.ort, Z.ort)) } : null; }
function suche(sofort) {
  var f = fernAb(); if (f && f.hin > .25 && f.her > .3) { if (Z.sys) { Z.sys = null; S.verstecke(null); } nb = null; return; }
  if (Z.ziel) { var d = V.len(K.weg(Z.ort, Z.ziel.stern.ort)); if (d < .25 && !Z.ziel.stern.nebel && !Z.ziel.stern.galaxie) { setzSys(Z.ziel.stern); return; } }
  if (Z.sys) { if (V.len(K.weg(Z.ort, Z.sys.stern.ort)) <= .3) return; Z.sys = null; S.verstecke(null); nb = null; }
  if (sofort || !nb || ++zaehl >= 20 || V.len(K.weg(nb.ort, Z.ort)) > 2) nachbarn();
  var n = naechst(); Z.frei = n.d; if (n.s && n.d < .2) setzSys(n.s);
}
/* Ort eines Ziels in Lj relativ zum Schiff */
function zielWeg(z) { if (z.p && Z.sys && Z.sys.stern.key === z.stern.key && Z.sys.koerper.indexOf(z.p) < 0) z.p = Z.sys.koerper.find(function (k) { return k.key === z.p.key; }) || null; var r = K.weg(Z.ort, z.stern.ort); if (z.p) { var q = Z.sys && Z.sys.stern.key === z.stern.key ? z.p.pos : Y.ort(sysVon(z.stern), z.p, zt()); r = V.add(r, V.mal(q, 1 / K.LJ)); } return r; }
/* Aussichtspunkt: schräg zum Licht, etwas über der Ebene */
function aussicht(z) {
  var hs = HL.von(z.stern, z.p); if (hs && hs.szene) return aussichtH(hs, z);
  if (!z.p && wunder(z.stern)) return aussichtW(z);
  var s = sysVon(z.stern); if (!z.p) return { v: V.mal(V.norm(V.mal(zielWeg(z), -1)), 3.1 * s.d.R), R: s.d.R };
  zielWeg(z); var p = z.p, l = V.norm(V.mal(Z.sys === s ? p.pos : Y.ort(s, p, zt()), -1)), ax = Y.achse(s, p);
  if (!z.seite) { var h = K.hash.apply(null, p.key.split(/[.:me]/).map(function (x) { return +x || 0; })); z.seite = h % 2 ? 1 : -1; z.phase = p.ring ? .95 : p.auge ? .5 : p.art === 5 ? 1.75 : [1.0, 1.25, .8][h % 3]; if (p.key === ZU) { z.phase = .75; } }
  var q = V.norm(V.kreuz(l, ax)); if (V.len(V.kreuz(l, ax)) < .05) q = V.quer(l); var d = V.add(V.mal(l, Math.cos(z.phase)), V.mal(q, Math.sin(z.phase) * z.seite)), ob = V.dot(ax, l) > 0 ? 1 : -1; d = V.norm(V.add(d, V.mal(ax, p.ring ? .30 * ob : .12 - V.dot(d, ax) * .4)));
  /* ein Mond zeigt sich vor seiner großen Welt, wenn dort Tag ist */
  if (p.mond && p.von.R > 3 * p.R) { var weg = V.norm(V.sub(Z.sys === s ? p.pos : Y.ort(s, p, zt()), Z.sys === s ? p.von.pos : Y.ort(s, p.von, zt()))); if (V.dot(weg, l) > -.35) { var gr = Math.atan(p.von.R * (p.von.ring ? p.von.ring.a * .6 : 1) / (p.am * p.von.R)); d = V.norm(V.add(V.dreh(weg, ax, (.36 + gr * .75) * z.seite), V.mal(ax, .1))); return { v: V.mal(d, p.R * 3.4), R: p.R }; } }
  return { v: V.mal(d, p.R * (p.ring ? 2.1 + p.ring.a * 1.15 : p.auge ? 3 : 2.75)), R: p.R };
}
/* ---------- Abstand zum Nächsten ---------- */
function naehe() {
  var b = Infinity, k = null, o; if (Z.sys) { var r = V.mal(K.weg(Z.ort, Z.sys.stern.ort), K.LJ); b = V.len(r) - Z.sys.d.R * 1.6; k = { stern: 1, R: Z.sys.d.R, rel: r }; for (var i = 0; i < Z.sys.koerper.length; i++) { o = Z.sys.koerper[i]; var q = V.add(r, o.pos), d = V.len(q) - o.R; if (d < b) { b = d; k = { p: o, R: o.R, rel: q }; } } b = Math.max(b, k.R * .05) / K.LJ; }
  else { var fa = fernAb(); if (fa) Z.frei = Math.min(fa.hin, fa.her + (Z.ab.frei || 0)); else if (nb) Z.frei = naechst().d; b = Math.max(.02, Z.frei || 1); } Z.nah = k; return b;
}
/* ---------- Ziel ---------- */
P.setze = function (s, p) { Z.ziel = s ? { stern: s, p: p || null } : null; };
P.los = function (z) {
  if (Z.modus === 'fall') return;
  if (Z.modus === 'land') { Z.nachher = z || Z.ziel; hinauf(); return; }
  if (z) Z.ziel = z; if (!Z.ziel) { waehle(); if (!Z.ziel) { A.satz('Sieh einen Stern an, dann bringe ich dich hin.', 4); return; } }
  var von = (Z.modus === 'umlauf' || Z.modus === 'land') && Z.kreis ? ZS.tafel(Z.kreis.stern, Z.kreis.p).name : Z.modus === 'start' || (Z.film && Z.film.ziele === 1 && Z.sys && Z.sys.sol) ? 'Saturn' : 'Freier Raum'; delete Z.ziel.seite; Z.ab = { name: von, ort: Z.ort, bord: Z.bord, heim: Z.heim, d: V.len(zielWeg(Z.ziel)) }; Z.modus = 'auto'; Z.rueck = 0; if (Z.blickHalt) blickLos(); A.satz(''); Z.start = 0; Z.vorOrt = false; Z.ab.frei = naehe();
  var reise = Z.wunschFest && Z.wunsch > .1 ? Z.wunsch : K.phys.w(Z.ab.d > .1 ? .99 : .9); Z.wZiel = Z.film && Z.wFilm ? Z.wFilm : reise; if (!Z.film) Z.wunsch = Z.wZiel;
  Z.hinaus = 0;
  T.start();
};
P.preis = function (z) { /* was die Reise beide Uhren kostet */ var d = V.len(zielWeg(z)); if (Z.versuch && d > .5) { var v = Math.max(2, Z.vw || 10); return { d: d, bord: d / v, heim: d / v, v: v }; } var w = Z.wunschFest && Z.wunsch > .1 ? Z.wunsch : K.phys.w(d > .1 ? .99 : .9); return { d: d, bord: d / w, heim: d / K.phys.beta(w) }; };
function waehle(x, y) { /* nächst der Blickmitte oder am Mauszeiger */
  var a = V.norm([(x || 0) * B.tan[0], (y || 0) * B.tan[1], -1]), q = kamQ(), n = Q.dreh(q, a), weit = x == null ? .16 * (Z.fovZ || 1) : E.quelle === 'finger' ? .075 : .035, best = null, bw = 1;
  if (Z.sys) { var r = V.mal(K.weg(Z.ort, Z.sys.stern.ort), K.LJ); Z.sys.koerper.forEach(function (p) { var o = V.add(r, p.pos), d = V.len(o), g = K.phys.gesehen(V.mal(o, 1 / d), Z.e, Z.w, Z.v); if (g.D <= 0) return; var an = Math.asin(Math.min(1, p.R / d)), w = Math.max(0, Math.acos(Math.min(1, V.dot(g.n, n))) - an) / weit; if (p.mond && an < .002) w += .4; if (w < bw && !(Z.modus !== 'auto' && Z.nah && Z.nah.p === p && an > .15 && x == null)) { bw = w; best = p; } }); if (best) { Z.ziel = { stern: Z.sys.stern, p: best }; return true; }
    var g = K.phys.gesehen(V.norm(r), Z.e, Z.w, Z.v); if (Math.acos(Math.min(1, V.dot(g.n, n))) < weit * .7) { Z.ziel = { stern: Z.sys.stern, p: null }; return true; } }
  /* ein Nebel, auf den man klickt */
  if (x != null) { var nb = O.um(Z.ort).find(function (e) { if (!e.s.nebel || e.d < e.s.nebel.R * 1.3) return false; var r = K.weg(Z.ort, e.s.ort), l = V.len(r), a = e.s.nebel.R / l; if (a < .02) return false; var g = K.phys.gesehen(V.mal(r, 1 / l), Z.e, Z.w, Z.v); return g.D > 0 && Math.acos(Math.min(1, V.dot(g.n, n))) < a * .55; }); if (nb && !(Z.kreis && Z.modus === 'umlauf' && Z.kreis.stern.key === nb.s.key)) { Z.ziel = { stern: nb.s, p: null }; return true; }
    var hie = K.leere(Z.ort), gx = O.fern(Z.ort).find(function (e) { var g = e.s.galaxie; if (!g || (hie.i === g.nr && hie.d < 1) || (Z.modus === 'umlauf' && Z.kreis && Z.kreis.stern.key === e.s.key)) return false; var r = V.mal(K.weg(Z.ort, e.s.ort), 1 / e.d), q = K.phys.gesehen(r, Z.e, Z.w, Z.v); return q.D > 0 && Math.acos(Math.min(1, V.dot(q.n, n))) < Math.max(.012, Math.min(.5, g.R / e.d * .5)); }); if (gx) { Z.ziel = { stern: gx.s, p: null }; return true; } }
  var s = S.peile(Z.ort, n, Z.e, Z.w, Z.v, weit, 9.2); if (s) { Z.ziel = { stern: s, p: null }; return true; } return false;
}
P.waehle = waehle;
function weiter(d) { if (!Z.sys || !Z.sys.koerper.length) { waehle(); return; } var l = Z.sys.koerper, i = Z.ziel && Z.ziel.p ? l.indexOf(Z.ziel.p) : (Z.nah && Z.nah.p ? l.indexOf(Z.nah.p) : -1); i = (i + d + l.length) % l.length; Z.ziel = { stern: Z.sys.stern, p: l[i] }; if (Z.modus === 'auto') P.los(); }
function kamQ() { return Z.blickX || Z.blickY ? Q.mal(Z.q, Q.mal(Q.um([0, 1, 0], Z.blickX), Q.um([1, 0, 0], Z.blickY))) : Z.q; }
/* ---------- Übergang über die Lichtmauer ---------- */
var EIN = 1.25, DUNKEL = .5, AUS = 2.0;
function blende(f) { if (Z.bl) return; Z.bl = { t: 0, f: f }; }
/* Der Himmel fällt zu einem Punkt zusammen, es wird still, dann geht er anders wieder auf. Nur das Bild, nicht die Uhren. */
function schau() { var b = Z.bl, w = Z.w, v = Z.v, x; if (!b) return { w: w, v: v }; function l(a, c, t) { return Math.exp(Math.log(a) + (Math.log(c) - Math.log(a)) * t); } if (b.f) { x = Math.min(1, b.t / EIN); x = x * x * (1.6 - .6 * x); return v > 0 ? { w: 0, v: l(Math.max(1.02, v), 90, x) } : { w: l(Math.max(.3, w), 230, x), v: 0 }; } x = Math.max(0, Math.min(1, (b.t - EIN - DUNKEL) / AUS)); x = 1 - Math.pow(1 - x, 3); return v > 0 ? { w: 0, v: l(90, Math.max(1.02, v), x) } : { w: x < 1 ? l(230, Math.max(.2, w), x) * (w < .2 ? 1 - x + x * w / .2 : 1) : w, v: 0 }; }
function versuchAn(v) { blende(function () { Z.v = Math.max(1.02, v || 1.02); Z.w = 0; if (!Z.vw) Z.vw = 10; A.satz('Schneller als Licht.\nWas wäre, wenn? Die Physik kennt dafür keinen Weg.', 6); }); }
function versuchAus(w) { blende(function () { if (typeof w === 'function') w = w(); Z.v = 0; Z.w = w; if (Z.modus !== 'auto') { Z.wunsch = w; } }); }
P.versuch = function (an) { Z.rueck = 0; if (Z.modus === 'fall') return; if (Z.modus === 'land') { hinauf(); return; } if (an == null) an = !Z.versuch; Z.versuch = an; if (an && !Z.vw) Z.vw = 10; if (!an && Z.v > 0) versuchAus(K.WMAX); else if (an && Z.modus !== 'auto') { if (Z.modus === 'umlauf') frei(); if (naehe() > .004) versuchAn(); else { Z.hinaus = 1; Z.wunschFest = true; A.satz('Was wäre, wenn: schneller als Licht.\nErst bringen wir dich aus diesem System hinaus.', 4); } } else if (an) A.satz('Was wäre, wenn: schneller als Licht.', 3); if (!an) { if (Z.hinaus) { Z.wunsch = Z.w; A.satz(''); } Z.hinaus = 0; } };

/* ---------- ein Schritt Zeit ---------- */
P.schritt = function (dt) {
  Z.zeit += dt; Z.dt = dt; suche(); steuern(dt);
  if (Z.modus === 'wahl') { orte(); Z.schwarz = 0; } else if (Z.modus === 'start') aufbruch(dt); else if (Z.modus === 'land') landflug(dt); else if (Z.modus === 'fall') fall(dt); else if (Z.modus !== 'umlauf') flugTakt(dt); else { lenke(dt); umlauf(dt); }
  pinne(dt); hlRest(dt);
  if (Z.film) film(dt);
  /* Blende */
  if (Z.bl) { Z.bl.t += dt; var t = Z.bl.t; if (t > EIN && Z.bl.f) { var f = Z.bl.f; Z.bl.f = null; f(); } Z.schwarz = t < EIN ? sm(EIN, EIN * .8, t) : t < EIN + DUNKEL ? 0 : sm(0, .7, t - EIN - DUNKEL); if (t > EIN + DUNKEL + AUS) { Z.bl = null; Z.schwarz = 1; } }
  S.folge(Z.ort); belichte(dt); merke(dt);
  var La = Z.modus === 'land' && N.C(); if (Z.modus === 'fall') T.halte(.01, 0, Z.fall.ruhe ? 1 : 1 - .9 * sm(0, 1, Z.fall.r), Z.fall.ruhe ? 'flug' : 'loch', 1 - sm(0, 1.6, Z.fall.r)); else if (La) T.halte(La.luftAn || La.riese ? .12 + .45 * sm(150, 0, La.hoehe == null ? 1e5 : La.hoehe) * Math.min(1, .25 + La.v * 1.6) : .02, Z.sys.stern.T, 0, 'land'); else T.halte(Z.v > 0 ? .75 + .25 * Math.log(Z.v) / 6.2 : Math.max(0, Math.min(1, .5 * K.phys.beta(Z.w) + .5 * Math.log(1 + Z.w) / Math.log(1 + K.WMAX))), Z.sys && Z.nah ? Z.sys.stern.T : 0, 1 - Z.schwarz, raum());
};
/* welche Klangfläche zum Ort gehört */
function raum() { if (Z.modus === 'start' || Z.modus === 'wahl') return 'heimat'; var s = Z.sys; if (s && Z.modus === 'auto' && Z.ziel && Z.ziel.stern.key !== s.stern.key) return 'flug'; return !s || s.nebel || Z.v > 0 ? 'flug' : s.loch ? 'loch' : s.stern.key === 'sol' ? 'heimat' : 'welt'; }
function uhr(dt, W0, g) { /* nahe am Loch vergeht die eigene Zeit langsamer */ Z.heimMal = 0; if (Z.sys && Z.sys.loch) { Z.heimMal = LI.uhr(Math.max(1.004, lochR())); g *= Z.heimMal; } var a = Z.nah && Z.nah.p, vor = null, b = (Z.modus === 'auto' && Z.ziel && Z.ziel.p && Z.sys && Z.ziel.stern.key === Z.sys.stern.key && V.len(zielWeg(Z.ziel)) < .002) ? Z.ziel.p : (a && V.len(Z.nah.rel) < 300 * a.R ? a : null); if (b) vor = b.pos; ticke(W0 * dt, W0 * dt * g); orte(); if (vor) Z.ort = K.plus(Z.ort, V.mal(V.sub(b.pos, vor), 1 / K.LJ)); }
/* ---------- Ruhiger Flug ----------
   Das Schiff rechnet in kleinen, gleich langen Schritten, egal wie lange ein Bild dauert. Wird es ringsum eng, bremst zuerst der Zeitraffer und nicht das Tempo:
   das Tempo bestimmt den ganzen Himmel, jeder Sprung darin zuckt im Bild. */
var TAKT = 240, ECHT = 1 / K.JAHR;
/* Ruhewerte für „Nur zusehen“ (ruhiger). Dahinter der frühere Wert. Zeiten in Sekunden, Winkel in rad je Sekunde */
var RUH = P.ruh = { ring: 98, welt: 84, galaxie0: 98, stern: 72, tafelW: 30, nebelAb: 36, durch: 96, lochNah: 38, lochBleib: 36, not: 420,
  dreh: .36, nah: .19, weit: .13, blick: .19, schwung: 1.5, an: .45, ab: .5, anlauf: 7, reise: 1.95, kreis: .6, loch: .5, galaxie: .0032 };
function teil(k, dt) { return 1 - Math.exp(-k * dt); }
function flugTakt(dt) { var n = Math.max(1, Math.round(dt * TAKT)), h = dt / n; Z.weg = 0; for (var i = 0; i < n && (Z.modus === 'frei' || Z.modus === 'auto'); i++) { lenke(h); flug(h); } if (Z.modus === 'umlauf' && i < n) dreheMit((n - i) * h); /* mitten im Bild angekommen: die Kamera dreht den Rest des Bildes weiter, sonst steht sie kurz */ if (Z.modus !== 'umlauf') Z.ljs = Z.weg / dt; }
/* Tempo weich nachführen, in Rapidität gerechnet: gleiche Schritte ändern den Himmel gleich stark */
function tempoHin(soll, auf, ab, dt) { var e = Math.asinh(Z.w); if (Z.w !== Z.wVor) Z.wr = 0; Z.wr += (Math.max(-ab, Math.min(auf, (Math.asinh(soll) - e) * 4)) - Z.wr) * teil(16, dt); var w = Math.max(0, Math.sinh(e + Z.wr * dt)); return soll < 3e-5 && w < 3e-5 ? soll : w; }
function vHin(soll, dt) { if (Z.v !== Z.vVor) Z.vr = 0; Z.vr += (Math.max(-3, Math.min(1.3, Math.log(soll / Z.v) * 4)) - Z.vr) * teil(16, dt); return Math.max(1.02, Z.v * Math.exp(Z.vr * dt)); }
/* Kamera weich hindrehen: die Drehung selbst hat Schwung */
function dreheMit(dt) { var l = V.len(Z.om); if (l > 1e-7) Z.q = Q.norm(Q.mal(Q.um(V.mal(Z.om, 1 / l), l * dt), Z.q)); }
function drehHin(qz, rate, max, dt) { var d = Q.mal(qz, [-Z.q[0], -Z.q[1], -Z.q[2], Z.q[3]]), s = d[3] < 0 ? -1 : 1, a = [d[0] * s, d[1] * s, d[2] * s], l = V.len(a), wi = 2 * Math.atan2(l, Math.abs(d[3])); Z.om = V.misch(Z.om, l > 1e-9 ? V.mal(a, Math.min(max, wi * rate) / l) : [0, 0, 0], teil(zu() ? RUH.schwung : 9, dt)); dreheMit(dt); }
/* Lenken: Taste und Stick mit weichem An- und Auslauf, die Maus zieht den Blick genau so weit, wie sie wandert */
function lenke(dt) {
  var L = Z.lenk, D = Z.dreh, m = Z.mz, i; Z.gl = [Z.gl[0] + (L.x - Z.gl[0]) * teil(14, dt), Z.gl[1] + (L.y - Z.gl[1]) * teil(14, dt)];
  if (L.zieht) for (i = 0; i < 2; i++) { D[i] += (m[i] * 10 - D[i]) * teil(36, dt); m[i] -= D[i] * dt; }
  else { m[0] = m[1] = 0; var a = teil((L.x || L.y ? 5 : 2.8) + (Math.hypot(D[0], D[1]) > 1.2 * (Z.fovJ || 1) ? 8 : 0), dt); D[0] += (Z.gl[0] - D[0]) * a; D[1] += (Z.gl[1] - D[1]) * a; }
  D[2] += (L.r - D[2]) * teil(4, dt); if (Z.modus === 'auto') return;
  if ((Z.modus === 'frei' && !Z.hinaus) || Z.schau) { dreheMit(dt); Z.om = V.mal(Z.om, Math.exp(-4 * dt)); }
  if (Math.abs(D[0]) + Math.abs(D[1]) + Math.abs(D[2]) > 1e-5) Z.q = Q.norm(Q.mal(Z.q, Q.mal(Q.um([0, 1, 0], -D[0] * dt), Q.mal(Q.um([1, 0, 0], -D[1] * dt), Q.um([0, 0, 1], D[2] * dt - (Z.modus === 'frei' ? D[0] * dt * .22 : 0))))));
}
/* Blick nachführen; beim Zusehen nie schneller als RUH.blick, damit kein Schwenk reißt */
function blickZu(q, k, dt, g) { if (zu()) { var w = 2 * Math.acos(Math.min(1, Math.abs(Z.q[0] * q[0] + Z.q[1] * q[1] + Z.q[2] * q[2] + Z.q[3] * q[3]))), x = RUH.blick * dt * g; if (w * k > 1e-9) k = Math.min(k, x * Math.tanh(w * k / x) / w || 0); } Z.q = Q.slerp(Z.q, q, k); }
/* Raum vor dem Schiff im freien Flug: in der Weite viel, dicht an einem Stern genau sein Abstand */
function raumVor(d, dt) { var f = Math.max(1.2, Z.sys ? 1.2 : d); Z.freiS = Z.freiS ? Z.freiS * Math.pow(f / Z.freiS, teil(1.6, dt)) : f; var w = 2.4 * Math.max(1.2, Z.freiS); return d < .3 ? Math.min(w, d + (2.88 - d) * sm(.05, .3, d)) : w; }
/* Tempo, das zum Abstand vom Ziel passt: am Ziel fast null */
function nahTempo(d, R) { var e = Math.max(1e-13, R * .1 / K.LJ), ab = Math.max(.2, 30 * e); if (d >= ab) return Z.wZiel; var p = Math.log(Math.max(.02, Z.wZiel) / .001) / Math.log(ab / e); return Math.max(.001, Z.wZiel * Math.pow(d / ab, Math.max(.42, Math.min(ab > .2 ? 2.6 : 1.2, p)))); }
function flug(dt) {
  var d = naehe(), auto = Z.modus === 'auto', eil = Z.film ? Z.eile : 1, tau = .95 / eil, zw = null, dz = Infinity, aus = null, e, halt = false;
  if (auto) {
    Z.start += dt; zw = zielWeg(Z.ziel); aus = aussicht(Z.ziel);
    if (V.len(zw) < 3e-5 && !Z.ziel.fest) { Z.ziel.fest = aus.v; } if (Z.ziel.fest) aus.v = Z.ziel.fest;
    var zp = zw; zw = V.add(zw, V.mal(aus.v, 1 / K.LJ)); dz = V.len(zw); e = V.norm(zw);
    /* nicht durch Welten hindurch */
    if (Z.sys) { var o = V.mal(K.weg(Z.ort, Z.sys.stern.ort), K.LJ), L = [{ q: o, R: Z.sys.d.R * 1.6 }]; Z.sys.koerper.forEach(function (p) { L.push({ q: V.add(o, p.pos), R: p.R * (p.ring ? p.ring.a : 1.15) }); }); L.forEach(function (h) { var x = V.dot(h.q, e); if (x < 0 || x > dz * K.LJ) return; var n = V.sub(h.q, V.mal(e, x)), l = V.len(n), R = h.R * 1.35; if (l < R) { var weg = l > 1 ? V.mal(n, -1 / l) : V.quer(e); e = V.norm(V.add(h.q, V.mal(weg, R * 1.15))); } }); }
    var nahBlick = V.len(zp) * K.LJ < aus.R * 60, ziel = nahBlick ? V.norm(zp) : e, oben = Z.ziel.p && Z.sys && V.len(zp) < 1e-4 ? Y.achse(Z.sys, Z.ziel.p) : Q.dreh(Z.q, [0, 1, 0]); if (nahBlick && V.dot(oben, Q.dreh(Z.q, [0, 1, 0])) < -.2) oben = V.mal(oben, -1);
    if (nahBlick && Z.ziel.p && Z.ziel.p.ring) oben = V.dreh(oben, ziel, .2 * (Z.ziel.seite || 1));
    drehHin(Q.blick(ziel, oben), Math.min(1.5, .5 + Z.start * .5, Z.start * 1.6) * (nahBlick ? 1.1 : 1.5) * (zu() ? RUH.dreh : 1), zu() ? (nahBlick ? RUH.nah : RUH.weit) : 1.1 * eil, dt);
    /* erst bremsen, dann die Fahrtrichtung wenden */
    var hin = V.dot(Z.e, e); halt = !Z.vorOrt && Z.v <= 0 && (Z.w > .05 && hin < .9 || Z.w > .0015 && hin < -.5); if (!halt) Z.e = Z.w < .002 && hin < -.5 ? e : V.norm(V.misch(Z.e, e, teil(4 + .3 / (Z.w + .005), dt))); d = Math.min(d, dz + .012 * aus.R / K.LJ);
    var schau = V.dot(Q.dreh(Z.q, [0, 0, -1]), ziel);
    if (Z.start > 1 && !halt && (schau > .9 || Z.vorOrt || nahBlick)) { Z.vorOrt = true; }
  } else { if (Z.hinaus) hinaus(dt); var vorn = Q.dreh(Z.q, [0, 0, -1]); if (Z.rueck) vorn = V.mal(vorn, -1); Z.e = V.norm(V.misch(Z.e, vorn, teil(Z.v > 0 ? 5.5 : 3.5 + 2 * K.phys.beta(Z.w), dt))); if (V.dot(Z.e, vorn) < -.99) Z.e = vorn; }
  /* weit draußen zügig, nahe einer Welt behutsam */
  if (auto) tau = (.27 + (Z.film ? .62 : .44) * sm(7.2, 5.0, Math.log10(d * K.LJ))) / Math.sqrt(eil);
  if (Z.hinaus) tau = .27;
  var leer = K.leere(Z.ort).d, gal = auto && Z.ziel.stern.galaxie; if (gal) tau += .65 * sm(0, 30000, leer);
  /* Zeitraffer: unterwegs so schnell, dass nahe Sterne sichtbar vorbeiziehen */
  var be = K.phys.beta(Z.w), zug = Z.v > 0 ? 3.5 + 1.6 * Math.sqrt(Z.v) : .15 + 1.1 * be * be + 3.2 * Math.pow(be, 12) + .5 * Math.log2(K.phys.gamma(Z.w)) + .28 * Math.max(0, leer - 400) * (Z.v > 0 ? 1 : be * be), dr = auto ? d : raumVor(d, dt);
  var lang = auto && Z.ab ? gal ? Math.max(Z.ab.d, 2.6 * Z.ziel.stern.galaxie.R) : Z.ab.d : 0, lauf = Z.v > 0 ? Z.v : Math.max(.3, auto ? Z.wZiel : Z.w), wmax = Math.max(auto ? .04 * eil : 1 / K.JAHR, auto ? lang / (lauf * (Z.film && !zu() ? 6.5 : (zu() ? RUH.reise : 1) * Math.min(lang > 60000 ? 16 : 99, 6.8 + 5 * Math.max(0, Math.log10(Math.max(1, lang / 60)))))) : zug / lauf * (Z.v > 0 ? 1 : Math.min(1, Z.w * Z.w / .04))), nah = Z.v > 0 ? Math.max(4, Z.v) : gal ? .05 + Math.max(0, Z.wZiel - .05) * Math.pow(Math.min(1, dz / Math.min(.12 * lang, 120000)), 1.2) : auto ? Math.max(nahTempo(d, aus.R), Z.ziel.stern.nebel ? Math.min(Z.wZiel, 1.5 * d / (tau * wmax)) : 0) : Math.max(.5, Z.w); wmax = Math.min(wmax, (2600 + .35 * leer) / lauf); var eng = dr / (nah * tau), R = Math.max(ECHT, eng / Math.cbrt(1 + Math.pow(eng / wmax, 3)));
  if (halt) R = Math.max(ECHT, Math.min(R, .01 * d / Z.w));
  Z.raff *= Math.pow(R / Z.raff, teil(R < Z.raff ? 14 : 9, dt)); var cap = dr / tau;
  if (Z.v > 0) {
    if (!Z.bl && (auto ? d * 8 < 1.1 : d * 180 < 1.5)) versuchAus(auto ? function () { return Math.min(1.6, nahTempo(naehe(), aus.R)); } : 1.6);
    Z.v = Z.vVor = vHin(Math.min(Z.vw, Math.max(1.02, auto ? d * 8 : d < .3 ? d * 180 / Math.max(1e-3, 1 - sm(.05, .3, d)) : 1e9)), dt);
    if (!auto && Z.vw <= 1.03 && E.gas < 0 && !Z.bl) versuchAus(K.phys.w(.5));
    Z.raff = Math.max(ECHT, Math.min(Z.raff, cap / Z.v)); fahr(Math.min(Z.v * Z.raff, cap) * dt, dz); uhr(dt, Z.raff, 1);
  } else {
    if (auto && Z.film && !zu() && lang > 1) { var pr = Math.sin(Math.PI * Math.max(0, Math.min(1, 1 - V.len(zw) / lang))); Z.wZiel = Z.wFilm * (.25 + 2.3 * pr * pr); }
    var soll = auto ? (Z.vorOrt || (Z.w > .05 && !halt) ? nah : 3e-7) : Z.wunsch, grenze = cap / ECHT;
    var an = 1, ab = 1; if (zu()) { /* beim Zusehen auch das Anfahren selbst weich einblenden */ Z.film.an = Z.w < 1e-5 ? 0 : (Z.film.an || 0) + dt; an = RUH.an * (.06 + .94 * sm(0, RUH.anlauf, Z.film.an)); ab = RUH.ab; } Z.w = Z.wVor = Math.min(K.WMAX, grenze, tempoHin(Math.min(soll, grenze * .7), auto ? 1.6 * eil * an : 2.2, 3 * eil * (zu() ? ab * Math.min(1, an / RUH.an) : an), dt)); if (auto && Z.versuch && lang > .5 && !Z.bl && d > .012 && dz > .5 && Z.w > Math.min(1.5, Z.wZiel * .7)) versuchAn();
    if (Z.w > 0) Z.raff = Math.max(ECHT, Math.min(Z.raff, cap / Z.w)); fahr(Math.min(Z.w * Z.raff, cap) * dt, dz); uhr(dt, Z.raff, K.phys.gamma(Z.w));
  }
  if (Z.hinaus && d > .006 && Z.w > 2) { Z.hinaus = 0; versuchAn(); }
  halteAbstand();
  if (auto && Z.vorOrt && dz * K.LJ < aus.R * .008) angekommen();
}
function hinaus(dt) { /* an der nächsten Welt vorbei ins Freie */ Z.wunsch = K.WMAX; if (E.gas < 0) { P.versuch(false); return; } var f = Q.dreh(Z.q, [0, 0, -1]); if (!Z.nah) return; var n = V.norm(Z.nah.rel), c = V.dot(f, n); if (c > -.1 && V.len(Z.nah.rel) < Z.nah.R * 200) { var z = V.norm(V.sub(f, V.mal(n, c + .2))); drehHin(Q.blick(z, Q.dreh(Z.q, [0, 1, 0])), 2.2, 1.2, dt); Z.e = V.norm(V.misch(Z.e, z, teil(6, dt))); return; } drehHin(Z.q, 0, 0, dt); }
function fahr(s, max) { Z.weg += Math.min(s, max); Z.ort = K.plus(Z.ort, V.mal(Z.e, Math.min(s, max))); }
function halteAbstand() { if (!Z.sys) return; var o = V.mal(K.weg(Z.ort, Z.sys.stern.ort), K.LJ); [{ q: o, R: Z.sys.d.R * (Z.sys.loch ? 1.02 : 1.5) }].concat(Z.sys.koerper.map(function (p) { return { q: V.add(o, p.pos), R: p.R * 1.045 }; })).forEach(function (h) { var l = V.len(h.q); if (l < h.R) Z.ort = K.plus(Z.ort, V.mal(h.q, -(h.R - l) / l / K.LJ)); }); }
function angekommen() {
  Z.modus = 'umlauf'; if (!Z.ziel.stern.nebel && !Z.ziel.stern.galaxie && !(zu() && HL.von(Z.ziel.stern, Z.ziel.p))) Z.w = 0; /* Highlights: der Rest Fahrt klingt in umhl aus */ Z.wunsch = 0; Z.wunschFest = false; Z.um = 0; Z.ljs = 0; Z.schau = null; Z.kreis = { stern: Z.ziel.stern, p: Z.ziel.p, seite: Z.ziel.seite }; var z = Z.ziel, p = z.p, k = (p || z.stern).key, weg = Z.ab ? Z.ab.d : 0, nm = P.name(z.stern, p);
  if (k === ZU && weg > .3 && !zu()) { heimkehr(); return; }
  var hs = HL.von(z.stern, p); if (hs) { HL.beginne(hs); if (!P.still) { sp.hl = sp.hl || {}; sp.hl[k] = 1; } }
  if (!p && wunder(z.stern)) wunderDa(nm, k, weg); else {
  var neu = p && !sp.log.some(function (l) { return l.key === k; }), t = p ? (p.erfunden || !p.satz || z.stern.key === 'sol' ? Y.satz(p) : 'Ein echter Planet. Das Aussehen ist künstlerisch gestaltet.') : (Z.sys.planeten.length ? (Z.sys.planeten.length === 1 ? 'Eine Welt umkreist' : ['', '', 'Zwei', 'Drei', 'Vier', 'Fünf', 'Sechs', 'Sieben', 'Acht', 'Neun'][Math.min(9, Z.sys.planeten.length)] + ' Welten umkreisen') + ' diesen Stern.\n' + E.namen().unten + ': flieg ' + (Z.sys.planeten.length === 1 ? 'hin' : 'zur schönsten') : 'Dieser Stern ist allein.');
  if (p) { P.gesehen.unshift({ art: p.art, ring: !!p.ring }); P.gesehen.length = Math.min(4, P.gesehen.length); }
  if (neu && !p.echt && !z.stern.echt) t += '\nHier war noch nie jemand.' + (Z.film ? '' : ' Mit ' + E.namen().oben + ' gibst du ihr einen Namen.');
  if (hs) t = hs.kurz; if (!zu()) A.satz(t, Z.film ? 5.5 : 8);
  if (!p && !Z.film) stand(k);
  if (p && !Z.film) { if (neu) setTimeout(function () { P.schnappschuss = { key: k, name: nm, satz: Y.satz(p), bord: Z.bord, heim: Z.heim, bild: '' }; }, 1500); stand(k); }
  if (!Z.film && neu) setTimeout(function () { if (Z.modus === 'umlauf' && !A.offen() && sp.log.length > 1) einmal('selten', 'Nicht alles hier draußen leuchtet.\n' + E.namen().selten + ': Highlights', 9); }, 21000); }
  var ab0 = Z.ab; if (!Z.film && weg > 1) setTimeout(function () { if (Z.modus === 'umlauf' && !A.offen() && Z.ab && Z.ab === ab0) { var d = V.len(K.weg(Z.ort, K.SONNE)), b = Z.heim - d; A.satz('Das hat an Bord ' + A.dauer(Z.bord - Z.ab.bord) + ' gedauert, auf der Erde ' + A.dauer(Z.heim - Z.ab.heim) + '.\nDas Licht, das hier von der Erde ankommt, ist ' + A.dauer(d) + ' alt. ' + (b < 0 ? 'Es zeigt die Erde, ' + A.dauer(-b) + ' vor deinem Aufbruch.' : 'Es zeigt die Erde, ' + A.dauer(b) + ' nach deinem Aufbruch.'), 9); } }, 9500);
}
function heimkehr() { A.satz('Zurück auf der Erde.\nDu warst ' + A.dauer(Z.bord) + ' unterwegs. Hier vergingen ' + A.dauer(Z.heim) + '.\n' + (Z.heim < 15 ? 'Man erinnert sich noch an dich.' : Z.heim < 90 ? 'Die Kinder, die du kanntest, sind alt geworden.' : Z.heim < 2000 ? 'Alle, die du kanntest, sind fort. Das Meer ist noch da.' : 'Niemand weiß mehr, dass du je aufgebrochen bist. Das Meer ist noch da.'), 14); stand(ZU); }
function stand(k) { sp.stand = { key: k, name: A.kurzname(k, P), bord: Z.bord, heim: Z.heim, zeit: Date.now(), start: A.start.getTime() }; sichere(); link(k); }
/* unterwegs: der genaue Ort im Freien */
function standFrei() { if (Z.modus === 'fall') return; if (Z.film || P.still || Z.modus === 'start' || Z.modus === 'wahl' || Z.modus === 'umlauf' && !Z.kreis) return; if (Z.modus === 'land') { stand(N.C().p.key); return; } if (Z.modus === 'umlauf') { stand((Z.kreis.p || Z.kreis.stern).key); return; } if (Z.heim < 1e-3 && Z.sys && Z.sys.sol) return; sp.stand = { key: null, ort: { c: Z.ort.c, o: Z.ort.o }, q: Z.q, bord: Z.bord, heim: Z.heim, zeit: Date.now(), start: A.start.getTime() }; sichere(); }
P.weiterreisen = function () { var s = sp.stand; $('wahl').hidden = true; if (!s) { P.aufbruch(); return; } Z.bord = s.bord; Z.heim = s.heim; if (s.start) A.start = new Date(s.start); var z = s.key && ausKey(s.key); if (z) { P.springe(z); } else if (s.ort) { Z.ort = K.ort(s.ort.c, s.ort.o); Z.q = s.q; Z.sys = null; S.folge(Z.ort, true); Z.modus = 'frei'; Z.w = Z.wunsch = Z.v = 0; nb = null; suche(true); naehe(); biete(); A.satz('Hier hast du zuletzt aufgehört.', 5); } else { P.aufbruch(); return; } B.milch(Z.ort, 0, true); Z.bl = { t: EIN + DUNKEL, f: null }; Z.schwarz = 0; A.kurz(8); };
P.neuAufbrechen = function () { $('wahl').hidden = true; A.start = new Date(); P.aufbruch(); };
/* Sätze, die nur einmal kommen, und Sichern alle zehn Sekunden */
function einmal(k, t, s) { sp.gesagt = sp.gesagt || {}; if (sp.gesagt[k] || Z.film || P.still || Z.zeit < (P.sagT || 0)) return; sp.gesagt[k] = 1; P.sagT = Z.zeit + s + 3; A.satz(t, s); }
function merke(dt) { P.sT = (P.sT || 0) + dt; if (P.sT > 10) { P.sT = 0; standFrei(); } 
  if (Z.film || Z.bl || Z.v > 0 || Z.modus === 'umlauf') return; if (Z.w > 1.2 && Z.raff > .01) einmal('himmel', 'Der Himmel sammelt sich vor dir.\nSo würdest du es wirklich sehen.', 5); if (Z.w > 1.2 && Z.heim - Z.bord > .8) einmal('uhren', 'Zwei Uhren, zwei Zeiten.\nFür dich vergeht weniger als auf der Erde.', 6); }
function link(k) { try { history.replaceState(null, '', location.pathname + '?l=de&zahl=' + S.zahl + '&ort=' + k); } catch (e) {} }
function umlauf(dt) { /* still um eine Welt gleiten */
  var hs = szene(); if (hs && hs.szene) { umhl(dt, hs); return; } if (hs) { if (Z.um === 0) HL.beginne(hs); HL.takt(hs, dt); }
  if (!Z.kreis.p && Z.kreis.stern.loch) { umloch(dt); return; } if (!Z.kreis.p && (Z.kreis.stern.nebel || Z.kreis.stern.galaxie)) { umnebel(dt); return; }
  Z.um += dt; var z = Z.kreis, g = Math.min(1, Z.um / 4); Z.raff += (1 / K.JAHR - Z.raff) * Math.min(1, dt * 3); naehe(); uhr(dt, Z.raff, 1);
  var r = zielWeg(z), ax = z.p ? Y.achse(Z.sys, z.p) : Z.sys.pol, v = V.dreh(V.mal(r, -1), ax, dt * .011 * g * (zu() ? RUH.kreis * Z.film.aus : 1) * (z.seite || 1) * -1); Z.ort = K.plus(Z.ort, V.add(v, r)); r = V.mal(v, -1);
  var R = (z.p ? z.p.R : Z.sys.d.R) / K.LJ, an = Math.asin(Math.min(1, R / V.len(r))), oben = V.dot(ax, Q.dreh(Z.q, [0, 1, 0])) < 0 ? V.mal(ax, -1) : ax, n = V.norm(r); if (z.p && z.p.ring) oben = V.dreh(oben, n, .2 * (z.seite || 1)); /* die Welt steht links von der Mitte, rechts ist Platz für ihre Angaben */ n = V.dreh(n, oben, -an * (U.bord && U.bord.schmal ? 0 : z.p && z.p.ring ? 1.3 : .8)); if (Z.schau) return; drehHin(Q.blick(n, oben), (zu() ? .34 : .55) * g, zu() ? RUH.nah : 1.1, dt); Z.e = V.norm(r);
}
/* ---------- Seltene Orte: schwarzes Loch und Nebel ---------- */
var LI = O.linse, FERN = 18, NAH = 1.06, TAG = 1 / 365.25;
function wunder(s) { return s && (s.loch || s.nebel || s.galaxie) ? s : null; }
function hierWunder() { return Z.modus === 'umlauf' && Z.kreis ? wunder(Z.kreis.stern) : null; }
function lochR() { return Z.sys && Z.sys.loch ? V.len(K.weg(Z.ort, Z.sys.stern.ort)) * K.LJ / Z.sys.loch.rs : 0; }
/* ---------- Highlights ---------- (Beschreibung und Rechnung: highlights.js, Bild: highlightglsl.js) */
var HL = U.highlights; Z.hlAb = 1; Z.hlF = 1;
function szene() { var k = Z.modus === 'umlauf' && Z.kreis, h = k && HL.von(k.stern, k.p); return h || null; }
/* Enceladus steht nur für dieses Bild an seiner gewählten Stelle; zurück darf er, wenn niemand mehr in der Nähe ist */
function pinne(dt) {
  /* ebenso Io für seinen Schatten: springt vor der Ankunft an seinen Platz, solange er nur ein Punkt ist, und erst weit draußen wieder auf seine eigene Bahn */
  if (Z.sys && Z.sys.sol) { var zj = Z.modus === 'auto' ? Z.ziel : Z.kreis, io = Z.sys.koerper.find(function (k) { return k.key === 'sol:4m0'; }), fern = io && V.len(V.add(V.mal(K.weg(Z.ort, Z.sys.stern.ort), K.LJ), io.pos)) > 2e7; if (io) { if (zj && zj.p && zj.p.key === 'sol:4') io.pin = fern || Z.modus === 'umlauf' && Z.um === 0 ? 1 : Math.min(1, (io.pin || 0) + dt / 6); else if (fern) io.pin = 0; } }
  var z = Z.modus === 'auto' ? Z.ziel : Z.kreis, p = z && z.p && z.p.key === 'sol:5m0' ? z.p : null, q = Z.sys && Z.sys.sol && Z.sys.koerper.find(function (k) { return k.key === 'sol:5m0'; }); if (p && p !== q) p.pin = 1; if (q) q.pin = p ? Math.min(1, (q.pin || 0) + dt / 6) : q.pin || 0; if (!q && !p) { var y = cache.sol; if (y) y.koerper.forEach(function (k) { if (k.pin) k.pin = 0; }); } }
function aussichtH(h, z) { var s = sysVon(z.stern); if (z.p && Z.sys !== s) z.p.pos = Y.ort(s, z.p, zt()); if (HL.T.key !== h.key || HL.T.t > 0) HL.beginne(h); return h.lage(0, Z, s, z.p); }
function umhl(dt, h) {
  var z = Z.kreis, neu = Z.um === 0, m, l, v, k; if (neu) HL.beginne(h); Z.um += dt; Z.w = Z.w > 1e-6 ? Z.w * Math.exp(-dt * 1.4) : 0; /* der letzte Rest Tempo klingt aus, sonst springt der Himmel */ Z.ljs = 0; Z.raff += (1 / K.JAHR - Z.raff) * Math.min(1, dt * 3); naehe(); uhr(dt, Z.raff, 1);
  if (h.dauer && h.rund && HL.T.t > h.dauer + .3) { HL.beginne(h); HL.T.runde = 1; neu = true; Z.hlSprung = 1; } var nah0 = HL.T.nah; HL.takt(h, dt); if (nah0 !== HL.T.nah && nah0 != null) Z.hlSprung = 1;
  l = h.lage(HL.T.t, Z, Z.sys, z.p); m = zielWeg(z); if (neu) Z.hlV = Z.hlSprung ? null : V.mal(m, -K.LJ); if (Z.hlSprung) { Z.hlV = null; Z.schau = null; }
  v = l.v; if (Z.hlV) { k = 1 - sm(0, zu() ? 10 : 6, HL.T.t); if (k <= 0) Z.hlV = null; else { var a = V.norm(Z.hlV), b = V.norm(v), w = Math.acos(Math.max(-1, Math.min(1, V.dot(a, b)))), ac = V.kreuz(b, a), r = Math.exp(Math.log(V.len(v)) * (1 - k) + Math.log(V.len(Z.hlV)) * k); v = V.mal(w > 1e-7 ? V.dreh(b, V.len(ac) > 1e-9 ? V.norm(ac) : V.quer(b), w * k) : b, r); } }
  Z.ort = K.plus(Z.ort, V.add(m, V.mal(v, 1 / K.LJ))); if (!Z.w || Z.hlSprung) { Z.e = V.norm(l.n); Z.w = 0; } Z.hlZiel = l.fov || 1; Z.hlAbZiel = l.ab == null ? 1 : l.ab; if (HL.T.runde) Z.hlAbZiel *= sm(0, 2.5, HL.T.t);
  var q = Q.blick(l.n, l.oben); if (Z.hlSprung || l.fest && !Z.schau) { Z.q = q; Z.om = [0, 0, 0]; Z.dreh = [0, 0, 0]; } else if (!Z.schau) drehHin(q, .55 * Math.min(1, Z.um / 4), zu() ? RUH.nah : 1.1, dt); if (Z.hlSprung) { Z.hlF = Z.hlZiel; Z.hlFv = 0; Z.hlSprung = 0; }
}
/* Fenster und Dunkel der Szenen; beim Verlassen gehen beide weich zurück */
function hlRest(dt) { var hh = szene(), hm = hh && hh.himmel ? hh.himmel(HL.T) : 1; Z.hlM = Z.hlM == null ? hm : Z.hlM + (hm - Z.hlM) * (1 - Math.exp(-dt * .7)); if (!szene() || !szene().szene) { Z.hlZiel = 1; Z.hlAbZiel = 1; Z.hlAb = Math.min(1, Z.hlAb + dt / 2.2); } else Z.hlAb = Z.hlAbZiel; var hd = Math.min(dt, .1); Z.hlFv = (Z.hlFv || 0) + ((Z.hlZiel - Z.hlF) * 2.6 - (Z.hlFv || 0) * 3.2) * hd; Z.hlF += Z.hlFv * hd; /* der Ausschnitt fährt weich an und weich aus */ if (Math.abs(Z.hlF - 1) > 1e-4) Z.fov = Math.PI / 3 * (Z.fovJ || 1) * (Z.fovT || 1) * Z.hlF; }
/* das ruhige Blatt: nur Fertiges, ein Klick fliegt hin */
function selten(wahl) {
  if (Z.modus === 'start') aufbruchEnde(); if (Z.modus === 'land') { hinauf(); return; } if (Z.modus === 'fall') return; A.satz('');
  var hier = Z.modus === 'umlauf' && Z.kreis ? (Z.kreis.p || Z.kreis.stern).key : '', war = sp.hl || {};
  A.highl(HL.liste.concat(HL.weitere).map(function (h) { return { key: h.key, gruppe: h.gruppe, name: h.name, kurz: h.kurz, info: [h.weit, h.zeit, h.echt].filter(Boolean).join(' · '), war: !!war[h.key] || sp.log.some(function (l) { return l.key === h.key; }), hier: h.key === hier }; }), +wahl || 0, function (k) { A.zu(); var z = ausKey(k); if (z) { E.zuletzt = performance.now(); P.los(z); } });
}
P.selten = selten;
function wunderDa(nm, k, weg) {
  var s = Z.kreis.stern; Z.nahAm = 0; Z.nahT = 0; Z.lv = 0; Z.durch = null; Z.lsagt = 0; var neu = !sp.log.some(function (l) { return l.key === k; });
  if (!Z.stumm && !zu()) A.satz(O.satz(s) + (s.galaxie ? '\n' + E.namen().land + (s.galaxie.nr ? ': hineinfliegen' : ': zurück zur Erde') : ''), Z.film ? 6 : 10); Z.stumm = 0;
  if (!Z.film) { if (neu) setTimeout(function () { if (hierWunder() === s) P.schnappschuss = { key: k, name: nm, satz: O.satz(s), bord: Z.bord, heim: Z.heim, bild: '' }; }, 4500); stand(k); }
}
function aussichtW(z) {
  var s = z.stern, sy = sysVon(s), d; if (s.loch) { /* so, dass bald die Mitte der Milchstraße dahinter steht */ var m = K.lj(s.key === 'L.s' ? K.SONNE : s.ort); d = V.dreh(V.norm([m[0], 0, m[2]]), [0, 1, 0], -.34); d = V.norm(V.add(d, [0, .085, 0])); return { v: V.mal(d, FERN * sy.d.R), R: sy.d.R }; }
  if (s.galaxie) { /* schräg von oben, von der Seite her, von der man kommt */ if (!z.von) { var ga = s.galaxie.g, h = K.inGalaxie(ga, V.mal(zielWeg(z), -1)), drin = V.len(h) < 90000, sei = h[1] < 0 ? -1 : 1; if (drin && !ga.saat) h = K.lj(K.SONNE); h = V.norm(drin ? [h[0], 0, h[2]] : h); if (drin || Math.abs(h[1]) < .45) h = V.norm([h[0], sei * (drin ? .75 : .5), h[2]]); z.von = V.norm(K.ausGalaxie(ga, h)); } return { v: V.mal(z.von, s.galaxie.R * 2.3 * K.LJ), R: sy.d.R }; }
  if (!z.von) { var w = zielWeg(z); if (V.len(w) < s.nebel.R * 1.2) w = K.weg(K.SONNE, s.ort); z.von = V.norm(V.mal(w, -1)); } return { v: V.mal(z.von, s.nebel.R * 2.05 * K.LJ), R: sy.d.R };
}
/* ein Schritt weiter hinein */
function tiefer() {
  var s = hierWunder(); if (!s) return false; Z.schau = null; if (s.galaxie) { var hi = s.galaxie.nr ? O.hinein(s) : ausKey(ZU); if (hi) P.los(hi); return true; } if (s.nebel) { if (!Z.durch || Z.durch.fertig) hindurch(s); return true; }
  if (!Z.nahAm) { Z.nahAm = 1; Z.nahT = 0; Z.lsagt = 0; if (!Z.film) A.satz('Näher.\nDa ist kein Körper und keine Oberfläche. Nur Raum, der sich biegt.', 6); } else if (lochR() < 1.2) lassLos(); return true;
}
P.tiefer = tiefer;
function umloch(dt) {
  Z.um += dt; dreheMit(dt); Z.om = V.mal(Z.om, Math.exp(-4 * dt)); naehe(); var s = Z.kreis.stern, rs = s.loch.rs, v = V.mal(zielWeg(Z.kreis), -K.LJ), r = V.len(v) / rs, g = Math.min(1, Z.um / 4), f = Math.log(Math.max(.01, r - 1)), u = Math.log((Z.nahAm ? NAH : FERN) - 1), x = Math.max(0, Math.min(1, (Math.log(FERN - 1) - f) / Math.log((FERN - 1) / (NAH - 1))));
  var ls = Math.max(zu() ? -.3 : -.62, Math.min(zu() ? .3 : .62, (u - f) * .9)); Z.lv += (ls - Z.lv) * Math.min(1, dt * 1.3); f += Z.lv * dt; r = 1 + Math.exp(f);
  Z.raff = Math.exp(Math.log(Z.raff) + (Math.log(TAG * Math.pow(10, x)) - Math.log(Z.raff)) * Math.min(1, dt * 2)); uhr(dt, Z.raff, 1);
  v = V.dreh(v, [0, 1, 0], dt * .013 * g * (zu() ? RUH.loch * Z.film.aus : 1) * (1 - .5 * x)); v = V.mal(V.norm(v), r * rs); Z.ort = K.plus(s.ort, V.mal(v, 1 / K.LJ)); Z.w = 0; Z.ljs = 0;
  if (Z.nahAm && r < 1.09) { if (!Z.nahT) Z.hier = { b: Z.bord, h: Z.heim }; Z.nahT += dt; if (Z.nahT > 1 && Z.lsagt < 1 && !zu()) { Z.lsagt = 1; A.satz('Deine Zeit läuft hier langsamer.\nUhren auf der Erde gehen jetzt etwa viermal so schnell. Achte auf die beiden Uhren.', 8); } if (Z.nahT > 14 && Z.lsagt < 2 && !Z.film) { Z.lsagt = 2; A.satz(A.dauer(Z.bord - Z.hier.b) + ' für dich, ' + A.dauer(Z.heim - Z.hier.h) + ' auf der Erde.\n' + E.namen().land + ': loslassen · ' + E.namen().rechts + ': zurück auf sicheren Abstand', 10); } }
  if (!Z.schau) schauLoch(V.norm(V.mal(v, -1)), blickweg(LI.dunkel(r, 1 / Math.sqrt(r))), Math.min(1, dt * 1.6 * g), (U.bord && U.bord.schmal ? 0 : -.2) * (1 - x), dt, g); Z.e = V.norm(V.mal(v, -1));
}
/* je größer das Dunkel, desto weiter wendet sich der Blick ab: der Rand des Himmels bleibt immer im Bild */
function blickweg(w) { var a = w - .42, x = (a + Math.sqrt(a * a + .03)) * .5; return Math.min(Math.PI, x * 1.5); }
function schauLoch(n, w, k, ab, dt, g) { var o = V.norm(V.sub([0, 1, 0], V.mal(n, n[1]))); blickZu(Q.blick(V.dreh(n, o, w + ab), o), k, dt, g); }
/* Loslassen: freier Fall aus der Ruhe, in echter Zeit */
function lassLos() { var r = lochR(), L0 = Z.kreis.stern.loch; Z.modus = 'fall'; Z.fall = { h: r, r: r, eta: 0, s: LI.fall(r, r).s, n: V.norm(K.weg(Z.ort, Z.kreis.stern.ort)), ruhe: 0, sagt: 0 }; Z.lv = 0; Z.raff = 1 / K.JAHR; if (!Z.film) stand(Z.kreis.stern.key); A.satz('Du lässt los.' + (L0.M > 3e6 ? '\nDieses Schwarze Loch ist größer als die anderen, darum fällst du länger.' : ''), L0.M > 3e6 ? 6 : 4); }
function fall(dt) {
  var F = Z.fall, L = Z.kreis.stern.loch, st = Z.kreis.stern; Z.w = 0; Z.ljs = 0;
  if (F.ruhe) { F.ruhe += dt; Z.schwarz = 0; Z.heimMal = 0; if (F.ruhe > 2.5 && F.sagt < 4) { F.sagt = 4; A.satz('Was hier ist, weiß niemand.', 4.5); } if (F.ruhe > 9) heraus(); return; }
  var a = Math.pow(F.h, 1.5) / 2 * L.rs / K.C; F.eta = Math.min(Math.PI, F.eta + dt / Math.max(a * .02, a * (1 + Math.cos(F.eta)))); F.r = Math.max(.02, F.h / 2 * (1 + Math.cos(F.eta)));
  var g = LI.fall(F.r, F.h); F.s = g.s; ticke(dt / K.JAHR, dt / K.JAHR * g.heim); Z.heimMal = F.r > 1 ? g.heim : 0; Z.raff = 1 / K.JAHR; Z.ort = K.plus(st.ort, V.mal(F.n, -F.r * L.rs / K.LJ));
  if (F.r < 1 && F.sagt < 2) { F.sagt = 2; A.satz('Das war der Rand.\nDu hast nichts gespürt. Von hier kommt kein Licht mehr hinaus.', 7); }
  if (F.r < .45 && F.sagt < 3) { F.sagt = 3; A.satz('Der ganze Himmel ist noch hinter dir.', 4); }
  schauLoch(F.n, Math.min(Math.PI, LI.dunkel(F.r, F.s) + .30 + .3 * sm(.3, 1, F.r)), Math.min(1, dt * 1.2), 0, dt, 1); Z.schwarz = sm(.03, .3, F.r); if (F.r <= .03) { F.ruhe = .001; A.satz(''); }
}
function nachher(s) { if (s.key === 'L.0') return O.aus('N.0'); var l = O.um(s.ort).filter(function (e) { return e.s.nebel; }); return l.length ? l[0].s : O.aus('N.0'); }
function heraus() { var s = Z.kreis.stern, n = nachher(s), f = Z.film; Z.stumm = 1; P.springe({ stern: n, p: null }); Z.bl = { t: EIN + DUNKEL, f: null }; Z.schwarz = 0; if (f) f.warte = 0; A.satz('Du bist wieder draußen.\nWie das ging, ist erfunden. ' + A.dauer(Z.bord) + ' an Bord, ' + A.dauer(Z.heim) + ' auf der Erde.', 8); }
/* Nebel: davor schweben, dann in einem Bogen hindurch. Langsam, denn bei hohem Tempo verschieben sich die Farben des Gases */
var TREIB = .015;
function bahn(s) { var R = s.nebel.R, a = V.mal(zielWeg({ stern: s }), -1), n = V.norm(a), q = V.norm(V.kreuz(n, s.nebel.achse)), o = V.kreuz(q, n), k = V.mal(V.add(V.mal(s.nebel.quer, s.nebel.kern[0]), V.add(V.mal(s.nebel.achse, s.nebel.kern[1]), V.mal(s.nebel.oben, s.nebel.kern[2]))), R), m = V.add(k, V.add(V.mal(q, .20 * R), V.mal(o, .07 * R))), e = V.add(V.mal(n, -1.45 * R), V.add(V.mal(q, .62 * R), V.mal(o, .30 * R))), c = V.sub(V.mal(m, 2), V.mal(V.add(a, e), .5)), B0 = { a: a, c: c, e: e, herz: k, x: 0, lang: 0 }, i, p = a; for (i = 1; i <= 24; i++) { var w = punktB(B0, i / 24); B0.lang += V.len(V.sub(w, p)); p = w; } return B0; }
function punktB(b, x) { var y = 1 - x; return V.add(V.add(V.mal(b.a, y * y), V.mal(b.c, 2 * x * y)), V.mal(b.e, x * x)); }
function hindurch(s) { var b = bahn(s); b.t = 0; b.b0 = Z.bord; b.h0 = Z.heim; Z.durch = b; Z.um = 0; if (!Z.film) A.satz('Langsam hindurch.\nSchneller, und die Farben des Gases würden sich verschieben.', 7); }
P.durchDauer = function (s) { if (Z.dd !== s.key) { Z.dd = s.key; Z.ddj = bahn(s).lang / TREIB; } return Z.ddj; };
function umnebel(dt) {
  Z.um += dt; dreheMit(dt); Z.om = V.mal(Z.om, Math.exp(-4 * dt)); naehe(); var s = Z.kreis.stern, D = Z.durch, g = Math.min(1, Z.um / 4), r, oben = Q.dreh(Z.q, [0, 1, 0]), T0 = zu() ? RUH.durch : 46, f;
  if (D && !D.fertig) {
    D.t += dt; var v = D.lang / (T0 - 5) * sm(0, 5, D.t) * (1 - .8 * sm(.88, 1, D.x)), p0 = punktB(D, D.x), h = 1e-3, ab = V.sub(punktB(D, Math.min(1, D.x + h)), punktB(D, Math.min(1, D.x + h) - h)); D.x = Math.min(1, D.x + v * dt / (V.len(ab) / h)); var p1 = punktB(D, D.x), w = V.sub(p1, p0), l = V.len(w); Z.ort = K.plus(s.ort, p1); Z.ljs = l / dt; Z.e = V.norm(ab); Z.w = K.phys.w(TREIB * sm(0, 1.5, D.t)); Z.raff += (Math.max(1 / K.JAHR, l / dt / Math.max(.001, Z.w)) - Z.raff) * Math.min(1, dt * 5); uhr(dt, l / dt / Math.max(.001, Z.w), K.phys.gamma(Z.w));
    /* Blick: erst auf das Herz, im Vorbeiflug nach vorn, danach zurück */ r = V.sub(D.herz, p1); f = V.len(r) / s.nebel.R; r = V.add(V.norm(r), V.mal(Z.e, .8 * Math.exp(-f * f * 3))); if (!Z.schau && V.len(r) > 1e-6) blickZu(Q.blick(V.norm(r), oben), Math.min(1, dt * 1.1 * g), dt, g);
    if (D.x > .9985) { D.fertig = 1; D.zeit = 0; if (!Z.film) { A.satz('Du bist hindurch.\nDas hat ' + A.dauer(Z.bord - D.b0) + ' gedauert. Für einen Nebel ist das kaum ein Atemzug.', 8); stand(s.key); } } return;
  }
  /* beim Zusehen langsam um eine Galaxie; die Uhren gehen, als flöge das Schiff den Bogen mit halber Lichtgeschwindigkeit */
  if (zu() && s.galaxie) { var gw = V.mal(zielWeg(Z.kreis), -1), gn = V.dreh(gw, V.norm(K.ausGalaxie(s.galaxie.g, [0, 1, 0])), dt * RUH.galaxie * sm(0, 6, Z.um) * Z.film.aus), gl = V.len(V.sub(gn, gw)); Z.ort = K.plus(Z.ort, V.sub(gn, gw)); ticke(gl * 1.732, gl * 2); }
  /* im Nebel sanft ausrollen */ if (zu() && Z.um < 8 && Z.w >= 1e-3) { /* beim Zusehen das Bremsen des Anflugs weich weiterführen */ var x0 = Math.asinh(Z.w), fr = Z.film; if (Z.um <= dt * 1.01) fr.br = Math.max(-1.5, Math.min(0, fr.wr || 0)); fr.br += (-2.9 * x0 - 3.4 * fr.br) * dt; Z.w = Math.max(9e-4, Math.sinh(x0 + Math.min(0, fr.br) * dt)); } else Z.w = Z.w < 1e-3 ? 0 : Math.sinh(Math.asinh(Z.w) * Math.exp(-2.5 * dt)); Z.ljs = 0; Z.raff += (1 / K.JAHR - Z.raff) * Math.min(1, dt * 3); uhr(dt, 1 / K.JAHR, 1); if (D) D.zeit += dt; if (Z.schau) return;
  r = V.norm(zielWeg(Z.kreis)); r = V.dreh(r, oben, .07 * Math.sin(Z.um * .05)); blickZu(Q.blick(r, oben), Math.min(1, dt * .5 * g), dt, g); if (!Z.w) Z.e = r;
}
/* Himmel um das Loch für das Bild */
function lochBild() { if (Z.modus === 'fall') return Z.fall.ruhe ? null : { r: Z.fall.r, s: Z.fall.s, v: Z.fall.n }; if (!Z.sys || !Z.sys.loch) return null; var w = K.weg(Z.ort, Z.sys.stern.ort), d = V.len(w), r = Math.max(1.004, d * K.LJ / Z.sys.loch.rs); return { r: r, s: 1 / Math.sqrt(r), v: V.mal(w, 1 / d) }; }
/* ---------- Steuern ---------- */
function frei() { if (Z.modus === 'start') aufbruchEnde(); if (Z.modus === 'auto' || Z.modus === 'umlauf') { Z.modus = 'frei'; Z.durch = null; if (Z.v <= 0) Z.wunsch = Z.w; Z.e = Z.w > 0 ? Z.e : Q.dreh(Z.q, [0, 0, -1]); } }
function filmEnde() { if (!Z.film) return; Z.film = null; document.body.classList.remove('film'); A.satz(''); Z.versuch = Z.v > 0; if (Z.modus === 'umlauf') Z.modus = 'frei'; if (Z.modus === 'start') aufbruchEnde(); A.kurz(9); }
/* Pfeiltasten: der eingestellte Blick bleibt stehen, bis wieder gelenkt wird oder eine neue Reise beginnt */
function blickHalt(i, lenkt) { if (i.schauT || i.rollt) { Z.blickHalt = 1; Z.heimR = 0; } else if (Z.blickHalt && lenkt) blickLos(); }
/* zurück nach vorn: erst sacht, dann mit vollem Schwung */
function heimRoll(dt) { Z.heimR = (Z.heimR || 0) + (1 - (Z.heimR || 0)) * (1 - Math.exp(-dt * 2.5)); return Math.exp(-dt * 1.4 * Z.heimR); }
function blickLos() { Z.blickHalt = 0; Z.heimR = 0; Z.blickX = Math.atan2(Math.sin(Z.blickX), Math.cos(Z.blickX)); }
/* Rückwärts: erst steht das Schiff, wer Pfeil runter weiter hält, fährt zurück. Pfeil hoch bremst dann und fährt danach wieder vor */
function rueckGas(gas, i, dt) {
  if (Z.modus !== 'frei' || Z.v > 0) { Z.rueck = 0; Z.stehS = 0; return gas; } var steht = Z.wunsch <= 0 && Z.w <= 0;
  if (!Z.rueck) { if (i.gas < 0 && steht) { Z.stehS = (Z.stehS || 0) + dt; if (Z.stehS > .35) { Z.rueck = 1; Z.stehS = 0; Z.e = V.mal(Q.dreh(Z.q, [0, 0, -1]), -1); } } else Z.stehS = 0; }
  else if (steht && gas >= 0) { Z.rueck = 0; Z.e = Q.dreh(Z.q, [0, 0, -1]); }
  return Z.rueck ? -gas : gas;
}
function steuern(dt) {
  Z.lenk = { x: 0, y: 0, r: 0, zieht: false };
  var i = E.lies(dt), k = i.kante, blatt = A.offen(), etwas = Object.keys(k).length || i.klick || i.schauT || Math.abs(i.lx) + Math.abs(i.ly) + Math.abs(i.mx) + Math.abs(i.my) + Math.abs(i.gas) + Math.abs(i.rad) > .001;
  if (etwas) { T.start(); P.taste = true; }
  if (blatt) { i.gas = i.zr = 0; /* in Listen wählen die Pfeile, sie sind dann kein Tempo */ if (k.rechts || k.minus || (blatt === 'log' && k.links)) A.zu(); if (blatt === 'name') { if (k.kr) A.nameWeiter(1); if (k.kl) A.nameWeiter(-1); if (k.unten) A.nameJa(); } if (blatt === 'highl') { if (k.selten || k.links) A.zu(); if (k.hoch) A.highl(A.hlListe, A.hlWahl - 1, A.hlHin); if (k.runter || k.kr) A.highl(A.hlListe, A.hlWahl + 1, A.hlHin); if (k.unten && A.hlListe[A.hlWahl]) A.hlHin(A.hlListe[A.hlWahl].key); } if (blatt === 'log' && A.logListe.length) { if (k.hoch) A.log(A.logListe, Math.max(0, A.logWahl - 1), A.logHin); if (k.runter || k.kr) A.log(A.logListe, Math.min(A.logListe.length - 1, A.logWahl + 1), A.logHin); if (k.unten) A.logHin(A.logListe[A.logWahl].key); } E.leer(); return; }
  if (zu()) { /* das Fenster geht mit dem Tempo mit wie im Flug von Hand, Blick und Fernglas kommen weich zur Mitte */
    Z.fovJ = (Z.fovJ || 1) + (1 - (Z.fovJ || 1)) * (1 - Math.exp(-dt * 2)); var fz = Z.v > 0 ? Z.fovT || 1 : 1 / (1 + .15 * Math.log2(K.phys.gamma(Z.w)) + .006 * Z.w); Z.fovT = (Z.fovT || 1) + (fz - (Z.fovT || 1)) * (1 - Math.exp(-dt * 1.6)); Z.fov = Math.PI / 3 * Z.fovJ * Z.fovT; Z.blickX *= Math.exp(-dt * 1.4); Z.blickY *= Math.exp(-dt * 1.4);
    if (k.ton) ton(); else if (k.voll) voll(); else if (etwas || P.fremd) zuEnde(); P.fremd = 0; E.leer(); return; }
  if (Z.film) { if (k.ton) { ton(); } else if (k.voll) voll(); else if (etwas) { filmEnde(); } E.leer(); return; }
  if (Z.modus === 'wahl') { if (k.unten) P.weiterreisen(); else if (k.rechts) P.neuAufbrechen(); else if (k.voll) voll(); E.leer(); return; }
  if (Z.modus === 'start') { if (k.ton) ton(); else if (k.voll) voll(); else if (k.runter) P.film(); else if (k.reise) P.zusehen(); else if (k.minus) A.hilfe(); else if (k.unten || i.klick) { if (Z.auf < 11) Z.auf = 11; else { aufbruchEnde(); P.los(); } } else if (i.gas > 0 || i.zieht() || Math.abs(i.lx) + Math.abs(i.ly) > .3 || k.rechts) aufbruchEnde(); E.leer(); return; }
  if (Z.modus === 'fall') { if (k.ton) ton(); if (k.voll) voll(); if (k.rechts && Z.fall.r > 1) { Z.modus = 'umlauf'; Z.nahAm = 0; Z.um = 2; Z.lv = 0; A.satz('Zurück auf sicheren Abstand.', 3); } E.leer(); return; }
  if (Z.modus === 'land') { steuernUnten(dt, i, k); E.leer(); return; }
  if (k.land) { landen(); E.leer(); return; }
  /* Lenken: träge, weicher Ausklang */
  var z = E.zieht(), f = Z.fovJ || 1, f2 = f * Math.pow(Z.fovT || 1, .7), /* bei hohem Tempo ist das Fenster enger, also dreht das Schiff ruhiger */ gx = i.lx * .95 * f2, gy = i.ly * .75 * f2, lenkt = Math.abs(i.lx) + Math.abs(i.ly) + Math.abs(i.roll) > .02 || (z === 1);
  if (lenkt && Z.modus !== 'frei') { if (Z.modus === 'umlauf' && (z === 1 || hierWunder())) { Z.schau = 1; } else frei(); }
  var D = Z.dreh; Z.lenk = { x: gx, y: gy, r: i.roll * .7, zieht: z === 1 || !!(i.mx || i.my) }; Z.mz[0] -= i.mx * Z.fov * 1.15; Z.mz[1] -= i.my * Z.fov * 1.15;
  /* Umschauen */
  Z.blickX += i.ux * Z.fov * 1.2 - i.rx * dt * 1.6 * f; Z.blickY += i.uy * Z.fov * 1.2 - i.ry * dt * 1.2 * f; Z.blickY = Math.max(-1.5, Math.min(1.5, Z.blickY)); blickHalt(i, lenkt); if (!i.rx && !i.ry && z !== 2 && !Z.blickFest && !Z.blickHalt) { var rk = heimRoll(dt); Z.blickX *= rk; Z.blickY *= rk; if (Math.abs(Z.blickX) + Math.abs(Z.blickY) < 1e-4) Z.blickX = Z.blickY = 0; }
  /* Tempo */
  var gas = i.gas * dt * 1.6 * (i.halt.r ? 2 : 1) + i.rad * .16, hw = hierWunder(); gas = rueckGas(gas, i, dt); if (gas && hw && hw.loch) { if (gas > 0 && !Z.nahAm) tiefer(); else if (gas < 0 && Z.nahAm) { Z.nahAm = 0; Z.schau = null; } else if (gas < 0 && lochR() > FERN * .9) { frei(); } } else if (gas) {
    if (Z.modus === 'umlauf') { frei(); Z.wunsch = 0; } Z.wunschFest = true;
    if (Z.v > 0) Z.vw = Math.max(1.02, Math.min(500, Z.vw * Math.exp(gas * .9)));
    else { var basis = Z.modus === 'auto' ? Z.wZiel : Z.wunsch; if (gas < 0 && Z.modus === 'frei') basis = Math.min(basis, Z.w * 1.02); basis = basis < 3.4e-5 ? (gas > 0 ? 3.4e-5 : 0) : basis * Math.exp(gas * 1.25 * (basis < .05 ? 1.5 : 1)); if (basis < 3.3e-5) basis = 0; Z.wunsch = Math.min(Z.rueck ? K.phys.w(.9) : K.WMAX, basis); if (Z.modus === 'auto') Z.wZiel = Math.max(.02, Z.wunsch);
      if (i.halt.r && i.zr && Z.w > K.WMAX * .985) { Z.mauer = (Z.mauer || 0) + dt; if (Z.mauer > 1.6) { Z.mauer = 0; Z.versuch = true; versuchAn(); } } else Z.mauer = 0; } }
  if (i.klick) { if (waehle(i.klick[0], i.klick[1])) Z.zielNeu = Z.zeit; else if (Z.modus !== 'auto') Z.ziel = Z.modus === 'umlauf' ? Z.ziel : null; Z.gewaehlt = true; }
  if (k.unten) { if (Z.modus === 'auto') { } else if (hw && Z.ziel && Z.ziel.stern.key === hw.key && !(Z.durch && Z.durch.fertig)) { tiefer(); } else if (Z.modus === 'umlauf' && Z.ziel && Z.kreis && Z.ziel.stern.key === Z.kreis.stern.key && (Z.ziel.p || null) === (Z.kreis.p || null)) { if (!Z.kreis.p && Z.sys && Z.sys.koerper.length) { P.los({ stern: Z.sys.stern, p: Y.schoenste(Z.sys, vielfalt) }); } else { Z.ziel = null; Z.vorschlag = null; biete(); if (!Z.ziel) waehle(); P.los(); } } else P.los(); }
  if (k.selten) selten(); if (k.rechts) { if (hw && hw.loch && Z.nahAm) { Z.nahAm = 0; Z.schau = null; A.satz('Zurück auf sicheren Abstand.', 3); } else if (Z.modus === 'auto' || Z.modus === 'umlauf') { frei(); A.satz('Du steuerst.', 2.5); } else Z.ziel = null; }
  if (k.oben) nenne(); if (k.links) logbuch(); if (k.plus) heim(); if (k.minus) A.hilfe(); if (k.hoch) P.versuch(); if (k.kr) weiter(1); if (k.kl) weiter(-1); if (k.runter) P.film(); if (k.reise) { P.zusehen(); E.leer(); return; } if (k.ton) ton(); if (k.voll) voll(); if (k.link) kopiere(); if (k.ruhe) document.body.classList.toggle('film');
  Z.fovJ = (Z.fovJ || 1) + ((i.lupe ? .16 : 1) - (Z.fovJ || 1)) * (1 - Math.exp(-dt * 5)); /* Bei hohem Tempo geht das Fenster ein Stück mit nach vorn */ if (!Z.bl || !Z.bl.f) { var ft = Z.v > 0 ? Math.max(.17, Math.min(1, 1.95 * Math.asin(Math.min(1, 1 / Z.v)))) : 1 / (1 + .15 * Math.log2(K.phys.gamma(Z.w)) + .006 * Z.w); Z.fovT = Z.bl && Z.schwarz < .01 ? ft : (Z.fovT || 1) + (ft - (Z.fovT || 1)) * (1 - Math.exp(-dt * 1.6)); } Z.fov = Math.PI / 3 * Z.fovJ * (Z.fovT || 1);
  /* wer mit dem Gamepad schaut, bekommt den Stern in der Mitte angeboten */
  if (Z.modus === 'frei' && !Z.gewaehlt && i.quelle !== 'maus' && i.quelle !== 'finger' && (P.pz = (P.pz || 0) + dt) > .35) { P.pz = 0; if (Math.abs(D[0]) + Math.abs(D[1]) < .15) { if (!waehle()) Z.ziel = null; } } if (lenkt && i.quelle !== 'maus' && i.quelle !== 'finger') Z.gewaehlt = false;
  E.leer();
}
function ton() { A.satz(T.schalte() ? 'Ton an' : 'Ton aus', 1.5); } function voll() { if (!document.documentElement.requestFullscreen) return; if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(function () {}); }
function nenne() { var hw = hierWunder(); if (hw) { if (hw.echt) { A.satz(hw.name + ' hat schon einen Namen.', 3); return; } A.name(hw.key, sp.namen[hw.key], function (n) { sp.namen[hw.key] = n; var l = sp.log.find(function (x) { return x.key === hw.key; }); if (l) l.name = n; sichere(); A.satz(n + '.\nSo heißt dieser Ort jetzt.', 5); }); $('name').querySelector('p').textContent = 'Wie soll dieser Ort heißen?'; return; } var p = (Z.modus === 'umlauf' && Z.kreis && Z.kreis.p) || (Z.nah && Z.nah.p && V.len(Z.nah.rel) < 60 * Z.nah.R ? Z.nah.p : null); if (!p) { A.satz('Flieg erst zu einer Welt, dann kannst du ihr einen Namen geben.', 4); return; } if (p.echt) { A.satz(P.name(Z.sys.stern, p) + ' hat schon einen Namen.', 3); return; } A.name(p.key, sp.namen[p.key], function (n) { sp.namen[p.key] = n; var l = sp.log.find(function (x) { return x.key === p.key; }); if (l) l.name = n; else P.schnappschuss = { key: p.key, name: n, satz: Y.satz(p), bord: Z.bord, heim: Z.heim, bild: '' }; sichere(); A.satz(n + '.\nSo heißt sie jetzt. Sie bleibt hier und wartet.', 5); }); }
function ausKey(k) { var a = String(k).split(':'), s = S.ausKey(a[0]); if (!s) return null; var y = sysVon(s), p = a[1] == null ? null : y.koerper.find(function (q) { return q.key === k; }); if (a[1] != null && !p) return null; return { stern: s, p: p }; }
P.ausKey = ausKey;
function logbuch() { A.log(sp.log.slice().reverse().map(function (x) { /* Name und Satz immer frisch aus dem Schlüssel: alte Einträge stehen noch auf Deutsch im Speicher */ var z = ausKey(x.key); return { key: x.key, bild: x.bild, bord: x.bord, heim: x.heim, name: z ? P.name(z.stern, z.p) : x.name, satz: z ? (z.p ? Y.satz(z.p) : wunder(z.stern) ? O.satz(z.stern) : '') : '' }; }), 0, function (k) { A.zu(); var z = ausKey(k); if (z) P.los(z); }); }
function heim() { if (Z.modus === 'fall') return; var z = ausKey(ZU); if (Z.ziel && Z.ziel.p && Z.ziel.p.key === ZU && Z.modus !== 'auto') { P.los(z); return; } Z.ziel = z; Z.gewaehlt = true; var p = P.preis(z); if (p.d < .1) { P.los(z); return; } A.satz('Dort drüben ist die Erde.\nKehrst du jetzt um, dauert die Reise für dich ' + A.dauer(p.bord) + '. Auf der Erde sind seit deinem Aufbruch dann ' + A.dauer(Z.heim + p.heim) + ' vergangen.\n' + E.namen().unten + ': heimfliegen', 11); }
function kopiere() { var t = location.href, e = document.createElement('textarea'); e.value = t; document.body.appendChild(e); e.select(); try { document.execCommand('copy'); A.satz('Link zu diesem Ort kopiert.', 3); } catch (x) {} e.remove(); }
/* ---------- Niedergehen ---------- */
/* geht es hier? Gibt die Welt zurück. Nebenbei wird still vorbereitet, was die Landung braucht */
/* im Umlauf zählt die Welt, die man umkreist, auch wenn gerade ein Mond näher vorbeizieht */
function beiWelt() { var p = Z.modus === 'umlauf' && Z.sys && Z.kreis && Z.kreis.stern.key === Z.sys.stern.key && Z.kreis.p; return p ? { p: p, R: p.R, rel: V.add(V.mal(K.weg(Z.ort, Z.sys.stern.ort), K.LJ), p.pos) } : Z.nah; }
P.landbar = function () { var k = beiWelt(), p = k && k.p; if (!p || Z.v > 0 || Z.bl || (Z.modus !== 'umlauf' && Z.modus !== 'frei')) return null; if (V.len(k.rel) > p.R * (p.ring ? 26 : 9) || Z.w > .02) return null; var v = B.vorrat[p.key]; return N.bereit(p) && v && v.fertig ? p : null; };
function landen() {
  if (hierWunder()) return tiefer();
  var p = P.landbar(); if (!p) { A.satz(Z.nah && Z.nah.p && V.len(Z.nah.rel) < 40 * Z.nah.R ? 'Noch ein Stück näher, dann können wir hinunter.' : 'Flieg erst zu einer Welt. Dann kannst du dort landen.', 4); return false; }
  if (!N.beginne({ sys: Z.sys, p: p, t: zt(), rel: beiWelt().rel, q: kamQ(), winkel: (Z.zeit * .0011) % 6.283 })) return false;
  Z.blickX = Z.blickY = 0; Z.om = [0, 0, 0]; Z.modus = 'land'; Z.w = Z.wunsch = 0; Z.ljs = 0; Z.nachher = null; Z.kreis = { stern: Z.sys.stern, p: p, seite: (Z.kreis && Z.kreis.p === p && Z.kreis.seite) || 1 }; Z.ziel = { stern: Z.sys.stern, p: p }; Z.gesagtU = 0; if (!Z.film) A.satz(N.riese(p) ? 'Hier gibt es keinen Boden.\nWir tauchen in die Wolken.' : 'Es geht hinunter.', 5); return true;
}
P.landen = landen;
function hinauf() { var L = N.C(); if (!L || L.phase === 'hoch') return; N.hoch(); if (!Z.film) A.satz('Zurück ins All.', 3); }
P.hinauf = hinauf;
var steuer = {};
function steuernUnten(dt, i, k) {
  var z = E.zieht(), f = Z.fovJ || 1, m = Z.fov * .69 / dt; steuer = { gier: i.lx * .8 * f - i.mx * m, nick: -i.ly * .6 * f + i.my * m, gas: (i.gas * 1.0 * (i.halt.r ? 1.8 : 1) + i.rad * .12 / dt) * dt, steh: (k.unten || (i.klick && i.quelle === 'finger')) && N.C().phase === 'flug' && !N.C().riese };
  Z.blickX += i.ux * Z.fov * 1.2 - i.rx * dt * 1.6 * f; Z.blickY = Math.max(-1.4, Math.min(1.4, Z.blickY + i.uy * Z.fov * 1.2 - i.ry * dt * 1.2 * f)); blickHalt(i, Math.abs(i.lx) + Math.abs(i.ly) > .02 || z === 1); if (!i.rx && !i.ry && z !== 2 && !N.C().steht && !Z.blickHalt) { var rk = heimRoll(dt); Z.blickX *= rk; Z.blickY *= rk; }
  if (k.land || k.rechts) hinauf(); if (k.oben) nenne(); if (k.links) logbuch(); if (k.plus) heim(); if (k.minus) A.hilfe(); if (k.hoch || k.kr || k.kl || k.selten) hinauf(); if (k.runter) { P.film(); return; } if (k.reise) { P.zusehen(); return; } if (k.ton) ton(); if (k.voll) voll(); if (k.link) kopiere(); if (k.ruhe) document.body.classList.toggle('film');
  Z.fovJ = (Z.fovJ || 1) + ((i.lupe ? .16 : 1) - (Z.fovJ || 1)) * (1 - Math.exp(-dt * 5)); Z.fovT = (Z.fovT || 1) + (1 - (Z.fovT || 1)) * (1 - Math.exp(-dt * 1.6)); Z.fov = Math.PI / 3 * Z.fovJ * Z.fovT;
}
function landflug(dt) {
  var L = N.C(), p = L.p; Z.raff += (1 / K.JAHR - Z.raff) * Math.min(1, dt * 3); naehe(); uhr(dt, Z.raff, 1); if (Z.film) steuer = { ruhig: true, gier: .018 };
  N.schritt(dt, zt(), steuer); steuer = {}; L = N.C(); Z.ort = K.plus(Z.sys.stern.ort, V.mal(V.sub(p.pos, L.rel), 1 / K.LJ)); Z.q = L.lage; Z.e = Q.dreh(Z.q, [0, 0, -1]); Z.ljs = 0;
  if (L.phase === 'flug' && !Z.gesagtU) { Z.gesagtU = 1; if (!Z.film) { A.satz(P.name(Z.sys.stern, p) + '\n' + N.wo(L), p.echt ? 10 : 7); A.kurz(10); stand(p.key); } }
  if (Z.film && L.phase === 'flug' && L.standT > (Z.film.unten || 15)) N.hoch();
  if (N.oben()) { N.ende(); Z.modus = 'umlauf'; Z.um = 0; Z.schau = null; naehe(); if (Z.film) Z.film.warte = Math.max(0, (Z.film.halt || 8) - 3); var n = Z.nachher; Z.nachher = null; if (n) P.los(n); }
}
P.vonVorn = function () { A.zu(); sp.stand = null; sichere(); location.href = location.pathname + '?l=de&zahl=' + S.zahl; };
P.neuesUniversum = function () { location.href = location.pathname + '?l=de&zahl=' + (1 + Math.floor(Math.random() * 9e9)); };
/* ---------- Aufbruch am Saturn ---------- */
function aufbruchLage(a) { /* a = Winkel aus der Schattenmitte */
  var sy = Z.sys, sa = sy.planeten[5], er = sy.planeten[2], s = V.norm(V.mal(sa.pos, -1)), ax = Y.achse(sy, sa), ze = V.norm(V.sub(er.pos, sa.pos)), q = V.norm(V.sub(ze, V.mal(s, V.dot(ze, s)))), k = 4.15; /* zur Erde hin öffnen */
  var ob = V.kreuz(s, q); if (V.dot(ob, ax) < 0) ob = V.mal(ob, -1);
  var d = V.norm(V.add(V.add(V.mal(s, -Math.cos(a)), V.mal(q, Math.sin(a))), V.mal(ob, .035))); Z.ort = K.plus(K.plus(sy.stern.ort, V.mal(sa.pos, 1 / K.LJ)), V.mal(d, sa.R * k / K.LJ));
  var hin = V.mal(d, -1), zi = V.norm(V.misch(hin, s, .42)); return Q.blick(zi, V.norm(V.add(ax, V.mal(ob, .4))));
}
P.aufbruch = function () { N.ende(); setzSys(S.echte[0]); Z.modus = 'start'; Z.auf = 0; orte(); Z.q = aufbruchLage(.1); Z.schwarz = 0; Z.w = Z.wunsch = 0; naehe(); };
function aufbruch(dt) {
  var t0 = Z.auf; Z.auf += dt * (Z.film ? 1.15 : 1); var t = Z.auf, a = .105 + .175 * (1 - Math.exp(-Math.pow(t / 13, 2.0))) + .0009 * t; orte(); Z.q = aufbruchLage(a); naehe(); Z.schwarz = Math.min(1, Math.max(0, (t - .4) / 4)); ticke(dt / K.JAHR, dt / K.JAHR); Z.e = Q.dreh(Z.q, [0, 0, -1]);
  Z.heimMarke = t > 7.5 && t < 17;
  if (Z.film) return; function bei(x) { return t0 < x && t >= x; }
  if (bei(15)) { A.satz('Los geht’s.\n' + E.namen().unten + ': los' + (sp.stand && sp.stand.key !== ZU ? ' · ' + E.namen().links + ': Logbuch' : ''), 7); A.kurz(12); biete(); }
  if (bei(23)) { biete(true); }
}
function aufbruchEnde() { if (Z.modus !== 'start') return; Z.modus = 'frei'; Z.schwarz = 1; Z.heimMarke = false; Z.w = 0; Z.wunsch = 0; if (!Z.ziel) biete(); }
/* einen schönen, unberührten Stern in der Nähe anbieten */
function biete(sagen) {
  if (!Z.vorschlag || Z.vorschlag.von !== (Z.sys && Z.sys.stern.key)) { var l = [], von = Z.sys && Z.sys.stern.key; S.jeder(function (x, y, z, d2, T1, L, s, n) { if (d2 < (von === 'sol' ? 700 : 260) && d2 > 1 && 4.83 - 2.5 * Math.log10(L / d2 * 1063.8) < 10) l.push([s, n, d2]); }); var b = null, bw = -99; l.slice(0, 160).forEach(function (q) { var st = S.hole(q[0], q[1]); if (!st || st.key === von) return; var y = Y.aus(st), p = Y.schoenste(y, vielfalt); if (!p || sp.log.some(function (e) { return e.key === p.key; })) return; var w = Y.wert(p) - vielfalt(p) - Math.sqrt(q[2]) * .05 + (st.T > 3900 ? .8 : 0) + y.planeten.length * .06 + (p.art === P.letzteArt ? -2.2 : 0); if (w > bw) { bw = w; b = { stern: st, p: p }; } }); Z.vorschlag = { von: von, z: b }; }
  if (Z.vorschlag.z) { Z.ziel = { stern: Z.vorschlag.z.stern, p: Z.vorschlag.z.p }; P.letzteArt = Z.ziel.p.art; Z.gewaehlt = true; if (sagen) A.satz(A.strecke(V.len(zielWeg(Z.ziel))) + '. Dort war noch nie jemand.\n' + E.namen().unten + ': hinfliegen', 8); }
}
P.biete = biete;
/* gerade Gesehenes nicht gleich noch einmal */
P.gesehen = []; function vielfalt(p) { var m = 0; P.gesehen.forEach(function (g, i) { if (g.art === p.art) m += 1.7 - i * .3; if (g.ring && p.ring) m += 1.2 - i * .2; }); return m; }
/* ---------- Vorführung: fliegt allein ---------- */
P.film = function () { A.zu(); A.satz(''); A.kurzWeg(); document.body.classList.add('film'); Z.film = { t: 0, i: 0, warte: 0 }; Z.eile = 2; Z.versuch = false; if (Z.modus !== 'start') { Z.film.i = 1; Z.film.warte = Z.modus === 'umlauf' ? 1 : 0; if (Z.modus === 'frei') { Z.w = Math.min(Z.w, 1); } } };
P.stationen = [{ ort: '0.3334.8.-1.0:0', land: 1 }, { ort: '0.3334.8.-1.0:2' }, { ort: '0.3334.8.-1.0', halt: 7 }, { ort: 'L.0', b: .9995 }, { ort: '1.667.0.-1.6:0m0', versuch: true, v: 20, halt: 11 }, { ort: '0.3336.6.1.1:3', b: .999 }, { ort: '0.3337.8.2.1:0', b: .999, land: 1 }];
function film(dt) {
  var f = Z.film; if (!f) return; if (f.zu) { zuTakt(dt); return; } f.t += dt;
  if (Z.modus === 'start') { if (Z.auf > 16.5) { Z.modus = 'frei'; Z.schwarz = 1; Z.heimMarke = false; f.i = 0; naechste(); } return; }
  if (Z.modus === 'frei' && !Z.bl) { naechste(); return; }
  if (Z.modus === 'land' || Z.modus === 'fall') return;
  var hw = hierWunder(); if (hw) { f.warte += dt; if (hw.loch) { if (!Z.nahAm && f.warte > 24) tiefer(); else if (Z.nahAm && Z.nahT > 11) lassLos(); } else if (!Z.durch) { if (f.warte > 8.5) tiefer(); } else if (Z.durch.fertig && Z.durch.zeit > 7) { f.warte = 0; naechste(); } return; }
  if (Z.modus === 'umlauf') { f.warte += dt; if (f.land && f.warte > 4.5) { if (P.landbar()) { f.land = 0; landen(); return; } if (f.warte < 22) return; f.land = 0; } if (f.warte > (f.halt || 8)) { f.warte = 0; naechste(); } } else f.warte = 0;
}
function naechste() {
  var f = Z.film, st = P.stationen[f.i], z = null; Z.versuch = false; Z.wFilm = K.phys.w(.99); f.halt = 8.5;
  if (st && f.vonVorn) { z = ausKey(st.ort); Z.versuch = !!st.versuch; if (st.v) Z.vw = st.v; if (st.b) Z.wFilm = K.phys.w(st.b); f.halt = st.halt || 8.5; } f.land = 0; if (st && f.vonVorn) f.land = st.land ? 1 : 0; f.unten = (st && f.vonVorn && st.unten) || 15; f.i++;
  if (!z && f.i % 6 === 3) { var wl = O.um(Z.ort).find(function (e) { return !(f.war || {})[e.s.key] && e.d < 3000; }); if (wl) { z = { stern: wl.s, p: null }; f.war = f.war || {}; f.war[wl.s.key] = 1; if (wl.d > 400) { Z.versuch = true; Z.vw = 20; } } }
  if (!z) { var l = Z.sys ? Z.sys.koerper.filter(function (p) { return p !== (Z.ziel && Z.ziel.p) && Y.wert(p) > 2.2 && !(f.war || {})[p.key]; }) : []; if (l.length && f.i % 2 === 0) { l.sort(function (a, b) { return Y.wert(b) - Y.wert(a); }); z = { stern: Z.sys.stern, p: l[0] }; } else { Z.vorschlag = null; biete(); z = Z.ziel; Z.versuch = f.i % 5 === 0; Z.vw = 6; } }
  f.war = f.war || {}; if (z && z.p) { if (f.war[z.p.key] && !st) f.war = {}; f.war[z.p.key] = 1; sp.logFilm = 1; } if (!(st && f.vonVorn) && z && z.p && f.i % 3 === 0) f.land = 1; if (z) P.los(z);
}
/* ---------- Nur zusehen ----------
   Das Schiff reist allein, mit demselben ruhigen Flug wie von Hand, nur mit langsameren Schwenks. Wohin und welcher Text: zusehen.js. Jede Eingabe beendet es
   (außer M für den Ton und F für den ganzen Schirm). Start: Taste R, Knopf „Nur zusehen“, ?zusehen=1; &rein=1 nur Bild und Tafel, &rein=2 nur Bild mit einer kleinen Zeile (Zeitraffer, gemalt oder gerechnet), &rein=3 ganz ohne Schrift, &saat=7 feste Reihenfolge. */
var ZS = U.zusehen;
function zu() { return !!(Z.film && Z.film.zu); }
function merkeSpieler() { /* wo der Spieler war, damit er genau dorthin zurückkommt */
  if (P.still) return null; if (Z.modus === 'start') return { anfang: 1 }; var k = (Z.modus === 'umlauf' || Z.modus === 'land' || Z.modus === 'fall') && Z.kreis ? (Z.kreis.p || Z.kreis.stern).key : null;
  return { key: k, ort: K.ort(Z.ort.c, Z.ort.o), q: Z.q.slice(), bord: Z.bord, heim: Z.heim };
}
P.zusehen = function () {
  if (zu() || Z.modus === 'wahl') return; var her = merkeSpieler(), rein = +arg.get('rein') || 0, c = document.body.classList; if (Z.film) filmEnde(); if (Z.modus === 'land' || Z.modus === 'fall') { Z.film = { zu: 1 }; P.springe({ stern: Z.kreis.stern, p: Z.kreis.p }); auf(); }
  A.zu(); A.satz(''); A.kurzWeg(); $('marke').hidden = true; c.add('film', 'zusehen'); c.toggle('rein', rein > 0); c.toggle('still', rein === 2); c.toggle('leer', rein > 2);
  Z.film = { zu: 1, t: 0, reise: 0, da: 0, zeit: 0, aus: 1, ziele: 0, not: 0, her: her }; Z.eile = 1; Z.wFilm = 0; Z.versuch = false; Z.wunschFest = false; Z.schau = null; Z.hinaus = 0; Z.durch = null; if (Z.modus === 'auto') Z.modus = 'frei';
  ZS.nur = arg.get('nur') === 'highlights'; ZS.neu(arg.get('saat') ? +arg.get('saat') : Date.now() % 2147483647);
};
function auf() { Z.bl = { t: EIN + DUNKEL, f: null }; Z.schwarz = 0; }
function zuEnde() {
  var f = Z.film, h = f.her; Z.film = null; Z.versuch = Z.v > 0; Z.wunschFest = false; document.body.classList.remove('film', 'zusehen', 'rein', 'still', 'leer');
  if (!h) { if (Z.modus === 'start') aufbruchEnde(); else { if (Z.modus === 'umlauf') Z.w = Math.min(Z.w, 1e-3); frei(); } Z.ziel = null; A.satz('Du steuerst.', 3); A.kurz(9); return; }
  if (h.anfang) { Z.bord = Z.heim = 0; Z.ziel = null; Z.v = 0; P.aufbruch(); return; }
  Z.bord = h.bord; Z.heim = h.heim; var z = h.key && ausKey(h.key); if (z) P.springe(z); else { Z.ort = h.ort; Z.q = h.q; Z.om = [0, 0, 0]; Z.sys = null; Z.ziel = null; S.verstecke(null); S.folge(Z.ort, true); Z.modus = 'frei'; Z.w = Z.wunsch = Z.v = 0; nb = null; suche(true); naehe(); A.satz('Hier warst du.', 4); }
  B.milch(Z.ort, 0, true); auf(); A.kurz(8);
}
function zuWeiter() {
  var f = Z.film, hier = Z.kreis && Z.modus === 'umlauf' ? Z.kreis : null, z = null, i; for (i = 0; i < 5 && !z; i++) z = ausKey(ZS.naechstes(Z.ort, hier)); if (!z) z = ausKey(ZU);
  /* die Uhr der Bilder läuft in engen Zahlen: zwischen den Sternen wieder von vorn */ if (Z.zeit > 3600 && !Z.sys) { Z.zeit = 0; P.sagT = 0; }
  f.reise = 0; f.da = 0; f.aus = 1; f.zeit = 0; f.ziele++; f.tafel = 0; P.los(z); f.weit = Z.ab.d;
}
/* sollte ein Flug je hängen: dunkel werden und am nächsten Ziel wieder aufgehen */
function zuNot() {
  var f = Z.film, z = ausKey(ZS.naechstes(K.SONNE, null)) || ausKey(ZU); f.not++; f.da = 0; f.reise = 0; f.ziele++; f.tafel = 0; if (!isFinite(Z.bord + Z.heim)) Z.bord = Z.heim = 0; Z.t = 0; Z.wr = Z.vr = 0; Z.dreh = [0, 0, 0]; Z.gl = [0, 0]; Z.lv = 0; Z.fovT = Z.fovJ = 1; Z.durch = null; P.springe(z); auf();
}
function zuTakt(dt) {
  var f = Z.film, h, s; f.t += dt; if (Z.modus === 'auto') { h = Math.asinh(Z.w); f.wr = (h - (f.we || h)) / dt; f.we = h; }
  if (Z.modus === 'start') { if (Z.auf > 16.5) { Z.modus = 'frei'; Z.schwarz = 1; Z.heimMarke = false; Z.w = 0; zuWeiter(); } return; }
  if (!isFinite(Z.w + Z.raff + Z.q[0] + Z.ort.o[0] + Z.ort.o[1] + Z.ort.o[2] + Z.e[0] + Z.bord + Z.heim + Z.om[0] + Z.om[1] + Z.om[2])) { zuNot(); return; }
  if (Z.modus === 'frei') { if (!Z.bl) zuWeiter(); return; }
  if (Z.modus === 'auto') { f.reise += dt; if (f.reise > RUH.not && !Z.bl) zuNot(); return; }
  if (Z.modus !== 'umlauf') return; s = Z.kreis.stern; h = Z.kreis.p ? (Z.kreis.p.ring ? RUH.ring : RUH.welt) : s.galaxie ? RUH.galaxie0 : RUH.stern; var hs = szene(); if (hs) h = hs.dauer; if (!f.da) { /* angekommen wird mitten im Bild: das Bremsen für den Rest des Bildes nachholen, sonst stockt es einmal */ if ((s.nebel || s.galaxie) && f.ziele && f.wr < 0 && f.we > .01) Z.w = Math.max(1e-3, Math.min(Z.w, Math.sinh(Math.max(0, f.we + f.wr * dt)))); f.da = 1; f.zeit = !f.ziele && !s.loch && !s.nebel && !hs ? h - 5.5 : 0; /* wer schon irgendwo kreist, wartet nicht erst lange */ f.aus = 1; } var t0 = f.zeit; f.zeit += dt; function bei(x) { return t0 < x && f.zeit >= x; }
  if (bei(.5)) { f.text = ZS.tafel(s, Z.kreis.p); f.tafel = 1; }
  if (s.loch) { if (bei(RUH.lochNah - 4)) f.tafel = 0; if (bei(RUH.lochNah)) { Z.nahAm = 1; Z.nahT = 0; f.nah = 1; }
    if (Z.nahAm && Z.nahT > RUH.lochBleib) { Z.nahAm = 0; f.zur = f.zeit; } if (f.zur) { f.aus = 1 - sm(8, 12, f.zeit - f.zur); if (lochR() > 14 && f.zeit > f.zur + 12 || f.zeit > f.zur + 40) { f.zur = f.nah = 0; zuWeiter(); } } return; }
  if (s.nebel) { if (bei(RUH.tafelW)) f.tafel = 0; if (bei(RUH.nebelAb)) hindurch(s); if (Z.durch && Z.durch.fertig && Z.durch.zeit > 6 && (Z.w < .01 || Z.durch.zeit > 62) || f.zeit > RUH.nebelAb + RUH.durch + 70) zuWeiter(); return; }
  if (bei(hs && hs.tafelBis || h - 7)) f.tafel = 0; f.aus = 1 - sm(h - 5, h - .5, f.zeit); if (f.zeit > h) zuWeiter();
}
/* ---------- Belichtung ---------- */
function belichte(dt) {
  var h = 0, st = 0; if (Z.sys && !Z.sys.loch) { var r = V.mal(K.weg(Z.ort, Z.sys.stern.ort), K.LJ), vorn = Q.dreh(kamQ(), [0, 0, -1]); Z.sys.koerper.forEach(function (p) { var o = V.add(r, p.pos), d = V.len(o), an = Math.asin(Math.min(1, p.R / d)), n = V.mal(o, 1 / d), ph = .5 + .5 * V.dot(n, V.norm(p.pos)); h = Math.max(h, sm(.03, .4, an) * sm(.06, .6, ph) * sm(-.1, .6, V.dot(n, vorn) + an)); }); var ds = V.len(r), a = Math.asin(Math.min(1, Z.sys.d.R / ds)); st = sm(.004, .2, a) * sm(.3, .8, V.dot(V.norm(r), vorn)); }
  var ziel = 1 - .72 * h; ziel *= 1 - .95 * st; var L = N.C(); Z.belB = 1; if (L && L.hell != null) { var tag = Math.min(1, L.hell); ziel += (1 - (L.luftAn ? .995 * Math.min(1, tag * 1.7) : .5 * tag) - ziel) * L.f; var bz = (1 + .9 * (1 - sm(0, .5, tag)) + 5.5 * (1 - sm(0, .16, tag)) * sm(.5, 1, L.f)) * (L.riese ? 1 : 1 - .42 * sm(.5, .88, L.weiss) * sm(.1, .5, tag)); Z.belBg = Z.belBg ? Z.belBg * Math.pow(bz / Z.belBg, Math.min(1, dt * .9)) : bz; Z.belB = Z.belBg; } if (!isFinite(Z.bel)) Z.bel = 1; if (isFinite(ziel)) Z.bel += (ziel - Z.bel) * Math.min(1, dt * 1.1); Z.belW = 1;
  Z.belM = 1 + .7 * (Z.v > 0 ? 1 : 1 - 1 / K.phys.gamma(Z.w));
}
function sm(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
/* ---------- Bild und Anzeige ---------- */
P.bild = function () {
  var sb = schau();
  B.zeichne({ ort: Z.ort, q: kamQ(), fov: Z.fov, w: sb.w, v: sb.v, e: Z.e, sys: Z.sys, t: zt(), bel: Z.bel, belB: Z.belB, belW: Z.belW, belM: Z.belM * (Z.hlM || 1), schwarz: Z.schwarz * Z.hlAb, zeit: Z.zeit, dt: Z.dt || .016, ljs: Z.ljs, eilig: Z.film && !zu() || Z.modus === 'auto', loch: lochBild(), nebelZiel: Z.modus === 'fall' ? nachher(Z.kreis.stern) : Z.ziel && Z.ziel.stern.nebel ? Z.ziel.stern : null, galaxieZiel: Z.ziel && Z.ziel.stern.galaxie ? Z.ziel.stern.galaxie.nr : null });
  if (Z.ziel && Z.ziel.p && Z.modus === 'auto' && V.len(zielWeg(Z.ziel)) < 6) B.brauche(Z.ziel.p, 1024, false);
  if (P.schnappschuss) { var s = P.schnappschuss; P.schnappschuss = null; s.bild = B.kleinbild(); if (!sp.log.some(function (l) { return l.key === s.key; })) { sp.log.push(s); if (sp.log.length > 400) sp.log.shift(); } sichere(); }
};
/* alles, was bord.js braucht, in einem Stück. Längen in Lj, kR in Lj */
P.lage = function (kq) {
  var so = S.echte[0], h = K.weg(Z.ort, K.SONNE), k = Z.modus === 'umlauf' || Z.modus === 'fall' ? Z.kreis : null, z = Z.modus === 'auto' && Z.ab ? Z.ziel : null, L = { Z: Z, kq: kq, film: !!Z.film, land: Z.modus === 'land' ? N.C() : null, kreis: k };
  if (V.len(h) < .5) { var sy = sysVon(so), er = sy.planeten[2]; h = V.add(h, V.mal(Z.sys === sy ? er.pos : Y.ort(sy, er, zt()), 1 / K.LJ)); } L.heimV = h; L.heim = V.len(h);
  if (k) { var d = sysVon(k.stern).d; L.kv = zielWeg(k); L.kR = (k.p ? k.p.R : d.R) / K.LJ; L.kw = k.stern.loch && !k.p ? (function (r) { return LI.dunkel(r, 1 / Math.sqrt(r)); })(V.len(L.kv) * K.LJ / k.stern.loch.rs) : Math.asin(Math.min(1, L.kR / V.len(L.kv))); L.ring = k.p && k.p.ring ? k.p.ring.a : 1; L.versatz = k.p && k.p.ring ? 1.3 : .8; L.loch = !!k.stern.loch && !k.p; L.punkt = !!(k.stern.nebel || k.stern.galaxie); L.ortAn = zu() ? !!Z.film.tafel : Z.modus === 'umlauf'; L.tafel = function () { return ZS.tafel(k.stern, k.p); }; }
  var hs = szene(); if (hs) { L.zeit = hs.zeitText(HL.T); if (hs.key === 'sol:5m0') L.versatz = .4; L.links = !!hs.tafelLinks; L.szene = !!hs.szene; if (hs.szene && hs.tafelBis && HL.T.t > hs.tafelBis) L.ortAn = false; if (hs.key === 'H.s2') L.punkt = true; }
  if (z) { L.hl = HL.von(z.stern, z.p); L.ziel = z; L.ab = Z.ab; L.d = V.len(zielWeg(z)) * 1; L.d0 = Z.ab.d; L.e0 = V.len(aussicht(z).v) / K.LJ; }
  return L;
};
P.anzeige = function () {
  var kq = { X: Q.dreh(kamQ(), [1, 0, 0]), Y: Q.dreh(kamQ(), [0, 1, 0]), Z: Q.dreh(kamQ(), [0, 0, 1]), e: Z.e, w: Z.w, v: Z.v }, sb = schau(); kq.w = sb.w; kq.v = sb.v; A.zeige(Z); U.bord.takt(Z.dt || .016, P.lage(kq));
  var ruhe = performance.now() - Math.max(E.zuletzt, P.geladen) > 4500 && !A.offen(), kl = document.body.classList; if (Z.modus === 'wahl') ruhe = false; kl.toggle('wahl', Z.modus === 'wahl'); if (Z.film || Z.modus === 'start') ruhe = Z.modus === 'start' ? Z.auf < 15 || performance.now() - E.zuletzt > 4500 : true; kl.toggle('ruhig', ruhe); kl.toggle('uhr', Z.modus !== 'start');
  if (Z.ziel && !Z.film && Z.modus !== 'start' && Z.modus !== 'land' && Z.modus !== 'auto' && !(Z.modus === 'umlauf' && Z.kreis && Z.ziel.stern.key === Z.kreis.stern.key && (Z.kreis.p || null) === (Z.ziel.p || null))) {
    var r = zielWeg(Z.ziel), d = V.len(r), p = B.projiziere(kq, V.mal(r, 1 / d)); A.marke('marke', p, true); var x = P.preis(Z.ziel), s = Z.ziel.stern, b = A.strecke(d), c = Z.modus === 'auto' ? '' : (d > .1 ? A.dauer(x.bord) + ' an Bord · ' + A.dauer(x.heim) + ' auf der Erde' + (x.v ? ' (was wäre, wenn)' : '') : ''); if (!Z.ziel.p) b += ' · ' + (Z.ziel.art || (Z.ziel.art = Y.sternart(s, Y.stern(s)))); A.ziel(P.name(s, d > .1 && Z.ziel.p && Z.ziel.p.key !== ZU && !sp.namen[Z.ziel.p.key] ? null : Z.ziel.p), b, c, Z.modus !== 'auto');
  } else A.marke('marke', null);
  var kn = $('landen'), La = Z.modus === 'land' ? N.C() : null, lb = !La && !Z.film && Z.modus !== 'start' && Z.modus !== 'wahl' ? P.landbar() : null, hw = hierWunder(), lt = Z.film ? '' : hw ? (hw.loch ? (!Z.nahAm ? E.namen().land + ': näher heran' : lochR() < 1.2 ? E.namen().land + ': loslassen und fallen' : '') : hw.galaxie ? E.namen().land + (hw.galaxie.nr ? ': hineinfliegen' : ': zurück zur Erde') : Z.durch && !Z.durch.fertig ? '' : E.namen().land + ': langsam hindurch, ' + A.dauer(P.durchDauer(hw))) : La ? (La.phase === 'hoch' ? '' : E.namen().land + ': zurück ins All') : lb ? E.namen().land + (N.riese(lb) ? ': eintauchen' : ': landen') : ''; if (P.lt !== lt) { P.lt = lt; if (lt) kn.textContent = E.text(lt); kn.classList.toggle('da', !!lt); } kl.toggle('unten', !!La); kl.toggle('fallt', Z.modus === 'fall');
  if (Z.heimMarke && Z.sys && Z.sys.sol) { var h = V.norm(V.add(V.mal(K.weg(Z.ort, Z.sys.stern.ort), K.LJ), Z.sys.planeten[2].pos)); A.marke('heim', B.projiziere(kq, h)); } else A.marke('heim', null);
};
/* ---------- Schleife ---------- */
var letzt = 0, bz = [], gut = 0;
function lauf(t) { requestAnimationFrame(lauf); if (P.halt) return; var dt = Math.min(.05, Math.max(.001, (t - letzt) / 1000)); if (letzt && t > letzt) { bz.push(t - letzt); if (bz.length > 150) bz.shift(); } letzt = t; P.schritt(dt); P.bild(); P.anzeige(); waechter(); }
/* Auflösung sanft anpassen, damit es flüssig bleibt */
function waechter() {
  var am = Z.modus === 'land'; if (bz.length < (am ? 90 : 150) || document.hidden || P.fest) return;
  var s = bz.slice().sort(function (a, b) { return a - b; }), n = s.length, m = s[n >> 1], h = s[Math.floor(n * .9)], zu = 0; s.forEach(function (x) { if (x > 21) zu++; }); bz = [];
  /* über dem Boden zählt jedes ausgelassene Bild: lieber etwas weicher als ruckelnd */
  var tief = am ? .42 : .5, eng = m > 19.5 || (am && zu > n * .10);
  if (eng && m < 60 && B.guete > tief) { B.guete = Math.max(tief, B.guete * (m > 19.5 ? .85 : .93)); gut = -8; } else if (h < 17.6 && B.guete < (Z.modus === 'umlauf' ? P.gmax : .5) && ++gut > 3 && !am) { B.guete = Math.min(P.gmax, B.guete * 1.08); gut = 0; }
  P.fps = 1000 / m;
}
P.beginne = function () {
  P.geladen = performance.now(); var za = +arg.get('zahl'); if (za > 0 && za < 9e15) S.zahl = Math.floor(za);
  try { S.bau(); lade(); Z.ort = K.plus(K.SONNE, [1e-3, 0, 0]); B.guete = Math.min(1, 1.5 / Math.min(2, devicePixelRatio || 1)); P.gmax = B.guete; if (arg.get('guete')) { B.guete = +arg.get('guete'); P.fest = true; } B.start($('bild')); }
  catch (e) { $('fehler').hidden = false; $('fehler').textContent = 'Dieser Browser kann das Bild nicht zeichnen. Bitte versuch es mit einem aktuellen Browser auf einem anderen Gerät.'; console.error(e); return; }
  $('bild').addEventListener('webglcontextlost', function (e) { e.preventDefault(); P.halt = true; setTimeout(function () { location.reload(); }, 800); });
  E.verbinde($('bild')); A.regler(); $('los').onclick = function () { T.start(); P.los(); }; $('blog').onclick = logbuch; $('bselten').onclick = function () { E.zuletzt = performance.now(); T.start(); selten(); }; $('landen').onclick = function () { E.zuletzt = performance.now(); T.start(); if (Z.modus === 'land') hinauf(); else landen(); }; $('bzu').onclick = $('wzu').onclick = function () { if (Z.modus === 'wahl') { location.href = location.pathname + '?l=de&zusehen=1&zahl=' + S.zahl; return; } E.zuletzt = performance.now(); T.start(); this.blur(); P.zusehen(); }; $('bhilfe').onclick = A.hilfe; $('bweiter').onclick = function () { E.zuletzt = performance.now(); T.start(); weiter(1); }; $('bname').onclick = nenne; $('bton').onclick = function () { E.zuletzt = performance.now(); T.start(); ton(); }; $('bmenu').onclick = function () { E.zuletzt = performance.now(); $('oben').classList.toggle('auf'); }; $('oben').addEventListener('click', function (e) { if (e.target.id !== 'bmenu') $('oben').classList.remove('auf'); }); $('bheim').onclick = function () { if (Z.modus === 'start') aufbruchEnde(); heim(); }; $('versuch').onclick = function (e) { e.stopPropagation(); P.versuch(); };
  var rg = $('regler'), zi = false; function stell(e) { var r = rg.getBoundingClientRect(), x = A.vonStelle((r.bottom - e.clientY) / r.height); E.zuletzt = performance.now(); if (Z.modus === 'umlauf') frei(); Z.wunschFest = true; if (x.v) { Z.vw = Math.max(1.05, x.v); if (Z.v <= 0 && !Z.versuch) P.versuch(true); } else { if (Z.v > 0) { P.versuch(false); } Z.versuch = false; Z.wunsch = x.w; if (Z.modus === 'auto') Z.wZiel = Math.max(.02, x.w); } } rg.addEventListener('pointerdown', function (e) { if (e.target.id === 'versuch') return; zi = true; rg.setPointerCapture(e.pointerId); stell(e); }); rg.addEventListener('pointermove', function (e) { if (zi) stell(e); }); rg.addEventListener('pointerup', function () { zi = false; });
  addEventListener('pagehide', standFrei); document.addEventListener('visibilitychange', function () { if (document.hidden) standFrei(); });
  var ziel = arg.get('ort') && ausKey(arg.get('ort')); S.folge(Z.ort, true);
  addEventListener('keydown', function (e) { if (zu() && !e.metaKey && !e.ctrlKey && !e.altKey && !/^(Shift|Control|Alt|Meta|CapsLock|F\d+$)/.test(e.key) && e.code !== 'KeyM' && e.code !== 'KeyF') P.fremd = 1; });
  if (+arg.get('zusehen')) { /* der Spielstand bleibt unberührt */ P.still = true; P.aufbruch(); P.zusehen(); }
  else if (arg.get('vorfuehrung')) { P.aufbruch(); P.film(); Z.film.vonVorn = true; }
  else if (ziel) { if (sp.stand && sp.stand.key === arg.get('ort')) { Z.bord = sp.stand.bord; Z.heim = sp.stand.heim; if (sp.stand.start) A.start = new Date(sp.stand.start); } P.springe(ziel); A.kurz(8); }
  else if (sp.stand && sp.stand.heim > 1e-3) { P.aufbruch(); Z.modus = 'wahl'; $('wahl').hidden = false; $('wstand').textContent = A.dauer(sp.stand.bord) + ' an Bord, ' + A.dauer(sp.stand.heim) + ' auf der Erde' + (sp.stand.key ? '. Zuletzt gesehen: ' + A.kurzname(sp.stand.key, P) : '') + '.'; $('wweiter').onclick = P.weiterreisen; $('wneu').onclick = P.neuAufbrechen; var nn = E.namen(); $('wtaste').textContent = E.quelle === 'finger' ? '' : nn.unten + ': weiter · ' + nn.rechts + ': von vorn'; }
  else P.aufbruch();
  B.milch(Z.ort, 0, true); requestAnimationFrame(lauf);
};
/* sofort an einen Ort (Link, Prüfung) */
P.springe = function (z) {
  if (wunder(z.stern)) z = { stern: z.stern, p: null }; var war = Z.ort;
  N.ende(); nb = null; Z.om = [0, 0, 0]; Z.nachher = null; Z.ziel = z; Z.ort = K.plus(z.stern.ort, [1e-6, 0, 0]); Z.sys = null; setzSys(z.stern); S.folge(Z.ort, true); Z.bl = null; Z.v = 0; Z.w = 0; Z.wunsch = 0; Z.raff = 1 / K.JAHR; Z.ljs = 0; Z.versuch = false; Z.modus = 'umlauf'; Z.schwarz = 1; Z.heimMarke = false; var a = aussicht(z); Z.ort = K.plus(K.plus(z.stern.ort, V.mal(z.p ? z.p.pos : [0, 0, 0], 1 / K.LJ)), V.mal(a.v, 1 / K.LJ)); var ax = z.p ? Y.achse(Z.sys, z.p) : Z.sys ? Z.sys.pol : [0, 1, 0]; Z.q = a.n ? Q.blick(a.n, a.oben) : Q.blick(V.mal(a.v, -1), ax); Z.ab = null; Z.um = 0; Z.hlF = Z.hlAb = 1; if (z.stern.nebel && U.wunderbild.lin) U.wunderbild.eile({ ort: Z.ort, nebelZiel: z.stern }); if (war && B.gl && V.len(K.weg(war, Z.ort)) > 5000) { B.milch(Z.ort, 0, true); U.wunderbild.karten({ ort: Z.ort, galaxieZiel: z.stern.galaxie ? z.stern.galaxie.nr : null }, true); } naehe(); angekommen(); };
if (!W.NICHTSTART) setTimeout(function () { P.beginne(); var w = $('warte'); if (w) w.remove(); }, 60);
})(window);
