/* Clase 21 · #sim-acc2 y #sim-adi.  MF.c21 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim, M = MF && MF.mec; if (!M) return;
  const { fmt, panel, linea, punto, vertical, rotulo } = T, P = Math.PI;
  /* pe(q, E): p² ; a, b: intervalo; rot: q es un ángulo; dos: por debajo de la separatriz se toma sólo q > 0 */
  const sis = {
    osc: { p2: (q, E) => 2 * E - q * q, a: -3, b: 3, lo: 0, hi: 3.5, sep: null, tx: [-2, 0, 2] },
    pen: { p2: (q, E) => 2 * (E + Math.cos(q)), a: -P, b: P, lo: -1, hi: 3, sep: 1, rot: true, tx: [-P, 0, P], d: 2 },
    val: { p2: (q, E) => 2 * (E - Math.abs(q)), a: -3.2, b: 3.2, lo: 0, hi: 3, sep: null, tx: [-2, 0, 2] },
    poz: { p2: (q, E) => 2 * E - (Math.abs(q) - 1) ** 2, a: -3, b: 3, lo: 0, hi: 1.6, sep: .5, dos: true, tx: [-1, 0, 1] },
    cic: { p2: (q, E) => 8 * Math.cos(q / 2) ** 2 * (E - 2 * Math.sin(q / 2) ** 2), a: -P, b: P, lo: 0, hi: 1.98, sep: null, tx: [-P, 0, P], d: 2 }
  };
  /* tramos donde p² > 0, con extremos por bisección; integral con el cambio q = medio + semi·sen u */
  function tramos(s, E) { const n = 601, R = []; let ini = null; const f = q => s.p2(q, E); for (let i = 0; i <= n; i++) { const q = s.a + (s.b - s.a) * (i + (i === 0 ? 1e-6 : i === n ? -1e-6 : 0)) / n, v = f(q) > 0; if (v && ini === null) ini = i ? M.raiz(f, q - 1.003 * (s.b - s.a) / n, q) : s.a; if (!v && ini !== null) { R.push([ini, M.raiz(f, q - 1.003 * (s.b - s.a) / n, q)]); ini = null; } } if (ini !== null) R.push([ini, s.b]); return R; }
  function area1(s, E, a, b) { const n = 600, m = (a + b) / 2, h = (b - a) / 2; let S = 0; for (let i = 0; i < n; i++) { const u = -P / 2 + P * (i + .5) / n; S += Math.sqrt(Math.max(0, s.p2(m + h * Math.sin(u), E))) * h * Math.cos(u) * P / n; } return S; }
  function accion(k, E) { const s = sis[k]; let t = tramos(s, E); if (s.dos && E < s.sep) t = t.filter(x => x[1] > 1e-3 && x[0] > -1e-3); let A = 0; for (const x of t) A += s.p2(0, E) > 0 && x[0] < 0 && x[1] > 0 ? area1(s, E, x[0], 0) + area1(s, E, 0, x[1]) : area1(s, E, x[0], x[1]); return A * (s.rot && E > s.sep ? 1 : 2) / (2 * P); }
  const periodo = (k, E) => { const h = 2e-4 * (sis[k].hi - sis[k].lo); return 2 * P * (accion(k, E + h) - accion(k, E - h)) / (2 * h); };
  /* frecuencia que pasa de 1 a w en un tiempo D, con derivada suave */
  const frec = (t, w, D) => { const u = Math.max(0, Math.min(1, t / D)); return 1 + (w - 1) * u * u * (3 - 2 * u); };
  const ene = (t, y, w, D) => (y[1] ** 2 + frec(t, w, D) ** 2 * y[0] ** 2) / 2;
  MF.c21 = { accion, periodo, frec, ene };
  M.armar({
    id: 'acc2', alto: 520, ids: [['e', 'acc2-e', 2]], elige: { s: 'acc2-s' },
    listo: (S, c) => { const k = c.s(), s = sis[k], d = s.hi - s.lo; S.E = s.lo + d * c.e(); if (s.sep !== null && Math.abs(S.E - s.sep) < .004 * d) S.E = s.sep + .004 * d; S.J = accion(k, S.E); S.T = periodo(k, S.E); if (S.k !== k) { S.k = k; S.G = []; for (let i = 1; i <= 120; i++) { const E = s.lo + d * i / 120 + 1e-6; S.G.push([E, accion(k, E)]); } } },
    pinta: (ctx, W, H, col, S, c) => {
      const s = sis[c.s()], h1 = H * .56, E = S.E; let pm = 0; for (let i = 0; i <= 200; i++) pm = Math.max(pm, s.p2(s.a + (s.b - s.a) * i / 200, s.hi)); pm = Math.sqrt(pm) * 1.05;
      const p = panel(ctx, col, { x0: 44, x1: W - 12, y0: h1, y1: 28, a: s.a, b: s.b, c: -pm, d: pm, tx: s.tx, dx: s.d || 0, ty: [0], etX: 'q', etY: 'p' });
      const curva = (e, color, w, rel) => { let t = tramos(s, e); const sig = s.rot && e > s.sep && rel ? [1] : [1, -1]; for (const x of t) { const U = [], n = 160; for (let i = 0; i <= n; i++) { const q = (x[0] + x[1]) / 2 - (x[1] - x[0]) / 2 * Math.cos(P * i / n); U.push([q, Math.sqrt(Math.max(0, s.p2(q, e)))]); } if (rel && !(s.dos && e < s.sep && x[0] < 0)) { ctx.save(); ctx.globalAlpha = .22; ctx.fillStyle = col.acc; ctx.beginPath(); U.forEach((q, i) => i ? ctx.lineTo(p.X(q[0]), p.Y(q[1])) : ctx.moveTo(p.X(q[0]), p.Y(q[1]))); U.slice().reverse().forEach(q => ctx.lineTo(p.X(q[0]), p.Y(sig.length > 1 ? -q[1] : 0))); ctx.closePath(); ctx.fill(); ctx.restore(); } for (const g of sig) linea(ctx, p, U.map(q => [q[0], g * q[1]]), color, w); } };
      for (let i = 1; i < 7; i++) curva(s.lo + (s.hi - s.lo) * i / 7, col['ink-2'], .7); if (s.sep !== null) curva(s.sep + 1e-6, col.warn, 1.6); curva(E, col.acc, 2.6, true);
      const Jm = Math.max(...S.G.map(q => q[1])) * 1.08, r = panel(ctx, col, { x0: 44, x1: W - 12, y0: H - 38, y1: h1 + 52, a: s.lo, b: s.hi, c: 0, d: Jm, tx: [s.lo, s.hi], dx: 1, ty: [0, Math.floor(Jm)], etX: 'E', etY: 'J' });
      if (s.sep === null) linea(ctx, r, S.G, col.ej, 2); else { linea(ctx, r, S.G.filter(q => q[0] < s.sep), col.ej, 2); linea(ctx, r, S.G.filter(q => q[0] > s.sep), col.ej, 2); vertical(ctx, r.X(s.sep), r.m.y1, r.m.y0, col.warn); } punto(ctx, r, E, S.J, col.acc, 6);
    },
    lee: (S, c) => [['E', fmt(S.E, 3)], ['J', fmt(S.J, 4)], ['período', fmt(S.T, 3)], ['frecuencia', fmt(2 * P / S.T, 3)]]
  });
  M.armar({
    id: 'adi', alto: 460, ids: [['w', 'adi-w', 2], ['t', 'adi-t', 1], ['f', 'adi-f', 2]], h: .005, cada: 8, ritmo: 6, previo: 45, largo: 4000, inicio: c => [Math.sin(c.f()), Math.cos(c.f())], f: (t, y, c) => [y[1], -(frec(t, c.w(), c.t()) ** 2) * y[0]], guarda: (y, t, c) => [t, y[0], ene(t, y, c.w(), c.t())], fin: (y, t, c) => t > c.t() + 20 ? 'fin' : '',
    pinta: (ctx, W, H, col, S, c) => {
      const D = c.t(), w = c.w(), tf = D + 20, tx = [0, Math.round(D), Math.round(tf)]; let q = 1.1, e = 1; S.tr.forEach(z => { q = Math.max(q, 1.1 * Math.abs(z[1])); e = Math.max(e, 2.2 * z[2], 1.1 * w, 2.2 * z[2] / frec(z[0], w, D)); });
      const a = panel(ctx, col, { x0: 40, x1: W - 12, y0: H * .42, y1: 28, a: 0, b: tf, c: -q, d: q, tx, ty: [0], etY: 'q' }), b = panel(ctx, col, { x0: 40, x1: W - 12, y0: H - 38, y1: H * .42 + 50, a: 0, b: tf, c: 0, d: e, tx, ty: [0, 1], etX: 't' });
      linea(ctx, a, S.tr.map(z => [z[0], z[1]]), col.acc, 1.5); vertical(ctx, a.X(D), a.m.y1, b.m.y0, col['ink-2']);
      linea(ctx, b, S.tr.map(z => [z[0], frec(z[0], w, D)]), col.eq, 2); linea(ctx, b, S.tr.map(z => [z[0], 2 * z[2]]), col.warn, 2); linea(ctx, b, S.tr.map(z => [z[0], 2 * z[2] / frec(z[0], w, D)]), col.ej, 2.6);
      rotulo(ctx, 'J/J₀', W - 12, H * .42 + 40, col.ej, 'right'); rotulo(ctx, 'E/E₀', W - 58, H * .42 + 40, col.warn, 'right'); rotulo(ctx, 'ω/ω₀', W - 106, H * .42 + 40, col.eq, 'right');
    },
    lee: (S, c) => { const e = 2 * ene(S.t, S.y, c.w(), c.t()), w = frec(S.t, c.w(), c.t()); return [['ω/ω₀', fmt(w, 3)], ['E/E₀', fmt(e, 3)], ['J/J₀', fmt(e / w, 4)], ['cambio de J', fmt(100 * (e / w - 1), 2) + ' %']]; }
  });
})();
