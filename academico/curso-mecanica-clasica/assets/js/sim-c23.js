/* Clase 23 · #sim-umb y #sim-mel.  MF.c23 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim, M = MF && MF.mec; if (!M) return;
  const { fmt, panel, linea, punto, vertical, rotulo } = T, P = Math.PI;
  /* c = 1, masas 1 + 1 -> 1 + Mp; ángulo a en el centro de momentos */
  function choque(K, Mp, a) {
    const E = K + 1, p = Math.sqrt(E * E - 1), W = Math.sqrt(2 + 2 * E), V = p / (E + 1), g = (E + 1) / W, um = ((1 + Mp) ** 2 - 4) / 2;
    if (W < 1 + Mp) return { W, V, um };
    const E1 = (W * W + 1 - Mp * Mp) / (2 * W), q = Math.sqrt(Math.max(0, E1 * E1 - 1)), E2 = W - E1, lab = s => [[g * (q * Math.cos(s) + V * E1), q * Math.sin(s)], [g * (-q * Math.cos(s) + V * E2), -q * Math.sin(s)]], v = lab(a), an = u => Math.atan2(Math.abs(u[1]), u[0]);
    return { W, V, um, q, p, lab, v, t1: an(v[0]), t2: an(v[1]) };
  }
  /* carga en un campo que la frena: x(t), tiempo propio y hora del encuentro con una señal que sale de x = 0 en ts */
  const mel = b => { const g = 1 / Math.sqrt(1 - b * b), u = g * b, x = t => g - Math.sqrt(1 + (t - u) ** 2), tau = t => Math.asinh(t - u) + Math.asinh(u), t0 = g + u, xs = ts => ts >= t0 ? null : ts <= 0 ? 0 : ts < 2 * u ? M.raiz(t => x(t) - (t - ts), ts, u + 1e-9 > ts ? Math.max(ts, 2 * u) : 2 * u) : M.raiz(t => x(t) + (t - ts), ts, 1e7); return { x, tau, t0, ret: u, xs }; };
  MF.c23 = { choque, mel };
  const fle = (ctx, x0, y0, x1, y1, c, w) => { const L = Math.hypot(x1 - x0, y1 - y0); if (L < 2) return; const u = (x1 - x0) / L, v = (y1 - y0) / L, h = Math.min(10, L); ctx.strokeStyle = ctx.fillStyle = c; ctx.lineWidth = w || 2.4; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1 - h * u, y1 - h * v); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - h * u + 4.5 * v, y1 - h * v - 4.5 * u); ctx.lineTo(x1 - h * u - 4.5 * v, y1 - h * v + 4.5 * u); ctx.closePath(); ctx.fill(); };
  M.armar({
    id: 'umb', alto: 440, ids: [['k', 'umb-k', 1], ['m', 'umb-m', 2], ['a', 'umb-a', 0]],
    listo: (S, c) => { S.r = choque(c.k(), c.m(), c.a() * P / 180); },
    pinta: (ctx, W, H, col, S, c) => {
      const r = S.r, y1 = H * .24, y2 = H * .7, p = Math.sqrt(c.k() * (c.k() + 2)), pc = p / Math.sqrt(2 + 2 * (c.k() + 1)), e = Math.min(Math.max(20, W - 70) / (p * 1.25), (H * .4) / (2.4 * pc)), xL = 26 + .12 * p * e;
      rotulo(ctx, 'centro de momentos', 10, 18, col['ink-2']); rotulo(ctx, 'laboratorio', 10, H * .47, col['ink-2']);
      M.seg(ctx, 10, y1, W - 10, y1, col.line || col['ink-2'], 1); M.seg(ctx, 10, y2, W - 10, y2, col.line || col['ink-2'], 1);
      const X = W / 2; ctx.save(); ctx.setLineDash([4, 4]); fle(ctx, X - pc * e, y1, X, y1, col['ink-2'], 1.4); fle(ctx, X + pc * e, y1, X, y1, col['ink-2'], 1.4); fle(ctx, xL, y2 + H * .2, xL + p * e, y2 + H * .2, col['ink-2'], 1.6); ctx.restore(); rotulo(ctx, 'p del proyectil', xL, y2 + H * .2 + 18, col['ink-2']);
      if (!r.lab) { rotulo(ctx, 'no alcanza la energía', W / 2, y2 - 14, col.warn, 'center'); return; }
      const a = c.a() * P / 180; M.aro(ctx, X, y1, r.q * e, col['ink-2']); fle(ctx, X, y1, X + r.q * e * Math.cos(a), y1 - r.q * e * Math.sin(a), col.acc); fle(ctx, X, y1, X - r.q * e * Math.cos(a), y1 + r.q * e * Math.sin(a), col.ej);
      [0, 1].forEach(k => { ctx.strokeStyle = k ? col.ej : col.acc; ctx.globalAlpha = .45; ctx.lineWidth = 1.2; ctx.beginPath(); for (let i = 0; i <= 90; i++) { const q = r.lab(2 * P * i / 90)[k]; ctx[i ? 'lineTo' : 'moveTo'](xL + e * q[0], y2 - e * q[1]); } ctx.stroke(); ctx.globalAlpha = 1; });
      fle(ctx, xL, y2, xL + e * r.v[0][0], y2 - e * r.v[0][1], col.acc); fle(ctx, xL, y2, xL + e * r.v[1][0], y2 - e * r.v[1][1], col.ej); M.disco(ctx, xL, y2, 4, col.ink);
    },
    lee: (S, c) => { const r = S.r || choque(c.k(), c.m(), c.a() * P / 180), g = v => fmt(v * 180 / P, 1) + '°', L = [['E en el centro de momentos', fmt(r.W, 3)], ['hace falta', fmt(1 + c.m(), 2)], ['K umbral', fmt(r.um, 2)], ['V del centro de momentos', fmt(r.V, 3) + ' c']]; return r.lab ? L.concat([['ángulo de la masa 1', g(r.t1)], ['ángulo de M', g(r.t2)], ['entre las dos', g(r.t1 + r.t2)]]) : L; }
  });
  M.armar({
    id: 'mel', alto: 480, ids: [['b', 'mel-b', 2], ['t', 'mel-t', 2]],
    pinta: (ctx, W, H, col, S, c) => {
      const m = mel(c.b()), ts = c.t(), tm = Math.max(5, 1.8 * m.t0), p = { m: { x0: 34, x1: W - 10, y0: H - 30, y1: 14 } }, e = (p.m.y0 - p.m.y1) / tm, cx = W * .72; p.X = x => cx + x * e; p.Y = t => p.m.y0 - t * e;
      linea(ctx, p, [[0, 0], [0, tm]], col['ink-2'], 1.6); linea(ctx, p, [[-20, 0], [20, 0]], col['ink-2'], 1); rotulo(ctx, 'ct', p.X(0) + 6, 24, col['ink-2']); rotulo(ctx, 'x', W - 18, p.Y(0) - 6, col['ink-2']);
      ctx.save(); ctx.setLineDash([5, 4]); linea(ctx, p, [[0, m.t0], [-20, m.t0 + 20]], col.warn, 1.5); ctx.restore(); rotulo(ctx, 't₀', p.X(0) + 6, p.Y(m.t0) + 4, col.warn);
      const U = []; for (let i = 0; i <= 240; i++) { const t = tm * i / 240; U.push([m.x(t), t]); } linea(ctx, p, U, col.acc, 2.6);
      const h = m.xs(ts), f = h === null ? tm + 9 : h; if (ts > 0) { if (ts < 2 * m.ret) { linea(ctx, p, [[0, ts], [f - ts, f]], col.ej, 1.8); } else linea(ctx, p, [[0, ts], [-(f - ts), f]], col.ej, 1.8); }
      punto(ctx, p, 0, ts, col.ej, 5); if (h !== null) punto(ctx, p, m.x(h), h, col.ej, 5); punto(ctx, p, m.x(m.ret), m.ret, col.acc, 4);
    },
    lee: (S, c) => { const m = mel(c.b()), h = m.xs(c.t()); return [['retorno', fmt(m.ret, 3)], ['horizonte t₀', fmt(m.t0, 3)], ['la señal le llega en t', h === null ? 'nunca' : fmt(h, 2)], ['y su reloj marca', h === null ? '' : fmt(m.tau(h), 3)]].filter(v => v[1] !== ''); }
  });
})();
