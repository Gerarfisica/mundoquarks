/* Clase 10 · simulaciones: #sim-kac, #sim-difunde, #sim-deltaf.  MF.transporte deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim;
  if (!T) return;
  const { fmt, panel, curva, linea, barras, punto, vertical, controles, lineas } = T;
  const normal = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
  /* choque de discos en el plano: gira el impulso relativo */
  const choque = (v, i, j, r) => { const cx = (v[2 * i] + v[2 * j]) / 2, cy = (v[2 * i + 1] + v[2 * j + 1]) / 2, g = Math.hypot(v[2 * i] - v[2 * j], v[2 * i + 1] - v[2 * j + 1]) / 2, a = 2 * Math.PI * r(); v[2 * i] = cx + g * Math.cos(a); v[2 * i + 1] = cy + g * Math.sin(a); v[2 * j] = cx - g * Math.cos(a); v[2 * j + 1] = cy - g * Math.sin(a); };
  const msd = (t, tau) => 2 * tau * tau * (t / tau - 1 + Math.exp(-t / tau));
  MF.transporte = { choque, msd, normal };

  const A = document.getElementById('sim-kac');
  if (A) {
    const N = 10000, w = 0.2, NB = 40; let r, v, n, meta, hist;
    const lec = A.querySelector('#kac-lectura'), c = controles(A, [['b', 'k-b', 0, x => x ? 'dos haces enfrentados' : 'igual rapidez']], () => cero());
    const histo = () => { const f = new Array(NB).fill(0); for (let i = 0; i < 2 * N; i += 2) { const k = Math.floor(v[i] / w) + NB / 2; if (k >= 0 && k < NB) f[k]++; } return f.map(x => x / N / w); };
    const H = f => f.reduce((s, x) => s + (x > 0 ? x * Math.log(x) * w : 0), 0);
    const g = x => Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI), H0 = -0.5 * Math.log(2 * Math.PI * Math.E);
    const mom = () => { let a = 0, b = 0, e = 0; for (let i = 0; i < 2 * N; i += 2) { const q = v[i] * v[i]; a += q; b += q * q; e += q + v[i + 1] * v[i + 1]; } return [a / N, b / N, e / 2 / N]; };
    const dib = MF.lienzo(A.querySelector('.lienzo'), (ctx, W, Al, col) => {
      const h0 = Math.floor(Al * 0.55), f = histo(), top = Math.min(2.2, Math.max(0.45, ...f) * 1.1);
      const P = panel(ctx, col, { x0: 46, x1: W - 14, y0: h0 - 34, y1: 26, a: -4, b: 4, c: 0, d: top, tx: [-4, -2, 0, 2, 4], ty: [0, 0.2, 0.4], dy: 1, etX: 'vₓ / √(kT/m)', etY: 'densidad' });
      barras(ctx, P, f.map((y, k) => [(k + 0.5 - NB / 2) * w, y]), w * 0.9, col.acc); curva(ctx, P, g, -4, 4, col.warn);
      const X = Math.max(4, n), a = Math.max(-1.1, ...hist.map(q => q[1])) + 0.05, Q = panel(ctx, col, { x0: 46, x1: W - 14, y0: Al - 40, y1: h0 + 30, a: 0, b: X, c: -1.5, d: a, tx: [0, X / 2, X], ty: [-1.4, -1.2], dx: 1, dy: 1, etX: 'choques por partícula', etY: 'H de la componente x' });
      curva(ctx, Q, () => H0, 0, X, col.warn, true, 1.4); linea(ctx, Q, hist, col.acc, 2);
    });
    function paso() { for (let k = 0; k < N / 20; k++) { const i = Math.floor(r() * N); let j = Math.floor(r() * (N - 1)); if (j >= i) j++; choque(v, i, j, r); } n += 0.1; hist.push([n, H(histo())]); }
    const reloj = T.reloj(() => { paso(); mostrar(); return n < meta - 1e-9; });
    function mostrar() { const m = mom(); lec.innerHTML = lineas([['choques por partícula', fmt(n, 1)], ['energía media, en kT', fmt(m[2], 3)], ['⟨vₓ⁴⟩/⟨vₓ²⟩²', fmt(m[1] / m[0] / m[0], 2)], ['H medida', fmt(hist[hist.length - 1][1], 3)], ['H de equilibrio', fmt(H0, 3)]]); dib.redibujar(); }
    function cero() { reloj.parar(); r = T.azar(31); v = new Float64Array(2 * N); for (let i = 0; i < N; i++) { const a = c.b() ? (i % 2 ? 0 : Math.PI) + 0.3 * (r() - 0.5) : 2 * Math.PI * r(); v[2 * i] = Math.SQRT2 * Math.cos(a); v[2 * i + 1] = Math.SQRT2 * Math.sin(a); } n = meta = 0; hist = [[0, H(histo())]]; mostrar(); }
    A.querySelector('#k-ir').addEventListener('click', () => { if (meta >= 48) return; meta += 16; if (T.quieto) { while (n < meta - 1e-9) paso(); mostrar(); } else reloj.andar(); });
    A.querySelector('#k-cero').addEventListener('click', cero);
    v = new Float64Array(2 * N); hist = [[0, 0]]; n = 0; cero();
  }

  const B = document.getElementById('sim-difunde');
  if (B) {
    const M = 2000; let r, q, t, meta, hist;
    const lec = B.querySelector('#difunde-lectura'), c = controles(B, [['tau', 'd-t', 0]], () => cero());
    const med = () => { let s = 0; for (let i = 0; i < M; i++) s += q[4 * i] * q[4 * i] + q[4 * i + 1] * q[4 * i + 1]; return s / 2 / M; };
    const dib = MF.lienzo(B.querySelector('.lienzo'), (ctx, W, Al, col) => {
      const h0 = Math.floor(Al * 0.55), L = 3.2 * Math.sqrt(msd(300, c.tau())), e = Math.min(W, h0) / 2 / L;
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, h0); ctx.clip(); ctx.fillStyle = col.acc; ctx.globalAlpha = 0.7;
      for (let i = 0; i < M; i++) ctx.fillRect(W / 2 + e * q[4 * i] - 1, h0 / 2 + e * q[4 * i + 1] - 1, 2, 2); ctx.restore();
      const top = msd(300, c.tau()) * 1.1, P = panel(ctx, col, { x0: 60, x1: W - 14, y0: Al - 40, y1: h0 + 28, a: 0, b: 300, c: 0, d: top, tx: [0, 100, 200, 300], ty: [0, Math.round(top / 2), Math.round(top)], etX: 'tiempo', etY: '⟨x²⟩' });
      curva(ctx, P, s => msd(s, c.tau()), 0, 300, col.warn, true); linea(ctx, P, hist, col.acc, 2.2);
    });
    function paso() { const p = 1 - Math.exp(-1 / c.tau()); for (let i = 0; i < 4 * M; i += 4) { if (r() < p) { /* choca en un instante al azar del paso */ const s = r(), a = normal(r), b = normal(r); q[i] += s * q[i + 2] + (1 - s) * a; q[i + 1] += s * q[i + 3] + (1 - s) * b; q[i + 2] = a; q[i + 3] = b; } else { q[i] += q[i + 2]; q[i + 1] += q[i + 3]; } } t++; if (t % 3 === 0) hist.push([t, med()]); }
    const reloj = T.reloj(() => { for (let i = 0; i < 2 && t < meta; i++) paso(); mostrar(); return t < meta; });
    function mostrar() { lec.innerHTML = lineas([['tiempo', fmt(t, 0)], ['⟨x²⟩ medido', fmt(med(), 0)], ['fórmula de I8', fmt(msd(t, c.tau()), 0)], ['D = τ kT/m', fmt(c.tau(), 0)], ['régimen', t < c.tau() ? 'vuelo libre' : t < 5 * c.tau() ? 'intermedio' : 'difusivo']]); dib.redibujar(); }
    function cero() { reloj.parar(); r = T.azar(17); q = new Float64Array(4 * M); for (let i = 0; i < 4 * M; i += 4) { q[i + 2] = normal(r); q[i + 3] = normal(r); } t = meta = 0; hist = [[0, 0]]; mostrar(); }
    B.querySelector('#d-ir').addEventListener('click', () => { if (meta) return; meta = 300; if (T.quieto) { while (t < meta) paso(); mostrar(); } else reloj.andar(); });
    B.querySelector('#d-cero').addEventListener('click', cero);
    q = new Float64Array(4 * M); t = 0; hist = [[0, 0]]; cero();
  }

  const D = document.getElementById('sim-deltaf');
  if (D) {
    const lec = D.querySelector('#deltaf-lectura'), c = controles(D, [['g', 'g-g', 2], ['n', 'g-n', 0, v => v ? 'la densidad' : 'la presión']], () => mostrar());
    /* x = v_z/raíz(2kT/m); se integraron p_x y p_y: <(v²−a)> = x² + 1 − a, con a = 5/2 (presión) o 3/2 (densidad) */
    const f0 = x => Math.exp(-x * x) / Math.sqrt(Math.PI), f = x => f0(x) * (1 + c.g() * Math.SQRT2 * x * (x * x + 1 - (c.n() ? 1.5 : 2.5)));
    const dib = MF.lienzo(D.querySelector('.lienzo'), (ctx, W, H, col) => {
      const P = panel(ctx, col, { x0: 46, x1: W - 14, y0: H - 40, y1: 26, a: -3, b: 3, c: -0.05, d: 0.72, tx: [-3, -2, -1, 0, 1, 2, 3], ty: [0, 0.2, 0.4, 0.6], dy: 1, etX: 'v_z / √(2kT/m)', etY: 'densidad de probabilidad' });
      curva(ctx, P, f0, -3, 3, col['ink-2'], true, 1.6); curva(ctx, P, f, -3, 3, col.warn); vertical(ctx, P.X(0), P.m.y0, P.m.y1, col['ink-2']);
      T.rotulo(ctx, 'caliente', P.X(-2.9), 46, col.warn); T.rotulo(ctx, 'frío', P.X(2.9), 46, col.acc, 'right');
    });
    /* en unidades de n·raíz(kT/m) y n·kT·raíz(kT/m) */
    function mostrar() { const g = c.g(), n = c.n(), u = n ? g : 0, j = n ? 5 * g : 2.5 * g; lec.innerHTML = lineas([['flujo de partículas', fmt(u, 3)], ['flujo de energía', fmt(j, 3)], ['flujo de calor', fmt(2.5 * g, 3)], ['unidades', 'n√(kT/m), y por kT']]); dib.redibujar(); }
    mostrar();
  }
})();
