/* Universum · Eingabe: Gamepad, Maus, Tastatur in einer Sprache. WASD lenkt (S hebt die Nase, W senkt sie, wie am Steuerknüppel), Pfeile links/rechts drehen nur die Kamera, Pfeile hoch/runter sind Tempo.
   Lage statt Namen: unten, rechts, links, oben (Pro Controller: B, A, Y, X). ZL/ZR dürfen reine An/Aus-Tasten sein. */
(function (W) {
'use strict';
var U = W.U, E = U.eingabe = { lx: 0, ly: 0, rx: 0, ry: 0, gas: 0, lupe: 0, halt: {}, kante: {}, quelle: W.matchMedia && matchMedia('(pointer: coarse)').matches ? 'finger' : 'maus', zuletzt: -1e9, art: 'nintendo', pad: null, mx: 0, my: 0, ux: 0, uy: 0, rad: 0, klick: null };
var KN = { 0: 'unten', 1: 'rechts', 2: 'links', 3: 'oben', 4: 'l', 5: 'r', 6: 'zl', 7: 'zr', 8: 'minus', 9: 'plus', 10: 'selten', 11: 'land', 12: 'hoch', 13: 'runter', 14: 'kl', 15: 'kr' }, TOT = .14, vor = {}, tk = {}, K = {}, idx = -1;
function stick(x, y) { var l = Math.hypot(x, y); if (l < TOT) return [0, 0]; var k = Math.min(1, Math.pow((l - TOT) / (1 - TOT), 1.4)) / l; return [x * k, y * k]; }
E.namen = function () { if (E.quelle !== 'pad') return { unten: 'Leertaste', rechts: 'Rücktaste', oben: 'N', links: 'L', zr: '↑', zl: '↓', plus: 'H', minus: 'F1', hoch: 'X', weiter: 'Tab', runter: 'V', land: 'G', selten: 'J' }; if (E.art === 'xbox') return { unten: 'A', rechts: 'B', links: 'X', oben: 'Y', zr: 'RT', zl: 'LT', plus: '☰', minus: '⧉', hoch: 'Steuerkreuz hoch', weiter: 'Steuerkreuz rechts', runter: 'Steuerkreuz runter', land: 'Rechten Stick drücken', selten: 'Linken Stick drücken' }; if (E.art === 'ps') return { unten: '✕', rechts: '○', links: '□', oben: '△', zr: 'R2', zl: 'L2', plus: 'Options', minus: 'Share', hoch: 'Steuerkreuz hoch', weiter: 'Steuerkreuz rechts', runter: 'Steuerkreuz runter', land: 'Rechten Stick drücken', selten: 'Linken Stick drücken' }; return { unten: 'B', rechts: 'A', links: 'Y', oben: 'X', zr: 'ZR', zl: 'ZL', plus: '+', minus: '−', hoch: 'Steuerkreuz hoch', weiter: 'Steuerkreuz rechts', runter: 'Steuerkreuz runter', land: 'Rechten Stick drücken', selten: 'Linken Stick drücken' }; };
/* Am Handy gibt es keine Tasten: aus „G: land“ wird „Land“, aus „Space: fly there“ die passende Geste */
E.text = function (t) { if (E.quelle !== 'finger') return t; return t.replace(/ Mit \S+ gibst du ihr einen Namen\./, '').replace(/Leertaste: (hin|heim)fliegen/g, 'Tippe auf „Hinfliegen“').replace(/Leertaste: los/g, 'Tippe zum Losfliegen').replace(/(^|\n| · )(?:Leertaste|Rücktaste|Tab|F1|[A-Z]): (\S)/g, function (m, a, b) { return a + b.toUpperCase(); }); };
function art(id) { id = (id || '').toLowerCase(); return /xbox|045e|xinput/.test(id) ? 'xbox' : /054c|playstation|dualsense|dualshock/.test(id) ? 'ps' : 'nintendo'; }
var TASTE = { KeyW: 'ab', KeyS: 'auf', ArrowUp: 'zr', ArrowDown: 'zl', ArrowLeft: 'bl', ArrowRight: 'br', KeyA: 'al', KeyD: 'ar', KeyQ: 'rl', KeyE: 'rr', Space: 'unten', Enter: 'unten', Backspace: 'rechts', Escape: 'rechts', KeyN: 'oben', KeyL: 'links', KeyH: 'plus', F1: 'minus', Slash: 'minus', KeyX: 'hoch', Tab: 'kr', KeyV: 'runter', KeyM: 'ton', KeyZ: 'l', KeyY: 'l', KeyK: 'link', KeyF: 'voll', ShiftLeft: 'r', ShiftRight: 'r', KeyG: 'land', KeyB: 'land', KeyU: 'ruhe', KeyJ: 'selten', KeyR: 'reise' };
function feld(e) { var t = e.target; return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA'); }
function wach(q) { E.zuletzt = performance.now(); E.quelle = q; }
addEventListener('keydown', function (e) { if (e.metaKey || e.ctrlKey || e.altKey) return; if (feld(e)) return;
  /* Umschalt+Tab springt in die Kopfzeile der Seite. Solange man dort ist, gehören die Tasten ihr, nicht dem Spiel */
  if (e.target.closest && e.target.closest('#kopf')) return;
  if (e.code === 'Tab' && e.shiftKey) { var kz = document.querySelector('#kopf .sprung'); if (kz) { e.preventDefault(); K = {}; kz.focus(); return; } }
  var k = TASTE[e.code]; if (!k) return; e.preventDefault(); if (!K[k] && !e.repeat) tk[k] = 1; K[k] = 1; wach('tasten'); });
addEventListener('keyup', function (e) { var k = TASTE[e.code]; if (k) K[k] = 0; });
addEventListener('blur', function () { K = {}; druck = null; });
var druck = null;
E.verbinde = function (cv) {
  cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  /* Finger: einer lenkt, zwei ziehen auf (schneller) oder zusammen (langsamer) */
  var fi = {}, spanne = 0; function zwei() { var k = Object.keys(fi); return k.length === 2 ? Math.hypot(fi[k[0]][0] - fi[k[1]][0], fi[k[0]][1] - fi[k[1]][1]) : 0; }
  function los(e) { if (e.pointerType === 'touch') { delete fi[e.pointerId]; spanne = 0; } }
  cv.addEventListener('pointerdown', function (e) { if (e.pointerType === 'touch') { fi[e.pointerId] = [e.clientX, e.clientY]; wach('finger'); try { cv.setPointerCapture(e.pointerId); } catch (x) {} if (Object.keys(fi).length > 1) { spanne = zwei(); druck = null; return; } } druck = { b: e.button, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, weit: 0 }; try { cv.setPointerCapture(e.pointerId); } catch (x) {} if (e.pointerType !== 'touch') wach('maus'); });
  cv.addEventListener('pointermove', function (e) { if (e.pointerType === 'touch') { if (!fi[e.pointerId]) return; fi[e.pointerId] = [e.clientX, e.clientY]; wach('finger'); var s = zwei(); if (s) { if (spanne > 20) E.rad += Math.log(s / spanne) * 14; spanne = s; return; } } else if (Math.abs(e.movementX) + Math.abs(e.movementY) > 0) wach(E.quelle === 'pad' ? 'pad' : 'maus'); if (!druck) return; var dx = e.clientX - druck.x, dy = e.clientY - druck.y; druck.x = e.clientX; druck.y = e.clientY; druck.weit += Math.abs(dx) + Math.abs(dy); if (druck.weit < (e.pointerType === 'touch' ? 12 : 5)) return; if (druck.b === 2) { E.ux += dx / innerHeight; E.uy += dy / innerHeight; } else { E.mx += dx / innerHeight; E.my += dy / innerHeight; } });
  cv.addEventListener('pointerup', function (e) { los(e); if (druck && druck.weit < (e.pointerType === 'touch' ? 12 : 5) && druck.b === 0) E.klick = [e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2]; druck = null; });
  cv.addEventListener('pointercancel', function (e) { los(e); druck = null; });
  addEventListener('wheel', function (e) { if (e.target !== cv) return; e.preventDefault(); E.rad -= Math.max(-60, Math.min(60, e.deltaY)) / 60; wach('maus'); }, { passive: false });
};
E.zieht = function () { return druck && druck.weit >= 5 ? (druck.b === 2 ? 2 : 1) : 0; };
/* Kamera mit Tasten: läuft weich an und rollt weich aus. Zwei Glättungen hintereinander, genau gerechnet, also bei jeder Bildrate gleich. Gibt das mittlere Tempo dieses Bildes */
var KT = .13, kv = [0, 0]; function kamera(ziel, dt) { var e = Math.exp(-dt / KT), a = kv[0] - ziel, b = kv[1] - ziel, m = ziel + (b * KT * (1 - e) + a * (KT * (1 - e) - dt * e)) / dt; kv = [ziel + a * e, ziel + (b + a * dt / KT) * e]; if (!ziel && Math.abs(kv[0]) + Math.abs(kv[1]) < 1e-3) kv = [0, 0]; return m; }
E.lies = function (dt) {
  var l = []; try { l = navigator.getGamepads ? navigator.getGamepads() : []; } catch (e) {} var g = null, b = {}, i;
  if (idx >= 0 && l[idx] && l[idx].connected) g = l[idx]; else for (i = 0; i < l.length; i++) if (l[i] && l[i].connected && l[i].buttons.length >= 8) { g = l[i]; idx = i; break; }
  E.pad = g; var a = [0, 0], c = [0, 0], zr = 0, zl = 0;
  if (g) { E.art = art(g.id); for (i = 0; i < g.buttons.length; i++) if (KN[i]) b[KN[i]] = g.buttons[i].pressed || g.buttons[i].value > .5 ? 1 : 0; zr = Math.max(g.buttons[7].value, g.buttons[7].pressed && g.buttons[7].value < .05 ? 1 : 0); zl = Math.max(g.buttons[6].value, g.buttons[6].pressed && g.buttons[6].value < .05 ? 1 : 0); a = stick(g.axes[0] || 0, g.axes[1] || 0); c = stick(g.axes[2] || 0, g.axes[3] || 0); if (Object.keys(b).some(function (k) { return b[k]; }) || Math.abs(a[0]) + Math.abs(a[1]) + Math.abs(c[0]) + Math.abs(c[1]) + zr + zl > .06) wach('pad'); }
  var kx = (K.ar ? 1 : 0) - (K.al ? 1 : 0), ky = (K.ab ? 1 : 0) - (K.auf ? 1 : 0); if (kx || ky) a = [kx, ky]; /* WASD lenkt das Schiff, Pfeile links und rechts drehen nur die Kamera. tk: auch ein Antippen kürzer als ein Bild zählt */ var bx = (K.br || tk.br ? 1 : 0) - (K.bl || tk.bl ? 1 : 0); E.schauT = bx ? 1 : 0; c[0] += kamera(bx * .7, dt || .016); E.rollt = kv[0] || kv[1] ? 1 : 0;
  E.lx = a[0]; E.ly = a[1]; E.rx = c[0]; E.ry = c[1]; E.roll = (K.rl ? 1 : 0) - (K.rr ? 1 : 0); if (K.zr) zr = 1; if (K.zl) zl = 1; E.gas = zr - zl; E.zr = zr; ['r', 'l'].forEach(function (k) { if (K[k]) b[k] = 1; });
  E.kante = tk; tk = {}; for (var k in b) if (b[k] && !vor[k] && k !== 'zr' && k !== 'zl') E.kante[k] = 1; vor = b; E.halt = b; E.lupe = b.l ? 1 : 0;
  return E;
};
E.leer = function () { E.mx = E.my = E.ux = E.uy = E.rad = 0; E.klick = null; };
})(window);
