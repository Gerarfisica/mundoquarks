/* Clase 24 · #sim-mul y #sim-gir.  MF.c24 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim; if (!T || !T.panel) return;
  const { fmt, linea, horizontal, panel, lineas, montar, mandos, marcas } = T, PI = Math.PI;
  const pat = (m, k, f, t) => { const s = Math.sin(t) ** 2, c = Math.cos(t); return s * (1 + 2 * k * c * Math.cos(f) + k * k * c * c + m * m); };
  const tot = (m, k) => 8 * PI / 3 * (1 + m * m) + 8 * PI / 15 * k * k;
  /* campo lejano de una carga: ángulo de fase d; componentes θ y φ en unidades q a ω² / c² r */
  const uno = (b, th, tau, d) => { const s = Math.sin(th), c = Math.cos(th); let u = tau; for (let i = 0; i < 60; i++) { const g = u - b * s * Math.cos(u + d) - tau, h = 1 + b * s * Math.sin(u + d); u -= g / h; } const f = u + d, n = [s, 0, c], B = [-b * Math.sin(f), b * Math.cos(f), 0], A = [-Math.cos(f), -Math.sin(f), 0], k = 1 - n[0] * B[0], nA = n[0] * A[0], v = [0, 1, 2].map(i => ((n[i] - B[i]) * nA - A[i] * k) / k ** 3); return [v[0] * c - v[2] * s, v[1]]; };
  const FU = { 1: [[1, 0]], o: [[1, 0], [-1, PI]], i: [[1, 0], [1, PI]], 4: [[1, 0], [1, PI / 2], [1, PI], [1, 1.5 * PI]] };
  const exacto = (k, b, th, t) => FU[k].reduce((a, [q, d]) => { const e = uno(b, th, t, d); return [a[0] + q * e[0], a[1] + q * e[1]]; }, [0, 0]);
  const mult = (k, b, th, t) => FU[k].reduce((a, [q, d]) => { const f = t + d, s = Math.sin(th), c = Math.cos(th); return [a[0] + q * (c * Math.cos(f) - 2 * b * s * c * Math.sin(2 * f)), a[1] + q * (Math.sin(f) + 2 * b * s * Math.cos(2 * f))]; }, [0, 0]);
  MF.c24 = { pat, tot, exacto, mult };
  montar('mul', 380, (r, z, lec) => {
    let dib; const c = mandos(r, [['m', 'm-m', 2], ['q', 'm-q', 2], ['f', 'm-f', 0]], {}, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const m = c.m(), k = c.q(), f = c.f() * PI / 180, X = W / 2, Y = H / 2, R = Math.min(W, H) / 2 - 22; let M = 0, tm = 0; for (let i = 0; i <= 3600; i++) { const t = i * PI / 3600, v = pat(m, k, f, t); if (v > M) { M = v; tm = t; } }
      ctx.strokeStyle = col.line; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X, Y - R); ctx.lineTo(X, Y + R); ctx.moveTo(X - R, Y); ctx.lineTo(X + R, Y); ctx.stroke();
      const cur = (g, cc, w, d) => { ctx.strokeStyle = cc; ctx.lineWidth = w; ctx.setLineDash(d); ctx.beginPath(); for (let i = 0; i <= 720; i++) { const t = i * PI / 360, v = g(t) / M * R; ctx.lineTo(X + v * Math.sin(t), Y - v * Math.cos(t)); } ctx.stroke(); ctx.setLineDash([]); };
      cur(t => Math.sin(t) ** 2, col['ink-2'], 1.3, [5, 4]); cur(t => pat(m, k, f, t), col.acc, 2.4, []); ctx.fillStyle = col.naranja; ctx.beginPath(); ctx.arc(X, Y, 4, 0, 7); ctx.fill(); ctx.font = '14px Inter, sans-serif'; ctx.fillStyle = col['ink-2']; ctx.fillText('z', X + 8, Y - R + 12);
      let up = 0; for (let i = 0; i < 1000; i++) { const t = (i + .5) * PI / 2000; up += pat(m, k, f, t) * Math.sin(t) * 2 * PI * PI / 2000; }
      const P = tot(m, k), P0 = tot(0, 0); lec.innerHTML = lineas([['ángulo del máximo', fmt(tm * 180 / PI, 1) + '°'], ['potencia, contra p solo', fmt(P / P0, 3)], ['parte de p', fmt(100 * P0 / P, 1) + ' %'], ['parte de m', fmt(100 * m * m * P0 / P, 1) + ' %'], ['parte de Q', fmt(100 * .2 * k * k * P0 / P, 1) + ' %'], ['sale hacia arriba', fmt(100 * up / P, 1) + ' %']]);
    });
  });
  montar('gir', 360, (r, z, lec) => {
    let dib; const c = mandos(r, [['b', 'g-b', 2], ['t', 'g-t', 0]], { k: 'g-k' }, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const k = c.k(), b = c.b(), th = c.t() * PI / 180, N = 600, P = [], Q = []; let M = 1e-9, e2 = 0, q2 = 0; for (let i = 0; i <= N; i++) { const t = 4 * PI * i / N, a = exacto(k, b, th, t), m = mult(k, b, th, t); P.push([t / 2 / PI, a[1]]); Q.push([t / 2 / PI, m[1]]); M = Math.max(M, Math.abs(a[1]), Math.abs(m[1])); if (i < N) { e2 += (a[0] ** 2 + a[1] ** 2) / N; q2 += (m[0] ** 2 + m[1] ** 2) / N; } }
      const pot = Math.pow(10, Math.floor(Math.log10(M))), u = [1, 2, 5, 10].map(x => x * pot).find(x => x >= M), p = panel(ctx, col, { x0: 56, x1: W - 14, y0: H - 42, y1: 24, a: 0, b: 2, c: -u * 1.05, d: u * 1.05, tx: [0, .5, 1, 1.5, 2], ty: [-u, 0, u], dx: 1, dy: Math.max(0, 1 - Math.floor(Math.log10(u))), etX: 't / período', etY: 'E según φ' });
      horizontal(ctx, p.Y(0), p.m.x0, p.m.x1, col.line); linea(ctx, p, P, col.acc, 2.4); ctx.setLineDash([6, 4]); linea(ctx, p, Q, col.naranja, 1.8); ctx.setLineDash([]);
      lec.innerHTML = lineas([['intensidad media, exacta', fmt(e2, 4)], ['con p y Q', fmt(q2, 4)], ['unidad de E', 'q a ω² / c² r'], ['una carga, sin retardo', fmt((1 + Math.cos(th) ** 2) / 2, 4)]]);
    });
  });
})();
