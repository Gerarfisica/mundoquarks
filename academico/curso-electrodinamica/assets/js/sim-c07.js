/* Clase 07 · #sim-mul y #sim-org.  MF.c07 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim; if (!T || !T.plano) return;
  const { fmt, panel, linea, punto, rotulo, lineas, horizontal, vertical, montar, mandos, plano, grilla, niveles, leg } = T, PI = Math.PI, h = .5;
  const D = { d: [[0, h, 1], [0, -h, -1]], l: [[0, 1, 1], [0, 0, -2], [0, -1, 1]], o: [[0, -1.5, -1], [0, -h, 3], [0, h, -3], [0, 1.5, 1]], c: [[h, h, 1], [-h, h, -1], [-h, -h, 1], [h, -h, -1]], p: [[0, h, 2], [0, -h, -1]], g: [-1, 1, 1, -1, -1, 1, 1, -1].map((q, k) => [Math.cos(k * PI / 4), Math.sin(k * PI / 4), q]) };
  const directo = (Q, x, y) => Q.reduce((s, [a, b, q]) => s + q / (Math.hypot(x - a, y - b) || 1e-6), 0);
  const corte = (Q, x, y, L) => { const r = Math.hypot(x, y); let s = 0; Q.forEach(([a, b, q]) => { const d = Math.hypot(a, b), c = d ? (a * x + b * y) / d / r : 0; const P = leg(Math.max(L, 1), c); for (let l = 0; l <= L; l++) s += q * Math.pow(d, l) * (d || !l ? P[l] : 0) / Math.pow(r, l + 1); }); return s; };
  const momentos = (q, d) => { const z = [-1, 0, 1]; const M = l => z.reduce((s, v, i) => s + q[i] * Math.pow(v - d, l), 0); return [M(0), M(1), 2 * M(2)]; };
  MF.c07 = { D, directo, corte, momentos };
  montar('mul', 640, (r, z, lec) => {
    let dib; const c = mandos(r, [['l', 'm-l', 0], ['r', 'm-r', 1], ['t', 'm-t', 0]], { d: 'm-d' }, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const Q = D[c.d()], L = c.l(), Hs = H * .62, S = 5, p = plano(ctx, col, W, Hs, { a: -S, b: S, c: -S, d: S, etX: 'x / s', etY: 'y / s' }), R = Math.max(...Q.map(q => Math.hypot(q[0], q[1])));
      const N = [.005, .015, .04, .1, .25, .6, 1.5], g = grilla(p, (x, y) => directo(Q, x, y), 90), G = grilla(p, (x, y) => Math.hypot(x, y) < R ? 0 : corte(Q, x, y, L), 90);
      niveles(ctx, p, g, N, col.naranja, 1.3); niveles(ctx, p, g, N.map(v => -v), col.acc, 1.3); ctx.setLineDash([4, 4]); niveles(ctx, p, G, N.concat(N.map(v => -v)), col.ink, 1); ctx.setLineDash([]);
      ctx.strokeStyle = col['ink-2']; ctx.beginPath(); ctx.arc(p.X(0), p.Y(0), p.X(R) - p.X(0), 0, 7); ctx.stroke(); Q.forEach(([a, b, q]) => punto(ctx, p, a, b, q > 0 ? col.naranja : col.acc, 3 + Math.abs(q)));
      const t = c.t() * PI / 180, rr = c.r(), X = u => u * Math.cos(t), Y = u => u * Math.sin(t); if (rr < S) punto(ctx, p, X(rr), Y(rr), col.ej, 5);
      const lg = v => Math.max(-6, Math.log10(Math.abs(v) + 1e-9)), A = [], B = []; for (let i = 0; i <= 160; i++) { const u = 1.2 + 6.8 * i / 160, e = directo(Q, X(u), Y(u)); A.push([Math.log10(u), lg(e)]); B.push([Math.log10(u), lg(e - corte(Q, X(u), Y(u), L))]); }
      const q = panel(ctx, col, { x0: 46, x1: W - 14, y0: H - 42, y1: Hs + 30, a: Math.log10(1.2), b: Math.log10(8), c: -6, d: 1, tx: [], ty: [-6, -4, -2, 0], etX: 'r / s (escala logarítmica, de 1,2 a 8)', etY: 'log₁₀: potencial (claro) y error (verde)' });
      linea(ctx, q, A, col.ink, 1.6); linea(ctx, q, B, col.ej, 2); vertical(ctx, q.X(Math.log10(rr)), q.m.y1, q.m.y0, col['ink-2']);
      const e = directo(Q, X(rr), Y(rr)), a = corte(Q, X(rr), Y(rr), L); lec.innerHTML = lineas([['exacto', fmt(e, 5) + ' q/s'], ['hasta ℓ = ' + L, fmt(a, 5) + ' q/s'], ['diferencia', fmt(a - e, 5) + ' q/s']]);
    });
  });
  montar('org', 460, (r, z, lec) => {
    let dib; const Q = { 1: [1, 0, 1], 2: [-1, 0, 1], 3: [1, -2, 1], 4: [1, 1, 1] }; const c = mandos(r, [['d', 'o-d', 1], ['r', 'o-r', 1]], { c: 'o-c' }, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const q = Q[c.c()], d = c.d(), R = c.r(), X = v => W / 2 + v * W / 8, y = 70; horizontal(ctx, y, 20, W - 20, col['ink-2']);
      q.forEach((v, i) => { if (!v) return; ctx.fillStyle = v > 0 ? col.naranja : col.acc; ctx.beginPath(); ctx.arc(X(i - 1), y, 6 + 2 * Math.abs(v), 0, 7); ctx.fill(); rotulo(ctx, (v > 0 ? '' : '−') + (Math.abs(v) > 1 ? Math.abs(v) : '') + 'q', X(i - 1), y - 18, col.ink); });
      ctx.fillStyle = col.ej; ctx.beginPath(); ctx.moveTo(X(d), y + 8); ctx.lineTo(X(d) - 7, y + 22); ctx.lineTo(X(d) + 7, y + 22); ctx.fill(); rotulo(ctx, 'origen', X(d), y + 38, col.ej);
      const f = k => { const P = []; for (let i = 0; i <= 120; i++) { const u = -3 + 6 * i / 120; P.push([u, momentos(q, u)[k]]); } return P; }, pn = panel(ctx, col, { x0: 46, x1: W - 14, y0: H - 42, y1: 150, a: -3, b: 3, c: -14, d: 26, tx: [-3, -1.5, 0, 1.5, 3], ty: [-10, 0, 10, 20], etX: 'd / s', etY: 'Q (q), p (qs), Q_zz (qs²)' });
      [[0, col.naranja], [1, col.acc], [2, col.pr]].forEach(([k, cc]) => { linea(ctx, pn, f(k).map(([a, b]) => [a, Math.max(-14, Math.min(26, b))]), cc, 2); }); horizontal(ctx, pn.Y(0), 46, W - 14, col.line); vertical(ctx, pn.X(d), pn.m.y1, pn.m.y0, col.ej);
      const m = momentos(q, d), D = R - d, ap = m[0] / D + m[1] / D ** 2 + m[2] / 2 / D ** 3, ex = q[0] / (R + 1) + q[1] / R + q[2] / (R - 1);
      lec.innerHTML = lineas([['carga (naranja)', fmt(m[0], 2) + ' q'], ['dipolo (celeste)', fmt(m[1], 2) + ' qs'], ['Q_zz (violeta)', fmt(m[2], 2) + ' qs²'], ['en el eje, aproximado', fmt(ap, 5) + ' q/s'], ['en el eje, exacto', fmt(ex, 5) + ' q/s']]);
    });
  });
})();
