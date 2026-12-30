/* Universum · Highlights: eine Beschreibung je Ort, gelesen von Blatt (anzeige.js), Zuseh-Modus (zusehen.js), Tafel (bord.js), Link und Flug (spiel.js).
   Nur Rechnen und Text, kein Bild (das steht in highlightglsl.js), läuft auch in node. Wie ein weiterer Ort hinzukommt: HIGHLIGHTS.md */
(function (W) {
'use strict';
var U = W.U, K = U.kern, V = K.V, S = U.sterne, Y = U.systeme, O = U.wunder, HL = U.highlights = {}, GR = Math.PI / 180, AE = K.AE;
function sm(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
function zahl(x) { return Math.round(x).toLocaleString('de-DE'); }
/* Zeitraffer in Worten, immer nach dem gerade wirklich laufenden Tempo. x = Jahre je Sekunde am Schirm */
function raffer(x) {
  var t = x * 365.25, m = x * 12, mi = t * 1440; if (mi < .3) return 'Echtzeit'; if (mi < 55) return 'Zeitraffer: 1 Sekunde = ' + Math.max(1, Math.round(mi)) + (Math.round(mi) > 1 ? ' Minuten' : ' Minute'); if (t < .95) return 'Zeitraffer: 1 Sekunde = ' + Math.max(1, Math.round(t * 24)) + (Math.round(t * 24) > 1 ? ' Stunden' : ' Stunde');
  if (t < 6.5) return 'Zeitraffer: 1 Sekunde = ' + Math.round(t) + (Math.round(t) > 1 ? ' Tage' : ' Tag'); if (t < 25) return 'Zeitraffer: 1 Sekunde = ' + Math.round(t / 7) + (Math.round(t / 7) > 1 ? ' Wochen' : ' Woche'); return 'Zeitraffer: 1 Sekunde = ' + Math.round(m) + (Math.round(m) > 1 ? ' Monate' : ' Monat');
}

/* ---------- 1 Enceladus ----------
   Sichtprüfung: Mond 252 km, erst aus 5,5 Halbmessern (21° breit), dann aus 1,75 (70°). Die Sonne steht immer hinter ihm, 81 % des Wegs vom Mittelpunkt zum Rand: nur so
   leuchten die feinen Eiskörner auf. Saturn ist von hier 29° breit, Winkel zur Sonne rund 30°: man sieht seine Nachtseite mit Sichel, die Ringe genau von der Kante.
   Damit das zusammenkommt, muss der Mond an einer bestimmten Stelle seiner Bahn stehen. Die wird gewählt (HL.pin), nie als „jetzt“ ausgegeben. */
var STELLE = -31 * GR;
HL.pin = function (s, p, o, ax) { if (p.key === 'sol:4m0') return ioRichtung(s, p.von, ax); /* Richtung vom Saturn zum Mond, wenn er für das Gegenlicht stehen soll */ var u = V.norm(o); u = V.norm(V.sub(u, V.mal(ax, V.dot(u, ax)))); return V.dreh(u, ax, STELLE); };
var enc = {
  key: 'sol:5m0', gruppe: 'Orte', name: 'Enceladus: Geysire ins All', kurz: 'Ein kleiner Saturnmond sprüht seinen verborgenen Ozean ins All.', weit: 'in unserem Sonnensystem', zeit: 'Echtzeit', szene: true, dauer: 104, tafelBis: 30, tafelLinks: true,
  echt: 'Geysire gemessen · Form der Schleier: künstlerische Darstellung',
  tafel: function () { return { name: 'Enceladus', art: 'Dieser Mond sprüht seinen verborgenen Ozean ins All.', zahlen: [['504 km', 'Durchmesser, so weit wie von Berlin nach München'], ['rund 100', 'Geysire am Südpol gezählt'], ['200 bis 300 kg', 'Wasser in jeder Sekunde']], herkunft: 'Geysire gemessen · Schleier: künstlerische Darstellung\nOrt auf der Bahn gewählt, nicht der heutige', sicht: 'Wie lange belichtet, im Gegenlicht' }; },
  zeitText: function (T) { return ['', 'Echtzeit', T.t > 34 ? 'Wie lange belichtet · Ort auf der Bahn gewählt' : '']; },
  takt: function (T, dt) { T.sek = (T.sek || 0) + dt; },
  lage: function (t, Z, s, p) { /* Schiff relativ zur Mitte des Mondes, Blick, Bildweite */
    var ax = Y.achse(s, p), so = V.norm(V.mal(p.pos, -1)), x = sm(26, 78, t), D = 5.5 * Math.pow(1.75 / 5.5, x), an = Math.asin(1 / D), be = .81 * an, q = V.norm(V.kreuz(ax, so)), seit = .06 * Math.sin(t * .021) * an;
    var d = V.mal(so, -1), tief = V.norm(V.kreuz(q, d)); if (V.dot(tief, ax) > 0) tief = V.mal(tief, -1); d = V.norm(V.add(V.add(V.mal(d, Math.cos(be)), V.mal(tief, Math.sin(be))), V.mal(q, Math.sin(seit))));
    var hin = V.mal(d, -1), re = V.norm(V.kreuz(hin, ax)), ob = V.kreuz(re, hin), schmal = U.bord && U.bord.schmal, vx = Math.tan((schmal ? 0 : 4 + 9 * x) * GR) /* erst mittig (links steht die Tafel, rechts Saturn), dann nach links */, vy = -Math.tan((6 + 21 * x) * GR), n = V.norm(V.add(hin, V.add(V.mal(re, vx), V.mal(ob, vy))));
    return { v: V.mal(d, D * p.R), R: p.R, n: n, oben: ob, fov: 1, ab: 1 };
  }
};

/* ---------- 2 S2 ----------
   Sichtprüfung: Bahn rund 2.050 Erdbahnweiten lang, Dunkel des Lochs rund 0,44 breit, also 1 zu 4.700: im weiten Bild wäre es ein Fünftel eines Bildpunkts. Darum zwei Szenen:
   weit (aus 2.700 Erdbahnweiten, der Punkt bleibt leer) und der Mitflug neben S2 (Fenster 26° statt 60°: das Loch ist dort am nächsten Punkt 0,21° breit, etwa 9 Bildpunkte in Full HD;
   der Ring aus verbogenem Sternlicht darum 4,3°). Licht: S2 leuchtet selbst.
   Bahnwerte: a (Bogensekunden), e, i, Ω, ω (Grad), Durchgang (Jahr), Umlauf (Jahre), siehe QUELLEN.md */
var BAHN = [[.12506, .88465, 134.57, 228.17, 66.26, 2018.379, 16.0455], [.595, .556, 119.14, 342.04, 122.3, 2001.8, 166], [.357, .3905, 80.33, 258.84, 290.8, 1957.4, 77], [.4047, .8031, 74.37, 315.43, 346.7, 1983.64, 92.9], [.2724, .644, 82.41, 156.6, 150.6, 1976.71, 51.3], [.2987, .8883, 33.56, 230.1, 317.9, 1995.59, 58.9], [.2641, .425, 24.7, 74.5, 245.2, 2004.86, 49], [.219, .764, 58.8, 259.64, 166.4, 2027.4, 37], [.428, .728, 105.8, 161.96, 346.5, 2025.96, 101], [.449, .55, 109.03, 137.16, 308, 2018.07, 108], [.1416, .8201, 171.1, 101.06, 17.99, 2003.19, 19.2], [.1078, .7209, 150.1, 325.5, 331.5, 2009.34, 12.8], [.2379, .471, 110.67, 49.11, 349.46, 1993.86, 41.9]];
var WEITE = 8178, PERI = BAHN[0][5] + BAHN[0][6], sgr = O.aus('L.s'), stern2 = { key: 'H.s2', name: 'S2', echt: true, ort: sgr.ort, T: 26000, L: 22000, highlight: true };
var RS2 = 5.5 * K.RSONNE, S2SYS = { stern: { key: 'H.s2+', T: 26000, L: 22000 }, d: { R: RS2, Lb: 40000, M: 13.6 }, pol: [0, 1, 0], x: [1, 0, 0], y: [0, 0, -1], flecken: 0, saat: 7.3 };
HL.s2sys = S2SYS; HL.bahnen = null;
function bahnen() {
  if (HL.bahnen) return HL.bahnen; var l = V.norm(K.weg(K.SONNE, sgr.ort)), n = K.himmel(0, 90), N = V.norm(V.sub(n, V.mal(l, V.dot(n, l)))), o = K.himmel(17.7611 + 6, 0), E = V.norm(V.sub(o, V.mal(l, V.dot(o, l))));
  E = V.norm(V.sub(E, V.mal(N, V.dot(E, N))));
  return HL.bahnen = BAHN.map(function (b) {
    var i = b[2] * GR, G = b[3] * GR, w = b[4] * GR; function richt(c, s) { /* Richtung bei cos, sin von ω+f */ return V.add(V.add(V.mal(N, Math.cos(G) * c - Math.sin(G) * s * Math.cos(i)), V.mal(E, Math.sin(G) * c + Math.cos(G) * s * Math.cos(i))), V.mal(l, s * Math.sin(i))); }
    var P = richt(Math.cos(w), Math.sin(w)), Q = richt(-Math.sin(w), Math.cos(w)); return { a: b[0] * WEITE * AE, e: b[1], T: b[5], P: b[6], p: P, q: Q, n: V.norm(V.kreuz(P, Q)) };
  });
}
HL.kepler = function (b, t) { var M = (t - b.T) / b.P; M = (M - Math.round(M)) * 2 * Math.PI; var E = M + (M < 0 ? -1 : 1) * b.e * .85, k; if (Math.abs(M) < 1e-9) E = 0; for (k = 0; k < 12; k++) E -= (E - b.e * Math.sin(E) - M) / (1 - b.e * Math.cos(E)); return HL.beiE(b, E); };
HL.beiE = function (b, E) { return { v: V.add(V.mal(b.p, b.a * (Math.cos(E) - b.e)), V.mal(b.q, b.a * Math.sqrt(1 - b.e * b.e) * Math.sin(E))), E: E }; };
function tempo2(b, r) { var mu = 4 * Math.PI * Math.PI * Math.pow(b.a / AE, 3) / b.P / b.P; return Math.sqrt(mu * (2 / (r / AE) - AE / b.a)) * AE / K.JAHR; }
/* Jahr zu Hause: Tag des Aufbruchs plus die Zeit, die dort seither vergangen ist. Nach langen Reisen (über 100 Jahre) ist aus der gemessenen Bahn keine Vorhersage mehr zu machen, dann heißt der Ort gerechnet */
function heimJahre() { return U.spiel && U.spiel.Z && U.spiel.Z.heim || 0; }
function heute() { var a = U.anzeige && U.anzeige.start, d = a && a.getTime ? a : new Date(), j = heimJahre(), n = d.getFullYear() + (d - new Date(d.getFullYear(), 0, 1)) / 31557600000; return n + (j < 100 ? j : j % (BAHN[0][6] * 100)); }
var WECHSEL = 58, NAHFELD = 26 / 60;
var s2 = {
  key: 'H.s2', gruppe: 'Ereignisse', name: 'S2: Der Stern, der am Schwarzen Loch vorbeistürzt', kurz: 'Ein Stern schwingt um einen Punkt, an dem nichts leuchtet.', weit: 'rund 27.000 Lj', zeit: 'Zeitraffer', szene: true, dauer: 116, himmel: function (T) { return T.nah ? .22 : .34; }, rund: true, tafelBis: 31, stern: stern2,
  echt: 'Bahn gemessen · Spuren gezeichnet · Lichtbeugung gerechnet',
  system: { stern: stern2, d: { R: sgr.loch.rs, Lb: 0, M: sgr.loch.M, zwerg: false }, planeten: [], koerper: [], pol: [0, 1, 0], x: [1, 0, 0], y: [0, 0, -1], flecken: 0, saat: 1, loch: sgr.loch, nebel: null, highlight: true },
  tafel: function () { return { name: 'S2', art: 'Ein Stern umkreist einen Punkt, an dem nichts leuchtet. Dort ist das Schwarze Loch.', zahlen: [['16 Jahre', 'für eine Runde'], ['7.650 km/s', 'am nächsten Punkt'], ['4,3 Millionen', 'Sonnenmassen in diesem leeren Punkt']], herkunft: 'Bahn von S2 gemessen · Spuren gezeichnet\nNachbarsterne: Bahnen gerundet', sicht: 'Abgedunkelt', punkt: 1 }; },
  takt: function (T, dt) { /* zwei Uhren: Jahre im weiten Bild, Tage beim Mitflug */
    var t = T.t; if (T.jahr == null) { T.jahr = T.jahr0 = heute(); T.fern = heimJahre() >= 100; } T.r = t < WECHSEL ? .25 * sm(3, 9, t) * (1 - sm(WECHSEL - 6, WECHSEL - .5, t)) : 0; T.jahr += T.r * dt;
    if (t >= WECHSEL) { if (T.tag == null) T.tag = -20; T.r2 = sm(WECHSEL + 1, WECHSEL + 5, t) * (1 - sm(20, 25, T.tag)); T.tag += T.r2 * dt; } else { T.tag = null; T.r2 = 0; }
    var b = bahnen()[0]; T.nah = t >= WECHSEL; T.wann = T.nah ? PERI + T.tag / 365.25 : T.jahr; T.o = HL.kepler(b, T.wann).v; T.v = tempo2(b, V.len(T.o));
  },
  zeitText: function (T) { var r = T.nah ? T.r2 / 365.25 : T.r || 0, d = V.len(T.o || [AE, 0, 0]) / AE; return ['S2: ' + zahl(Math.round((T.v || 0) / 50) * 50) + ' km/s', raffer(r), T.nah ? T.t < WECHSEL + 24 ? 'Neben S2 · Der dunkle Punkt ist das Schwarze Loch · Vergrößert' : 'Neben S2 · Vergrößert · Sternoberfläche: künstlerische Darstellung' : T.fern ? 'Ort auf der Bahn: gerechnet' : T.jahr - T.jahr0 > 1 ? 'Blick voraus: in ' + Math.floor(T.jahr - T.jahr0) + (T.jahr - T.jahr0 < 2 ? ' Jahr' : ' Jahren') + '' : 'Hier steht S2 im Jahr ' + Math.floor(T.jahr0)]; },
  lage: function (t, Z) {
    var T = HL.T, B = bahnen()[0], ab = (1 - sm(113, 115.6, t)) * (1 - sm(WECHSEL - 1.6, WECHSEL - .3, t) * (1 - sm(WECHSEL + .3, WECHSEL + 2.6, t))), schmal = U.bord && U.bord.schmal;
    if (t < WECHSEL) { var w = -.10 + .0045 * t, k = V.norm(V.add(B.n, V.add(V.mal(B.q, .50), V.mal(B.p, .22)))), d = V.dreh(k, B.n, w), D = 2700 * AE * (schmal ? 1.7 : 1) * (1 - .10 * sm(0, WECHSEL, t)), hin = V.mal(d, -1), f = V.mal(B.p, -1); f = V.norm(V.sub(f, V.mal(hin, V.dot(f, hin))));
      /* die ferne Seite der Bahn zeigt nach links unten, der leere Punkt steht etwas rechts der Mitte */ var ob = V.dreh(f, hin, 113 * GR), re = V.norm(V.kreuz(hin, ob)), n = V.norm(V.add(hin, V.add(V.mal(re, schmal ? -.12 : -.02), V.mal(ob, schmal ? -.1 : -.13)))); return { v: V.mal(d, D), R: .3 * D, n: n, oben: ob, fov: 1, ab: ab }; }
    var o = T.o || HL.kepler(B, PERI - 20 / 365.25).v, h = V.norm(V.mal(o, -1)), a = B.n, q = V.kreuz(h, a); /* Loch und Stern bleiben im Bild stehen, der Himmel zieht vorbei */
    var zu2 = V.dreh(V.dreh(h, a, (schmal ? 5 : 12.5) * GR), q, -1.5 * GR), v = V.sub(o, V.mal(zu2, 13 * RS2)); return { v: v, R: 13 * RS2, n: V.dreh(V.norm(V.mal(v, -1)), a, (schmal ? 2 : -1.5) * GR), oben: a, fov: NAHFELD, ab: ab, fest: true };
  }
};

/* ---------- 3 Beteigeuze ----------
   Sichtprüfung: 764 Sonnenhalbmesser, aus 3,1 davon gesehen 38° breit. Sie leuchtet selbst, das Bild ist abgedunkelt. Eine große Blase ist hier 8 bis 15° breit und lebt Monate:
   ohne Zeitraffer stünde alles still. */
var bet = {
  key: 'e.47', gruppe: 'Orte', name: 'Beteigeuze: Der brodelnde Riese', kurz: 'Ein aufgeblähter roter Stern, der in wenigen riesigen Blasen brodelt.', weit: 'rund 550 Lj', zeit: 'Zeitraffer', dauer: 92,
  echt: 'Größe aus Beobachtungen geschätzt · Blasen nach Simulationen, künstlerische Darstellung',
  tafel: function () { return { name: 'Beteigeuze', art: 'An der Stelle der Sonne würde er den Mars verschlucken.', zahlen: [['rund 760', 'mal so breit wie die Sonne'], ['rund 3.300 °C', 'an der Oberfläche'], ['rund 550 Lj', 'von der Erde']], herkunft: 'Größe und Entfernung aus Beobachtungen geschätzt\nBlasen und Dunst: künstlerische Darstellung', sicht: 'Abgedunkelt' }; },
  takt: function (T, dt) { T.r = sm(3, 10, T.t) * 14 / 365.25; HL.riese['e.47'] = (HL.riese['e.47'] || 0) + T.r * dt; },
  zeitText: function (T) { return ['', raffer(T.r || 0), T.r > .001 ? 'Die Blasen steigen monatelang auf' : '']; }
};
/* Uhr der roten Überriesen in Jahren. Ohne Eintrag stehen ihre Blasen still, denn in Echtzeit bewegt sich dort nichts Sichtbares */
HL.riese = {};

/* weiche Bahn durch Stützstellen: natürlicher kubischer Bogen, Tempo und Beschleunigung ohne Sprung; davor und danach ruht sie */
function bogen(T, X) {
  var n = T.length - 1, h = [], a = [], l = [1], m = [0], z = [0], c = [], b = [], d = [], i; for (i = 0; i < n; i++) h[i] = T[i + 1] - T[i];
  /* eingespannt: am Anfang und am Ende steht die Fahrt still */
  a[0] = 3 * (X[1] - X[0]) / h[0]; a[n] = -3 * (X[n] - X[n - 1]) / h[n - 1]; l[0] = 2 * h[0]; m[0] = .5; z[0] = a[0] / l[0];
  for (i = 1; i < n; i++) { a[i] = 3 / h[i] * (X[i + 1] - X[i]) - 3 / h[i - 1] * (X[i] - X[i - 1]); l[i] = 2 * (T[i + 1] - T[i - 1]) - h[i - 1] * m[i - 1]; m[i] = h[i] / l[i]; z[i] = (a[i] - h[i - 1] * z[i - 1]) / l[i]; }
  l[n] = h[n - 1] * (2 - m[n - 1]); c[n] = (a[n] - h[n - 1] * z[n - 1]) / l[n];
  for (i = n - 1; i >= 0; i--) { c[i] = z[i] - m[i] * c[i + 1]; b[i] = (X[i + 1] - X[i]) / h[i] - h[i] * (c[i + 1] + 2 * c[i]) / 3; d[i] = (c[i + 1] - c[i]) / 3 / h[i]; }
  return function (t) { t = Math.max(T[0], Math.min(T[n], t)); for (var j = 0; j < n - 1 && t > T[j + 1]; j++); var x = t - T[j]; return X[j] + x * (b[j] + x * (c[j] + x * d[j])); };
}

/* ---------- 4 Saturns Ringe ----------
   Sichtprüfung: Ringe von 1,24 bis 2,27 Saturnhalbmessern, 270.000 km breit, aber fast überall nur rund 10 m dick (NASA): genau von der Kante bleibt ein Strich.
   Aus der Nähe sind sie kein Blatt, sondern Milliarden Eisbrocken vom Kiesel bis zur Größe eines Hauses. Darum eine Fahrt in fünf Schritten: von der Kante her ein Strich; aufsteigen, die Ringe öffnen sich;
   der Mond Daphnis (8 km) in der Keeler-Lücke (42 km breit, 136.505 km vom Mittelpunkt) mit den Wellen, die er in die Ränder zieht; hinab in den A-Ring, bis er in einzelne Brocken zerfällt, und
   zwischen ihnen durch die Ringebene; unten die Schattenseite und hinaus in Saturns Schatten, der quer über den Ringen liegt.
   Gerechnet wird um einen Zielpunkt im A-Ring: rho = Abstand nach außen, s = Weg entlang der Bahn, h = Höhe, alle in km. Die drei Kurven laufen über asinh: weit weg in großen Schritten, am Ziel auf den Meter.
   Das Schiff läuft dort mit den Brocken um (16,7 km/s), sonst zögen sie in einem Wimpernschlag vorbei. Der Sonnenstand (die Jahreszeit) stammt aus der Bahn des Spiels, nicht aus dem heutigen Datum. */
/* Kurve ohne Überschwingen (die eingespannte von oben schwingt bei Rastpunkten über), danach leicht geglättet */
function sanft(T, X) {
  var n = T.length, d = [], m = [0], i; for (i = 0; i < n - 1; i++) d[i] = (X[i + 1] - X[i]) / (T[i + 1] - T[i]); for (i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]); m[n - 1] = 0;
  return function (t) { t = Math.max(T[0], Math.min(T[n - 1], t)); for (var j = 0; j < n - 2 && t > T[j + 1]; j++); var h = T[j + 1] - T[j], x = (t - T[j]) / h, x2 = x * x, x3 = x2 * x; return X[j] * (2 * x3 - 3 * x2 + 1) + h * m[j] * (x3 - 2 * x2 + x) + X[j + 1] * (3 * x2 - 2 * x3) + h * m[j + 1] * (x3 - x2); };
}
function weich(f, b) { return function (t) { return (f(t - b) + 2 * f(t - b / 2) + 3 * f(t) + 2 * f(t + b / 2) + f(t + b)) / 9; }; }
function ash(a) { return function (x) { return Math.asinh(x / a); }; }
var RG = HL.ring = { rT: 136420, rD: 136505, sD: 42, om: 1.2212e-4 * Math.pow(136505 / 136420, 1.5), zu: null };
var QT = [0, 8, 17, 25, 31, 37, 41, 44.5, 48, 55, 59, 65, 69, 73, 76, 79, 83, 87, 91, 99];
var qR = weich(sanft(QT, [297500, 237000, 80500, 5100, 830, 172, 126, 97, 71, .21, .150, .058, .037, .0245, .0155, .0065, -.016, -.3, 3000, 50000].map(ash(.25))), 1.2);
var qS = weich(sanft(QT, [-47600, -44000, -30000, -5000, -700, -45, -3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 12000, 135700].map(ash(.25))), 1.2);
var qH = weich(sanft(QT, [240, 600, 30000, 9000, 300, 45, 27, 24, 20, .3, .045, .0135, .0052, .0003, -.0044, -.0125, -.3, -40, -4000, -38000].map(ash(.02))), 1.2);
var wA = sanft([0, 15, 30, 83, 92, 99], [1, 1, 0, 0, 1, 1]), wD = sanft([0, 15, 30, 38.5, 47.5, 99], [0, 0, 1, 1, 0, 0]), wF = sanft([0, 38.5, 47.5, 83, 92, 99], [0, 0, 1, 1, 0, 0]);
RG.bahn = function (t) { return { rho: .25 * Math.sinh(qR(t)), s: .25 * Math.sinh(qS(t)), h: .02 * Math.sinh(qH(t)) }; };
/* Stand der Fahrt zur Sekunde t, auch für das Bild (highlightglsl.js). gasse: dort quert das Schiff die Ringebene, dort liegt kein Brocken (Punkte in den mitscherenden Maßen der Brocken, Meter).
   pro: Umlaufsinn um „auf“; die Brocken weiter außen bleiben zurück (Kepler: 1,5 mal Winkeltempo mal Abstand), innen eilen sie voraus */
RG.stand = function (t, s, p) {
  var ax = Y.achse(s, p), so = V.norm(V.mal(p.pos, -1)), sa = V.dot(ax, so), auf = sa < 0 ? V.mal(ax, -1) : ax, e = V.norm(V.sub(so, V.mal(auf, V.dot(so, auf)))), b = RG.bahn(t), fT = 115 * GR, pro = sa < 0 ? -1 : 1;
  var d = V.dreh(e, auf, fT + b.s / RG.rT), dD = V.dreh(e, auf, fT + RG.sD / RG.rT);
  if (!RG.gs || RG.gs.pro !== pro) { RG.gs = [66, 69.5, 73, 76.5, 80].map(function (x) { var c = RG.bahn(x); return [c.rho * 1000, c.h * 1000, c.s * 1000 + pro * 1.5 * RG.om * x * c.rho * 1000]; }); RG.gs.pro = pro; }
  return { t: t, v: V.add(V.mal(d, RG.rT + b.rho), V.mal(auf, b.h)), d: d, auf: auf, tau: V.kreuz(auf, d), so: so, rho: b.rho, s: b.s, h: b.h, pD: V.mal(dD, RG.rD), dD: dD, R: p.R, pro: pro, tanB: Math.abs(sa) / Math.sqrt(1 - sa * sa), gasse: RG.gs };
};
function hoehe(m) { m = Math.abs(m); return m >= 9500 ? zahl(m / 1000) + ' km' : m >= 950 ? (Math.round(m / 100) / 10).toLocaleString('de-DE') + ' km' : zahl(m >= 95 ? Math.round(m / 10) * 10 : m) + ' m'; }
var ringe = {
  key: 'sol:5', gruppe: 'Orte', name: 'Saturn: Durch die Ringe', kurz: 'Von einer haarfeinen Linie hinunter zwischen die Eisbrocken und hinaus in Saturns Schatten.', weit: 'in unserem Sonnensystem', zeit: 'Echtzeit', szene: true, dauer: 103, tafelBis: 11, himmel: function () { return .5; },
  echt: 'Ringe, Lücken und der Mond Daphnis gemessen · Einzelne Eisbrocken: künstlerische Darstellung',
  tafel: function () { return { name: 'Die Ringe des Saturn', art: 'Milliarden Eisbrocken, die einen Riesen umkreisen.', zahlen: [['270.000 km', 'Durchmesser der Hauptringe'], ['rund 10 m', 'dick an den meisten Stellen'], ['Kiesel bis Haus', 'so groß sind die Brocken']], herkunft: 'Ringe, Lücken und der Mond Daphnis gemessen\nJahreszeit auf dem Saturn gewählt, nicht die heutige', sicht: 'Einzelne Brocken, feinste Rillen, Wolken: künstlerische Darstellung' }; },
  takt: function () {},
  zeitText: function (T) {
    var t = T.t, z = RG.zu, ho = z ? hoehe(z.h * 1000) : '';
    return ['', 'Echtzeit', t < 3 ? '' : t < 12 ? 'Von der Kante gesehen sind die Ringe eine dünne Linie' : t < 27 ? 'Über die Ringe hinauf: Bahnen aus Eis, 270.000 km von Rand zu Rand' : t < 47 ? 'Daphnis, ein Mond von 8 km Durchmesser, wirft Wellen an den Rändern seiner Lücke' : t < 58 ? 'Hinunter zum A-Ring · ' + ho + ' über dem Eis' : t < 67.5 ? 'Brocken aus Wassereis, vom Kiesel bis zum Haus · ' + ho + ' darüber' : t < 78.5 ? 'Durch die Ringe: von oben bis unten nur rund 10 m' : t < 88 ? 'Unter den Ringen, auf der unbeleuchteten Seite · ' + ho + ' tiefer' : 'In Saturns Schatten: Er fällt quer über die Ringe'];
  },
  lage: function (t, Z, s, p) {
    var z = RG.zu = RG.stand(t, s, p), v = z.v, auf = z.auf, schmal = U.bord && U.bord.schmal;
    /* Blick: erst zum Planeten, dann zu Daphnis, dann flach über das Eis zum Saturn hin (unter den Ringen schräg hinauf), am Ende wieder zum Planeten */
    var hin = V.norm(V.mal(v, -1)), re = V.norm(V.kreuz(hin, auf)), nA = V.norm(V.add(hin, V.mal(re, Math.tan((schmal ? 0 : 11 * (1 - sm(6, 16, t))) * GR)))), nD = V.norm(V.sub(z.pD, v));
    var L = .25 + (z.h < 0 ? 1.2 : 2.5) * Math.abs(z.h), nF = V.norm(V.sub(V.mal(z.d, -L), V.mal(auf, z.h))), n = V.norm(V.add(V.mal(nA, wA(t)), V.add(V.mal(nD, wD(t)), V.mal(nF, wF(t)))));
    return { v: v, R: p.R, n: n, oben: auf, fov: 1, ab: 1 };
  }
};

/* ---------- 5 Ios Schatten ----------
   Sichtprüfung: Io 3.643 km, Jupiter 139.822 km, Abstand 421.700 km. Aus 42.000 km hinter Io ist Io 5° breit, Jupiter 17°: darum ein Fenster von 24° statt 60° („Magnified view“).
   Der Schatten auf den Wolken ist fast so breit wie Io selbst (Kern 3.010 km, mit weichem Rand 4.270 km), denn die Sonne ist von dort nur 0,1° breit. Er überquert den Planeten in gut zwei Stunden:
   ohne Zeitraffer stünde er. Ios Platz auf der Bahn wird gewählt. */
var IOTAG = 1.769138, IOFEN = 24 / 60;
/* Uhr der Szene, bleibt nach dem Besuch stehen: sonst sprängen Io und die Wolken, solange der Planet noch zu sehen ist */
var ju = HL.ju = { w: -7.4 * GR, tage: 0 };
function ioRichtung(s, j, ax) { var so = V.norm(V.mal(j.pos, -1)), e = V.norm(V.sub(so, V.mal(ax, V.dot(so, ax)))); return V.dreh(e, ax, ju.w); }
var TJ = [0, 30, 52, 80, 104], jX = bogen(TJ, [-6.2, -5, -3.6, -1.6, 1.2]), jY = bogen(TJ, [-3.4, -3.6, -4, -4.3, -4.6]), jS = bogen(TJ, [8.5, 8.5, 2.5, 0, 0]), jD = bogen(TJ, [52, 47, 41, 38, 41]), jF = bogen(TJ, [25, 24, 21, 20, 21]);
var io = {
  key: 'sol:4', gruppe: 'Ereignisse', name: 'Jupiter: Der Schatten von Io', kurz: 'Ein Mond wirft seinen kleinen schwarzen Schatten auf die Wolken des Riesen.', weit: 'in unserem Sonnensystem', zeit: 'Zeitraffer', szene: true, dauer: 112, tafelBis: 30, himmel: function () { return .35; },
  echt: 'Größen und Bahn gemessen · Wolken und Ios Oberfläche: künstlerische Darstellung',
  tafel: function () { return { name: 'Ios Schatten', art: 'Unter dem schwarzen Punkt herrscht Sonnenfinsternis.', zahlen: [['3.640 km', 'Durchmesser, etwa wie unser Mond'], ['422.000 km', 'von Io bis Jupiter'], ['rund 2 Stunden', 'quer über den Planeten']], herkunft: 'Größen und Bahn gemessen\nOrt auf der Bahn gewählt, nicht der heutige', sicht: 'Vergrößert · Wolken: künstlerische Darstellung' }; },
  takt: function (T, dt) { if (!T.an) { T.an = 1; ju.w = -7.4 * GR; ju.tage = 0; } T.r = sm(3, 10, T.t) * (1 - sm(110, 118, T.t)) / 1440; ju.tage += T.r * dt; ju.w += T.r * dt / IOTAG * 2 * Math.PI; },
  zeitText: function (T) { return ['', raffer((T.r || 0) / 365.25), T.t > 32 ? 'Vergrößert · Ort auf der Bahn gewählt' : '']; },
  lage: function (t, Z, s, p) {
    var ax = Y.achse(s, p), so = V.norm(V.mal(p.pos, -1)), e = V.norm(V.sub(so, V.mal(ax, V.dot(so, ax)))), m = 421700, d = V.dreh(e, ax, ju.w), quer = V.norm(V.kreuz(ax, d)), schmal = U.bord && U.bord.schmal, D = jD(t) * 1000;
    /* das Schiff zieht hinter Io mit: Io steht um x, y Grad neben der Jupitermitte, D Kilometer vor uns */
    var v = V.add(V.mal(d, m + D), V.add(V.mal(quer, -D * Math.tan(jX(t) * GR)), V.mal(ax, -D * Math.tan(jY(t) * GR)))), hin = V.norm(V.mal(v, -1)), re = V.norm(V.kreuz(hin, ax)), ob = V.kreuz(re, hin);
    return { v: v, R: p.R, n: V.norm(V.add(hin, V.add(V.mal(re, Math.tan((schmal ? 0 : jS(t)) * GR)), V.mal(ob, schmal ? -Math.tan(4.8 * GR) * (1 - sm(30, 46, t)) : 0)))) /* hochkant: Jupiter über der Tafel, danach in die Mitte */, oben: ob, fov: jF(t) / 60 * (schmal ? 1.5 : 1), ab: 1 };
  }
};
/* welcher Mond wirft gerade seinen Schatten (grafik.js fragt je Welt) */
HL.schatten = function (sy, p) { if (p.key !== 'sol:4') return null; return sy.koerper.find(function (k) { return k.key === 'sol:4m0' && k.pin === 1; }) || null; };

HL.liste = [ringe, enc, bet, io, s2];
/* schon länger im Spiel, ebenfalls fertig: nur für das Blatt */
HL.weitere = [['L.s', 'Sagittarius A*', 'Das Schwarze Loch in der Mitte der Milchstraße.', 'rund 27.000 Lj', 'Masse gemessen · Lichtbeugung gerechnet'], ['N.e.0', 0, 'Eine Wolke, in der Sterne geboren werden.'], ['G.0', 'Die Milchstraße', 'Unsere eigene Galaxie, von außen gesehen.', ''], ['G.1', 0, 'Unsere große Nachbargalaxie.']].map(function (x) { var s = O.aus(x[0]); return { key: x[0], gruppe: 'Weitere echte Orte', name: x[1] || s.name, kurz: x[2], weit: x[3] != null ? x[3] : 'rund ' + K.zahl(V.len(K.weg(K.SONNE, s.ort)), 2) + ' Lj', echt: x[4] || 'Form: künstlerische Darstellung' }; });
var nach = {}; HL.liste.forEach(function (h) { nach[h.key] = h; });
HL.von = function (s, p) { return nach[p ? p.key : s ? s.key : ''] || null; };
/* Zustand am Ort: T.t = Sekunden seit der Ankunft. Jeder Besuch beginnt von vorn */
HL.T = { t: 0 };
HL.beginne = function (h) { HL.T = { t: 0, key: h.key }; h.takt(HL.T, 0); };
HL.takt = function (h, dt) { if (HL.T.key !== h.key) HL.beginne(h); HL.T.t += dt; h.takt(HL.T, dt); };
/* was highlightglsl.js zu S2 braucht */
HL.s2 = function () { if (HL.T.key !== 'H.s2') HL.beginne(s2); return { T: HL.T, bahnen: bahnen(), sys: S2SYS }; };

/* Einhängen */
/* im Zeitraffer dreht sich auch Jupiter mit; am Anfang steht der Rote Fleck links der Mitte (Wolken sind gemalt, ihr Ort ist gewählt) */
var lage0 = Y.lage; Y.lage = function (s, p, t, zs) { var a = lage0(s, p, t, zs); if (p.key !== 'sol:4' || !HL.schatten(s, p)) return a; var e = V.norm(V.sub(zs, V.mal(a[1], V.dot(zs, a[1])))), x = V.dreh(e, a[1], -24 * GR + ju.tage / .4135 * 2 * Math.PI); return [x, a[1], V.kreuz(x, a[1])]; };
var aus0 = Y.aus, stern0 = Y.stern, art0 = Y.sternart, key0 = S.ausKey;
Y.aus = function (s) { return s.highlight ? s2.system : aus0(s); };
Y.stern = function (s) { return s.highlight ? s2.system.d : stern0(s); };
Y.sternart = function (s, d) { return s.highlight ? 'ein Stern am Schwarzen Loch der Milchstraße' : art0(s, d); };
S.ausKey = function (k) { return k === 'H.s2' ? stern2 : key0(k); };
if (typeof module !== 'undefined') module.exports = U;
})(typeof window !== 'undefined' ? window : globalThis);
