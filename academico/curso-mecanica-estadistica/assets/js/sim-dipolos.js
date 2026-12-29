/* Clase 08 · simulaciones: #sim-langevin, #sim-dimero, #sim-calor.  MF.dipolos deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim;
  if (!T) return;
  const { fmt, panel, curva, linea, barras, punto, vertical, horizontal, rotulo, controles, lineas } = T;
  const L = x => Math.abs(x) < 0.05 ? x / 3 - x * x * x / 45 : 1 / Math.tanh(x) - 1 / x;
  const dL = x => Math.abs(x) < 0.05 ? 1 / 3 - x * x / 15 : 1 / (x * x) - 1 / Math.pow(Math.sinh(x), 2);
  /* cos θ con densidad ∝ exp(x c) en [−1, 1], por inversión */
  const coseno = (x, r) => { const u = r(); if (Math.abs(x) < 1e-6) return 2 * u - 1; const a = Math.abs(x), c = 1 + Math.log(u + (1 - u) * Math.exp(-2 * a)) / a; return x > 0 ? c : -c; };
  /* probabilidad de que el oscilador entregue n cuantos al sistema 1; t = kT/ħω */
  const calor = (n, t1, t2) => { const a = Math.exp(-1 / t1), b = Math.exp(-1 / t2); return (1 - a) * (1 - b) / (1 - a * b) * (n >= 0 ? Math.pow(b, n) : Math.pow(a, -n)); };
  MF.dipolos = { L, dL, coseno, calor };
  function flecha(ctx, x, y, dx, dy, c1, c2, g) { ctx.strokeStyle = c1; ctx.lineWidth = g || 1.6; ctx.beginPath(); ctx.moveTo(x - dx, y + dy); ctx.lineTo(x + dx, y - dy); ctx.stroke(); ctx.fillStyle = c2; ctx.beginPath(); ctx.arc(x + dx, y - dy, 2.4, 0, 2 * Math.PI); ctx.fill(); }

  const A = document.getElementById('sim-langevin');
  if (A) {
    const M = 300; let r = T.azar(2), est = [], n = 0, s1 = 0, s2 = 0, meta = 0;
    const lec = A.querySelector('#langevin-lectura'), c = controles(A, [['x', 'd-x', 1]], () => cero());
    const dib = MF.lienzo(A.querySelector('.lienzo'), (ctx, W, H, col) => {
      const h0 = Math.floor(H * 0.42), k = 20, f = 6, dx = (W - 24) / k, dy = (h0 - 10) / f, l = Math.max(2, Math.min(dx, dy) * 0.42);
      for (let i = 0; i < k * f; i++) { const [q, g] = est[i]; flecha(ctx, 12 + (i % k + 0.5) * dx, 6 + (Math.floor(i / k) + 0.5) * dy, l * Math.sqrt(1 - q * q) * Math.cos(g), l * q, col.acc, col.warn); }
      const p = panel(ctx, col, { x0: 46, x1: W - 14, y0: H - 42, y1: h0 + 32, a: 0, b: 8, c: -0.05, d: 1.03, tx: [0, 2, 4, 6, 8], ty: [0, 0.5, 1], dy: 1, etX: 'μB/kT', etY: 'M/μ' });
      curva(ctx, p, x => x / 3, 0, 3, col['ink-2'], true, 1.4); curva(ctx, p, L, 0, 8, col.acc); punto(ctx, p, c.x(), n ? s1 / n / M : L(c.x()), col.warn);
    });
    function sortear() { const x = c.x(); est = Array.from({ length: M }, () => [coseno(x, r), 2 * Math.PI * r()]); }
    function paso() { const x = c.x(); let s = 0; for (let i = 0; i < M; i++) { const q = coseno(x, r); est[i] = [q, 2 * Math.PI * r()]; s += q; } n++; s1 += s; s2 += s * s; }
    const reloj = T.reloj(() => { for (let i = 0; i < 25 && n < meta; i++) paso(); mostrar(); return n < meta; });
    function mostrar() {
      const x = c.x();
      lec.innerHTML = lineas([['muestras', fmt(n, 0)], ['M/μ medida', n ? fmt(s1 / n / M, 4) : '…'], ['Langevin', fmt(L(x), 4)], ['varianza de m, por dipolo', n > 1 ? fmt((s2 / n - s1 / n * (s1 / n)) / M, 3) : '…'], ['pendiente de la curva', fmt(dL(x), 3)]]) + '<br><small>Varianza en unidades de μ². A x = 0 es χkT/μ².</small>';
      dib.redibujar();
    }
    function cero() { reloj.parar(); r = T.azar(2); n = s1 = s2 = meta = 0; sortear(); mostrar(); }
    A.querySelector('#d-ir').addEventListener('click', () => { if (n >= 20000) return; meta = Math.min(20000, meta + 5000); if (T.quieto) { while (n < meta) paso(); mostrar(); } else reloj.andar(); });
    A.querySelector('#d-cero').addEventListener('click', cero);
    cero();
  }

  const B = document.getElementById('sim-dimero');
  if (B) {
    const lec = B.querySelector('#dimero-lectura'), c = controles(B, [['k', 'p-k', 1]], () => correr());
    const dib = MF.lienzo(B.querySelector('.lienzo'), (ctx, W, H, col) => {
      const h0 = Math.floor(H * 0.48), R = Math.max(10, h0 / 2 - 14), cx = W / 2, cy = h0 / 2 + 2, r = T.azar(6), K = c.k();
      ctx.strokeStyle = col['ink-2']; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 2 * Math.PI); ctx.stroke();
      ctx.globalAlpha = 0.75; for (let i = 0; i < 60; i++) { const q = coseno(K, r), g = 2 * Math.PI * r(), X = cx + R * Math.sqrt(1 - q * q) * Math.cos(g), Y = cy - R * q; ctx.strokeStyle = col.acc; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(X, Y); ctx.stroke(); ctx.fillStyle = col.acc; ctx.beginPath(); ctx.arc(X, Y, 2.6, 0, 2 * Math.PI); ctx.fill(); }
      ctx.globalAlpha = 1; ctx.strokeStyle = col.warn; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy - R); ctx.stroke(); rotulo(ctx, 'dipolo 1', cx + 10, cy - R - 2, col.warn);
      const p = panel(ctx, col, { x0: 46, x1: W - 14, y0: H - 42, y1: h0 + 32, a: -12, b: 12, c: 0, d: 1.45, tx: [-12, -6, 0, 6, 12], ty: [0, 0.67, 1.33], dy: 2, etX: 'K', etY: 'χ kT/μ₀² del par' });
      horizontal(ctx, p.Y(2 / 3), p.m.x0, p.m.x1, col['ink-2']); horizontal(ctx, p.Y(4 / 3), p.m.x0, p.m.x1, col['ink-2']);
      curva(ctx, p, k => 2 / 3 * (1 + L(k)), -12, 12, col.acc); punto(ctx, p, K, 2 / 3 * (1 + L(K)), col.warn);
    });
    function correr() {
      const K = c.k();
      lec.innerHTML = lineas([['⟨n₁·n₂⟩ = 𝓛(K)', fmt(L(K), 3)], ['χkT/μ₀²', fmt(2 / 3 * (1 + L(K)), 3)], ['dos libres', '0,667'], ['un dipolo de 2μ₀', '1,333'], ['E/kT', fmt(-K * L(K), 3)]]);
      dib.redibujar();
    }
    correr();
  }

  const D = document.getElementById('sim-calor');
  if (D) {
    const lec = D.querySelector('#calor-lectura'), c = controles(D, [['a', 'q-1', 1], ['b', 'q-2', 1]], () => correr());
    const dib = MF.lienzo(D.querySelector('.lienzo'), (ctx, W, H, col) => {
      const a = c.a(), b = c.b(), h0 = Math.floor(H * 0.55), N = 10, fav = [], con = []; let top = 0;
      for (let n = -N; n <= N; n++) { const y = calor(n, a, b); top = Math.max(top, y); (n * (b - a) >= 0 ? fav : con).push([n, y]); }
      const p = panel(ctx, col, { x0: 50, x1: W - 14, y0: h0 - 30, y1: 30, a: -N - 0.6, b: N + 0.6, c: 0, d: top * 1.08, tx: [-10, -5, 0, 5, 10], ty: [0, top], dy: 2, etX: 'Q/ħω', etY: 'probabilidad' });
      barras(ctx, p, fav, 0.8, col.acc, 0.7); barras(ctx, p, con, 0.8, col.warn, 0.7);
      const m = 1 / a - 1 / b, lim = Math.max(1, Math.abs(m) * N), q = panel(ctx, col, { x0: 50, x1: W - 14, y0: H - 40, y1: h0 + 34, a: 0, b: N + 0.6, c: -lim, d: lim, tx: [0, 5, 10], ty: [-lim, 0, lim], dy: 1, etX: 'Q/ħω', etY: 'ln P(Q)/P(−Q)' });
      horizontal(ctx, q.Y(0), q.m.x0, q.m.x1, col['ink-2']); curva(ctx, q, x => m * x, 0, N, col.acc, true, 1.4);
      for (let n = 1; n <= N; n++) punto(ctx, q, n, Math.log(calor(n, a, b) / calor(-n, a, b)), col.warn, 3.5);
    });
    function correr() {
      const a = c.a(), b = c.b(), n1 = 1 / Math.expm1(1 / a), n2 = 1 / Math.expm1(1 / b), s = 1 + n1 + n2;
      lec.innerHTML = lineas([['recibe calor', fmt(n2 / s, 3)], ['cede calor', fmt(n1 / s, 3)], ['no pasa nada', fmt(1 / s, 3)], ['calor medio, en ħω', fmt(n2 - n1, 3)], ['pendiente (β₁ − β₂)ħω', fmt(1 / a - 1 / b, 3)]]) + '<br><small>Q es lo que recibe el sistema 1.</small>';
      dib.redibujar();
    }
    correr();
  }
})();
