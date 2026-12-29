/* Clase 17 · simulaciones: #sim-autocon, #sim-aprox, #sim-todos.  MF.medio deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim;
  if (!T) return;
  const { fmt, panel, curva, linea, punto, vertical, controles, lineas } = T;
  const fijo = (f, m) => { for (let i = 0; i < 4000; i++) { const n = f(m); if (Math.abs(n - m) < 1e-12) return n; m = n; } return m; };
  const uno = (t, b, m0) => fijo(m => Math.tanh((m + b) / t), m0 === undefined ? 1 : m0); /* T en Tc, campo en gamma J */
  const par = t => { const K = 1 / t; return 3 * K * (1 + Math.tanh(K)) <= 1 ? 0 : fijo(m => { const h = 3 * K * m; return Math.sinh(2 * h) / (Math.cosh(2 * h) + Math.exp(-2 * K)); }, 1); };
  const bethe = t => { const q = Math.tanh(1 / t); if (3 * q <= 1) return 0; const B = fijo(x => 3 * Math.atanh(q * Math.tanh(x)), 3); return Math.tanh(4 * Math.atanh(q * Math.tanh(B))); };
  const exacta = t => { const s = Math.sinh(2 / t); return s > 1 ? Math.pow(1 - Math.pow(s, -4), 1 / 8) : 0; };
  const xl = x => x > 1e-12 ? x * Math.log(x) : 0, f = (m, t, b) => -m * m / 2 - b * m + t * (xl((1 + m) / 2) + xl((1 - m) / 2));
  const dist = (t, N) => { const l = []; let g = 0, M = -1e9; for (let k = 0; k <= N; k++) { if (k) g += Math.log((N - k + 1) / k); const m = 2 * k / N - 1, v = g + N * m * m / 2 / t; l.push([m, v]); M = Math.max(M, v); } let z = 0; l.forEach(p => { p[1] = Math.exp(p[1] - M); z += p[1]; }); l.forEach(p => { p[1] /= z; }); return l; };
  MF.medio = { uno, par, bethe, exacta, f, dist };

  const A = document.getElementById('sim-autocon');
  if (A) {
    const lec = A.querySelector('#autocon-lectura'), c = controles(A, [['t', 'm-t', 2], ['b', 'm-b', 2]], () => mostrar());
    const sol = () => { const t = c.t(), b = c.b(), r = [], g = m => Math.tanh((m + b) / t) - m; let a = -1.0003, ga = g(a); for (let i = 1; i <= 2000; i++) { const m = -1.0003 + i * 0.001; const gm = g(m); if (ga * gm < 0) { let u = a, v = m; for (let k = 0; k < 50; k++) { const w = (u + v) / 2; if (g(u) * g(w) <= 0) v = w; else u = w; } r.push(u); } a = m; ga = gm; } return r; };
    const dib = MF.lienzo(A.querySelector('.lienzo'), (ctx, W, H, col) => {
      const w = W * 0.5, t = c.t(), b = c.b(), s = sol(); let P = panel(ctx, col, { x0: 40, x1: w - 14, y0: H - 40, y1: 26, a: -1.1, b: 1.1, c: -1.1, d: 1.1, tx: [-1, 0, 1], ty: [-1, 0, 1], etX: 'm', etY: 'los dos lados' }); curva(ctx, P, m => m, -1.1, 1.1, col['ink-2'], true, 1.4); curva(ctx, P, m => Math.tanh((m + b) / t), -1.1, 1.1, col.acc, false, 2.4); s.forEach(m => punto(ctx, P, m, m, col.warn));
      const f0 = f(0, t, b); let hi = -1, lo = 1; for (let i = -50; i <= 50; i++) { const v = f(i / 50, t, b) - f0; hi = Math.max(hi, v); lo = Math.min(lo, v); } const q = (hi - lo) * 0.08 || 0.1; P = panel(ctx, col, { x0: w + 40, x1: W - 14, y0: H - 40, y1: 26, a: -1, b: 1, c: lo - q, d: hi + q, tx: [-1, 0, 1], ty: [0], etX: 'm', etY: 'f(m) − f(0)' }); curva(ctx, P, m => f(m, t, b) - f0, -1, 1, col.acc, false, 2.4); s.forEach(m => punto(ctx, P, m, f(m, t, b) - f0, col.warn));
    });
    function mostrar() { const s = sol(), t = c.t(), b = c.b(); let e = s[0] || 0; s.forEach(m => { if (f(m, t, b) < f(e, t, b) - 1e-12) e = m; }); lec.innerHTML = lineas([['soluciones', s.map(m => fmt(m, 3)).join(' ; ') || '0'], ['estable', b === 0 && s.length > 1 ? '±' + fmt(Math.abs(e), 3) : fmt(e, 3)], ['f en el mínimo / γJ', fmt(f(e, t, b), 4)], ['kTχ/μ²', Math.abs(1 / (1 - e * e) - 1 / t) < 1e-6 ? 'infinita' : fmt(1 / (1 / (1 - e * e) - 1 / t), 2)]]); dib.redibujar(); }
    mostrar();
  }

  const B = document.getElementById('sim-aprox');
  if (B) {
    const lec = B.querySelector('#aprox-lectura'), c = controles(B, [['t', 'x-t', 2]], () => mostrar()), F = [['un espín', t => t < 4 ? uno(t / 4, 0) : 0, 'ink-2', 4], ['par', par, 'eq', 3.776], ['Bethe', bethe, 'warn', 2.885], ['exacta', exacta, 'acc', 2.269]];
    const dib = MF.lienzo(B.querySelector('.lienzo'), (ctx, W, H, col) => { const P = panel(ctx, col, { x0: 46, x1: W - 14, y0: H - 40, y1: 24, a: 0, b: 4.5, c: 0, d: 1.08, tx: [0, 1, 2, 3, 4], ty: [0, 0.5, 1], dy: 1, etX: 'kT/J', etY: 'magnetización' }); F.forEach(([, g, k, tc]) => { const cc = col[k] || col.ink; curva(ctx, P, g, 0.2, tc - 0.0005, cc, false, 2.2); punto(ctx, P, c.t(), g(c.t()), cc); }); vertical(ctx, P, c.t(), col['ink-2']); });
    function mostrar() { lec.innerHTML = lineas(F.map(([n, g, , tc]) => [n + ' (Tc ' + fmt(tc, 3) + ')', fmt(g(c.t()), 3)])); dib.redibujar(); }
    mostrar();
  }

  const D = document.getElementById('sim-todos');
  if (D) {
    let r, s, M, n, meta, h, saltos, sig; const lec = D.querySelector('#todos-lectura'), c = controles(D, [['t', 'n-t', 2], ['n', 'n-n', 0]], () => cero());
    const dib = MF.lienzo(D.querySelector('.lienzo'), (ctx, W, H, col) => { const w = W * 0.62, N = c.n(), X = Math.max(500, n); let P = panel(ctx, col, { x0: 40, x1: w - 10, y0: H - 40, y1: 26, a: Math.max(0, X - 1500), b: X, c: -1.05, d: 1.05, tx: [Math.max(0, X - 1500), X], ty: [-1, 0, 1], etX: 'pasos', etY: 'm' }); linea(ctx, P, h.filter(p => p[0] >= X - 1500), col.warn, 1.3); const d = dist(c.t(), N), mx = Math.max(...d.map(p => p[1])); P = panel(ctx, col, { x0: w + 26, x1: W - 14, y0: H - 40, y1: 26, a: 0, b: 1.05, c: -1.05, d: 1.05, tx: [], ty: [-1, 0, 1], etX: 'probabilidad', etY: '' }); linea(ctx, P, d.map(p => [p[1] / mx, p[0]]), col.acc, 2.2); });
    function paso() { const N = c.n(), K = 1 / c.t(); for (let k = 0; k < N; k++) { const i = Math.floor(r() * N), a = (M - s[i]) / N, v = r() < 1 / (1 + Math.exp(-2 * K * a)) ? 1 : -1; M += v - s[i]; s[i] = v; } n++; const m = M / N; h.push([n, m]); const u = uno(c.t(), 0); if (u > 0.05 && Math.abs(m) > u / 2) { const g = m > 0 ? 1 : -1; if (sig && g !== sig) saltos++; sig = g; } }
    const reloj = T.reloj(() => { for (let i = 0; i < 6 && n < meta; i++) paso(); mostrar(); return n < meta; });
    function mostrar() { const u = c.t() < 1 ? uno(c.t(), 0) : 0; lec.innerHTML = lineas([['pasos', fmt(n, 0)], ['m ahora', fmt(M / c.n(), 3)], ['campo medio', (u ? '±' : '') + fmt(u, 3)], ['cambios de signo', c.t() < 1 ? fmt(saltos, 0) : 'no aplica']]); dib.redibujar(); }
    function cero() { reloj.parar(); r = T.azar(3); s = Array.from({ length: c.n() }, () => 1); M = c.n(); n = meta = saltos = 0; sig = 1; h = [[0, 1]]; mostrar(); }
    D.querySelector('#n-ir').addEventListener('click', () => { if (meta >= 20000) return; meta += 500; if (T.quieto) { while (n < meta) paso(); mostrar(); } else reloj.andar(); });
    D.querySelector('#n-cero').addEventListener('click', cero); s = [1]; M = 1; n = 0; h = []; cero();
  }
})();
