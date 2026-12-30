/* Clase 17 · #sim-mod y #sim-gdi.  MF.c17 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim; if (!T || !T.plano) return;
  const { fmt, linea, vertical, horizontal, panel, lineas, montar, mandos, plano, grilla, relleno, niveles } = T, PI = Math.PI;
  const corte = (m, n, r) => Math.hypot(m, n / r), existe = (t, m, n) => t === 'TM' ? m > 0 && n > 0 : m + n > 0;
  const cuantos = (w, r) => { let k = 0; for (let m = 0; m < 9; m++) for (let n = 0; n < 9; n++) if (corte(m, n, r) < w - 1e-9) k += (existe('TE', m, n) ? 1 : 0) + (existe('TM', m, n) ? 1 : 0); return k; };
  /* lámina: q = n cos θ en (0, √(n²-1)); 2π q d/λ - 2 atan(χ/q) = mπ */
  const modo = (n, d, m) => { const Q = Math.sqrt(n * n - 1), f = q => 2 * PI * q * d - 2 * Math.atan2(Math.sqrt(Math.max(0, Q * Q - q * q)), q) - m * PI; if (f(Q) < 0) return null; let a = 0, b = Q; for (let i = 0; i < 70; i++) { const c = (a + b) / 2; if (f(c) > 0) b = c; else a = c; } return (a + b) / 2; };
  const total = (n, d) => 1 + Math.floor(2 * d * Math.sqrt(n * n - 1));
  MF.c17 = { corte, cuantos, modo, total };
  montar('mod', 320, (r, z, lec) => {
    let dib; const c = mandos(r, [['m', 'm-m', 0], ['n', 'm-n', 0], ['r', 'm-r', 2], ['w', 'm-w', 2]], { t: 'm-t' }, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const t = c.t(), m = c.m(), n = c.n(), b = c.r(), w = c.w(), hay = existe(t, m, n), p = plano(ctx, col, W, H, { a: 0, b: 1, c: 0, d: b, etX: 'x / a', etY: 'y / a' }), f = (x, y) => t === 'TE' ? Math.cos(m * PI * x) * Math.cos(n * PI * y / b) : Math.sin(m * PI * x) * Math.sin(n * PI * y / b);
      if (hay) { const g = grilla(p, f, 90); relleno(ctx, p, g, 1, col, .75); niveles(ctx, p, g, [-.8, -.5, -.2, .2, .5, .8], col.ink, .8); }
      ctx.strokeStyle = col.ink; ctx.lineWidth = 3; ctx.strokeRect(p.X(0), p.Y(b), p.X(1) - p.X(0), p.Y(0) - p.Y(b));
      const k = corte(m, n, b), pr = w > k;
      lec.innerHTML = !hay ? 'Ese modo no existe: la función del corte es nula o uniforme.' : lineas([['modo', t + ' ' + m + n], ['frecuencia de corte', fmt(k, 3) + ' ω₁₀'], ['estado', pr ? 'se propaga' : 'decae'], ['v de grupo', pr ? fmt(Math.sqrt(1 - k * k / w / w), 3) + ' c' : '—'], ['v de fase', pr ? fmt(1 / Math.sqrt(1 - k * k / w / w), 3) + ' c' : '—'], ['modos que se propagan', String(cuantos(w, b))]]);
    });
  });
  montar('gdi', 340, (r, z, lec) => {
    let dib; const c = mandos(r, [['n', 'g-n', 2], ['d', 'g-d', 2], ['m', 'g-m', 0]], {}, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const n = c.n(), d = c.d(), m = c.m(), q = modo(n, d, m), L = d / 2 + 1, p = panel(ctx, col, { x0: 40, x1: W - 14, y0: H - 42, y1: 30, a: -L, b: L, c: -1.15, d: 1.15, tx: T.marcas(-L, L).l, ty: [-1, 0, 1], dx: T.marcas(-L, L).d, etX: 'posición / λ', etY: 'E' });
      ctx.save(); ctx.globalAlpha = .16; ctx.fillStyle = col.ej; ctx.fillRect(p.X(-d / 2), p.m.y1, p.X(d / 2) - p.X(-d / 2), p.m.y0 - p.m.y1); ctx.restore(); horizontal(ctx, p.Y(0), p.m.x0, p.m.x1, col['ink-2']); vertical(ctx, p.X(-d / 2), p.m.y1, p.m.y0, col.ej); vertical(ctx, p.X(d / 2), p.m.y1, p.m.y0, col.ej);
      if (q !== null) { const h = Math.sqrt(n * n - 1 - q * q), par = m % 2 === 0, g = y => par ? Math.cos(2 * PI * q * y) : Math.sin(2 * PI * q * y), E = y => Math.abs(y) <= d / 2 ? g(y) : (y > 0 ? 1 : par ? 1 : -1) * g(d / 2) * Math.exp(-2 * PI * h * (Math.abs(y) - d / 2)), P = []; for (let i = 0; i <= 400; i++) { const y = -L + 2 * L * i / 400; P.push([y, E(y)]); } linea(ctx, p, P, col.naranja, 2.4);
        lec.innerHTML = lineas([['modos TE', String(total(n, d))], ['ángulo', fmt(Math.acos(q / n) * 180 / PI, 2) + '°'], ['ángulo crítico', fmt(Math.asin(1 / n) * 180 / PI, 2) + '°'], ['índice efectivo', fmt(Math.sqrt(n * n - q * q), 4)], ['alcance afuera', fmt(1 / (2 * PI * h), 3) + ' λ']]); }
      else lec.innerHTML = lineas([['modos TE', String(total(n, d))], ['modo ' + m, 'no existe con este espesor']]);
    });
  });
})();
