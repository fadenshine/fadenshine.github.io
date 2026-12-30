/* Universum · Kern: Zufall, Maße, Physik. Kennt weder Bild noch Seite, läuft auch in node (siehe pruefung/physik.js). */
(function (W) {
'use strict';
var U = W.U = W.U || {};
var K = U.kern = {};
K.VERSION = 'v1';
K.LJ = 9460730472580.8;      /* km je Lichtjahr */
K.C = 299792.458;            /* km/s */
K.JAHR = 31557600;           /* s */
K.AE = 149597870.7;          /* km */
K.RSONNE = 695700; K.RERDE = 6371;
K.ZELLE = 8;                 /* Lj, Kante der Grundzelle */
K.WMAX = 0.9999 / Math.sqrt(1 - 0.9999 * 0.9999);  /* w = gamma*beta bei 99,99 % */

/* ---------- Zufall: nur ganze Zahlen, überall gleich ---------- */
function misch(h, k) { k = Math.imul(k, 0xcc9e2d51); k = (k << 15) | (k >>> 17); k = Math.imul(k, 0x1b873593); h ^= k; h = (h << 13) | (h >>> 19); return (Math.imul(h, 5) + 0xe6546b64) | 0; }
function ende(h) { h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return h >>> 0; }
function wort(h, n) { var hi = Math.floor(n / 4294967296); return misch(misch(h, (n - hi * 4294967296) | 0), hi | 0); }
K.hash = function () { var h = 0x2f0b4c47; for (var i = 0; i < arguments.length; i++) h = wort(h, arguments[i]); return ende(h); };
K.zufall = function (s) { /* sfc32 */
  var a = 0x9e3779b9 ^ s, b = 0x243f6a88, c = 0xb7e15162, d = s | 1;
  function z() { a |= 0; b |= 0; c |= 0; d |= 0; var t = (a + b | 0) + d | 0; d = d + 1 | 0; a = b ^ b >>> 9; b = c + (c << 3) | 0; c = (c << 21 | c >>> 11); c = c + t | 0; return (t >>> 0) / 4294967296; }
  for (var i = 0; i < 12; i++) z();
  z.von = function (x, y) { return x + (y - x) * z(); };
  z.aus = function (l) { return l[Math.floor(z() * l.length)]; };
  z.glocke = function () { return (z() + z() + z() + z() - 2) * 0.866; };
  return z;
};

/* ---------- Vektoren ---------- */
var V = K.V = {
  add: function (a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; },
  sub: function (a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; },
  mal: function (a, s) { return [a[0] * s, a[1] * s, a[2] * s]; },
  dot: function (a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; },
  kreuz: function (a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; },
  len: function (a) { return Math.hypot(a[0], a[1], a[2]); },
  norm: function (a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  misch: function (a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; },
  quer: function (a) { return V.norm(V.kreuz(a, Math.abs(a[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])); },
  dreh: function (v, k, w) { /* um Achse k */ var c = Math.cos(w), s = Math.sin(w), d = V.dot(k, v) * (1 - c), x = V.kreuz(k, v); return [v[0] * c + x[0] * s + k[0] * d, v[1] * c + x[1] * s + k[1] * d, v[2] * c + x[2] * s + k[2] * d]; }
};
/* Lage als Quaternion [x,y,z,w] */
K.Q = {
  mal: function (a, b) { return [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]]; },
  um: function (k, w) { var s = Math.sin(w / 2); return [k[0] * s, k[1] * s, k[2] * s, Math.cos(w / 2)]; },
  norm: function (q) { var l = Math.hypot(q[0], q[1], q[2], q[3]); return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; },
  dreh: function (q, v) { var u = [q[0], q[1], q[2]], t = V.mal(V.kreuz(u, v), 2); return V.add(V.add(v, V.mal(t, q[3])), V.kreuz(u, t)); },
  slerp: function (a, b, t) { var d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], s = d < 0 ? -1 : 1; d = Math.abs(d); var p, q; if (d > 0.9995) { p = 1 - t; q = t; } else { var o = Math.acos(d), so = Math.sin(o); p = Math.sin((1 - t) * o) / so; q = Math.sin(t * o) / so; } q *= s; return K.Q.norm([a[0] * p + b[0] * q, a[1] * p + b[1] * q, a[2] * p + b[2] * q, a[3] * p + b[3] * q]); },
  winkel: function (a, b) { return 2 * Math.acos(Math.min(1, Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]))); },
  blick: function (vorn, oben) { /* Kamera schaut nach -z */
    var z = V.mal(V.norm(vorn), -1), x = V.kreuz(oben, z); if (V.len(x) < 1e-4) x = V.quer(z); x = V.norm(x); var y = V.kreuz(z, x);
    var m = [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]], t = m[0] + m[4] + m[8], s;
    if (t > 0) { s = Math.sqrt(t + 1) * 2; return K.Q.norm([(m[7] - m[5]) / s, (m[2] - m[6]) / s, (m[3] - m[1]) / s, s / 4]); }
    if (m[0] > m[4] && m[0] > m[8]) { s = Math.sqrt(1 + m[0] - m[4] - m[8]) * 2; return K.Q.norm([s / 4, (m[1] + m[3]) / s, (m[2] + m[6]) / s, (m[7] - m[5]) / s]); }
    if (m[4] > m[8]) { s = Math.sqrt(1 + m[4] - m[0] - m[8]) * 2; return K.Q.norm([(m[1] + m[3]) / s, s / 4, (m[5] + m[7]) / s, (m[2] - m[6]) / s]); }
    s = Math.sqrt(1 + m[8] - m[0] - m[4]) * 2; return K.Q.norm([(m[2] + m[6]) / s, (m[5] + m[7]) / s, s / 4, (m[3] - m[1]) / s]);
  }
};

/* ---------- Orte: ganze Zelle plus Rest in Lj ---------- */
K.ort = function (c, o) { return K.ordne({ c: c.slice(), o: o.slice() }); };
K.ordne = function (p) { for (var i = 0; i < 3; i++) { var n = Math.floor(p.o[i] / K.ZELLE); if (n) { p.c[i] += n; p.o[i] -= n * K.ZELLE; } } return p; };
K.weg = function (a, b) { return [(b.c[0] - a.c[0]) * 8 + (b.o[0] - a.o[0]), (b.c[1] - a.c[1]) * 8 + (b.o[1] - a.o[1]), (b.c[2] - a.c[2]) * 8 + (b.o[2] - a.o[2])]; };
K.plus = function (p, v) { return K.ordne({ c: p.c.slice(), o: [p.o[0] + v[0], p.o[1] + v[1], p.o[2] + v[2]] }); };
K.lj = function (p) { return [p.c[0] * 8 + p.o[0], p.c[1] * 8 + p.o[1], p.c[2] * 8 + p.o[2]]; };
/* Galaxie: Ebene x/z, Mitte im Ursprung, Sonne bei 26.700 Lj */
K.SONNE = K.ort([3337, 6, 0], [4, 7, 4]);
/* Himmelskoordinaten (2000) in unsere Achsen: Mitte der Milchstraße liegt von der Sonne aus bei -x, Nordpol +y */
K.himmel = function (raStd, dek) {
  var a = raStd * Math.PI / 12, d = dek * Math.PI / 180, x = Math.cos(d) * Math.cos(a), y = Math.cos(d) * Math.sin(a), z = Math.sin(d);
  return K.vonAequator([x, y, z]);
};
K.vonAequator = function (v) {
  var g = [-0.0548755604 * v[0] - 0.8734370902 * v[1] - 0.4838350155 * v[2], 0.4941094279 * v[0] - 0.44482963 * v[1] + 0.7469822445 * v[2], -0.867666149 * v[0] - 0.1980763734 * v[1] + 0.4559837762 * v[2]];
  return [-g[0], g[2], g[1]];
};
/* e hoch minus x nur aus Malnehmen, damit jeder Browser dasselbe zählt */
K.ab = function (x) { if (x > 40) return 0; var y = 1 / (1 + x / 1024); for (var i = 0; i < 10; i++) y *= y; return y; };
/* Sterndichte gegenüber der Sonnenumgebung */
K.dichte = function (p, jung) {
  var R = Math.sqrt(p[0] * p[0] + p[2] * p[2]), h = jung ? 320 : 1000, d = K.ab(R / 8500) / K.ab(26700 / 8500) * K.ab(Math.abs(p[1]) / h) / K.ab(55 / h);
  var r2 = p[0] * p[0] + p[1] * p[1] * 2.2 + p[2] * p[2]; if (!jung) d += 60 / (1 + r2 / 2.2e6) / (1 + r2 / 2.2e6);
  for (var i = 1; i < K.galaxien.length; i++) d += dichteIn(K.galaxien[i], p, jung);
  return d + 0.00002;
};
/* Galaxien. Ort, Größe und Neigung echt (gerundet, aus dem Gedächtnis), Gestalt gemalt. Gerechnet wird jede in ihren eigenen Achsen (y = Pol) und
   in Maßen der Milchstraße: s = Größe gegenüber ihr. arm: [Steigung der Arme, Stärke, Mittenball, Ring], art: [Unordnung, Staub, Sternwiegen, Sterndichte] */
function galaxie(key, name, ra, dek, weit, neig, pw, s, arm, art, saat) {
  var g = { key: key, name: name, s: s, R: 50000 * s, arm: arm, art: art, saat: saat, A: [[1, 0, 0], [0, 1, 0], [0, 0, 1]] }; if (!weit) { g.ort = K.ort([0, 0, 0], [0, 0, 0]); g.mitte = [0, 0, 0]; return g; }
  var r = K.himmel(ra, dek), n = K.himmel(0, 90), i = neig * Math.PI / 180, w = pw * Math.PI / 180; g.ort = K.plus(K.SONNE, V.mal(r, weit)); g.mitte = K.lj(g.ort);
  var N = V.norm(V.sub(n, V.mal(r, V.dot(n, r)))), O = V.norm(V.sub(K.himmel(ra + 6, 0), V.mal(r, V.dot(K.himmel(ra + 6, 0), r)))); /* Nord und Ost am Himmel */
  var lang = V.add(V.mal(N, Math.cos(w)), V.mal(O, Math.sin(w))), nah = V.sub(V.mal(N, Math.sin(w)), V.mal(O, Math.cos(w))); /* nah: zu uns gekippte Seite, 90 Grad westlich der langen Achse */
  var y = V.add(V.mal(nah, -Math.sin(i)), V.mal(r, -Math.cos(i))); g.A = [lang, V.norm(y), V.norm(V.kreuz(lang, y))]; return g;
}
K.inGalaxie = function (g, v) { return [V.dot(g.A[0], v) / g.s, V.dot(g.A[1], v) / g.s, V.dot(g.A[2], v) / g.s]; };
K.ausGalaxie = function (g, q) { return V.mal(V.add(V.add(V.mal(g.A[0], q[0]), V.mal(g.A[1], q[1])), V.mal(g.A[2], q[2])), g.s); };
/* nur innerhalb ihrer Grenze, sonst glatt null: in der Milchstraße bleibt jeder Stern, wo er war */
function dichteIn(g, p, jung) {
  var v = [p[0] - g.mitte[0], p[1] - g.mitte[1], p[2] - g.mitte[2]], m = 60000 * g.s; if (Math.abs(v[0]) > m || Math.abs(v[1]) > m || Math.abs(v[2]) > m) return 0;
  var q = K.inGalaxie(g, v), R = Math.sqrt(q[0] * q[0] + q[2] * q[2]), h = jung ? 320 : 1000, r2 = q[0] * q[0] + q[1] * q[1] * 2.2 + q[2] * q[2], d = K.ab(R / 8500) / K.ab(26700 / 8500) * K.ab(Math.abs(q[1]) / h); if (R > 60000) return 0;
  if (!jung) d += 60 * g.arm[2] / (1 + r2 / 2.2e6) / (1 + r2 / 2.2e6); return d * g.art[3];
}
/* Wo bin ich? {i: Galaxie, in der oder der am nächsten man ist, d: Lj bis zu ihrem Rand (0 = darin)}. Stetig, damit Tempo und Bild daran hängen können */
/* wie dicht das Licht um die Mitte steht, dieselbe Regel wie ball() in glsl.js; in den Armen 0 */
K.enge = function (ort) { return K.galaxien.reduce(function (h, g) { var q = K.inGalaxie(g, K.weg(g.ort, ort)), r = V.len([q[0] * .93, q[1] * 1.55, q[2] * 1.05]); return h + (r > 20000 ? 0 : (5 * Math.exp(-r / 1500) + 26 * Math.exp(-r / 420)) * g.arm[2]); }, 0); };
K.leere = function (ort) {
  var b = { i: 0, d: Infinity }; K.galaxien.forEach(function (g, i) { var q = K.inGalaxie(g, K.weg(g.ort, ort)), R2 = q[0] * q[0] + q[2] * q[2], e = Math.sqrt(R2 / 2.025e9 + q[1] * q[1] / 4e6), d = e <= 1 ? 0 : Math.sqrt(R2 + q[1] * q[1]) * (1 - 1 / e) * g.s; if (d < b.d) b = { i: i, d: d }; }); return b;
};

/* Zahlen für den Schirm (englisch): drei gültige Ziffern, ab einer Million ausgeschrieben. gen = Ziffern */
K.zahl = function (x, gen) {
  gen = gen || 3; if (!isFinite(x) || x === 0) return '0'; var G = ['', ' Millionen', ' Milliarden', ' Billionen', ' Billiarden', ' Trillionen'], a = Math.abs(x), i, y, s, n; function rund(v) { var p = Math.pow(10, Math.floor(Math.log10(v)) - gen + 1); return Math.round(v / p) * p; }
  a = rund(a); if (a < 1e6) i = 0; else i = Math.min(5, Math.floor(Math.log10(a) / 3 + 1e-9) - 1); y = i ? a / Math.pow(10, 3 * i + 3) : a; n = Math.max(0, Math.min(3, gen - 1 - Math.floor(Math.log10(y) + 1e-9))); s = y.toLocaleString('de-DE', { maximumFractionDigits: n }); return (x < 0 ? '−' : '') + s + (s === '1' ? G[i].replace(/onen$/, 'on').replace(/den$/, 'de') : G[i]);
};
/* a oder an */
K.ein = function (t) { return (/^[aeiou]/i.test(t) ? 'an ' : 'a ') + t; };
K.galaxien = [
  galaxie('G.0', 'Milchstraße', 0, 0, 0, 0, 0, 1, [Math.tan(.22), 1, 1, 0], [0, 1, 1, 1], 0),
  galaxie('G.1', 'Andromedagalaxie', 0.7123, 41.269, 2540000, 77, 38, 1.5, [Math.tan(.15), .85, 1.35, 1], [0, 1, .8, 1], 71),
  galaxie('G.2', 'Große Magellansche Wolke', 5.393, -69.756, 163000, 35, 130, .32, [Math.tan(.5), .45, .05, 0], [1, .35, 1.7, .6], 23),
  galaxie('G.3', 'Kleine Magellansche Wolke', 0.879, -72.829, 200000, 60, 45, .2, [Math.tan(.6), .2, .02, 0], [1.4, .2, 1.1, .5], 47),
  galaxie('G.4', 'Dreiecksgalaxie', 1.5641, 30.66, 2730000, 55, 23, .55, [Math.tan(.42), 1.1, .12, 0], [.25, .6, 1.8, .8], 113)
];

/* ---------- Licht: ideale heiße Körper, sichtbar gewichtet ---------- */
function g(l, m, s1, s2) { var t = (l - m) / (l < m ? s1 : s2); return Math.exp(-0.5 * t * t); }
var N = K.TN = 512, T0 = 500, T1 = 2e7, LT0 = Math.log(T0), LTS = Math.log(T1 / T0);
K.TAB = new Float32Array(N * 4);
(function () {
  var wl = [], i, j; for (i = 380; i <= 780; i += 5) wl.push([i, 1.056 * g(i, 599.8, 37.9, 31) + 0.362 * g(i, 442, 16, 26.7) - 0.065 * g(i, 501.1, 20.4, 26.2), 0.821 * g(i, 568.8, 46.9, 40.5) + 0.286 * g(i, 530.9, 16.3, 31.1), 1.217 * g(i, 437, 11.8, 36) + 0.681 * g(i, 459, 26, 13.8)]);
  function XYZ(T) { var X = 0, Y = 0, Z = 0; for (var j = 0; j < wl.length; j++) { var w = wl[j], x = 14387768.8 / (w[0] * T), B = Math.pow(w[0] / 560, -5) * (x > 600 ? 0 : 1 / Math.expm1(x)); X += B * w[1]; Y += B * w[2]; Z += B * w[3]; } return [X, Y, Z]; }
  var Y0 = XYZ(5772), w0 = [1, 1, 1];
  function rgb(c) { var y = c[1] || 1e-300, X = c[0] / y, Z = c[2] / y; return [3.2406 * X - 1.5372 - 0.4986 * Z, -0.9689 * X + 1.8758 + 0.0415 * Z, 0.0557 * X - 0.204 + 1.057 * Z]; }
  w0 = rgb(XYZ(6300));   /* Weiß des Fensters */
  for (i = 0; i < N; i++) {
    var T = Math.exp(LT0 + LTS * i / (N - 1)), c = XYZ(T), q = rgb(c).map(function (v, k) { return Math.max(0.02, v / w0[k]); });
    var l = 0.2126 * q[0] + 0.7152 * q[1] + 0.0722 * q[2];
    for (j = 0; j < 3; j++) K.TAB[i * 4 + j] = q[j] / l;
    K.TAB[i * 4 + 3] = Math.max(-200, Math.log2(Math.max(1e-300, c[1] / Y0[1])));
  }
})();
K.licht = function (T) { /* {rgb, l2}: Farbe auf Helligkeit 1, dazu log2 der sichtbaren Helligkeit gegenüber 5772 K */
  var x = (Math.log(Math.max(T, 1)) - LT0) / LTS * (N - 1); if (x < 0) return { rgb: [1, 0.05, 0], l2: -200 };
  x = Math.min(N - 1.001, x); var i = Math.floor(x), f = x - i, A = K.TAB, j = i * 4;
  return { rgb: [A[j] + (A[j + 4] - A[j]) * f, A[j + 1] + (A[j + 5] - A[j + 1]) * f, A[j + 2] + (A[j + 6] - A[j + 2]) * f], l2: A[j + 3] + (A[j + 7] - A[j + 3]) * f };
};
K.LT0 = LT0; K.LTS = LTS;

/* ---------- Blick bei hohem Tempo ---------- */
var P = K.phys = {};
P.gamma = function (w) { return Math.sqrt(1 + w * w); };
P.beta = function (w) { return w / Math.sqrt(1 + w * w); };
P.w = function (b) { return b / Math.sqrt((1 - b) * (1 + b)); };
P.vor = function (cos, b) { return (cos + b) / (1 + b * cos); };        /* wahr -> gesehen */
P.zurueck = function (cs, b) { return (cs - b) / (1 - b * cs); };      /* gesehen -> wahr */
P.D = function (cos, w) { return P.gamma(w) + w * cos; };
P.punkt = function (T, D) { return D <= 0 ? 0 : Math.pow(2, K.licht(D * T).l2 - K.licht(T).l2) / (D * D); };
P.flaeche = function (T, D) { return D <= 0 ? 0 : Math.pow(2, K.licht(D * T).l2 - K.licht(T).l2); };
/* wahre Richtung n (Einheit) -> gesehene; v>0: Versuch über Licht */
P.gesehen = function (n, e, w, v) {
  var c = V.dot(n, e), r, D;
  if (v > 0) { r = V.norm(V.add(n, V.mal(e, v))); D = 1 + v * c; return { n: r, D: D }; }
  var ga = P.gamma(w); D = ga + w * c; r = V.add(n, V.mal(e, w + (ga - 1) * c)); return { n: V.mal(r, 1 / D), D: D };
};
/* Leuchtkraft aus sichtbarer Leuchtkraft: Anteil des sichtbaren Lichts am ganzen */
K.gesamt = function (Lv, T) { return Lv * Math.pow(T / 5772, 4) / Math.pow(2, K.licht(T).l2); };
if (typeof module !== 'undefined') module.exports = U;
})(typeof window !== 'undefined' ? window : globalThis);
