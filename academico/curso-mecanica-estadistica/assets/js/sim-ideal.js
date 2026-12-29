/* Clase 11 · simulaciones: #sim-ocupa, #sim-diez, #sim-virial. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim, Q = MF && MF.cuant;
  if (!T || !Q) return;
  const { fmt, panel, curva, linea, barras, punto, vertical, controles, lineas } = T;
  const FD = x => 1 / (Math.exp(x) + 1), BE = x => x > 0 ? 1 / (Math.exp(x) - 1) : Infinity;
  /* x = λ³/gv; devuelve Pv/kT exacta */
  const presion = (x, s) => { const h = s > 0 ? Q.fermi : Q.bose, e = Q.invertir(y => h(1.5, y), x, -20, s > 0 ? 40 : 0); return h(2.5, e) / x; };
  MF.ideal = { FD, BE, presion };

  const A = document.getElementById('sim-ocupa');
  if (A) {
    const lec = A.querySelector('#ocupa-lectura'), c = controles(A, [['x', 'o-x', 2]], () => mostrar());
    const dib = MF.lienzo(A.querySelector('.lienzo'), (ctx, W, H, col) => {
      const h0 = Math.floor(H * 0.55), x = c.x(), y = Math.exp(-x);
      const P = panel(ctx, col, { x0: 40, x1: W - 14, y0: h0 - 34, y1: 26, a: -2, b: 5, c: 0, d: 3, tx: [-2, 0, 2, 4], ty: [0, 1, 2, 3], etX: '(ε − μ)/kT', etY: 'ocupación media' });
      curva(ctx, P, u => Math.exp(-u), -2, 5, col['ink-2'], true, 1.6); curva(ctx, P, FD, -2, 5, col.acc); curva(ctx, P, BE, 0.02, 5, col.warn);
      vertical(ctx, P.X(x), P.m.y0, P.m.y1, col['ink-2']); punto(ctx, P, x, FD(x), col.acc, 5); if (BE(x) < 3) punto(ctx, P, x, BE(x), col.warn, 5);
      const R = panel(ctx, col, { x0: 40, x1: W - 14, y0: H - 40, y1: h0 + 30, a: -0.6, b: 8.6, c: 0, d: 1, tx: [0, 2, 4, 6, 8], ty: [0, 0.5, 1], dy: 1, etX: 'partículas en el estado', etY: 'probabilidad' });
      barras(ctx, R, [0, 1].map(n => [n - 0.2, n ? y / (1 + y) : 1 / (1 + y)]), 0.36, col.acc, 0.8); barras(ctx, R, Array.from({ length: 9 }, (_, n) => [n + 0.2, (1 - y) * Math.pow(y, n)]), 0.36, col.warn, 0.8);
    });
    function mostrar() { const f = FD(c.x()), b = BE(c.x()); lec.innerHTML = lineas([['clásico', fmt(Math.exp(-c.x()), 3)], ['fermiones, media', fmt(f, 3)], ['desvío', fmt(Math.sqrt(f * (1 - f)), 3)], ['bosones, media', fmt(b, 3)], ['desvío', fmt(Math.sqrt(b * (1 + b)), 3)]]); dib.redibujar(); }
    mostrar();
  }

  const B = document.getElementById('sim-diez');
  if (B) {
    const N = 10, L = 40; let r, p, cu, tot, meta, e;
    const lec = B.querySelector('#diez-lectura'), c = controles(B, [['t', 'm-t', 1], ['e', 'm-e', 0, v => v ? 'fermiones' : 'bosones']], () => cero());
    const oc = (j, mu) => (c.e() ? FD : BE)((j - mu) / c.t());
    const quimico = () => { const s = m => { let a = 0; for (let j = 0; j < 400; j++) a += oc(j, m); return a; }; return Q.invertir(s, N, -200, c.e() ? 200 : -1e-9); };
    let mu = 0;
    const dib = MF.lienzo(B.querySelector('.lienzo'), (ctx, W, H, col) => {
      const n = c.e() ? 24 : 16, top = c.e() ? 1.15 : Math.max(3, oc(0, mu) * 1.15, tot ? cu[0] / tot * 1.1 : 0), w = Math.min(90, W * 0.2);
      const ky = (H - 60) / n; /* esquema de niveles a la izquierda */
      ctx.strokeStyle = col['ink-2']; ctx.lineWidth = 1; const oq = new Array(L).fill(0); p.forEach(k => oq[k]++);
      for (let j = 0; j < n; j++) { const y = H - 40 - j * ky; ctx.beginPath(); ctx.moveTo(10, y); ctx.lineTo(10 + w, y); ctx.stroke(); ctx.fillStyle = c.e() ? col.acc : col.warn; for (let i = 0; i < oq[j]; i++) { ctx.beginPath(); ctx.arc(10 + w * (i + 1) / (oq[j] + 1), y - 4, 3.5, 0, 2 * Math.PI); ctx.fill(); } }
      const P = panel(ctx, col, { x0: w + 60, x1: W - 14, y0: H - 40, y1: 26, a: -0.5, b: n, c: 0, d: top, tx: [0, 5, 10, 15, 20].filter(v => v < n), ty: c.e() ? [0, 0.5, 1] : [0, Math.round(top / 2)], dy: c.e() ? 1 : 0, etX: 'nivel', etY: 'ocupación media' });
      linea(ctx, P, Array.from({ length: n }, (_, j) => [j, oc(j, mu)]), col['ink-2'], 1.6); if (tot) for (let j = 0; j < n; j++) punto(ctx, P, j, cu[j] / tot, c.e() ? col.acc : col.warn, 4);
    });
    /* bosones: el estado es la lista de ocupaciones; al mover una partícula del nivel a al b la propuesta elige un nivel ocupado,
       y el factor corrige que el número de niveles ocupados puede cambiar */
    function barrido() {
      for (let i = 0; i < 3 * N; i++) {
        const k = Math.floor(r() * N), a = p[k], b = a + (r() < 0.5 ? -1 : 1) * (1 + Math.floor(3 * r())); if (b < 0 || b >= L) continue;
        if (c.e()) { if (p.includes(b)) continue; if (b < a || r() < Math.exp((a - b) / c.t())) { p[k] = b; e += b - a; } }
        else { let na = 0, nb = 0; for (const v of p) { if (v === a) na++; if (v === b) nb++; } /* propuesta ∝ na/N; vuelta ∝ (nb+1)/N */ if (r() < (nb + 1) / na * Math.exp((a - b) / c.t())) { p[k] = b; e += b - a; } }
      }
    }
    let es = 0;
    function paso() { barrido(); if (tot >= 0) { p.forEach(k => cu[k]++); es += e; } tot++; }
    const reloj = T.reloj(() => { for (let i = 0; i < 60 && tot < meta; i++) paso(); mostrar(); return tot < meta; });
    function mostrar() { lec.innerHTML = lineas([['configuraciones', fmt(Math.max(0, tot), 0)], ['energía ahora, en ħω', fmt(e, 0)], ['energía media', tot > 0 ? fmt(es / tot, 1) : '…'], ['exacta', fmt(exacta(), 1)], ['μ gran canónico, en ħω', fmt(mu, 2)]]); dib.redibujar(); }
    const exacta = () => { let s = c.e() ? N * (N - 1) / 2 : 0; for (let k = 1; k <= N; k++) s += k / (Math.exp(k / c.t()) - 1); return s; };
    function cero() { reloj.parar(); r = T.azar(14); p = Array.from({ length: N }, (_, i) => c.e() ? i : 0); e = c.e() ? N * (N - 1) / 2 : 0; cu = new Array(L).fill(0); es = 0; tot = meta = 0; mu = quimico(); for (let i = 0; i < 300; i++) barrido(); mostrar(); }
    B.querySelector('#m-ir').addEventListener('click', () => { if (meta >= 40000) return; meta += 8000; if (T.quieto) { while (tot < meta) paso(); mostrar(); } else reloj.andar(); });
    p = []; cu = []; tot = 0; e = 0; cero();
  }

  const D = document.getElementById('sim-virial');
  if (D) {
    const lec = D.querySelector('#virial-lectura'), c = controles(D, [['x', 'p-x', 2]], () => mostrar());
    const pts = { 1: [[0, 1]], '-1': [[0, 1]] }; for (let x = 0.05; x < 2.62; x += 0.05) { pts[1].push([x, presion(x, 1)]); if (x < 2.61) pts[-1].push([x, presion(x, -1)]); }
    const v1 = (x, s) => 1 + s * x / Math.pow(2, 2.5), v2 = (x, s) => v1(x, s) + (1 / 8 - 2 / Math.pow(3, 2.5)) * x * x;
    const dib = MF.lienzo(D.querySelector('.lienzo'), (ctx, W, H, col) => {
      const P = panel(ctx, col, { x0: 46, x1: W - 14, y0: H - 40, y1: 26, a: 0, b: 2.7, c: 0.4, d: 1.6, tx: [0, 0.5, 1, 1.5, 2, 2.5], dx: 1, ty: [0.4, 0.8, 1.2, 1.6], dy: 1, etX: 'λ³/gv', etY: 'Pv/kT' });
      [[1, col.acc], [-1, col.warn]].forEach(([s, k]) => { linea(ctx, P, pts[s], k, 2.4); curva(ctx, P, x => v1(x, s), 0, 2.61, k, true, 1.4); punto(ctx, P, c.x(), presion(c.x(), s), k); });
      T.rotulo(ctx, 'fermiones', P.X(1.5), P.Y(1.42), col.acc); T.rotulo(ctx, 'bosones', P.X(1.5), P.Y(0.62), col.warn);
    });
    function mostrar() { const x = c.x(); lec.innerHTML = lineas([['fermiones, exacta', fmt(presion(x, 1), 4)], ['una corrección', fmt(v1(x, 1), 4)], ['dos', fmt(v2(x, 1), 4)], ['bosones, exacta', fmt(presion(x, -1), 4)], ['una corrección', fmt(v1(x, -1), 4)], ['dos', fmt(v2(x, -1), 4)]]); dib.redibujar(); }
    mostrar();
  }
})();
