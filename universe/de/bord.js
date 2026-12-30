/* Universum · Bordanzeige „The String“: die Reise als gespannte Saite, dazu Tempo, Entfernung von zu Hause, zwei Uhren und die Angaben am Ort.
   Liest nur, was spiel.js mit P.lage() hergibt, und rechnet nichts am Flug. Jede Zahl kommt aus dem Spielstand.
   Links ist der Aufbruch, rechts das Ziel, der Punkt das Schiff. Die Welle ist der Doppler-Effekt: vor dem Schiff eng, dahinter weit. Sie steht, sie läuft nicht. */
(function (W) {
'use strict';
var U = W.U, K = U.kern, V = K.V, BO = U.bord = {}, LS = K.C, HOCH = Math.log10(2), da = null, F = {}, e = 1, br = 0, ho = 0, schmal = false, uhr = 0, NS = 'http://www.w3.org/2000/svg';
var S = { an: 0, x: 0, be: 0, tief: 0, strich: 0, ab: null }, O = { key: '', t: 0, an: 0, lx: 0, ly: 0 }, H = { an: 0 }, M = { h: null, t: 0, rate: 0, lj: 0 };
/* Bünde auf der Saite: verbleibende Strecke, umgerechnet in Lichtjahre */
var BUND = [[LS, '1 Lichtsekunde'], [LS * 60, '1 Lichtminute'], [LS * 3600, '1 Lichtstunde'], [LS * 86400, '1 Lichttag'], [LS * 86400 * 30.44, '1 Lichtmonat']].concat([1, 10, 100, 1e3, 1e4, 1e5, 1e6].map(function (l) { return [l * K.LJ, l === 1 ? '1 Lichtjahr' : l === 1e6 ? '1 Million Lichtjahre' : l.toLocaleString('de-DE') + ' Lichtjahre']; })).map(function (b) { return [b[0] / K.LJ, b[1]]; });
function sm(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
function hin(a, b, tau, dt) { return a + (b - a) * (1 - Math.exp(-dt / tau)); }
/* ---------- Worte ---------- */
function strecke(l, gen) { /* Lichtjahre -> Worte */ if (l >= .1) { var t = K.zahl(l, gen); return t + (t === '1' ? ' Lichtjahr' : ' Lichtjahre'); } return K.zahl(l * K.LJ, gen) + ' km'; }
function vorher(l) { /* Laufzeit des Lichts */
  var s = l * K.JAHR, m; if (s < 1) return ''; if (s < 60) return K.zahl(s, 2) + ' Sekunden'; if (s < 3600) { m = Math.floor(Math.round(s) / 60); return m + ' Min. ' + (Math.round(s) - m * 60) + ' s'; } if (s < 172800) return K.zahl(s / 3600, 2) + ' Stunden'; if (l < 1) return Math.round(s / 86400) + ' Tagen'; return K.zahl(l) + (K.zahl(l) === '1' ? ' Jahr' : ' Jahren');
}
BO.tempo = function (w, v) { if (v > 0) return K.zahl(v, 2) + ' mal Lichtgeschwindigkeit'; var b = K.phys.beta(w), p = b * 100; if (b < 1e-5) return 'Wir treiben'; if (b < .01) return K.zahl(b * K.C, 2) + ' km/s'; return p.toLocaleString('de-DE', { maximumFractionDigits: p < 10 ? 1 : p < 98.95 ? 0 : p < 99.95 ? 1 : 2 }) + ' % der Lichtgeschwindigkeit'; };
/* der Zeitraffer steht immer dabei. lj = Lichtjahre je Sekunde am Schirm, rate = Erdenjahre je Sekunde am Schirm */
BO.raffer = function (lj, rate, stumm) { var c = lj * K.JAHR; if (c > 1.5) return 'Zeitraffer: auf dem Schirm ' + K.zahl(c, c > 100 ? 1 : 2) + ' mal Lichtgeschwindigkeit'; if (rate * K.JAHR > 1.6) return 'Zeitraffer: 1 Sekunde = ' + (rate >= 2 ? K.zahl(rate, 2) + ' Jahre' : U.anzeige.dauer(rate)) + ' auf der Erde'; return stumm ? '' : 'Echtzeit'; };
function the(n) { return n.replace(/^The /, 'the ').replace(/^(?=.*(Nebula|Cloud|Galaxy|Milky Way)$)/, 'the '); }
BO.titel = function (s, p) { return U.zusehen.tafel(s, p).name; };
BO.worte = function (L) {
  var Z = L.Z, h = L.heim, o = {}, la = L.land, li = vorher(h), r = BO.raffer(M.lj, M.rate, Z.modus !== 'auto' && Z.modus !== 'frei');
  o.heim = ['Von zu Hause', strecke(h), li ? 'Dieses Licht verließ die Erde vor ' + li : 'vom Mittelpunkt der Erde']; if (!li) o.heim[0] = 'Zuhause';
  o.uhr = [U.anzeige.uhrHeim(Z.heim), 'auf der Erde', U.anzeige.uhrBord(Z.bord) + ' an Bord'];
  o.tempo = ['', '', ''];
  if (la) { var hm = la.phase === 'flug' ? la.frei : la.hoehe, v = Math.hypot(la.v, la.phase === 'flug' ? 0 : la.steigt || 0), vt = v < 3 ? (Math.round(v * 360) * 10).toLocaleString('de-DE') + ' km/h' : K.zahl(v, 2) + ' km/s'; if (la.riese) hm = la.hoehe;
    o.tempo = [la.steht && la.v < .002 ? (la.nass ? 'Auf dem Wasser' : 'Gelandet') : la.riese ? (la.phase === 'flug' ? 'Zwischen den Wolken' : K.zahl(hm, 2) + ' km über den Wolken') : 'Höhe ' + (hm < 2 ? (Math.round(hm * 100) * 10).toLocaleString('de-DE') + ' m' : K.zahl(hm, 2) + ' km'), la.steht ? '' : vt, la.karten ? (la.p.art === 8 ? 'Küsten und Gebirge' : 'Große Krater') + ': gemessen · Einzelheiten: künstlerische Darstellung' : (la.riese ? 'Wolken' : 'Landschaft') + ': künstlerische Darstellung']; }
  else if (Z.modus === 'fall') o.tempo = ['Im Fall', 'Ab hier lässt sich nichts mehr messen', ''];
  else if (Z.heimMal > 1.15) o.tempo = ['Hier läuft die Zeit langsamer', 'Uhren auf der Erde gehen ' + K.zahl(Z.heimMal, 2) + ' mal so schnell · Gerechnet', r];
  else if (Z.durch && !Z.durch.fertig) o.tempo = ['Flug durch: ' + L.kreis.stern.name, BO.tempo(Z.w, 0) + ' · Wie lange belichtet', r];
  else if (Z.modus === 'auto' || Z.modus === 'frei') o.tempo = [Z.modus === 'auto' && !(Z.v > 0) && K.phys.beta(Z.w) < 1e-5 ? 'Wir nehmen Kurs' : BO.tempo(Z.w, Z.v) + (Z.rueck && Z.w > 1e-5 ? ', rückwärts' : ''), Z.v > 0 ? 'Was wäre, wenn: Die Physik kennt dafür keinen Weg' : r, Z.v > 0 ? r : ''];
  else if (L.zeit) o.tempo = L.zeit.slice(); else o.tempo = ['', r, ''];
  if (L.ziel) { o.ziel = [L.hl ? (schmal ? L.hl.name.split(':')[0] : L.hl.name) : BO.titel(L.ziel.stern, L.ziel.p), (L.hl && L.Z.film ? 'Highlight voraus · ' : '') + (L.x > .985 ? 'Gleich da' : 'noch ' + strecke(L.d))]; o.ab = L.ab.name || ''; }
  return o;
};
/* ---------- Felder: Schrift kommt weich, wechselt höchstens zweimal je Sekunde ---------- */
function feld(id, n) { var d = document.createElement('div'), i, z = []; d.id = id; d.className = 'bf'; for (i = 0; i < n; i++) { var q = document.createElement('div'); d.appendChild(q); z.push(q); } da.appendChild(d); return F[id] = { d: d, z: z, t: [], op: 0, opt: '', key: null, seit: 9 }; }
function zeig(f, key, texte, an, dt) {
  f.seit += dt; if (key !== f.key) { if (f.op < .02) { f.key = key; f.seit = 9; } else an = false; }
  if (an && f.seit > .5) { f.seit = 0; f.z.forEach(function (q, i) { var t = texte[i] || ''; if (f.t[i] !== t) { f.t[i] = t; q.textContent = t; f.r = null; } }); }
  f.op = Math.max(0, Math.min(1, f.op + (an ? dt / 1.2 : -dt / (f.aus || .8)))); decke(f, f.op);
}
function decke(f, x) { var t = (x * x * (3 - 2 * x)).toFixed(3); if (f.opt !== t) { f.opt = t; f.d.style.opacity = t; f.d.style.visibility = x > 0 ? 'visible' : 'hidden'; } }
function svg(n, a, w) { var x = document.createElementNS(NS, n), k; for (k in a) x.setAttribute(k, a[k]); w.appendChild(x); return x; }
function setz(x, k, v) { if (x['_' + k] !== v) { x['_' + k] = v; x.setAttribute(k, v); } }
function bau() {
  da = document.createElement('div'); da.id = 'bord'; document.body.insertBefore(da, document.getElementById('satz'));
  F.cv = document.createElement('canvas'); F.cv.id = 'saite'; da.appendChild(F.cv); F.g = F.cv.getContext('2d');
  F.svg = svg('svg', { id: 'linie' }, da); F.arc = svg('path', { pathLength: 1, class: 'bogen' }, F.svg); F.lei = svg('path', { pathLength: 1, class: 'leit' }, F.svg); F.tic = svg('path', { class: 'bogen tick' }, F.svg); F.pkt = svg('circle', { class: 'punkt' }, F.svg); F.nad = svg('path', { class: 'nadel' }, F.svg); F.nap = svg('circle', { class: 'nadelp' }, F.svg);
  feld('bheimat', 3); feld('btempo', 3); feld('buhr', 3); feld('bab', 1); feld('bziel', 2); feld('bhome', 1); F.bhome.z[0].textContent = 'Zuhause';
  var o = document.createElement('div'); o.id = 'bort'; da.appendChild(o); F.ort = o; F.reihe = [];
  try { document.fonts.load('18px Hanken'); document.fonts.load('500 34px Besley'); } catch (x) {}
}
function masse() {
  var w = innerWidth, h = innerHeight; if (w === br && h === ho) return; br = w; ho = h; BO.schmal = schmal = w < 760 || w < 1.1 * h; e = schmal ? Math.max(.72, Math.min(1.1, w / 480)) : Math.max(.72, Math.min(h / 1080, w / 1560));
  da.style.setProperty('--e', e + 'px'); da.classList.toggle('eng', schmal); O.key = ''; F.dpr = Math.min(2, devicePixelRatio || 1); F.sw = schmal ? w * .88 : 860 * e; F.cw = F.sw + 40 * e; F.ch = 100 * e; F.su = schmal ? 234 * e : 208 * e; /* Höhe der Saite über dem unteren Rand */
  F.cv.width = Math.round(F.cw * F.dpr); F.cv.height = Math.round(F.ch * F.dpr); F.cv.style.width = F.cw + 'px'; F.cv.style.height = F.ch + 'px'; F.cv.style.left = (w - F.cw) / 2 + 'px'; F.cv.style.bottom = F.su - F.ch * .5 + 'px';
  da.style.setProperty('--x0', (w - F.sw) / 2 + 'px'); da.style.setProperty('--su', F.su + 'px'); Object.keys(F).forEach(function (k) { if (F[k] && F[k].z) F[k].r = null; });
}
/* ---------- Saite ---------- */
function lagePos(km, d0, e0) { return Math.max(0, Math.min(1, 1 - (Math.pow(km, HOCH) - Math.pow(e0, HOCH)) / (Math.pow(d0, HOCH) - Math.pow(e0, HOCH)))); }
function saite(L, dt) {
  var g = F.g, d = F.dpr, lo = L.nahLoch; if (S.an <= 0) { if (S.leer) return; S.leer = 1; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, F.cv.width, F.cv.height); F.cv.style.visibility = 'hidden'; return; }
  if (S.leer !== 0) { S.leer = 0; F.cv.style.visibility = 'visible'; } g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, F.cw, F.ch); g.globalAlpha = S.an * S.an * (3 - 2 * S.an);
  var x0 = 20 * e, l = F.sw, x1 = x0 + l, y = F.ch / 2, xs = x0 + l * S.x, i, x, be = S.be, D = Math.sqrt((1 + be) / (1 - be)), la = Math.max(7 * e, 150 * e / D), lb = Math.min(1400 * e, 150 * e * D), A = (S.strich ? 0 : 1.5 + 11 * Math.sqrt(be)) * e * (.85 + .15 * Math.sin(uhr * 6.283 / 7));
  if (S.loch) { /* am schwarzen Loch hängt die Saite durch */ g.lineWidth = 2.8 * e; g.lineCap = 'round'; g.strokeStyle = '#D98A66'; g.shadowColor = '#000'; g.shadowBlur = 5 * e; g.beginPath(); for (i = 0; i <= 120; i++) { x = i / 120; var tt = y + 26 * e * S.tief * Math.pow(Math.sin(Math.PI * x), 2.4); if (i) g.lineTo(x0 + l * x, tt); else g.moveTo(x0, tt); } g.stroke(); g.fillStyle = '#FFC22E'; g.beginPath(); g.arc(x0 + l / 2, y + 26 * e * S.tief, 5 * e, 0, 7); g.fill(); punkte(); return; }
  function punkte() { g.fillStyle = '#F2E3C6'; [x0, x1].forEach(function (q) { g.beginPath(); g.arc(q, y, 3.4 * e, 0, 7); g.fill(); }); g.shadowBlur = 0; }
  g.shadowColor = '#000'; g.shadowBlur = 4 * e; var vor = -99, naechst = null, a0 = g.globalAlpha;
  for (i = BUND.length - 1; i >= 0; i--) { var b = BUND[i]; if (b[0] >= S.d0 || b[0] <= S.e0) continue; x = x0 + l * lagePos(b[0], S.d0, S.e0); if (x - vor < 16 * e || x - x0 < 14 * e || x > x1 - 14 * e) continue; vor = x; var vr = x > xs + 2 * e; g.globalAlpha = a0 * (vr ? .85 : .5); g.strokeStyle = '#F2E3C6'; g.lineWidth = 1.2 * e; g.beginPath(); g.moveTo(x, y - 9 * e); g.lineTo(x, y + 9 * e); g.stroke(); if (vr && !naechst) naechst = [x, b[1]]; }
  /* nur der nächste Bund trägt seinen Namen, weich gewechselt */
  if (S.name !== (naechst && naechst[1])) { S.nop = Math.max(0, (S.nop || 0) - dt / .5); if (S.nop <= 0) { S.name = naechst && naechst[1]; S.nx = naechst && naechst[0]; } } else S.nop = Math.min(1, (S.nop || 0) + dt / .9);
  if (S.name && S.x < .985) { g.globalAlpha = a0 * .9 * S.nop; g.font = '400 ' + 20 * e + 'px Hanken,"Avenir Next",sans-serif'; g.textAlign = 'center'; g.fillStyle = '#F2E3C6'; var hb = g.measureText(S.name).width / 2; g.fillText(S.name, Math.max(hb + 2, Math.min(F.cw - hb - 2, S.nx)), y + 34 * e); }
  g.globalAlpha = a0; g.lineWidth = 2.8 * e; g.lineCap = 'round'; g.lineJoin = 'round'; g.shadowBlur = 5 * e; if (S.strich) g.setLineDash([10 * e, 8 * e]);
  function yy(x) { var s = x - xs, w = s > 0 ? la : lb, n = s > 0 ? x1 - xs : xs - x0, f = n > 0 ? Math.max(0, 1 - Math.abs(s) / n) : 0; return y - A * Math.cos(6.2832 * s / w) * Math.exp(-Math.pow(s / (2.2 * w), 2)) * f * f * (3 - 2 * f) * Math.min(1, n / (90 * e)) * Math.min(1, (s > 0 ? xs - x0 : x1 - xs) / (90 * e)); }
  function zug(a, b, farbe, st) { if (b - a < .5) return; g.strokeStyle = farbe; g.beginPath(); g.moveTo(a, yy(a + 1e-3)); for (var x = a + st; x < b; x += st) g.lineTo(x, yy(x)); g.lineTo(b, yy(b)); g.stroke(); }
  zug(x0, xs, '#D98A66', 3 * e); var nah = Math.min(x1, xs + 6 * la); zug(xs, nah, '#7DBFB0', .8 * e); zug(nah, x1, '#7DBFB0', 6 * e); g.setLineDash([]);
  g.fillStyle = '#FFC22E'; g.beginPath(); g.arc(xs, yy(xs), 5 * e, 0, 7); g.fill(); punkte();
}
/* ---------- Angaben am Ort ---------- */
function ortBau(t) {
  var o = F.ort; o.textContent = ''; F.reihe = []; function zeile(c, inhalt) { var d = document.createElement('div'); d.className = c; if (typeof inhalt === 'string') d.textContent = inhalt; else inhalt.forEach(function (x, i) { var q = document.createElement(i ? 'span' : 'b'); q.textContent = x; d.appendChild(q); }); o.appendChild(d); F.reihe.push(d); d.style.opacity = 0; return d; }
  var n = zeile('on', t.name); zeile('oa', t.art); (schmal ? t.zahlen.slice(0, 2) : t.zahlen).forEach(function (z) { zeile('oz', z); }); zeile('oh', t.herkunft + (t.sicht ? '\n' + t.sicht : ''));
  /* lange Namen etwas kleiner */ n.style.fontSize = ''; var br0 = 480 * e, sw = n.scrollWidth; if (!schmal && sw > br0) n.style.fontSize = (50 * e * Math.max(.6, br0 / sw)).toFixed(1) + 'px';
  /* Spalte so breit wie die längste Zahl */ var br1 = 0; o.style.setProperty('--sp', 'max-content'); o.querySelectorAll('.oz b').forEach(function (b) { br1 = Math.max(br1, b.offsetWidth); }); o.style.setProperty('--sp', Math.ceil(br1) + 'px');
}
function ortT(L, dt) {
  var k = L.kreis, Z = L.Z, an = !!k && L.ortAn && !(Z.durch) && !(Z.modus === 'fall') && !Z.nahAm, key = k ? (k.p || k.stern).key : '';
  if (key !== O.key || !k) { if (O.an > 0) an = false; else if (k && an && !Z.bl) { O.key = key; O.t = 0; O.neu = 1; } else return ortWeg(); }
  if (an) { O.t += dt; O.an = Math.min(1, O.an + dt * 4); } else { O.an = Math.max(0, O.an - dt / (L.land || L.Z.modus === 'fall' ? .7 : 2)); if (O.an <= 0) { O.key = ''; return ortWeg(); } }
  if (O.t < 1.5 && O.an < 1 && !an) return ortWeg();
  if (O.neu && O.t > 1.5) { O.neu = 0; ortBau(L.tafel()); O.pl = 0; }
  if (O.neu) return;
  var p = k ? U.bild.projiziere(L.kq, V.norm(L.kv)) : null, PX = p && p.da ? (p.x * .5 + .5) * br : O.px || br / 2, PY = p && p.da ? (.5 - p.y * .5) * ho : O.py || ho / 2, w = k ? L.kw : 0, PR = k ? Math.tan(Math.min(1.2, w)) / U.bild.tan[1] * ho / 2 : O.pr, punkt = L.punkt; if (k) { O.px = PX; O.py = PY; O.pr = PR; O.punkt = punkt; } else punkt = O.punkt;
  if (!O.pl) { O.pl = 1; var re = br - (L.film ? 600 : 690) * e, ru = L.loch || punkt ? PX : br / 2 - Math.tan(Math.min(1.2, L.versatz * w)) / U.bild.tan[0] * br / 2; /* wo die Welt zur Ruhe kommt */ O.lx = Math.min(re, ru + (punkt ? 9e3 : PR * L.ring + 90 * e)); O.lx = Math.max(O.lx, br * .5 + 60 * e); O.li = !!L.links; if (O.li) O.lx = 80 * e; /* Tafel links, wenn rechts etwas Helles steht */ O.ly = Math.min(300 * e, ho * .28); if (!schmal) { F.ort.style.left = O.lx + 'px'; F.ort.style.top = O.ly + 'px'; } else { F.ort.style.left = F.ort.style.top = ''; } }
  var al = O.an * O.an * (3 - 2 * O.an); if (F.ort._op !== al) { F.ort._op = al; F.ort.style.opacity = al.toFixed(3); F.svg.style.setProperty('--o', al.toFixed(3)); F.ort.style.visibility = 'visible'; }
  if (O.t < 14) F.reihe.forEach(function (d, i) { var x = sm(0, 1.2, O.t - (i ? 4.4 + .9 * i : 4)); if (d._x !== x) { d._x = x; d.style.opacity = d.className === 'oh' ? (x * .95).toFixed(3) : x.toFixed(3); } });
  if (schmal) { setz(F.tic, 'd', ''); setz(F.arc, 'd', ''); setz(F.lei, 'd', ''); setz(F.pkt, 'r', 0); return; }
  /* Randpunkt der Kugel im Bild, richtig verzerrt: Kegel um die Mitte abtasten. a wie am Schirm, 0 = rechts, negativ = oben */
  var kv = k ? V.norm(L.kv) : O.kv, qx = V.norm(V.sub(L.kq.X, V.mal(kv, V.dot(L.kq.X, kv)))), qy = V.norm(V.kreuz(kv, qx)); if (V.dot(qy, L.kq.Y) < 0) qy = V.mal(qy, -1); O.kv = kv; if (k) O.w = w; var we = O.w;
  function rand(a, plus) { if (O.li) a = Math.PI - a; var t = V.add(V.mal(qx, Math.cos(a)), V.mal(qy, -Math.sin(a))), p = U.bild.projiziere(L.kq, V.add(V.mal(kv, Math.cos(we)), V.mal(t, Math.sin(we)))); if (!p || !p.da) return pt(PX + Math.cos(a) * (PR + plus), PY + Math.sin(a) * (PR + plus)); var x = (p.x * .5 + .5) * br, y = (.5 - p.y * .5) * ho, n = Math.hypot(x - PX, y - PY) || 1; return pt(x + (x - PX) / n * plus, y + (y - PY) / n * plus); }
  /* Maßbogen am Rand, davon die Linie zum Namen */
  var a0 = -.75, a1 = -.09, am = -.42, i, d = '', uy = O.ly + 70 * e; if (punkt) { am = 0; } else { for (i = 0; i <= 24; i++) { var a = a0 + (a1 - a0) * i / 24; d += (i ? 'L' : 'M') + rand(a, 16 * e); } }
  var tk = ''; if (!punkt) [a0, am, a1].forEach(function (a) { tk += 'M' + rand(a, 10 * e) + 'L' + rand(a, 24 * e); }); setz(F.tic, 'd', tk); setz(F.tic, 'opacity', sm(2.2, 3.2, O.t).toFixed(3)); setz(F.arc, 'd', d); setz(F.arc, 'stroke-dashoffset', (1 - sm(1.5, 3.1, O.t)).toFixed(3));
  var mi = punkt ? null : rand(am, 16 * e).split(' '), ax = punkt ? PX + 14 * e : +mi[0], ay = punkt ? PY - 6 * e : +mi[1], vz = O.li ? -1 : 1, lx = O.lx + (O.li ? 480 * e : 0), le = 'M' + pt(ax, ay) + 'C' + pt(ax + (lx - ax) * .4, ay + (uy - ay) * .55) + ' ' + pt(lx - (lx - ax) * .35, uy) + ' ' + pt(lx, uy); for (i = 1; i <= 6; i++) le += 'L' + pt(lx + 80 * e * i * vz, uy + [.5, -.4, .3, -.6, .2, 0][i - 1] * e);
  setz(F.lei, 'd', le); setz(F.lei, 'stroke-dashoffset', (1 - sm(3.1, 4.7, O.t)).toFixed(3)); setz(F.pkt, 'cx', (punkt ? PX : ax).toFixed(1)); setz(F.pkt, 'cy', (punkt ? PY : ay).toFixed(1)); setz(F.pkt, 'r', (3.2 * e * sm(2.6, 3.4, O.t)).toFixed(2));
}
function pt(x, y) { return x.toFixed(1) + ' ' + y.toFixed(1); }
function ortWeg() { if (F.ort._op === 0) return; F.ort._op = 0; F.ort.style.opacity = 0; F.ort.style.visibility = 'hidden'; F.svg.style.setProperty('--o', 0); }
/* ---------- wo zu Hause liegt ---------- */
function nadel(L, dt) {
  var an = !schmal && L.heim * K.LJ > 1e5 && !L.land && L.Z.modus !== 'fall' && !L.nahLoch && !L.stumm, p, x, y, dx, dy, n, ra = 34 * e; H.an = H.an || 0;
  if (L.szene) an = false; /* in den Szenen der Highlights stört der kleine Wegweiser das Bild */
  if (an) { p = U.bild.projiziere(L.kq, V.norm(L.heimV)); x = p ? (p.x * .5 + .5) * br : 0; y = p ? (.5 - p.y * .5) * ho : 0; H.innen = p && p.da && x > ra && x < br - ra && y > ra && y < ho - ra;
    if (!p) an = false; else if (H.innen) { if (L.kreis && !L.punkt && V.dot(V.norm(L.heimV), V.norm(L.kv)) > Math.cos(Math.min(1.5, Math.asin(Math.min(1, L.kR / V.len(L.kv)))))) an = false; }
    else { dx = p.x * br; dy = -p.y * ho; n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n; n = Math.min((br / 2 - ra) / Math.max(.001, Math.abs(dx)), (ho / 2 - ra) / Math.max(.001, Math.abs(dy))); x = br / 2 + dx * n; y = ho / 2 + dy * n; } }
  if (an) { var rand = 40 * e, bx = [x - 80 * e, y - 26 * e, x + 80 * e, y + 26 * e]; ['bheimat', 'btempo', 'buhr', 'bab', 'bziel'].forEach(function (k) { var f = F[k]; if (f.op <= 0) return; if (!f.r) f.r = f.d.getBoundingClientRect(); if (bx[2] > f.r.left - rand && bx[0] < f.r.right + rand && bx[3] > f.r.top - rand && bx[1] < f.r.bottom + rand) an = false; }); if (F.cv.style.visibility === 'visible' && y > ho - F.su - 70 * e && y < ho - F.su + 60 * e && Math.abs(x - br / 2) < F.sw / 2 + rand) an = false; if (O.key && O.an > 0 && (O.li ? x < O.lx + 600 * e : x > O.lx - 70 * e) && y > O.ly - 40 * e && y < O.ly + 470 * e) an = false; if (!L.film && (x > br - 170 * e || y < 80 * e)) an = false; }
  H.an = Math.max(0, Math.min(1, H.an + (an ? dt / 1.2 : -dt / .5))); if (an || H.x == null) { H.x = x || 0; H.y = y || 0; H.dx = dx; H.dy = dy; }
  var f = F.bhome; decke(f, H.an); setz(F.nap, 'opacity', H.an.toFixed(2)); setz(F.nad, 'opacity', H.an.toFixed(2)); if (H.an <= 0) return;
  setz(F.nap, 'cx', H.x.toFixed(1)); setz(F.nap, 'cy', H.y.toFixed(1)); setz(F.nap, 'r', (3 * e).toFixed(1)); setz(F.nad, 'd', H.innen ? '' : 'M' + pt(H.x, H.y) + 'L' + pt(H.x - H.dx * 14 * e, H.y - H.dy * 14 * e));
  var li = H.x > br * .5, tx = H.innen ? H.x + 12 * e : li ? H.x - 26 * e : H.x + 26 * e, ty = H.innen ? H.y - 13 * e : H.y - 13 * e; if (!H.innen && Math.abs(H.dy) * br > Math.abs(H.dx) * ho) { tx = H.x + 14 * e; li = false; } else if (H.innen) li = false; f.d.style.transform = 'translate(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px)' + (li ? ' translateX(-100%)' : '');
}
/* rein=2: eine einzige kleine Zeile, damit auch das nackte Bild sagt, was gemalt oder gerechnet ist */
var sw = { key: '', t: '' };
function stillWort(L) { var k = L.kreis, q = k ? (k.p || k.stern).key : ''; if (!k) return ''; if (q !== sw.key) { var t = L.tafel(), x = t.herkunft + ' ' + (t.sicht || ''); sw = { key: q, t: /erdacht/i.test(x) ? 'Erdachter Ort' : /künstlerisch/i.test(x) ? 'Zum Teil künstlerische Darstellung' : /gerechnet|simuliert/i.test(x) ? 'Gerechneter Anblick' : '' }; } return sw.t; }
/* ---------- je Bild ---------- */
BO.miss = function (L, dt) { /* wie schnell die Uhr der Erde am Schirm läuft: gemessen, nicht behauptet */ var Z = L.Z; if (M.h == null || Z.heim < M.h || M.bl !== !!Z.bl) { M.h = Z.heim; M.t = 0; M.bl = !!Z.bl; } M.t += dt; if (M.t >= .5) { var r = (Z.heim - M.h) / M.t; M.rate = r > 0 && M.rate > 0 && Math.abs(Math.log(r / M.rate)) < 3 ? Math.sqrt(M.rate * r) : Math.max(0, r); M.h = Z.heim; M.t = 0; } var lj = Z.ljs || 0; M.lj = lj > 0 && M.lj > 0 ? Math.exp(hin(Math.log(M.lj), Math.log(lj), .8, dt)) : lj; };
BO.takt = function (dt, L) {
  if (!da) bau(); masse(); uhr += dt; var Z = L.Z, kl = document.body.classList, rein = kl.contains('rein'), an = !(Z.modus === 'start' || Z.modus === 'wahl' || kl.contains('leer') || (kl.contains('film') && !Z.film) || U.anzeige.offen()), auto = !!L.ziel, w;
  BO.miss(L, dt); if (an !== BO._an) { BO._an = an; da.classList.toggle('aus', !an); } if (!an) return;
  L.nahLoch = Z.heimMal > 1.15 && Z.modus === 'umlauf'; L.stumm = rein;
  if (auto) { L.e0 = Math.min(L.e0, L.d0 * .9); var x = L.x = lagePos(Math.max(L.e0, L.d), L.d0, L.e0); if (S.ab !== L.ab && S.an <= 0) { S.ab = L.ab; S.x = x; S.nop = 0; S.name = null; S.loch = 0; S.be = 0; } if (S.ab === L.ab) { S.d0 = L.d0; S.e0 = L.e0; S.x = Math.max(0, hin(S.x, x, .8, dt)); S.strich = Z.v > 0 ? 1 : 0; } } else if (Z.modus === 'umlauf' && S.ab && !S.loch) S.x = hin(S.x, 1, .5, dt);
  if (L.nahLoch && S.an <= 0) { S.loch = 1; S.tief = 0; S.ab = null; } if (S.loch) S.tief = hin(S.tief, L.nahLoch ? 1 : 0, 1.5, dt);
  S.be = hin(S.be, K.phys.beta(Z.w), .8, dt); var ruht = Z.modus === 'umlauf' ? (S.rt = (S.rt || 0) + dt) : (S.rt = 0), sa = !rein && !Z.bl && (S.loch ? L.nahLoch : auto ? S.ab === L.ab && Z.start > 1 : Z.modus === 'umlauf' && S.ab && ruht < 2);
  S.an = Math.max(0, Math.min(1, S.an + (sa ? dt / 1.2 : -dt / (Z.modus === 'fall' ? 3 : 1)))); saite(L, dt);
  w = BO.worte(L); var fa = Z.modus === 'fall', tk = w.tempo[0] || w.tempo[1] ? 1 : 0, zk = L.ziel ? w.ziel[0] : F.bziel.key, reise = auto && !rein && S.ab === L.ab && Z.start > 1;
  if (fa) { F.fz = (F.fz || 0) + dt; } else F.fz = 0;
  zeig(F.bheimat, 1, w.heim, !rein && !fa && !L.land, dt); zeig(F.buhr, 1, w.uhr, !rein && !fa, dt);
  var art = L.land ? 'land' : fa ? 'fall' : L.nahLoch ? 'loch' : Z.durch && !Z.durch.fertig ? 'durch' : Z.modus === 'umlauf' ? 'ort' : Z.v > 0 ? 'versuch' : 'flug'; if (kl.contains('still')) { L.ortAn = false; L.stillWort = stillWort(L); } if (rein) { w.tempo = ['', /^Time-lapse/.test(w.tempo[2]) ? w.tempo[2] : /^Time-lapse/.test(w.tempo[1]) ? w.tempo[1] : '', '']; if (L.stillWort) w.tempo[1] = [w.tempo[1], L.stillWort].filter(Boolean).join(' · '); tk = !!w.tempo[1]; art = 'rein'; }
  if (!tk && F.btempo.key === art) w.tempo = F.btempo.t.slice(); zeig(F.btempo, art, w.tempo, tk && !(fa && F.fz > 7), dt);
  zeig(F.bab, S.ab, [w.ab || F.bab.t[0]], reise && S.x < .9, dt); zeig(F.bziel, zk, w.ziel || F.bziel.t, reise || (Z.modus === 'umlauf' && ruht < 1.2 && S.ab && !rein && !S.loch), dt);
  ortT(L, dt); nadel(L, dt);
};
/* für Proben: was gerade zu lesen ist */
BO.lies = function () { if (!da) return {}; var o = {}; ['bheimat', 'btempo', 'buhr', 'bab', 'bziel'].forEach(function (k) { if (F[k].op > .5) o[k] = F[k].t.filter(Boolean).join(' | '); }); if (O.an > .5) o.ort = F.ort.innerText.replace(/\n+/g, ' | '); o.saite = +S.x.toFixed(3); o.an = +S.an.toFixed(2); return o; };
})(typeof window !== 'undefined' ? window : globalThis);
