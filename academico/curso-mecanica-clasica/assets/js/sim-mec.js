/* Armazón común de las simulaciones de Mecánica Clásica. MF.mec.armar(opciones) conecta controles, reloj, dibujo y lectura.
   Integra con Runge-Kutta de orden 4 y paso fijo; cada simulación muestra la deriva de lo que tendría que conservarse. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim;
  if (!T) return;
  function rk4(f, t, y, h) {
    const n = y.length, z = new Array(n), k1 = f(t, y); for (let i = 0; i < n; i++) z[i] = y[i] + h / 2 * k1[i];
    const k2 = f(t + h / 2, z); for (let i = 0; i < n; i++) z[i] = y[i] + h / 2 * k2[i];
    const k3 = f(t + h / 2, z); for (let i = 0; i < n; i++) z[i] = y[i] + h * k3[i];
    const k4 = f(t + h, z); return y.map((v, i) => v + h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
  }
  /* integra hasta tf y devuelve [t, y] cada tanto */
  function correr(f, y0, tf, h, cada) { let y = y0.slice(), t = 0; const R = [[0, y]], n = Math.round(tf / h); for (let i = 1; i <= n; i++) { y = rk4(f, t, y, h); t = i * h; if (i % (cada || 1) === 0) R.push([t, y]); } return R; }
  function raiz(f, a, b) { let fa = f(a); for (let i = 0; i < 80; i++) { const c = (a + b) / 2, fc = f(c); if ((fa < 0) === (fc < 0)) { a = c; fa = fc; } else b = c; } return (a + b) / 2; }
  function raices(f, a, b, n) { const R = []; n = n || 800; let x = a, y = f(a); for (let i = 1; i <= n; i++) { const z = a + (b - a) * i / n, w = f(z); if ((y < 0) !== (w < 0)) R.push(raiz(f, x, z)); x = z; y = w; } return R; }
  const cient = v => (Math.abs(v) < 1e-15 ? 0 : v).toExponential(1).replace('.', ',').replace(/-/g, '−');
  const disco = (ctx, x, y, r, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fill(); };
  const aro = (ctx, x, y, r, color, trazo, ancho) => { ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = ancho || 1.2; ctx.setLineDash(trazo ? [3, 4] : []); ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.stroke(); ctx.restore(); };
  const seg = (ctx, x0, y0, x1, y1, color, ancho, trazo) => { ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = ancho || 1.6; ctx.setLineDash(trazo ? [4, 4] : []); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.restore(); };
  function camino(ctx, pts, X, Y, color, ancho, trazo) { if (pts.length < 2) return; ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = ancho || 1.6; ctx.lineJoin = 'round'; ctx.setLineDash(trazo ? [5, 4] : []); ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(X(q[0]), Y(q[1])) : ctx.moveTo(X(q[0]), Y(q[1]))); ctx.stroke(); ctx.restore(); }
  function resorte(ctx, x0, y0, x1, y1, color, n) { const L = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / L, uy = (y1 - y0) / L; n = n || 9; ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 1.5; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0); for (let i = 0; i <= n; i++) { const s = L * (0.12 + 0.76 * i / n), d = i === 0 || i === n ? 0 : (i % 2 ? 6 : -6); ctx.lineTo(x0 + ux * s - uy * d, y0 + uy * s + ux * d); } ctx.lineTo(x1, y1); ctx.stroke(); ctx.restore(); }
  /* o: id, alto, ids (controles), elige {nombre: id de un select}, inicio(c) → y, f(t, y, c), h, ritmo (tiempo simulado por segundo), guarda(y, t, c) → punto de la traza,
        cada (pasos entre puntos), largo (puntos), fin(y, t, c) → texto o '', previo (tiempo ya corrido si está en pausa), pinta(ctx, W, H, col, S, c), lee(S, c) → pares, al(nombre, c, raíz) */
  function armar(o) {
    const raizD = document.getElementById('sim-' + o.id); if (!raizD) return null;
    const lec = raizD.querySelector('.lectura'), z = raizD.querySelector('.lienzo'), ir = raizD.querySelector('#' + o.id + '-ir'), cero = raizD.querySelector('#' + o.id + '-cero');
    z.style.minHeight = (o.alto || 460) + 'px';
    const S = { y: null, y0: null, t: 0, tr: [], fin: '', n: 0, pausa: T.quieto };
    const c = T.controles(raizD, o.ids || [], n => { if (o.al) o.al(n, c, raizD, S); nuevo(n); });
    Object.entries(o.elige || {}).forEach(([n, id]) => { const e = raizD.querySelector('#' + id); c[n] = () => e.value; e.addEventListener('change', () => { if (o.al) o.al(n, c, raizD, S); nuevo(n); }); });
    const dib = MF.lienzo(z, (ctx, W, H, col) => { if (S.y || !o.f) { ctx.lineCap = 'round'; o.pinta(ctx, W, H, col, S, c); } });
    const h = o.h || 0.002, cada = o.cada || 10;
    function avanzar(n) { for (let i = 0; i < n && !S.fin; i++) { S.y = rk4((t, y) => o.f(t, y, c), S.t, S.y, h); S.t += h; if (++S.n % cada === 0 && o.guarda) { S.tr.push(o.guarda(S.y, S.t, c)); if (S.tr.length > (o.largo || 1500)) S.tr.shift(); } if (o.fin) S.fin = o.fin(S.y, S.t, c) || ''; } }
    const ritmo = () => typeof o.ritmo === 'function' ? o.ritmo(c) : o.ritmo || 1;
    const reloj = T.reloj(() => { if (S.pausa || S.fin) return false; avanzar(Math.max(1, Math.round(ritmo() / 60 / h))); mostrar(); return !S.fin; });
    function mostrar() { if (lec && o.lee) lec.innerHTML = T.lineas(o.lee(S, c)); dib.redibujar(); }
    function nuevo(n) {
      if (o.f) { if (!(o.sigue && o.sigue.includes(n) && S.y)) { S.y = o.inicio(c); S.y0 = S.y.slice(); S.t = 0; S.n = 0; S.fin = ''; S.tr = o.guarda ? [o.guarda(S.y, 0, c)] : []; if (o.listo) o.listo(S, c); if (S.pausa) avanzar(Math.round((o.previo || 4) / h)); } mostrar(); reloj.andar(); }
      else { if (o.listo) o.listo(S, c); mostrar(); }
    }
    if (ir) { ir.textContent = S.pausa ? 'Seguir' : 'Pausa'; ir.addEventListener('click', () => { S.pausa = !S.pausa; ir.textContent = S.pausa ? 'Seguir' : 'Pausa'; if (!S.pausa) reloj.andar(); }); }
    if (cero) cero.addEventListener('click', () => nuevo());
    if (o.conecta) o.conecta(raizD, S, c, nuevo, mostrar);
    nuevo(); return { S, c, nuevo, mostrar };
  }
  /* cambia rango y valor de un control sin disparar la simulación dos veces */
  function rango(raizD, id, a, b, paso, v) { const e = raizD.querySelector('#' + id); e.min = a; e.max = b; e.step = paso; e.value = v; const s = raizD.querySelector('#' + id + '-o'); if (s) { const d = (String(paso).split('.')[1] || '').length; s.textContent = T.fmt(+e.value, d); } }
  MF.mec = { rk4, correr, raiz, raices, cient, disco, aro, seg, camino, resorte, armar, rango };
})();
