/* Clase 16 · simulaciones: #sim-cadena, #sim-red, #sim-autoval.  MF.ising deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim;
  if (!T) return;
  const { fmt, panel, curva, linea, barras, punto, vertical, controles, lineas } = T;
  const lam = (K, b) => { const s = Math.sqrt(Math.sinh(b) ** 2 + Math.exp(-4 * K)); return [Math.cosh(b) + s, Math.cosh(b) - s, s]; }; /* sin el factor e^K */
  const mag = (K, b) => Math.sinh(b) / lam(K, b)[2], corr = (K, b, j) => { const l = lam(K, b), m = mag(K, b); return (1 - m * m) * Math.pow(l[1] / l[0], j); }, xi = (K, b) => { const l = lam(K, b); return 1 / Math.log(l[0] / l[1]); };
  const onsager = t => { const s = Math.sinh(2 / t); return s > 1 ? Math.pow(1 - Math.pow(s, -4), 1 / 8) : 0; };
  MF.ising = { lam, mag, corr, xi, onsager };

  const A = document.getElementById('sim-cadena');
  if (A) {
    const N = 200, F = 110; let r, s, filas, n, meta, sm, sc; const lec = A.querySelector('#cadena-lectura'), c = controles(A, [['k', 'c-k', 2], ['b', 'c-b', 2]], () => cero());
    const dib = MF.lienzo(A.querySelector('.lienzo'), (ctx, W, H, col) => { const w = (W - 24) / N, h = (H - 44) / F; filas.forEach((f, y) => { for (let i = 0; i < N; i++) if (f[i] > 0) { ctx.fillStyle = col.acc; ctx.fillRect(12 + i * w, 12 + y * h, w + 0.4, h + 0.4); } }); ctx.strokeStyle = col['ink-2']; ctx.strokeRect(12, 12, W - 24, H - 44); T.rotulo(ctx, 'sitio →    tiempo ↓', 12, H - 12, col['ink-2']); });
    function paso() { const K = c.k(), b = c.b(); for (let p = 0; p < 2; p++) for (let i = p; i < N; i += 2) { const h = b + K * (s[(i + 1) % N] + s[(i + N - 1) % N]); s[i] = r() < 1 / (1 + Math.exp(-2 * h)) ? 1 : -1; } n++; if (n % 2 === 0) { filas.push(s.slice()); if (filas.length > F) filas.shift(); } if (n > 50) { let m = 0, q = 0; for (let i = 0; i < N; i++) { m += s[i]; q += s[i] * s[(i + 1) % N]; } sm += m / N; sc += q / N; } }
    const reloj = T.reloj(() => { for (let i = 0; i < 2 && n < meta; i++) paso(); mostrar(); return n < meta; });
    function mostrar() { const k = n - 50, m = mag(c.k(), c.b()); lec.innerHTML = lineas([['pasos', fmt(n, 0)], ['magnetización, promedio', k > 0 ? fmt(sm / k, 3) : '…'], ['exacta, N infinito', fmt(m, 3)], ['vecinos, ⟨ss′⟩', k > 0 ? fmt(sc / k, 3) : '…'], ['exacta', fmt(corr(c.k(), c.b(), 1) + m * m, 3)], ['longitud de correlación', c.k() ? fmt(xi(c.k(), c.b()), 1) : '0']]); dib.redibujar(); }
    function cero() { reloj.parar(); r = T.azar(5); s = Array.from({ length: N }, () => r() < 0.5 ? 1 : -1); filas = [s.slice()]; n = meta = sm = sc = 0; mostrar(); }
    A.querySelector('#c-ir').addEventListener('click', () => { if (meta >= 4000) return; meta += 200; if (T.quieto) { while (n < meta) paso(); mostrar(); } else reloj.andar(); });
    A.querySelector('#c-cero').addEventListener('click', cero); filas = []; cero();
  }

  const B = document.getElementById('sim-red');
  if (B) {
    const L = 64; let r, s, n, meta, hist; const lec = B.querySelector('#red-lectura'), c = controles(B, [['t', 'r-t', 2], ['b', 'r-b', 2]], () => mostrar());
    const m = () => { let a = 0; for (const v of s) a += v; return a / L / L; };
    const dib = MF.lienzo(B.querySelector('.lienzo'), (ctx, W, H, col) => { const d = Math.max(1, Math.min(W * 0.52, H - 24) / L), y0 = 12; for (let i = 0; i < L; i++) for (let j = 0; j < L; j++) if (s[i * L + j] > 0) { ctx.fillStyle = col.acc; ctx.fillRect(12 + j * d, y0 + i * d, d + 0.3, d + 0.3); } ctx.strokeStyle = col['ink-2']; ctx.strokeRect(12, y0, d * L, d * L); const X = Math.max(400, n), P = panel(ctx, col, { x0: 12 + d * L + 48, x1: W - 14, y0: H - 40, y1: 26, a: 0, b: X, c: -1.05, d: 1.05, tx: [0, X], ty: [-1, 0, 1], etX: 'pasos', etY: 'm' }); linea(ctx, P, hist, col.warn, 1.6); });
    function paso() { const K = 1 / c.t(), b = c.b() / c.t(); for (let p = 0; p < 2; p++) for (let i = 0; i < L; i++) for (let j = (i + p) % 2; j < L; j += 2) { const h = b + K * (s[((i + 1) % L) * L + j] + s[((i + L - 1) % L) * L + j] + s[i * L + (j + 1) % L] + s[i * L + (j + L - 1) % L]); s[i * L + j] = r() < 1 / (1 + Math.exp(-2 * h)) ? 1 : -1; } n++; if (n % 2 === 0) hist.push([n, m()]); }
    const reloj = T.reloj(() => { for (let i = 0; i < 3 && n < meta; i++) paso(); mostrar(); return n < meta; });
    function mostrar() { let e = 0; for (let i = 0; i < L; i++) for (let j = 0; j < L; j++) e -= s[i * L + j] * (s[((i + 1) % L) * L + j] + s[i * L + (j + 1) % L]); lec.innerHTML = lineas([['pasos', fmt(n, 0)], ['magnetización', fmt(m(), 3)], ['exacta, sin campo', c.b() ? 'no aplica' : '±' + fmt(onsager(c.t()), 3)], ['energía por espín / J', fmt(e / L / L, 3)], ['T crítica', '2,269']]); dib.redibujar(); }
    function cero() { reloj.parar(); r = T.azar(11); s = Array.from({ length: L * L }, () => r() < 0.5 ? 1 : -1); n = meta = 0; hist = [[0, m()]]; mostrar(); }
    B.querySelector('#r-ir').addEventListener('click', () => { if (meta >= 8000) return; meta += 200; if (T.quieto) { while (n < meta) paso(); mostrar(); } else reloj.andar(); });
    B.querySelector('#r-cero').addEventListener('click', cero); s = []; hist = []; n = 0; cero();
  }

  const D = document.getElementById('sim-autoval');
  if (D) {
    const lec = D.querySelector('#autoval-lectura'), c = controles(D, [['t', 'a-t', 2], ['h', 'a-h', 2]], () => mostrar());
    const dib = MF.lienzo(D.querySelector('.lienzo'), (ctx, W, H, col) => {
      const h = Math.floor(H * 0.5), t = c.t(), f = c.h(), R = s => { const l = lam(1 / s, f / s); return l[1] / l[0]; }; let P = panel(ctx, col, { x0: 46, x1: W - 14, y0: h - 30, y1: 24, a: 0, b: 5, c: 0, d: 1.08, tx: [0, 1, 2, 3, 4, 5], ty: [0, 0.5, 1], dy: 1, etX: 'kT/J', etY: 'λ₋/λ₊' }); curva(ctx, P, R, 0.12, 5, col.acc, false, 2.4); punto(ctx, P, t, R(t), col.warn);
      P = panel(ctx, col, { x0: 46, x1: W - 14, y0: H - 40, y1: h + 24, a: 0, b: 20, c: 0, d: 1.08, tx: [0, 5, 10, 15, 20], ty: [0, 0.5, 1], dy: 1, etX: 'distancia j', etY: 'G(j)' }); barras(ctx, P, Array.from({ length: 21 }, (_, j) => [j, corr(1 / t, f / t, j)]), 0.6, col.acc);
    });
    function mostrar() { const K = 1 / c.t(), b = c.h() / c.t(), l = lam(K, b), e = Math.exp(K); lec.innerHTML = lineas([['λ₊', fmt(e * l[0], 3)], ['λ₋', fmt(e * l[1], 3)], ['longitud de correlación', fmt(xi(K, b), 2)], ['magnetización', fmt(mag(K, b), 3)], ['kTχ/μ²', fmt((1 - mag(K, b) ** 2) * (l[0] + l[1]) / (l[0] - l[1]), 2)]]); dib.redibujar(); }
    mostrar();
  }
})();
