/* Universum · Bild: WebGL2 ohne fremde Bibliothek. Die Kamera steht immer im Nullpunkt, alles andere wird relativ zu ihr gerechnet. */
(function (W) {
'use strict';
var U = W.U, K = U.kern, V = K.V, S = U.sterne, Y = U.systeme, G = U.glsl, B = U.bild = {}, gl, prog = {}, leer;
B.guete = 1; B.tan = [1, .6];
function sch(a, q, n) { var s = gl.createShader(a); gl.shaderSource(s, q); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(n + ': ' + gl.getShaderInfoLog(s)); return s; }
function bau(n, v, f) { var p = gl.createProgram(); gl.attachShader(p, sch(gl.VERTEX_SHADER, v, n + ' v')); gl.attachShader(p, sch(gl.FRAGMENT_SHADER, f, n + ' f')); gl.linkProgram(p); offen.push([n, p]); }
var offen = [];
/* erst alle anstoßen, dann abholen: so übersetzt der Browser sie nebeneinander */
function holab() { offen.forEach(function (x) { fertig(x[0], x[1]); }); offen = []; }
function fertig(n, p) { if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(n + ': ' + gl.getProgramInfoLog(p)); var o = { p: p }, z = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (var i = 0; i < z; i++) { var u = gl.getActiveUniform(p, i); o[u.name] = gl.getUniformLocation(p, u.name); } prog[n] = o; }
function nimm(n) { var p = prog[n]; gl.useProgram(p.p); return p; }
function tex(ziel, w, h, innen, form, typ, filt, d) { var t = gl.createTexture(); gl.bindTexture(ziel, t); if (ziel === gl.TEXTURE_CUBE_MAP) { for (var i = 0; i < 6; i++) gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, 0, innen, w, h, 0, form, typ, null); } else gl.texImage2D(ziel, 0, innen, w, h, 0, form, typ, d || null); gl.texParameteri(ziel, gl.TEXTURE_MIN_FILTER, filt); gl.texParameteri(ziel, gl.TEXTURE_MAG_FILTER, filt === gl.NEAREST ? filt : gl.LINEAR); gl.texParameteri(ziel, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(ziel, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; }
function bind(e, ziel, t, u) { gl.activeTexture(gl.TEXTURE0 + e); gl.bindTexture(ziel, t); if (u) gl.uniform1i(u, e); }
function dreieck() { gl.bindVertexArray(leer); gl.drawArrays(gl.TRIANGLES, 0, 3); }
B.hilf = { tex: tex, dreieck: dreieck, nimm: nimm, bind: bind, kasten: kasten, inKam: inKam, himmelU: himmelU, setzM: setzM, inKo: inKo, rechteck: rechteck, leer: function () { return leer; } };

B.start = function (cv) {
  B.cv = cv; gl = B.gl = cv.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('no WebGL2'); if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('no floating-point textures');
  leer = gl.createVertexArray();
  bau('milch', G.voll, G.milch); bau('grund', G.voll, G.grund); bau('sterne', G.sternV, G.sternF); bau('einzel', G.einzelV, G.sternF); bau('spur', G.spurV, G.spurF); bau('back', G.voll, G.back); bau('welt', G.kasten, G.welt); bau('sonne', G.kasten, G.sonne); bau('schein', G.voll, G.schein); bau('ring', G.voll, G.ring); bau('klein', G.voll, G.klein); bau('gross', G.voll, G.gross); bau('schluss', G.voll, G.schluss); U.wunderbild.baue(bau); U.highlightbild.baue(bau); holab(); U.wunderbild.start();
  B.tab = tex(gl.TEXTURE_2D, K.TN, 1, gl.RGBA32F, gl.RGBA, gl.FLOAT, gl.NEAREST, K.TAB);
  S.schichten.forEach(function (L) { L.vb = gl.createBuffer(); L.va = gl.createVertexArray(); gl.bindVertexArray(L.va); gl.bindBuffer(gl.ARRAY_BUFFER, L.vb); gl.bufferData(gl.ARRAY_BUFFER, L.daten.byteLength, gl.DYNAMIC_DRAW); [[0, 3, 0], [1, 3, 12], [2, 2, 24]].forEach(function (a) { gl.enableVertexAttribArray(a[0]); gl.vertexAttribPointer(a[0], a[1], gl.FLOAT, false, 32, a[2]); }); L.vs = gl.createVertexArray(); gl.bindVertexArray(L.vs); [[0, 3, 0], [1, 3, 12], [2, 2, 24]].forEach(function (a) { gl.enableVertexAttribArray(a[0]); gl.vertexAttribPointer(a[0], a[1], gl.FLOAT, false, 32, a[2]); gl.vertexAttribDivisor(a[0], 1); }); L.neu = true; });
  B.ed = new Float32Array(6 * 400); B.eb = gl.createBuffer(); B.ea = gl.createVertexArray(); gl.bindVertexArray(B.ea); gl.bindBuffer(gl.ARRAY_BUFFER, B.eb); gl.bufferData(gl.ARRAY_BUFFER, B.ed.byteLength, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 24, 16);
  B.mw = [0, 1].map(function () { return tex(gl.TEXTURE_CUBE_MAP, B.MW, B.MW, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, gl.LINEAR); }); B.mfb = gl.createFramebuffer(); B.mmix = 0; B.mort = null; B.mbau = null;
  B.bfb = gl.createFramebuffer(); B.vorrat = {}; B.schlange = []; B.dummy = tex(gl.TEXTURE_CUBE_MAP, 1, 1, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR); B.dum2 = tex(gl.TEXTURE_2D, 1, 1, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR);
  U.highlightbild.start(); gl.disable(gl.DEPTH_TEST); B.groesse();
};
B.MW = 768;
B.groesse = function () {
  var d = Math.min(W.devicePixelRatio || 1, 2), w = Math.max(320, Math.round((B.fest ? B.fest[0] : innerWidth) * d * B.guete)), h = Math.max(200, Math.round((B.fest ? B.fest[1] : innerHeight) * d * B.guete)); if (w === B.w && h === B.h) return;
  B.w = w; B.h = h; B.dpr = d * B.guete; B.cv.width = w; B.cv.height = h;
  (B.stufen || []).forEach(function (s) { gl.deleteTexture(s.t); gl.deleteFramebuffer(s.f); }); B.stufen = [];
  for (var i = 0; i < 7; i++) { var s = { w: Math.max(2, w >> i), h: Math.max(2, h >> i) }; s.t = tex(gl.TEXTURE_2D, s.w, s.h, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, gl.LINEAR); s.f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, s.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, s.t, 0); B.stufen.push(s); }
};
/* ---------- Himmel nachführen ----------
   In einer Galaxie und langsam: ihr Band fein in einen Würfel gerechnet (art = ihre Nummer). Draußen oder sehr schnell: der Würfel trägt nur die fernen Flecken (art -1),
   und jede Galaxie wird als Ganzes in jedem Bild neu gerechnet (wunderbild.js). Beide blenden ineinander, denn ein Würfel braucht Sekunden und käme sonst nicht mit. */
B.milch = function (ort, tempo, alles) {
  var wo = K.leere(ort), jetzt = B.mbau ? B.mbau.art : B.mort ? B.mart[B.mmix > 0 ? B.mneu : B.mi] : null, drin = jetzt === wo.i && jetzt !== null, art = wo.d < (drin ? 2600 : 1500) && tempo < (drin ? 800 : 500) ? wo.i : -1, p = art < 0 ? [0, 0, 0] : K.weg(K.galaxien[art].ort, ort), misch = B.mort && B.mmix > 0 && B.mmix < 1;
  if (alles) B.mbau = null; /* Sprung: ein halb gerechneter Himmel vom alten Ort zählt nicht */ if (alles && misch) { B.mi = B.mneu; B.mmix = 0; misch = false; }
  if (B.mbau && B.mbau.art !== art && !misch) B.mbau = null;
  if (!B.mbau && !misch && (!B.mort || B.mart[B.mi] !== art || (art >= 0 && V.len(V.sub(p, B.mort)) > Math.max(150, tempo * .4)))) B.mbau = { p: p, f: 0, i: B.mort ? 1 - B.mi : 0, art: art };
  if (!B.mbau || misch) return; var rate = B.mbau.art < 0 ? 24 : 1;
  do { var b = B.mbau, u = nimm('milch'); gl.bindFramebuffer(gl.FRAMEBUFFER, B.mfb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + Math.floor(b.f / 36), B.mw[b.i], 0); var MT = 6, fl = Math.floor(b.f / 36), kx = b.f % 6, ky = Math.floor(b.f / 6) % 6, h = B.MW / MT; gl.viewport(0, 0, B.MW, B.MW); gl.enable(gl.SCISSOR_TEST); gl.scissor(kx * h, ky * h, h, h); gl.disable(gl.BLEND); gl.uniform1i(u.uFl, fl); gl.uniform1i(u.uLeer, b.art < 0 ? 1 : 0); B.gestalt(u, K.galaxien[Math.max(0, b.art)]); gl.uniform3fv(u.uOrt, K.inGalaxie(K.galaxien[Math.max(0, b.art)], b.p)); dreieck(); gl.disable(gl.SCISSOR_TEST);
    if (++b.f === 216) { B.mart = B.mart || []; B.mart[b.i] = b.art; if (!B.mort || alles) { B.mi = b.i; B.mmix = 0; } else { B.mneu = b.i; B.mmix = 1e-4; } B.mort = b.p; B.mbau = null; } } while (B.mbau && (alles || --rate > 0));
};
B.gestalt = function (u, g) { gl.uniform4fv(u.uArm, g.arm); gl.uniform4fv(u.uArt, g.art); gl.uniform3f(u.uGs, g.saat, g.saat * .37, g.saat * 1.3); if (u.uG) { var A = g.A; gl.uniformMatrix3fv(u.uG, false, [A[0][0], A[1][0], A[2][0], A[0][1], A[1][1], A[2][1], A[0][2], A[1][2], A[2][2]]); } };
/* welchen Anteil einer Galaxie zeigt schon der Würfel? */
B.imWuerfel = function (i) { if (!B.mort) return 0; var m = B.mmix > 0 ? B.mmix : 0; return (B.mart[B.mi] === i ? 1 - m : 0) + (m && B.mart[B.mneu] === i ? m : 0); };
/* ---------- Welten backen ---------- */
B.brauche = function (p, gr, vorn) { var v = B.vorrat[p.key]; if (v) { v.zuletzt = B.nr; return v.fertig ? v : null; } if (p.karte && U.karten && U.karten.wartet(p.karte)) return null; v = B.vorrat[p.key] = { p: p, gr: gr, f: 0, zuletzt: B.nr, fertig: false }; if (vorn) B.schlange.unshift(v); else B.schlange.push(v); return null; };
B.backe = function (n) {
  while (n-- > 0 && B.schlange.length) {
    var v = B.schlange[0], p = v.p, g = v.gr;
    if (!v.a) { v.karten = p.karte && U.karten && U.karten.voll(p.karte) || null; v.stufe = v.karten ? v.karten.stufe : 0; var mip = Math.floor(Math.log2(g)) + 1; ['a', 'b'].forEach(function (k) { var t = v[k] = gl.createTexture(); gl.bindTexture(gl.TEXTURE_CUBE_MAP, t); gl.texStorage2D(gl.TEXTURE_CUBE_MAP, mip, gl.RGBA8, g, g); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MAG_FILTER, gl.LINEAR); });
      if (p.ring) { v.r = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, v.r); gl.texStorage2D(gl.TEXTURE_2D, 14, gl.RGBA8, 8192, 1); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.bindFramebuffer(gl.FRAMEBUFFER, B.mfb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, v.r, 0); gl.viewport(0, 0, 8192, 1); gl.disable(gl.BLEND); var q = nimm('ring'); gl.uniform1f(q.uSaat, p.ring.saat % 997); gl.uniform1f(q.uSat, p.ring.saturn ? 1 : 0); gl.uniform1f(q.uLu, p.ring.luecke || 0); gl.uniform3fv(q.uRf, p.ring.f); dreieck(); gl.bindTexture(gl.TEXTURE_2D, v.r); gl.generateMipmap(gl.TEXTURE_2D); }
      if (p.art === 8 && !v.karten && !B.karte) { B.karte = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, B.karte); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, U.karte()); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); } }
    var u = nimm('back'), T = g > 1024 ? 8 : g > 512 ? 2 : 1, fl = Math.floor(v.f / (T * T)), k = v.f % (T * T), h = g / T;
    gl.bindFramebuffer(gl.FRAMEBUFFER, B.bfb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + fl, v.a, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_CUBE_MAP_POSITIVE_X + fl, v.b, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    gl.viewport(0, 0, g, g); gl.enable(gl.SCISSOR_TEST); gl.scissor((k % T) * h, Math.floor(k / T) * h, h, h); gl.disable(gl.BLEND);
    gl.uniform1i(u.uFl, fl); gl.uniform1i(u.uArt, p.art); gl.uniform3fv(u.uSaat, p.saat); [0, 1, 2, 3].forEach(function (i) { gl.uniform3fv(u['uF' + i], p.f[i]); }); gl.uniform4fv(u.uZ0, p.z.slice(0, 4)); gl.uniform4fv(u.uZ1, p.z.slice(4, 8)); gl.uniform1f(u.uMeer, p.meer); gl.uniform1f(u.uEis, p.eis); gl.uniform1f(u.uAuge, p.auge); gl.uniform1f(u.uWolken, p.wolken); gl.uniform1f(u.uEps, 1.9 / g); gl.uniform1f(u.uIo, p.io ? 1 : p.jupiter ? 2 : 0); bind(0, gl.TEXTURE_2D, v.karten ? v.karten.farbe : B.karte || B.dum2, u.uKarte); B.echtU(v.karten, p, u);
    dreieck(); gl.disable(gl.SCISSOR_TEST);
    if (++v.f === 6 * T * T) { ['a', 'b'].forEach(function (k) { gl.bindTexture(gl.TEXTURE_CUBE_MAP, v[k]); gl.generateMipmap(gl.TEXTURE_CUBE_MAP); }); v.fertig = true; v.seit = B.nr; v.karten = null; B.schlange.shift(); }
  }
  /* alte Welten vergessen */
  var l = Object.keys(B.vorrat).filter(function (k) { return B.vorrat[k].fertig; }); if (l.length > 9) { l.sort(function (a, b) { return B.vorrat[a].zuletzt - B.vorrat[b].zuletzt; }); var w = B.vorrat[l[0]]; if (w.zuletzt < B.nr - 30) { gl.deleteTexture(w.a); gl.deleteTexture(w.b); if (w.r) gl.deleteTexture(w.r); delete B.vorrat[l[0]]; } }
};

function himmelU(u, z) { gl.uniform3fv(u.uE, z.eK); gl.uniform1f(u.uWg, z.v > 0 ? 0 : z.w); gl.uniform1f(u.uWarp, z.v); if (u.uTan) gl.uniform2fv(u.uTan, B.tan); bind(7, gl.TEXTURE_2D, B.tab, u.uTab); if (u.uLoch) { gl.uniform4fv(u.uLoch, z.lochU || [0, 0, -1, 0]); bind(6, gl.TEXTURE_2D, U.wunderbild.lin, u.uLin); } if (u.uBildNr) gl.uniform1i(u.uBildNr, 0); }
function inKam(z, v) { return [V.dot(v, z.X), V.dot(v, z.Y), V.dot(v, z.Z)]; }
/* Rechteck, das ein Körper im gesehenen Himmel höchstens füllt */
function kasten(z, n, ang) {
  var c = K.phys.gesehen(n, z.e, z.w, z.v); if (c.D <= 0 && ang < 1) return null; var a = ang;
  if (z.w > .01 || z.v > 0) { a = 0; var q = V.quer(n), r = V.kreuz(n, q); for (var i = 0; i < 8; i++) { var w = i * .7854, d = V.add(V.mal(n, Math.cos(ang)), V.mal(V.add(V.mal(q, Math.cos(w)), V.mal(r, Math.sin(w))), Math.sin(ang))), g = K.phys.gesehen(d, z.e, z.w, z.v); a = Math.max(a, g.D <= 0 ? 3 : Math.acos(Math.max(-1, Math.min(1, V.dot(g.n, c.n))))); } a *= 1.1; }
  var k = inKam(z, c.n), voll = [-1, -1, 1, 1]; if (a > .9) return { k: voll, n: k, a: a };
  var ab = Math.acos(Math.max(-1, Math.min(1, -k[2]))); if (ab - a > 1.15) return null; if (ab + a > 1.35) return { k: voll, n: k, a: a };
  var x = k[0] / -k[2], y = k[1] / -k[2], h = Math.tan(a) * (1 + x * x + y * y) / Math.max(.2, 1 - Math.tan(a) * Math.hypot(x, y)) * 1.06 + B.px * 3, o = [Math.max(-1, (x - h) / B.tan[0]), Math.max(-1, (y - h) / B.tan[1]), Math.min(1, (x + h) / B.tan[0]), Math.min(1, (y + h) / B.tan[1])];
  if (o[0] >= o[2] || o[1] >= o[3]) return null; return { k: o, n: k, a: a };
}
B.projiziere = function (z, n) { var g = K.phys.gesehen(n, z.e, z.w, z.v); if (g.D <= 0) return null; var k = inKam(z, g.n); if (k[2] > -.02) return { x: k[0], y: k[1], da: false, D: g.D }; return { x: k[0] / -k[2] / B.tan[0], y: k[1] / -k[2] / B.tan[1], da: true, D: g.D }; };

/* z: {ort,q,fov,w,v,e,sys,t,bel,schwarz,zeit,extra} */
B.zeichne = function (z) {
  /* im Gedränge um die Mitte einer Galaxie blendet der Himmel, das Auge macht zu; nahe der Sonne ist das genau 1 */
  var enge = K.enge(z.ort); z.belM *= Math.pow(1 + enge, -1.06); z.belS = Math.pow(1 + enge, -.35);
  B.nr = (B.nr || 0) + 1; B.groesse(); var as = B.w / B.h, ty = Math.tan(z.fov / 2); if (as < 1) ty *= Math.min(1.5, 1 / as); B.tan = [ty * as, ty]; B.px = 2 * ty / B.h;
  z.X = K.Q.dreh(z.q, [1, 0, 0]); z.Y = K.Q.dreh(z.q, [0, 1, 0]); z.Z = K.Q.dreh(z.q, [0, 0, 1]); z.eK = inKam(z, z.e);
  B.milch(z.ort, z.ljs || 0); B.backe(z.eilig ? 3 : 1); var LA = U.landung, land = LA && LA.C(); if (land) { LA.vorbereite(z); if (!(land.f > 0)) land = null; }
  if (B.mmix > 0) { B.mmix += z.dt / (B.mart[B.mi] === B.mart[B.mneu] ? .7 : 1.1); if (B.mmix >= 1) { B.mi = B.mneu; B.mmix = 0; } }
  var WB = U.wunderbild; WB.loch(z); if (!land) WB.sammle(z); else WB.da = [];
  /* Körper sammeln */
  var K1 = [], pkt = B.ed, np = 0, sterne = z.sterne || [], i, sy = z.sys, sonne = null;
  function punkt(rel, d, T, L) { if (np > 398) return; var o = np++ * 6; pkt[o] = rel[0]; pkt[o + 1] = rel[1]; pkt[o + 2] = rel[2]; pkt[o + 3] = d; pkt[o + 4] = T; pkt[o + 5] = L; }
  S.echte.forEach(function (s) { if (sy && sy.stern.key === s.key) return; var r = K.weg(z.ort, s.ort), d = V.len(r); punkt(r, d, s.T, s.L); });
  WB.punkte(z, punkt);
  if (sy && !sy.loch) {
    var zs = V.mal(K.weg(z.ort, sy.stern.ort), K.LJ), ds = V.len(zs), ns = V.mal(zs, 1 / ds), ra = Math.asin(Math.min(.9999, sy.d.R / ds)), rp = ra / B.px; sonne = { n: ns, d: ds, ra: ra };
    punkt(V.mal(ns, ds / K.LJ), ds / K.LJ, sy.stern.T, Math.min(sy.stern.L, 4e4 * Math.pow(ds / K.LJ, 2) / 1063.8) * Math.max(0, 1 - rp / 4)); if (rp > .8) K1.push({ stern: true, d: ds, n: ns, ang: ra });
    sy.koerper.forEach(function (p) { var pz = V.add(zs, p.pos), d = V.len(pz), n = V.mal(pz, 1 / d), an = Math.asin(Math.min(.99999, p.R / d)), r = an / B.px, ph = .5 - .5 * V.dot(n, V.norm(p.pos)) , sicht = p.mond ? .0 : .9 * Math.min(1, 60 * K.AE * Math.max(1, Math.sqrt(sy.d.Lb)) / Math.max(1, d)); ph = .5 + .5 * V.dot(n, V.norm(p.pos));
      p.rel = pz; p.dist = d; p.rpx = r; var gross = r > 1.1 ? B.brauche(p, p.mond || r < 60 ? (r > 30 ? 1024 : 512) : 1024, r > 20) : null;
      if (p.karte && U.karten) { /* echte Karten: nachladen, wenn man näher kommt, und dann feiner backen */ U.karten.brauche(p.karte, r); var ks = U.karten.satz(p.karte), wg = ks && ks.stufe === 2 && r > 260 ? 2048 : r > 130 ? 1024 : gross ? gross.gr : 0; if (gross && !gross.neu && gross.stufe === 2 && U.spiel.Z.film && ks && ks.stufe === 2 && wg <= gross.gr && gross.gr === 2048) U.karten.leichter(p.karte); if (gross && !gross.neu) { if (gross.gr === 2048 && r < 40) { gross.neu = 1; B.groesser(p, 1024); } else if ((ks && ks.stufe > gross.stufe) || wg > gross.gr) { gross.neu = 1; B.groesser(p, Math.max(wg, Math.min(1024, gross.gr))); } } }
      else if (p.jupiter && r > 180 && gross && gross.gr < 2048 && !gross.neu) { gross.neu = 1; B.groesser(p, 2048); }
      else if (r > 1.1 && gross && gross.gr < 1024 && r > 130 && !gross.neu) { gross.neu = 1; B.groesser(p); }
      var F = Math.max(.55 * r * r * ph, sicht * (.25 + .75 * ph)) * (gross ? Math.max(0, 1 - (r - 1.1) / 1.5) : 1); F = Math.min(F, 60); if (F > .01) punkt(V.mal(n, d / K.LJ), d / K.LJ, p.art === 8 ? 13000 : p.art === 7 ? 9500 : p.art === 1 ? sy.stern.T * .75 : sy.stern.T, F * Math.pow(d / K.LJ, 2) / 1063.8 / Math.max(.05, z.bel * B.FLUSS));
      if (gross) K1.push({ p: p, v: gross, d: d, n: n, ang: an }); });
  }
  var gast = U.highlightbild.stern(z); if (gast) { K1.push(gast); sonne = { n: gast.n, d: gast.d, ra: gast.ang, sy: gast.sy }; }
  K1.sort(function (a, b) { return b.d - a.d; });
  /* 1 Hintergrund */
  var s0 = B.stufen[0]; gl.bindFramebuffer(gl.FRAMEBUFFER, s0.f); gl.viewport(0, 0, s0.w, s0.h); gl.disable(gl.BLEND);
  var u = nimm('grund'), M = [z.X[0], z.X[1], z.X[2], z.Y[0], z.Y[1], z.Y[2], z.Z[0], z.Z[1], z.Z[2]]; himmelU(u, z); gl.uniformMatrix3fv(u.uKam, false, M); bind(0, gl.TEXTURE_CUBE_MAP, B.mw[B.mi || 0], u.uA); bind(1, gl.TEXTURE_CUBE_MAP, B.mw[B.mmix > 0 ? B.mneu : B.mi || 0], u.uB); gl.uniform1f(u.uMix, B.mmix > 0 ? B.mmix : 0); gl.uniform1f(u.uHell, z.bel * z.belM * B.MILCH); dreieck();
  if (!land) WB.galaxien(z, s0, M);
  /* 2 Sterne */
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); u = nimm('sterne'); himmelU(u, z); gl.uniformMatrix3fv(u.uKamT, true, M); gl.uniform1f(u.uFluss, z.bel * z.belS * B.FLUSS); gl.uniform1f(u.uDpr, B.dpr); gl.uniform1f(u.uPix, B.px);
  var spur = z.lochU ? 0 : Math.min(40, (z.ljs || 0) * .22), punkte = u, staf = B.staf = z.v > 0 ? 1 : 1 - 1 / Math.sqrt(1 + z.w * z.w); gl.uniform1f(u.uStaf, staf);
  /* zwischen den Galaxien steht kein Stern; das Gitter kommt bei diesem Tempo nicht nach und zeigte sonst mitgeschleppte */
  var leer = K.leere(z.ort), sg = K.galaxien[leer.i].s, voll = 1 - Math.max(0, Math.min(1, (leer.d / sg - 1500) / 7000));
  S.schichten.forEach(function (L, nr) {
    if (!L.echt && voll <= 0) return;
    if (L.neu || L.dreck.length) { gl.bindBuffer(gl.ARRAY_BUFFER, L.vb); if (L.neu || L.dreck.length > 90) gl.bufferSubData(gl.ARRAY_BUFFER, 0, L.daten); else L.dreck.forEach(function (id) { var n = L.K * 8; gl.bufferSubData(gl.ARRAY_BUFFER, id * n * 4, L.daten, id * n, n); }); L.neu = false; L.dreck = []; }
    var alsSpur = nr < 2 && spur > .004; u = alsSpur ? nimm('spur') : nimm('sterne'); if (alsSpur) { himmelU(u, z); gl.uniformMatrix3fv(u.uKamT, true, M); gl.uniform1f(u.uFluss, z.bel * z.belS * B.FLUSS); gl.uniform1f(u.uDpr, B.dpr); gl.uniform1f(u.uPix, B.px); gl.uniform1f(u.uStaf, staf); gl.uniform3fv(u.uWeg, V.mal(z.e, spur)); gl.uniform2f(u.uBild, B.w, B.h); }
    gl.uniform1f(u.uFluss, z.bel * z.belS * B.FLUSS * (L.echt ? 1 : voll)); gl.uniform3fv(u.uSz, L.sz); gl.uniform3fv(u.uSf, L.sf); gl.uniform1f(u.uN, L.N); gl.uniform1f(u.uZ, L.m * 8); gl.uniform1f(u.uWeit, L.weit); if (alsSpur) { gl.bindVertexArray(L.vs); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, L.voll); } else { gl.bindVertexArray(L.va); gl.drawArrays(gl.POINTS, 0, L.voll); if (z.lochU) { gl.uniform1i(u.uBildNr, 1); gl.drawArrays(gl.POINTS, 0, L.voll); gl.uniform1i(u.uBildNr, 0); } } });
  u = nimm('einzel'); himmelU(u, z); gl.uniform1f(u.uStaf, staf); gl.uniformMatrix3fv(u.uKamT, true, M); gl.uniform1f(u.uFluss, z.bel * z.belS * B.FLUSS); gl.uniform1f(u.uDpr, B.dpr); gl.uniform1f(u.uPix, B.px); gl.bindBuffer(gl.ARRAY_BUFFER, B.eb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, pkt, 0, np * 6); gl.bindVertexArray(B.ea); gl.drawArrays(gl.POINTS, 0, np); if (z.lochU) { gl.uniform1i(u.uBildNr, 1); gl.drawArrays(gl.POINTS, 0, np); }
  WB.zeichne(z, s0, M);
  /* 3 Körper, fern nach nah */
  U.highlightbild.vorKoerper(z); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); var frei = 1;
  K1.forEach(function (k) { if (k.stern) sterndraw(z, k, k.sy || sy); else if (land && k.p === land.p) { if (land.f < 1) { gl.blendColor(0, 0, 0, 1 - land.f); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_SRC_ALPHA); weltdraw(z, k, sy, sonne); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); } if (k.p.ring) { gl.blendColor(0, 0, 0, land.f); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_SRC_ALPHA); weltdraw(z, k, sy, sonne, 1); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); } } else weltdraw(z, k, sy, sonne); });
  /* 4 Schein des Sterns, wenn ihn nichts verdeckt */
  if (sonne) { var ss = sonne.sy || sy;
    K1.forEach(function (k) { if (k.stern || k.d > sonne.d) return; var w = Math.acos(Math.max(-1, Math.min(1, V.dot(k.n, sonne.n)))), g = (w - k.ang * (1 - (k.p.flach || 0) * .6)) / Math.max(sonne.ra, B.px * 1.5); frei *= Math.max(0, Math.min(1, g * .5 + .5)); });
    if (land && land.sonnenfrei != null) frei *= 1 - land.f * (1 - land.sonnenfrei);
    B.frei = (B.frei == null ? frei : B.frei + (frei - B.frei) * Math.min(1, z.dt * 9)); var au = sonne.d / K.AE, st = .62 * Math.pow(ss.d.Lb / (au * au), .22) * Math.min(1, 900 / au); var gz = K.phys.gesehen(sonne.n, z.e, z.w, z.v);
    if (st * B.frei > .012 && gz.D > 0) { u = nimm('schein'); gl.uniform2fv(u.uTan, B.tan); var dl = K.licht(ss.stern.T * gz.D), hl = Math.pow(2, Math.min(3, Math.max(-20, .45 * (dl.l2 - K.licht(ss.stern.T).l2)))); gl.blendFunc(gl.ONE, gl.ONE); gl.uniform3fv(u.uZ, inKam(z, gz.n)); gl.uniform3fv(u.uFb, dl.rgb.map(function (x) { return Math.pow(x, 1.2) * hl; })); gl.uniform1f(u.uAng, sonne.ra / gz.D); gl.uniform1f(u.uSt, Math.min(1.5, st) * B.frei * Math.exp(-sonne.ra * 24)); dreieck(); }
  } else B.frei = null;
  if (land) LA.zeichne(z, s0);
  gl.disable(gl.BLEND);
  /* 5 Überstrahlen */
  for (i = 1; i < 7; i++) { var a = B.stufen[i - 1], b = B.stufen[i]; gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); gl.viewport(0, 0, b.w, b.h); u = nimm('klein'); bind(0, gl.TEXTURE_2D, a.t, u.uT); gl.uniform2f(u.uP, .5 / b.w, .5 / b.h); gl.uniform1f(u.uErst, i === 1 ? 1 + (land && !land.riese ? land.f : 0) : 0); dreieck(); }
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
  for (i = 5; i > 0; i--) { a = B.stufen[i + 1]; b = B.stufen[i]; gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); gl.viewport(0, 0, b.w, b.h); u = nimm('gross'); bind(0, gl.TEXTURE_2D, a.t, u.uT); gl.uniform2f(u.uP, 1 / a.w, 1 / a.h); gl.uniform1f(u.uSt, .62); dreieck(); }
  gl.disable(gl.BLEND);
  /* 6 Schluss */
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, B.w, B.h); u = nimm('schluss'); bind(0, gl.TEXTURE_2D, s0.t, u.uT); bind(1, gl.TEXTURE_2D, B.stufen[1].t, u.uG); gl.uniform1f(u.uZeit, z.zeit % 1000); gl.uniform1f(u.uSchw, z.schwarz == null ? 1 : z.schwarz); gl.uniform1f(u.uKorn, .02); dreieck();
};
B.FLUSS = 1.15; B.MILCH = 1.75;
/* die gemessenen Karten an einen Schattierer hängen, der backt; ohne Karten Platzhalter */
B.echtU = function (ks, p, u) { gl.uniform1i(u.uEcht, ks ? (p.art === 8 ? 1 : 2) : 0); bind(1, gl.TEXTURE_2D, ks ? ks.hoehe : B.dum2, u.uKh); bind(2, gl.TEXTURE_2D, ks && ks.licht || B.dum2, u.uKl); bind(3, gl.TEXTURE_2D, ks && ks.wolken || B.dum2, u.uKw); };
B.groesser = function (p, gr) { /* gröbere Welt in Ruhe gegen eine feinere tauschen */ var alt = B.vorrat[p.key], v = { p: p, gr: gr || 1024, f: 0, zuletzt: B.nr, fertig: false }; B.schlange.unshift(v); var t = setInterval(function () { if (v.fertig) { clearInterval(t); if (B.vorrat[p.key] === alt) { B.vorrat[p.key] = v; v.zuletzt = B.nr; gl.deleteTexture(alt.a); gl.deleteTexture(alt.b); if (alt.r) gl.deleteTexture(alt.r); } } }, 60); };
function setzM(u, z, ax, fl) { /* Kameraraum -> Körperraum, am Pol gestreckt */ var k = 1 / (1 - fl), m = [], sp = [z.X, z.Y, z.Z]; for (var c = 0; c < 3; c++) { m.push(V.dot(ax[0], sp[c]), V.dot(ax[1], sp[c]) * k, V.dot(ax[2], sp[c])); } gl.uniformMatrix3fv(u, false, m); }
function inKo(ax, v, fl) { return [V.dot(ax[0], v), V.dot(ax[1], v) / (1 - fl), V.dot(ax[2], v)]; }
function rechteck() { gl.bindVertexArray(leer); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
function sterndraw(z, k, sy) {
  var q = kasten(z, k.n, k.ang * (k.ang > .02 ? (U.highlightbild.riese(sy) ? 1.64 : 1.42) : 1.02)); if (!q) return; var rie = U.highlightbild.riese(sy), glatt = sy === U.highlights.s2sys, u = nimm(rie ? 'riese' : glatt ? 'heiss' : 'sonne'), ax = [sy.x || [1, 0, 0], sy.pol, sy.y]; ax = [ax[0], ax[1], V.kreuz(ax[0], ax[1])]; himmelU(u, z); gl.uniform4fv(u.uK, q.k); setzM(u.uM, z, ax, 0); gl.uniform3fv(u.uO, V.mal(inKo(ax, k.n, 0), -k.d / sy.d.R)); gl.uniform1f(u.uPx, B.px); gl.uniform1f(u.uTs, sy.stern.T); gl.uniform1f(u.uZeit, rie ? (U.highlights.riese[sy.stern.key] || 0) + 3 : z.zeit % 5000); if (!rie && !glatt) gl.uniform1f(u.uFleck, sy.flecken); gl.uniform1f(u.uSaat, sy.saat); var s = Math.max(0, Math.min(1, (k.ang - .01) / .22)); gl.uniform1f(u.uBel, 26 * Math.pow(1.75 / 26, Math.sqrt(s))); if (!rie && !glatt) gl.uniform1f(u.uNah, Math.max(0, Math.min(1, (k.ang - .02) / .05))); rechteck();
}
function weltdraw(z, k, sy, so, nurRing) {
  var p = k.p, v = k.v, zs = V.norm(V.mal(p.pos, -1)), aus = p.ring ? p.ring.a : 1 + p.luft.h * 8, ang = k.d > p.R * aus * 1.001 ? Math.asin(Math.min(1, p.R * aus / k.d)) : 3; if (p.ring && ang > .8) ang = 3; var q = kasten(z, k.n, ang); if (!q) return;
  var ax = Y.lage(sy, p, z.t, zs), u = nimm('welt'), f = p.flach || 0, S1 = V.norm(inKo(ax, zs, f)); himmelU(u, z); gl.uniform4fv(u.uK, q.k); setzM(u.uM, z, ax, f); gl.uniform3fv(u.uO, V.mal(inKo(ax, k.n, f), -k.d / p.R)); gl.uniform3fv(u.uS, S1);
  var l = K.licht(sy.stern.T).rgb, l0 = K.licht(5772).rgb; gl.uniform3fv(u.uSl, [0, 1, 2].map(function (i) { return Math.pow(l[i] / l0[i], .30) * [1.02, 1, .96][i] * 2.6; }));
  gl.uniform1f(u.uPx, B.px); gl.uniform1f(u.uTs, sy.stern.T); gl.uniform1f(u.uSw, Math.min(.25, sy.d.R / V.len(p.pos))); gl.uniform1f(u.uTex, v.gr); gl.uniform1f(u.uBel, z.belW); gl.uniform1f(u.uNurR, nurRing || 0); gl.uniform1f(u.uWinkelW, p.wolken > .01 ? (z.zeit * .0011) % 6.283 : -10);
  bind(0, gl.TEXTURE_CUBE_MAP, v.a, u.uA); bind(1, gl.TEXTURE_CUBE_MAP, v.b, u.uB); bind(2, gl.TEXTURE_2D, v.r || B.dum2, u.uRing); gl.uniform4f(u.uRi, p.ring ? p.ring.i : 0, p.ring ? p.ring.a : 0, p.ring ? p.ring.dicht : 0, p.ring ? 1 : 0);
  gl.uniform3fv(u.uTau, p.luft.t); var duenn = v.stufe && p.karte === 'erde' ? .58 : 1; /* über echten Karten eine dünnere, klarere Lufthülle */ gl.uniform1f(u.uH, p.luft.h * duenn); gl.uniform1f(u.uMie, p.luft.m * (duenn < 1 ? .5 : 1)); gl.uniform1f(u.uWarm, p.luft.warm ? 1 : 0); gl.uniform1f(u.uRauh, p.art === 4 || p.art === 7 || p.art === 6 ? 0 : 1); gl.uniform1i(u.uArt, p.art);
  var sm = U.highlights.schatten && U.highlights.schatten(sy, p); if (sm) { var so = V.mal(V.sub(sm.pos, p.pos), 1 / p.R), s0_ = [V.dot(ax[0], so), V.dot(ax[1], so), V.dot(ax[2], so)]; gl.uniform4f(u.uMo, s0_[0], s0_[1], s0_[2], sm.R / p.R); gl.uniform2f(u.uMa, f, sy.d.R / V.len(p.pos)); } else gl.uniform4f(u.uMo, 0, 0, 0, 0);
  var ks = v.stufe && U.karten.satz(p.karte); gl.uniform1i(u.uEcht, ks ? (p.art === 8 ? 1 : 2) : 0); bind(3, gl.TEXTURE_2D, ks ? ks.hoehe : B.dum2, u.uKh); if (ks && p.erdmond) { var ez = V.norm(V.sub(p.von.pos, p.pos)), ev = inKo(ax, ez, f); gl.uniform4f(u.uEs, ev[0], ev[1], ev[2], .5 + .5 * V.dot(ez, V.norm(p.von.pos))); } U.highlightbild.weltU(u, z, k, ax, f); rechteck();
  if (!nurRing) U.highlightbild.nachWelt(z, k, ax, [0, 1, 2].map(function (i) { return Math.pow(l[i] / l0[i], .30) * [1.02, 1, .96][i] * 2.6; }));
}
B.kleinbild = function () { var c = document.createElement('canvas'); c.width = 208; c.height = 130; var g = c.getContext('2d'), h = B.w * 130 / 208; g.drawImage(B.cv, 0, Math.max(0, (B.h - h) / 2), B.w, Math.min(B.h, h), 0, 0, 208, 130); return c.toDataURL('image/jpeg', .72); };
})(window);
