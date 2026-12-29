/* Clase 13 · simulaciones: #sim-bandas, #sim-landau, #sim-chis.  MF.magneto deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim, Q = MF && MF.cuant;
  if (!T || !Q) return;
  const { fmt, panel, curva, linea, punto, vertical, horizontal, controles, lineas } = T;
  const G = x => Math.exp(T.lnGamma(x)), ocup = x => x > 700 ? 0 : 1 / (Math.exp(x) + 1);
  /* N± / N con energías en unidades de ε_F0; devuelve [μ, N+/N, N−/N] */
  function espin(a, b, t) {
    const n = m => [b, -b].map(s => { const e = m + s; return t < 0.005 ? (e > 0 ? Math.pow(e, a) / 2 : 0) : G(a + 1) * Math.pow(t, a) * Q.fermi(a, e / t) / 2; });
    const m = Q.invertir(x => { const q = n(x); return q[0] + q[1]; }, 1, -b - 30 * t - 0.01, 3 + b); return [m, ...n(m)];
  }
  /* Magnetización orbital en el plano, en unidades de N μ_B; x = B1/B, t = kT/ε_F0. ε_F0 = 2 μ_B B1 */
  function orbital(x, t) {
    const hw = 1 / x, g = 1 / x, L = Math.min(4000, Math.ceil(x * (1 + 40 * t) + 6)); /* ħω_c/ε_F0 = B/B1; G/N = B/B1 */
    const N = m => { let s = 0; for (let j = 0; j < L; j++) s += g * ocup((hw * (j + 0.5) - m) / t); return s; };
    const m = Q.invertir(N, 1, -40 * t - 1, 6);
    /* lnZ = G Σ ln(1+e^{(m−ε)/t});  M = t ∂_B lnZ a z fijo, B en unidades de B1: M/(Nμ_B) = 2 ∂_B(...) */
    let a = 0, b = 0; for (let j = 0; j < L; j++) { const u = (m - hw * (j + 0.5)) / t; a += u > 30 ? u : Math.log(1 + Math.exp(u)); b += ocup(-u) * (j + 0.5); }
    return [m, 2 * (t * a - g * b)];
  }
  /* χ_P ε_F/(N μ²) */
  const pauli = (a, t) => { if (t < 0.04) return a * (1 - Math.PI * Math.PI / 6 * (a - 1) * t * t); if (a === 1) return 1 - Math.exp(-1 / t); const x = Q.invertir(e => G(a + 1) * Math.pow(t, a) * Q.fermi(a, e), 1, -30, 60); return Q.fermi(a - 1, x) / Q.fermi(a, x) / t; };
  MF.magneto = { espin, orbital, pauli };

  const A = document.getElementById('sim-bandas');
  if (A) {
    const GE = [['plano', 1], ['caja', 1.5], ['trampa', 3]];
    const lec = A.querySelector('#bandas-lectura'), c = controles(A, [['b', 'b-b', 2], ['t', 'b-t', 2], ['a', 'b-a', 0, v => GE[v][0]]], () => mostrar());
    let cu = [], g0 = '';
    const dib = MF.lienzo(A.querySelector('.lienzo'), (ctx, W, H, col) => {
      const a = GE[c.a()][1], b = c.b(), t = c.t(), [m] = espin(a, b, t), h0 = Math.floor(H * 0.55), e0 = -1.25, e1 = 2.4, Y = e => h0 - 24 - (e - e0) / (e1 - e0) * (h0 - 40), x0 = W / 2, d = e => e > 0 ? Math.pow(e, a - 1) : 0, esc = (W / 2 - 24) / Math.max(1, d(e1 + 0.1));
      [[-1, -b, col.acc], [1, b, col.warn]].forEach(([s, f, k]) => {
        for (let i = 0; i < 150; i++) { const e = e0 + (e1 - e0) * i / 150, w = Math.min(W / 2 - 10, esc * d(e - f)); if (w <= 0) continue; const o = t < 0.005 ? (e < m ? 1 : 0) : ocup((e - m) / t); ctx.globalAlpha = 0.08 + 0.55 * o; ctx.fillStyle = k; ctx.fillRect(s < 0 ? x0 - w : x0, Y(e) - (h0 - 40) / 150, w, (h0 - 40) / 150 + 0.5); }
      });
      ctx.globalAlpha = 1; ctx.strokeStyle = col['ink-2']; ctx.beginPath(); ctx.moveTo(x0, 10); ctx.lineTo(x0, h0 - 20); ctx.stroke(); horizontal(ctx, Y(m), 10, W - 10, col.ink || col['ink-2']);
      T.rotulo(ctx, 'paralelos', 12, h0 - 6, col.acc); T.rotulo(ctx, 'antiparalelos', W - 12, h0 - 6, col.warn, 'right'); T.rotulo(ctx, 'potencial químico', W - 12, Y(m) - 5, col['ink-2'], 'right');
      const P = panel(ctx, col, { x0: 46, x1: W - 14, y0: H - 40, y1: h0 + 26, a: 0, b: 1.2, c: 0, d: 1.08, tx: [0, 0.4, 0.8, 1.2], dx: 1, ty: [0, 0.5, 1], dy: 1, etX: 'μB/ε_F0', etY: 'M/Nμ' }); linea(ctx, P, cu, col.acc, 2.4); punto(ctx, P, b, cu.length ? (q => q[1] - q[2])(espin(a, b, t)) : 0, col.warn);
    });
    function mostrar() { const a = GE[c.a()][1], t = c.t(), k = a + '-' + t; if (k !== g0) { g0 = k; cu = []; for (let b = 0; b < 1.21; b += 0.03) { const q = espin(a, b, t); cu.push([b, q[1] - q[2]]); } } const q = espin(a, c.b(), t); lec.innerHTML = lineas([['μ químico/ε_F0', fmt(q[0], 3)], ['paralelos', fmt(100 * q[1], 1) + ' %'], ['M/Nμ', fmt(q[1] - q[2], 3)], ['campo débil, χB', fmt(pauli(a, t) * c.b(), 3)], ['satura en μB/ε_F0', fmt(Math.pow(2, 1 / a - 1), 2)]]); dib.redibujar(); }
    mostrar();
  }

  const B = document.getElementById('sim-landau');
  if (B) {
    let cu = [], g0 = -1; const lec = B.querySelector('#landau-lectura'), c = controles(B, [['x', 'n-x', 2], ['t', 'n-t', 3]], () => mostrar());
    const dib = MF.lienzo(B.querySelector('.lienzo'), (ctx, W, H, col) => {
      const x = c.x(), t = c.t(), [m] = orbital(x, t), w = Math.min(150, W * 0.28), e1 = 2, Y = e => H - 40 - e / e1 * (H - 60);
      for (let j = 0; (j + 0.5) / x < e1; j++) { const e = (j + 0.5) / x, o = ocup((e - m) / t); ctx.strokeStyle = col['ink-2']; ctx.lineWidth = 1; ctx.strokeRect(30, Y(e) - 4, w - 30, 8); ctx.fillStyle = col.acc; ctx.fillRect(30, Y(e) - 4, (w - 30) * o, 8); }
      horizontal(ctx, Y(m), 20, w + 8, col.warn); T.rotulo(ctx, 'niveles', 30, H - 14, col['ink-2']);
      const P = panel(ctx, col, { x0: w + 60, x1: W - 14, y0: H - 40, y1: 26, a: 0.6, b: 6, c: -1.1, d: 1.1, tx: [1, 2, 3, 4, 5, 6], ty: [-1, 0, 1], etX: 'B₁/B', etY: 'M/Nμ_B' }); horizontal(ctx, P.Y(0), P.m.x0, P.m.x1, col['ink-2']); linea(ctx, P, cu, col.acc, 2); punto(ctx, P, x, orbital(x, t)[1], col.warn);
    });
    function mostrar() { const t = c.t(), x = c.x(); if (t !== g0) { g0 = t; cu = []; for (let s = 0.6; s <= 6.001; s += 0.03) cu.push([s, orbital(s, t)[1]]); } const o = orbital(x, t); lec.innerHTML = lineas([['niveles llenos, ν = B₁/B', fmt(x, 2)], ['separación, en ε_F0', fmt(1 / x, 3)], ['kT/separación', fmt(t * x, 3)], ['M/Nμ_B', fmt(o[1], 3)], ['Landau, campo débil', fmt(-(1 - Math.exp(-1 / t)) / 6 / x, 3)]]); dib.redibujar(); }
    mostrar();
  }

  const D = document.getElementById('sim-chis');
  if (D) {
    let cu = [], g0 = ''; const lec = D.querySelector('#chis-lectura'), c = controles(D, [['t', 'c-t', 2], ['m', 'c-m', 1], ['a', 'c-a', 0, v => v ? 'plano' : 'caja']], () => mostrar());
    const al = () => c.a() ? 1 : 1.5, r = () => c.m() * c.m() / 3;
    const dib = MF.lienzo(D.querySelector('.lienzo'), (ctx, W, H, col) => {
      const lo = -Math.max(0.6, 1.6 * r()), P = panel(ctx, col, { x0: 46, x1: W - 14, y0: H - 40, y1: 26, a: 0, b: 3, c: lo, d: 1.7, tx: [0, 1, 2, 3], ty: [Math.ceil(lo), 0, 1].filter((v, i, a) => a.indexOf(v) === i), etX: 'kT/ε_F', etY: 'χ ε_F/Nμ_B²' }); horizontal(ctx, P.Y(0), P.m.x0, P.m.x1, col['ink-2']);
      linea(ctx, P, cu, col.acc, 2); linea(ctx, P, cu.map(q => [q[0], -r() * q[1]]), col.warn, 2); linea(ctx, P, cu.map(q => [q[0], (1 - r()) * q[1]]), col.ink || col['ink-2'], 3); curva(ctx, P, s => 1 / s, 0.62, 3, col['ink-2'], true, 1.4); punto(ctx, P, c.t(), (1 - r()) * pauli(al(), c.t()), col.ink || col['ink-2']);
      T.rotulo(ctx, 'espín', P.X(1.3), P.Y(1.02), col.acc); T.rotulo(ctx, 'órbita', P.X(1.3), P.Y(-r() * 0.75) + 18, col.warn);
    });
    function mostrar() { if (al() !== g0) { g0 = al(); cu = []; for (let t = 0; t < 3.01; t += 0.05) cu.push([t, pauli(al(), t)]); } const p = pauli(al(), c.t()); lec.innerHTML = lineas([['espín', fmt(p, 3)], ['órbita', fmt(-r() * p, 3)], ['total', fmt((1 - r()) * p, 3)], ['el gas es', Math.abs(1 - r()) < 0.02 ? 'casi neutro' : r() < 1 ? 'paramagnético' : 'diamagnético']]); dib.redibujar(); }
    mostrar();
  }
})();
