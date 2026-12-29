/* Clase 12 · simulaciones: #sim-escalon, #sim-llenar, #sim-tabique.  MF.fermi deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim, Q = MF && MF.cuant;
  if (!T || !Q) return;
  const { fmt, panel, curva, linea, punto, vertical, horizontal, controles, lineas } = T;
  const G = x => Math.exp(T.lnGamma(x)), ocup = x => 1 / (Math.exp(Math.min(700, x)) + 1);
  /* βμ a N fijo, para Σ ∝ ε^α y t = kT/ε_F */
  const xi = (a, t) => t < 0.04 ? 1 / t - Math.PI * Math.PI / 6 * (a - 1) * t : a === 1 ? 1 / t + Math.log(1 - Math.exp(-1 / t)) : Q.invertir(x => G(a + 1) * Math.pow(t, a) * Q.fermi(a, x), 1, -30, 60);
  /* P λ³/kT, en función de y = nλ³ y la degeneración */
  const presion = (y, g) => { const x = Q.invertir(e => g * Q.fermi(1.5, e), y, -30, 200); return g * Q.fermi(2.5, x); };
  /* V1/V2 con igual N, masa, T y P; t = kT/ε_F1(T=0) */
  const cociente = (g1, g2, t) => {
    const r0 = Math.pow(g2 / g1, 0.4); if (g1 === g2) return 1;
    if (t < 0.03) return r0 * (1 - Math.PI * Math.PI / 4 * t * t * (r0 * r0 - 1));
    const y1 = g1 * 4 / 3 / Math.sqrt(Math.PI) * Math.pow(t, -1.5), p = presion(y1, g1), x2 = Q.invertir(e => g2 * Q.fermi(2.5, e), p, -30, 200); return g2 * Q.fermi(1.5, x2) / y1;
  };
  /* bola de estados: n² ordenados de menor a mayor */
  const capas = () => { const c = new Map(), M = 13; for (let i = -M; i <= M; i++) for (let j = -M; j <= M; j++) for (let k = -M; k <= M; k++) { const s = i * i + j * j + k * k; if (s <= M * M) c.set(s, (c.get(s) || 0) + 1); } return [...c].sort((a, b) => a[0] - b[0]); };
  const K = capas();
  const bola = (N, g) => { let q = N, e = 0, u = 0; for (const [s, d] of K) { const m = Math.min(q, g * d); if (m <= 0) break; e += m * s; u = s; q -= m; } return { ef: u, media: e / N, teo: Math.pow(3 * N / 4 / Math.PI / g, 2 / 3) }; };
  MF.fermi = { xi, cociente, bola };

  const A = document.getElementById('sim-escalon');
  if (A) {
    const GE = [['línea', 0.5], ['caja', 1.5], ['plano', 1], ['trampa', 3]];
    const lec = A.querySelector('#escalon-lectura'), c = controles(A, [['t', 'f-t', 2], ['a', 'f-a', 0, v => GE[v][0]]], () => mostrar());
    const cu = GE.map(([, a]) => { const p = []; for (let t = 0.02; t < 1.61; t += 0.04) p.push([t, t * xi(a, t)]); return p; });
    const dib = MF.lienzo(A.querySelector('.lienzo'), (ctx, W, H, col) => {
      const t = c.t(), a = GE[c.a()][1], x = xi(a, t), h0 = Math.floor(H * 0.5);
      const P = panel(ctx, col, { x0: 46, x1: W - 14, y0: h0 - 34, y1: 26, a: 0, b: 2.5, c: 0, d: 1.1, tx: [0, 1, 2], ty: [0, 0.5, 1], dy: 1, etX: 'ε/ε_F', etY: 'ocupación' });
      ctx.save(); ctx.fillStyle = col.acc; ctx.globalAlpha = 0.18; ctx.beginPath(); ctx.moveTo(P.X(0), P.m.y0); for (let i = 0; i <= 200; i++) { const e = 2.5 * i / 200; ctx.lineTo(P.X(e), P.Y(ocup(e / t - x))); } ctx.lineTo(P.X(2.5), P.m.y0); ctx.fill(); ctx.restore();
      curva(ctx, P, e => ocup(e / t - x), 0, 2.5, col.acc, false, 2.4); if (t * x > 0) vertical(ctx, P.X(t * x), P.m.y0, P.m.y1, col.warn);
      const R = panel(ctx, col, { x0: 46, x1: W - 14, y0: H - 40, y1: h0 + 30, a: 0, b: 1.6, c: -1, d: 1.6, tx: [0, 0.5, 1, 1.5], dx: 1, ty: [-1, 0, 1], etX: 'kT/ε_F', etY: 'μ/ε_F' });
      horizontal(ctx, R.Y(0), R.m.x0, R.m.x1, col['ink-2']); curva(ctx, R, s => 1 - Math.PI * Math.PI / 6 * (a - 1) * s * s, 0, 1.6, col['ink-2'], true, 1.4); linea(ctx, R, [[0, 1], ...cu[c.a()]], col.warn, 2.2); punto(ctx, R, t, t * x, col.warn);
    });
    function mostrar() { const t = c.t(), a = GE[c.a()][1]; lec.innerHTML = lineas([['α', fmt(a, 1)], ['μ/ε_F', fmt(t * xi(a, t), 3)], ['primera corrección', fmt(1 - Math.PI * Math.PI / 6 * (a - 1) * t * t, 3)], ['fugacidad', xi(a, t) > 9 ? 'más de 8000' : fmt(Math.exp(xi(a, t)), 3)]]); dib.redibujar(); }
    mostrar();
  }

  const B = document.getElementById('sim-llenar');
  if (B) {
    const lec = B.querySelector('#llenar-lectura'), c = controles(B, [['n', 'l-n', 0], ['g', 'l-g', 0]], () => mostrar());
    const dib = MF.lienzo(B.querySelector('.lienzo'), (ctx, W, H, col) => {
      const b = bola(c.n(), c.g()), h = H - 10, L = Math.max(3.5, Math.sqrt(b.ef) + 2), e = Math.min(W, h) / 2 / L, X = i => W / 2 + e * i, Y = j => h / 2 - e * j, M = Math.floor(L);
      for (let i = -M; i <= M; i++) for (let j = -M; j <= M; j++) { const d = i * i + j * j <= b.ef; ctx.fillStyle = d ? col.acc : col['ink-2']; ctx.globalAlpha = d ? 0.9 : 0.35; ctx.beginPath(); ctx.arc(X(i), Y(j), Math.max(1, Math.min(6, e * (d ? 0.3 : 0.12))), 0, 2 * Math.PI); ctx.fill(); }
      ctx.globalAlpha = 1; ctx.strokeStyle = col.warn; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(X(0), Y(0), Math.max(1, e * Math.sqrt(b.teo)), 0, 2 * Math.PI); ctx.stroke();
      T.rotulo(ctx, 'kx', W / 2 + Math.min(W, h) / 2 - 20, h / 2 + 16, col['ink-2']); T.rotulo(ctx, 'ky', W / 2 + 8, 16, col['ink-2']);
    });
    function mostrar() { const b = bola(c.n(), c.g()); lec.innerHTML = lineas([['ε_F contada, en h²/2mL²', fmt(b.ef, 0)], ['fórmula (círculo)', fmt(b.teo, 2)], ['energía media contada', fmt(b.media, 2)], ['media / ε_F de la fórmula', fmt(b.media / b.teo, 3)]]); dib.redibujar(); }
    mostrar();
  }

  const D = document.getElementById('sim-tabique');
  if (D) {
    const lec = D.querySelector('#tabique-lectura'), c = controles(D, [['a', 't-a', 0], ['b', 't-b', 0], ['t', 't-t', 2]], () => mostrar());
    let cu = [], g0 = '';
    const dib = MF.lienzo(D.querySelector('.lienzo'), (ctx, W, H, col) => {
      const q = cociente(c.a(), c.b(), c.t()), h0 = Math.floor(H * 0.36), x0 = 20, x1 = W - 20, xt = x0 + (x1 - x0) * q / (1 + q), r = T.azar(2);
      ctx.strokeStyle = col['ink-2']; ctx.lineWidth = 2; ctx.strokeRect(x0, 14, x1 - x0, h0 - 28);
      for (let i = 0; i < 80; i++) { const iz = i < 40, a = iz ? x0 + 6 : xt + 8, b = iz ? xt - 8 : x1 - 6; ctx.fillStyle = iz ? col.acc : col.warn; ctx.beginPath(); ctx.arc(a + (b - a) * r(), 20 + (h0 - 40) * r(), 3, 0, 2 * Math.PI); ctx.fill(); }
      ctx.fillStyle = col.ink || col['ink-2']; ctx.fillRect(xt - 3, 14, 6, h0 - 28);
      const m = Math.max(1.1, ...cu.map(p => p[1])) * 1.05, n = Math.min(0.9, ...cu.map(p => p[1])) * 0.95;
      const P = panel(ctx, col, { x0: 46, x1: W - 14, y0: H - 40, y1: h0 + 26, a: 0, b: 2, c: n, d: m, tx: [0, 0.5, 1, 1.5, 2], dx: 1, ty: [1, +m.toFixed(1) - 0.1], dy: 2, etX: 'kT/ε_F1', etY: 'V₁/V₂' });
      const r0 = Math.pow(c.b() / c.a(), 0.4); curva(ctx, P, s => r0 * (1 - Math.PI * Math.PI / 4 * s * s * (r0 * r0 - 1)), 0, 2, col['ink-2'], true, 1.4); linea(ctx, P, cu, col.acc, 2.4); punto(ctx, P, c.t(), q, col.warn);
    });
    function mostrar() { const k = c.a() + '-' + c.b(); if (k !== g0) { g0 = k; cu = [[0, Math.pow(c.b() / c.a(), 0.4)]]; for (let t = 0.02; t < 2.01; t += 0.06) cu.push([t, cociente(c.a(), c.b(), t)]); } const r0 = Math.pow(c.b() / c.a(), 0.4), t = c.t(); lec.innerHTML = lineas([['V₁/V₂ exacto', fmt(cociente(c.a(), c.b(), t), 3)], ['a T = 0', fmt(r0, 3)], ['con la primera corrección', fmt(r0 * (1 - Math.PI * Math.PI / 4 * t * t * (r0 * r0 - 1)), 3)]]); dib.redibujar(); }
    mostrar();
  }
})();
