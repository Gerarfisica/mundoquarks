/* Clase 04 · #sim-ser, #sim-esf y #sim-arm.  MF.c04 deja las cuentas a la vista. Radios en unidades de a. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim; if (!T) return;
  const { fmt, panel, curva, linea, punto, rotulo, controles, lineas, horizontal, vertical } = T, gr = Math.PI / 180;
  /* lista de P_0 a P_L en x */
  const leg = (L, x) => { const p = [1, x]; for (let l = 1; l < L; l++) p.push(((2 * l + 1) * x * p[l] - l * p[l - 1]) / (l + 1)); return p; };
  /* K1: casquete de ángulo al a potencial 1 y el resto a -1 */
  const coef = (L, al) => { const p = leg(L + 1, Math.cos(al)), c = [-Math.cos(al)]; for (let l = 1; l <= L; l++) c.push(p[l - 1] - p[l + 1]); return c; };
  const radial = (l, r) => r <= 1 ? r ** l : r ** (-l - 1);
  const serie = (c, N, r, th) => { const p = leg(Math.max(1, N), Math.cos(th)); let s = 0; for (let l = 0; l <= N; l++) s += c[l] * radial(l, r) * p[l]; return s; };
  /* valor exacto en el eje, con la integral de Poisson */
  const eje = (r, al) => { if (Math.abs(r - 1) < 1e-9) return 1; if (r < 1) return eje(1 / r, al) / r; const D = Math.sqrt(r * r + 1 - 2 * r * Math.cos(al)); return (r * r - 1) / (2 * r) * (1 / (r - 1) + 1 / (r + 1) - 2 / D); };
  /* K2: carga unidad en r0 sobre el eje, esferas de radios 1 y b */
  const LM = 120;
  const gl = (l, r, r0, b) => { const m = Math.min(r, r0), M = Math.max(r, r0), n = 2 * l + 1; return (m / M) ** l / M * (1 - m ** -n) * (1 - (M / b) ** n) / (1 - b ** -n); };
  const caso = (r0, b, ais) => { const be = ais ? (b - r0) / (r0 * (b - 1)) : 0; return { r0, b, ais, be, al: ais ? 1 / b - be / b : 0 }; };
  const pot = (k, r, x) => {
    const { r0, b } = k; if (r <= 1) return k.be + k.al; if (r >= b) return k.ais ? 1 / r : 0;
    let s = 1 / Math.sqrt(Math.max(1e-6, r * r + r0 * r0 - 2 * r * r0 * x)) + k.al + k.be / r, p0 = 1, p1 = x;
    const m = Math.min(r, r0), M = Math.max(r, r0);
    for (let l = 0; l <= LM; l++) { const d = (m / M) ** l / M - gl(l, r, r0, b); s -= d * p0; if (l > 3 && Math.abs(d) < 1e-6) break; const t = ((2 * l + 3) * x * p1 - (l + 1) * p0) / (l + 2); p0 = p1; p1 = t; }
    return s;
  };
  /* densidad por 4πa² o 4πb², en unidades de q: su promedio es la carga total */
  const dens = (k, cual, x) => {
    const { r0, b } = k, p = leg(LM, x); let s = 0;
    for (let l = 0; l <= LM; l++) { const n = 2 * l + 1, d = 1 - b ** -n; s -= n * p[l] / d * (cual === 'a' ? r0 ** (-l - 1) * (1 - (r0 / b) ** n) : (r0 / b) ** l * (1 - r0 ** -n)); }
    return s + (k.ais ? (cual === 'a' ? k.be : -1 + (r0 - 1) * b / (r0 * (b - 1))) : 0);
  };
  const formula = (k, cual) => k.ais ? (cual === 'a' ? 0 : -1) : cual === 'a' ? -(k.b - k.r0) / (k.r0 * (k.b - 1)) : -k.b * (k.r0 - 1) / (k.r0 * (k.b - 1));
  /* carga total por el flujo del potencial sobre una esfera a mitad de camino entre el conductor y la carga */
  const flujo = (k, cual) => { const R = cual === 'a' ? (1 + k.r0) / 2 : (k.b + k.r0) / 2, h = 1e-3 * Math.abs(R - k.r0), N = 400; let s = 0; for (let i = 0; i < N; i++) { const t = Math.PI * (i + .5) / N, x = Math.cos(t); s += -(pot(k, R + h, x) - pot(k, R - h, x)) / (2 * h) * Math.sin(t) * Math.PI / (2 * N); } return cual === 'a' ? R * R * s : -R * R * s; };
  /* K3: función asociada sin el factor (-1)^m */
  const asoc = (l, m, x) => { let a = 1; const s = Math.sqrt(Math.max(0, 1 - x * x)); for (let i = 1; i <= m; i++) a *= (2 * i - 1) * s; if (l === m) return a; let b = x * (2 * m + 1) * a; for (let n = m + 2; n <= l; n++) { const c = ((2 * n - 1) * x * b - (n + m - 1) * a) / (n - m); a = b; b = c; } return b; };
  const norma = (l, m) => { let f = 1; for (let i = l - m + 1; i <= l + m; i++) f *= i; return Math.sqrt((m ? 2 : 1) * (2 * l + 1) / (4 * Math.PI) / f); };
  const yreal = (l, m, x, f) => norma(l, m) * asoc(l, m, x) * Math.cos(m * f);
  /* medias sobre la esfera, por punto medio */
  const integrales = (l, m) => { const N = 400, K = 48; let a = 0, b = 0; for (let i = 0; i < N; i++) { const x = -1 + (2 * i + 1) / N; for (let j = 0; j < K; j++) { const y = yreal(l, m, x, 2 * Math.PI * j / K); a += y; b += y * y; } } const w = 2 / N * 2 * Math.PI / K; return { media: a * w, cuad: b * w }; };
  MF.c04 = { leg, coef, serie, eje, caso, pot, dens, formula, flujo, asoc, yreal, integrales };

  const montar = (id, alto, f) => { const r = document.getElementById('sim-' + id); if (!r) return; const z = r.querySelector('.lienzo'); z.style.minHeight = alto + 'px'; f(r, z, r.querySelector('#' + id + '-lectura')); };
  const paso = d => { const e = 10 ** Math.floor(Math.log10(d / 3)), k = d / 3 / e; return (k < 1.5 ? 1 : k < 3.5 ? 2 : k < 7.5 ? 5 : 10) * e; };
  const marcas = (a, b) => { const p = paso(b - a), l = []; for (let v = Math.ceil(a / p) * p; v <= b + 1e-9; v += p) l.push(v); return { l, d: Math.max(0, -Math.floor(Math.log10(p) + 1e-9)) }; };

  montar('ser', 500, (r, z, lec) => {
    let c, dib;
    const act = () => { dib.redibujar(); };
    c = controles(r, [['N', 's-n', 0], ['r', 's-r', 2], ['al', 's-al', 0]], () => act());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const N = c.N(), rr = c.r(), al = c.al() * gr, k = coef(400, al), Hs = H * .62;
      const ex = th => Math.abs(rr - 1) < 1e-9 ? (th < al ? 1 : -1) : serie(k, 400, rr, th);
      const E = [], S = []; for (let i = 0; i <= 360; i++) { const g = i / 2; E.push([g, ex(g * gr)]); S.push([g, serie(k, N, rr, g * gr)]); }
      const t = Math.max(.02, ...E.map(q => Math.abs(q[1])), ...S.map(q => Math.abs(q[1]))) * 1.12, my = marcas(-t, t);
      const p = panel(ctx, col, { x0: 52, x1: W - 16, y0: Hs - 40, y1: 34, a: 0, b: 180, c: -t, d: t, tx: [0, 45, 90, 135, 180], ty: my.l, dy: my.d, etX: 'θ, en grados', etY: 'Φ / V' });
      horizontal(ctx, p.Y(0), 52, W - 16, col['ink-2']); linea(ctx, p, E, col['ink-2'], 4); linea(ctx, p, S, col.acc, 2);
      rotulo(ctx, 'hasta ℓ = ' + N, W - 18, 22, col.acc, 'right');
      const L = 20, w = k.slice(0, L + 1).map((v, l) => Math.abs(v * radial(l, rr))), wm = Math.max(...w) * 1.1, m2 = marcas(0, wm);
      const q = panel(ctx, col, { x0: 52, x1: W - 16, y0: H - 40, y1: Hs + 34, a: -.8, b: L + .8, c: 0, d: wm, tx: [0, 5, 10, 15, 20], ty: m2.l, dy: m2.d, etX: 'ℓ', etY: 'tamaño del término' });
      w.forEach((v, l) => { ctx.fillStyle = l <= N ? col.acc : col['ink-2']; ctx.globalAlpha = l <= N ? .8 : .35; ctx.fillRect(q.X(l - .3), q.Y(v), q.X(l + .3) - q.X(l - .3), q.Y(0) - q.Y(v)); }); ctx.globalAlpha = 1;
      const dif = Math.max(...E.map((e, i) => Math.abs(e[1] - S[i][1])));
      lec.innerHTML = lineas([['en el polo, suma', fmt(serie(k, N, rr, 0), 4)], ['en el polo, exacto', fmt(eje(rr, al), 4)], ['mayor diferencia', fmt(dif, 4)], ['máximo de la suma', fmt(Math.max(...S.map(e => e[1])), 3)], ['carga total vista de lejos', fmt(k[0], 3) + ' Va']]);
    });
  });

  montar('esf', 640, (r, z, lec) => {
    const sel = r.querySelector('#e-m'); let dib;
    const c = controles(r, [['r0', 'e-r0', 2], ['b', 'e-b', 2]], () => dib.redibujar());
    sel.addEventListener('change', () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const b = c.b(), r0 = Math.min(c.r0(), b - .1), k = caso(r0, b, sel.value === 'x'), D = Math.min(W - 20, H - 250), R = D / 2 / (b * 1.12), cx = W / 2, cy = 10 + D / 2, s = 3, n = Math.floor(D / s);
      const V = []; for (let i = 0; i < n; i++) { V.push([]); for (let j = 0; j < n; j++) { const x = (j + .5 - n / 2) * s / R, y = (n / 2 - i - .5) * s / R, q = Math.hypot(x, y); V[i].push(pot(k, q, q ? y / q : 1)); } }
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = V[i][j] * b, a = v / (v + 1.5); if (a < .004) continue; ctx.fillStyle = 'rgba(235,85,70,' + (.9 * a).toFixed(3) + ')'; ctx.fillRect(cx - D / 2 + j * s, cy - D / 2 + i * s, s, s); }
      /* equipotenciales: cada una duplica a la anterior; en cada celda se une donde el nivel corta los lados */
      const px = j => cx - D / 2 + (j + .5) * s, py = i => cy - D / 2 + (i + .5) * s; ctx.strokeStyle = 'rgba(255,225,205,.75)'; ctx.lineWidth = 1; ctx.beginPath();
      for (let e = 0; e < 8; e++) { const u = .04 * 2 ** e / b * 3; for (let i = 0; i + 1 < n; i++) for (let j = 0; j + 1 < n; j++) {
        const q = [V[i][j], V[i][j + 1], V[i + 1][j + 1], V[i + 1][j]], P = [[j, i], [j + 1, i], [j + 1, i + 1], [j, i + 1]], z0 = [];
        for (let w = 0; w < 4; w++) { const x = q[w], y = q[(w + 1) % 4]; if ((x < u) !== (y < u)) { const f = (u - x) / (y - x), A = P[w], B = P[(w + 1) % 4]; z0.push([px(A[0] + f * (B[0] - A[0])), py(A[1] + f * (B[1] - A[1]))]); } }
        if (z0.length === 2) { ctx.moveTo(...z0[0]); ctx.lineTo(...z0[1]); }
      } }
      ctx.stroke();
      ctx.lineWidth = 2.5; ctx.strokeStyle = col.acc; ctx.fillStyle = col.panel; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill(); ctx.stroke(); ctx.strokeStyle = col.ej; ctx.beginPath(); ctx.arc(cx, cy, b * R, 0, 7); ctx.stroke();
      ctx.fillStyle = col.ink; ctx.beginPath(); ctx.arc(cx, cy - r0 * R, 5, 0, 7); ctx.fill();
      const A = [], B = []; for (let i = 0; i <= 180; i++) { const x = Math.cos(i * gr); A.push([i, dens(k, 'a', x)]); B.push([i, dens(k, 'b', x)]); }
      const to = [0, ...A.map(q => q[1]), ...B.map(q => q[1])], lo = Math.min(...to), hi = Math.max(...to), e = .06 * (hi - lo), mk = marcas(lo - e, hi + e);
      const p = panel(ctx, col, { x0: 56, x1: W - 16, y0: H - 40, y1: D + 70, a: 0, b: 180, c: lo - e, d: hi + e, tx: [0, 45, 90, 135, 180], ty: mk.l, dy: mk.d, etX: 'θ, en grados' });
      horizontal(ctx, p.Y(0), 56, W - 16, col['ink-2']); linea(ctx, p, A, col.acc, 2.2); linea(ctx, p, B, col.ej, 2.2);
      rotulo(ctx, 'interior: 4πa²σ/q', 26, D + 36, col.acc); rotulo(ctx, 'exterior, cara interna: 4πb²σ/q', 26, D + 56, col.ej);
      lec.innerHTML = lineas([['r₀ usado', fmt(r0, 2) + ' a'], ['Q interior, numérica', fmt(flujo(k, 'a'), 4) + ' q'], ['Q interior, fórmula', fmt(formula(k, 'a'), 4) + ' q'], ['Q exterior (cara interna), numérica', fmt(flujo(k, 'b'), 4) + ' q'], ['Q exterior, fórmula', fmt(formula(k, 'b'), 4) + ' q'], ['potencial interior', fmt(k.al + k.be, 4) + ' q/a'], ['potencial exterior', fmt(k.ais ? 1 / b : 0, 4) + ' q/a']]);
    });
  });

  montar('arm', 580, (r, z, lec) => {
    let dib; const c = controles(r, [['l', 'a-l', 0], ['m', 'a-m', 0], ['g', 'a-g', 0, v => fmt(v, 0) + '°']], () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const l = c.l(), m = Math.min(c.m(), l), g = c.g() * gr, D = Math.min(W - 40, H - 270), R = D / 2, cx = W / 2, cy = 34 + R, s = 2, ci = Math.cos(.42), si = Math.sin(.42);
      let mx = 0; for (let i = 0; i <= 200; i++) mx = Math.max(mx, Math.abs(asoc(l, m, -1 + i / 100)));
      for (let y = -R; y < R; y += s) for (let x = -R; x < R; x += s) {
        const u = (x + 1) / R, v = -(y + 1) / R, q = 1 - u * u - v * v; if (q < 0) continue; const w = Math.sqrt(q), zz = v * ci + w * si, h = w * ci - v * si;
        const f = asoc(l, m, zz) / mx * Math.cos(m * (Math.atan2(u, h) + g)), a = Math.min(1, Math.abs(f)) ** .7, luz = .55 + .45 * w, C = f > 0 ? [240, 90, 75] : [70, 140, 245];
        ctx.fillStyle = 'rgb(' + C.map(t => Math.round(luz * (t * a + 38 * (1 - a)))).join(',') + ')'; ctx.fillRect(cx + x, cy + y, s, s);
      }
      ctx.strokeStyle = col['ink-2']; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(cx, cy - R * ci); ctx.lineTo(cx, cy - R * ci - 26); ctx.stroke(); rotulo(ctx, 'z', cx + 7, cy - R * ci - 14, col['ink-2']);
      const p = panel(ctx, col, { x0: 46, x1: W - 16, y0: H - 40, y1: H - 185, a: 0, b: 4, c: 0, d: 1.08, tx: [0, 1, 2, 3, 4], ty: [0, .5, 1], dy: 1, etX: 'r/a', etY: 'potencial, relativo a la superficie' });
      vertical(ctx, p.X(1), p.Y(1.08), p.Y(0), col['ink-2']); curva(ctx, p, x => radial(l, x), 0, 1, col.ej, 0, 2.4); curva(ctx, p, x => radial(l, x), 1, 4, col.acc, 0, 2.4); punto(ctx, p, 2, radial(l, 2), col.ink, 4.5);
      const I = integrales(l, m);
      lec.innerHTML = lineas([['armónico', 'ℓ = ' + l + ', m = ' + m + (c.m() > l ? ' (m no puede pasar de ℓ)' : '')], ['en r = 2a queda', fmt(radial(l, 2), 4)], ['en r = a/2 queda', fmt(radial(l, .5), 4)], ['∫ Y dΩ, numérica', fmt(I.media, 4)], ['∫ Y² dΩ, numérica', fmt(I.cuad, 4)], ['∫ Y² dΩ, exacta', '1'], ['respecto de z = 0', (l + m) % 2 ? 'impar' : 'par']]);
    });
  });
})();
