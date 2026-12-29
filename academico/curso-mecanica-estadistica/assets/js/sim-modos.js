/* Clase 15 · simulaciones: #sim-planck, #sim-solido, #sim-cadena.  MF.modos deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim;
  if (!T) return;
  const { fmt, panel, curva, linea, punto, vertical, horizontal, controles, lineas } = T;
  const E = x => { if (x < 1e-4) return 1; if (x > 700) return 0; const s = Math.sinh(x / 2); return x * x / 4 / s / s; };
  const simp = (f, a, b, n) => { const h = (b - a) / n; let s = f(a) + f(b); for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(a + i * h); return s * h / 3; };
  /* calor específico sobre el clásico: ∫0^1 d y^{d-1} E(y/t) dy */
  const debye = (d, t) => { const L = Math.min(1, 45 * t); return simp(y => d * Math.pow(y, d - 1) * E(y / t), 1e-9, L, 200); };
  const ramas = (r, q) => { const m = 1 + 1 / r, s = Math.sqrt(Math.max(0, 1 - 4 * r / (1 + r) / (1 + r) * Math.sin(q) * Math.sin(q))); return [Math.sqrt(Math.max(0, m * (1 - s))), Math.sqrt(m * (1 + s))]; };
  const cadena = (r, t) => { let s = 0; const n = 240; for (let i = 0; i < n; i++) { const w = ramas(r, (i + 0.5) / n * Math.PI / 2); s += E(w[0] / t) + E(w[1] / t); } return s / 2 / n; };
  /* fracción de la energía por debajo de λT (en m K) */
  const fraccion = l => { const x = 0.0143877688 / l; if (x > 60) return 0; return simp(y => y * y * y / Math.expm1(y), x, x + 45, 600) * 15 / Math.pow(Math.PI, 4); };
  MF.modos = { debye, ramas, cadena, fraccion };

  const A = document.getElementById('sim-planck');
  if (A) {
    const lec = A.querySelector('#planck-lectura'), c = controles(A, [['t', 'p-t', 0]], () => mostrar()), B = (l, t) => { const x = 0.0143877688 / (l * 1e-6 * t); return x > 600 ? 0 : 1 / Math.pow(l, 5) / Math.expm1(x); };
    const dib = MF.lienzo(A.querySelector('.lienzo'), (ctx, W, H, col) => { const t = c.t(), lm = 2897.77 / t, m = B(lm, t), P = panel(ctx, col, { x0: 40, x1: W - 14, y0: H - 40, y1: 26, a: 0, b: 3, c: 0, d: 1.08, tx: [0, 0.5, 1, 1.5, 2, 2.5, 3], dx: 1, ty: [0], etX: 'longitud de onda (μm)', etY: 'radiancia / máximo' }); [['#6a4dff', 0.38, 0.45], ['#2f8fff', 0.45, 0.5], ['#35c759', 0.5, 0.57], ['#ffd21f', 0.57, 0.6], ['#ff8a1f', 0.6, 0.65], ['#ff3b30', 0.65, 0.75]].forEach(q => { ctx.globalAlpha = 0.35; ctx.fillStyle = q[0]; ctx.fillRect(P.X(q[1]), P.m.y1, P.X(q[2]) - P.X(q[1]), P.m.y0 - P.m.y1); }); ctx.globalAlpha = 1; curva(ctx, P, l => B(l, t) / m, 0.05, 3, col.acc, false, 2.6); if (lm < 3) punto(ctx, P, lm, 1, col.warn); });
    function mostrar() { const t = c.t(); lec.innerHTML = lineas([['máximo', fmt(2897.77e3 / t, 0) + ' nm'], ['potencia', (5.670374e-8 * Math.pow(t, 4) / 1e6).toPrecision(3).replace('.', ',') + ' MW/m²'], ['en el visible', fmt(100 * (fraccion(0.75e-6 * t) - fraccion(0.38e-6 * t)), 1) + ' %']]); dib.redibujar(); }
    mostrar();
  }

  const B = document.getElementById('sim-solido');
  if (B) {
    let k0 = 0, cu = [], ce = []; const lec = B.querySelector('#solido-lectura'), c = controles(B, [['t', 'd-t', 2], ['d', 'd-d', 0]], () => mostrar()), wE = d => Math.sqrt(d / (d + 2)), coef = [0, Math.PI * Math.PI / 3, 14.4247, 77.9273];
    const dib = MF.lienzo(B.querySelector('.lienzo'), (ctx, W, H, col) => {
      const h = Math.floor(H * 0.6), t = c.t(), d = c.d(); let P = panel(ctx, col, { x0: 46, x1: W - 14, y0: h - 30, y1: 24, a: 0, b: 1.5, c: 0, d: 1.08, tx: [0, 0.5, 1, 1.5], dx: 1, ty: [0, 0.5, 1], dy: 1, etX: 'T/θ_D', etY: 'C / clásico' }); curva(ctx, P, s => Math.min(1.2, coef[d] * Math.pow(s, d)), 0, Math.pow(1.05 / coef[d], 1 / d), col['ink-2'], true, 1.4); linea(ctx, P, ce, col.warn, 1.8); linea(ctx, P, cu, col.acc, 2.6); punto(ctx, P, t, debye(d, t), col.acc);
      P = panel(ctx, col, { x0: 46, x1: W - 14, y0: H - 38, y1: h + 22, a: 0, b: 1, c: 0, d: d === 1 ? 1.4 : d * 1.08, tx: [0, 0.5, 1], dx: 1, ty: [0], etX: 'ω/ω_D', etY: 'modos (gris) y activos' }); const D = y => d * Math.pow(y, d - 1); ctx.fillStyle = col['ink-2']; ctx.globalAlpha = 0.18; ctx.beginPath(); ctx.moveTo(P.X(0), P.Y(0)); for (let i = 0; i <= 60; i++) ctx.lineTo(P.X(i / 60), P.Y(D(i / 60))); ctx.lineTo(P.X(1), P.Y(0)); ctx.fill(); ctx.fillStyle = col.acc; ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.moveTo(P.X(0), P.Y(0)); for (let i = 0; i <= 120; i++) ctx.lineTo(P.X(i / 120), P.Y(D(i / 120) * E(i / 120 / t))); ctx.lineTo(P.X(1), P.Y(0)); ctx.fill(); ctx.globalAlpha = 1;
    });
    function mostrar() { const d = c.d(); if (d !== k0) { k0 = d; cu = []; ce = []; for (let t = 0.005; t < 1.51; t += 0.015) { cu.push([t, debye(d, t)]); ce.push([t, E(wE(d) / t)]); } } lec.innerHTML = lineas([['Debye', fmt(debye(d, c.t()), 4)], ['Einstein', fmt(E(wE(d) / c.t()), 4)], ['ley de T^' + d, fmt(coef[d] * Math.pow(c.t(), d), 4)]]); dib.redibujar(); }
    mostrar();
  }

  const D = document.getElementById('sim-cadena');
  if (D) {
    let k0 = 0, cu = []; const lec = D.querySelector('#cadena-lectura'), c = controles(D, [['r', 'c-r', 0], ['t', 'c-t', 2]], () => mostrar());
    const dib = MF.lienzo(D.querySelector('.lienzo'), (ctx, W, H, col) => {
      const w = Math.floor(W * 0.42), r = c.r(); let P = panel(ctx, col, { x0: 40, x1: w, y0: H - 40, y1: 26, a: 0, b: 1.571, c: 0, d: 2.1, tx: [0, 0.8, 1.571], dx: 1, ty: [0, 1, 2], etX: 'ka', etY: 'ω/√(K/m)' }); curva(ctx, P, q => ramas(r, q)[0], 0, 1.571, col.acc, false, 2.4); curva(ctx, P, q => ramas(r, q)[1], 0, 1.571, col.warn, false, 2.4); if (c.t() < 2.1) horizontal(ctx, P.Y(c.t()), P.m.x0, P.m.x1, col['ink-2']);
      P = panel(ctx, col, { x0: w + 46, x1: W - 14, y0: H - 40, y1: 26, a: 0, b: 2, c: 0, d: 1.08, tx: [0, 1, 2], ty: [0, 0.5, 1], dy: 1, etX: 'kT/ħ√(K/m)', etY: 'C/2Nk' }); linea(ctx, P, cu, col.acc, 2.6); punto(ctx, P, c.t(), cadena(r, c.t()), col.warn);
    });
    function mostrar() { const r = c.r(); if (r !== k0) { k0 = r; cu = [[0, 0]]; for (let t = 0.01; t < 2.01; t += t < 0.3 ? 0.01 : 0.04) cu.push([t, cadena(r, t)]); } const a = ramas(r, Math.PI / 2); lec.innerHTML = lineas([['techo acústico', fmt(a[0], 3)], ['piso óptico', fmt(a[1], 3)], ['hueco', fmt(a[1] - a[0], 3)], ['C/2Nk', fmt(cadena(r, c.t()), 3)]]); dib.redibujar(); }
    mostrar();
  }
})();
