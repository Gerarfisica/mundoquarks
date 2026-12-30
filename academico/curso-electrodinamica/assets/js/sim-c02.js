/* Clase 02 · #sim-esf y #sim-cun.  MF.c02 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim; if (!T || !T.plano) return;
  const { fmt, punto, lineas, montar, mandos, plano, grilla, niveles, relleno, linCampo } = T;
  /* cargas: [q, x, y] en el plano del dibujo */
  const pot = (Q, x, y) => Q.reduce((s, c) => s + c[0] / Math.max(1e-9, Math.hypot(x - c[1], y - c[2])), 0);
  const campo = (Q, x, y) => Q.reduce((s, c) => { const u = x - c[1], v = y - c[2], r = Math.hypot(u, v) ** 3 + 1e-12; return [s[0] + c[0] * u / r, s[1] + c[0] * v / r]; }, [0, 0]);
  const esfera = (d, m) => [[1, d, 0], [-1 / d, 1 / d, 0], [(m === 't' ? 0 : 1 / d) + (m === 'q' ? 1 : 0), 0, 0]];
  const fuerza = Q => campo(Q.slice(1), Q[0][1], Q[0][2]);
  const cuna = (n, f, r) => { const a = f * Math.PI / n, Q = []; for (let k = 0; k < n; k++) for (const s of [1, -1]) { const t = s * a + 2 * Math.PI * k / n; Q.push([s, r * Math.cos(t), r * Math.sin(t)]); } return Q; };
  const borde = (Q, n) => { let m = 0; for (let i = 1; i <= 60; i++) for (const t of [0, Math.PI / n]) m = Math.max(m, Math.abs(pot(Q, i / 40 * Math.cos(t), i / 40 * Math.sin(t)))); return m; };
  /* flujo por el borde de la esfera, para medir la carga inducida: integral de superficie */
  const carga = Q => { const N = 400; let s = 0; for (let i = 0; i < N; i++) { const t = Math.PI * (i + .5) / N, e = campo(Q, Math.cos(t), Math.sin(t)); s += (e[0] * Math.cos(t) + e[1] * Math.sin(t)) * Math.sin(t) * Math.PI / N / 2; } return s; };
  MF.c02 = { pot, campo, esfera, fuerza, cuna, borde, carga };
  montar('esf', 480, (r, z, lec) => {
    let dib; const c = mandos(r, [['d', 'e-d', 2]], { m: 'e-m' }, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const d = c.d(), Q = esfera(d, c.m()), p = plano(ctx, col, W, H, { a: -3, b: 5, c: -4, d: 4, etX: 'x / a', etY: 'y / a' }), V = pot(Q, 0, 1), F = (x, y) => campo(Q, x, y), en = (x, y) => x * x + y * y < .998 || Math.hypot(x - d, y) < .03;
      niveles(ctx, p, grilla(p, (x, y) => x * x + y * y < 1 ? NaN : pot(Q, x, y), 130), [-.4, -.2, -.1, -.05, .05, .1, .15, .2, .3, .4, .5, .6, .8, 1, 1.4, 2, 3].map(v => v + (Math.abs(v - V) < .01 ? .02 : 0)), col.ink, .8);
      for (let k = 0; k < 24; k++) { const t = 2 * Math.PI * (k + .5) / 24, e = Math.min(.08, (d - 1) / 3); linCampo(ctx, p, F, d + e * Math.cos(t), e * Math.sin(t), col.acc, { fin: en, en: .4, n: 2500 }); }
      if (c.m() !== 't') for (let k = 0; k < 24; k++) { const t = 2 * Math.PI * (k + .5) / 24, x = 1.003 * Math.cos(t), y = 1.003 * Math.sin(t), f = F(x, y); if (f[0] * x + f[1] * y > .02) linCampo(ctx, p, F, x, y, col.acc, { fin: en, en: .4, n: 2500 }); }
      ctx.fillStyle = col.acc; ctx.globalAlpha = .18; ctx.beginPath(); ctx.arc(p.X(0), p.Y(0), p.X(1) - p.X(0), 0, 7); ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = col.acc; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.strokeStyle = col.pr; ctx.lineWidth = 2; Q.slice(1).forEach(q => { if (!q[0]) return; ctx.beginPath(); ctx.arc(p.X(q[1]), p.Y(0), 5, 0, 7); ctx.stroke(); }); punto(ctx, p, d, 0, col.naranja, 6);
      const f = fuerza(Q)[0];
      lec.innerHTML = lineas([['carga de la esfera, medida', fmt(carga(Q), 3) + ' q'], ['carga imagen', fmt(-1 / d, 3) + ' q en ' + fmt(1 / d, 2) + ' a'], ['potencial de la esfera', fmt(V, 3) + ' q/a'], ['fuerza sobre q', fmt(Math.abs(f), 4) + ' q²/a²' + (Math.abs(f) < 5e-4 ? '' : f < 0 ? ', atracción' : ', repulsión')], ['como un plano, q²/4h²', fmt(1 / (4 * (d - 1) ** 2), 3)]]);
    });
  });
  montar('cun', 480, (r, z, lec) => {
    let dib; const c = mandos(r, [['n', 'c-n', 0], ['f', 'c-f', 2], ['r', 'c-r', 2]], {}, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const n = c.n(), A = Math.PI / n, Q = cuna(n, c.f(), c.r()), p = plano(ctx, col, W, H, { a: -1.5, b: 1.5, c: -1.5, d: 1.5, etX: 'x', etY: 'y' }), en = (x, y) => { const t = Math.atan2(y, x); return t >= 0 && t <= A; };
      const g = grilla(p, (x, y) => en(x, y) ? pot(Q, x, y) : NaN, 150); relleno(ctx, p, g, 4, col, .6); niveles(ctx, p, g, [.01, .03, .1, .3, 1, 2, 4], col.ink, 1);
      ctx.strokeStyle = col.acc; ctx.lineWidth = 3; [0, A].forEach(t => { ctx.beginPath(); ctx.moveTo(p.X(0), p.Y(0)); ctx.lineTo(p.X(1.45 * Math.cos(t)), p.Y(1.45 * Math.sin(t))); ctx.stroke(); });
      Q.forEach((q, i) => { const k = q[0] > 0 ? col.naranja : col.pr; if (!i) return punto(ctx, p, q[1], q[2], k, 7); ctx.strokeStyle = k; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.X(q[1]), p.Y(q[2]), 6, 0, 7); ctx.stroke(); });
      const e = campo(Q.slice(1), Q[0][1], Q[0][2]);
      lec.innerHTML = lineas([['ángulo de la cuña', fmt(180 / n, 1) + '°'], ['imágenes', String(2 * n - 1)], ['suma de las imágenes', fmt(Q.slice(1).reduce((s, q) => s + q[0], 0), 0) + ' q'], ['mayor potencial en el borde', borde(Q, n) < 1e-9 ? '0' : fmt(borde(Q, n), 6)], ['fuerza sobre q', fmt(Math.hypot(e[0], e[1]), 3)]]);
    });
  });
})();
