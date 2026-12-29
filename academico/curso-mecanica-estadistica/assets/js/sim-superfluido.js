/* Clase 20 · simulaciones: #sim-landauc, #sim-dosfl, #sim-esfera.  MF.helio deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim;
  if (!T) return;
  const { fmt, panel, curva, linea, punto, vertical, controles, lineas } = T;
  const k = 1.380649e-23, hb = 1.054572e-34, mu = 0.16 * 6.6465e-27, u = 238, rho = 145, p0 = 1.92e10 * hb;
  const eps = (q, D) => { /* K contra 1/Å; hermite entre el fonón y el rotón, como en la figura de B */
    const c = u * 1e10 * hb / k, r = x => D + Math.pow(1e10 * hb * (x - 1.92), 2) / 2 / mu / k, H = (x, a, b, fa, fb, da, db) => { const t = (x - a) / (b - a); return (2 * t ** 3 - 3 * t * t + 1) * fa + (t ** 3 - 2 * t * t + t) * (b - a) * da + (3 * t * t - 2 * t ** 3) * fb + (t ** 3 - t * t) * (b - a) * db; };
    if (q < 0.5) return c * q; if (q < 1.1) return H(q, 0.5, 1.1, c * 0.5, 13.8, c, 0); if (q < 1.75) return H(q, 1.1, 1.75, 13.8, r(1.75), 0, (r(1.7501) - r(1.7499)) / 2e-4); return r(q);
  };
  const vc = D => Math.min(u, (Math.sqrt(p0 * p0 + 2 * mu * D * k) - p0) / mu);
  const he = t => { const x = 8.65 / t, Cf = 2 * Math.PI ** 2 * k ** 4 * t ** 3 / 15 / (hb * u) ** 3, n = p0 * p0 * Math.sqrt(2 * Math.PI * mu * k * t) / (2 * Math.PI ** 2 * hb ** 3) * Math.exp(-x), Cr = n * k * (x * x + x + 0.75), rf = Cf * t / 3 / u / u, rr = p0 * p0 * n / 3 / k / t, S = Cf / 3 + n * k * (x + 1.5), r = rf + rr; return { Cf: Cf / rho, Cr: Cr / rho, rf: rf / rho, rr: rr / rho, u2: Math.sqrt(t * S * S * (rho - r) / rho / (Cf + Cr) / r) }; };
  MF.helio = { eps, vc, he };

  const A = document.getElementById('sim-landauc');
  if (A) {
    const lec = A.querySelector('#landauc-lectura'), c = controles(A, [['v', 's-v', 0], ['d', 's-d', 2]], () => mostrar()), g = q => eps(q, c.d()) - c.v() * 1e10 * hb / k * q;
    const dib = MF.lienzo(A.querySelector('.lienzo'), (ctx, W, H, col) => { const L = y => Math.max(-20, Math.min(18, y)), P = panel(ctx, col, { x0: 46, x1: W - 14, y0: H - 40, y1: 24, a: 0, b: 2.4, c: -20, d: 18, tx: [0, 0.5, 1, 1.5, 2], ty: [-20, -10, 0, 10], dx: 1, etX: 'p/ħ, en 1/Å', etY: 'energía / k, en K' }); curva(ctx, P, () => 0, 0, 2.4, col['ink-2'], true, 1.2); curva(ctx, P, q => L(eps(q, c.d())), 0, 2.4, col['ink-2'], false, 1.4); curva(ctx, P, q => L(g(q)), 0, 2.4, col.acc, false, 2.6); let b = 0.01; for (let q = 0.01; q < 2.4; q += 0.01) if (g(q) < g(b)) b = q; if (g(b) < 0) punto(ctx, P, b, L(g(b)), col.warn); });
    function mostrar() { const v = vc(c.d()); lec.innerHTML = lineas([['velocidad crítica (m/s)', fmt(v, 1)], ['Δ/p₀ (m/s)', fmt(c.d() * k / p0, 1)], ['estado', c.v() > v ? 'se frena' : 'fluye sin fricción']]); dib.redibujar(); }
    mostrar();
  }

  const B = document.getElementById('sim-dosfl');
  if (B) {
    const lec = B.querySelector('#dosfl-lectura'), c = controles(B, [['t', 'd-t', 2]], () => mostrar());
    const dib = MF.lienzo(B.querySelector('.lienzo'), (ctx, W, H, col) => { const w = W * 0.5; let P = panel(ctx, col, { x0: 40, x1: w - 8, y0: H - 40, y1: 26, a: 0, b: 2, c: 0, d: 0.4, tx: [0, 1, 2], ty: [0, 0.2, 0.4], dy: 1, etX: 'T (K)', etY: 'ρn/ρ' }); curva(ctx, P, t => { const h = he(Math.max(0.05, t)); return h.rf + h.rr; }, 0, 2, col.acc, false, 2.4); let h = he(c.t()); punto(ctx, P, c.t(), h.rf + h.rr, col.warn); P = panel(ctx, col, { x0: w + 40, x1: W - 14, y0: H - 40, y1: 26, a: 0, b: 2, c: 0, d: 150, tx: [0, 1, 2], ty: [0, 50, 100, 150], etX: 'T (K)', etY: 'segundo sonido (m/s)' }); curva(ctx, P, t => he(t).u2, 0.1, 2, col.acc, false, 2.4); punto(ctx, P, c.t(), h.u2, col.warn); });
    function mostrar() { const h = he(c.t()); lec.innerHTML = lineas([['C fonones (J/kg K)', fmt(h.Cf, 2)], ['C rotones (J/kg K)', fmt(h.Cr, 2)], ['ρn/ρ, en ‰', fmt((h.rf + h.rr) * 1e3, 4)], ['parte de los rotones', fmt(100 * h.rr / (h.rf + h.rr), 0) + ' %'], ['segundo sonido (m/s)', fmt(h.u2, 1)]]); dib.redibujar(); }
    mostrar();
  }

  const D = document.getElementById('sim-esfera');
  if (D) {
    const N = 900; let r, p, n, meta; const lec = D.querySelector('#esfera-lectura'), c = controles(D, [['e', 'e-e', 2], ['t', 'e-t', 2]], () => mostrar());
    const nuevo = () => { const a = 2 * Math.PI * r(), q = Math.sqrt(r()); return [q * Math.cos(a), q * Math.sin(a)]; };
    const media = () => p.reduce((s, q) => s + q[0], 0) / N;
    const dib = MF.lienzo(D.querySelector('.lienzo'), (ctx, W, H, col) => { const R = Math.max(10, Math.min(W * 0.36, (H - 40) / 2.2)), x = W * 0.42, y = H / 2; ctx.strokeStyle = col['ink-2']; ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.stroke(); p.forEach(q => { ctx.fillStyle = Math.hypot(q[0], q[1]) > 1 ? col.warn : col.acc; ctx.beginPath(); ctx.arc(x + R * q[0], y - R * q[1], 1.8, 0, 7); ctx.fill(); }); T.rotulo(ctx, 'impulso, sentido de la fuerza →', 12, H - 12, col['ink-2']); });
    const paso = () => { const dt = 0.02, q = 1 - Math.exp(-dt / c.t()); p.forEach((v, i) => { if (r() < q) p[i] = nuevo(); else v[0] += c.e() * dt; }); n++; };
    const reloj = T.reloj(() => { for (let i = 0; i < 2 && n < meta; i++) paso(); mostrar(); return n < meta; });
    function mostrar() { lec.innerHTML = lineas([['tiempo', fmt(n * 0.02, 1)], ['corrimiento medio', fmt(media(), 3)], ['eEτ', fmt(c.e() * c.t(), 3)], ['fuera de la esfera', fmt(100 * p.filter(q => Math.hypot(q[0], q[1]) > 1).length / N, 0) + ' %']]); dib.redibujar(); }
    function cero() { reloj.parar(); r = T.azar(9); p = Array.from({ length: N }, nuevo); n = meta = 0; mostrar(); }
    D.querySelector('#e-ir').addEventListener('click', () => { if (meta >= 6000) return; meta += 300; if (T.quieto) { while (n < meta) paso(); mostrar(); } else reloj.andar(); });
    D.querySelector('#e-cero').addEventListener('click', cero); p = []; n = 0; r = T.azar(9); p = [[0, 0]]; cero();
  }
})();
