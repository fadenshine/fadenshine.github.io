/* Universum · Bild der seltenen Orte: Lichtbiegung am Loch und Nebel als Raumbilder. Wird von grafik.js gerufen. */
(function (W) {
'use strict';
var U = W.U, K = U.kern, V = K.V, G = U.glsl, B = U.bild, O = U.wunder, WB = U.wunderbild = {}, gl, H, lin, fein, li, neb = {}, NG = 144;
function raum(n, mip, wieder) { var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, t); gl.texStorage3D(gl.TEXTURE_3D, mip, gl.RGBA8, n, n, n); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, mip > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R].forEach(function (w) { gl.texParameteri(gl.TEXTURE_3D, w, wieder ? gl.REPEAT : gl.CLAMP_TO_EDGE); }); return t; }
WB.baue = function (bau) { gl = B.gl; bau('nebelfein', G.voll, G.nebelfein); bau('nebelbau', G.voll, G.nebelbau); bau('nebel', G.kasten, G.nebel); bau('nebelauf', G.voll, G.nebelauf); bau('galkarte', G.voll, G.galkarte); bau('galaxie', G.kasten, G.galaxie); };
WB.start = function () {
  H = B.hilf; lin = H.tex(gl.TEXTURE_2D, O.linse.N, 2, gl.RGBA32F, gl.RGBA, gl.FLOAT, gl.NEAREST, O.linse.T); WB.lin = lin; WB.fb = gl.createFramebuffer(); neb = {}; fein = null; gk = [];
  li = H.tex(gl.TEXTURE_2D, O.LINIEN, 2, gl.RGBA16F, gl.RGBA, gl.FLOAT, gl.LINEAR, O.linien());
};
/* Loch: Tabelle für den heutigen Abstand füllen. l: {r, s, v: Richtung im Raum} */
WB.loch = function (z) { var l = z.loch; if (!l) { z.lochU = null; return; } var w = O.linse.fuelle(l.r, l.s); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, lin); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, O.linse.N, 2, gl.RGBA, gl.FLOAT, O.linse.T); z.lochU = H.inKam(z, l.v).concat(w); };
function scheibe(n, u, t) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, t, 0, n); H.dreieck(); }
function feinbau() { fein = raum(64, 7, true); var u = H.nimm('nebelfein'); gl.bindFramebuffer(gl.FRAMEBUFFER, WB.fb); gl.viewport(0, 0, 64, 64); gl.disable(gl.BLEND); for (var i = 0; i < 64; i++) { gl.uniform1f(u.uZ, (i + .5) / 64); scheibe(i, u, fein); } gl.bindTexture(gl.TEXTURE_3D, fein); gl.generateMipmap(gl.TEXTURE_3D); }
/* welche Nebel zählen gerade, und Raumbilder Schicht für Schicht rechnen */
WB.sammle = function (z) {
  var da = []; O.um(z.ort).forEach(function (e) { if (!e.s.nebel) return; var r = K.weg(z.ort, e.s.ort), d = V.len(r), g = e.s.nebel.R / d; if (g > .009) da.push({ s: e.s, r: r, d: d, g: g }); });
  da.sort(function (a, b) { return b.g - a.g; }); da.length = Math.min(3, da.length);
  /* das Ziel der Reise schon unterwegs vorbereiten */
  if (z.nebelZiel && !da.some(function (e) { return e.s.key === z.nebelZiel.key; })) { var r = K.weg(z.ort, z.nebelZiel.ort), d = V.len(r); da.push({ s: z.nebelZiel, r: r, d: d, g: 0 }); } WB.da = da; var n = z.eilig ? 4 : 2;
  da.forEach(function (e) { var v = neb[e.s.key], N = e.s.nebel; if (!v) { var alle = Object.keys(neb); if (alle.length > 3) { alle.sort(function (a, b) { return neb[a].zu - neb[b].zu; }); gl.deleteTexture(neb[alle[0]].t); delete neb[alle[0]]; } v = neb[e.s.key] = { t: raum(NG, 1, false), f: 0, da: 0 }; } v.zu = B.nr;
    if (v.f < NG && n > 0) { if (!fein) feinbau(); var u = H.nimm('nebelbau'); gl.bindFramebuffer(gl.FRAMEBUFFER, WB.fb); gl.viewport(0, 0, NG, NG); gl.disable(gl.BLEND); gl.uniform1i(u.uTyp, N.typ); gl.uniform3fv(u.uS, N.saat); gl.uniform3fv(u.uK, N.kern); if (u.uZz) gl.uniform4fv(u.uZz, N.z); for (; n > 0 && v.f < NG; n--, v.f++) { gl.uniform1f(u.uZ, (v.f + .5) / NG); scheibe(v.f, u, v.t); } }
    v.da = v.f < NG ? 0 : Math.min(1, v.da + (z.dt || .016) / 2.5); });
};
WB.fertig = function (k) { return neb[k] && neb[k].f >= NG; };
WB.eile = function (z) { for (var i = 0; i < 400; i++) WB.sammle({ ort: z.ort, nebelZiel: z.nebelZiel, eilig: true, dt: 1 }); };
/* Karten der Galaxien: Arme und Staub von oben, Kachel für Kachel gerechnet, die eigene und das Ziel zuerst */
var gk = [], TEILE = 8;
WB.gk = function () { return gk; };
WB.karten = function (z, alles) {
  var frei = K.leere(z.ort).i, folge = [frei, z.galaxieZiel == null ? 1 : z.galaxieZiel, 0, 1, 2, 3, 4], i, n = alles ? 1e9 : 1, u = null;
  for (i = 0; i < folge.length && n > 0; i++) { var g = folge[i], k = gk[g], gr = g < 2 ? 2048 : 1024;
    if (!k) { k = gk[g] = { f: 0, da: 0, t: gl.createTexture() }; gl.bindTexture(gl.TEXTURE_2D, k.t); gl.texStorage2D(gl.TEXTURE_2D, Math.log2(gr) + 1, gl.RGBA8, gr, gr); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
    if (k.f >= TEILE * TEILE) continue; u = H.nimm('galkarte'); gl.bindFramebuffer(gl.FRAMEBUFFER, WB.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, k.t, 0); gl.viewport(0, 0, gr, gr); gl.disable(gl.BLEND); gl.enable(gl.SCISSOR_TEST); B.gestalt(u, K.galaxien[g]);
    for (; n > 0 && k.f < TEILE * TEILE; n--, k.f++) { gl.scissor(k.f % TEILE * gr / TEILE, Math.floor(k.f / TEILE) * gr / TEILE, gr / TEILE, gr / TEILE); H.dreieck(); }
    gl.disable(gl.SCISSOR_TEST); if (k.f >= TEILE * TEILE) { gl.bindTexture(gl.TEXTURE_2D, k.t); gl.generateMipmap(gl.TEXTURE_2D); } }
  gk.forEach(function (k) { if (k.f >= TEILE * TEILE) k.da = alles ? 1 : Math.min(1, k.da + (z.dt || .016) / 1.5); });
};
/* alle Galaxien, die nicht schon im Würfel stehen, fern nach nah */
WB.galaxien = function (z, s0, M) {
  WB.karten(z); var x = Math.max(0, Math.min(1, K.leere(z.ort).d / 45000)), auf = 1 + 3 * x * x * (3 - 2 * x), l = [];
  K.galaxien.forEach(function (g, i) { var k = gk[i], da = k ? k.da * (1 - B.imWuerfel(i)) : 0; if (da > .002) { var r = K.weg(z.ort, g.ort), d = V.len(r); l.push({ g: g, i: i, k: k, r: r, d: d, da: da }); } });
  l.sort(function (a, b) { return b.d - a.d; }); /* das Kartenrechnen hat woandershin gezeichnet: immer zurückstellen */ gl.bindFramebuffer(gl.FRAMEBUFFER, s0.f); gl.viewport(0, 0, s0.w, s0.h); if (!l.length) return; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(H.leer());
  l.forEach(function (e) {
    var R = 60700 * e.g.s, q = z.lochU || e.d < R * 1.02 ? { k: [-1, -1, 1, 1] } : H.kasten(z, V.mal(e.r, 1 / e.d), Math.asin(R / e.d)); if (!q) return; var halb = z.lochU || (q.k[2] - q.k[0]) * (q.k[3] - q.k[1]) > 2.4, st = B.stufen[1], u = H.nimm('galaxie');
    /* füllt sie das Bild, genügt halbe Feinheit: sie ist dort weich */ if (halb) { gl.bindFramebuffer(gl.FRAMEBUFFER, st.f); gl.viewport(0, 0, st.w, st.h); gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
    H.himmelU(u, z); gl.uniform4fv(u.uK, q.k); gl.uniformMatrix3fv(u.uKam, false, M); B.gestalt(u, e.g); gl.uniform3fv(u.uO, K.inGalaxie(e.g, V.mal(e.r, -1))); gl.uniform1f(u.uHell, z.bel * z.belM * B.MILCH); gl.uniform1f(u.uPx, B.px * (halb ? 2 : 1)); gl.uniform1f(u.uDa, e.da); gl.uniform1f(u.uAuf, auf); gl.uniform1f(u.uRuh, Math.min(6000, (z.ljs || 0) * 1.6 / e.g.s));
    H.bind(0, gl.TEXTURE_CUBE_MAP, B.mw[B.mi || 0], u.uA); H.bind(1, gl.TEXTURE_CUBE_MAP, B.mw[B.mmix > 0 ? B.mneu : B.mi || 0], u.uB); gl.uniform1f(u.uMix, B.mmix > 0 ? B.mmix : 0); H.bind(2, gl.TEXTURE_2D, e.k.t, u.uKarte); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (halb) { gl.bindFramebuffer(gl.FRAMEBUFFER, s0.f); gl.viewport(0, 0, s0.w, s0.h); gl.enable(gl.BLEND); u = H.nimm('nebelauf'); H.bind(0, gl.TEXTURE_2D, st.t, u.uT); gl.uniform2f(u.uP, 1 / st.w, 1 / st.h); H.dreieck(); gl.bindVertexArray(H.leer()); }
  });
};
/* junge Sterne im Nebel */
WB.punkte = function (z, punkt) { (WB.da || []).forEach(function (e) { var v = neb[e.s.key]; if (!v || !v.da || e.g < .02) return; e.s.nebel.haufen.forEach(function (h) { var r = V.add(e.r, h.v); punkt(r, Math.max(1e-4, V.len(r)), h.T, h.L * v.da); }); }); };
WB.zeichne = function (z, s0, M) {
  var da = (WB.da || []).filter(function (e) { return neb[e.s.key] && neb[e.s.key].da > 0 && e.g > .009; }).sort(function (a, b) { return b.d - a.d; });
  da.forEach(function (e) {
    var N = e.s.nebel, v = neb[e.s.key], q = z.lochU || e.d < N.R * 1.02 ? { k: [-1, -1, 1, 1] } : H.kasten(z, V.mal(e.r, 1 / e.d), Math.asin(N.R / e.d)); if (!q) return;
    var st = B.stufen[1], u = H.nimm('nebel'); gl.bindFramebuffer(gl.FRAMEBUFFER, st.f); gl.viewport(0, 0, st.w, st.h); gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); H.himmelU(u, z); gl.uniform4fv(u.uK, q.k); gl.uniformMatrix3fv(u.uKam, false, M);
    var A = [N.quer, N.achse, N.oben], o = V.mal(e.r, -1 / N.R); gl.uniformMatrix3fv(u.uN, false, [A[0][0], A[1][0], A[2][0], A[0][1], A[1][1], A[2][1], A[0][2], A[1][2], A[2][2]]); gl.uniform3fv(u.uO, A.map(function (a) { return V.dot(a, o); }));
    gl.uniform1f(u.uT, N.T); gl.uniform1i(u.uTyp, N.typ); gl.uniform1f(u.uHell, WB.HELL[N.typ] * z.bel * v.da * Math.min(1, (e.g - .009) / .02)); gl.uniform1f(u.uDicht, WB.DICHT[N.typ] * v.da * Math.min(1, (e.g - .009) / .02)); gl.uniform1f(u.uPx, B.px * 2);
    H.bind(0, gl.TEXTURE_3D, v.t, u.uV); H.bind(1, gl.TEXTURE_3D, fein, u.uF); H.bind(2, gl.TEXTURE_2D, li, u.uLi); gl.bindVertexArray(H.leer()); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, s0.f); gl.viewport(0, 0, s0.w, s0.h); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); u = H.nimm('nebelauf'); H.bind(0, gl.TEXTURE_2D, st.t, u.uT); gl.uniform2f(u.uP, 1 / st.w, 1 / st.h); H.dreieck();
  });
  gl.enable(gl.BLEND);
};
WB.HELL = [.85, .75, 1.25]; WB.DICHT = [8.5, 7, 9];
})(window);
