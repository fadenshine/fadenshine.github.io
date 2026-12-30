/* Universum · Seltene Orte: stille schwarze Löcher und Sternennebel. Nur Daten und Rechnung, kein Bild, läuft auch in node (pruefung/lochprobe.js).
   Schlüssel: L.s = Sagittarius A*, das echte Loch in der Mitte der Milchstraße, G.i = eine ganze Galaxie (Tafel in kern.js), L.0 und L.x.z = erfundenes schwarzes Loch, N.0 N.1 N.x.z = erfundener Nebel, N.e.i = echter Nebel (Ort echt, Gestalt gemalt). */
(function (W) {
'use strict';
var U = W.U, K = U.kern, V = K.V, S = U.sterne, Y = U.systeme, O = U.wunder = {};
O.RS = 2.95325;                                  /* km Schwarzschild-Radius je Sonnenmasse */
var LZ = 256, NZ = 128, sl = K.lj(K.SONNE), cache = {};   /* Kanten in Grundzellen zu 8 Lj */
function nr(k) { return S.nummer(k); }
function loch(key, ort, r) {
  var M = Math.exp(r.von(Math.log(1.35e6), Math.log(1.9e6))), rs = M * O.RS;   /* so schwer, dass am Rand nichts zerrt und der Fall gut 20 Sekunden dauert */
  return { key: key, name: 'Schwarzes Loch ' + nr(key), ort: ort, T: 5772, L: 0, loch: { M: M, rs: rs } };
}
/* Arten: 0 Sternenwiege, 1 Hülle eines alten Sterns, 2 Staub im Sternenlicht */
function nebel(key, ort, r, typ, R, name) {
  var n = { typ: typ, R: R, saat: [r.von(-60, 60), r.von(-60, 60), r.von(-60, 60)], haufen: [] }, i, a = V.norm([r.glocke(), r.glocke() * .6, r.glocke() + .01]);
  n.achse = a; n.quer = V.norm(V.kreuz(a, V.norm([r.glocke(), r.glocke() + 1.2, r.glocke()]))); n.oben = V.norm(V.kreuz(n.quer, a));
  n.kern = typ === 1 ? [0, 0, 0] : [r.von(-.12, .12), r.von(-.12, .12), r.von(-.12, .12)]; n.T = typ === 0 ? r.von(33000, 41000) : typ === 1 ? r.von(70000, 110000) : r.von(12500, 17000); n.z = [r(), r(), r(), r()];
  function st(v, T, M) { n.haufen.push({ v: V.mal(v, R), T: T, L: S.mv2L(M) }); }
  st(n.kern, n.T, typ === 1 ? 6.2 : typ === 0 ? -4.2 : -1.6);
  if (typ !== 1) { var z = typ === 0 ? 34 : 11; for (i = 0; i < z; i++) { var w = Math.pow(r(), 1.7) * (typ === 0 ? .55 : .7), d = V.norm([r.glocke(), r.glocke(), r.glocke() + .001]), h = r(); st(V.add(n.kern, V.mal(d, .015 + w)), h < .25 ? r.von(17000, 30000) : h < .7 ? r.von(8000, 14000) : r.von(3600, 5200), h < .25 ? r.von(-3, -.8) : r.von(-.4, 3.4)); } }
  return { key: key, name: name || (['Sternenwiege ', 'Planetarischer Nebel ', 'Staubnebel '][typ] + nr(key)), ort: ort, T: n.T, L: 0, nebel: n, echt: !!name };
}
/* echte Nebel: Name, Rektaszension h, Deklination Grad, Lj, Halbmesser Lj, Art (aus dem Gedächtnis, gerundet) */
var E = [['Orionnebel', 5.588, -5.39, 1344, 12, 0], ['Helixnebel', 22.494, -20.84, 650, 1.6, 1], ['Hantelnebel', 19.993, 22.72, 1360, 1.5, 1], ['Rosettennebel', 6.533, 4.95, 5200, 55, 0], ['Lagunennebel', 18.06, -24.38, 4100, 45, 0], ['Adlernebel', 18.313, -13.8, 5700, 35, 0], ['Plejadennebel', 3.787, 24.1, 440, 6.5, 2]];
function saat() { return K.zufall(K.hash.apply(null, [S.zahl, 7100].concat([].slice.call(arguments)))); }
function bau(k) {
  var p = k.split('.'), r, i, d, o, q;
  if (k === 'L.s') return { key: k, name: 'Sagittarius A*', ort: K.ort([0, 0, 0], [0, 0, 0]), T: 5772, L: 0, loch: { M: 4.3e6, rs: 4.3e6 * O.RS }, echt: true };
  if (p[0] === 'G') { o = p.length === 2 && K.galaxien[+p[1]]; return o && o.key === k ? { key: k, name: o.name, ort: o.ort, T: 5772, L: 0, galaxie: { nr: +p[1], R: o.R, g: o }, echt: true } : null; }
  if (k === 'L.0') { r = saat(1); d = V.norm([r.von(-1, 1), r.von(-.22, .22), r.von(-1, 1)]); return loch(k, K.plus(K.SONNE, V.mal(d, r.von(250, 330))), r); }
  if (k === 'N.0') { /* liegt nicht weit vom Loch: wo es hinter dem Dunkel weitergeht */ r = saat(2); d = V.norm([r.von(-1, 1), r.von(-.3, .3), r.von(-1, 1)]); o = O.aus('L.0').ort; q = V.norm(K.weg(K.SONNE, o)); if (V.dot(d, q) < 0) d = V.mal(d, -1); return nebel(k, K.plus(o, V.mal(d, r.von(60, 85))), r, 0, r.von(4.5, 6)); }
  if (k === 'N.1') { r = saat(3); d = V.norm([r.von(-1, 1), r.von(-.35, .35), r.von(-1, 1)]); return nebel(k, K.plus(K.SONNE, V.mal(d, r.von(110, 150))), r, 2, r.von(2.6, 3.4)); }
  if (p[0] === 'N' && p[1] === 'e') { i = +p[2]; o = E[i]; return o ? nebel(k, K.plus(K.SONNE, V.mal(K.himmel(o[1], o[2]), o[3])), K.zufall(K.hash(1, 7100, 4, i)) /* echte Nebel sehen in jeder Welt gleich aus */, o[5], o[4], o[0]) : null; }
  if (p.length !== 3) return null; var x = +p[1], z = +p[2]; if (x !== Math.floor(x) || z !== Math.floor(z)) return null;
  var L = p[0] === 'L', g = L ? LZ : NZ; r = saat(L ? 5 : 6, x, z); var bx = r(), bz = r(), h = r.glocke(), w = r(), t = r(), m = [(x + bx) * g * 8, h * (L ? 500 : 140), (z + bz) * g * 8];
  if (w > Math.min(.85, .62 * K.dichte([m[0], L ? 55 : m[1], m[2]], L ? 0 : 1))) return null; if (Math.hypot(m[0] - sl[0], m[2] - sl[2]) < (L ? 1500 : 1100)) return null;
  o = K.ort([0, 0, 0], m); if (L) return loch(k, o, r); t = t < .55 ? 0 : t < .8 ? 2 : 1; return nebel(k, o, r, t, t === 0 ? r.von(4, 11) : t === 1 ? r.von(.9, 1.8) : r.von(2.4, 4.5));
}
/* zwei Lagen: was lange keiner mehr braucht, fällt heraus, sonst wüchse der Vorrat bei stundenlangem Flug immer weiter; Benutztes bleibt dasselbe Objekt */
var alt = {}, zahl = 0; O.aus = function (k) { if (k in cache) return cache[k]; var x = k in alt ? alt[k] : bau(k); if (++zahl > 1500) { alt = cache; cache = {}; zahl = 1; } cache[k] = x; return x; };
O.vorrat = function () { return Object.keys(cache).length + Object.keys(alt).length; };
S.nachWunder = O.aus;
/* was in der Nähe liegt, das Nächste zuerst; wird nur neu gesucht, wenn man ein Stück geflogen ist */
var letzt = null, liste = [];
O.um = function (ort) {
  if (letzt && V.len(K.weg(letzt, ort)) < 40 && letzt.zahl === S.zahl) return liste;
  letzt = { c: ort.c.slice(), o: ort.o.slice(), zahl: S.zahl }; if (K.leere(ort).i || V.len(K.lj(ort)) > 90000) return liste = []; var k = ['L.s', 'L.0', 'N.0', 'N.1'].concat(E.map(function (e, i) { return 'N.e.' + i; })), a, b;
  [['L.', LZ, 2], ['N.', NZ, 2]].forEach(function (g) { var x = Math.floor(ort.c[0] / g[1]), z = Math.floor(ort.c[2] / g[1]); for (a = -g[2]; a <= g[2]; a++) for (b = -g[2]; b <= g[2]; b++) k.push(g[0] + (x + a) + '.' + (z + b)); });
  liste = k.map(O.aus).filter(Boolean).map(function (s) { return { s: s, d: V.len(K.weg(ort, s.ort)) }; }).filter(function (e) { return e.d < 6500; }).sort(function (p, q) { return p.d - q.d; }); return liste;
};
/* die weiten Ziele, immer wählbar */
O.fern = function (ort) { var w = K.leere(ort); return ['L.s', 'G.1', 'G.0', 'G.2', 'G.3', 'G.4'].map(O.aus).map(function (s) { return { s: s, d: V.len(K.weg(ort, s.ort)) }; }).filter(function (e) { return !e.s.loch || (w.i === 0 && w.d < 60000 && e.d > 6500); }); };
/* ein heller Stern mit schöner Welt tief in einer Galaxie: immer derselbe, damit man wiederkommen kann */
O.hinein = function (s) {
  var g = s.galaxie.g, w = K.lj(K.plus(g.ort, K.ausGalaxie(g, [19000, 60, 9000]))).map(function (x) { return Math.floor(x / 40); }), b = null, bw = -99, i, n, st, y, p, v; if (!s.galaxie.nr) return null;
  for (i = 0; i < 27; i++) { var c = [w[0] + i % 3, w[1] + Math.floor(i / 3) % 3, w[2] + Math.floor(i / 9)]; for (n = Math.min(24, S.anzahl(1, c[0], c[1], c[2])); n-- > 0;) { st = S.stern(1, c[0], c[1], c[2], n); if (!st) continue; y = Y.aus(st); p = Y.schoenste(y, function () { return 0; }); if (!p) continue; v = Y.wert(p); if (v > bw) { bw = v; b = { stern: st, p: p }; } } }
  return b;
};
var GS = ['Unsere Galaxie von außen. Irgendwo da drin ist Zuhause.', 'Unsere große Nachbarin. Von der Erde aus sieht man sie mit bloßem Auge.', 'Eine kleine Begleiterin der Milchstraße, zu sehen am Südhimmel.', 'Noch kleiner und lockerer. Auch sie zieht mit der Milchstraße.', 'Kleiner als Andromeda, mit lockeren Armen.'];
O.satz = function (s) {
  if (s.galaxie) return GS[s.galaxie.nr]; if (s.key === 'L.s') return 'Das Schwarze Loch in der Mitte der Milchstraße.\nFür das Auge dunkel, ringsum drängen sich Sterne.';
  if (s.loch) return 'Kein Licht, kein Ring. Nur die Sterne biegen sich darum.';
  var t = s.nebel.typ; return t === 0 ? 'Hier werden Sterne geboren. Ihr Licht lässt das Gas leuchten.' : t === 1 ? 'Ein alter Stern hat seine Hülle abgeworfen. Langsam treibt sie davon.' : 'Feiner Staub, der das Licht junger Sterne streut.';
};
O.art = function (s) { return s.galaxie ? 'rund ' + (Math.round(s.galaxie.R / 5000) * 10000).toLocaleString('de-DE') + ' Lichtjahre groß' : s.loch ? 'so schwer wie ' + (s.loch.M / 1e6).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' Millionen Sonnen' : 'rund ' + (s.nebel.R * 2).toLocaleString('de-DE', { maximumFractionDigits: s.nebel.R < 5 ? 1 : 0 }) + ' Lichtjahre groß'; };
/* Ersatz für ein Sternsystem: ein Ort ohne Welten */
O.system = function (s) { return { stern: s, d: { R: s.loch ? s.loch.rs : (s.nebel || s.galaxie).R * K.LJ, Lb: 0, M: s.loch ? s.loch.M : 1, zwerg: false }, planeten: [], koerper: [], pol: [0, 1, 0], x: [1, 0, 0], y: [0, 0, -1], flecken: 0, saat: 1, loch: s.loch || null, nebel: s.nebel || null }; };

/* ---------- Licht um das Loch. Alle Längen in Randhalbmessern (rs = 1) ---------- */
var L = O.linse = {}, BC = L.BC = 1.5 * Math.sqrt(3), N = L.N = 512, LOG = L.LOG = 15;
function RF(x, y, z) { for (var i = 0; i < 40; i++) { var a = Math.sqrt(x), b = Math.sqrt(y), c = Math.sqrt(z), l = a * b + b * c + c * a; x = (x + l) / 4; y = (y + l) / 4; z = (z + l) / 4; var m = (x + y + z) / 3, X = 1 - x / m, Y = 1 - y / m, Q = 1 - z / m; if (Math.max(Math.abs(X), Math.abs(Y), Math.abs(Q)) < 2e-3) { var e2 = X * Y - Q * Q, e3 = X * Y * Q; return (1 + (e2 / 24 - .1 - 3 * e3 / 44) * e2 + e3 / 14) / Math.sqrt(m); } } return 0; }
function F(s2, k2) { return Math.sqrt(s2) * RF(Math.max(0, 1 - s2), 1 - k2 * s2, 1); }
/* überstrichener Winkel von weit draußen bis u = 1/r, Bahn mit Stoßweite b > BC: u'^2 = 1/b^2 - u^2 + u^3 */
function bogen(b, u0, umkehr) {
  var w = Math.acos(Math.max(-1, 1 - 13.5 / (b * b))) / 3, u2 = 1 / 3 + 2 / 3 * Math.cos(w), u1 = 1 / 3 + 2 / 3 * Math.cos(w - 2.0943951023931953), u3 = 1 / 3 + 2 / 3 * Math.cos(w + 2.0943951023931953);
  var k2 = Math.min(1 - 1e-15, (u1 - u3) / (u2 - u3)), v = 2 / Math.sqrt(u2 - u3), f0 = F(-u3 / (u1 - u3), k2), f = F(Math.min(1, (u0 - u3) / (u1 - u3)), k2); return umkehr ? v * (2 * F(1, k2) - f - f0) : v * (f - f0);
}
/* dasselbe für b < BC, ohne Umkehr */
function gerade(b, u0) { var e = Math.sqrt(Math.max(1e-24, 1 / (b * b) - 4 / 27)), a = Math.asinh(-2 / 3 / e), c = Math.asinh((u0 - 2 / 3) / e), n = 28, h = (c - a) / n, s = 0; for (var i = 0; i <= n; i++) { var x = Math.exp(a + h * i), u = 2 / 3 + e * (x - 1 / x) / 2, g = 1 / (b * b) + u * u * (u - 1); s += (i === 0 || i === n ? 1 : i % 2 ? 4 : 2) * e * (x + 1 / x) / 2 / Math.sqrt(Math.max(1e-24, g)); } return s * h / 3; }
/* halber Winkel des Dunkels. r Abstand, s Tempo nach außen gegenüber dem freien Fall aus der Ferne; s = 1/sqrt(r) heißt stillstehen */
L.dunkel = function (r, s) { var be = 1 / Math.sqrt(r), A = Math.sqrt(r * r + BC * BC * be * be), d = Math.atan2(BC * be, r), a = Math.asin(Math.min(1, BC / A)), w = r > 1.5 ? a - d : Math.PI - a - d, c = Math.cos(w); return Math.atan2(Math.sin(w) * Math.sqrt(1 - s * s) , (c - s)); };
/* ein Blickwinkel a (0 = zum Loch) -> {phi: wo das Licht am fernen Himmel herkommt, D: Farbverschiebung} */
L.strahl = function (r, s, a) {
  var be = 1 / Math.sqrt(r), co = Math.cos(a), c = (co + s) / (1 + s * co), si = Math.sin(a) * Math.sqrt(1 - s * s) / (1 + s * co), E = 1 - be * c; if (E <= 0) return null;
  var b = r * si / E, D = (1 - s * c) / Math.sqrt(1 - s * s) / E, innen = c < be, d;
  if (innen) { if (b < BC) d = b < 1e-9 ? 0 : gerade(b, 1 / r); else if (r >= 1.5) d = bogen(b, 1 / r, false); else return null; } else { if (r < 1.5 || b <= BC) return null; d = bogen(b, 1 / r, true); }
  return { phi: Math.PI - d, D: D };
};
/* Tabelle für die Grafik. Zeile 0: Blick -> Himmel. Zeile 1: Stern -> seine zwei Bilder (Winkel und Steigung) */
var T = L.T = new Float32Array(N * 2 * 4), al = new Float64Array(N), ph = new Float64Array(N);
L.fuelle = function (r, s) {
  var w = L.rand = L.dunkel(r, s), i, j, z, vor = 0, b, x;
  for (i = N - 1; i >= 0; i--) { al[i] = w + (Math.PI - w) * Math.exp(-LOG * (1 - i / (N - 1))); z = L.strahl(r, s, al[i]); if (z) vor = z; ph[i] = vor.phi; T[i * 4] = vor.phi; T[i * 4 + 1] = vor.D; }
  function such(p, st) { /* ph wächst mit i */ var lo = 0, hi = N - 1; if (p <= ph[0]) return [al[0], 0]; while (hi - lo > 1) { var m = lo + hi >> 1; if (ph[m] > p) hi = m; else lo = m; } var f = (p - ph[lo]) / (ph[hi] - ph[lo] || 1), A = al[lo] - w, B = al[hi] - w, q = Math.pow(B / A, f), a = A * q; return [w + a, a * Math.log(B / A) / (ph[hi] - ph[lo] || 1)]; }
  for (j = 0; j < N; j++) { x = j / (N - 1); b = Math.PI * x * x * x; var e = such(b), g = such(-b); i = (N + j) * 4; T[i] = e[0]; T[i + 1] = e[1]; T[i + 2] = g[0]; T[i + 3] = g[1]; }
  return w;
};
/* freier Fall aus der Ruhe bei h: Tempo nach außen gegenüber dem Fall aus der Ferne, und wie schnell die Uhr zu Hause dagegen läuft */
L.fall = function (r, h) { var b2 = 1 / r, e2 = 1 - 1 / h, q = Math.max(0, b2 + e2 - 1), v = (Math.sqrt(b2) - Math.sqrt(e2 * q)) / (b2 + e2); v = Math.max(-.999999, Math.min(.999999, v)); return { s: v, heim: 1 / Math.sqrt(1 - v * v) }; };
L.uhr = function (r) { return 1 / Math.sqrt(1 - 1 / r); };

/* ---------- Farbe leuchtender Gase bei Fahrt: einzelne Linien wandern, andere rücken nach ---------- */
O.LINIEN = 256;
O.linien = function () {
  function g(l, m, a, b) { var t = (l - m) / (l < m ? a : b); return Math.exp(-.5 * t * t); }
  function xyz(l) { return [1.056 * g(l, 599.8, 37.9, 31) + .362 * g(l, 442, 16, 26.7) - .065 * g(l, 501.1, 20.4, 26.2), .821 * g(l, 568.8, 46.9, 40.5) + .286 * g(l, 530.9, 16.3, 31.1), 1.217 * g(l, 437, 11.8, 36) + .681 * g(l, 459, 26, 13.8)]; }
  var Z = [[[656.3, 2.86], [486.1, 1], [434, .47], [410, .26], [587.6, .13], [372.7, 1.4], [953, .9], [907, .35], [1083, .5], [1282, .16], [1875, .34], [2166, .03], [4051, .08], [280, .25], [191, .5], [121.6, 5]], [[500.7, 3], [495.9, 1], [486.1, .8], [656.3, .9], [386.9, .4], [372.7, .5], [953, .7], [1083, .5], [1875, .3], [280, .3], [191, 1.5], [155, 1.5], [121.6, 6]]], a = new Float32Array(O.LINIEN * 2 * 4), Y1 = [0, 0], i, r;
  function farbe(l, D) { var s = [0, 0, 0]; l.forEach(function (z) { for (var k = -2; k <= 2; k++) { var q = xyz(z[0] / D + k * 9), w = [.12, .24, .28, .24, .12][k + 2] * z[1]; s[0] += q[0] * w; s[1] += q[1] * w; s[2] += q[2] * w; } }); var c = .05; return [s[0] + c, s[1] + c, s[2] + c]; }
  for (r = 0; r < 2; r++) { Y1[r] = farbe(Z[r], 1)[1]; for (i = 0; i < O.LINIEN; i++) { var D = Math.exp(Math.log(.1) + Math.log(100) * i / (O.LINIEN - 1)), c = farbe(Z[r], D), X = c[0] / c[1], q = c[2] / c[1], f = [3.2406 * X - 1.5372 - .4986 * q, -.9689 * X + 1.8758 + .0415 * q, .0557 * X - .204 + 1.057 * q].map(function (x) { return Math.max(0, Math.min(3.2, x)); }), l = .2126 * f[0] + .7152 * f[1] + .0722 * f[2], h = Math.pow(c[1] / Y1[r], .45); for (var k = 0; k < 3; k++) a[(r * O.LINIEN + i) * 4 + k] = (.40 * f[k] / l + .60) * h; a[(r * O.LINIEN + i) * 4 + 3] = 1; } }
  return a;
};
/* Einhängen: Systeme und Sternarten kennen die neuen Orte */
var aus0 = Y.aus, art0 = Y.sternart, stern0 = Y.stern, key0 = S.ausKey;
Y.aus = function (s) { return s.loch || s.nebel || s.galaxie ? O.system(s) : aus0(s); };
Y.stern = function (s) { return s.loch || s.nebel || s.galaxie ? O.system(s).d : stern0(s); };
Y.sternart = function (s, d) { return s.loch || s.nebel || s.galaxie ? O.art(s) : art0(s, d); };
S.ausKey = function (k) { return /^[LNG]\./.test(k) ? O.aus(k) : key0(k); };
if (typeof module !== 'undefined') module.exports = U;
})(typeof window !== 'undefined' ? window : globalThis);
