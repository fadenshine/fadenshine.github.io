/* Universum · Niedergehen: vom All durch die Luft bis knapp über den Boden, dort fliegen und stehen, und zurück.
   Alles steht im Ankersystem: ein fester Punkt der Welt, x und z flach, y nach oben, in km. So bleibt es bis auf den Meter genau.
   Der Boden besteht aus ineinander liegenden Karten; jede ist doppelt so grob und doppelt so weit wie die vorige. */
(function (W) {
'use strict';
var U = W.U, K = U.kern, V = K.V, Q = K.Q, Y = U.systeme, B = U.bild, G = U.glsl, L = U.landglsl, N = U.landung = {}, gl, H, C = null;
var TEILE = 2, MO = 512, RAND = 24, TX0 = .00025, kachel, wuerfel, tafel, makro, gitter, lotT, wolk = null, msaa = null, anis;
N.C = function () { return C; };
function sm(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
function mix(a, b, t) { return a + (b - a) * t; }
/* ---------- Übersetzen, nebenher ---------- */
var pr = {}, wartet = [], immer = false;
function bau(n, v, f) { if (pr[n]) return; var p = gl.createProgram(), a = [gl.VERTEX_SHADER, gl.FRAGMENT_SHADER].map(function (t, i) { var s = gl.createShader(t); gl.shaderSource(s, i ? f : v); gl.compileShader(s); gl.attachShader(p, s); return s; }); gl.linkProgram(p); pr[n] = { p: p, s: a, da: false }; wartet.push(n); }
function hol() { var par = N.par; while (wartet.length) { var n = wartet[0], o = pr[n]; if (par && !gl.getProgramParameter(o.p, par.COMPLETION_STATUS_KHR)) return; wartet.shift(); if (!gl.getProgramParameter(o.p, gl.LINK_STATUS)) { if (gl.isContextLost()) return; N.kaputt = true; throw new Error('Landing ' + n + ': ' + o.s.map(function (s) { return gl.getShaderInfoLog(s) || ''; }).join('\n').slice(0, 1500) + gl.getProgramInfoLog(o.p)); } var z = gl.getProgramParameter(o.p, gl.ACTIVE_UNIFORMS); o.u = {}; for (var i = 0; i < z; i++) { var u = gl.getActiveUniform(o.p, i); o.u[u.name.replace('[0]', '')] = [gl.getUniformLocation(o.p, u.name), u.type, u.size]; } o.da = true; if (!par) return; } }
/* Werte nach ihrer Art setzen; was der Schattierer nicht kennt, fällt weg */
function setz(o, w) { for (var k in w) { var u = o.u[k]; if (!u) continue; var l = u[0], x = w[k]; switch (u[1]) { case gl.FLOAT: if (x.length) gl.uniform1fv(l, x); else gl.uniform1f(l, x); break; case gl.INT: gl.uniform1i(l, x); break; case gl.FLOAT_VEC2: gl.uniform2fv(l, x); break; case gl.FLOAT_VEC3: gl.uniform3fv(l, x); break; case gl.FLOAT_VEC4: gl.uniform4fv(l, x); break; case gl.INT_VEC3: gl.uniform3iv(l, x); break; case gl.FLOAT_MAT3: gl.uniformMatrix3fv(l, false, x); break; } } }
function nimm(n) { var o = pr[n]; gl.useProgram(o.p); return o; }
function tx(o, liste) { var e = 0; liste.forEach(function (t) { if (!o.u[t[0]]) return; gl.activeTexture(gl.TEXTURE0 + e); gl.bindTexture(t[1], t[2]); gl.uniform1i(o.u[t[0]][0], e++); }); }
function neu(w, innen, mip, wieder, fein) { var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, mip ? Math.floor(Math.log2(w)) + 1 : 1, innen, w, w); stell(gl.TEXTURE_2D, mip, wieder, fein); return t; }
function stell(z, mip, wieder, fein) { gl.texParameteri(z, gl.TEXTURE_MIN_FILTER, fein === false ? gl.NEAREST : mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(z, gl.TEXTURE_MAG_FILTER, fein === false ? gl.NEAREST : gl.LINEAR); [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (a) { gl.texParameteri(z, a, wieder ? gl.REPEAT : gl.CLAMP_TO_EDGE); }); if (z === gl.TEXTURE_3D) gl.texParameteri(z, gl.TEXTURE_WRAP_R, gl.REPEAT); if (mip && anis && z !== gl.TEXTURE_3D) gl.texParameterf(z, anis.TEXTURE_MAX_ANISOTROPY_EXT, 8); }
function rahmen(l) { var f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); l.forEach(function (t, i) { if (t.length) gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, t[0], 0, t[1]); else gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0); }); gl.drawBuffers(l.map(function (_, i) { return gl.COLOR_ATTACHMENT0 + i; })); return f; }
function ziel(f, w, h) { gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, w, h || w); }

/* ---------- Bereitstellen ---------- */
var LEBT = { 0: 1, 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1, 8: 1 };
N.riese = function (p) { return p.art === 4 || p.art === 7; };
/* in der Nähe einer Welt: still alles übersetzen, was das Landen braucht. true, wenn es losgehen kann */
N.bereit = function (p) {
  if (N.kaputt || !LEBT[p.art] || p.R < 200) return false; if (!gl) { gl = B.gl; H = B.hilf; anis = gl.getExtension('EXT_texture_filter_anisotropic'); N.par = gl.getExtension('KHR_parallel_shader_compile'); }
  if (!immer) { immer = true; bau('makro', G.voll, L.makro()); bau('licht', G.voll, L.licht); bau('tafel', G.voll, L.tafel); bau('luft', L.luftV, L.luft); bau('boden', L.bodenV, L.boden); bau('kachel', G.voll, L.kachel); bau('wuerfel', G.voll, L.wuerfel); bau('wolken', G.voll, L.wolken.replace('${N}', '44')); bau('lege', L.legV, L.lege); bau('lot', G.voll, L.lot); }
  if (!N.riese(p)) bau('land' + p.art, G.voll, L.land(p.art));
  if (wartet.length) { hol(); return false; }
  if (!kachel) { fest(); return false; } return true;
};
function fest() { /* Dinge, die für alle Welten gleich sind */
  gl.disable(gl.BLEND); kachel = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, kachel); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 10, gl.RGBA8, 512, 512, 4); stell(gl.TEXTURE_2D_ARRAY, true, true); var o = nimm('kachel'), i;
  for (i = 0; i < 4; i++) { ziel(rahmen([[kachel, i]]), 512); setz(o, { uSch: i }); H.dreieck(); } gl.bindTexture(gl.TEXTURE_2D_ARRAY, kachel); gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
  var n = 96; wuerfel = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, wuerfel); gl.texStorage3D(gl.TEXTURE_3D, 7, gl.RGBA8, n, n, n); stell(gl.TEXTURE_3D, true, true); o = nimm('wuerfel'); var f = gl.createFramebuffer(); ziel(f, n); for (i = 0; i < n; i++) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, wuerfel, 0, i); setz(o, { uSchicht: (i + .5) / n }); H.dreieck(); } gl.bindTexture(gl.TEXTURE_3D, wuerfel); gl.generateMipmap(gl.TEXTURE_3D); gl.deleteFramebuffer(f);
  tafel = { w: 96, h: 256 }; tafel.t = H.tex(gl.TEXTURE_2D, tafel.w, tafel.h, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, gl.LINEAR); tafel.f = rahmen([tafel.t]);
  makro = {}; ['a', 'b', 'h'].forEach(function (k) { var t = makro[k] = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, k === 'h' ? gl.R32F : gl.RGBA8, 512, 512, 4); stell(gl.TEXTURE_2D_ARRAY, false, false, k !== 'h'); }); makro.f = [0, 1, 2, 3].map(function (i) { return rahmen([[makro.a, i], [makro.b, i], [makro.h, i]]); });
  lotT = { w: 48, h: 8 }; lotT.t = H.tex(gl.TEXTURE_2D, 48, 8, gl.RGBA32F, gl.RGBA, gl.FLOAT, gl.NEAREST); lotT.f = rahmen([lotT.t]); lotT.pb = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, lotT.pb); gl.bufferData(gl.PIXEL_PACK_BUFFER, 48 * 8 * 16, gl.STREAM_READ); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); lotT.d = new Float32Array(48 * 8 * 4);
  /* ein Stück Netz mit 32 mal 32 Maschen, wird 64 mal je Stufe gelegt */
  var g = [], e = [], x, y; for (y = 0; y <= 32; y++) for (x = 0; x <= 32; x++) g.push(x, y); for (y = 0; y < 32; y++) for (x = 0; x < 32; x++) { var a = y * 33 + x; if ((x + y) & 1) e.push(a, a + 33, a + 1, a + 1, a + 33, a + 34); else e.push(a, a + 33, a + 34, a, a + 34, a + 1); }
  gitter = { n: e.length, va: gl.createVertexArray(), ib: gl.createBuffer(), d: new Float32Array(128) }; gl.bindVertexArray(gitter.va); var vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, gitter.ib); gl.bufferData(gl.ARRAY_BUFFER, 16 * 512, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(1, 1); var eb = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, eb); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(e), gl.STATIC_DRAW); gl.bindVertexArray(null);
}

/* ---------- Rechnen auf der Kugel ---------- */
function achsen(sys, p, t) { return Y.lage(sys, p, t, V.norm(V.mal(p.pos, -1))); }
function inKo(ax, v) { return [V.dot(ax[0], v), V.dot(ax[1], v), V.dot(ax[2], v)]; }
function ausKo(ax, v) { return V.add(V.add(V.mal(ax[0], v[0]), V.mal(ax[1], v[1])), V.mal(ax[2], v[2])); }
/* Karte (x,z,Höhe) -> Ort im Ankersystem; und die Achsen am Ort */
function ort3(R, m) { var r = Math.hypot(m[0], m[1]), th = r / R, sn = th < 1e-6 ? 1 : Math.sin(th) / th, sh = Math.sin(th / 2), q = [m[0] * sn, -2 * R * sh * sh, m[1] * sn], o = V.norm([q[0], q[1] + R, q[2]]); return { q: V.add(q, V.mal(o, m[2])), o: o }; }
function karte(R, q) { var y = q[1] + R, h = Math.hypot(q[0], q[2]), th = Math.atan2(h, y), k = h < 1e-9 ? 1 : th * R / h; return [q[0] * k, q[2] * k, Math.hypot(h, y) - R]; }
function flachT(o) { var a = V.norm([1 - o[0] * o[0], -o[1] * o[0], -o[2] * o[0]]), b = V.norm([-o[0] * o[2], -o[1] * o[2], 1 - o[2] * o[2]]); return [a, b]; }

/* ---------- Wo es schön ist ---------- */
function platz(sys, p, schiff, sonne, v) { /* alles im Körperraum; schiff und sonne als Richtungen */
  var n = 32, stufe = Math.round(Math.log2(v.gr / n)), a = new Uint8Array(n * n * 4), b = new Uint8Array(n * n * 4), f = gl.createFramebuffer(), bw = -99, bd = schiff, ax = achsen(sys, p, 0), eltern = null; gl.bindFramebuffer(gl.FRAMEBUFFER, f);
  if (p.mond) eltern = V.norm(inKo(N.axJ, V.sub(p.von.pos, p.pos)));
  var r = K.zufall(K.hash.apply(null, [77].concat(p.key.split(/[.:me]/).map(function (x) { return +x || 0; }))));
  for (var k = 0; k < 6; k++) { gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + k, v.a, stufe); gl.readPixels(0, 0, n, n, gl.RGBA, gl.UNSIGNED_BYTE, a); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + k, v.b, stufe); gl.readPixels(0, 0, n, n, gl.RGBA, gl.UNSIGNED_BYTE, b);
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) { var zu = r(), s = (x + .5) / n * 2 - 1, t = (y + .5) / n * 2 - 1, d = V.norm([[1, -t, -s], [-1, -t, s], [s, 1, t], [s, -1, -t], [s, -t, 1], [-s, -t, -1]][k]), c = V.dot(d, schiff); if (c < (eltern ? .02 : .25)) continue; var i = (y * n + x) * 4, was = a[i + 3] / 255, h = (a[i] + a[i + 1] + a[i + 2]) / 765, so = Math.asin(Math.max(-1, Math.min(1, V.dot(d, sonne)))), w = Math.min(c, .7) * 1.5 + zu * .25;
      if (V.dot(schiff, sonne) > -.35) { w += (eltern ? 1.4 : 1.9) * Math.exp(-Math.pow((so - .25) / .13, 2)); if (so < .1) w -= 3; }
      if (p.art === 2 || p.art === 8) { w += 1.7 * (1 - Math.abs(was - .42) / .58) - (h > .82 ? .9 : 0) - b[i + 2] / 255 * .5; w -= (p.art === 8 ? 2.6 : .8) * sm(p.art === 8 ? .5 : .7, .9, Math.abs(d[1])); } else if (p.art === 5) w += 1.1 * Math.min(1, b[i + 3] / 90); else w += .8 * Math.min(1, Math.hypot(b[i] / 255 - .5, b[i + 1] / 255 - .5) * 4);
      if (eltern) { var e = Math.asin(V.dot(d, eltern)); w += 2.3 * Math.exp(-Math.pow((e - .30) / .15, 2)); } if (p.ring) { var br = Math.abs(d[1]); w += 1.1 * sm(.12, .35, br) * sm(.85, .6, br); if (d[1] * sonne[1] < 0) w -= .5; }
      if (w > bw) { bw = w; bd = d; platz.h = h; } } }
  gl.deleteFramebuffer(f); return bd;
}
/* ---------- Beginn ---------- */
/* o: {sys,p,t,rel (Mitte der Welt vom Schiff aus, km), q (Lage), winkel (Wolken)} */
N.beginne = function (o) {
  var p = o.p, v = B.vorrat[p.key]; if (!v || !v.fertig || !N.bereit(p)) return null;
  var ax = N.axJ = achsen(o.sys, p, o.t), fl = p.flach || 0, k = 1 - fl, sb = V.norm(inKo(ax, V.mal(o.rel, -1))), so = V.norm(inKo(ax, V.mal(p.pos, -1))), d = platz(o.sys, p, V.norm([sb[0], sb[1] / k, sb[2]]), so, v);
  verankere(o, d, ax); var S = C; S.weiss = platz.h || 0; S.karte0 = karte(S.R, S.inA(V.mal(o.rel, -1))); S.m = S.karte0.slice(); S.phase = 'runter'; S.t = 0; S.q0 = o.q.slice(); S.h0 = S.hoehe = S.m[2]; S.lh = Math.log(S.h0); S.rate = 0; S.yaw = 0; S.pitch = 0; S.roll = 0; S.v = 0; S.vz = .16; S.grund = null; S.frei = .1; S.f = 0; S.standT = 0; S.nr = 0; return S;
};
/* unter dichtem Dunst: Seen nur, wo es für Wasser oder flüssiges Gas nicht zu heiß ist; sonst erstarrte Lava */
function fluessig(p) { var g = Y.waerme(p); return p.T < 125 || (g > 2 && g < 150); }
function verankere(o, d, ax) {
  var p = o.p, k = 1 - (p.flach || 0), oben = V.norm([d[0], d[1] / k, d[2]]), xa = V.norm(V.kreuz([.0001, 1, .0002], oben)), za = V.kreuz(xa, oben), fuss = [d[0] * p.R, d[1] * k * p.R, d[2] * p.R], S = { p: p, sys: o.sys, R: p.R, d: d, A: [xa, oben, za], fuss: fuss, winkel: o.winkel || 0 };
  /* Schiff -> Anker und zurück; rel und Ergebnis relativ zur Weltmitte, in unseren Koordinaten */
  S.inA = function (v) { var b = V.sub(inKo(S.ax, v), fuss); return [V.dot(b, xa), V.dot(b, oben), V.dot(b, za)]; };
  S.ausA = function (v) { return ausKo(S.ax, V.add(V.add(V.mal(xa, v[0]), V.mal(oben, v[1])), V.mal(za, v[2]))); };
  S.mitte = function (q) { return ausKo(S.ax, V.add(fuss, V.add(V.add(V.mal(xa, q[0]), V.mal(oben, q[1])), V.mal(za, q[2])))); };
  S.richt = function (v) { var b = inKo(S.ax, v); return [V.dot(b, xa), V.dot(b, oben), V.dot(b, za)]; };
  S.ax = ax; C = S; S.riese = N.riese(p); S.see = p.art === 2 || p.art === 8 || (p.art === 6 && fluessig(p)); S.luftAn = Math.max(p.luft.t[0], p.luft.t[1], p.luft.t[2]) > .0005; S.wolken = S.riese ? 0 : p.wolken > .01 ? (p.art === 1 ? .7 : 1) : 0;
  S.unten = p.art === 1 ? 7 : 5.2; S.dick = p.art === 1 ? 1.2 : 2.6; S.mak = 0; S.ber = [.96, .24, .05]; S.fertig = false; S.st = N.karten = N.karten || []; S.st.forEach(function (s) { s.mi = null; s.von = null; s.licht = null; });
  raster(S); return S;
}
/* Gitterlagen des Rauschens, überall auf der Welt dieselben */
function raster(S) {
  var p = S.p, i, k, r = K.zufall(K.hash(913, Math.round(p.saat[0] * 1e4) | 0, Math.round(p.saat[1] * 1e4) | 0)), gi = new Int32Array(54), gf = new Float32Array(54), gr = new Float32Array(162);
  for (k = 0; k < 18; k++) { var a = V.norm([r.glocke(), r.glocke(), r.glocke() + .01]), w = r() * 6.283, lam = 64 / Math.pow(2, k), v = [r() * 40, r() * 40, r() * 40]; var sp = S.A.map(function (x) { return V.dreh(x, a, w); }), o = V.dreh(S.fuss, a, w); for (i = 0; i < 3; i++) { var y = o[i] / lam + v[i], g = Math.floor(y); gi[k * 3 + i] = g; gf[k * 3 + i] = y - g; for (var j = 0; j < 3; j++) gr[k * 9 + j * 3 + i] = sp[j][i]; } }
  S.gi = gi; S.gf = gf; S.gr = gr; var wi = V.norm(V.kreuz(S.d, V.norm([p.z[4] - .5, p.z[5] + .2, p.z[6] - .5]))); S.wi = [V.dot(wi, S.A[0]), V.dot(wi, S.A[1]), V.dot(wi, S.A[2])]; S.wp = [2.3, .52, .071, .034].map(function (l) { var x = V.dot(S.fuss, wi) / l; return x - Math.floor(x); });
  var kalt = p.art === 8 ? 4.2 - 6.5 * sm(.55, .95, Math.abs(S.d[1])) : p.art === 2 ? 3.4 - 5.5 * p.eis - 1.6 * sm(.4, .9, Math.abs(S.d[1])) * (p.eis > .05 ? 1 : 0) : 9; S.kalt = kalt;
}
function stoff(p) { return { uF0: p.f[0], uF1: p.f[1], uF2: p.f[2], uF3: p.f[3], uZ0: p.z.slice(0, 4), uZ1: p.z.slice(4, 8), uEis: p.eis, uIo: p.io ? 1 : 0 }; }
function backeMakro(S) { if (!S.mak) { S.karten = S.p.karte && U.karten && U.karten.voll(S.p.karte) || null; } var i = S.mak++, p = S.p, o = nimm('makro'), k = 1 - (p.flach || 0), a = S.d, u = S.A[0], v = S.A[2], b = i < 3 ? S.ber[i] : .42; if (k < 1) { v = V.norm(V.kreuz(u, a)); } if (i === 3) { var c = Math.cos(S.winkel), s = Math.sin(S.winkel), R = function (x) { return [c * x[0] + s * x[2], x[1], -s * x[0] + c * x[2]]; }; a = R(a); u = R(u); v = R(v); }
  gl.disable(gl.BLEND); ziel(makro.f[i], 512); setz(o, stoff(p)); setz(o, { uFl: 0, uArt: p.art, uSaat: p.saat, uMeer: p.meer, uAuge: p.auge, uWolken: p.wolken, uEps: b / 256, uPa: a, uPu: u, uPv: v, uPw: b, uNurWolke: i === 3 ? 1 : 0 }); var ks = S.karten; setz(o, { uEcht: ks ? (p.art === 8 ? 1 : 2) : 0 }); tx(o, [['uKarte', gl.TEXTURE_2D, ks ? ks.farbe : B.karte || B.dum2], ['uKh', gl.TEXTURE_2D, ks ? ks.hoehe : B.dum2], ['uKl', gl.TEXTURE_2D, ks && ks.licht || B.dum2], ['uKw', gl.TEXTURE_2D, ks && ks.wolken || B.dum2]]); H.dreieck(); }
function landU(S, o, mi, t) { setz(o, stoff(S.p)); setz(o, { uEcht: S.karten ? (S.p.art === 8 ? 1 : 2) : 0 }); setz(o, { uMi: mi, uTx: t, uR: S.R, uGi: S.gi, uGf: S.gf, uGr: S.gr, uPv: [0, 0, 0, 0, 0, 0, 0, 0, 0], uPx: [1, 0, 0, 1, 0, 0, 1, 0, 0], uPz: [0, 0, 1, 0, 0, 1, 0, 0, 1], uPw: S.ber.map(function (x) { return x * S.R; }), uKalt: S.kalt, uSeen: S.see ? 1 : 0, uWi: S.wi, uWp: S.wp }); tx(o, [['uMA', gl.TEXTURE_2D_ARRAY, makro.a], ['uMB', gl.TEXTURE_2D_ARRAY, makro.b], ['uMH', gl.TEXTURE_2D_ARRAY, makro.h]]); }
/* den Blick suchen: tief liegender Punkt, davor Berge oder Küste, das Licht von der Seite, die große Welt im Bild */
function blickwahl(S) {
  var n = 128, a, i, x, y; if (S.riese) { S.ende = [0, 0]; S.gier = himmelsziel(S, 0); return; } if (!N.vt) { N.vt = H.tex(gl.TEXTURE_2D, n, n, gl.R32F, gl.RED, gl.FLOAT, gl.NEAREST); N.vc = H.tex(gl.TEXTURE_2D, n, n, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.NEAREST); N.vf = rahmen([N.vt, N.vc]); }
  /* erst weit umsehen: wo treffen sich Land und Wasser, wo stehen Berge */
  var c0 = [0, 0], T = Math.min(.9, .001 * S.R), d = N.vd = N.vd || new Float32Array(n * n * 4), sch = T * 4, bw = -99, u, w; if (S.bw !== 3) { if (!S.bw) { S.bw = 1; holeKarte([0, 0], T); return; } if (S.bw === 1) { if (!karteDa(d)) return;
  for (y = 34; y < 94; y++) for (x = 34; x < 94; x++) { var lo = 99, hi = -99, na = 0; for (u = -3; u <= 3; u++) for (w = -3; w <= 3; w++) { var z = d[((y + w) * n + x + u) * 4]; if (S.see && z < 0) { na++; z = 0; } lo = Math.min(lo, z); hi = Math.max(hi, z); } var g = Math.min(1.6, hi - lo) + (S.see ? 1.8 * (1 - Math.abs(na / 49 - .45) / .55) : 0) - Math.hypot(x - 63.5, y - 63.5) * .008; if (g > bw) { bw = g; c0 = [(x - 63.5) * sch, (y - 63.5) * sch]; } }
  S.c0 = c0; S.bw = 2; holeKarte(c0, .15); return; } if (!karteDa(d)) return; S.bw = 3; }
  function holeKarte(c, T) { gl.disable(gl.BLEND); ziel(N.vf, n); landU(S, nimm('land' + S.p.art), c, T); H.dreieck(); if (N.vp) gl.deleteBuffer(N.vp); N.vp = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, N.vp); gl.bufferData(gl.PIXEL_PACK_BUFFER, n * n * 16, gl.STREAM_READ); gl.readPixels(0, 0, n, n, gl.RGBA, gl.FLOAT, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); if (N.vz) gl.deleteSync(N.vz); N.vz = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); S.bn = 0; gl.flush(); }
  function karteDa(d) { var r = gl.clientWaitSync(N.vz, 0, 0); if (r !== gl.ALREADY_SIGNALED && r !== gl.CONDITION_SATISFIED && ++S.bn < 1500) return false; gl.bindBuffer(gl.PIXEL_PACK_BUFFER, N.vp); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, d); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); return true; }
  c0 = S.c0; S.ende = [0, 0]; S.gier = S.hellA || 0; T = .15; sch = T * 512 / n; bw = -99;
  function h(px, pz) { var u = Math.round(px / sch + 63.5), w = Math.round(pz / sch + 63.5); if (u < 0 || w < 0 || u > 127 || w > 127) return null; var z = d[(w * n + u) * 4]; return S.see ? Math.max(z, 0) : z; }
  for (y = -8; y <= 8; y++) for (x = -8; x <= 8; x++) { var px = x * 2.2, pz = y * 2.2; g = h(px, pz); var so = S.sonne, sl = Math.max(.02, Math.hypot(so[0], so[2])), sch0 = 0; for (var q = .5; q < 16; q *= 1.5) { var z1 = h(px + so[0] / sl * q, pz + so[2] / sl * q); if (z1 != null) sch0 = Math.max(sch0, (z1 - g) / q - so[1] / sl); } var roh = d[(Math.round(pz / sch + 63.5) * n + Math.round(px / sch + 63.5)) * 4]; for (i = 0; i < 24; i++) { var w = i * .2618, c = Math.cos(w), s = Math.sin(w), auf = 0, nah = -9, wasser = 0, zl = 0; for (var r = .6; r < 17; r *= 1.22) { var e = h(px + c * r, pz + s * r); if (e == null) break; var el = (e - g - .08) / r; if (r < 2.5) nah = Math.max(nah, el); else auf = Math.max(auf, el); if (S.see && e <= 0) wasser++; zl++; }
      var we = Math.min(auf, .32) * 4.5 - Math.max(0, nah - .02) * 7 - Math.max(0, g) * .22 + himmelsziel(S, 1, w) - (sch0 > 0 && so[1] > 0 ? 1.1 : 0); if (S.see) we += .9 * (1 - Math.abs(wasser / Math.max(1, zl) - .4) / .6) - (roh < -.02 ? .4 : 0); if (we > bw) { bw = we; S.gier = w; S.ende = [px + c0[0], pz + c0[1]]; } } }
}
/* zum Hinstellen: in der Nähe ein ebener Fleck mit freiem Blick, lieber am Strand als im Dickicht */
function standplatz(S) {
  if (S.riese || !N.vf) return null; var n = 128, T = .0015, sch = T * 4, d = new Float32Array(n * n * 4), v = S.v * .75, fx = Math.cos(S.yaw), fz = Math.sin(S.yaw), c = [S.m[0] + fx * (v + .05), S.m[1] + fz * (v + .08)], b = null, so = S.sonne, sl = Math.max(.02, Math.hypot(so[0], so[2])), hm = 0, bw = -99, x, y, i; gl.disable(gl.BLEND); ziel(N.vf, n); landU(S, nimm('land' + S.p.art), c, T); H.dreieck(); gl.readPixels(0, 0, n, n, gl.RGBA, gl.FLOAT, d);
  function h(x, y) { x = Math.round(x); y = Math.round(y); var z = d[(Math.max(0, Math.min(127, y)) * n + Math.max(0, Math.min(127, x))) * 4]; return S.see ? Math.max(0, z) : z; }
  hm = h(63.5, 63.5); for (y = 12; y < 116; y += 2) for (x = 12; x < 116; x += 2) { var z = h(x, y), g = 0, auf = 0; for (i = 0; i < 8; i++) { var a = i * .7854; g = Math.max(g, Math.abs(h(x + 2.5 * Math.cos(a), y + 2.5 * Math.sin(a)) - z) / (2.5 * sch), .8 * Math.abs(h(x + 1.2 * Math.cos(a), y + 1.2 * Math.sin(a)) - z) / (1.2 * sch), Math.abs(h(x + 6 * Math.cos(a), y + 6 * Math.sin(a)) - z) / (6 * sch)); } var zu = 0; if (so[1] > 0) for (i = 1.5; i < 60; i *= 1.35) if (h(x + so[0] / sl * i, y + so[2] / sl * i) - z > (so[1] / sl) * i * sch + .001) zu = 1;
    for (i = 3; i < 40; i *= 1.3) for (var k = -1; k < 2; k++) auf = Math.max(auf, (h(x + i * (fx - k * .35 * fz), y + i * (fz + k * .35 * fx)) - z - .002) / (i * sch));
    var roh = d[(y * n + x) * 4], w = -Math.min(2, g) * 3 - Math.max(0, auf - .03) * 3 - Math.hypot(x - 63.5, y - 63.5) * .006 - zu * 1.6; if (S.see) w += roh < 0 ? -1.4 : roh < .010 ? .9 : 0; else w += Math.max(-1, Math.min(1, (z - hm) * 7)); if (w > bw) { bw = w; b = [c[0] + (x - 63.5) * sch, c[1] + (y - 63.5) * sch]; } }
  return b;
}
/* Güte einer Blickrichtung (Winkel in der Karte); ohne Winkel: die beste */
function himmelsziel(S, einzeln, w) {
  function guete(w) { var x = 0, d = [Math.cos(w), 0, Math.sin(w)], so = S.sonne, c = (d[0] * so[0] + d[2] * so[2]) / Math.max(.05, Math.hypot(so[0], so[2])); x += .75 * Math.exp(-Math.pow((c - (S.luftAn ? .78 : -.25)) / .34, 2)) - (c > .95 ? .2 : 0); S.himmel.forEach(function (k) { var e = Math.asin(k.n[1]); if (e < -.05 || e > .75 || k.a < .015) return; var cc = (d[0] * k.n[0] + d[2] * k.n[2]) / Math.max(.05, Math.hypot(k.n[0], k.n[2])); x += Math.min(1.5, .35 + k.a * 5) * sm(.6, .93, cc); }); if (S.p.ring) { var pol = S.pol, a = -(d[0] * pol[0] + d[2] * pol[2]) * (pol[1] > 0 ? 1 : -1) / Math.max(.05, Math.hypot(pol[0], pol[2])); x += .9 * sm(.2, .85, a); } return x; }
  if (einzeln) return guete(w); var b = 0, bw = -99; for (var i = 0; i < 48; i++) { var g = guete(i * .1309); if (g > bw) { bw = g; b = i * .1309; } } return b;
}

/* ---------- Himmel um den Ort herum, je Bild ---------- */
function umwelt(S, t) {
  var p = S.p; S.ax = achsen(S.sys, p, t); S.sonne = S.richt(V.norm(V.mal(p.pos, -1))); S.pol = S.richt(S.ax[1]); S.himmel = []; var z = S.mitte(S.o3 ? S.o3.q : [0, 0, 0]), l2 = null, lw = 0; S.finster = 1;
  S.sys.koerper.forEach(function (k) { if (k === p) return; var r = V.sub(V.sub(k.pos, p.pos), z), d = V.len(r); if (d > k.R * 400) return; var n = V.mal(r, 1 / d), a = Math.asin(Math.min(1, k.R / d)), ph = .5 + .5 * V.dot(n, V.norm(k.pos)), e = { p: k, n: S.richt(n), a: a, ph: ph }; S.himmel.push(e); var w = Math.sin(a) * Math.sin(a) * ph; if (w > lw) { lw = w; l2 = e; }
    var ab = Math.acos(Math.max(-1, Math.min(1, V.dot(e.n, S.sonne)))), sw = S.sys.d.R / V.len(p.pos); S.finster *= sm(a - sw, a + sw, ab); });
  S.l2r = l2 ? l2.n : [0, 1, 0]; S.l2f = l2 ? l2.p.f[1].map(function (x) { return x * lw * 1.7; }) : [0, 0, 0];
}

/* ---------- Fliegen ---------- */
/* e: {gier, nick, gas, steh, hoch, film} */
N.schritt = function (dt, t, e) {
  var S = C; if (!S) return; S.t += dt; S.nr++; umwelt(S, t); var R = S.R, m = S.m, x, hoehe0 = m[2];
  if (S.mak >= 4 && !S.ende) blickwahl(S);
  if (S.phase === 'runter') {
    var ziel0 = S.riese ? 19 : .55, h = Math.exp(S.lh), soll = mix(.27, .58, sm(3, 60, h)) * sm(0, 2.6, S.t); soll *= 1 - .45 * sm(.02 * R, .045 * R, h) * sm(.13 * R, .09 * R, h); if (!S.ende) soll *= sm(.35 * R, .9 * R, h); else if (h < 60 && !S.riese && S.grund == null) soll *= sm(12, 40, h); S.rate += (soll - S.rate) * Math.min(1, dt * 1.6);
    S.lh -= S.rate * dt; h = Math.exp(S.lh); var u = h / S.h0, E = S.ende || [0, 0], g = S.gier || 0, D = [Math.cos(g), Math.sin(g)], s = Math.min(3.4 * h, .30 * R), e0 = [E[0] - D[0] * Math.min(3.4 * S.h0, .30 * R), E[1] - D[1] * Math.min(3.4 * S.h0, .30 * R)], w = Math.pow(u, .9);
    S.wegE = S.wegE || 0; S.wegE += ((S.ende ? 1 : 0) - S.wegE) * Math.min(1, dt * .9); var px = (E[0] - D[0] * s) * S.wegE, pz = (E[1] - D[1] * s) * S.wegE; var alt = [m[0], m[1]]; m[0] = px + (S.karte0[0] - e0[0] * S.wegE) * w; m[1] = pz + (S.karte0[1] - e0[1] * S.wegE) * w; m[2] = h + (S.grund != null ? Math.max(S.grund, 0) * sm(25, 3, h) : 0);
    var tief = Math.acos(1 / (1 + Math.max(0, m[2]) / R)), gz = g, fw = [m[0] - alt[0], m[1] - alt[1]]; S.v = Math.hypot(fw[0], fw[1]) / Math.max(dt, 1e-3); S.yaw = gz; S.pitch = -tief - mix(.10, .20, sm(1, 40, h)); S.roll = 0; S.auf = sm(1.2, 7, S.t);
    if (h < ziel0) { S.phase = 'flug'; S.t = 0; S.v = Math.min(S.v, S.riese ? 6 : .5); S.vz = S.riese ? 2.2 : .15; S.frei = m[2] - (S.grund || 0); S.sinkt = 1; S.auf = 1; }
  } else if (S.phase === 'flug') {
    var max = S.riese ? 9 : .30 + Math.max(0, S.frei) * .7, min = S.riese ? .1 : .012; if (e.steh) { S.steht = !S.steht; S.sinkt = 0; if (S.steht) { S.vor = S.vz; S.platz = standplatz(S); } else { S.vz = Math.max(min * 4, S.vor || .1); S.hebt = 1; } }
    if (e.gas) { if (S.steht && e.gas > 0) { S.steht = false; S.vz = min * 2; S.hebt = 1; } S.vz = Math.max(e.gas < 0 && S.vz < min * 1.2 ? 0 : min, Math.min(max, S.vz * Math.exp(e.gas * 1.4))); if (S.vz === 0 && !S.riese && !S.steht && e.gas < 0) { S.steht = true; S.vor = .08; S.platz = standplatz(S); } }
    var weit = S.steht && S.platz ? Math.hypot(S.platz[0] - m[0], S.platz[1] - m[1]) : 0; if (!S.steht) S.platz = null; var vs = S.steht ? 0 : Math.min(S.vz, max); S.v += (vs - S.v) * (1 - Math.exp(-dt * (vs > S.v ? .9 : 1.3)));
    S.dg = (S.dg || 0) + ((e.gier || 0) - (S.dg || 0)) * (1 - Math.exp(-dt * 4)); S.yaw += S.dg * dt; S.pitch = Math.max(-1.45, Math.min(1.45, S.pitch + (e.nick || 0) * dt)); S.roll += (S.dg * .35 * Math.min(1, S.v / (max * .3 + .001)) - S.roll) * (1 - Math.exp(-dt * 2));
    if (S.sinkt || e.ruhig) { x = -.035 + (S.riese ? -.10 : 0); S.pitch += (x - S.pitch) * (1 - Math.exp(-dt * .5)); }
    m[0] += Math.cos(S.yaw) * S.v * dt; m[1] += Math.sin(S.yaw) * S.v * dt; if (weit > 1e-5) { S.zug = Math.min(.12, (S.zug || 0) + dt * .03, weit * .8); m[0] += (S.platz[0] - m[0]) / weit * S.zug * dt; m[1] += (S.platz[1] - m[1]) / weit * S.zug * dt; } else S.zug = 0;
    var gr = S.riese ? 0 : S.grund || 0, steig = Math.abs(S.pitch) > .11 ? S.v * Math.sin(S.pitch - .11 * Math.sign(S.pitch)) : 0; if (!S.steht && !S.sinkt) S.frei += steig * dt;
    var unten = S.riese ? 13 : S.steht ? .0032 + Math.min(.03, weit * .35) : .010 + S.v * .13; if (S.sinkt) { x = S.riese ? 16.5 : .085; S.frei += (x - S.frei) * (1 - Math.exp(-dt * .45)); if (Math.abs(S.frei - x) < x * .12 || e.nick) S.sinkt = 0; }
    if (S.steht) S.frei += (unten - S.frei) * (1 - Math.exp(-dt * 1.1)); else if (S.hebt) { S.frei += (.03 - S.frei) * (1 - Math.exp(-dt * .9)); if (S.frei > .022) S.hebt = 0; } else if (S.frei < unten) S.frei += (unten - S.frei) * (1 - Math.exp(-dt * 2.5));
    var voraus = S.steht && weit < .02 ? S.unter : gr; if (S.gs == null) S.gs = m[2] - S.frei; var tr = (S.gs < voraus ? .35 : .8) + S.frei * 1.2; if (S.steht) tr = .5; S.gs += (voraus - S.gs) * (1 - Math.exp(-dt / tr)); m[2] = S.gs + S.frei; if (!S.riese && S.unter != null) { x = S.unter + .0028; if (m[2] < x) { m[2] = x; S.frei = Math.max(S.frei, x - S.gs); } }
    S.standT += dt; if (e.hoch || S.frei > Math.max(12, .03 * R)) N.hoch();
    if (Math.hypot(m[0], m[1]) > Math.min(260, .35 * R)) { umziehen(S); S = C; m = S.m; }
  } else if (S.phase === 'hoch') {
    S.rate += (mix(.62, .85, sm(2, 200, Math.exp(S.lh))) * sm(0, 2.2, S.t) - S.rate) * Math.min(1, dt * 1.5); S.lh += S.rate * dt * sm(0, .25, Math.log(S.hz) - S.lh + .004); h = Math.exp(S.lh); m[2] = h + S.gs0 * sm(40, 4, h);
    S.v *= Math.exp(-dt * .3); m[0] += Math.cos(S.yaw) * S.v * dt; m[1] += Math.sin(S.yaw) * S.v * dt; S.roll *= Math.exp(-dt); tief = Math.acos(1 / (1 + Math.max(0, m[2]) / R)); x = sm(1, 7, S.t) * sm(.0, .5, S.t / 14); S.pitch += (mix(.42, -tief - .14, sm(.004 * R, .12 * R, h)) - S.pitch) * (1 - Math.exp(-dt * .9));
  }
  x = Math.abs(m[2] - hoehe0) / Math.max(dt, 1e-3); S.steigt = S.phase === 'flug' ? 0 : (S.steigt || 0) + (x - (S.steigt || 0)) * Math.min(1, dt * 6);
  S.o3 = ort3(R, m); var fl = flachT(S.o3.o), cy = Math.cos(S.yaw), sy = Math.sin(S.yaw), vo = V.add(V.mal(fl[0], cy), V.mal(fl[1], sy)), cp = Math.cos(S.pitch), sp = Math.sin(S.pitch), vorn = V.add(V.mal(vo, cp), V.mal(S.o3.o, sp)), ob = V.sub(V.mal(S.o3.o, cp), V.mal(vo, sp)); ob = V.dreh(ob, vorn, S.roll); S.lage = Q.blick(S.ausA(vorn), S.ausA(ob)); if (S.phase === 'runter' && S.auf < 1) S.lage = Q.slerp(S.q0, S.lage, S.auf);
  S.hoehe = m[2]; S.f = S.fertig ? sm(.105 * R, .032 * R, m[2]) : 0; if (S.phase === 'hoch') S.f = sm(.115 * R, .035 * R, m[2]);
  S.rel = V.mal(S.mitte(S.o3.q), -1); return S;
};
N.hoch = function () { var S = C; if (!S || S.phase === 'hoch') return; if (S.phase === 'runter' && !S.fertig) { S.fertig = false; } S.gs0 = S.phase === 'flug' ? S.gs || 0 : 0; S.lh = Math.log(Math.max(.003, S.m[2] - S.gs0)); S.phase = 'hoch'; S.t = 0; S.rate = 0; S.hz = 1.72 * S.R; S.steht = false; };
N.oben = function () { return C && C.phase === 'hoch' && C.lh > Math.log(C.hz) - .22; };
N.ende = function () { C = null; };
/* weit geflogen: den Anker nachholen. Die Landschaft hängt an der Welt, nicht am Anker */
function umziehen(S) { var o3 = ort3(S.R, [S.m[0], S.m[1], 0]), fl = flachT(o3.o), vo = V.add(V.mal(fl[0], Math.cos(S.yaw)), V.mal(fl[1], Math.sin(S.yaw))), b = V.add(V.add(V.mal(S.A[0], o3.o[0]), V.mal(S.A[1], o3.o[1])), V.mal(S.A[2], o3.o[2])), vb = V.add(V.add(V.mal(S.A[0], vo[0]), V.mal(S.A[1], vo[1])), V.mal(S.A[2], vo[2])), alt = S, wi = V.add(V.add(V.mal(S.A[0], S.wi[0]), V.mal(S.A[1], S.wi[1])), V.mal(S.A[2], S.wi[2]));
  var T = verankere({ p: S.p, sys: S.sys, winkel: S.winkel }, V.norm(b), S.ax); ['phase', 't', 'nr', 'v', 'vz', 'frei', 'gs', 'grund', 'unter', 'pitch', 'roll', 'steht', 'standT', 'dg', 'f', 'vor', 'sinkt', 'hebt', 'weiss', 'q0', 'gs0', 'auf'].forEach(function (k) { T[k] = alt[k]; }); T.wi = [V.dot(wi, T.A[0]), V.dot(wi, T.A[1]), V.dot(wi, T.A[2])]; T.wp = [2.3, .52, .071, .034].map(function (l) { var x = V.dot(T.fuss, wi) / l; return x - Math.floor(x); });
  T.m = [0, 0, S.m[2]]; T.yaw = Math.atan2(V.dot(vb, T.A[2]), V.dot(vb, T.A[0])); T.ende = [0, 0]; T.fertig = true; T.st = S.st; T.st.forEach(function (s) { s.mi = null; }); T.eilig = true; T.loch = [1e6, 0, 1, 0]; umwelt(T, N.tt || 0); }

/* ein Satz, wo man angekommen ist */
N.wo = function (S) { var p = S.p, nacht = S.o3 && V.dot(S.sonne, S.o3.o) < -.05, a = { 0: 'Fels und Staub, seit Ewigkeiten still.', 1: 'Sand, vom Wind gelegt.', 2: S.weiss > .55 ? 'Eis auf dem Meer, von Rinnen durchzogen.' : 'Meer und Küste. Kein Ufer hier hat einen Namen.', 3: 'Eis, so weit du siehst.', 4: 'Wolken über Wolken. Es gibt keinen Boden.', 5: 'Unter der dünnen Haut glüht es noch.', 6: S.see ? 'Dunst über stillen Seen.' : 'Dunst über erstarrter Lava.', 7: 'Kalte Wolken. Es gibt keinen Boden.', 8: 'Du bist zurück.' }[p.art]; if (p.mond && p.von.R > 3 * p.R && S.himmel.some(function (h) { return h.p === p.von && h.n[1] > 0; })) a += ' Darüber hängt die große Welt.'; return a + (nacht ? ' Es ist Nacht.' : S.finster < .3 ? ' Gerade ist Sonnenfinsternis.' : '') + (p.echt && !S.riese ? S.karten ? '\n' + (p.art === 8 ? 'Küsten und Gebirge sind' : 'Die großen Krater sind') + ' gemessen. Die Einzelheiten in deiner Nähe sind künstlerisch gestaltet.' : '\nDiese Welt gibt es wirklich. Der Boden hier ist künstlerisch gestaltet.' : ''); };

/* ---------- Karten nachführen ---------- */
function stufen(S) { /* welche Stufen gebraucht werden */ var fein = Math.max(0, Math.floor(Math.log2(Math.max(TX0, Math.max(S.frei && S.phase === 'flug' ? S.frei : S.m[2], .002) / 900) / TX0))), w = Math.sqrt(2 * S.R * Math.max(.002, S.m[2])) + Math.sqrt(2 * S.R * 4.5), grob = Math.ceil(Math.log2(Math.min(w * 1.1, .62 * S.R) / 205 / TX0)); /* schneller als die Karten nachkommen wird es gröber */ fein = Math.max(fein, Math.floor(Math.log2(Math.max(1, S.v * (S.phase === 'runter' ? .0026 : .0036) / TX0)) + .35)); return [Math.min(fein, grob - 2), grob]; }
function pflege(S) {
  var i; S.jetzt = stufen(S); if (S.riese) { S.fertig = S.mak >= 4; return; }
  var a = S.jetzt[0], b = S.jetzt[1], vx = Math.cos(S.yaw) * S.v, vz = Math.sin(S.yaw) * S.v; if (S.phase === 'runter' && !S.ende) return; if (S.m[2] > .22 * S.R && S.phase !== 'flug') return;
  function karte(i) { var s = { i: i, h: neu(MO, gl.R32F, false, false, false), c: neu(MO, gl.RGBA8, true), n: neu(MO, gl.RGBA16F, true), da: 0 }; s.f = rahmen([s.h, s.c]); s.fn = rahmen([s.n]); return s; }
  function backe(s, i, t) { var vor = Math.min(18 * t, .5 * Math.hypot(vx, vz)), l = Math.hypot(vx, vz) || 1, ra = 8 * t; s.i = i; s.tx = t; s.mi = [Math.round((S.m[0] + vx / l * vor) / ra) * ra, Math.round((S.m[1] + vz / l * vor) / ra) * ra]; s.von = S; s.licht = null; s.teil = 0; streifen(s, S.eilig ? 1 : TEILE); }
  /* eine Karte entsteht in Streifen, damit kein Bild lange warten muss */
  function streifen(s, n) { var o = nimm('land' + S.p.art), y = MO * s.teil / n; gl.disable(gl.BLEND); ziel(s.f, MO); if (n > 1) { gl.enable(gl.SCISSOR_TEST); gl.scissor(0, y, MO, MO / n); } landU(S, o, s.mi, s.tx); H.dreieck(); gl.disable(gl.SCISSOR_TEST); if (++s.teil >= n) { s.teil = 99; gl.bindTexture(gl.TEXTURE_2D, s.c); gl.generateMipmap(gl.TEXTURE_2D); } }
  function weite(s) { return s.mi ? Math.max(Math.abs(S.m[0] - s.mi[0]), Math.abs(S.m[1] - s.mi[1])) / s.tx : 1e9; }
  /* je Bild nur eine Arbeit: backen in eine Karte im Hintergrund, im nächsten Bild beleuchten, dann erst tauschen */
  var e = N.ersatz, fertigB = false; if (!S.eilig && e && e.von === S && e.mi && !e.licht) { if (e.i >= a && e.i <= b && e.teil < 99) streifen(e, TEILE); else if (e.i >= a && e.i <= b) { licht(S, e); var alt = S.st[e.i]; e.da = alt && alt.von === S && alt.licht && weite(alt) < 51 ? alt.da : 0; S.st[e.i] = e; N.ersatz = alt || null; if (alt) { alt.mi = null; alt.von = null; } } else e.von = null; fertigB = true; }
  for (i = b; i >= a; i--) { var s = S.st[i], t = TX0 * Math.pow(2, i); if (s) s.lx = weite(s); if (fertigB || (s && s.lx <= RAND && s.von === S)) continue;
    if (S.eilig) { if (!s) s = S.st[i] = karte(i); s.da = 0; backe(s, i, t); s.lx = weite(s); } else { if (!N.ersatz) N.ersatz = karte(i); backe(N.ersatz, i, t); fertigB = true; } }
  /* Licht und Schatten: nach dem Backen, und reihum, wenn die Sonne wandert */
  if (S.eilig || !fertigB) for (i = b; i >= a; i--) { s = S.st[i]; if (!s || s.von !== S) continue; if (!s.licht || V.len(V.sub(s.licht, S.sonne)) > .0025) { licht(S, s); if (!S.eilig) break; } }
  S.eilig = false; if (!S.fertig) { var alle = true; for (i = Math.max(a, b - 5); i <= b; i++) if (!S.st[i] || S.st[i].von !== S || !S.st[i].licht) alle = false; if (alle) S.fertig = true; }
}
function licht(S, s) { var z1 = S.st[s.i + 2] && S.st[s.i + 2].von === S ? S.st[s.i + 2] : S.st[s.i + 1] && S.st[s.i + 1].von === S ? S.st[s.i + 1] : s, z2 = S.st[s.i + 5] && S.st[s.i + 5].von === S ? S.st[s.i + 5] : z1, o = nimm('licht'); function l(x) { return [x.mi[0], x.mi[1], x.tx, 0]; } gl.disable(gl.BLEND); ziel(s.fn, MO); setz(o, { uL0: l(s), uL1: l(z1), uL2: l(z2), uSo: S.sonne, uR: S.R, uSw: S.sw, uSee: S.see ? 1 : 0 }); tx(o, [['uH0', gl.TEXTURE_2D, s.h], ['uH1', gl.TEXTURE_2D, z1.h], ['uH2', gl.TEXTURE_2D, z2.h]]); H.dreieck(); gl.bindTexture(gl.TEXTURE_2D, s.n); gl.generateMipmap(gl.TEXTURE_2D); s.licht = S.sonne.slice(); }
/* Höhe unter und vor dem Schiff, ein paar Bilder später abgeholt */
function lote(S) {
  var i, d = lotT.d; if (lotT.zaun) { var r = gl.clientWaitSync(lotT.zaun, 0, 0); if (r === gl.ALREADY_SIGNALED || r === gl.CONDITION_SATISFIED ) { gl.deleteSync(lotT.zaun); lotT.zaun = null; gl.bindBuffer(gl.PIXEL_PACK_BUFFER, lotT.pb); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, d); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); if (lotT.von === S) auswerten(S, d); } else if (++lotT.alt > 240) { /* verloren gegangen: verwerfen, der alte Wert bleibt */ gl.deleteSync(lotT.zaun); lotT.zaun = null; } else return; }
  if (S.riese) { S.sonnenfrei = 1; return; } if (S.m[2] > 90) { S.grund = null; return; } var sch = Math.max(.001, Math.min(.12, S.v * .07 + .001)), s = null; for (i = S.jetzt[0]; i <= S.jetzt[1]; i++) { var t = S.st[i]; if (t && t.von === S && t.licht && t.lx < 60 && 46 * sch < t.tx * 190) { s = t; break; } } if (!s) return;
  var o = nimm('lot'); gl.disable(gl.BLEND); ziel(lotT.f, 48, 8); setz(o, { uL0: [s.mi[0], s.mi[1], s.tx, 0], uMi: [S.m[0], S.m[1]], uV: [Math.cos(S.yaw), Math.sin(S.yaw)], uSch: sch, uSee: S.see ? 1 : 0 }); tx(o, [['uH0', gl.TEXTURE_2D, s.h], ['uN0', gl.TEXTURE_2D, s.n]]); H.dreieck(); gl.deleteBuffer(lotT.pb); lotT.pb = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, lotT.pb); gl.bufferData(gl.PIXEL_PACK_BUFFER, 48 * 8 * 16, gl.STREAM_READ); gl.readPixels(0, 0, 48, 8, gl.RGBA, gl.FLOAT, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); lotT.zaun = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); lotT.alt = 0; lotT.von = S; lotT.sch = sch; gl.flush();
}
function auswerten(S, d) { var x, y, g = -99; function h(x, y) { var z = d[(y * 48 + x) * 4]; return S.see ? Math.max(0, z) : z; } S.unter = Math.max(h(3, 3), h(3, 4)); var frei = Math.max(.01, S.frei || .1); for (x = 1; x < 48; x++) for (y = 1; y < 7; y++) { var z = h(x, y) - Math.max(0, x - 3) * lotT.sch * .10; if (z > g) g = z; } S.grund = Math.max(S.unter, g); S.nass = S.see && d[(3 * 48 + 3) * 4] < 0; S.sonnenfrei = d[(3 * 48 + 3) * 4 + 1]; }

/* ---------- Zeichnen ---------- */
function sonnenlicht(S) { var l = K.licht(S.sys.stern.T).rgb, l0 = K.licht(5772).rgb; return [0, 1, 2].map(function (i) { return Math.pow(l[i] / l0[i], .30) * [1.02, 1, .96][i] * 2.6 * (S.finster + (1 - S.finster) * [.055, .013, .0045][i]); }); }
/* vor dem Zeichnen der fernen Dinge: alles vorbereiten */
N.vorbereite = function (z) {
  var S = C; if (!S || !S.o3) return; N.tt = z.t; S.sw = Math.min(.25, S.sys.d.R / V.len(S.p.pos)); if (S.mak < 4) { backeMakro(S); if (S.eilig) while (S.mak < 4) backeMakro(S); if (S.mak === 4 && !S.loch) S.loch = null; }
  if (S.mak >= 4) { pflege(S); lote(S); } if (S.ende && !S.loch) { var h = S.unten + S.dick * .5; S.loch = [S.ende[0] - Math.cos(S.gier) * 3.4 * h, S.ende[1] - Math.sin(S.gier) * 3.4 * h, 4.2, S.wolken * .72]; }
  if (S.f <= 0) return; var p = S.p, L0 = p.luft, ho = Math.max(1e-7, S.m[2] / S.R), ob = S.o3.o, so = S.sonne, su = V.dot(so, ob), fl = V.sub(so, V.mal(ob, su)), sl = V.len(fl); S.saz = sl < 1e-4 ? flachT(ob)[0] : V.mal(fl, 1 / sl); S.eh = -Math.acos(1 / (1 + ho)); S.sl = sonnenlicht(S);
  S.w = { uTau: S.luftAn ? L0.t : [0, 0, 0], uHl: S.luftAn ? L0.h : .01, uMie: S.luftAn ? L0.m : 0, uWarm: L0.warm ? 1 : 0, uHo: ho, uEh: S.eh, uOb: ob, uSr: so, uSaz: S.saz, uR: S.R, uLuftAn: S.luftAn ? 1 : 0, uSl: S.sl, uCam: S.o3.q, uBl: z.belB || 1, uTan: B.tan, uF0: p.f[0], uF1: p.f[1], uF2: p.f[2], uF3: p.f[3], uL2r: S.l2r, uL2f: S.l2f, uSwi: S.sw, uPx: B.px, uNacht: S.luftAn ? [.0085, .0105, .0145] : [.0075, .0082, .0100],
    uCv: [0, 0, 0], uCx1: [1, 0, 0], uCz1: [0, 0, 1], uCw: .42 * S.R, uDeck: S.wolken, uWarmW: p.art === 1 ? 1 : 0, uUnten: S.riese ? -26 : S.unten, uDick: S.riese ? 56 : S.dick, uSkala: 24, uZeit: z.zeit % 5000, uLoch0: S.loch || [0, 0, 1, 0] };
  var o = nimm('tafel'); gl.disable(gl.BLEND); ziel(tafel.f, tafel.w, tafel.h); setz(o, S.w); setz(o, { uSe: [sl, su] }); H.dreieck();
  /* wie hell es ringsum ist, für die Blende */
  var x = 0; if (S.luftAn) { var tt = Math.max.apply(null, L0.t), m = Math.max(0, S.m[2] / S.R) / L0.h; x = sm(-.16, .25, su) * Math.min(1, (tt + L0.m) * 4) * Math.exp(-m * .6); } S.hell = Math.max(x, .55 * sm(-.02, .2, su)) * S.finster * S.f;
};
function groessen() { if (msaa && msaa.w === B.w && msaa.h === B.h) return; if (msaa) { gl.deleteRenderbuffer(msaa.rc); gl.deleteRenderbuffer(msaa.rd); gl.deleteFramebuffer(msaa.f); gl.deleteFramebuffer(msaa.fa); gl.deleteTexture(msaa.t); gl.deleteTexture(wolk.t); gl.deleteFramebuffer(wolk.f); }
  var w = B.w, h = B.h, n = Math.min(4, gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES)[0] || 0); msaa = { w: w, h: h, rc: gl.createRenderbuffer(), rd: gl.createRenderbuffer(), f: gl.createFramebuffer() }; gl.bindRenderbuffer(gl.RENDERBUFFER, msaa.rc); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.RGBA16F, w, h); gl.bindRenderbuffer(gl.RENDERBUFFER, msaa.rd); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, msaa.f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, msaa.rc); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, msaa.rd); msaa.t = H.tex(gl.TEXTURE_2D, w, h, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, gl.LINEAR); msaa.fa = rahmen([msaa.t]); wolk = { w: Math.ceil(w / 2), h: Math.ceil(h / 2) }; wolk.t = H.tex(gl.TEXTURE_2D, wolk.w, wolk.h, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, gl.LINEAR); wolk.f = rahmen([wolk.t]); }
/* nach Sternen und fernen Welten: Luft, Boden, Wolken. Gezeichnet wird in das Bild s0 */
N.zeichne = function (z, s0) {
  var S = C; if (!S || !S.w || S.f <= 0) return; groessen(); var X = S.richt(z.X), Yk = S.richt(z.Y), Zk = S.richt(z.Z), KA = X.concat(Yk, Zk), AK = [X[0], Yk[0], Zk[0], X[1], Yk[1], Zk[1], X[2], Yk[2], Zk[2]], o; S.w.uTan = B.tan;
  gl.enable(gl.BLEND); if (S.luftAn) { ziel(s0.f, s0.w, s0.h); o = nimm('luft'); setz(o, S.w); setz(o, { uKA: KA, uAuf: S.f, uTeil: 0 }); tx(o, [['uHT', gl.TEXTURE_2D, tafel.t]]); gl.blendFunc(gl.ZERO, gl.SRC_COLOR); H.dreieck(); gl.blendFunc(gl.ONE, gl.ONE); setz(o, { uTeil: 1 }); H.dreieck(); }
  var wo = S.wolken > 0 || S.riese, drunter = S.m[2] < S.unten && !S.riese; if (wo) wolkenbild(S, z, KA); if (wo && drunter) lege(s0, wolk.t, S.f, [1 / wolk.w, 1 / wolk.h]);
  if (!S.riese) { bodenbild(S, z, AK); lege(s0, msaa.t, S.f, [0, 0]); } if (wo && !drunter) lege(s0, wolk.t, S.f, [1 / wolk.w, 1 / wolk.h]); gl.bindVertexArray(null);
};
function lege(s0, t, a, p) { ziel(s0.f, s0.w, s0.h); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); var o = nimm('lege'); setz(o, { uAuf: a, uP: p }); tx(o, [['uT', gl.TEXTURE_2D, t]]); H.dreieck(); }
function wolkenbild(S, z, KA) { var o = nimm('wolken'); gl.disable(gl.BLEND); ziel(wolk.f, wolk.w, wolk.h); setz(o, S.w); setz(o, { uKA: KA, uGas: S.riese ? 1 : 0, uBildNr: 0, uWeit: S.riese ? Math.max(700, S.m[2] * 1.3) : Math.max(70, S.m[2] * 1.2), uGv: [0, 0, 0], uGx: [1, 0, 0], uGz: [0, 0, 1], uGw: S.ber[1] * S.R }); tx(o, [['uHT', gl.TEXTURE_2D, tafel.t], ['uWT', gl.TEXTURE_3D, wuerfel], ['uMB', gl.TEXTURE_2D_ARRAY, makro.b], ['uMA', gl.TEXTURE_2D_ARRAY, makro.a]]); H.dreieck(); }
function bodenbild(S, z, AK) {
  var i, a = S.jetzt[0], b = S.jetzt[1], l = []; for (i = a; i <= b; i++) { var s = S.st[i]; if (s && s.von === S && s.licht && s.lx < 51) l.push(s); else if (l.length) l = []; } if (!l.length) return; l.forEach(function (s, k) { s.da = k === l.length - 1 ? 1 : Math.min(1, s.da + z.dt * 1.4); });
  gl.bindFramebuffer(gl.FRAMEBUFFER, msaa.f); gl.viewport(0, 0, B.w, B.h); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND);
  var o = nimm('boden'), far = Math.max(400, S.R * 1.2), p = S.p; setz(o, S.w); var neb = S.luftAn && S.see ? .035 : p.art === 6 ? .02 : 0; setz(o, { uSee: S.see ? 1 : 0, uFar: far, uAK: AK, uCx: [S.m[0], S.m[1]], uArt: p.art, uNebel: neb, uNebH: .22, uNebF: [1, 1, 1], uZeitB: z.zeit % 4000, uGlut: 0, uWeiss: Math.max(0, Math.min(1, ((S.weiss || 0) - .2) / .4)) }); gl.bindVertexArray(gitter.va);
  l.forEach(function (s, k) { var g = l[k + 1] || s, f = l[k - 1], inn = f && f.da >= 1 ? 100 : -1, n = 0, d = gitter.d, x, y, c = (S.m[0] - s.mi[0]) / s.tx + 255.5, e = (S.m[1] - s.mi[1]) / s.tx + 255.5;
    for (y = 0; y < 8; y++) for (x = 0; x < 8; x++) { var x0 = x * 64, y0 = y * 64, ax = Math.max(Math.abs(x0 - c), Math.abs(x0 + 64 - c)), ay = Math.max(Math.abs(y0 - e), Math.abs(y0 + 64 - e)); if (inn > 0 && Math.max(ax, ay) < inn - 2) continue; if (!sichtbar(S, AK, s, x0, y0)) continue; d[n * 2] = x0; d[n * 2 + 1] = y0; n++; } if (!n) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, gitter.ib); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STREAM_DRAW); setz(o, { uL0: [s.mi[0], s.mi[1], s.tx, 0], uL1: [g.mi[0], g.mi[1], g.tx, 0], uDa: s.da, uInnen: inn, uTiefer: s.tx * 6, uTx: s.tx }); tx(o, [['uH0', gl.TEXTURE_2D, s.h], ['uH1', gl.TEXTURE_2D, g.h], ['uC0', gl.TEXTURE_2D, s.c], ['uC1', gl.TEXTURE_2D, g.c], ['uN0', gl.TEXTURE_2D, s.n], ['uN1', gl.TEXTURE_2D, g.n], ['uKa', gl.TEXTURE_2D_ARRAY, kachel], ['uHT', gl.TEXTURE_2D, tafel.t], ['uWT', gl.TEXTURE_3D, wuerfel], ['uMB', gl.TEXTURE_2D_ARRAY, makro.b]]); gl.drawElementsInstanced(gl.TRIANGLES, gitter.n, gl.UNSIGNED_SHORT, 0, n); });
  gl.disable(gl.DEPTH_TEST); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, msaa.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, msaa.fa); gl.blitFramebuffer(0, 0, B.w, B.h, 0, 0, B.w, B.h, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
}
/* liegt das Stück im Blickfeld? Geprüft wird eine Säule vom tiefsten bis zum höchsten Boden, der dort stehen kann */
function sichtbar(S, AK, s, x0, y0) { var x = s.mi[0] + (x0 + 32 - 255.5) * s.tx, y = s.mi[1] + (y0 + 32 - 255.5) * s.tx, r = 47 * s.tx, w = Math.hypot(x - S.m[0], y - S.m[1]) + r, g = S.grund != null ? (S.unter || 0) : null, lo = -7.5, hi = 7.5; if (S.see) lo = -.1; if (g != null) { lo = Math.max(lo, g - .12 - 1.3 * w); hi = Math.min(hi, g + .12 + 1.3 * w); }
  var o = ort3(S.R, [x, y, 0]), q = V.sub(o.q, S.o3.q), raus = [1, 1, 1, 1, 1], kx = Math.sqrt(1 + B.tan[0] * B.tan[0]), ky = Math.sqrt(1 + B.tan[1] * B.tan[1]); r += 1.5 * s.tx;
  for (var i = 0; i < 2; i++) { var h = i ? hi : lo, X = q[0] + o.o[0] * h, Yy = q[1] + o.o[1] * h, Zz = q[2] + o.o[2] * h, a = AK[0] * X + AK[3] * Yy + AK[6] * Zz, b = AK[1] * X + AK[4] * Yy + AK[7] * Zz, c = -(AK[2] * X + AK[5] * Yy + AK[8] * Zz); if (c > -r) raus[0] = 0; if (a - c * B.tan[0] < r * kx) raus[1] = 0; if (-a - c * B.tan[0] < r * kx) raus[2] = 0; if (b - c * B.tan[1] < r * ky) raus[3] = 0; if (-b - c * B.tan[1] < r * ky) raus[4] = 0; }
  return !(raus[0] || raus[1] || raus[2] || raus[3] || raus[4]); }
})(window);
