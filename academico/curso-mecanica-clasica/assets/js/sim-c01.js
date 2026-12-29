/* Clase 01 · #sim-dal y #sim-riel.  MF.c01 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim, M = MF && MF.mec; if (!M) return;
  const { fmt, panel, linea, punto, horizontal, rotulo } = T, m1 = 4, g = 10;
  const exactas = (m2, m3) => { const k = 4 * m2 * m3 / (m2 + m3), a = g * (m1 - k) / (m1 + k); return { a, b: (m2 - m3) / (m2 + m3) * (g + a) }; };
  const trabajos = (m2, m3, a, b, x, s) => [m1 * (g - a) * x, m2 * (g + a - b) * (-x + s), m3 * (g + a + b) * (-x - s)];
  let ex = false;
  MF.c01 = { exactas, trabajos };
  M.armar({
    id: 'dal', alto: 470, ids: [['m2', 'dal-m2', 1], ['m3', 'dal-m3', 1], ['a', 'dal-a', 2], ['b', 'dal-b', 2], ['x', 'dal-x', 2], ['s', 'dal-s', 2]],
    al: n => { if (n === 'a' || n === 'b') ex = false; },
    conecta: (r, S, c, nuevo) => r.querySelector('#dal-ok').addEventListener('click', () => { const e = exactas(c.m2(), c.m3()); M.rango(r, 'dal-a', -10, 10, .01, e.a); M.rango(r, 'dal-b', -10, 10, .01, e.b); ex = true; nuevo(); }),
    pinta: (ctx, W, H, col, S, c) => {
      const w = Math.min(W * .5, 260), cx = w / 2, dx = 34 * c.x(), ds = 34 * c.s(), y0 = 60, yp = 190, l = col['ink-2'];
      M.aro(ctx, cx, y0, 26, l, false, 2); M.seg(ctx, cx, 20, cx, y0, l, 2);
      const dib = (f, tr) => { const a = tr ? .35 : 1; ctx.save(); ctx.globalAlpha = a; const Y1 = 220 + f * dx, P = yp - f * dx, Y2 = 320 + f * (-dx + ds), Y3 = 300 + f * (-dx - ds); M.seg(ctx, cx - 26, y0, cx - 26, Y1, l); M.seg(ctx, cx + 26, y0, cx + 26, P - 18, l); M.aro(ctx, cx + 26, P, 18, l, false, 2); M.seg(ctx, cx + 8, P, cx + 8, Y2, l); M.seg(ctx, cx + 44, P, cx + 44, Y3, l); [[cx - 26, Y1, m1, col.acc], [cx + 8, Y2, c.m2(), col.warn], [cx + 44, Y3, c.m3(), col.ej]].forEach(([x, y, m, k]) => { const q = 10 + 5 * Math.sqrt(m); ctx.fillStyle = k; ctx.fillRect(x - q / 2, y, q, q); }); ctx.restore(); };
      dib(0, true); dib(1, false);
      rotulo(ctx, 'm₁', cx - 42, 240 + dx, col.acc, 'right'); rotulo(ctx, 'm₂', cx - 6, 340 - dx + ds, col.warn, 'right'); rotulo(ctx, 'm₃', cx + 58, 318 - dx - ds, col.ej);
      const t = trabajos(c.m2(), c.m3(), ...ac(c), c.x(), c.s()), tot = t[0] + t[1] + t[2], mx = Math.max(10, ...t.map(Math.abs), Math.abs(tot)) * 1.15, x0 = w + 20, an = (W - x0 - 12) / 4, Y = H / 2, k = (H / 2 - 40) / mx;
      M.seg(ctx, x0, Y, W - 8, Y, l, 1.2); [...t, tot].forEach((v, i) => { ctx.fillStyle = [col.acc, col.warn, col.ej, col.ink][i]; const h = v * k; ctx.fillRect(x0 + an * i + 5, h > 0 ? Y - h : Y, an - 10, Math.max(1.5, Math.abs(h))); rotulo(ctx, ['m₁', 'm₂', 'm₃', 'suma'][i], x0 + an * (i + .5), H - 10, col.ink, 'center'); });
      rotulo(ctx, 'trabajo virtual', W - 8, 16, l, 'right');
    },
    lee: (S, c) => { const [a, b] = ac(c), t = trabajos(c.m2(), c.m3(), a, b, c.x(), c.s()), e = exactas(c.m2(), c.m3()); return [['trabajo sobre m₁', fmt(t[0], 2)], ['trabajo sobre m₂', fmt(t[1], 2)], ['trabajo sobre m₃', fmt(t[2], 2)], ['suma', fmt(t[0] + t[1] + t[2], 2)], ['masa equivalente m*', fmt(4 * c.m2() * c.m3() / (c.m2() + c.m3()), 3)], ['aceleraciones de G3', fmt(e.a, 2) + ' y ' + fmt(e.b, 2)]]; }
  });
  function ac(c) { if (ex) { const e = exactas(c.m2(), c.m3()); return [e.a, e.b]; } return [c.a(), c.b()]; }
  /* G4 con m₁ + m₂ = 1, l = g = 1 */
  const masas = q => [q / (1 + q), 1 / (1 + q)];
  const fr = q => (t, y) => { const [a, b] = masas(q), s = Math.sin(y[0]), k = Math.cos(y[0]); return [y[1], -((b - a) * s * k * y[1] ** 2 + b * s) / (a * k * k + b * s * s)]; };
  const ten = (q, y) => { const [a, b] = masas(q), s = Math.sin(y[0]), k = Math.cos(y[0]), ac_ = fr(q)(0, y)[1]; void a; return b * (1 + s * ac_ + k * y[1] ** 2) / k / b; }; /* m₂g − T cos θ = m₂ÿ, en unidades de m₂g */
  function periodo(q, th) { let y = [th, 0], t = 0, a = y; const f = fr(q), h = .002; while (t < 200) { a = y; y = M.rk4(f, t, y, h); t += h; if (a[0] > 0 && y[0] <= 0) return 4 * (t - h + h * a[0] / (a[0] - y[0])); } return NaN; }
  MF.c01.periodo = periodo; MF.c01.ten = ten;
  const E = (q, y) => { const [a, b] = masas(q), s = Math.sin(y[0]), k = Math.cos(y[0]); return (a * k * k + b * s * s) * y[1] ** 2 / 2 - b * k; };
  M.armar({
    id: 'riel', alto: 520, ids: [['q', 'riel-q', 2], ['a', 'riel-a', 0]], h: .002, ritmo: 1.6, cada: 12, largo: 700, previo: 14,
    inicio: c => [c.a() * Math.PI / 180, 0], f: (t, y, c) => fr(c.q())(t, y), guarda: (y, t, c) => [t, ten(c.q(), y)],
    pinta: (ctx, W, H, col, S, c) => {
      const h1 = H * .56, k = Math.min(W / 2.5, h1 - 50), cx = W / 2, cy = 34, x = cx + k * Math.sin(S.y[0]), y = cy + k * Math.cos(S.y[0]), [a, b] = masas(c.q());
      M.seg(ctx, cx - k * 1.12, cy, cx + k * 1.12, cy, col['ink-2'], 2); M.seg(ctx, cx, cy, cx, cy + k * 1.06, col['ink-2'], 2); M.seg(ctx, x, cy, cx, y, col.ink, 2); M.disco(ctx, x, cy, 5 + 9 * Math.sqrt(a), col.acc); M.disco(ctx, cx, y, 5 + 9 * Math.sqrt(b), col.warn); rotulo(ctx, 'm₁', x, cy - 18, col.acc, 'center'); rotulo(ctx, 'm₂', cx - 20, y + 4, col.warn, 'right');
      const t1 = Math.max(14, S.t), mx = Math.max(2, ...S.tr.map(q => q[1])) * 1.1, p = panel(ctx, col, { x0: 46, x1: W - 12, y0: H - 40, y1: h1 + 30, a: t1 - 14, b: t1, c: 0, d: mx, tx: [Math.ceil(t1 - 14), Math.ceil(t1 - 7)], ty: [0, 1, Math.floor(mx)], etX: 'tiempo', etY: 'tensión / m₂g' }); horizontal(ctx, p.Y(1), p.m.x0, p.m.x1, col['ink-2']); linea(ctx, p, S.tr, col.acc, 2); punto(ctx, p, S.t, ten(c.q(), S.y), col.warn, 5);
    },
    lee: (S, c) => [['θ', fmt(S.y[0] * 180 / Math.PI, 1) + '°'], ['tensión / m₂g', fmt(ten(c.q(), S.y), 3)], ['período medido', fmt(periodo(c.q(), c.a() * Math.PI / 180), 3)], ['período, amplitud chica', fmt(2 * Math.PI * Math.sqrt(c.q()), 3)], ['deriva de E', M.cient(E(c.q(), S.y) - E(c.q(), S.y0))]]
  });
})();
