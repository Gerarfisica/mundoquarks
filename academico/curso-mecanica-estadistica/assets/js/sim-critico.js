/* Clase 19 · simulaciones: #sim-vdw, #sim-landau, #sim-colapso.  MF.critico deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim;
  if (!T) return;
  const { fmt, panel, curva, linea, punto, controles, lineas } = T;
  const bis = (g, a, b) => { let ga = g(a); for (let i = 0; i < 90; i++) { const c = (a + b) / 2, gc = g(c); if (ga * gc <= 0) b = c; else { a = c; ga = gc; } } return (a + b) / 2; };
  const P = (v, t) => 8 * t / (3 * v - 1) - 3 / v / v, prim = (v, t) => 8 * t / 3 * Math.log(3 * v - 1) + 3 / v;
  function maxwell(t) {
    if (t >= 0.99999) return null; const d = v => -24 * t / Math.pow(3 * v - 1, 2) + 6 / v / v / v, s1 = bis(d, 0.34, 1), s2 = bis(d, 1, 12);
    const r = p => [bis(v => P(v, t) - p, 0.33334, s1), bis(v => P(v, t) - p, s2, 400)], g = p => { const [a, b] = r(p); return prim(b, t) - prim(a, t) - p * (b - a); };
    const p = bis(g, Math.max(P(s1, t), 0.03) + 1e-9, P(s2, t) - 1e-9), [a, b] = r(p); return { l: a, g: b, p, s1, s2 };
  }
  const F = (m, A, B, h) => A / 2 * m * m + B / 4 * m ** 4 + m ** 6 / 6 - h * m;
  const minimo = (A, B, h) => { let b = 0, v = 0; for (let i = -400; i <= 400; i++) { const m = i / 200, f = F(m, A, B, h); if (f < v - 1e-13) { v = f; b = m; } } for (let k = 0; k < 30; k++) { const d2 = A + 3 * B * b * b + 5 * b ** 4; if (d2 <= 1e-9) break; b -= (A * b + B * b ** 3 + b ** 5 - h) / d2; } return b; };
  const mm = (e, h) => { const t = 1 + e; return bis(m => Math.atanh(m) - (m + h) / t, e < 0 ? Math.sqrt(-e) : 1e-14, 1 - 1e-13); };
  MF.critico = { P, maxwell, minimo, mm };

  const A = document.getElementById('sim-vdw');
  if (A) {
    const lec = A.querySelector('#vdw-lectura'), c = controles(A, [['t', 'v-t', 2]], () => mostrar());
    const dib = MF.lienzo(A.querySelector('.lienzo'), (ctx, W, H, col) => { const t = c.t(), Q = panel(ctx, col, { x0: 46, x1: W - 14, y0: H - 40, y1: 24, a: 0.4, b: 4, c: -0.4, d: 2, tx: [1, 2, 3, 4], ty: [0, 0.5, 1, 1.5, 2], dy: 1, etX: 'V / Vc', etY: 'P / Pc' }), x = maxwell(t); curva(ctx, Q, v => Math.min(2, Math.max(-0.4, P(v, t))), 0.4, 4, col.acc, false, 2.4); curva(ctx, Q, v => Math.min(2, P(v, 1)), 0.4, 4, col['ink-2'], true, 1.2); if (x) { linea(ctx, Q, [[x.l, x.p], [Math.min(4, x.g), x.p]], col.warn, 2.2); punto(ctx, Q, x.l, x.p, col.warn); if (x.g < 4) punto(ctx, Q, x.g, x.p, col.warn); } });
    function mostrar() { const x = maxwell(c.t()); lec.innerHTML = lineas(x ? [['presión de vapor / Pc', fmt(x.p, 3)], ['densidad líquido / nc', fmt(1 / x.l, 3)], ['densidad vapor / nc', fmt(1 / x.g, 3)], ['aproximación 1 ± 2√', fmt(1 + 2 * Math.sqrt(1 - c.t()), 3) + ' ; ' + fmt(1 - 2 * Math.sqrt(1 - c.t()), 3)], ['mínimo de la isoterma', fmt(P(x.s1, c.t()), 3)]] : [['estado', 'una sola fase'], ['P / Pc en Vc', fmt(P(1, c.t()), 3)]]); dib.redibujar(); }
    mostrar();
  }

  const B = document.getElementById('sim-landau');
  if (B) {
    const lec = B.querySelector('#landau-lectura'), c = controles(B, [['a', 'g-a', 2], ['b', 'g-b', 2], ['h', 'g-h', 2]], () => mostrar());
    const dib = MF.lienzo(B.querySelector('.lienzo'), (ctx, W, H, col) => { const w = W * 0.52, a = c.a(), b = c.b(), h = c.h(), lim = v => Math.max(-0.4, Math.min(0.3, v)); let Q = panel(ctx, col, { x0: 40, x1: w - 10, y0: H - 40, y1: 26, a: -1.8, b: 1.8, c: -0.4, d: 0.3, tx: [-1, 0, 1], ty: [-0.4, -0.2, 0, 0.2], dy: 1, etX: 'm', etY: 'f − f₀' }); curva(ctx, Q, m => lim(F(m, a, b, h)), -1.8, 1.8, col.acc, false, 2.4); const m = minimo(a, b, h); punto(ctx, Q, m, lim(F(m, a, b, h)), col.warn); Q = panel(ctx, col, { x0: w + 34, x1: W - 14, y0: H - 40, y1: 26, a: -1, b: 1, c: -1.8, d: 1.8, tx: [-1, 0, 1], ty: [-1, 0, 1], etX: 'A', etY: 'm' }); const sg = h < 0 ? -1 : 1, l = [[]]; let u = null; for (let i = -100; i <= 100; i++) { const x = i / 100, y = sg * Math.abs(minimo(x, b, h)); if (u !== null && Math.abs(y - u) > 0.35) l.push([]); l[l.length - 1].push([x, y]); u = y; } l.forEach(q => q.length > 1 && linea(ctx, Q, q, col.acc, 2.2)); punto(ctx, Q, a, m, col.warn); });
    function mostrar() { const a = c.a(), b = c.b(), h = c.h(), m = minimo(a, b, h); lec.innerHTML = lineas([['orden, |m|', fmt(Math.abs(m), 3)], ['f − f₀ en el mínimo', fmt(F(m, a, b, h), 4)], ['curvatura', fmt(a + 3 * b * m * m + 5 * m ** 4, 3)], ['transición sin campo', b < 0 ? 'salto en A = ' + fmt(3 * b * b / 16, 3) : 'continua en A = 0']]); dib.redibujar(); }
    mostrar();
  }

  const D = document.getElementById('sim-colapso');
  if (D) {
    const E = [-0.04, -0.02, -0.01, 0.01, 0.02, 0.04], HH = Array.from({ length: 60 }, (_, i) => Math.pow(10, -5 + 4 * i / 59)), datos = E.map(e => HH.map(h => [h, mm(e, h)]));
    const lec = D.querySelector('#colapso-lectura'), c = controles(D, [['b', 'k-b', 2], ['d', 'k-d', 2]], () => mostrar());
    const esc = () => datos.map((q, i) => q.map(([h, m]) => [Math.log10(h / Math.pow(Math.abs(E[i]), c.d())), Math.log10(m / Math.pow(Math.abs(E[i]), c.b()))]));
    const disp = q => { let s = 0, n = 0; [[0, 1, 2], [3, 4, 5]].forEach(g => { const a = Math.max(...g.map(i => q[i][0][0])), b = Math.min(...g.map(i => q[i][59][0])); for (let k = 0; k <= 20 && b > a; k++) { const x = a + (b - a) * k / 20, y = g.map(i => { const w = q[i]; let j = 0; while (j < 58 && w[j + 1][0] < x) j++; const f = (x - w[j][0]) / (w[j + 1][0] - w[j][0]); return w[j][1] + f * (w[j + 1][1] - w[j][1]); }); s += Math.max(...y) - Math.min(...y); n++; } }); return n ? s / n : NaN; };
    MF.critico.dispersion = () => disp(esc());
    const dib = MF.lienzo(D.querySelector('.lienzo'), (ctx, W, H, col) => { const q = esc(), X = q.flat().map(p => p[0]), Y = q.flat().map(p => p[1]), a = Math.floor(Math.min(...X)), b = Math.ceil(Math.max(...X)), y0 = Math.floor(Math.min(...Y)), y1 = Math.ceil(Math.max(...Y)), tk = (u, v) => { const l = []; for (let i = u; i <= v; i += Math.max(1, Math.round((v - u) / 5))) l.push(i); return l; }, Q = panel(ctx, col, { x0: 46, x1: W - 14, y0: H - 40, y1: 24, a, b, c: y0, d: y1, tx: tk(a, b), ty: tk(y0, y1), etX: 'log₁₀ del campo reescalado', etY: 'log₁₀ de m reescalada' }); q.forEach((l, i) => linea(ctx, Q, l, i < 3 ? col.warn : col.acc, 1.8)); });
    function mostrar() { const s = disp(esc()); lec.innerHTML = lineas([['naranja', 'bajo la crítica'], ['celeste', 'sobre la crítica'], ['separación media', isNaN(s) ? 'sin superposición' : fmt(s, 3)], ['', isNaN(s) ? '' : s < 0.03 ? 'colapso' : 'no colapsan']]); dib.redibujar(); }
    mostrar();
  }
})();
