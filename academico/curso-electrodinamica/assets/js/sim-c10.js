/* Clase 10 · #sim-bli y #sim-hil.  MF.c10 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim; if (!T || !T.plano) return;
  const { fmt, punto, rotulo, lineas, montar, mandos, plano, grilla, niveles, linCampo } = T;
  /* cáscara b < r < 1, B0 = 1 */
  const cascara = (mu, b) => {
    const N = (2 * mu + 1) * (mu + 2) - 2 * (mu - 1) ** 2 * b ** 3, A = -9 * mu / N, E = -3 * (2 * mu + 1) / N, G = -3 * (mu - 1) / N * b ** 3, F = E + G + 1;
    const f = (x, z, H) => { const r = Math.hypot(x, z) || 1e-9, c = z / r, dip = m => [3 * m * c * x / r ** 4, m * (3 * c * c - 1) / r ** 3]; if (r < b) return [0, -A]; if (r < 1) { const d = dip(G), k = H ? 1 : mu; return [k * d[0], k * (d[1] - E)]; } const d = dip(F); return [d[0], d[1] + 1]; };
    f.int = b > 0 ? -A : -E * mu; f.m = F; return f;
  };
  /* hilo I = 1, c = 1, h = 1 */
  const hilo = mu => { const al = (mu - 1) / (mu + 1); return { al, A: (y, z) => z > 0 ? -Math.log(y * y + (z - 1) ** 2) - al * Math.log(y * y + (z + 1) ** 2) : -(1 + al) * Math.log(y * y + (z - 1) ** 2) }; };
  MF.c10 = { cascara, hilo };
  montar('bli', 440, (r, z, lec) => {
    let dib; const c = mandos(r, [['m', 'b-m', 1], ['b', 'b-b', 2]], {}, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const mu = 10 ** c.m(), b = c.b(), F = cascara(mu, b), p = plano(ctx, col, W, H, { a: -2.4, b: 2.4, c: -2.2, d: 2.2, etX: 'x / c', etY: 'z / c' });
      ctx.fillStyle = col.acc; ctx.globalAlpha = .18; ctx.beginPath(); ctx.arc(p.X(0), p.Y(0), p.X(1) - p.X(0), 0, 7); ctx.arc(p.X(0), p.Y(0), p.X(b) - p.X(0), 7, 0, true); ctx.fill('evenodd'); ctx.globalAlpha = 1; ctx.strokeStyle = col.acc; for (const R of [1, b]) if (R > 0) { ctx.beginPath(); ctx.arc(p.X(0), p.Y(0), p.X(R) - p.X(0), 0, 7); ctx.stroke(); }
      for (let i = -11; i <= 11; i++) linCampo(ctx, p, F, i * .21 + (i ? 0 : .01), -2.19, col.ink, { fin: (x, y) => Math.abs(x) > 2.4 || y > 2.2 || y < -2.2, n: 900, h: .012, en: .5 });
      lec.innerHTML = lineas([['μ', fmt(mu, 2)], [b > 0 ? 'B en el hueco' : 'B adentro', fmt(F.int, 4) + ' B₀'], ['límite 9/(2μ(1−b³/c³))', b > 0 && mu > 1 ? fmt(9 / (2 * mu * (1 - b ** 3)), 4) + ' B₀' : 'no aplica'], ['momento inducido', fmt(F.m, 4) + ' c³B₀']]);
    });
  });
  montar('hil', 420, (r, z, lec) => {
    let dib; const c = mandos(r, [['m', 'h-m', 1], ['y', 'h-y', 1]], {}, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const mu = 10 ** c.m(), h = hilo(mu), p = plano(ctx, col, W, H, { a: -3.4, b: 3.4, c: -2.4, d: 3.2, etX: 'y / h', etY: 'z / h' }), y = c.y(), e = 1e-5;
      ctx.fillStyle = col.acc; ctx.globalAlpha = .15; ctx.fillRect(p.X(-3.4), p.Y(0), p.X(3.4) - p.X(-3.4), p.Y(-2.4) - p.Y(0)); ctx.globalAlpha = 1;
      const g = grilla(p, h.A, 90), L = []; for (let i = -14; i < 9; i++) L.push(i * .4 + .1); niveles(ctx, p, g, L, col.ink, 1.1);
      punto(ctx, p, 0, 1, col.naranja, 6); punto(ctx, p, y, 0, col.ej, 5); rotulo(ctx, 'μ', p.X(-3.1), p.Y(-2), col.acc);
      const dy = s => -(h.A(y + e, s) - h.A(y - e, s)) / 2 / e, dz = s => (h.A(y, s + (s > 0 ? e : 0)) - h.A(y, s - (s > 0 ? 0 : e))) / e;
      lec.innerHTML = lineas([['corriente imagen', fmt(h.al, 3) + ' I'], ['fuerza sobre el hilo', fmt(-h.al, 3) + ' I²/(c²h)' + (h.al > 0 ? ' (atrae)' : h.al < 0 ? ' (repele)' : '')], ['B_z arriba y abajo', fmt(dy(1e-9), 4) + ' y ' + fmt(dy(-1e-9), 4)], ['H_y arriba', fmt(dz(1e-9), 4)], ['H_y abajo', fmt(dz(-1e-9) / mu, 4)]]);
    });
  });
})();
