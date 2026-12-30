/* Universum · echte Karten von Erde und Mond (Quellen in QUELLEN.md).
   Erst die kleinen Karten (zusammen rund 3 MB), bei Annäherung am großen Schirm die feinen. Fehlt etwas, bleibt alles, wie es ohne Karten war.
   ?karten=aus|klein|gross erzwingt eine Stufe. Höhen: zwei Bytes in Schritten (Erde 4 m, Mond 10 m ab −10 km), drittes Byte Wasser; auf der Grafikkarte werden daraus Kilometer. */
(function (W) {
'use strict';
var U = W.U, KA = U.karten = {}, ORT = 'karten/', wahl = '', gl, um, puffer;
try { wahl = new URLSearchParams(location.search).get('karten') || ''; } catch (e) {}
var L = {
  erde: { klein: { farbe: 'erde-farbe-2048.jpg', hoehe: 'erde-hoehe-2048.webp', licht: 'erde-licht-2048.jpg', wolken: 'erde-wolken-1024.jpg' }, gross: { farbe: 'erde-farbe-8192.jpg', hoehe: 'erde-hoehe-4096.webp', licht: 'erde-licht-4096.jpg', wolken: 'erde-wolken-2048.jpg' }, schritt: .004, null_: 0, R: 6371 },
  mond: { klein: { farbe: 'mond-farbe-2048.jpg', hoehe: 'mond-hoehe-2048.webp' }, gross: { farbe: 'mond-farbe-8192.jpg', hoehe: 'mond-hoehe-4096.webp' }, schritt: .01, null_: -10, R: 1737.4 }
};
var st = KA.stand = {}; Object.keys(L).forEach(function (k) { st[k] = { klein: null, gross: null, laedt: {}, aus: {}, seit: 0, nah: 0 }; });
function ruhe(ms) { return new Promise(function (f) { setTimeout(f, ms); }); }
function jetzt() { return performance.now(); }
/* große Karten nur, wo Schirm, Speicher und Grafik es hergeben */
KA.darfGross = function () { if (wahl === 'klein') return false; if (!gl || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 8192) return false; if (wahl === 'gross') return true; var s = W.screen || {}, b = Math.max(s.width || 0, s.height || 0, W.innerWidth || 0); return b >= 1100 && !(W.matchMedia && matchMedia('(pointer: coarse)').matches) && (navigator.deviceMemory || 8) >= 4; };
async function hole(n) { var r = await fetch(ORT + n); if (!r.ok) throw new Error(n + ' ' + r.status); return createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); }
/* in Streifen auf die Grafikkarte, damit kein Bild lange wartet */
async function lade(b, innen, form, mip, roh) {
  var w = b.width, h = b.height, t = gl.createTexture(), H = w > 2048 ? 128 : h, y, s; function an() { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); } an();
  gl.texStorage2D(gl.TEXTURE_2D, mip ? Math.floor(Math.log2(w)) + 1 : 1, innen, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, roh ? gl.NEAREST : mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, roh ? gl.NEAREST : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  for (y = 0; y < h; y += H) { s = H === h ? b : await createImageBitmap(b, 0, y, w, Math.min(H, h - y), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); an(); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, form, gl.UNSIGNED_BYTE, s); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); if (s !== b) { s.close(); await ruhe(12); } }
  if (mip) { an(); gl.generateMipmap(gl.TEXTURE_2D); } b.close(); return t;
}
/* zwei Bytes -> Kilometer und Wasser, in halber Genauigkeit und mit Verkleinerungen */
function kilometer(t, w, h, l) {
  if (!um) { var B = U.bild, KO = '#version 300 es\nprecision highp float;precision highp int;\n', p = gl.createProgram(); [[gl.VERTEX_SHADER, U.glsl.voll], [gl.FRAGMENT_SHADER, KO + 'out vec4 o;uniform sampler2D uT;uniform vec2 uS;void main(){vec3 c=floor(texelFetch(uT,ivec2(gl_FragCoord.xy),0).rgb*255.+.5);o=vec4((c.r*256.+c.g)*uS.x+uS.y,c.b/255.,0.,1.);}']].forEach(function (x) { var s = gl.createShader(x[0]); gl.shaderSource(s, x[1]); gl.compileShader(s); gl.attachShader(p, s); }); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('Karten: ' + gl.getProgramInfoLog(p)); um = { p: p, t: gl.getUniformLocation(p, 'uT'), s: gl.getUniformLocation(p, 'uS') }; puffer = gl.createFramebuffer(); }
  var z = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, z); gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(w)) + 1, gl.RG16F, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, puffer); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, z, 0); gl.viewport(0, 0, w, h); gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST); gl.disable(gl.DEPTH_TEST); gl.useProgram(um.p); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(um.t, 0); gl.uniform2f(um.s, l.schritt, l.null_); U.bild.hilf.dreieck(); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.bindTexture(gl.TEXTURE_2D, z); gl.generateMipmap(gl.TEXTURE_2D); gl.deleteTexture(t); return z;
}
/* ---------- Auspacken im Hintergrund: ein Helfer entpackt, rechnet Kilometer und alle Verkleinerungen; hier wird nur noch in kleinen Happen hochgeladen ---------- */
function helfer(S) {
  var kette = Promise.resolve(), weiter = null;
  function leinwand(w, h) { var c = new OffscreenCanvas(w, h), g = c.getContext('2d', { willReadFrequently: true, alpha: false }); g.imageSmoothingEnabled = false; return g; }
  /* manche Browser verfälschen ausgelesene Bilder absichtlich; dann taugt dieser Weg nicht für Höhen */
  function treu() { var g = leinwand(16, 16), i, d, f = function (i) { return [(i * 37) & 255, (i * 91 + 5) & 255, (i * 13 + 60) & 255]; }; for (i = 0; i < 256; i++) { g.fillStyle = 'rgb(' + f(i).join(',') + ')'; g.fillRect(i & 15, i >> 4, 1, 1); } d = g.getImageData(0, 0, 16, 16).data; for (i = 0; i < 256; i++) { var q = f(i); if (d[i * 4] !== q[0] || d[i * 4 + 1] !== q[1] || d[i * 4 + 2] !== q[2]) return false; } return true; }
  var F = new Float32Array(1), I = new Uint32Array(F.buffer); function halb(x) { F[0] = x; var v = I[0], s = v >>> 16 & 32768, e = (v >>> 23 & 255) - 112, m = v & 8388607; if (e <= 0) { if (e < -10) return s; m = (m | 8388608) >> 1 - e; return s | m + 4096 >> 13; } return e > 30 ? s | 31743 : s + ((e << 23 | m) + 4096 >>> 13); }
  var lin = new Float32Array(256), zur = new Uint8Array(4097), i; for (i = 0; i < 256; i++) { var c = i / 255; lin[i] = c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); } for (i = 0; i < 4097; i++) { c = i * i / 16777216; zur[i] = Math.round(255 * (c <= .0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - .055)); }
  async function schick(m, a) { var p = new Promise(function (f) { weiter = f; }); S.postMessage(m, a); await p; }
  async function mach(m) {
    var r = await fetch(m.url); if (!r.ok) throw new Error(m.url.split('/').pop() + ' ' + r.status); var b = await createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), w = b.width, h = b.height, art = m.art, n = art === 'farbe' ? 4 : art === 'hoehe' ? 2 : 1, H = Math.min(h, 256), g = leinwand(w, H), W2 = w >> 1, k = art === 'farbe' ? 3 : n, st = new Float32Array(W2 * (h >> 1) * k), y, x, j, tab = null;
    if (art === 'hoehe') { tab = new Uint16Array(65536); for (j = 0; j < 65536; j++) tab[j] = halb(j * m.schritt + m.null_); } var was = new Uint16Array(256); for (j = 0; j < 256; j++) was[j] = halb(j / 255);
    await schick({ id: m.id, kopf: 1, w: w, h: h });
    for (y = 0; y < h; y += H) {
      g.drawImage(b, 0, -y); var d = g.getImageData(0, 0, w, H).data, z = w * H, o;
      if (art === 'farbe') o = new Uint8Array(d.buffer); else if (art === 'hoehe') { o = new Uint16Array(z * 2); for (j = 0; j < z; j++) { o[j * 2] = tab[d[j * 4] << 8 | d[j * 4 + 1]]; o[j * 2 + 1] = was[d[j * 4 + 2]]; } } else { o = new Uint8Array(z); for (j = 0; j < z; j++) o[j] = d[j * 4]; }
      for (var yy = 0; yy < H; yy++) { var zi = (y + yy >> 1) * W2 * k, q = yy * w * 4; for (x = 0; x < w; x++, q += 4) { var s = zi + (x >> 1) * k; if (art === 'farbe') { st[s] += lin[d[q]]; st[s + 1] += lin[d[q + 1]]; st[s + 2] += lin[d[q + 2]]; } else if (art === 'hoehe') { st[s] += (d[q] << 8 | d[q + 1]) * m.schritt + m.null_; st[s + 1] += d[q + 2] / 255; } else st[s] += d[q]; } }
      await schick({ id: m.id, l: 0, y: y, h: H, a: o }, [o.buffer]);
    }
    b.close(); var l = 1; w = W2; h = h >> 1; for (j = 0; j < st.length; j++) st[j] *= .25;
    for (;;) {
      z = w * h; if (art === 'farbe') { o = new Uint8Array(z * 4); for (j = 0; j < z; j++) { o[j * 4] = zur[Math.sqrt(st[j * 3]) * 4096 + .5 | 0]; o[j * 4 + 1] = zur[Math.sqrt(st[j * 3 + 1]) * 4096 + .5 | 0]; o[j * 4 + 2] = zur[Math.sqrt(st[j * 3 + 2]) * 4096 + .5 | 0]; o[j * 4 + 3] = 255; } } else if (art === 'hoehe') { o = new Uint16Array(z * 2); for (j = 0; j < z * 2; j++) o[j] = halb(st[j]); } else { o = new Uint8Array(z); for (j = 0; j < z; j++) o[j] = st[j] + .5; }
      await schick({ id: m.id, l: l, y: 0, h: h, a: o }, [o.buffer]); if (w === 1) break;
      var w2 = w >> 1, h2 = Math.max(1, h >> 1), nn = new Float32Array(w2 * h2 * k); for (y = 0; y < h2; y++) for (x = 0; x < w2; x++) for (j = 0; j < k; j++) { var y1 = Math.min(h - 1, y * 2 + 1); nn[(y * w2 + x) * k + j] = .25 * (st[(y * 2 * w + x * 2) * k + j] + st[(y * 2 * w + x * 2 + 1) * k + j] + st[(y1 * w + x * 2) * k + j] + st[(y1 * w + x * 2 + 1) * k + j]); } st = nn; w = w2; h = h2; l++;
    }
    S.postMessage({ id: m.id, ende: 1 });
  }
  S.onmessage = function (e) { var m = e.data; if (m.weiter) { var f = weiter; weiter = null; if (f) f(); return; } if (m.frage) { var ok = false; try { ok = treu(); } catch (x) {} S.postMessage({ treu: ok }); return; } kette = kette.then(function () { return mach(m); }).catch(function (x) { weiter = null; S.postMessage({ id: m.id, fehler: String(x && x.message || x) }); }); };
}
var hf = null, hfda = null, offen = {}, lfd = 0;
function mitHelfer() { return hfda || (hfda = new Promise(function (f) { try { hf = new Worker(URL.createObjectURL(new Blob(['(' + helfer + ')(self)'], { type: 'text/javascript' }))); hf.onerror = function () { f(false); Object.keys(offen).forEach(function (i) { offen[i]({ fehler: 'Helfer' }); }); }; hf.onmessage = function (e) { if ('treu' in e.data) f(e.data.treu); else if (offen[e.data.id]) offen[e.data.id](e.data); }; hf.postMessage({ frage: 1 }); setTimeout(function () { f(false); }, 9000); } catch (x) { f(false); } })); }
if (wahl !== 'aus' && typeof document !== 'undefined') mitHelfer();
function naechstesBild() { return new Promise(function (f) { requestAnimationFrame(f); setTimeout(f, 60); }); }
/* höchstens so viele Bytes je Bild, sonst stockt es */
var HAPPEN = 1.6e6;
function ueberHelfer(n, art, l) {
  var F = { farbe: [gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, 4, 4], hoehe: [gl.RG16F, gl.RG, gl.HALF_FLOAT, 2, 4], grau: [gl.R8, gl.RED, gl.UNSIGNED_BYTE, 1, 1] }[art], id = ++lfd, t = null, w, h;
  return new Promise(function (gut, weh) {
    offen[id] = async function (m) {
      if (m.fehler) { delete offen[id]; if (t) gl.deleteTexture(t); weh(new Error(m.fehler)); return; }
      if (m.ende) { delete offen[id]; t.w = w; gut(t); return; }
      var i;
      if (m.kopf) { w = m.w; h = m.h; t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, Math.log2(w) + 1, F[0], w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        /* einmal leeren: sonst füllt der Browser die ganze Fläche beim ersten Happen selbst mit Nullen, und das dauert */
        puffer = puffer || gl.createFramebuffer(); for (i = 0; i < 3 && w >> i > 1024; i++) { gl.bindFramebuffer(gl.FRAMEBUFFER, puffer); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, i); gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, null, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); await naechstesBild(); }
      } else { var lw = Math.max(1, w >> m.l), je = Math.max(1, Math.floor(HAPPEN / (lw * F[4]))); for (i = 0; i < m.h; i += je) { var hh = Math.min(je, m.h - i); if (gl.isContextLost()) break; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, m.l, 0, m.y + i, lw, hh, F[1], F[2], m.a.subarray(i * lw * F[3], (i + hh) * lw * F[3])); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); if (lw * hh * F[4] > 2e5) await naechstesBild(); } }
      hf.postMessage({ weiter: 1 });
    };
    hf.postMessage({ id: id, url: new URL(ORT + n, location.href).href, art: art, schritt: l.schritt, null_: l.null_ });
  });
}
async function satz(k, stufe) {
  var s = st[k], l = L[k], d = l[stufe], o = { stufe: stufe === 'gross' ? 2 : 1, name: k, t0: jetzt() }, b; s.laedt[stufe] = true; if (stufe === 'klein') s.seit = jetzt();
  try {
    if (await mitHelfer()) { KA.weg = 'Helfer'; o.farbe = await ueberHelfer(d.farbe, 'farbe', l); o.hoehe = await ueberHelfer(d.hoehe, 'hoehe', l); o.breite = o.hoehe.w; if (d.licht) o.licht = await ueberHelfer(d.licht, 'grau', l); if (d.wolken) o.wolken = await ueberHelfer(d.wolken, 'grau', l); }
    else { KA.weg = 'direkt';
      b = await Promise.all([hole(d.farbe), hole(d.hoehe), d.licht && hole(d.licht), d.wolken && hole(d.wolken)]);
      o.farbe = await lade(b[0], gl.SRGB8_ALPHA8, gl.RGBA, true); var w = b[1].width, h = b[1].height; o.hoehe = kilometer(await lade(b[1], gl.RGB8, gl.RGB, false, true), w, h, l); o.breite = w;
      if (b[2]) o.licht = await lade(b[2], gl.R8, gl.RED, true); if (b[3]) o.wolken = await lade(b[3], gl.R8, gl.RED, true); }
    if (gl.isContextLost()) throw new Error('Grafik verloren'); o.ms = Math.round(jetzt() - o.t0); s[stufe] = o;
    /* nur ein Körper zugleich behält die feinen Karten, außer beide sind groß im Bild */
    if (stufe === 'gross') Object.keys(st).forEach(function (n) { var q = st[n]; if (n !== k && q.gross && jetzt() - q.nah > 1500 && !gebraucht(q.gross)) { frei(q.gross); q.gross = null; } });
  } catch (e) { s.aus[stufe] = true; KA.fehler = String(e && e.message || e); frei(o); }
  s.laedt[stufe] = false;
}
/* wird gerade daraus gerechnet? */
function gebraucht(o) { return U.bild.schlange.some(function (v) { return v.karten === o || !v.a && v.p.karte === o.name; }); }
/* beim Zusehen landet niemand: sobald die feine Kugel fertig gerechnet ist, genügen die Höhen (für die Schatten) */
KA.leichter = function (k) { var g = st[k] && st[k].gross; if (g && g.farbe && !gebraucht(g)) { ['farbe', 'licht', 'wolken'].forEach(function (n) { if (g[n]) gl.deleteTexture(g[n]); g[n] = null; }); g.leicht = true; } };
/* Karten zum Rechnen: nur vollständige */
KA.voll = function (k) { var s = st[k]; return s && wahl !== 'aus' ? s.gross && !s.gross.leicht && s.gross || s.klein : null; };
KA.bytes = function () { var n = 0; Object.keys(st).forEach(function (k) { ['klein', 'gross'].forEach(function (q) { var o = st[k][q], m = q === 'klein' ? 2048 : 8192; if (!o) return; if (o.farbe) n += m * m / 2 * 4 * 4 / 3; n += o.breite * o.breite / 2 * 4 * 4 / 3; if (o.licht) n += o.breite * o.breite / 2 * 4 / 3; if (o.wolken) n += o.breite * o.breite / 8 * 4 / 3; }); }); return n; };
function frei(o) { ['farbe', 'hoehe', 'licht', 'wolken'].forEach(function (k) { if (o[k]) gl.deleteTexture(o[k]); }); }
/* k: erde oder mond, r: Halbmesser am Schirm in Punkten */
KA.brauche = function (k, r) {
  var s = st[k]; if (!s || wahl === 'aus') return; gl = U.bild.gl; if (r > 60) s.nah = jetzt();
  if (!s.klein && !s.laedt.klein && !s.aus.klein) satz(k, 'klein'); else if (s.klein && r > 60 && !s.gross && !s.laedt.gross && !s.aus.gross && !Object.keys(st).some(function (n) { return st[n].laedt.klein; })) { if (KA.darfGross()) satz(k, 'gross'); else s.aus.gross = true; }
  /* die feinen Karten gehen wieder, wenn lange niemand mehr in der Nähe war */
  if (s.gross && (jetzt() - s.nah > 60000 || s.gross.leicht && (r < 45 || !(U.spiel && U.spiel.Z.film))) && !gebraucht(s.gross)) { frei(s.gross); s.gross = null; }
};
KA.satz = function (k) { var s = st[k]; return s && wahl !== 'aus' ? s.gross || s.klein : null; };
/* lädt noch und lohnt das Warten? Höchstens zweieinhalb Sekunden, dann kommt erst einmal die alte Ansicht */
KA.wartet = function (k) { var s = st[k]; return !!(s && wahl !== 'aus' && !s.klein && !s.aus.klein && (!s.seit || jetzt() - s.seit < 2500)); };
})(typeof window !== 'undefined' ? window : globalThis);
