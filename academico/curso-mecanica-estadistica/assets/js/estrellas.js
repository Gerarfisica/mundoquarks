/* Fondo de partículas de Mundo Quarks. Se detiene fuera de pantalla y queda fijo si se pide menos movimiento. */
(function () {
  'use strict';
  const c = document.createElement('canvas');
  c.id = 'estrellas'; c.setAttribute('aria-hidden', 'true');
  document.body.prepend(c);
  const ctx = c.getContext('2d');
  const quieto = window.matchMedia('(prefers-reduced-motion: reduce)');
  let W = 0, H = 0, ps = [], id = 0, visible = true;
  function medir() {
    const w = c.clientWidth, h = c.clientHeight;
    if (w === W && Math.abs(h - H) < 120) return; /* la barra del navegador móvil no reinicia el fondo */
    W = c.width = w; H = c.height = h;
    ps = Array.from({ length: Math.min(200, Math.floor(W * H / 8000)) }, () => ({
      x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.5 + 0.3,
      vx: (Math.random() - 0.5) * 0.15, vy: (Math.random() - 0.5) * 0.15,
      a: Math.random() * 0.6 + 0.2, cian: Math.random() > 0.85
    }));
    pintar();
  }
  function pintar() {
    ctx.clearRect(0, 0, W, H);
    ctx.lineWidth = 0.5;
    ps.forEach((p, i) => {
      ctx.fillStyle = (p.cian ? 'rgba(0,212,255,' : 'rgba(180,195,240,') + p.a + ')';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 2 * Math.PI); ctx.fill();
      for (let j = i + 1; j < ps.length; j++) {
        const q = ps[j], d = Math.hypot(p.x - q.x, p.y - q.y);
        if (d < 120) {
          ctx.strokeStyle = 'rgba(26,108,245,' + 0.08 * (1 - d / 120) + ')';
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
        }
      }
    });
  }
  function cuadro() {
    ps.forEach(p => { p.x = (p.x + p.vx + W) % W; p.y = (p.y + p.vy + H) % H; });
    pintar();
    id = requestAnimationFrame(cuadro);
  }
  function actualizar() {
    cancelAnimationFrame(id); id = 0;
    if (visible && !quieto.matches) id = requestAnimationFrame(cuadro);
  }
  medir();
  window.addEventListener('resize', medir);
  new IntersectionObserver(e => { visible = e[e.length - 1].isIntersecting; actualizar(); }).observe(c);
  quieto.addEventListener('change', actualizar);
})();
