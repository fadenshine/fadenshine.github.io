/* Universum · Nur zusehen: wohin das Schiff als Nächstes reist und was dabei auf der kleinen Tafel steht. Reine Auswahl und Text, kein Bild, läuft auch in node.
   Geflogen wird in spiel.js (Abschnitt „Nur zusehen“). Besucht wird nur, was es wirklich gibt: die Welten der Sonne, benannte Sterne, entdeckte Planeten,
   die echten Nebel, Sagittarius A* und die Galaxien. Alle Angaben kommen aus den Daten des Spiels, das Aussehen ist gemalt. */
(function (W) {
'use strict';
var U = W.U, K = U.kern, V = K.V, S = U.sterne, Y = U.systeme, O = U.wunder, HL = U.highlights, ZS = U.zusehen = {};
/* ein Rundgang, danach von vorn: + heißt noch eine Welt im selben System */
/* glanz = ein Highlight: jedes siebte Ziel, davor und danach immer etwas Ruhiges */
ZS.plan = ['sonne', 'sonne', 'stern', 'glanz', 'welt', 'welt+', 'nebel', 'welt', 'stern', 'welt', 'glanz', 'sonne', 'sonne', 'welt', 'welt+', 'gross', 'stern', 'glanz', 'welt', 'nebel', 'stern'];
var MERK = 500, r, nr, wann, folge, arten, T = null;
var NAMENLOS = /\d|^(HD|HIP|GJ|TOI|WASP|HAT|KOI|OGLE|MOA|KMT|TYC|BD|CD|LTT|LHS|LP|Kepler|CoRoT|Qatar|TrES|XO|KELT|NGTC|Alpha|Beta|Gamma|Delta|Epsilon|Zeta|Eta|Theta|Iota|Kappa|Lambda|My|Mu|Ny|Nu|Xi|Omikron|Omicron|Pi|Rho|Sigma|Tau|Ypsilon|Upsilon|Phi|Chi|Psi|Omega|[a-zA-Z]) |-/;
function toepfe() { /* einmal beim Start: Listen von Nummern und Schlüsseln, danach wächst nichts mehr */
  T = { sonne: ['sol'].concat(Y.aus(S.echte[0]).koerper.map(function (p) { return p.key; })).filter(function (k) { return !HL.von({ key: k }); }), glanz: HL.liste.map(function (h) { return h.key; }), nebel: [0, 1, 2, 3, 4, 5, 6].map(function (i) { return 'N.e.' + i; }), gross: ['L.s', 'G.1', 'G.0', 'G.2', 'G.3', 'G.4'], stern: [], welt: [] };
  for (var i = 0; i < S.echteZahl; i++) { var s = S.echter(i); if (s.name && !NAMENLOS.test(s.name) && !HL.von(s)) T.stern.push(i); if (Y.bekannt(s.key)) T.welt.push(i); }
  ZS.toepfe = T;
}
ZS.neu = function (saat) { if (!T) toepfe(); r = K.zufall(saat | 0); nr = 0; wann = {}; folge = []; arten = []; };
function merke(k) { nr++; wann[k] = nr; folge.push(k); if (folge.length > MERK) { var a = folge.shift(); if (folge.indexOf(a) < 0) delete wann[a]; } }
/* kleine Töpfe: eines von denen, die am längsten her sind */
function reihum(l) { var a = l.map(function (k) { return { k: k, n: (wann[k] || 0) + r() * .5 }; }).sort(function (x, y) { return x.n - y.n; }); return a[Math.floor(r() * Math.max(1, Math.ceil(a.length / 3)))].k; }
function weit(ort, s) { return V.len(K.weg(ort, s.ort)); }
function eintoenig(p) { var m = 0; arten.forEach(function (a, i) { if (a.art === p.art) m += 1.9 - i * .35; if (a.ring && p.ring) m += .8; }); return m; }
function wertWelt(s, p, d) { var q = Y.bekannt(s.key).p[p.nr]; return Y.wert(p) - eintoenig(p) + (q && !(q.k & 1) ? .6 : 0) + (NAMENLOS.test(s.name) ? 0 : .6) - .3 * Math.log2(1 + d / 200) + r() * 1.2; }
function welt(ort) {
  var b = null, bw = -1e9, i, n;
  for (i = 0; i < 28; i++) { var s = S.echter(T.welt[Math.floor(r() * T.welt.length)]), d = weit(ort, s), y = Y.aus(s); for (n = 0; n < y.planeten.length; n++) { var p = y.planeten[n]; if (wann[p.key]) continue; var w = wertWelt(s, p, d); if (w > bw) { bw = w; b = p; } } }
  return b;
}
function nochEine(hier) { var s = hier && hier.stern, b = null, bw = -1e9; if (!s || !s.echt || s.key === 'sol' || !Y.bekannt(s.key)) return null; Y.aus(s).planeten.forEach(function (p) { if (wann[p.key]) return; var w = wertWelt(s, p, 0); if (w > bw) { bw = w; b = p; } }); return b; }
function stern(ort) {
  var b = null, bw = -1e9, i; for (i = 0; i < 24; i++) { var s = S.echter(T.stern[Math.floor(r() * T.stern.length)]); if (wann[s.key]) continue; var d = Y.stern(s), a = Math.round(Math.log2(s.T / 1000) * 2), m = 0; arten.forEach(function (x) { if (x.t === a) m += .8; }); var w = .35 * Math.log2(Math.max(.1, d.R / K.RSONNE)) - .25 * Math.log2(1 + weit(ort, s) / 200) - m + r() * 2.5; if (w > bw) { bw = w; b = s; } }
  return b;
}
/* nächstes Ziel als Schlüssel; hier = {stern, p}, woran das Schiff gerade ist */
ZS.naechstes = function (ort, hier) {
  var was = ZS.nur ? 'glanz' : ZS.plan[nr % ZS.plan.length], k = null, z = null, ich = hier && hier.stern ? (hier.p || hier.stern).key : '';
  if (was === 'welt+') { z = nochEine(hier); was = 'welt'; }
  if (!z && was === 'welt') z = welt(ort); if (!z && was === 'stern') z = stern(ort);
  if (z) { k = z.key; arten.unshift(z.art != null ? { art: z.art, ring: !!z.ring } : { t: Math.round(Math.log2(z.T / 1000) * 2) }); arten.length = Math.min(4, arten.length); }
  else k = reihum((T[was] && typeof T[was][0] === 'string' ? T[was] : T.sonne).filter(function (q) { return q !== ich; }));
  merke(k); ZS.was = was; return k;
};
ZS.stand = function () { return { nr: nr, gemerkt: folge.length, schluessel: Object.keys(wann).length }; };
/* ---------- Angaben am Ort ----------
   name, art, zahlen [Wert, Wort], herkunft (was gemessen, gerechnet, geschätzt ist), sicht (wie man es hier sieht), punkt (keine feste Kante) */
var ART = 'künstlerische Darstellung';
function ly(d, ca) { return (ca ? 'rund ' : '') + (d < 100 && !ca ? d.toFixed(1) : K.zahl(d, d >= 1e6 ? 2 : 3)) + ' Lj'; }
function zeit(tage) { return tage < 1 ? K.zahl(tage * 24) + ' Stunden' : tage < 700 ? K.zahl(tage) + ' Tage' : K.zahl(tage / 365.25) + ' Jahre'; }
/* Art des Sterns aus Temperatur und gerechneter Größe; vorsichtiger als die Kurzworte des Spiels, die etwa Sadalmelik (knapp 5.000 Grad) „red giant“ nennen */
function sternart(s) { var d = Y.stern(s), g = d.R / K.RSONNE; if (d.zwerg) return 'weißer Zwerg'; if (g > 7) return 'Riesenstern'; return s.T < 2400 ? 'brauner Zwerg oder sehr kühler Stern' : s.T < 3900 ? 'roter Zwergstern' : s.T < 5200 ? 'oranger Stern' : s.T < 6200 ? 'gelber Stern wie die Sonne' : s.T < 7600 ? 'heller weißer Stern' : 'blauweißer Stern'; }
function gross(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
function fertig(o) { o.zahlen = o.zahlen || []; o.zeilen = [o.art].concat(o.zahlen.map(function (z) { return z.join(' '); }), [o.herkunft, o.sicht || '']); return o; }
ZS.tafel = function (s, p) { var h = HL.von(s, p); if (h) return fertig(h.tafel()); return fertig(angaben(s, p)); };
function angaben(s, p) {
  var d = V.len(K.weg(K.SONNE, s.ort)), nm = U.spiel.name, q, l, S0, ge;
  if (s.galaxie) return { name: s.name, art: s.galaxie.nr ? ['', 'Unsere große Nachbargalaxie', 'Begleitgalaxie der Milchstraße', 'Begleitgalaxie der Milchstraße', 'Nachbargalaxie, kleiner als unsere'][s.galaxie.nr] : 'Unsere eigene Galaxie, von außen gesehen', zahlen: [s.galaxie.nr ? [ly(d, 1), 'von der Erde'] : [ly(d, 1), 'von ihrer Mitte bis zur Erde'], [ly(Math.round(s.galaxie.R / 5000) * 10000, 1), 'Durchmesser']], herkunft: 'Entfernung gemessen · Sterne: ' + ART, sicht: 'Wie lange belichtet', punkt: 1 };
  if (s.loch) return s.echt ? { name: s.name, art: 'Schwarzes Loch in der Mitte der Milchstraße', zahlen: [['rund ' + K.zahl(s.loch.M, 2), 'mal die Masse der Sonne'], [ly(d, 1), 'von der Erde'], ['rund ' + K.zahl(s.loch.rs * 2, 2) + ' km', 'Durchmesser am Horizont']], herkunft: 'Masse gemessen · Lichtbeugung gerechnet', sicht: 'Simulierter Anblick, ohne das Gas ringsum' } : { name: nm(s), art: 'Erdachtes Schwarzes Loch', herkunft: 'Erdacht für diese Reise · Lichtbeugung gerechnet' };
  if (s.nebel) return s.echt ? { name: s.name, art: ['Sternenwiege, eine Wolke, in der Sterne entstehen', 'Planetarischer Nebel, die Hülle eines sterbenden Sterns', 'Staub im Licht junger Sterne'][s.nebel.typ], zahlen: [[ly(d, 1), 'von der Erde'], [ly(s.nebel.R * 2, 1), 'Durchmesser']], herkunft: 'Entfernung gemessen · Form: ' + ART, sicht: 'Wie lange belichtet', punkt: 1 } : { name: nm(s), art: 'Erdachter Nebel', herkunft: 'Erdacht für diese Reise', sicht: 'Wie lange belichtet', punkt: 1 };
  if (s.key === 'sol' && !p) return { name: 'Die Sonne', art: 'Unser eigener Stern', zahlen: [['150 Millionen km', 'von der Erde'], [K.zahl(s.T - 273) + ' °C', 'an der Oberfläche'], [K.zahl(K.RSONNE / K.RERDE), 'mal so breit wie die Erde']], herkunft: 'Gemessen', sicht: 'Abgedunkelt' };
  if (s.key === 'sol') {
    l = [[K.zahl(p.R * 2) + ' km', 'Durchmesser']]; if (p.mond) l.push([K.zahl(p.am * p.von.R) + ' km', 'von ' + (p.von.name === 'Erde' ? 'der Erde' : p.von.name)], [zeit(p.jahr * 365.25), 'für eine Runde um ' + (p.von.name === 'Erde' ? 'die Erde' : p.von.name)]); else l.push(p.key === 'sol:2' ? ['150 Millionen km', 'von der Sonne, im Mittel'] : [K.zahl(p.a * K.AE, 3) + ' km', 'von der Sonne, im Mittel'], [zeit(p.jahr * 365.25), 'dauert ein Jahr hier']);
    return { name: p.key === 'sol:2m0' ? 'Der Mond' : p.name, art: p.key === 'sol:2' ? 'Zuhause, dritter Planet unserer Sonne' : p.key === 'sol:2m0' ? 'Mond der Erde' : p.mond ? 'Mond von ' + p.von.name : 'Planet unserer Sonne', zahlen: l, herkunft: 'Gemessen', sicht: 'Wie mit bloßem Auge · ' + (p.karte && U.karten && U.karten.satz(p.karte) ? (p.karte === 'erde' ? 'Oberfläche: NASA, Juli 2004 · Höhen: NOAA' : 'Oberfläche: Bilder der NASA') : (p.art === 4 || p.art === 7 || p.key === 'sol:1' || p.name === 'Titan' ? 'Wolken: ' : 'Oberfläche: ') + ART) };
  }
  if (p) {
    q = p.echt && (Y.bekannt(s.key) || { p: [] }).p[p.nr]; if (!q) return { name: nm(s, p), art: p.mond ? 'Erdachter Mond' : 'Erdachte Welt', herkunft: 'Erdacht für diese Reise', sicht: 'Wie mit bloßem Auge · ' + gross(ART) };
    S0 = Y.stern(s).Lb / p.a / p.a; var bahn = q.k & 24, gr = q.k & 1;
    return { name: p.name, art: 'Planet ' + { 'weißer Zwerg': 'eines weißen Zwergs', Riesenstern: 'eines Riesensterns', 'brauner Zwerg oder sehr kühler Stern': 'eines braunen Zwergs oder sehr kühlen Sterns', 'roter Zwergstern': 'eines roten Zwergsterns', 'oranger Stern': 'eines orangen Sterns', 'gelber Stern wie die Sonne': 'eines gelben Sterns wie der Sonne', 'heller weißer Stern': 'eines hellen weißen Sterns', 'blauweißer Stern': 'eines blauweißen Sterns' }[sternart(s)] + ', entdeckt ' + q.seit, zahlen: [[(q.k & 16 ? 'rund ' : '') + zeit(q.tage), 'dauert ein Jahr hier'], K.zahl(q.re, gr ? 2 : 3) === '1' ? ['etwa so breit', 'wie die Erde'] : [(gr ? 'rund ' : '') + K.zahl(q.re, gr ? 2 : 3), 'mal so breit wie die Erde'], [K.zahl(S0, 2), S0 >= 1.05 ? 'mal so viel Sternenlicht wie bei uns' : 'mal so viel Sternenlicht wie bei uns']],
      herkunft: (!bahn && !gr ? 'Bahn und Größe gemessen' : bahn && gr ? 'Bahn und Größe geschätzt' : bahn ? 'Größe gemessen · Bahn geschätzt' : 'Bahn gemessen · Größe geschätzt') + ' · Licht gerechnet', sicht: 'Wie mit bloßem Auge · ' + (p.art === 4 || p.art === 7 ? 'Wolken: ' : 'Oberfläche: ') + ART };
  }
  if (!s.echt) return { name: nm(s), art: 'Erdachter Stern', herkunft: 'Erdacht für diese Reise' };
  ge = Y.stern(s).R / K.RSONNE; return { name: s.name, art: gross(sternart(s)), zahlen: [[ly(d, s.geschaetzt), 'von der Erde'], [K.zahl(s.T - 273) + ' °C', 'an der Oberfläche'], [(ge > 7 ? 'rund ' : '') + K.zahl(ge, 2), 'mal so breit wie die Sonne']], herkunft: (s.geschaetzt ? 'Entfernung geschätzt' : 'Entfernung gemessen') + ' · Größe gerechnet', sicht: 'Abgedunkelt' };
}
if (typeof module !== 'undefined') module.exports = U;
})(typeof window !== 'undefined' ? window : globalThis);
