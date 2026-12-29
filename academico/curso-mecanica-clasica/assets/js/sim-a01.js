/* Anexo A01 · #sim-bar, #sim-pul.  MF.a01 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim, M = MF && MF.mec; if (!M) return;
  const { fmt, panel, linea, rotulo } = T;
  /* deformaciones, con esfuerzo y módulo en la misma unidad */
  const def = (t, s, Y, n) => t === 't' ? { x: s / Y, y: -n * s / Y, z: -n * s / Y, th: 0 } : t === 'p' ? { x: -s * (1 - 2 * n) / Y, y: -s * (1 - 2 * n) / Y, z: -s * (1 - 2 * n) / Y, th: 0 } : { x: 0, y: 0, z: 0, th: 2 * (1 + n) * s / Y };
  /* pulso gaussiano que parte del reposo; largo 1; izquierda fija */
  const G = (x, a) => Math.exp(-(((x - .5) / a) ** 2) / 2);
  const ext = (x, a, libre) => { let s = 1; for (let i = 0; i < 400 && (x < 0 || x > 1); i++) { if (x < 0) { x = -x; s = -s; } else { x = 2 - x; if (!libre) s = -s; } } return s * G(x, a); };
  const u = (x, ct, a, l) => (ext(x - ct, a, l) + ext(x + ct, a, l)) / 2, ux = (x, ct, a, l) => (u(x + 1e-4, ct, a, l) - u(x - 1e-4, ct, a, l)) / 2e-4;
  MF.a01 = { def, u, ux };
  M.armar({
    id: 'bar', alto: 380, ids: [['y', 'bar-y', 0], ['n', 'bar-n', 2], ['s', 'bar-s', 0]], elige: { t: 'bar-t' },
    pinta: (ctx, W, H, col, S, c) => {
      const f = 50, d = def(c.t(), c.s() / 1000, c.y(), c.n()), cl = v => Math.max(-.6, Math.min(.6, v * f)), A = Math.max(60, Math.min(W * .45, 230)), B = Math.min(A * .7, H * .45), cx = W / 2, cy = H / 2 + 8, t = c.t();
      const q = (a, b, th) => { const s = Math.tan(Math.max(-1, Math.min(1, th))) * b / 2; return [[cx - a / 2 - s, cy + b / 2], [cx + a / 2 - s, cy + b / 2], [cx + a / 2 + s, cy - b / 2], [cx - a / 2 + s, cy - b / 2]]; };
      const tr = (P, k, dash, fill) => { ctx.save(); ctx.beginPath(); P.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](p[0], p[1])); ctx.closePath(); if (fill) { ctx.globalAlpha = .2; ctx.fillStyle = k; ctx.fill(); ctx.globalAlpha = 1; } ctx.setLineDash(dash ? [5, 5] : []); ctx.strokeStyle = k; ctx.lineWidth = 2; ctx.stroke(); ctx.restore(); };
      const a = A * (1 + cl(d.x)), b = B * (1 + cl(d.y)); tr(q(a, b, d.th * f), col.acc, 0, 1); tr(q(A, B, 0), col['ink-2'], 1);
      const fl = (x, y, dx, dy) => { const L = Math.hypot(dx, dy); if (L < 3) return; const ux = dx / L, uy = dy / L; M.seg(ctx, x, y, x + dx, y + dy, col.pr, 2.4); M.seg(ctx, x + dx, y + dy, x + dx - 8 * ux + 5 * uy, y + dy - 8 * uy - 5 * ux, col.pr, 2.4); M.seg(ctx, x + dx, y + dy, x + dx - 8 * ux - 5 * uy, y + dy - 8 * uy + 5 * ux, col.pr, 2.4); }, F = c.s() / 300 * 38;
      if (t === 'c') { fl(cx - F / 2, cy - b / 2 - 16, F, 0); fl(cx + F / 2, cy + b / 2 + 16, -F, 0); fl(cx + a / 2 + 46, cy + F / 2, 0, -F); fl(cx - a / 2 - 46, cy - F / 2, 0, F); }
      else { const g = t === 'p' ? -F : F, e = 8 + (g < 0 ? -g : 0); fl(cx + a / 2 + e, cy, g, 0); fl(cx - a / 2 - e, cy, -g, 0); if (t === 'p') { fl(cx, cy - b / 2 - e, 0, -g); fl(cx, cy + b / 2 + e, 0, g); } }
      rotulo(ctx, 'deformación × ' + f, 12, 20, col['ink-2']);
    },
    lee: (S, c) => { const Y = c.y(), n = c.n(), d = def(c.t(), c.s() / 1000, Y, n), v = d.x + d.y + d.z; return [['estiramiento a lo largo', fmt(d.x * 1000, 3) + ' por mil'], ['estiramiento a lo ancho', fmt(d.y * 1000, 3) + ' por mil'], ['ángulo θ', fmt(d.th * 1000, 3) + ' mrad'], ['ΔV/V', fmt(v * 1000, 3) + ' por mil'], ['μ', fmt(Y / 2 / (1 + n), 1) + ' GPa'], ['K', n > .4999 ? 'infinito' : fmt(Y / 3 / (1 - 2 * n), 1) + ' GPa']]; }
  });
  M.armar({
    id: 'pul', alto: 460, ids: [['y', 'pul-y', 0], ['r', 'pul-r', 0], ['a', 'pul-a', 0]], elige: { e: 'pul-e' }, h: .002, ritmo: .12, cada: 50, largo: 5, previo: .03,
    inicio: () => [0], f: (t, y, c) => [Math.sqrt(c.y() * 1e9 / c.r()) / 5000], guarda: y => [y[0]], fin: y => y[0] > 60 ? 'fin' : '',
    pinta: (ctx, W, H, col, S, c) => {
      const a = c.a() / 100, l = c.e() === 'l', ct = S.y[0], x0 = 44, x1 = Math.max(x0 + 30, W - 30), X = x => x0 + (x1 - x0) * x, y0 = 40, y1 = 100;
      M.seg(ctx, x0, y0 - 12, x0, y1 + 12, col['ink-2'], 4); if (!l) M.seg(ctx, x1, y0 - 12, x1, y1 + 12, col['ink-2'], 4);
      const am = .35 * a; let p = 0; for (let i = 0; i <= 50; i++) { const x = i / 50, z = X(x + am * u(x, ct, a, l)); M.seg(ctx, z, y0, z, y1, i % 10 ? col.acc : col.ink, i % 10 ? 1.2 : 2.2); p = z; } M.seg(ctx, X(0), y0, p, y0, col.acc, 1.5); M.seg(ctx, X(0), y1, p, y1, col.acc, 1.5);
      const h = (H - 130) / 2, k = 1.1 / a, U = [], E = []; for (let i = 0; i <= 240; i++) { const x = i / 240; U.push([x, u(x, ct, a, l)]); E.push([x, ux(Math.min(.9999, Math.max(.0001, x)), ct, a, l)]); }
      const P = panel(ctx, col, { x0, x1, y0: 130 + h - 24, y1: 140, a: 0, b: 1, c: -1.1, d: 1.1, tx: [0, .5, 1], ty: [0] }), Q = panel(ctx, col, { x0, x1, y0: H - 26, y1: 140 + h, a: 0, b: 1, c: -.7 * k, d: .7 * k, tx: [0, .5, 1], ty: [0] });
      linea(ctx, P, U, col.acc, 2.4); linea(ctx, Q, E, col.warn, 2.4); rotulo(ctx, 'desplazamiento u', x0 + 6, 136, col.acc); rotulo(ctx, 'esfuerzo Y uₓ', x0 + 6, 136 + h, col.warn); rotulo(ctx, 'x / L₀', x1, H - 8, col['ink-2'], 'right');
    },
    lee: (S, c) => { const v = Math.sqrt(c.y() * 1e9 / c.r()); return [['velocidad', fmt(v, 0) + ' m/s'], ['tiempo de ida y vuelta, 1 m', fmt(2000 / v, 3) + ' ms'], ['camino recorrido', fmt(S.y[0], 2) + ' L₀'], ['punta derecha, u', fmt(u(1, S.y[0], c.a() / 100, c.e() === 'l'), 2)]]; }
  });
})();
