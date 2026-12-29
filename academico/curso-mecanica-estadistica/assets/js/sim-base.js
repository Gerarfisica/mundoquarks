/* Piezas comunes de las simulaciones desde C02: ejes, curvas, barras, controles y un generador al azar con semilla. */
(function () {
  'use strict';
  const MF = window.MF;
  if (!MF || !MF.lienzo) return;
  const fmt = MF.fmt, fuente = '13px "IBM Plex Sans", system-ui, sans-serif';
  const quieto = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* m: x0, x1, y0 (abajo), y1 (arriba) en píxeles; a, b, c, d: rangos; tx, ty: marcas; dx, dy: decimales */
  function panel(ctx, col, m) {
    const X = v => m.x0 + (v - m.a) / (m.b - m.a) * (m.x1 - m.x0), Y = v => m.y0 - (v - m.c) / (m.d - m.c) * (m.y0 - m.y1);
    ctx.strokeStyle = col['ink-2']; ctx.fillStyle = col['ink-2']; ctx.lineWidth = 1.2; ctx.font = fuente;
    ctx.beginPath(); ctx.moveTo(m.x0, m.y1); ctx.lineTo(m.x0, m.y0); ctx.lineTo(m.x1, m.y0); ctx.stroke();
    ctx.textAlign = 'center';
    (m.tx || []).forEach(v => { ctx.beginPath(); ctx.moveTo(X(v), m.y0); ctx.lineTo(X(v), m.y0 + 4); ctx.stroke(); if (!m.mudo) ctx.fillText(fmt(v, m.dx || 0), X(v), m.y0 + 17); });
    ctx.textAlign = 'right';
    (m.ty || []).forEach(v => { ctx.beginPath(); ctx.moveTo(m.x0, Y(v)); ctx.lineTo(m.x0 - 4, Y(v)); ctx.stroke(); ctx.fillText(fmt(v, m.dy || 0), m.x0 - 7, Y(v) + 4); });
    if (m.etX) ctx.fillText(m.etX, m.x1, m.y0 + 34);
    ctx.textAlign = 'left'; if (m.etY) ctx.fillText(m.etY, m.x0 - 30, m.y1 - 10);
    return { X, Y, m };
  }
  function recorte(ctx, p) { ctx.beginPath(); ctx.rect(p.m.x0, p.m.y1, p.m.x1 - p.m.x0, p.m.y0 - p.m.y1); ctx.clip(); }
  function curva(ctx, p, f, a, b, color, trazo, ancho) {
    ctx.save(); recorte(ctx, p);
    ctx.strokeStyle = color; ctx.lineWidth = ancho || 2; ctx.setLineDash(trazo ? [7, 5] : []); ctx.beginPath();
    for (let i = 0; i <= 300; i++) { const x = a + (b - a) * i / 300; if (i) ctx.lineTo(p.X(x), p.Y(f(x))); else ctx.moveTo(p.X(x), p.Y(f(x))); }
    ctx.stroke(); ctx.restore();
  }
  function linea(ctx, p, pts, color, ancho) {
    ctx.save(); recorte(ctx, p); ctx.strokeStyle = color; ctx.lineWidth = ancho || 1.6; ctx.beginPath();
    pts.forEach(([x, y], i) => { if (i) ctx.lineTo(p.X(x), p.Y(y)); else ctx.moveTo(p.X(x), p.Y(y)); }); ctx.stroke(); ctx.restore();
  }
  /* barras centradas en cada x, con ancho en unidades del eje */
  function barras(ctx, p, pts, ancho, color, alfa) {
    ctx.save(); recorte(ctx, p); ctx.fillStyle = color; ctx.globalAlpha = alfa || 0.45;
    pts.forEach(([x, y]) => { const a = p.X(x - ancho / 2), b = p.X(x + ancho / 2); ctx.fillRect(a, p.Y(y), Math.max(1, b - a), p.m.y0 - p.Y(y)); }); ctx.restore();
  }
  function punto(ctx, p, x, y, color, r) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(p.X(x), p.Y(y), r || 5.5, 0, 2 * Math.PI); ctx.fill(); }
  function vertical(ctx, x, y0, y1, color) { ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y1); ctx.stroke(); ctx.restore(); }
  function horizontal(ctx, y, x0, x1, color) { ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); ctx.restore(); }
  function rotulo(ctx, t, x, y, color, lado) { ctx.fillStyle = color; ctx.font = fuente; ctx.textAlign = lado || 'left'; ctx.fillText(t, x, y); }
  /* ids: [nombre, id del control, decimales, función de texto opcional] */
  function controles(raiz, ids, alCambiar) {
    const c = {};
    ids.forEach(([n, id, d, txt]) => { const e = raiz.querySelector('#' + id), s = raiz.querySelector('#' + id + '-o'); c[n] = () => +e.value; const m = () => { s.textContent = txt ? txt(+e.value) : fmt(+e.value, d); }; m(); e.addEventListener('input', () => { m(); alCambiar(n); }); });
    return c;
  }
  const lineas = l => l.map(([a, b]) => a + ': <b>' + b + '</b>').join('<br>');
  /* mulberry32: al azar, pero repetible */
  function azar(semilla) { let a = semilla >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  /* llama a paso() en cada cuadro mientras devuelva true */
  function reloj(paso) { let id = 0; const f = () => { id = paso() ? requestAnimationFrame(f) : 0; }; return { andar() { if (!id) id = requestAnimationFrame(f); }, parar() { if (id) cancelAnimationFrame(id); id = 0; }, activo: () => !!id }; }
  const lnGamma = x => { if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - lnGamma(1 - x); x -= 1; const g = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7]; let s = g[0]; for (let i = 1; i < 9; i++) s += g[i] / (x + i); const t = x + 7.5; return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(s); };
  MF.sim = { panel, curva, linea, barras, punto, vertical, horizontal, rotulo, controles, lineas, azar, reloj, lnGamma, quieto, fmt };
})();
