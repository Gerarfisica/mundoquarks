/* Electrodinámica · utilidades de dibujo para simulaciones.
   MF.lienzo(contenedor, dibujar): crea un canvas nítido (devicePixelRatio), lo redibuja al cambiar de tamaño
   y le pasa a dibujar(ctx, ancho, alto, colores). Devuelve {redibujar}. */
(function () {
  'use strict';
  const MF = window.MF || (window.MF = {});
  function colores() {
    const cs = getComputedStyle(document.documentElement);
    const v = n => cs.getPropertyValue(n).trim();
    // light-dark() no se resuelve en getPropertyValue: se lee el color calculado de elementos de prueba
    const prueba = document.createElement('span');
    prueba.style.display = 'none';
    document.body.appendChild(prueba);
    const res = {};
    ['--ink', '--ink-2', '--acc', '--eq', '--ej', '--pr', '--warn', '--line', '--bg', '--panel', '--bad', '--ok', '--naranja'].forEach(n => {
      prueba.style.color = 'var(' + n + ')';
      res[n.slice(2)] = getComputedStyle(prueba).color || v(n);
    });
    prueba.remove();
    return res;
  }
  MF.colores = colores;
  MF.lienzo = function (cont, dibujar) {
    const c = document.createElement('canvas');
    cont.appendChild(c);
    const ctx = c.getContext('2d');
    let col = colores();
    function redibujar() {
      const r = cont.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      const W = Math.max(10, Math.round(r.width)), H = Math.max(10, Math.round(r.height));
      if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      dibujar(ctx, W, H, col);
    }
    const obsTam = new ResizeObserver(redibujar);
    obsTam.observe(cont);
    const obsTema = new MutationObserver(() => { col = colores(); redibujar(); });
    obsTema.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });
    if (window.matchMedia) {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      if (mq.addEventListener) mq.addEventListener('change', () => { col = colores(); redibujar(); });
    }
    return { redibujar, canvas: c };
  };
  /* flecha de (x0,y0) a (x1,y1) en píxeles */
  MF.flecha = function (ctx, x0, y0, x1, y1, color, ancho, punta) {
    const L = Math.hypot(x1 - x0, y1 - y0);
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = ancho || 1.6;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    if (L < 2) return;
    const p = Math.min(punta || 9, L * 0.45), a = Math.atan2(y1 - y0, x1 - x0);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 - p * Math.cos(a - 0.4), y1 - p * Math.sin(a - 0.4));
    ctx.lineTo(x1 - p * Math.cos(a + 0.4), y1 - p * Math.sin(a + 0.4));
    ctx.closePath(); ctx.fill();
  };
  MF.fmt = function (x, d) { const v = Math.abs(x) < 5e-13 ? 0 : x; return v.toFixed(d == null ? 3 : d).replace('-', '−').replace('.', ','); }; /* coma decimal: sólo para mostrar, nunca para volver a leer */
})();
