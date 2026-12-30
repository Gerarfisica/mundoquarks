/* Clase 21 · #sim-tra y #sim-hac.  MF.c21 deja las cuentas a la vista.  Unidades: c = m = q = B = 1. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim; if (!T || !T.panel) return;
  const { fmt, linea, horizontal, panel, lineas, montar, mandos, marcas } = T, PI = Math.PI;
  const mover = (e, v, tf, N) => { const g0 = 1 / Math.sqrt(1 - v * v); let s = [0, 0, g0 * v, 0]; const f = s => { const g = Math.sqrt(1 + s[2] ** 2 + s[3] ** 2), vx = s[2] / g, vy = s[3] / g; return [vx, vy, vy, e - vx]; }, m = (a, b, h) => a.map((x, i) => x + h * b[i]), h = tf / N, P = [s]; for (let i = 0; i < N; i++) { const a = f(s), b = f(m(s, a, h / 2)), c = f(m(s, b, h / 2)), d = f(m(s, c, h)); s = s.map((x, i) => x + h / 6 * (a[i] + 2 * b[i] + 2 * c[i] + d[i])); P.push(s); } return P; };
  const giro = (F, r) => F === 'c' ? 2 * Math.atan(1 / r) : r <= .25 ? PI : r <= 1.25 ? Math.acos(1 - 1 / (2 * r)) : Math.asin(1 / r);
  MF.c21 = { mover, giro };
  montar('tra', 360, (r, z, lec) => {
    let dib; const c = mandos(r, [['e', 't-e', 2], ['v', 't-v', 2], ['t', 't-t', 0]], {}, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const e = c.e(), v = c.v(), P = mover(e, v, c.t(), 1500), xs = P.map(p => p[0]), ys = P.map(p => p[1]), a = Math.min(...xs), b = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), w = W - 58, h = H - 72, k = Math.max((b - a) / w, (y1 - y0) / h, .012) * 1.08, X = (a + b) / 2, Y = (y0 + y1) / 2, A = X - k * w / 2, B = X + k * w / 2, C = Y - k * h / 2, D = Y + k * h / 2, tx = marcas(A, B), ty = marcas(C, D), p = panel(ctx, col, { x0: 44, x1: W - 14, y0: H - 42, y1: 30, a: A, b: B, c: C, d: D, tx: tx.l, ty: ty.l, dx: tx.d, dy: ty.d, etX: 'x', etY: 'y' });
      linea(ctx, p, P.map(q => [q[0], q[1]]), col.acc, 2.4); const f = P[P.length - 1]; for (const [q, cc] of [[P[0], col.ink], [f, col.naranja]]) { ctx.fillStyle = cc; ctx.beginPath(); ctx.arc(p.X(q[0]), p.Y(q[1]), 5, 0, 7); ctx.fill(); }
      const g = Math.sqrt(1 + f[2] ** 2 + f[3] ** 2), g0 = 1 / Math.sqrt(1 - v * v), gd = e < 1 ? 1 / Math.sqrt(1 - e * e) : 0, vp = (v - e) / (1 - e * v), pp = vp / Math.sqrt(1 - vp * vp);
      lec.innerHTML = lineas([['γ inicial', fmt(g0, 3)], ['γ final', fmt(g, 3)], ['γ − (E/B) y', fmt(g - e * f[1], 3)], ['deriva', e < 1 ? fmt(e, 2) + ' c' : 'no hay'], ['recorrido según y', e < 1 ? fmt(2 * Math.abs(pp) * gd, 3) : 'sin límite'], ['avance medio', fmt((f[0] - P[0][0]) / c.t(), 3) + ' c']]);
    });
  });
  montar('hac', 380, (r, z, lec) => {
    let dib; const c = mandos(r, [['r', 'h-r', 2]], { f: 'h-f' }, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const F = c.f(), q = c.r(), al = giro(F, q), u = F === 'c' ? Math.min(W, H) * .28 : Math.min(W, H) * .52, X = W / 2, Y = H / 2, x0 = F === 'c' ? X - u : X - u / 2;
      ctx.save(); ctx.fillStyle = col.ej; ctx.globalAlpha = .14; ctx.strokeStyle = col.ink; ctx.lineWidth = 2.5; ctx.beginPath(); if (F === 'c') ctx.arc(X, Y, u, 0, 7); else ctx.rect(X - u / 2, Y - u / 2, u, u); ctx.fill(); ctx.globalAlpha = 1; ctx.stroke(); ctx.restore();
      ctx.strokeStyle = col.acc; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(0, Y); ctx.lineTo(x0, Y); const R = q * u; for (let i = 0; i <= 200; i++) { const t = al * i / 200; ctx.lineTo(x0 + R * Math.sin(t), Y + R * (1 - Math.cos(t))); } const x = x0 + R * Math.sin(al), y = Y + R * (1 - Math.cos(al)); ctx.lineTo(x + 2 * W * Math.cos(al), y + 2 * W * Math.sin(al)); ctx.stroke();
      ctx.strokeStyle = col['ink-2']; ctx.lineWidth = 1; ctx.setLineDash([4, 5]); ctx.beginPath(); ctx.moveTo(x0, Y); ctx.lineTo(W, Y); if (F === 'c') { ctx.moveTo(X, Y); ctx.lineTo(x, y); } ctx.stroke(); ctx.setLineDash([]);
      lec.innerHTML = lineas([['desviación', fmt(al * 180 / PI, 1) + '°'], ['recorrido adentro', fmt(q * al, 3) + ' a'], ['tiempo adentro', fmt(al, 3) + ' / ω_B'], ['sale por', F === 'c' ? 'un radio del solenoide' : q <= .25 ? 'la misma cara' : q <= 1.25 ? 'la cara lateral' : 'la cara opuesta']]);
    });
  });
})();
