/* Universum · Sterne ohne Ende: vier Schichten erfundener Sterne in umlaufenden Gittern, dazu als fünfte die echten aus dem Katalog (sterndaten.js). */
(function (W) {
'use strict';
var U = W.U, K = U.kern, V = K.V, S = U.sterne = {};
S.zahl = 20261224;
/* m = Zellen der Grundgröße je Kante, N = Gitter, n = Sterne je Zelle nahe der Sonne, K = Plätze je Zelle, weit = Reichweite Lj */
S.schichten = [
  { m: 1, N: 9, n: 1.84, K: 6, weit: 32, jung: 0 },
  { m: 5, N: 7, n: 25.6, K: 56, weit: 120, jung: 0 },
  { m: 15, N: 9, n: 60, K: 124, weit: 480, jung: 0 },
  { m: 100, N: 7, n: 96, K: 190, weit: 2400, jung: 1 },
  { m: 1, N: 8001, K: 1, weit: 20000, echt: true } /* Katalog: steht fest, ein Platz je Stern */
];
S.mv2L = function (M) { return Math.pow(10, -0.4 * (M - 4.83)); };
/* echte Sterne: Ort und Helligkeit in Feldern für die schnelle Suche, das Objekt entsteht erst, wenn es jemand braucht */
var KAT = S.schichten[4], ez, en, ex, ey, eh, eT, eL, eo, enr = {};
(function () {
  ez = (U.sterndaten || '').split('\n').filter(Boolean); U.sterndaten = null; en = ez.length; ex = new Float64Array(en); ey = new Float64Array(en); eh = new Float64Array(en); eT = new Float64Array(en); eL = new Float64Array(en); eo = new Array(en);
  KAT.daten = new Float32Array(Math.max(1, en) * 8); KAT.dreck = []; KAT.zellen = null; KAT.mitte = [0, 0, 0];
  for (var i = 0; i < en; i++) {
    var z = ez[i] = ez[i].split('|'), d = +z[3], r = V.mal(K.himmel(z[1] / 15, +z[2]), d), o = K.plus(K.SONNE, r), D = KAT.daten, q = i * 8;
    ex[i] = r[0]; ey[i] = r[1]; eh[i] = r[2]; eT[i] = +z[5]; eL[i] = S.mv2L(z[4] - 5 * Math.log10(d / 32.616)); enr[z[0]] = i;
    for (var k = 0; k < 3; k++) { D[q + k] = mod(o.c[k], KAT.N); D[q + 3 + k] = o.o[k] / 8; } D[q + 6] = eT[i]; D[q + 7] = eL[i];
  }
})();
/* Namen auf Englisch; der Katalog selbst bleibt, wie er ist */
var EN = { 'Barnards Stern': "Barnard's Star", 'Kapteyns Stern': "Kapteyn's Star", 'Teegardens Stern': "Teegarden's Star", 'van Maanens Stern': "Van Maanen's Star", Prokyon: 'Procyon', Atair: 'Altair', Wega: 'Vega', Arktur: 'Arcturus', Polarstern: 'Polaris', Beteigeuze: 'Beteigeuze', Alkione: 'Alcyone', Elektra: 'Electra', Phekda: 'Phecda', Schedir: 'Schedar', Alkor: 'Alcor' }, GR = { Ny: 'Nu', My: 'Mu', Ypsilon: 'Upsilon', Omikron: 'Omicron' };
function englisch(n) { return n; return !n ? n : EN[n] || n.replace(/^(Ny|My|Ypsilon|Omikron)(?= )/, function (x) { return GR[x]; }); }
function echter(i) { return eo[i] || (eo[i] = { key: 'e.' + ez[i][0], name: englisch(ez[i][7]), echt: true, ort: K.plus(K.SONNE, [ex[i], ey[i], eh[i]]), T: eT[i], L: eL[i], geschaetzt: !!(ez[i][6] & 1), zwerg: !!(ez[i][6] & 2) }); }
S.echteZahl = en; S.echter = function (i) { return i >= 0 && i < en ? echter(i) : null; };
/* einzeln und genau gezeichnet: die Sonne, echte Sterne in nächster Nähe (fehlen dann im Katalogfeld) und wiedergefundene erfundene */
var SOL = { key: 'sol', name: 'Sonne', echt: true, ort: K.SONNE, T: 5772, L: 1 }, nah = [], alte = [], nahBei = null;
S.echte = [SOL];
function liste() { S.echte = [SOL].concat(nah.map(echter), alte); }
/* ?sterne=zufall: nur ausgewürfelte Sterne aus den vier erfundenen Schichten, kein einziger aus den Katalogen (für Filme, siehe QUELLEN.md) */
S.nurZufall = typeof location !== 'undefined' && /[?&]sterne=zufall/.test(location.search || '');
function folgeEchten(p, alles) {
  var c = [0, 1, 2].map(function (i) { return Math.floor(p.c[i]); }), q = K.weg(K.SONNE, p), L = KAT, D = L.daten, neu = [], i;
  L.sz = c.map(function (x) { return mod(x, L.N); }); L.sf = c.map(function (x, i) { return p.c[i] - x + p.o[i] / 8; });
  L.voll = S.nurZufall || V.dot(q, q) > 9e8 ? 0 : en; /* weit draußen aus, sonst käme das Feld am Gitterrand wieder herein */
  if (!alles && nahBei && Math.abs(q[0] - nahBei[0]) + Math.abs(q[1] - nahBei[1]) + Math.abs(q[2] - nahBei[2]) < .1) return; nahBei = q; if (S.nurZufall) { nah = []; liste(); return; }
  for (i = 0; i < en; i++) { var x = ex[i] - q[0], y = ey[i] - q[1], z = eh[i] - q[2]; if (x * x + y * y + z * z < 1) neu.push(i); }
  if (neu.length === nah.length && neu.every(function (k, j) { return k === nah[j]; })) return;
  nah.forEach(function (k) { D[k * 8 + 7] = eL[k]; L.dreck.push(k); }); neu.forEach(function (k) { D[k * 8 + 7] = 0; L.dreck.push(k); }); nah = neu; liste();
}
/* ein Stern aus Schicht, Zelle, Nummer */
var LOG = { M: 0, T: 0, bx: 0, by: 0, bz: 0 };
function wuerfel(s, cx, cy, cz, i) {
  var r = K.zufall(K.hash(S.zahl, s, cx, cy, cz, i)), a = r(), b = r(), q = r(); LOG.bx = r(); LOG.by = r(); LOG.bz = r();
  if (s === 0) { if (a < 0.80) { b = Math.pow(b, 0.8); LOG.M = 9 + 6.5 * b; LOG.T = 3850 - 1200 * b + 120 * (q - 0.5); } else if (a < 0.93) { LOG.M = 7 + 2 * b; LOG.T = 4900 - 950 * b; } else { LOG.M = 11 + 3 * b; LOG.T = 20000 - 13000 * b; } }
  else if (s === 1) { LOG.M = 3.1 + 3.9 * Math.sqrt(b); LOG.T = 6900 - 2000 * Math.sqrt(b) + 150 * (q - 0.5); }
  else if (s === 2) { if (a < 0.66) { b = Math.sqrt(b); LOG.M = -0.3 + 3.4 * b; LOG.T = 11500 - 4600 * b; } else { LOG.M = -0.4 + 2.2 * b; LOG.T = 3950 + 1100 * q; } }
  else { if (a < 0.72) { b = Math.sqrt(b); LOG.M = -6.5 + 5.4 * b; LOG.T = 28000 - 15000 * b; } else { b = Math.sqrt(b); LOG.M = -5.5 + 4.6 * b; LOG.T = 3500 + 900 * q; } }
}
S.anzahl = function (s, cx, cy, cz) {
  var L = S.schichten[s], g = L.m * 8; if (L.echt) return 0; var d = L.n * K.dichte([(cx + 0.5) * g, (cy + 0.5) * g, (cz + 0.5) * g], L.jung), n = Math.floor(d);
  if (K.hash(S.zahl, s, cx, cy, cz, 977) < (d - n) * 4294967296) n++;
  return Math.min(L.K, n);
};
var sl = K.lj(K.SONNE);
/* Abstand zur Sonne: ganz innen nur echte Sterne. Bis 2000 Lj kein erfundener, der von der Erde aus heller als 3. Größe wäre. */
function gibt(s, x, y, z, M, alt) {
  if (S.nurZufall) return (x - sl[0]) * (x - sl[0]) + (y - sl[1]) * (y - sl[1]) + (z - sl[2]) * (z - sl[2]) > 9;
  var dx = x - sl[0], dy = y - sl[1], dz = z - sl[2], d2 = dx * dx + dy * dy + dz * dz;
  if (d2 > 4e6) return true; if (d2 < 144) return false;
  return M + 2.5 * Math.log10(d2 / 1063.8) > 3.0;
}
S.stern = function (s, cx, cy, cz, i) {
  if (i >= S.anzahl(s, cx, cy, cz)) return null;
  wuerfel(s, cx, cy, cz, i); var L = S.schichten[s], g = L.m * 8;
  if (!gibt(s, (cx + LOG.bx) * g, (cy + LOG.by) * g, (cz + LOG.bz) * g, LOG.M, true)) return null;
  return { key: [s, cx, cy, cz, i].join('.'), ort: K.ort([cx * L.m, cy * L.m, cz * L.m], [LOG.bx * g, LOG.by * g, LOG.bz * g]), T: LOG.T, L: S.mv2L(LOG.M), schicht: s };
};
S.ausKey = function (k) {
  if (k === 'sol') return SOL; var p = k.split('.'); if (p[0] === 'e') return p[1] in enr ? echter(enr[p[1]]) : null;
  if (p.length !== 5 || !S.schichten[+p[0]] || S.schichten[+p[0]].echt) return null; p = p.map(Number); if (p.some(isNaN)) return null;
  var st = S.stern(p[0], p[1], p[2], p[3], p[4]), v; if (!st) return null;
  /* früher besucht, heute aus dem Feld genommen: einzeln wieder an den Himmel setzen */
  v = K.lj(st.ort); if (!gibt(p[0], v[0], v[1], v[2], 4.83 - 2.5 * Math.log10(st.L)) && !alte.some(function (a) { return a.key === k; })) { alte.push(st); if (alte.length > 40) alte.shift(); liste(); }
  return st;
};
/* ---------- Gitter füllen ---------- */
S.bau = function () { nahBei = null; S.schichten.forEach(function (L) { if (L.echt) { L.neu = true; L.voll = en; return; } var z = L.N * L.N * L.N; L.zellen = new Float64Array(z * 3).fill(NaN); L.daten = new Float32Array(z * L.K * 8); L.dreck = []; L.mitte = [NaN, 0, 0]; L.voll = z * L.K; }); };
function mod(a, n) { return ((a % n) + n) % n; }
S.folge = function (p, alles) { /* Gitter um den Ort p nachführen; neue Zellen am Rand verteilt über mehrere Bilder */
  var rest = alles ? 1e9 : 1500; folgeEchten(p, alles);
  S.schichten.forEach(function (L, s) {
    if (L.echt) return;
    var N = L.N, h = (N - 1) / 2, m = L.m, c = [Math.floor(p.c[0] / m), Math.floor(p.c[1] / m), Math.floor(p.c[2] / m)];
    L.sz = [mod(c[0], N), mod(c[1], N), mod(c[2], N)]; L.sf = [0, 1, 2].map(function (i) { return (p.c[i] - c[i] * m + p.o[i] / 8) / m; });
    if (c[0] === L.mitte[0] && c[1] === L.mitte[1] && c[2] === L.mitte[2] && !L.offen) return;
    if (isNaN(L.mitte[0])) rest = 1e9; L.mitte = c; L.offen = false;
    for (var z = -h; z <= h; z++) for (var y = -h; y <= h; y++) for (var x = -h; x <= h; x++) {
      var ax = c[0] + x, ay = c[1] + y, az = c[2] + z, px = mod(ax, N), py = mod(ay, N), pz = mod(az, N), id = px + N * (py + N * pz), Z = L.zellen;
      if (Z[id * 3] === ax && Z[id * 3 + 1] === ay && Z[id * 3 + 2] === az) continue;
      if (rest <= 0) { L.offen = true; continue; } rest -= L.K + 6;
      Z[id * 3] = ax; Z[id * 3 + 1] = ay; Z[id * 3 + 2] = az;
      var n = S.anzahl(s, ax, ay, az), D = L.daten, o = id * L.K * 8, g = m * 8;
      for (var i = 0; i < L.K; i++, o += 8) {
        if (i < n && !(S.versteckt && S.versteckt === s + '.' + ax + '.' + ay + '.' + az + '.' + i)) { wuerfel(s, ax, ay, az, i); if (gibt(s, (ax + LOG.bx) * g, (ay + LOG.by) * g, (az + LOG.bz) * g, LOG.M)) { D[o] = px; D[o + 1] = py; D[o + 2] = pz; D[o + 3] = LOG.bx; D[o + 4] = LOG.by; D[o + 5] = LOG.bz; D[o + 6] = LOG.T; D[o + 7] = S.mv2L(LOG.M); continue; } }
        D[o + 7] = 0;
      }
      L.dreck.push(id);
    }
  });
};
/* der Stern, an dem wir gerade sind, wird genau gezeichnet und fehlt dafür in der Punktwolke */
S.verstecke = function (k) {
  if (S.versteckt === k) return; var alt = S.versteckt; S.versteckt = k;
  [alt, k].forEach(function (q) { if (!q) return; var p = q.split('.').map(Number); if (p.length !== 5) return; var L = S.schichten[p[0]], N = L.N, id = mod(p[1], N) + N * (mod(p[2], N) + N * mod(p[3], N)); if (L.zellen[id * 3] === p[1] && L.zellen[id * 3 + 1] === p[2] && L.zellen[id * 3 + 2] === p[3]) { L.zellen[id * 3] = NaN; L.mitte[0] = NaN; } });
};
/* alle geladenen erfundenen Sterne besuchen (die echten durchsuchen naechster und peile selbst): f(relX, relY, relZ in Lj, T, L, holeStern) */
S.jeder = function (f) {
  S.schichten.forEach(function (L, s) {
    if (L.echt) return;
    var N = L.N, h = (N - 1) / 2, D = L.daten, g = L.m * 8, a = L.sz, b = L.sf, n = L.voll * 8, w2 = L.weit * L.weit;
    for (var o = 0; o < n; o += 8) {
      if (!(D[o + 7] > 0)) continue;
      var x = (mod(D[o] - a[0] + h, N) - h + D[o + 3] - b[0]) * g, y = (mod(D[o + 1] - a[1] + h, N) - h + D[o + 4] - b[1]) * g, z = (mod(D[o + 2] - a[2] + h, N) - h + D[o + 5] - b[2]) * g, d2 = x * x + y * y + z * z;
      if (d2 < w2) f(x, y, z, d2, D[o + 6], D[o + 7], s, o / 8);
    }
  });
};
S.hole = function (s, nr) { var L = S.schichten[s], id = Math.floor(nr / L.K), Z = L.zellen; return S.stern(s, Z[id * 3], Z[id * 3 + 1], Z[id * 3 + 2], nr - id * L.K); };
/* nächster Stern (Oberfläche egal) */
S.naechster = function (p) {
  var b = Infinity, bs = -1, bn = 0, e = null;
  S.jeder(function (x, y, z, d2, T, L, s, nr) { if (d2 < b) { b = d2; bs = s; bn = nr; } });
  var g = K.weg(K.SONNE, p), i, x, y, z, d2, ei = -1; for (i = 0; i < en; i++) { x = ex[i] - g[0]; y = ey[i] - g[1]; z = eh[i] - g[2]; d2 = x * x + y * y + z * z; if (d2 < b) { b = d2; ei = i; } } if (ei >= 0) e = echter(ei);
  S.echte.forEach(function (q) { var v = K.weg(p, q.ort), d2 = V.dot(v, v); if (d2 < b) { b = d2; e = q; } });
  return { stern: e || (bs >= 0 ? S.hole(bs, bn) : null), d: Math.sqrt(b) };
};
/* Ziel nächst einer Blickrichtung im gesehenen Himmel */
S.peile = function (p, blick, e, w, v, weit, hell) {
  var bestes = Infinity, bs = -1, bn = 0, ec = null, cw = Math.cos(weit), ga = K.phys.gamma(w);
  function wert(x, y, z, d2, T, L) {
    var d = Math.sqrt(d2), nx = x / d, ny = y / d, nz = z / d, c = nx * e[0] + ny * e[1] + nz * e[2], D, ax, ay, az, k;
    if (v > 0) { D = 1 + v * c; if (D <= 0) return Infinity; ax = nx + v * e[0]; ay = ny + v * e[1]; az = nz + v * e[2]; k = 1 / Math.hypot(ax, ay, az); }
    else { D = ga + w * c; var q = w + (ga - 1) * c; ax = nx + q * e[0]; ay = ny + q * e[1]; az = nz + q * e[2]; k = 1 / D; }
    var cs = (ax * blick[0] + ay * blick[1] + az * blick[2]) * k; if (cs < cw) return Infinity;
    var F = L / d2 * 1063.8 * (w < 0.02 && !v ? 1 : K.phys.punkt(T, D)), m = 4.83 - 2.5 * Math.log10(F + 1e-30); if (m > hell) return Infinity;
    return Math.acos(Math.min(1, cs)) / weit + 0.09 * Math.max(0, m) + 0.05 * Math.log2(1 + d / 10);
  }
  S.jeder(function (x, y, z, d2, T, L, s, nr) { var q = wert(x, y, z, d2, T, L); if (q < bestes) { bestes = q; bs = s; bn = nr; } });
  var g = K.weg(K.SONNE, p), i, x, y, z, d2, k, ei = -1; for (i = 0; i < en; i++) { x = ex[i] - g[0]; y = ey[i] - g[1]; z = eh[i] - g[2]; d2 = x * x + y * y + z * z; if (d2 < 1e-3) continue; k = wert(x, y, z, d2, eT[i], eL[i]); if (k < bestes) { bestes = k; ei = i; } } if (ei >= 0) ec = echter(ei);
  S.echte.forEach(function (q) { if (q.echt && q !== SOL) return; var r = K.weg(p, q.ort), d2 = V.dot(r, r); if (d2 < 1e-3) return; var k = wert(r[0], r[1], r[2], d2, q.T, q.L); if (k < bestes) { bestes = k; ec = q; } });
  return ec || (bs >= 0 ? S.hole(bs, bn) : null);
};
/* schlichte Nummer statt Name */
var AZ = 'ABCDEFGHKLMNPRSTUVWXYZ23456789';
S.nummer = function (k) { var h = K.hash.apply(null, k.split('.').map(function (x) { return x === 'e' ? 7 : x === 'L' ? 11 : x === 'N' ? 13 : +x || 0; })), t = ''; for (var i = 0; i < 5; i++) { t += AZ[h % AZ.length]; h = Math.floor(h / AZ.length); if (i === 1) t += '·'; } return t; };
})(typeof window !== 'undefined' ? window : globalThis);
