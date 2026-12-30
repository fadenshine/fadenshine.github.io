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
var ART = 'artist’s impression';
function ly(d, ca) { return (ca ? 'about ' : '') + (d < 100 && !ca ? d.toFixed(1) : K.zahl(d, d >= 1e6 ? 2 : 3)) + ' ly'; }
function zeit(tage) { return tage < 1 ? K.zahl(tage * 24) + ' hours' : tage < 700 ? K.zahl(tage) + ' days' : K.zahl(tage / 365.25) + ' years'; }
/* Art des Sterns aus Temperatur und gerechneter Größe; vorsichtiger als die Kurzworte des Spiels, die etwa Sadalmelik (knapp 5.000 Grad) „red giant“ nennen */
function sternart(s) { var d = Y.stern(s), g = d.R / K.RSONNE; if (d.zwerg) return 'white dwarf'; if (g > 7) return 'giant star'; return s.T < 2400 ? 'brown dwarf or very cool star' : s.T < 3900 ? 'red dwarf star' : s.T < 5200 ? 'orange star' : s.T < 6200 ? 'yellow star like the Sun' : s.T < 7600 ? 'bright white star' : 'blue-white star'; }
function gross(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
function fertig(o) { o.zahlen = o.zahlen || []; o.zeilen = [o.art].concat(o.zahlen.map(function (z) { return z.join(' '); }), [o.herkunft, o.sicht || '']); return o; }
ZS.tafel = function (s, p) { var h = HL.von(s, p); if (h) return fertig(h.tafel()); return fertig(angaben(s, p)); };
function angaben(s, p) {
  var d = V.len(K.weg(K.SONNE, s.ort)), nm = U.spiel.name, q, l, S0, ge;
  if (s.galaxie) return { name: s.name, art: s.galaxie.nr ? ['', 'Our big neighbor galaxy', 'Companion galaxy of the Milky Way', 'Companion galaxy of the Milky Way', 'Neighbor galaxy, smaller than ours'][s.galaxie.nr] : 'Our own galaxy, seen from outside', zahlen: [s.galaxie.nr ? [ly(d, 1), 'from Earth'] : [ly(d, 1), 'from its center to Earth'], [ly(Math.round(s.galaxie.R / 5000) * 10000, 1), 'across']], herkunft: 'Distance measured · Stars: ' + ART, sicht: 'Long-exposure view', punkt: 1 };
  if (s.loch) return s.echt ? { name: s.name, art: 'Black hole at the center of the Milky Way', zahlen: [['about ' + K.zahl(s.loch.M, 2), 'times the mass of the Sun'], [ly(d, 1), 'from Earth'], ['about ' + K.zahl(s.loch.rs * 2, 2) + ' km', 'wide at its horizon']], herkunft: 'Mass measured · Light bending modelled', sicht: 'Simulated view, without the gas around it' } : { name: nm(s), art: 'Imagined black hole', herkunft: 'Imagined for this journey · Light bending modelled' };
  if (s.nebel) return s.echt ? { name: s.name, art: ['Stellar nursery, a cloud where stars form', 'Planetary nebula, the shell of a dying star', 'Dust lit up by young stars'][s.nebel.typ], zahlen: [[ly(d, 1), 'from Earth'], [ly(s.nebel.R * 2, 1), 'across']], herkunft: 'Distance measured · Shape: ' + ART, sicht: 'Long-exposure view', punkt: 1 } : { name: nm(s), art: 'Imagined nebula', herkunft: 'Imagined for this journey', sicht: 'Long-exposure view', punkt: 1 };
  if (s.key === 'sol' && !p) return { name: 'The Sun', art: 'Our own star', zahlen: [['150 million km', 'from Earth'], [K.zahl(s.T - 273) + ' °C', 'at the surface'], [K.zahl(K.RSONNE / K.RERDE), 'times as wide as Earth']], herkunft: 'Measured', sicht: 'Dimmed view' };
  if (s.key === 'sol') {
    l = [[K.zahl(p.R * 2) + ' km', 'wide']]; if (p.mond) l.push([K.zahl(p.am * p.von.R) + ' km', 'from ' + p.von.name], [zeit(p.jahr * 365.25), 'once around ' + p.von.name]); else l.push(p.key === 'sol:2' ? ['150 million km', 'from the Sun, on average'] : [K.zahl(p.a * K.AE, 3) + ' km', 'from the Sun, on average'], [zeit(p.jahr * 365.25), 'one year here']);
    return { name: p.key === 'sol:2m0' ? 'The Moon' : p.name, art: p.key === 'sol:2' ? 'Home, third planet of our Sun' : p.key === 'sol:2m0' ? 'Moon of Earth' : p.mond ? 'Moon of ' + p.von.name : 'Planet of our Sun', zahlen: l, herkunft: 'Measured', sicht: 'Eye view · ' + (p.karte && U.karten && U.karten.satz(p.karte) ? (p.karte === 'erde' ? 'Surface: NASA, July 2004 · Heights: NOAA' : 'Surface: NASA imagery') : (p.art === 4 || p.art === 7 || p.key === 'sol:1' || p.name === 'Titan' ? 'Clouds: ' : 'Surface: ') + ART) };
  }
  if (p) {
    q = p.echt && (Y.bekannt(s.key) || { p: [] }).p[p.nr]; if (!q) return { name: nm(s, p), art: p.mond ? 'Imagined moon' : 'Imagined world', herkunft: 'Imagined for this journey', sicht: 'Eye view · ' + gross(ART) };
    S0 = Y.stern(s).Lb / p.a / p.a; var bahn = q.k & 24, gr = q.k & 1;
    return { name: p.name, art: 'Planet of ' + K.ein(sternart(s)) + ', found in ' + q.seit, zahlen: [[(q.k & 16 ? 'about ' : '') + zeit(q.tage), 'one year here'], K.zahl(q.re, gr ? 2 : 3) === '1' ? ['about as wide', 'as Earth'] : [(gr ? 'about ' : '') + K.zahl(q.re, gr ? 2 : 3), 'times as wide as Earth'], [K.zahl(S0, 2), S0 >= 1.05 ? 'times the starlight Earth gets' : 'of the starlight Earth gets']],
      herkunft: (!bahn && !gr ? 'Orbit and size measured' : bahn && gr ? 'Orbit and size estimated' : bahn ? 'Size measured · Orbit estimated' : 'Orbit measured · Size estimated') + ' · Light modelled', sicht: 'Eye view · ' + (p.art === 4 || p.art === 7 ? 'Clouds: ' : 'Surface: ') + ART };
  }
  if (!s.echt) return { name: nm(s), art: 'Imagined star', herkunft: 'Imagined for this journey' };
  ge = Y.stern(s).R / K.RSONNE; return { name: s.name, art: gross(sternart(s)), zahlen: [[ly(d, s.geschaetzt), 'from Earth'], [K.zahl(s.T - 273) + ' °C', 'at the surface'], [(ge > 7 ? 'about ' : '') + K.zahl(ge, 2), 'times as wide as the Sun']], herkunft: (s.geschaetzt ? 'Distance estimated' : 'Distance measured') + ' · Size modelled', sicht: 'Dimmed view' };
}
if (typeof module !== 'undefined') module.exports = U;
})(typeof window !== 'undefined' ? window : globalThis);
