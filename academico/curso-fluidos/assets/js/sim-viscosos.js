/* Clase 10 · simulaciones de flujos viscosos.
   1) #sim-elemento: flujo lineal u = A·x con A = [[ε, γ̇ − Ω], [Ω, −ε]] y μ = 1. El elemento se transporta con
      x(t) = exp(A t)·x0 (serie de Taylor). Tracción viscosa sobre las caras: τ·n = 2μ e·n. Φ = 2μ e_ij e_ij = 4ε² + γ̇².
   2) #sim-giro: cilindro de G3 (a = 1, μ = 1): u_θ = Ωa²/r, Φ = 4μΩ²a⁴/r⁴, M = 4πμΩa². La disipación dentro de R se integra
      con la regla del trapecio y se compara con MΩ(1 − a²/R²); el resto, MΩ a²/R², es el trabajo transmitido a través de r = R.
   3) #sim-reynolds: Re = UL/ν con ν de Kundu (3.ª ed.), apéndice A2 y A3. */
(function () {
  'use strict';
  const MF = window.MF;
  if (!MF || !MF.lienzo) return;
  const fmt = MF.fmt, PI = Math.PI;
  const fuente = '13px "IBM Plex Sans", system-ui, sans-serif';
  const SUP = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
  function sci(x, d) {
    if (x === 0) return '0';
    const e = Math.floor(Math.log10(Math.abs(x)));
    if (e >= -2 && e <= 3) return fmt(x, Math.max(0, (d == null ? 3 : d) - Math.max(0, e)));
    const m = x / Math.pow(10, e);
    return fmt(m, d == null ? 2 : d) + '×10' + String(e).split('').map(c => SUP[c]).join('');
  }

  /* ---------- 1. Elemento de fluido ---------- */
  const K1 = document.getElementById('sim-elemento');
  if (K1) {
    const q = s => K1.querySelector(s);
    const ctl = { g: q('#e-g'), e: q('#e-e'), w: q('#e-w'), t: q('#e-t') };
    const sal = { g: q('#eo-g'), e: q('#eo-e'), w: q('#eo-w'), t: q('#eo-t') };
    const lect = q('#e-lectura');
    function expA(A, t) { // exp(A t) para 2×2 por serie
      let T = [[1, 0], [0, 1]], S = [[1, 0], [0, 1]];
      for (let k = 1; k < 40; k++) {
        T = [[(T[0][0] * A[0][0] + T[0][1] * A[1][0]) * t / k, (T[0][0] * A[0][1] + T[0][1] * A[1][1]) * t / k],
             [(T[1][0] * A[0][0] + T[1][1] * A[1][0]) * t / k, (T[1][0] * A[0][1] + T[1][1] * A[1][1]) * t / k]];
        S = [[S[0][0] + T[0][0], S[0][1] + T[0][1]], [S[1][0] + T[1][0], S[1][1] + T[1][1]]];
      }
      return S;
    }
    const dib = MF.lienzo(q('.lienzo'), (ctx, W, H, col) => {
      const g = +ctl.g.value, e = +ctl.e.value, w = +ctl.w.value, t = +ctl.t.value;
      const A = [[e, g - w], [w, -e]];
      const cx = W / 2, cy = H / 2, s = Math.min(W, H) * 0.26;
      const P = (x, y) => [cx + s * x, cy - s * y];
      // campo de velocidades de fondo
      ctx.globalAlpha = 0.35;
      const paso = Math.max(34, Math.min(W, H) / 9);
      for (let X = paso / 2; X < W; X += paso) for (let Y = paso / 2; Y < H; Y += paso) {
        const x = (X - cx) / s, y = (cy - Y) / s, u = A[0][0] * x + A[0][1] * y, v = A[1][0] * x + A[1][1] * y;
        const m = Math.hypot(u, v); if (m < 1e-9) continue;
        const L = 0.45 * paso * Math.min(1, m / 1.6);
        MF.flecha(ctx, X, Y, X + L * u / m, Y - L * v / m, col.acc, 1.2, 5);
      }
      ctx.globalAlpha = 1;
      // direcciones principales de e
      const lam = Math.sqrt(e * e + g * g / 4), phi = 0.5 * Math.atan2(g, 2 * e);
      if (lam > 1e-9) {
        ctx.strokeStyle = col['ink-2']; ctx.setLineDash([5, 5]); ctx.lineWidth = 1.2; ctx.beginPath();
        [phi, phi + PI / 2].forEach(f => { const R = Math.hypot(W, H); ctx.moveTo(cx - R * Math.cos(f), cy + R * Math.sin(f)); ctx.lineTo(cx + R * Math.cos(f), cy - R * Math.sin(f)); });
        ctx.stroke(); ctx.setLineDash([]);
      }
      // elemento original y transportado
      const esq = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]];
      ctx.fillStyle = col['ink-2']; ctx.globalAlpha = 0.25; ctx.beginPath();
      esq.forEach((p, i) => { const [X, Y] = P(p[0], p[1]); i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
      ctx.strokeStyle = col['ink-2']; ctx.lineWidth = 1.2; ctx.stroke();
      const M = expA(A, t);
      ctx.fillStyle = col.acc; ctx.globalAlpha = 0.22; ctx.beginPath();
      const def = esq.map(p => [M[0][0] * p[0] + M[0][1] * p[1], M[1][0] * p[0] + M[1][1] * p[1]]);
      def.forEach((p, i) => { const [X, Y] = P(p[0], p[1]); i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
      ctx.strokeStyle = col.acc; ctx.lineWidth = 2.2; ctx.stroke();
      // un lado marcado para ver la rotación
      const [ax, ay] = P(def[0][0], def[0][1]), [bx, by] = P(def[1][0], def[1][1]);
      ctx.strokeStyle = col.ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
      // tracciones viscosas sobre las caras originales: t = 2μ e n
      const E = [[e, g / 2], [g / 2, -e]];
      const caras = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      const tmax = Math.max(1e-9, ...caras.map(n => Math.hypot(2 * (E[0][0] * n[0] + E[0][1] * n[1]), 2 * (E[1][0] * n[0] + E[1][1] * n[1]))));
      const esc = Math.min(32, 0.85 * s / tmax);
      caras.forEach(n => {
        const tx = 2 * (E[0][0] * n[0] + E[0][1] * n[1]), ty = 2 * (E[1][0] * n[0] + E[1][1] * n[1]);
        if (Math.hypot(tx, ty) < 1e-6) return;
        const [X, Y] = P(0.5 * n[0], 0.5 * n[1]);
        MF.flecha(ctx, X, Y, X + esc * tx, Y - esc * ty, col.warn, 2.4, 9);
      });
      ctx.font = fuente; ctx.fillStyle = col['ink-2'];
      ctx.fillText('gris: t = 0 · celeste: t = ' + fmt(t, 2) + ' · naranja: τ·n (μ = 1)', 10, H - 10);
      if (lect) {
        const om = A[1][0] - A[0][1], Phi = 4 * e * e + g * g;
        let s2 = '∇u = [[' + fmt(A[0][0], 2) + '; ' + fmt(A[0][1], 2) + '], [' + fmt(A[1][0], 2) + '; ' + fmt(A[1][1], 2) + ']]';
        s2 += '\ne = [[' + fmt(e, 2) + '; ' + fmt(g / 2, 2) + '], [' + fmt(g / 2, 2) + '; ' + fmt(-e, 2) + ']]';
        s2 += '\nω_z = ' + fmt(om, 2) + (Math.abs(om) < 1e-9 ? '  (irrotacional)' : '');
        s2 += '\nτ_xx = ' + fmt(2 * e, 2) + ',  τ_yy = ' + fmt(-2 * e, 2) + ',  τ_xy = ' + fmt(g, 2);
        s2 += '\nΦ = 4ε² + γ̇² = ' + fmt(Phi, 3);
        s2 += '\ntasas principales ±' + fmt(lam, 3) + (lam > 1e-9 ? ' a ' + fmt(phi * 180 / PI, 1) + '° y ' + fmt(phi * 180 / PI + 90, 1) + '°' : '');
        s2 += '\nfuerza viscosa neta: 0 (flujo lineal, ∇²u = 0)';
        lect.textContent = s2;
      }
    });
    function act() { sal.g.textContent = fmt(+ctl.g.value, 2); sal.e.textContent = fmt(+ctl.e.value, 2); sal.w.textContent = fmt(+ctl.w.value, 2); sal.t.textContent = fmt(+ctl.t.value, 2); dib.redibujar(); }
    Object.values(ctl).forEach(el => el.addEventListener('input', act));
    act();
  }

  /* ---------- 2. Cilindro que gira ---------- */
  const K2 = document.getElementById('sim-giro');
  if (K2) {
    const q = s => K2.querySelector(s);
    const ctl = { Om: q('#g-Om'), R: q('#g-R') };
    const sal = { Om: q('#go-Om'), R: q('#go-R') };
    const lect = q('#g-lectura');
    const a = 1, mu = 1, rmax = 6;
    const dib = MF.lienzo(q('.lienzo'), (ctx, W, H, col) => {
      const Om = +ctl.Om.value, R = +ctl.R.value;
      const Hf = Math.round(H * 0.5);
      // arriba: vista del plano
      const s = Math.min(W / (2 * 3.4), Hf / (2 * 3.4)), cx = W / 2, cy = Hf / 2;
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, Hf); ctx.clip();
      ctx.fillStyle = col['ink-2']; ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.arc(cx, cy, s * a, 0, 2 * PI); ctx.fill(); ctx.globalAlpha = 1;
      ctx.strokeStyle = col.ink; ctx.lineWidth = 2; ctx.stroke();
      for (let k = 0; k < 8; k++) {
        const th = k * PI / 4 + PI / 8;
        [1.15, 1.8, 2.8].forEach(r => {
          const x = cx + s * r * Math.cos(th), y = cy - s * r * Math.sin(th), L = 0.75 * s * (a / r);
          MF.flecha(ctx, x, y, x - L * Math.sin(th), y - L * Math.cos(th), col.acc, 1.6, 7);
        });
      }
      ctx.strokeStyle = col.ink; ctx.setLineDash([6, 5]); ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(cx, cy, s * R, 0, 2 * PI); ctx.stroke(); ctx.setLineDash([]);
      ctx.font = fuente; ctx.fillStyle = col.ink; ctx.fillText('R', cx + s * R * 0.72 + 4, cy - s * R * 0.72 - 4);
      ctx.fillStyle = col['ink-2']; ctx.fillText('u_θ = Ωa²/r (flechas en escala); Ω = ' + fmt(Om, 2), 10, 18);
      ctx.restore();
      ctx.strokeStyle = col.line; ctx.beginPath(); ctx.moveTo(0, Hf + 0.5); ctx.lineTo(W, Hf + 0.5); ctx.stroke();
      // abajo: Φ(r)/Φ(a) y fracción acumulada
      const x0 = 46, x1 = W - 14, y0 = Hf + 30, y1 = H - 26;
      const X = r => x0 + (x1 - x0) * (r - a) / (rmax - a), Y = v => y1 - (y1 - y0) * v;
      ctx.strokeStyle = col.line; ctx.setLineDash([3, 4]); ctx.beginPath();
      [0, 0.25, 0.5, 0.75, 1].forEach(v => { ctx.moveTo(x0, Y(v)); ctx.lineTo(x1, Y(v)); }); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = col['ink-2']; ctx.font = fuente;
      [0, 0.5, 1].forEach(v => ctx.fillText(fmt(v, 1), 14, Y(v) + 4));
      [1, 2, 3, 4, 5, 6].forEach(r => ctx.fillText(String(r), X(r) - 4, y1 + 16));
      ctx.fillText('r/a', x1 - 20, y1 - 6);
      const P = 4 * PI * mu * Om * Om * a * a;
      ctx.strokeStyle = col.warn; ctx.lineWidth = 2; ctx.beginPath();
      for (let i = 0; i <= 300; i++) { const r = a + (rmax - a) * i / 300, v = Math.pow(a / r, 4); i ? ctx.lineTo(X(r), Y(v)) : ctx.moveTo(X(r), Y(v)); } ctx.stroke();
      ctx.strokeStyle = col.acc; ctx.beginPath();
      for (let i = 0; i <= 300; i++) { const r = a + (rmax - a) * i / 300, v = 1 - a * a / (r * r); i ? ctx.lineTo(X(r), Y(v)) : ctx.moveTo(X(r), Y(v)); } ctx.stroke();
      ctx.strokeStyle = col.ink; ctx.lineWidth = 1.3; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(X(R), y0); ctx.lineTo(X(R), y1); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = col.warn; ctx.fillText('Φ(r)/Φ(a)', X(1.25), Y(0.85));
      ctx.fillStyle = col.acc; ctx.fillText('disipado dentro de r / MΩ', X(2.6), Y(0.78));
      // trapecio
      const N = 4000; let D = 0;
      const f = r => 4 * mu * Om * Om * Math.pow(a, 4) / Math.pow(r, 4) * 2 * PI * r;
      for (let i = 0; i < N; i++) { const r0 = a + (R - a) * i / N, r1 = a + (R - a) * (i + 1) / N; D += 0.5 * (f(r0) + f(r1)) * (r1 - r0); }
      const flujo = P * a * a / (R * R);
      ctx.fillStyle = col.ink; ctx.beginPath(); ctx.arc(X(R), Y(D / P), 5, 0, 2 * PI); ctx.fill();
      if (lect) {
        let t = 'momento M = 4πμΩa² = ' + fmt(4 * PI * mu * Om * a * a, 4);
        t += '\npotencia MΩ = ' + fmt(P, 4);
        t += '\ndisipado en a < r < R (trapecio): ' + fmt(D, 4);
        t += '\n  fórmula MΩ(1 − a²/R²): ' + fmt(P * (1 - a * a / (R * R)), 4);
        t += '\ntrabajo transmitido a través de R: ' + fmt(flujo, 4);
        t += '\nsuma: ' + fmt(D + flujo, 4) + '  (= MΩ)';
        t += '\nfracción disipada dentro de R: ' + fmt(100 * D / P, 1) + ' %';
        lect.textContent = t;
      }
    });
    function act() { sal.Om.textContent = fmt(+ctl.Om.value, 2); sal.R.textContent = fmt(+ctl.R.value, 2); dib.redibujar(); }
    Object.values(ctl).forEach(el => el.addEventListener('input', act));
    act();
  }

  /* ---------- 3. Reynolds ---------- */
  const K3 = document.getElementById('sim-reynolds');
  if (K3) {
    const q = s => K3.querySelector(s);
    const ctl = { fl: q('#n-fl'), U: q('#n-U'), L: q('#n-L') };
    const sal = { U: q('#no-U'), L: q('#no-L') };
    const lect = q('#n-lectura');
    const NU = { a0: 1.787e-6, a20: 1.005e-6, a50: 0.555e-6, r0: 1.33e-5, r20: 1.50e-5, r100: 2.29e-5 };
    const NOM = { a0: 'agua, 0 °C', a20: 'agua, 20 °C', a50: 'agua, 50 °C', r0: 'aire, 0 °C', r20: 'aire, 20 °C', r100: 'aire, 100 °C' };
    const ej = [['bacteria', 1e-5], ['capilar', 2.3e-3], ['cojinete', 4.5], ['aorta', 2.1e3], ['nadador', 1e6], ['ala', 4.2e7]];
    const dib = MF.lienzo(q('.lienzo'), (ctx, W, H, col) => {
      const nu = NU[ctl.fl.value], U = Math.pow(10, +ctl.U.value), L = Math.pow(10, +ctl.L.value), Re = U * L / nu;
      const e0 = -8, e1 = 10, x0 = 30, x1 = W - 20, yb = H * 0.52;
      const X = r => x0 + (x1 - x0) * (Math.log10(r) - e0) / (e1 - e0);
      // bandas orientativas
      const bandas = [[1e-8, 1, 'Stokes (Re ≪ 1)'], [1, 2e3, 'laminar'], [2e3, 1e10, 'turbulento (en general)']];
      bandas.forEach((b, i) => {
        ctx.fillStyle = [col.acc, col.ink, col.warn][i]; ctx.globalAlpha = 0.12;
        ctx.fillRect(X(b[0]), yb - 46, X(b[1]) - X(b[0]), 46); ctx.globalAlpha = 1;
        ctx.font = fuente; ctx.fillStyle = col['ink-2']; ctx.fillText(b[2], i === 1 ? X(b[0]) + 4 : (i === 2 ? X(b[0]) + 6 : X(b[0]) + 6), yb - 30 - (i === 1 ? 22 : 0));
      });
      ctx.strokeStyle = col.ink; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x0, yb); ctx.lineTo(x1, yb); ctx.stroke();
      ctx.font = fuente; ctx.fillStyle = col['ink-2'];
      for (let e = e0; e <= e1; e += 2) { const x = X(Math.pow(10, e)); ctx.beginPath(); ctx.moveTo(x, yb); ctx.lineTo(x, yb + 6); ctx.stroke(); ctx.fillText('10' + String(e).split('').map(c => SUP[c]).join(''), x - 10, yb + 20); }
      ej.forEach((p, i) => {
        const x = X(p[1]); ctx.fillStyle = col['ink-2']; ctx.beginPath(); ctx.arc(x, yb, 4, 0, 2 * PI); ctx.fill();
        ctx.save(); ctx.translate(x + 3, yb + 32 + (i % 2) * 18); ctx.fillText(p[0], -12, 0); ctx.restore();
      });
      const xr = X(Math.min(Math.max(Re, 1e-8), 1e10));
      MF.flecha(ctx, xr, yb - 70, xr, yb - 4, col.warn, 2.5, 10);
      ctx.fillStyle = col.warn; ctx.fillText('Re = ' + sci(Re), Math.min(Math.max(xr - 30, 4), W - 110), yb - 76);
      ctx.fillStyle = col['ink-2']; ctx.fillText('Los límites entre regímenes son orientativos: dependen de la geometría.', 10, H - 10);
      if (lect) {
        let t = NOM[ctl.fl.value] + ': ν = ' + sci(nu) + ' m²/s';
        t += '\nU = ' + sci(U) + ' m/s,  L = ' + sci(L) + ' m';
        t += '\nRe = UL/ν = ' + sci(Re);
        t += '\ntiempo de difusión L²/ν = ' + sci(L * L / nu) + ' s';
        t += '\ntiempo de tránsito L/U = ' + sci(L / U) + ' s';
        t += '\n' + (Re < 0.1 ? 'la viscosidad domina: ecuación de Stokes (C6)' : Re < 10 ? 'viscosidad e inercia comparables' : Re < 2e3 ? 'inercia dominante; viscosidad importante cerca de paredes' : 'Euler fuera de capas límite delgadas; probable turbulencia');
        lect.textContent = t;
      }
    });
    function act() { sal.U.textContent = sci(Math.pow(10, +ctl.U.value)); sal.L.textContent = sci(Math.pow(10, +ctl.L.value)); dib.redibujar(); }
    Object.values(ctl).forEach(el => el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', act));
    act();
  }
})();
