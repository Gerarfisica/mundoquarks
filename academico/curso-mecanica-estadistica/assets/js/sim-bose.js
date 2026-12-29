/* Clase 14 · simulaciones: #sim-termo, #sim-finito, #sim-nube.  MF.condensado deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim, Q = MF && MF.cuant;
  if (!T || !Q) return;
  const { fmt, panel, curva, linea, punto, vertical, controles, lineas } = T, g = Q.bose, Z = Q.zeta;
  /* límite termodinámico: devuelve [z, f, E/NkT, C/Nk] */
  function termo(a, t) {
    const r = Z[a + 1] / Z[a];
    if (t <= 1) { const p = Math.pow(t, a); return [1, 1 - p, a * r * p, a * (a + 1) * r * p]; }
    const e = Q.invertir(x => Math.pow(t, a) * g(a, x), Z[a], -40, -1e-9); return [Math.exp(e), 0, a * g(a + 1, e) / g(a, e), a * (a + 1) * g(a + 1, e) / g(a, e) - a * a * g(a, e) / g(a - 1, e)];
  }
  /* N finito: fracción en el fundamental. s: 1.5 caja, 3 trampa, 1 plano, 0 modelo de la guía con a = t^1.5 */
  function finito(s, N, t) {
    if (s === 0) { const a = Math.pow(t, 1.5), A = N * (1 + a) + 1, B = N * (3 + a) + 2, z = 4 * N / (B + Math.sqrt(B * B - 8 * N * A)); return z / (1 - z) / N; }
    const c = s === 1 ? 1 : Z[s]; let lo = Math.log(1e-30), hi = Math.log(60); /* z = e^{-w} */
    for (let i = 0; i < 90; i++) { const m = (lo + hi) / 2, w = Math.exp(m), n = 1 / Math.expm1(w) / N + Math.pow(t, s) * g(s, -w) / c; if (n > 1) lo = m; else hi = m; }
    return 1 / Math.expm1(Math.exp(lo)) / N;
  }
  MF.condensado = { termo, finito };
  const rango = (a, b, d, f) => { const s = []; for (let x = a; x <= b + 1e-9; x += d) s.push([x, f(x)]); return s; };

  const A = document.getElementById('sim-termo');
  if (A) {
    const SI = [['caja', 1.5], ['plano, cp', 2], ['trampa', 3]]; let k0 = -1, F = [], C1 = [], C2 = [];
    const lec = A.querySelector('#termo-lectura'), c = controles(A, [['t', 'c-t', 2], ['a', 'c-a', 0, v => SI[v][0]]], () => mostrar());
    const dib = MF.lienzo(A.querySelector('.lienzo'), (ctx, W, H, col) => {
      const h = Math.floor(H * 0.46), a = SI[c.a()][1], top = Math.ceil(a * (a + 1) * Z[a + 1] / Z[a] * 1.12), t = c.t(), q = termo(a, t);
      let P = panel(ctx, col, { x0: 46, x1: W - 14, y0: h - 30, y1: 22, a: 0, b: 2, c: 0, d: 1.05, tx: [0, 0.5, 1, 1.5, 2], dx: 1, ty: [0, 0.5, 1], dy: 1, etX: 'T/T_c', etY: 'N₀/N' }); vertical(ctx, P.X(1), P.m.y1, P.m.y0, col['ink-2']); linea(ctx, P, F, col.acc, 2.4); punto(ctx, P, t, q[1], col.warn);
      P = panel(ctx, col, { x0: 46, x1: W - 14, y0: H - 40, y1: h + 22, a: 0, b: 2, c: 0, d: top, tx: [0, 0.5, 1, 1.5, 2], dx: 1, ty: [0, Math.round(top / 2), top], etX: 'T/T_c', etY: 'C/Nk' }); vertical(ctx, P.X(1), P.m.y1, P.m.y0, col['ink-2']); linea(ctx, P, C1, col.acc, 2.4); linea(ctx, P, C2, col.acc, 2.4); curva(ctx, P, () => a, 0, 2, col['ink-2'], true, 1); punto(ctx, P, t, q[3], col.warn);
    });
    function mostrar() { const a = SI[c.a()][1]; if (a !== k0) { k0 = a; F = rango(0, 2, 0.02, t => Math.max(0, 1 - Math.pow(t, a))); C1 = rango(0, 1, 0.02, t => termo(a, t)[3]); C2 = rango(1.002, 2, 0.02, t => termo(a, t)[3]); } const q = termo(a, c.t()); lec.innerHTML = lineas([['α', fmt(a, 1)], ['fugacidad', fmt(q[0], 3)], ['N₀/N', fmt(q[1], 3)], ['E/NkT', fmt(q[2], 3)], ['C/Nk', fmt(q[3], 2)]]); dib.redibujar(); }
    mostrar();
  }

  const B = document.getElementById('sim-finito');
  if (B) {
    const SI = [['caja', 1.5], ['trampa', 3], ['plano', 1], ['modelo de la guía', 0]]; let k0 = '', cu = []; const lec = B.querySelector('#finito-lectura'), c = controles(B, [['n', 'n-n', 1], ['a', 'n-a', 0, v => SI[v][0]], ['t', 'n-t', 2]], () => mostrar());
    const lim = (s, t) => s === 1 ? 0 : Math.max(0, 1 - Math.pow(t, s || 1.5));
    const dib = MF.lienzo(B.querySelector('.lienzo'), (ctx, W, H, col) => { const s = SI[c.a()][1], P = panel(ctx, col, { x0: 46, x1: W - 14, y0: H - 40, y1: 26, a: 0, b: 1.6, c: 0, d: 1.05, tx: [0, 0.4, 0.8, 1.2, 1.6], dx: 1, ty: [0, 0.5, 1], dy: 1, etX: s === 1 ? 'T/T de degeneración' : 'T/T_c', etY: 'N₀/N' }); if (s !== 1) curva(ctx, P, t => lim(s, t), 0, 1.6, col['ink-2'], true, 1.6); linea(ctx, P, cu, col.acc, 2.6); punto(ctx, P, c.t(), finito(s, Math.pow(10, c.n()), c.t()), col.warn); });
    function mostrar() { const s = SI[c.a()][1], N = Math.pow(10, c.n()), k = s + '-' + N; if (k !== k0) { k0 = k; cu = rango(0.02, 1.6, 0.02, t => finito(s, N, t)); } const f = finito(s, N, c.t()); lec.innerHTML = lineas([['N', '10^' + fmt(c.n(), 1)], ['N₀/N', fmt(f, 4)], ['con N infinito', fmt(lim(s, c.t()), 4)], ['1 − z', (1 / (1 + f * N)).toExponential(1).replace('.', ',')]]); dib.redibujar(); }
    mostrar();
  }

  const D = document.getElementById('sim-nube');
  if (D) {
    const lec = D.querySelector('#nube-lectura'), c = controles(D, [['t', 'p-t', 2], ['n', 'p-n', 1]], () => mostrar()); let cu = [], th = [];
    const dib = MF.lienzo(D.querySelector('.lienzo'), (ctx, W, H, col) => { const m = Math.max(...cu.map(q => q[1])) * 1.08, P = panel(ctx, col, { x0: 46, x1: W - 14, y0: H - 40, y1: 26, a: -4, b: 4, c: 0, d: m, tx: [-4, -2, 0, 2, 4], ty: [0], etX: 'x, en anchos térmicos a T_c', etY: 'densidad integrada' }); ctx.globalAlpha = 0.18; ctx.fillStyle = col.acc; ctx.beginPath(); ctx.moveTo(P.X(-4), P.Y(0)); th.forEach(q => ctx.lineTo(P.X(q[0]), P.Y(q[1]))); ctx.lineTo(P.X(4), P.Y(0)); ctx.fill(); ctx.globalAlpha = 1; linea(ctx, P, th, col.acc, 1.6); linea(ctx, P, cu, col.warn, 2.2); });
    function mostrar() {
      const t = c.t(), N = Math.pow(10, c.n()), q = termo(3, t), e = q[0] >= 1 ? 0 : Math.log(q[0]), w = Math.pow(Z[3] / N, 1 / 6) / Math.SQRT2, nx = 1 - q[1], g3 = g(3, e);
      /* integrada en dos direcciones: g_{5/2}(z e^{-x²/2τ}); norma ∫ = √(2πτ) g_3 */
      const T1 = x => nx * g(2.5, Math.min(-1e-9, e - x * x / 2 / t)) / g3 / Math.sqrt(2 * Math.PI * t), G1 = x => q[1] * Math.exp(-x * x / 2 / w / w) / Math.sqrt(2 * Math.PI) / w;
      th = rango(-4, 4, 0.05, T1); cu = rango(-4, 4, 0.02, x => T1(x) + G1(x)); lec.innerHTML = lineas([['condensado', fmt(100 * q[1], 1) + ' %'], ['kT_c/ħω', fmt(Math.pow(N / Z[3], 1 / 3), 1)], ['ancho del pico / de la nube', fmt(w / Math.sqrt(t), 3)]]); dib.redibujar();
    }
    mostrar();
  }
})();
