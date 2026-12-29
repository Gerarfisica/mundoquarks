/* Clase 09 · simulaciones: #sim-efusion, #sim-esfera, #sim-salida.  MF.flujos deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim;
  if (!T) return;
  const { fmt, panel, curva, linea, barras, punto, vertical, controles, lineas } = T;
  /* suma de k exponenciales: energía (en kT) de quien sale, k = 2 no relativista y k = 3 ultrarrelativista */
  const erlang = (k, r) => { let p = 1; for (let i = 0; i < k; i++) p *= 1 - r(); return -Math.log(p); };
  const normal = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
  /* integral de w^k e^(-w²) entre 0 y x, por Simpson */
  const bola = (k, x) => { const n = 200, h = x / n, f = w => Math.pow(w, k) * Math.exp(-w * w); let s = f(0) + f(x); for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(i * h); return s * h / 3; };
  const centro = t => { if (t < 0.15) return [1, 1]; const x = 1 / t, a = bola(2, x); return [4 / Math.sqrt(Math.PI) * a, bola(4, x) / a / 1.5]; };
  MF.flujos = { erlang, normal, centro };

  const A = document.getElementById('sim-efusion');
  if (A) {
    const N0 = 20000; let r, n, e, t, meta, tr, sal, esal;
    const lec = A.querySelector('#efusion-lectura'), c = controles(A, [['g', 'e-g', 0, v => v ? 'ultrarrelativista' : 'monoatómico común']], () => cero());
    /* tiempo en unidades de τ = 6V/A·raíz(2πm/kT₀) en el común, y de 6·4V/ac en el otro */
    const dib = MF.lienzo(A.querySelector('.lienzo'), (ctx, W, H, col) => {
      const u = c.g(), P = panel(ctx, col, { x0: 46, x1: W - 14, y0: H - 40, y1: 26, a: 0, b: 1, c: 0, d: 1.1, tx: [0, 0.25, 0.5, 0.75, 1], ty: [0, 0.5, 1], dx: 2, dy: 1, etX: 't/τ', etY: 'N/N₀ y T/T₀' });
      curva(ctx, P, s => u ? Math.exp(-6 * s) : Math.pow(1 + s, -6), 0, 1, col['ink-2'], true, 1.4); curva(ctx, P, s => u ? 1 : Math.pow(1 + s, -2), 0, 1, col['ink-2'], true, 1.4);
      linea(ctx, P, tr.map(q => [q[0], q[1]]), col.acc, 2.4); linea(ctx, P, tr.map(q => [q[0], q[2]]), col.warn, 2.4);
      T.rotulo(ctx, 'N', P.X(0.97), P.Y(0.09), col.acc, 'right'); T.rotulo(ctx, 'T', P.X(0.97), P.Y(u ? 1.03 : 0.33), col.warn, 'right');
    });
    const temp = () => e / n / (c.g() ? 3 : 1.5);
    function paso() { const u = c.g(), k = temp(), x = k * erlang(u ? 3 : 2, r); t += 1 / (6 * n * (u ? 1 : Math.sqrt(k))); n--; e -= x; sal++; esal += x; if (n % 100 === 0) tr.push([t, n / N0, temp()]); }
    const reloj = T.reloj(() => { const h = Math.min(meta, t + 0.006); while (t < h && n > 50) paso(); mostrar(); return t < meta && n > 50; });
    function mostrar() { lec.innerHTML = lineas([['quedan', fmt(n, 0)], ['T/T₀', fmt(temp(), 3)], [c.g() ? 'exacto' : '(N/N₀)^(1/3)', fmt(c.g() ? 1 : Math.cbrt(n / N0), 3)], ['energía media de las que salieron, en kT₀', sal ? fmt(esal / sal, 2) : '…'], ['de las que quedan, en kT₀', fmt(e / n, 2)]]); dib.redibujar(); }
    function cero() { reloj.parar(); r = T.azar(6); n = N0; e = N0 * (c.g() ? 3 : 1.5); t = meta = sal = esal = 0; tr = [[0, 1, 1]]; mostrar(); }
    A.querySelector('#e-ir').addEventListener('click', () => { if (meta) return; meta = 1; if (T.quieto) { while (t < meta && n > 50) paso(); mostrar(); } else reloj.andar(); });
    A.querySelector('#e-cero').addEventListener('click', cero);
    n = 1; e = 1.5; tr = []; cero();
  }

  const B = document.getElementById('sim-esfera');
  if (B) {
    const r = T.azar(12), M = 6000, q = [];
    while (q.length < M) { const x = 2 * r() - 1, y = 2 * r() - 1, z = 2 * r() - 1; if (x * x + y * y + z * z < 1) { const v = [0, 0, 0].map(() => normal(r) / Math.SQRT2); q.push([x, y, z, ...v, Math.hypot(...v)]); } }
    const lec = B.querySelector('#esfera-lectura'), c = controles(B, [['t', 's-t', 2]], () => mostrar());
    const dib = MF.lienzo(B.querySelector('.lienzo'), (ctx, W, H, col) => {
      const t = c.t(), h0 = Math.floor(H * 0.58), esc = Math.max(1, Math.min(W / 9, h0 / 5.2)), cx = W / 2, cy = h0 / 2;
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, h0); ctx.clip();
      /* corte de espesor 0,3a por el centro */
      for (const p of q) { const z = p[2] + p[5] * t; if (Math.abs(z) > 0.15) continue; ctx.fillStyle = p[6] > 1.2 ? col.warn : p[6] < 0.8 ? col.acc : col['ink-2']; ctx.beginPath(); ctx.arc(cx + esc * (p[0] + p[3] * t), cy + esc * (p[1] + p[4] * t), 2.2, 0, 2 * Math.PI); ctx.fill(); }
      ctx.strokeStyle = col['ink-2']; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.arc(cx, cy, esc, 0, 2 * Math.PI); ctx.stroke(); ctx.restore();
      const P = panel(ctx, col, { x0: 46, x1: W - 14, y0: H - 40, y1: h0 + 26, a: 0, b: 4, c: 0, d: 1.1, tx: [0, 1, 2, 3, 4], ty: [0, 0.5, 1], dy: 1, etX: 't/t₀', etY: 'en el centro: n/n₀ y ε̄/(3kT/2)' });
      curva(ctx, P, s => centro(s)[0], 0, 4, col.acc); curva(ctx, P, s => centro(s)[1], 0, 4, col.warn); const e = centro(t); punto(ctx, P, t, e[0], col.acc); punto(ctx, P, t, e[1], col.warn);
    });
    function mostrar() { const t = c.t(), e = centro(t); lec.innerHTML = lineas([['densidad en el centro, n/n₀', fmt(e[0], 3)], ['energía media ahí, en kT', fmt(1.5 * e[1], 3)], ['ley de tiempos largos, 3t₀²/5t²', t > 1.5 ? fmt(0.6 / t / t, 3) : 'todavía no vale']]); dib.redibujar(); }
    mostrar();
  }

  const D = document.getElementById('sim-salida');
  if (D) {
    const r = T.azar(21), w = 0.1, NB = 36; let todas, salen, nt = 0, ns = 0, et = 0, es = 0;
    const v0 = m => 1573 / Math.sqrt(m);
    const lec = D.querySelector('#salida-lectura'), c = controles(D, [['m', 'm-m', 0]], () => mostrar());
    const dib = MF.lienzo(D.querySelector('.lienzo'), (ctx, W, H, col) => {
      const P = panel(ctx, col, { x0: 46, x1: W - 14, y0: H - 40, y1: 26, a: 0, b: 3500, c: 0, d: 1, tx: [0, 1000, 2000, 3000], etX: 'rapidez, m/s (300 K)', etY: 'densidad, en escala propia' });
      const a = v0(c.m()), g = x => 4 / Math.sqrt(Math.PI) * x * x * Math.exp(-x * x), h = x => 2 * x * x * x * Math.exp(-x * x);
      const pon = (f, n) => f.map((v, k) => [(k + 0.5) * w * a, n ? v / n / w : 0]);
      barras(ctx, P, pon(todas, nt), w * a * 0.9, col.acc, 0.4); barras(ctx, P, pon(salen, ns), w * a * 0.9, col.warn, 0.4);
      curva(ctx, P, x => g(x / a), 0, 3500, col.acc); curva(ctx, P, x => h(x / a), 0, 3500, col.warn);
    });
    function limpiar() { todas = new Array(NB).fill(0); salen = new Array(NB).fill(0); }
    function sortear(M) { for (let i = 0; i < M; i++) { const z = normal(r) / Math.SQRT2, y = Math.hypot(normal(r), normal(r)) / Math.SQRT2, v = Math.hypot(y, z), k = Math.floor(v / w); if (k < NB) todas[k]++; nt++; et += v * v; if (z > 0 && r() < z / 3.5) { if (k < NB) salen[k]++; ns++; es += v * v; } } }
    function mostrar() { const m = c.m(); lec.innerHTML = lineas([['moléculas sorteadas', fmt(nt, 0)], ['salieron', fmt(ns, 0)], ['energía media de todas, en kT', nt ? fmt(et / nt, 2) : '…'], ['de las que salieron, en kT', ns ? fmt(es / ns, 2) : '…'], ['rapidez media, m/s', fmt(1573 / Math.sqrt(m) * 2 / Math.sqrt(Math.PI), 0)], ['flujo respecto de H₂', fmt(1 / Math.sqrt(m), 2)]]); dib.redibujar(); }
    D.querySelector('#m-ir').addEventListener('click', () => { if (nt >= 2e6) return; sortear(20000); mostrar(); });
    limpiar(); mostrar();
  }
})();
