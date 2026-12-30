/* Clase 01 · #sim-ani y #sim-sol.  MF.c01 deja las cuentas a la vista. Longitudes en unidades de a. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim; if (!T || !T.plano) return;
  const { fmt, panel, linea, punto, rotulo, lineas, horizontal, vertical, montar, mandos, plano, grilla, relleno, niveles, linCampo, elip } = T;
  /* anillo de carga 1 y radio 1: potencial y campo exactos */
  const pot = (r, z) => { r = Math.abs(r); const d = (r + 1) ** 2 + z * z; return 2 * elip(4 * r / d)[0] / (Math.PI * Math.sqrt(d)); };
  const campo = (r, z) => { const h = 1e-4; return [-(pot(r + h, z) - pot(r - h, z)) / (2 * h), -(pot(r, z + h) - pot(r, z - h)) / (2 * h)]; };
  const cerca = (r, z) => { const s = 1 + z * z; return s ** -.5 - r * r / 4 * (3 * z * z / s ** 2.5 - s ** -1.5); };
  /* solenoide: rho·A_fi en unidades de 4πnI/c, sumando espiras */
  const espira = (r, z) => { const d = (1 + r) ** 2 + z * z, m = 4 * r / d; if (m < 1e-9) return 0; const [K, E] = elip(m); return r / Math.PI * ((2 - m) * K - 2 * E) / (m * Math.sqrt(d)); };
  const flujo = (r, z, L) => { const s = Math.sign(r); r = Math.abs(r); if (r < 1e-9) return 0; const N = 2 * Math.ceil(12 + 5 * L), h = L / N; let q = 0; for (let i = 0; i < N; i++) q += espira(r, z + L / 2 - (i + .5) * h); return q * h * s * s; };
  const eje = (z, L) => { const f = u => u / Math.sqrt(1 + u * u); return (f(L / 2 + z) + f(L / 2 - z)) / 2; };
  const Bz = (z, L) => 2 * flujo(.02, z, L) / 4e-4, Br = (r, z, L) => -(flujo(r, z + 1e-3, L) - flujo(r, z - 1e-3, L)) / 2e-3 / r, BrA = (r, z, L) => 24 * z * r / L ** 4;
  MF.c01 = { pot, campo, cerca, flujo, eje, Bz, Br, BrA };
  montar('ani', 560, (r, z, lec) => {
    let dib, g; const c = mandos(r, [['r', 'a-r', 2], ['z', 'a-z', 2]], { v: 'a-v' }, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const p = plano(ctx, col, W, H, { a: -3, b: 3, c: -3, d: 3, etX: 'ρ / a', etY: 'z / a' }); g = g || grilla(p, pot, 120);
      niveles(ctx, p, g, [.3, .35, .4, .5, .6, .7, .8, .9, .97, 1.03, 1.15, 1.35, 1.6], col.ink, 1);
      if (c.v() === 't') for (const s of [1, -1]) for (let k = 0; k < 12; k++) { const a = 2 * Math.PI * (k + .5) / 12; linCampo(ctx, p, campo, s * (1 + .08 * Math.cos(a)), .08 * Math.sin(a), col.acc, { en: .35, ancho: 1.3 }); }
      [1, -1].forEach(s => punto(ctx, p, s, 0, col.naranja, 6)); punto(ctx, p, c.r(), c.z(), col.ej, 6);
      const R = c.r(), Z = c.z(), e = campo(R, Z), d = Math.hypot(R, Z);
      lec.innerHTML = lineas([['Φ exacto', fmt(pot(R, Z), 4) + ' Q/a'], ['fórmula cerca del eje', fmt(cerca(R, Z), 4)], ['carga puntual, Q/r', d > .05 ? fmt(1 / d, 4) : 'no sirve en el centro'], ['campo radial', fmt(e[0], 4) + ' Q/a²'], ['campo en z', fmt(e[1], 4) + ' Q/a²']]);
    });
  });
  montar('sol', 640, (r, z, lec) => {
    let dib, g, gL; const c = mandos(r, [['L', 's-l', 1], ['z', 's-z', 1]], {}, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const L = c.L(), Z = c.z(), Hs = H * .62, p = panel(ctx, col, { x0: 46, x1: W - 14, y0: Hs - 42, y1: 32, a: -10, b: 10, c: -4, d: 4, tx: [-10, -5, 0, 5, 10], ty: [-4, -2, 0, 2, 4], etX: 'z / a', etY: 'ρ / a' });
      if (gL !== L) { g = grilla(p, (x, y) => Math.sign(y) * Math.sqrt(2 * flujo(y, x, L)), 90); gL = L; }
      niveles(ctx, p, g, [-.95, -.8, -.65, -.5, -.35, -.2, -.07, .07, .2, .35, .5, .65, .8, .95], col.acc, 1.5);
      ctx.strokeStyle = col.naranja; ctx.lineWidth = 4; [1, -1].forEach(s => { ctx.beginPath(); ctx.moveTo(p.X(-L / 2), p.Y(s)); ctx.lineTo(p.X(L / 2), p.Y(s)); ctx.stroke(); }); punto(ctx, p, Z, .2, col.ej, 5);
      const q = panel(ctx, col, { x0: 46, x1: W - 14, y0: H - 42, y1: Hs + 30, a: -10, b: 10, c: 0, d: 1.05, tx: [-10, -5, 0, 5, 10], ty: [0, .5, 1], dy: 1, etX: 'z / a', etY: 'B en el eje' });
      const S = []; for (let i = 0; i <= 200; i++) S.push([-10 + i / 10, eje(-10 + i / 10, L)]); horizontal(ctx, q.Y(1), 46, W - 14, col['ink-2']); linea(ctx, q, S, col.acc, 2.4); punto(ctx, q, Z, eje(Z, L), col.ej, 5);
      lec.innerHTML = lineas([['B en el eje, fórmula', fmt(eje(Z, L), 4)], ['sumando espiras', fmt(Bz(Z, L), 4)], ['radial en ρ = 0,2 a', fmt(Br(.2, Z, L), 5)], ['fórmula de H1', L >= 4 && Z < L / 3 ? fmt(BrA(.2, Z, L), 5) : 'fuera de su rango']]);
    });
  });
})();
