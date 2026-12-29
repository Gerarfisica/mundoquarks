/* Clase 03 · simulaciones: #sim-camino, #sim-orificio, #sim-pares.  MF.procesos deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim;
  if (!T) return;
  const { fmt, panel, curva, linea, barras, punto, vertical, controles, lineas, lnGamma } = T;
  const poisson = (n, m) => Math.exp(n * Math.log(m) - m - lnGamma(n + 1));
  /* un evento del recipiente: tiempo de espera y nuevo n; el tiempo va en unidades de Ω */
  const evento = (n, a, r) => { const s = a + n; return [-Math.log(1 - r()) / s, r() * s < a ? n + 1 : n - 1]; };
  /* tiempo hasta la aniquilación total, en unidades de 1/λ */
  const vaciar = (n, r) => { let t = 0; for (; n > 1; n -= 2) t += -Math.log(1 - r()) / (n * (n - 1)); return t; };
  const tau = n => { let s = 0; for (let k = 1; k <= n; k++) s += (k % 2 ? 1 : -1) / k; return s; };
  MF.procesos = { poisson, evento, vaciar, tau };

  const A = document.getElementById('sim-camino');
  if (A) {
    const M = 2000; let r, x, t, meta, hist;
    const lec = A.querySelector('#camino-lectura'), c = controles(A, [['p', 'w-p', 2]], () => cero());
    const est = () => { let a = 0, b = 0; for (const v of x) { a += v; b += v * v; } a /= M; return [a, b / M - a * a]; };
    const dib = MF.lienzo(A.querySelector('.lienzo'), (ctx, W, H, col) => {
      const p = c.p(), h0 = Math.floor(H * 0.55), m = t * (2 * p - 1), v = 4 * p * (1 - p) * t, L = Math.max(30, Math.ceil((Math.abs(m) + 4 * Math.sqrt(v)) / 30) * 30), w = Math.max(2, 2 * Math.round(L / 30)), f = {};
      for (const y of x) { const k = Math.floor((y + w / 2) / w); f[k] = (f[k] || 0) + 1; }
      const g = y => Math.exp(-(y - m) * (y - m) / 2 / v) / Math.sqrt(2 * Math.PI * v), pts = Object.keys(f).map(k => [k * w, f[k] / M / w]), top = v ? Math.max(g(m), ...pts.map(q => q[1])) * 1.1 : 1 / w;
      const P = panel(ctx, col, { x0: 20, x1: W - 14, y0: h0 - 30, y1: 26, a: -L, b: L, c: 0, d: top, tx: [-L, -L / 2, 0, L / 2, L], etX: 'posición' });
      barras(ctx, P, pts, w * 0.9, col.acc); if (v) curva(ctx, P, g, -L, L, col.warn);
      const X = Math.max(400, t), Q = panel(ctx, col, { x0: 56, x1: W - 14, y0: H - 40, y1: h0 + 32, a: 0, b: X, c: 0, d: X * 1.1, tx: [0, X / 2, X], ty: [0, X / 2, X], etX: 'pasos', etY: 'varianza' });
      curva(ctx, Q, s => 4 * p * (1 - p) * s, 0, X, col['ink-2'], true, 1.4); linea(ctx, Q, hist, col.acc, 2); punto(ctx, Q, t, est()[1], col.warn, 4);
    });
    function paso() { const p = c.p(); for (let i = 0; i < M; i++) x[i] += r() < p ? 1 : -1; t++; if (t % 5 === 0) hist.push([t, est()[1]]); }
    const reloj = T.reloj(() => { for (let i = 0; i < 4 && t < meta; i++) paso(); mostrar(); return t < meta; });
    function mostrar() { const p = c.p(), e = est(); lec.innerHTML = lineas([['pasos', fmt(t, 0)], ['media medida', fmt(e[0], 1)], ['media exacta', fmt(t * (2 * p - 1), 1)], ['varianza medida', fmt(e[1], 0)], ['varianza exacta', fmt(4 * p * (1 - p) * t, 0)]]); dib.redibujar(); }
    function cero() { reloj.parar(); r = T.azar(3); x = new Array(M).fill(0); t = meta = 0; hist = [[0, 0]]; mostrar(); }
    A.querySelector('#w-ir').addEventListener('click', () => { if (meta >= 1000) return; meta += 100; if (T.quieto) { while (t < meta) paso(); mostrar(); } else reloj.andar(); });
    A.querySelector('#w-cero').addEventListener('click', cero);
    x = new Array(M).fill(0); cero();
  }

  const B = document.getElementById('sim-orificio');
  if (B) {
    let r, n, t, meta, tr, oc, tot;
    const lec = B.querySelector('#orificio-lectura'), c = controles(B, [['a', 'o-a', 0], ['n', 'o-n', 0]], () => cero());
    const dib = MF.lienzo(B.querySelector('.lienzo'), (ctx, W, H, col) => {
      const a = c.a(), n0 = c.n(), h0 = Math.floor(H * 0.5), top = Math.max(n0, a + 5 * Math.sqrt(a)) * 1.05, t1 = Math.max(10, t), t0 = Math.max(0, t1 - 50);
      const P = panel(ctx, col, { x0: 46, x1: W - 14, y0: h0 - 34, y1: 26, a: t0, b: t1, c: 0, d: top, tx: [t0, (t0 + t1) / 2, t1], ty: [0, Math.round(top / 2), Math.round(top)], etX: 't/Ω', etY: 'n' });
      linea(ctx, P, tr, col.acc, 1.2); curva(ctx, P, s => a + (n0 - a) * Math.exp(-s), t0, t1, col.warn);
      const N = Math.ceil(a + 5 * Math.sqrt(a)), pts = oc.map((v, k) => [k, tot ? v / tot : 0]), y = Math.max(poisson(Math.floor(a), a), ...pts.map(q => q[1])) * 1.1;
      const Q = panel(ctx, col, { x0: 46, x1: W - 14, y0: H - 40, y1: h0 + 30, a: -0.6, b: N, c: 0, d: y, tx: [0, Math.round(N / 2), N], ty: [0, y], dy: 2, etX: 'n', etY: 'fracción del tiempo, desde t = 5Ω' });
      barras(ctx, Q, pts, 0.8, col.acc); for (let k = 0; k <= N; k++) punto(ctx, Q, k, poisson(k, a), col.warn, 3);
    });
    function paso() { const [d, m] = evento(n, c.a(), r), f = t + d, u = Math.max(0, f - Math.max(t, 5)); if (u) { oc[n] = (oc[n] || 0) + u; tot += u; } tr.push([f, n], [f, m]); t = f; n = m; if (tr.length > 12000) tr.splice(0, 4000); }
    const reloj = T.reloj(() => { const h = Math.min(meta, t + 0.6); while (t < h) paso(); mostrar(); return t < meta; });
    function mostrar() { let s = 0, q = 0; oc.forEach((v, k) => { s += k * v; q += k * k * v; }); const m = s / tot; lec.innerHTML = lineas([['tiempo, en Ω', fmt(t, 1)], ['partículas ahora', fmt(n, 0)], ['media en el tiempo', tot ? fmt(m, 2) : '…'], ['varianza', tot ? fmt(q / tot - m * m, 2) : '…'], ['las dos, exactas', fmt(c.a(), 0)]]); dib.redibujar(); }
    function cero() { reloj.parar(); r = T.azar(8); n = c.n(); t = meta = tot = 0; tr = [[0, n]]; oc = Array.from({ length: 140 }, () => 0); mostrar(); }
    B.querySelector('#o-ir').addEventListener('click', () => { if (meta >= 2000) return; meta += 50; if (T.quieto) { while (t < meta) paso(); mostrar(); } else reloj.andar(); });
    B.querySelector('#o-cero').addEventListener('click', cero);
    n = 0; t = tot = 0; tr = []; oc = []; cero();
  }

  const D = document.getElementById('sim-pares');
  if (D) {
    let ts = [], r = T.azar(5); const med = {};
    const lec = D.querySelector('#pares-lectura'), c = controles(D, [['n', 'a-n', 0]], () => { ts = []; mostrar(); });
    const dib = MF.lienzo(D.querySelector('.lienzo'), (ctx, W, H, col) => {
      const h0 = Math.floor(H * 0.5), w = 0.1, f = new Array(30).fill(0); ts.forEach(t => { const k = Math.floor(t / w); if (k < 30) f[k]++; });
      const pts = f.map((v, k) => [(k + 0.5) * w, ts.length ? v / ts.length / w : 0]), top = Math.max(2, ...pts.map(q => q[1])) * 1.05;
      const P = panel(ctx, col, { x0: 46, x1: W - 14, y0: h0 - 34, y1: 26, a: 0, b: 3, c: 0, d: top, tx: [0, 1, 2, 3], ty: [0, 1, 2], etX: 'λ t', etY: 'densidad de tiempos de vaciado' });
      barras(ctx, P, pts, w * 0.9, col.acc); vertical(ctx, P.X(tau(c.n())), P.m.y0, P.m.y1, col.warn);
      const Q = panel(ctx, col, { x0: 46, x1: W - 14, y0: H - 40, y1: h0 + 30, a: 0, b: 62, c: 0.45, d: 0.72, tx: [2, 20, 40, 60], ty: [0.5, 0.6, 0.7], dy: 1, etX: 'partículas al empezar', etY: 'λτ (línea: ln 2)' });
      curva(ctx, Q, () => Math.LN2, 0, 62, col['ink-2'], true, 1.4); for (let k = 2; k <= 60; k += 2) punto(ctx, Q, k, tau(k), col.acc, 3);
      Object.keys(med).forEach(k => punto(ctx, Q, +k, med[k], col.warn, 5));
    });
    function mostrar() { const m = ts.reduce((a, b) => a + b, 0) / ts.length; lec.innerHTML = lineas([['repeticiones', fmt(ts.length, 0)], ['tiempo medio, λτ', ts.length ? fmt(m, 3) : '…'], ['exacto', fmt(tau(c.n()), 3)], ['límite ln 2', '0,693']]); dib.redibujar(); }
    D.querySelector('#a-ir').addEventListener('click', () => { if (ts.length >= 40000) return; for (let i = 0; i < 2000; i++) ts.push(vaciar(c.n(), r)); med[c.n()] = ts.reduce((a, b) => a + b, 0) / ts.length; mostrar(); });
    mostrar();
  }
})();
