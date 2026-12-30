/* Piezas para mapas de campos: lienzo, marcas de ejes, funciones especiales, equipotenciales y líneas de campo. Se suma a MF.sim. */
(function () {
  'use strict';
  const T = window.MF && window.MF.sim; if (!T) return;
  const montar = (id, alto, f) => { const r = document.getElementById('sim-' + id); if (!r) return; const z = r.querySelector('.lienzo'); z.style.minHeight = alto + 'px'; f(r, z, r.querySelector('#' + id + '-lectura')); };
  const paso = d => { const e = 10 ** Math.floor(Math.log10(d / 3)), k = d / 3 / e; return (k < 1.5 ? 1 : k < 3.5 ? 2 : k < 7.5 ? 5 : 10) * e; };
  const marcas = (a, b) => { const p = paso(b - a), l = []; for (let v = Math.ceil(a / p - 1e-9) * p; v <= b + 1e-9; v += p) l.push(Math.abs(v) < 1e-12 ? 0 : v); return { l, d: Math.max(0, -Math.floor(Math.log10(p) + 1e-9)) }; };
  /* selectores y deslizadores juntos: sel = {nombre: id} */
  const mandos = (r, ids, sel, f) => { const c = ids.length ? T.controles(r, ids, () => f()) : {}; Object.entries(sel || {}).forEach(([n, id]) => { const e = r.querySelector('#' + id); c[n] = () => e.value; e.addEventListener('change', () => f()); }); return c; };
  /* panel con escala igual en los dos ejes; devuelve el panel de T.panel */
  const plano = (ctx, col, W, H, o) => {
    const w = W - (o.izq || 46) - 14, h = H - (o.arr || 34) - (o.aba || 44), e = Math.max(1, Math.min(w / (o.b - o.a), h / (o.d - o.c))), x0 = (o.izq || 46) + (w - e * (o.b - o.a)) / 2, y1 = (o.arr || 34);
    const mx = marcas(o.a, o.b), my = marcas(o.c, o.d);
    return T.panel(ctx, col, Object.assign({ x0, x1: x0 + e * (o.b - o.a), y1, y0: y1 + e * (o.d - o.c), tx: mx.l, dx: mx.d, ty: my.l, dy: my.d }, o));
  };
  /* tabla de valores de f(x,y) en una grilla */
  const grilla = (p, f, n) => { const { a, b, c, d } = p.m, m = Math.max(2, Math.round(n * (d - c) / (b - a))), v = []; for (let j = 0; j <= m; j++) { const q = []; for (let i = 0; i <= n; i++) q.push(f(a + (b - a) * i / n, c + (d - c) * j / m)); v.push(q); } return { v, n, m, a, b, c, d }; };
  /* color por signo y tamaño: positivo naranja, negativo cian */
  const relleno = (ctx, p, g, tope, col, alfa) => {
    ctx.save(); const w = (p.X(g.b) - p.X(g.a)) / g.n, h = (p.Y(g.c) - p.Y(g.d)) / g.m;
    for (let j = 0; j < g.m; j++) for (let i = 0; i < g.n; i++) { const s = (g.v[j][i] + g.v[j][i + 1] + g.v[j + 1][i] + g.v[j + 1][i + 1]) / 4; if (!isFinite(s)) continue; ctx.globalAlpha = (alfa || .55) * Math.min(1, Math.abs(s) / tope); ctx.fillStyle = s > 0 ? col.naranja : col.acc; ctx.fillRect(p.X(g.a) + i * w, p.Y(g.d) + (g.m - 1 - j) * h, w + .6, h + .6); }
    ctx.restore();
  };
  /* curvas de nivel por cuadrados que marchan */
  const niveles = (ctx, p, g, N, color, ancho) => {
    ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = ancho || 1.3; const x = i => p.X(g.a + (g.b - g.a) * i / g.n), y = j => p.Y(g.c + (g.d - g.c) * j / g.m);
    N.forEach(L => { ctx.beginPath(); for (let j = 0; j < g.m; j++) for (let i = 0; i < g.n; i++) {
      const A = g.v[j][i] - L, B = g.v[j][i + 1] - L, C = g.v[j + 1][i + 1] - L, D = g.v[j + 1][i] - L; if (!isFinite(A + B + C + D)) continue; const q = [];
      if (A > 0 !== B > 0) q.push([i + A / (A - B), j]); if (B > 0 !== C > 0) q.push([i + 1, j + B / (B - C)]); if (D > 0 !== C > 0) q.push([i + D / (D - C), j + 1]); if (A > 0 !== D > 0) q.push([i, j + A / (A - D)]);
      for (let k = 0; k + 1 < q.length; k += 2) { ctx.moveTo(x(q[k][0]), y(q[k][1])); ctx.lineTo(x(q[k + 1][0]), y(q[k + 1][1])); } } ctx.stroke(); });
    ctx.restore();
  };
  const punta = (ctx, x, y, u, v, color, t) => { const n = Math.hypot(u, v) || 1, a = u / n, b = v / n; t = t || 7; ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x + a * t, y - b * t); ctx.lineTo(x - a * t * .5 - b * t * .55, y + b * t * .5 - a * t * .55); ctx.lineTo(x - a * t * .5 + b * t * .55, y + b * t * .5 + a * t * .55); ctx.fill(); };
  /* línea de campo desde (x,y) con campo F(x,y)=[u,v], por Runge-Kutta de paso fijo en longitud */
  const linea = (ctx, p, F, x, y, color, o) => {
    o = o || {}; const h = o.h || (p.m.b - p.m.a) / 300, N = o.n || 1500, P = [[x, y]], u = (a, b) => { const f = F(a, b), n = Math.hypot(f[0], f[1]); return n > 1e-14 && isFinite(n) ? [f[0] / n, f[1] / n] : null; };
    const s = o.atras ? -h : h; let i = 0;
    for (; i < N; i++) { const k = u(x, y); if (!k) break; const q = u(x + s / 2 * k[0], y + s / 2 * k[1]); if (!q) break; x += s * q[0]; y += s * q[1]; if (o.fin && o.fin(x, y)) break; P.push([x, y]); if (x < p.m.a || x > p.m.b || y < p.m.c || y > p.m.d) break; if (i > 20 && Math.hypot(x - P[0][0], y - P[0][1]) < h) { P.push(P[0]); break; } }
    T.linea(ctx, p, P, color, o.ancho || 1.4);
    if (P.length > 12 && !o.sinPunta) { const m = Math.floor(P.length * (o.en || .5)), [a, b] = P[m]; if (a > p.m.a && a < p.m.b && b > p.m.c && b < p.m.d) { const f = F(a, b); punta(ctx, p.X(a), p.Y(b), f[0], f[1], color); } }
    return P;
  };
  /* funciones especiales de orden entero */
  const J = (n, x) => { const N = Math.ceil(Math.abs(x) / 2 + 24 + n); let s = 0; for (let k = 0; k < N; k++) { const t = Math.PI * (k + .5) / N; s += Math.cos(n * t - x * Math.sin(t)); } return s / N; };
  const I = (n, x) => { const N = Math.ceil(24 + n + 2 * Math.sqrt(Math.abs(x)) + Math.abs(x) / 8); let s = 0; for (let k = 0; k < N; k++) { const t = Math.PI * (k + .5) / N; s += Math.exp(x * (Math.cos(t) - 1)) * Math.cos(n * t); } return s / N * Math.exp(x); };
  const K = (n, x) => { const h = .05; let s = .5; for (let k = 1; k < 400; k++) { const e = x * (Math.cosh(k * h) - 1); if (e > 45 + n * k * h) break; s += Math.exp(-e) * Math.cosh(n * k * h); } return s * h * Math.exp(-x); };
  const cache = {};
  const cero = (n, k) => { const z = cache[n] = cache[n] || []; while (z.length < k) { let x = z.length ? z[z.length - 1] + 2.6 : n + 1.2 * Math.cbrt(n) + (n ? .3 : 1.5), a = J(n, x), b; for (;;) { b = J(n, x + .1); if (a > 0 !== b > 0) break; x += .1; a = b; } let u = x, v = x + .1; for (let i = 0; i < 45; i++) { const m = (u + v) / 2; if (J(n, m) > 0 === a > 0) u = m; else v = m; } z.push((u + v) / 2); } return z[k - 1]; };
  const leg = (L, x) => { const p = [1, x]; for (let l = 1; l < L; l++) p.push(((2 * l + 1) * x * p[l] - l * p[l - 1]) / (l + 1)); return p; };
  /* media geométrico-aritmética: campos de un anillo de radio 1 sin series */
  const elip = m => { let a = 1, g = Math.sqrt(1 - m), c = Math.sqrt(m), s = c * c / 2, f = 1; while (Math.abs(c) > 1e-16 && f < 1e6) { const A = (a + g) / 2; c = (a - g) / 2; g = Math.sqrt(a * g); a = A; s += f * c * c; f *= 2; } const K1 = Math.PI / (2 * a); return [K1, K1 * (1 - s)]; };
  Object.assign(T, { montar, marcas, mandos, plano, grilla, relleno, niveles, punta, linCampo: linea, J, I, K, cero, leg, elip });
})();
