/* Universum · Sternsysteme: aus dem Schlüssel eines Sterns werden Welten, bei echten Sternen mit entdeckten Planeten genau diese (planetendaten.js). Reine Daten, kein Bild. */
(function (W) {
'use strict';
var U = W.U, K = U.kern, V = K.V, Y = U.systeme = {};
/* Arten: 0 Fels, 1 Wüste, 2 Meer, 3 Eis, 4 Gas, 5 Glut, 6 Dunst, 7 Eisriese, 8 Erde */
Y.ART = ['Felswelt', 'Wüstenwelt', 'Ozeanwelt', 'Eiswelt', 'Gasriese', 'Lavawelt', 'Dunstwelt', 'Eisriese', 'Erde'];
/* Farben aus Stoffen, linear: tief, mittel, hoch, Rest */
var F = {
  0: [[[.045,.042,.04],[.13,.12,.115],[.27,.25,.235],[.4,.38,.36]],[[.05,.035,.028],[.15,.105,.08],[.26,.19,.145],[.42,.35,.29]],[[.028,.032,.04],[.085,.095,.11],[.19,.2,.22],[.36,.38,.4]],[[.06,.05,.03],[.2,.165,.1],[.34,.29,.2],[.5,.45,.35]]],
  1: [[[.12,.045,.02],[.34,.135,.055],[.52,.26,.13],[.66,.45,.3]],[[.16,.095,.04],[.42,.27,.125],[.62,.45,.26],[.75,.62,.45]],[[.1,.05,.045],[.27,.13,.1],[.42,.25,.19],[.6,.46,.38]],[[.11,.1,.06],[.3,.27,.16],[.5,.46,.31],[.7,.66,.52]],[[.05,.03,.03],[.16,.075,.055],[.4,.17,.08],[.66,.4,.2]]],
  2: [[[.004,.018,.05],[.02,.12,.15],[.16,.11,.065],[.32,.27,.2]],[[.003,.022,.034],[.02,.13,.11],[.075,.07,.062],[.25,.24,.22]],[[.006,.012,.045],[.03,.09,.17],[.25,.12,.06],[.42,.3,.2]],[[.003,.026,.04],[.03,.17,.16],[.2,.18,.11],[.38,.36,.28]],[[.01,.012,.022],[.04,.075,.085],[.1,.055,.05],[.3,.24,.22]]],
  3: [[[.2,.3,.4],[.55,.64,.7],[.8,.84,.86],[.26,.12,.06]],[[.3,.33,.36],[.62,.64,.64],[.84,.83,.8],[.32,.2,.1]],[[.1,.2,.3],[.36,.52,.62],[.78,.86,.9],[.05,.12,.2]],[[.35,.27,.22],[.62,.52,.45],[.82,.77,.7],[.3,.09,.05]]],
  4: [[[.2,.11,.06],[.48,.33,.2],[.74,.62,.46],[.42,.16,.08]],[[.34,.26,.15],[.6,.5,.33],[.8,.72,.54],[.5,.36,.2]],[[.1,.09,.1],[.3,.27,.27],[.62,.57,.52],[.36,.2,.14]],[[.16,.06,.04],[.4,.19,.11],[.66,.45,.3],[.62,.55,.45]],[[.06,.1,.15],[.2,.29,.36],[.5,.58,.6],[.6,.5,.38]],[[.02,.03,.07],[.06,.09,.19],[.18,.24,.38],[.35,.3,.3]]],
  5: [[[.012,.01,.01],[.04,.034,.032],[.1,.085,.08],[1,.2,.025]],[[.02,.012,.008],[.07,.045,.03],[.16,.11,.08],[1,.32,.05]],[[.01,.011,.014],[.032,.034,.042],[.09,.09,.1],[1,.12,.015]]],
  6: [[[.55,.42,.22],[.68,.56,.34],[.8,.7,.5],[.5,.35,.17]],[[.5,.25,.08],[.62,.36,.13],[.72,.48,.22],[.4,.18,.06]],[[.4,.4,.36],[.55,.55,.5],[.7,.7,.66],[.3,.29,.27]],[[.26,.32,.3],[.42,.5,.46],[.6,.66,.6],[.2,.24,.22]]],
  7: [[[.1,.3,.42],[.2,.46,.56],[.42,.66,.72],[.7,.8,.82]],[[.03,.1,.36],[.07,.2,.52],[.2,.4,.68],[.7,.78,.85]],[[.2,.34,.34],[.36,.52,.5],[.56,.7,.66],[.75,.8,.76]],[[.12,.16,.3],[.24,.3,.46],[.44,.5,.62],[.7,.72,.78]]]
};
function streu(r, f, s) { return f.map(function (c) { var h = 1 + r.glocke() * s; return c.map(function (x, i) { return Math.min(.92, Math.max(.001, x * h * (1 + r.glocke() * s * .45))); }); }); }

/* entdeckte Planeten: Zeile je Stern, erst beim Besuch zerlegt */
var PD = {}; (U.planetendaten || '').split('\n').forEach(function (z) { if (z) PD['e.' + z.slice(0, z.indexOf(';'))] = z; }); U.planetendaten = null;
Y.bekannt = function (k) { var z = PD[k]; if (typeof z === 'string') { z = z.split(';'); z = PD[k] = { R: +z[1], M: +z[2], Lb: +z[3], p: z.slice(4).map(function (q) { q = q.split(','); return { b: q[0], tage: +q[1], a: +q[2], re: +q[3], M: +q[4], k: +q[5], seit: q[6] }; }) }; } return z || null; };
/* Beteigeuze: aus Helligkeit und Farbe gerechnet käme ein zu kleiner Stern heraus. Winkeldurchmesser 0,042 Bogensekunden bei 498 Lj ergibt rund 700 Sonnenradien. */
var WEIT = { Beteigeuze: 764 };
Y.stern = function (st) {
  var bk = st.echt && Y.bekannt(st.key);
  if (bk && bk.Lb) return { Lb: bk.Lb, R: (bk.R || Math.sqrt(bk.Lb) * Math.pow(5772 / st.T, 2)) * K.RSONNE, M: bk.M, zwerg: bk.R > 0 && bk.R < .05 };
  var Lb = K.gesamt(st.L, st.T); Lb = Math.max(1e-5, Math.min(6e5, Lb)); var zwerg = st.zwerg || st.T > 5500 && st.L < 0.02;
  return { Lb: Lb, R: (WEIT[st.name] || Math.sqrt(Lb) * Math.pow(5772 / st.T, 2)) * K.RSONNE, M: zwerg ? 0.6 : Math.max(0.08, Math.pow(Lb, 1 / 3.6)), zwerg: zwerg };
};
Y.sternart = function (st, d) {
  var a = art(st, d), n; if (!st.echt || st.key === 'sol') return a; n = Y.bekannt(st.key); n = n ? n.p.length : 0;
  if (st.geschaetzt) a += ', Entfernung geschätzt';
  if (d.da != null) return d.leer ? a : a + (n ? (n > 1 ? ', seine Planeten sind echte Entdeckungen' : ', sein Planet ist eine echte Entdeckung') : d.da === 1 ? ', sein Planet ist erdacht' : ', seine Planeten sind erdacht');
  return n ? a + ', ' + (n > 1 ? n + ' bekannte Planeten' : 'ein bekannter Planet') : a;
};
function art(st, d) {
  if (d.zwerg) return 'ausgebrannter weißer Zwerg'; if (d.R > 60 * K.RSONNE) return (st.T < 5200 ? 'roter' : st.T < 7600 ? 'gelber' : 'blauer') + ' Überriese'; if (d.R > 7 * K.RSONNE && st.T < 5600) return 'roter Riese';
  if (st.T < 3900) return 'roter Zwergstern'; if (st.T < 5100) return 'oranger Stern'; if (st.T < 6200) return 'gelber Stern wie die Sonne'; if (st.T < 7600) return 'heller weißer Stern'; if (st.T < 11000) return 'blauweißer Stern'; return 'heißer blauer Stern';
}
function schein(r, n) { /* Achse, die um etwa n Grad gegen die Bahn kippt */ return n; }
function luft(p, r) { /* Lufthülle: tau je Farbe, Höhe, Dunstanteil. Dicke für das Auge überhöht (vereinfacht) */
  var a = p.art, L = { t: [0, 0, 0], h: 0.012, m: 0 };
  if (a === 2) { var s = r.von(.75, 1.35); L.t = [.06 * s, .14 * s, .34 * s]; L.h = r.von(.011, .017); L.m = r.von(.02, .07); }
  if (a === 1) { var q = r(); if (q < .75) { L.t = [.05, .045, .05].map(function (x) { return x * r.von(.5, 2.2); }); L.m = r.von(.08, .22); L.h = r.von(.01, .016); L.warm = 1; } }
  if (a === 3 && r() < .35) { L.t = [.012, .03, .07]; L.h = .013; L.m = .01; }
  if (a === 4) { L.t = [.05, .075, .12]; L.h = .006; L.m = .04; }
  if (a === 5 && r() < .5) { L.t = [.05, .03, .02]; L.h = .012; L.m = .1; L.warm = 1; }
  if (a === 6) { L.t = [.1, .13, .19]; L.h = r.von(.016, .026); L.m = r.von(.25, .5); if (r() < .5) { L.t = [.16, .13, .09]; L.warm = 1; } }
  if (a === 7) { L.t = [.03, .08, .16]; L.h = .008; L.m = .02; }
  return L;
}
function ausstatten(p, r, st, d) {
  p.f = streu(r, r.aus(F[p.art] || F[2]), .16); p.saat = [r.von(-90, 90), r.von(-90, 90), r.von(-90, 90)];
  p.z = [r(), r(), r(), r(), r(), r(), r(), r()]; p.luft = luft(p, r);
  p.wolken = p.art === 2 ? r.von(.25, .72) : (p.art === 1 && r() < .3 ? r.von(.05, .2) : 0);
  p.meer = p.art === 2 ? r.von(.36, .82) : 0;
  p.eis = p.art === 2 ? Math.max(0, Math.min(1, (264 - p.T) / 62)) : (p.art === 1 && p.T < 235 ? r.von(.1, .5) : 0);
  p.flach = p.art === 4 ? r.von(.03, .11) : (p.art === 7 ? r.von(.01, .03) : 0);
  /* sehr nahe an kleinen Sternen: immer dieselbe Seite zum Licht */
  p.fest = !p.mond && p.a < 0.5 * Math.pow(d.M, 1 / 3) && p.art !== 4;
  p.auge = p.fest && p.art === 2 && r() < .8 ? 1 : 0;
  p.tag = p.fest ? p.jahr : (p.art === 4 || p.art === 7 ? r.von(8, 20) : r.von(12, 90)) / 24 / 365.25;
  p.neig = p.fest ? 0.02 : Math.min(1.5, Math.abs(r.glocke()) * .55 + .05); p.neigR = r.von(0, 6.283);
}
function mitRing(p, r) {
  var i = r.von(1.25, 1.6), a = i + r.von(.35, 1.15), eis = p.T < 180;
  if (!p.fest) p.neig = Math.max(p.neig, .28);
  p.ring = { i: i, a: a, saat: Math.floor(r() * 1e6), dicht: r.von(.4, 1.5), f: eis ? [r.von(.66, .8), r.von(.6, .72), r.von(.5, .66)] : [r.von(.4, .55), r.von(.3, .42), r.von(.22, .34)], luecke: r.von(.35, .8) };
}
function T0(L, a, A) { return 278.5 * Math.pow(L, .25) / Math.sqrt(a) * Math.pow(1 - A, .25); }

Y.aus = function (st) {
  if (st.key === 'sol') return Y.sol(st);
  var bk = st.echt && Y.bekannt(st.key); if (bk) return entdeckt(st, bk);
  var d = Y.stern(st), h = K.hash.apply(null, [U.sterne.zahl, 5501].concat(st.key.split('.').map(function (x) { return x === 'e' ? 71 : +x; }))), r = K.zufall(h), s = { stern: st, d: d, planeten: [] };
  s.pol = V.norm([r.glocke(), r.glocke(), r.glocke() + .01]); s.x = V.quer(s.pol); s.y = V.kreuz(s.pol, s.x);
  s.flecken = st.T < 4200 ? r.von(.4, 1) : r.von(0, .35); s.saat = r.von(0, 100);
  var q = r(), n = d.zwerg ? (q < .55 ? 0 : 1 + Math.floor(r() * 2)) : (q < .06 ? 0 : 1 + Math.floor(Math.pow(r(), .8) * 8)), w = Math.sqrt(d.Lb);
  var a = Math.max(3.5 * d.R / K.AE, w * (r() < .3 ? r.von(.02, .08) : r.von(.09, .5)));
  if (n > 0 && !d.zwerg && r() < .5) { /* oft liegt eine Bahn in der Wasserzone */ var za = w * r.von(1.0, 1.5), f0 = r.von(1.5, 1.9), kk = Math.floor(r() * Math.min(n, 4)); a = Math.max(3.5 * d.R / K.AE, za / Math.pow(f0, kk)); }
  for (var i = 0; i < n; i++) {
    var S0 = d.Lb / a / a, schnee = a > 2.7 * w, p = { nr: i, a: a, stern: st };
    var gr = r(), rot = st.T < 3900;
    if (gr < (schnee ? (rot ? .12 : .34) : .05)) p.M = Math.exp(r.von(Math.log(40), Math.log(900)));
    else if (gr < (schnee ? .68 : .28)) p.M = Math.exp(r.von(Math.log(5), Math.log(30)));
    else p.M = Math.exp(r.von(Math.log(.08), Math.log(4)));
    var re = p.M < 2 ? Math.pow(p.M, .27) : Math.min(11.5, 1.206 * Math.pow(p.M / 2, .55)); re *= r.von(.93, 1.07); p.R = re * K.RERDE;
    p.jahr = Math.sqrt(a * a * a / d.M); p.phase = r.von(0, 6.283); p.neigB = r.von(-.05, .05); p.knoten = r.von(0, 6.283);
    p.T = T0(d.Lb, a, .3); var t = r();
    if (re > 3.4) p.art = p.M > 35 || p.T > 420 ? 4 : 7;
    else if (re > 1.9) p.art = p.T > 900 ? 5 : (t < .5 ? 7 : 6);
    else if (p.T > 820) p.art = 5;
    else if (S0 < 1.12 && S0 > .36 && p.M > .3) p.art = t < .72 ? 2 : (t < .87 ? 1 : 6);
    else if (p.T > 262) p.art = p.M < .25 ? 0 : (t < .35 ? 0 : (t < .72 ? 1 : 6));
    else if (p.T > 185) p.art = t < .5 ? 1 : (t < .75 ? 3 : 0);
    else p.art = t < .66 ? 3 : (t < .84 ? 6 : 0);
    p.key = st.key + ':' + i; ausstatten(p, r, st, d);
    if ((p.art === 4 && r() < .55) || (p.art === 7 && r() < .3) || (p.art < 7 && p.art !== 4 && p.art !== 5 && r() < .05)) mitRing(p, r);
    p.monde = []; var nm = p.art === 4 ? 1 + Math.floor(r() * 4) : (p.art === 7 ? Math.floor(r() * 3) : (r() < .32 && !p.fest ? 1 : 0)), am = p.ring ? p.ring.a + r.von(1, 2.5) : r.von(4, 9);
    for (var j = 0; j < nm; j++) {
      var m = { mond: true, nr: j, von: p, stern: st, am: am, a: a, R: p.R * (p.art === 4 || p.art === 7 ? r.von(.018, .045) : r.von(.12, .3)), M: .01, T: p.T, neigB: r.von(-.05, .05), knoten: r.von(0, 6.283), phase: r.von(0, 6.283) };
      m.R = Math.max(500, m.R); t = r(); m.art = j === 0 && p.art === 4 && t < .22 ? 5 : (p.T < 200 ? (t < .72 ? 3 : 0) : (t < .8 ? 0 : 1));
      if (p.art === 4 && S0 < 1.12 && S0 > .36 && t > .55) { m.art = 2; m.R = r.von(.5, .95) * K.RERDE; }
      m.jahr = 3.17e-8 * 6.283 * Math.sqrt(Math.pow(am * p.R, 3) / (398600 * p.M)); m.key = p.key + 'm' + j; ausstatten(m, r, st, d); m.fest = false; m.tag = m.jahr; m.auge = 0; p.monde.push(m); am *= r.von(1.4, 2.3);
    }
    s.planeten.push(p); a *= r.von(1.4, 2.2);
  }
  s.koerper = []; s.planeten.forEach(function (p) { s.koerper.push(p); p.monde.forEach(function (m) { s.koerper.push(m); }); });
  d.da = n; d.leer = !n; if (st.echt) s.koerper.forEach(function (p) { p.erfunden = true; });
  return s;
};
/* Entdeckte Planeten: Bahn, Umlaufzeit, Größe und Masse nach dem Archiv. Gemalt sind Aussehen, Drehung, Neigung und die Stelle auf der Bahn; Bahnen als Kreise. */
var FEST = { 'e.15b': 0, 'e.15c': 0 }; /* TRAPPIST-1 b und c: Messungen sprechen gegen dichte Luft */
function entdeckt(st, bk) {
  var d = Y.stern(st), z = K.zufall(K.hash.apply(null, [5503].concat(st.key.split('.').map(function (x) { return x === 'e' ? 71 : +x; })))), s = { stern: st, d: d, planeten: [], koerper: [], entdeckt: true };
  s.pol = V.norm([z.glocke(), z.glocke(), z.glocke() + .01]); s.x = V.quer(s.pol); s.y = V.kreuz(s.pol, s.x); s.flecken = st.T < 4200 ? z.von(.4, 1) : z.von(0, .35); s.saat = z.von(0, 100);
  bk.p.forEach(function (q, i) {
    var r = K.zufall(K.hash.apply(null, [5507, i].concat(st.key.split('.').map(function (x) { return x === 'e' ? 71 : +x; })))), a = Math.max(q.a, 1.3 * d.R / K.AE), S0 = d.Lb / a / a, t = r(), re = q.re;
    var p = { nr: i, a: a, stern: st, echt: true, name: st.name + ' ' + q.b, key: st.key + ':' + i, M: q.M, R: re * K.RERDE, jahr: q.tage / 365.25, phase: r.von(0, 6.283), neigB: r.von(-.01, .01), knoten: r.von(0, 6.283), T: T0(d.Lb, a, .3), monde: [] };
    if (re > 3.4) p.art = p.M > 35 || p.T > 420 ? 4 : 7; else if (re > 1.9) p.art = p.T > 900 ? 5 : (t < .5 ? 7 : 6); else if (p.T > 820) p.art = 5;
    else if (S0 < 1.12 && S0 > .36 && p.M > .3) p.art = t < .72 ? 2 : (t < .87 ? 1 : 6); else if (p.T > 262) p.art = p.M < .25 ? 0 : (t < .35 ? 0 : (t < .72 ? 1 : 6)); else if (p.T > 185) p.art = t < .5 ? 1 : (t < .75 ? 3 : 0); else p.art = t < .66 ? 3 : (t < .84 ? 6 : 0);
    if (st.key + q.b in FEST) p.art = FEST[st.key + q.b];
    ausstatten(p, r, st, d); p.satz = steckbrief(q); s.planeten.push(p); s.koerper.push(p);
  });
  /* Schlüssel aus der Zeit, als hier erfundene Welten kreisten (:5, :2m0), führen zur passenden entdeckten Welt statt ins Leere */
  s.koerper.find = function (f) { var g = Array.prototype.find.call(this, f), i, j; if (g) return g; for (i = 0; i < 9; i++) for (j = -1; j < 4; j++) if (f({ key: st.key + ':' + i + (j < 0 ? '' : 'm' + j) })) return s.planeten[Math.min(i, s.planeten.length - 1)]; };
  d.da = true; return s;
}
function zahl(x) { return String(x >= 100 ? Math.round(x) : x >= 10 ? Math.round(x * 10) / 10 : Math.round(x * 100) / 100).replace('.', ','); }
function steckbrief(q) {
  var j = q.tage / 365.25, t = 'Ein echter Planet, entdeckt ' + q.seit + '. Ein Jahr dauert dort ' + (q.k & 16 ? 'rund ' : '') + (q.tage < 1 ? zahl(q.tage * 24) + ' Stunden' : q.tage < 700 ? (zahl(q.tage) === '1' ? 'einen Tag' : zahl(q.tage) + ' Tage') : zahl(j) + ' unserer Jahre') + '.\n';
  t += (q.k & 1 ? 'Geschätzt: rund ' : 'Gemessen: ') + zahl(q.re) + ' mal so breit wie die Erde. ';
  return t + 'Das Aussehen ist künstlerisch gestaltet.';
}
/* wie sehenswert ist eine Welt (entscheidet, wohin das Schiff zuerst führt) */
Y.wert = function (p) { var w = [1.2, 2.1, 3.3, 2.1, 2.1, 2.4, 1.2, 1.7, 9][p.art]; if (p.ring) w += .8; if (p.auge) w += .7; if (p.monde && p.monde.length) w += .3; if (p.mond) w *= .55; return w + .5 * p.z[7]; };
Y.schoenste = function (s, minus) { var b = null, bw = -99; s.koerper.forEach(function (p) { var w = Y.wert(p) - (minus ? minus(p) : 0); if (w > bw) { bw = w; b = p; } }); return b; };

/* Ort relativ zum Stern in km zur Zeit t (Jahre zu Hause) */
Y.ort = function (s, p, t) {
  if (p.bahn) return kepler(s, p, t); if (p.erdmond) return mond(s, p, t);
  if (p.mond) { var o = Y.ort(s, p.von, t), ax = Y.achse(s, p.von), pin = p.pin > 0 && U.highlights;
    if (pin) { /* gewählte Stelle für das Gegenlicht (highlights.js); auf dem Weg dorthin wandert der Mond auf seiner Bahn */ var zi = U.highlights.pin(s, p, o, ax), xx = V.quer(ax), yy = V.kreuz(ax, xx), w1 = p.phase + dreh(t, p.jahr), dw = Math.atan2(V.dot(zi, yy), V.dot(zi, xx)) - w1; dw -= Math.round(dw / 6.283185307179586) * 6.283185307179586; w1 += dw * p.pin; return V.add(o, V.mal(V.add(V.mal(xx, Math.cos(w1)), V.mal(yy, Math.sin(w1))), p.am * p.von.R)); }
    var x = V.quer(ax), y = V.kreuz(ax, x), w = p.phase + dreh(t, p.jahr), rr = p.am * p.von.R; return V.add(o, V.add(V.add(V.mal(x, Math.cos(w) * rr), V.mal(y, Math.sin(w) * rr)), V.mal(ax, rr * p.neigB * Math.sin(w + p.knoten)))); }
  var u = p.phase + dreh(t, p.jahr), r = p.a * K.AE; return V.add(V.add(V.mal(s.x, Math.cos(u) * r), V.mal(s.y, Math.sin(u) * r)), V.mal(s.pol, r * p.neigB * Math.sin(u - p.knoten)));
};
/* ---------- echte Bahnen zu Hause ----------
   Planeten: mittlere Bahnelemente der Zeit um 2000 (E. M. Standish, JPL): a, e, Neigung, mittlere Länge, Länge des sonnennächsten Punkts, Knoten, Grad je Jahrhundert.
   Gerechnet vom Tag an, an dem die Reise begann (A.start), damit die Planeten dort stehen, wo sie an diesem Tag wirklich sind (auf Bruchteile eines Grads). */
var BOG = Math.PI / 180;
function jh() { var a = U.anzeige && U.anzeige.start, ms = a && a.getTime ? a.getTime() : Date.now(); return (ms - 946728000000) / 3155760000000; /* Jahrhunderte seit 1.1.2000, 12 Uhr */ }
Y.jahrhundert = jh;
function rund(x) { return x - Math.floor(x / 360) * 360; }
function kepler(s, p, t) {
  var b = p.bahn, T = jh(), L = rund(b[3] + rund(b[6] * T) + 360 * ((t * b[6] / 36000) % 1)), M = rund(L - b[4]) * BOG, E = M + b[1] * Math.sin(M), k; for (k = 0; k < 7; k++) E -= (E - b[1] * Math.sin(E) - M) / (1 - b[1] * Math.cos(E));
  var a = b[0] * K.AE, x = a * (Math.cos(E) - b[1]), y = a * Math.sqrt(1 - b[1] * b[1]) * Math.sin(E), w = (b[4] - b[5]) * BOG, i = b[2] * BOG, O = b[5] * BOG;
  var u = x * Math.cos(w) - y * Math.sin(w), v = x * Math.sin(w) + y * Math.cos(w); return V.add(V.add(V.mal(s.x, u * Math.cos(O) - v * Math.sin(O) * Math.cos(i)), V.mal(s.y, u * Math.sin(O) + v * Math.cos(O) * Math.cos(i))), V.mal(s.pol, v * Math.sin(i)));
}
/* unser Mond: mittlere Länge mit den zwei größten Störungen, dazu die Neigung von 5 Grad. So stimmt auch seine Phase */
function mond(s, p, t) {
  var T = jh(), j = t / 100, g = function (a, r) { return rund(a + rund(r * T) + (r * j) % 360) * BOG; }, L = g(218.316, 481267.881), M = g(134.963, 477198.868), D = g(297.850, 445267.111), F = g(93.272, 483202.018);
  var l = L + (6.289 * Math.sin(M) + 1.274 * Math.sin(2 * D - M) + .658 * Math.sin(2 * D)) * BOG, b = 5.128 * Math.sin(F) * BOG, r = p.am * p.von.R * (1 - .0545 * Math.cos(M));
  return V.add(Y.ort(s, p.von, t), V.add(V.add(V.mal(s.x, Math.cos(l) * Math.cos(b) * r), V.mal(s.y, Math.sin(l) * Math.cos(b) * r)), V.mal(s.pol, Math.sin(b) * r)));
}
function dreh(t, j) { var n = t / j; return (n - Math.floor(n)) * 6.283185307179586; }
Y.achse = function (s, p) { if (p.achse) return p.achse; if (p.erdmond) return p.achse = V.norm(V.add(s.pol, V.mal(s.x, .0269))); /* der Mond steht fast senkrecht auf der Erdbahn, 1,5 Grad */ if (p.mond) return p.achse = Y.achse(s, p.von); var k = V.add(V.mal(s.x, Math.cos(p.neigR)), V.mal(s.y, Math.sin(p.neigR))); return p.achse = V.norm(V.dreh(s.pol, k, p.neig)); };
/* Lage der Welt: drei Achsen (x, Pol, z) in unseren Koordinaten */
Y.lage = function (s, p, t, zumStern) {
  var y = Y.achse(s, p), x;
  if (p.erdmond) { /* wendet uns immer dieselbe Seite zu */ var zu = V.sub(Y.ort(s, p.von, t), Y.ort(s, p, t)); x = V.norm(V.sub(zu, V.mal(y, V.dot(zu, y)))); }
  else if (p.fest) { x = V.norm(V.sub(zumStern, V.mal(y, V.dot(zumStern, y)))); } else { x = V.dreh(V.quer(y), y, dreh(t, p.tag) + p.phase); }
  return [x, y, V.kreuz(x, y)];
};
Y.waerme = function (p) { /* grob, mit Zuschlag für Luft */ if (p.grad != null) return p.grad; var t = p.T - 273 + (p.art === 2 ? 26 + 22 * p.z[6] : p.art === 6 ? 60 + 260 * p.z[6] : p.art === 1 ? 12 * p.z[6] : 0); if (p.art === 2) t = Math.max(p.eis > .8 ? -40 : -12, Math.min(58, t)); return Math.round(t); };
Y.satz = function (p) { return p.erfunden ? satz(p) + '\nErdacht: Hier ist kein Planet bestätigt.' : satz(p); };
function satz(p) {
  if (p.satz) return p.satz; var g = Y.waerme(p), z = ' Etwa ' + String(Math.abs(g) > 200 ? Math.round(g / 10) * 10 : g).replace('-', '−') + ' °C.', a = p.art, t;
  if (p.auge) t = p.meer > .55 ? 'Offenes Meer unter ewigem Mittag, ringsum Eis.' : 'Ewiger Mittag über Meer und Inseln, ringsum Eis.';
  else if (a === 2) t = p.meer > .72 ? 'Fast nur Meer.' : (p.eis > .8 ? 'Fast ganz zugefroren.' : p.eis > .5 ? 'Meer und viel Eis.' : (p.meer < .5 ? 'Meist Land, dazwischen Meere.' : 'Meer, Land und Wolken.'));
  else if (a === 0) t = 'Nackter Fels ohne Luft.'; else if (a === 1) t = p.eis > 0 ? 'Kalte Wüste mit Frost an den Polen.' : 'Wüste von Rand zu Rand.';
  else if (a === 3) t = p.luft.t[2] > 0 ? 'Eis unter dünner Luft.' : 'Altes Eis, von Rissen durchzogen.';
  else if (a === 4) t = p.T > 700 ? 'Ein glühend heißer Riese aus Gas.' : 'Ein Riese aus Gas, ohne Boden.'; else if (a === 5) t = 'Der Boden glüht.';
  else if (a === 6) t = 'Dichter Dunst. Was darunter liegt, bleibt verborgen.'; else t = 'Ein kalter, stiller Riese.';
  if (p.ring) t += ' Mit Ringen.'; if (p.mond) t = 'Ein Mond. ' + t; return t + z;
}

/* ---------- Zuhause ---------- */
Y.sol = function (st) {
  var d = { Lb: 1, R: K.RSONNE, M: 1, zwerg: false }, s = { stern: st, d: d, planeten: [], flecken: .15, saat: 3, sol: true }, e = 23.4393 * Math.PI / 180;
  s.pol = K.vonAequator([0, -Math.sin(e), Math.cos(e)]); s.x = K.vonAequator([1, 0, 0]); s.y = K.vonAequator([0, Math.cos(e), Math.sin(e)]);
  function P(name, a, jahr, L, R, M, art, T, tag, neig, neigR, x) {
    var r = K.zufall(K.hash(4711, s.planeten.length)), p = { nr: s.planeten.length, name: name, echt: true, stern: st, key: 'sol:' + s.planeten.length, a: a, jahr: jahr, R: R, M: M, art: art, T: T };
    ausstatten(p, r, st, d); p.phase = (L + 26.98 / jahr * 360) * Math.PI / 180; p.neigB = 0; p.knoten = 0; p.fest = false; p.auge = 0; p.tag = tag / 365.25; p.neig = neig * Math.PI / 180; p.neigR = neigR; p.monde = []; p.flach = 0;
    for (var k in x) p[k] = x[k]; s.planeten.push(p); return p;
  }
  function M(p, name, R, akm, tage, art, x) { var r = K.zufall(K.hash(815, p.nr, p.monde.length)), m = { mond: true, name: name, echt: true, nr: p.monde.length, von: p, stern: st, key: p.key + 'm' + p.monde.length, am: akm / p.R, a: p.a, R: R, M: .01, T: p.T, neigB: 0, knoten: 0, phase: r.von(0, 6.28), jahr: tage / 365.25, art: art }; ausstatten(m, r, st, d); m.fest = false; m.auge = 0; m.tag = m.jahr; m.luft = { t: [0, 0, 0], h: .01, m: 0 }; for (var k in x) m[k] = x[k]; p.monde.push(m); }
  var keine = { t: [0, 0, 0], h: .01, m: 0 };
  P('Merkur', .387, .2408, 252.25, 2440, .055, 0, 440, 58.6, .03, 0, { f: F[0][0], luft: keine, satz: 'Der kleinste Planet und der Sonne am nächsten.' });
  P('Venus', .723, .6152, 181.98, 6052, .815, 6, 330, 243, 3, 1, { f: [[.68,.56,.36],[.76,.66,.46],[.84,.76,.58],[.6,.46,.26]], grad: 460, satz: 'Dichte Wolken, darunter 460 °C.' });
  var er = P('Erde', 1, 1, 100.46, 6371, 1, 8, 255, .99727, 23.44, 4.712, { wolken: .36, meer: .7, eis: .3, f: [[.004,.02,.06],[.02,.11,.15],[.12,.095,.05],[.3,.26,.19]], luft: { t: [.055, .13, .32], h: .0125, m: .03 }, grad: 15, satz: 'Die Erde. Hier hat alles angefangen.' });
  var ma = P('Mars', 1.524, 1.8808, 355.45, 3390, .107, 1, 210, 1.026, 25.2, 1.2, { f: F[1][0], eis: .22, wolken: .03, luft: { t: [.05, .04, .035], h: .013, m: .14, warm: 1 }, satz: 'Rost, Staub und dünne Luft.' });
  var ju = P('Jupiter', 5.203, 11.862, 34.4, 69911, 317.8, 4, 110, .4135, 3.1, 2, { f: F[4][0], flach: .065, jupiter: true, luft: { t: [.007, .0065, .006], h: .0022, m: .004 }, satz: 'Der größte von allen.' });
  var sa = P('Saturn', 9.58, 29.457, 43.4, 60268, 95.2, 4, 81, .444, 26.73, 1.4, { f: [[.42,.33,.2],[.6,.5,.33],[.76,.68,.5],[.55,.42,.27]], flach: .098, luft: { t: [.030, .032, .036], h: .0045, m: .012 }, z: [.2,.3,.12,.4,.5,.5,.5,.5], satz: 'Ringe aus Eis, dünn wie ein Hauch.' });
  sa.ring = { i: 74500 / 60268, a: 136775 / 60268, saturn: true, saat: 7, dicht: 1, f: [.8, .7, .56], luecke: 0 };
  P('Uranus', 19.2, 84.01, 313.23, 25362, 14.5, 7, 58, .718, 97.8, 2.2, { f: F[7][0], flach: .023, satz: 'Auf die Seite gekippt rollt er um die Sonne.' });
  P('Neptun', 30.05, 164.8, 304.88, 24622, 17.1, 7, 46, .671, 28.3, .6, { f: F[7][1], flach: .017, satz: 'Der letzte, blau und stürmisch.' });
  M(er, 'Mond', 1737, 384400, 27.32, 0, { f: F[0][0], satz: 'Unser Mond.' });
  M(ju, 'Io', 1822, 421700, 1.769, 5, { satz: 'Überall Vulkane.', io: 1, f: [[.3,.22,.07],[.6,.48,.17],[.78,.7,.4],[1,.25,.03]] }); M(ju, 'Europa', 1561, 671000, 3.551, 3, { f: F[3][3], satz: 'Eis, darunter wahrscheinlich ein Ozean.' }); M(ju, 'Ganymed', 2634, 1070400, 7.155, 3, { satz: 'Der größte Mond im Sonnensystem.' }); M(ju, 'Kallisto', 2410, 1882700, 16.69, 0, { f: F[0][1], satz: 'Alt und voller Narben.' });
  M(sa, 'Enceladus', 252, 238000, 1.37, 3, { satz: 'Klein und weiß. Er sprüht seinen verborgenen Ozean ins All.', f: [[.80,.86,.90],[.88,.91,.93],[.93,.94,.95],[.70,.80,.86]] }); M(sa, 'Rhea', 764, 527000, 4.518, 3, { satz: 'Ein stiller Mond aus Eis.' }); M(sa, 'Titan', 2575, 1221900, 15.95, 6, { f: F[6][1], luft: { t: [.16, .13, .09], h: .03, m: .4, warm: 1 }, satz: 'Oranger Dunst, darunter Seen aus flüssigem Gas.' });
  /* Bahnen (Reihenfolge der Planeten) und die echten Drehachsen: Himmelsrichtung des Pols, um den sich die Welt rechtsherum dreht (Rektaszension, Deklination, 2000) */
  [[.38709927, .20563593, 7.00497902, 252.2503235, 77.45779628, 48.33076593, 149472.67411175], [.72333566, .00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255, 58517.81538729], [1.00000261, .01671123, 0, 100.46457166, 102.93768193, 0, 35999.37244981], [1.52371034, .0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891, 19140.30268499], [5.202887, .04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909, 3034.74612775], [9.53667594, .05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448, 1222.49362201], [19.18916464, .04725744, .77263783, 313.23810451, 170.9542763, 74.01692503, 428.48202785], [30.06992276, .00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574, 218.45945325]].forEach(function (b, i) { s.planeten[i].bahn = b; });
  [[281.01, 61.41], [92.76, -67.16], [0, 90], [317.68, 52.89], [268.06, 64.5], [40.59, 83.54], [77.31, 15.18], [299.36, 43.46]].forEach(function (b, i) { s.planeten[i].achse = V.norm(K.himmel(b[0] / 15, b[1])); });
  er.monde[0].erdmond = true; er.karte = 'erde'; er.monde[0].karte = 'mond'; /* echte Karten, siehe karten.js */
  /* Drehung der Erde: beim Aufbruch liegen Afrika und Europa im Tageslicht (gewählt, nicht nach der Uhr) */
  (function () { var ax = er.achse, x = V.quer(ax), y = V.kreuz(ax, x), so = V.mal(Y.ort(s, er, 0), -1); er.phase = Math.atan2(V.dot(so, y), V.dot(so, x)) - 46 * BOG; })();
  s.koerper = []; s.planeten.forEach(function (p) { s.koerper.push(p); p.monde.forEach(function (m) { s.koerper.push(m); }); });
  return s;
};
})(typeof window !== 'undefined' ? window : globalThis);
