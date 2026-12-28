/* Clase 05 · simulaciones.
   1) #sim-placa: chorro plano sobre una placa (G1): F = ρQu cosθ, Q1,2 = Q(1 ± sinθ)/2.
   2) #sim-ensanche: expansión brusca (C5): Δp ideal = ½ρu0²(1−r²), real = ρu0² r(1−r), pérdida = ½ρu0²(1−r)², r = A0/Af.
   3) #sim-resalto: resalto hidráulico (I5): h2/h1 = ½(√(1+8Fr1²) − 1), hL = (h2−h1)³/(4h1h2). */
(function () {
  'use strict';
  const MF = window.MF;
  if (!MF || !MF.lienzo) return;
  const fmt = MF.fmt;
  const fuente = '13px "IBM Plex Sans", system-ui, sans-serif';
  const rho = 1000, g = 9.8;

  /* ---------- 1. Chorro sobre una placa ---------- */
  const P = document.getElementById('sim-placa');
  if (P) {
    const q = s => P.querySelector(s);
    const ctl = { th: q('#p-th'), u: q('#p-u'), A: q('#p-A') };
    const sal = { th: q('#po-th'), u: q('#po-u'), A: q('#po-A') };
    const lect = q('#p-lectura');
    const dib = MF.lienzo(q('.lienzo'), (ctx, W, H, col) => {
      const th = +ctl.th.value * Math.PI / 180, u = +ctl.u.value, A = +ctl.A.value * 1e-4;
      const Q = u * A, F = rho * Q * u * Math.cos(th);
      const f1 = (1 + Math.sin(th)) / 2, f2 = (1 - Math.sin(th)) / 2;
      const xp = Math.min(W * 0.62, W - 150), yp = H * 0.55; // punto de impacto
      const t = 8 + 5 * (+ctl.A.value);                       // espesor del chorro en px
      // placa
      ctx.fillStyle = col['ink-2']; ctx.fillRect(xp, 14, 12, H - 28);
      // chorro de llegada: banda a lo largo de d = (cosθ, −sinθ)
      const dx = Math.cos(th), dy = -Math.sin(th);
      const L = Math.min(xp - 20, 260) / Math.max(dx, 0.3);
      const nx = -dy, ny = dx; // normal a la banda
      const x0 = xp - dx * L, y0 = yp - dy * L;
      ctx.fillStyle = col.acc; ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.moveTo(x0 + nx * t / 2, y0 + ny * t / 2); ctx.lineTo(xp + nx * t / 2, yp + ny * t / 2);
      ctx.lineTo(xp - nx * t / 2, yp - ny * t / 2); ctx.lineTo(x0 - nx * t / 2, y0 - ny * t / 2); ctx.closePath(); ctx.fill();
      // ramas a lo largo de la placa
      const t1 = t * f1, t2 = t * f2;
      ctx.fillRect(xp - t1, 14, t1, yp - 14);
      ctx.fillRect(xp - t2, yp, t2, H - 14 - yp);
      ctx.globalAlpha = 1;
      // flechas de velocidad
      MF.flecha(ctx, x0 + dx * 30, y0 + dy * 30, x0 + dx * 90, y0 + dy * 90, col.acc, 2, 9);
      if (t1 > 1) MF.flecha(ctx, xp - t1 / 2 - 14, yp - 50, xp - t1 / 2 - 14, 40, col.acc, 1.6, 8);
      if (t2 > 1) MF.flecha(ctx, xp - t2 / 2 - 14, yp + 50, xp - t2 / 2 - 14, H - 40, col.acc, 1.6, 8);
      // normal y ángulo
      ctx.strokeStyle = col.line; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(xp - 120, yp); ctx.lineTo(xp, yp); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = col['ink-2']; ctx.beginPath(); ctx.arc(xp, yp, 70, Math.PI - th, Math.PI, false); ctx.stroke();
      ctx.font = fuente; ctx.fillStyle = col['ink-2'];
      ctx.fillText('θ', xp - 84 + 10 * (1 - Math.cos(th / 2)), yp + 4 + 70 * Math.sin(th / 2) * 0.6 + 8);
      // fuerza sobre la placa (escala: 400 N = 120 px)
      const lf = 12 + 118 * Math.sqrt(Math.max(0, F) / 400); // escala de raíz: 400 N = 130 px
      MF.flecha(ctx, xp + 16, yp, xp + 16 + lf, yp, col.warn, 3, 11);
      ctx.fillStyle = col.warn; ctx.fillText('F sobre la placa', xp + 20, yp - 12);
      ctx.fillStyle = col['ink-2'];
      ctx.fillText('Q₁ = ' + fmt(f1 * 100, 0) + ' %', xp - 140, 30);
      ctx.fillText('Q₂ = ' + fmt(f2 * 100, 0) + ' %', xp - 140, H - 22);
      if (lect) {
        lect.textContent = 'Q = ' + fmt(Q * 1000, 2) + ' L/s,  ρQu = ' + fmt(rho * Q * u, 1) + ' N' +
          '\nF normal = ρQu cos θ = ' + fmt(F, 1) + ' N' +
          '\nF tangencial = 0 (fluido ideal)' +
          '\nQ₁/Q = ' + fmt(f1, 3) + ',  Q₂/Q = ' + fmt(f2, 3) +
          '\nramas a ' + fmt(u, 1) + ' m/s (Bernoulli con p₀)';
      }
    });
    function act() { sal.th.textContent = fmt(+ctl.th.value, 0); sal.u.textContent = fmt(+ctl.u.value, 1); sal.A.textContent = fmt(+ctl.A.value, 1); dib.redibujar(); }
    Object.values(ctl).forEach(e => e.addEventListener('input', act));
    act();
  }

  /* ---------- 2. Expansión brusca ---------- */
  const S = document.getElementById('sim-ensanche');
  if (S) {
    const q = s => S.querySelector(s);
    const ctl = { r: q('#s-r'), u: q('#s-u') };
    const sal = { r: q('#so-r'), u: q('#so-u') };
    const lect = q('#s-lectura');
    const dib = MF.lienzo(q('.lienzo'), (ctx, W, H, col) => {
      const r = +ctl.r.value, u0 = +ctl.u.value, uf = u0 * r;
      const pd = 0.5 * rho * u0 * u0;
      const ideal = pd * (1 - r * r), real = rho * u0 * u0 * r * (1 - r), perd = pd * (1 - r) * (1 - r);
      ctx.font = fuente;
      // barras (izquierda), escala: ½ρu0² ocupa la altura
      const xb = 40, wb = Math.min(40, (W * 0.45 - 60) / 4.4), base = H - 40, top = 34;
      const Y = v => base - (base - top) * v / pd;
      const barras = [['ideal', ideal, col['ink-2']], ['real', real, col.acc], ['pérdida', perd, col.warn]];
      barras.forEach(([n, v, c], i) => {
        const x = xb + i * wb * 1.6;
        ctx.fillStyle = c; ctx.globalAlpha = 0.75; ctx.fillRect(x, Y(v), wb, base - Y(v)); ctx.globalAlpha = 1;
        ctx.fillStyle = col.ink; ctx.textAlign = 'center';
        ctx.fillText(fmt(v / 1000, 2), x + wb / 2, Y(v) - 6);
        ctx.fillStyle = col['ink-2']; ctx.fillText(n, x + wb / 2, base + 16);
      });
      ctx.textAlign = 'left'; ctx.fillStyle = col['ink-2'];
      ctx.fillText('kPa', xb, top - 14);
      ctx.strokeStyle = col.line; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(xb - 6, Y(pd)); ctx.lineTo(xb + 4.4 * wb, Y(pd)); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillText('½ρu₀²', xb + 4.4 * wb - 34, Y(pd) - 4);
      // curva de fracción perdida (derecha)
      const x0 = W * 0.52, x1 = W - 16, y0 = H - 40, y1 = 34;
      const X = v => x0 + (x1 - x0) * v, Yf = v => y0 - (y0 - y1) * v;
      ctx.strokeStyle = col['ink-2']; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x0, y1); ctx.lineTo(x0, y0); ctx.lineTo(x1, y0); ctx.stroke();
      ctx.textAlign = 'center';
      [0, 0.5, 1].forEach(v => { ctx.fillText(fmt(v, 1), X(v), y0 + 16); });
      ctx.textAlign = 'right'; [0, 0.5, 1].forEach(v => ctx.fillText(fmt(v, 1), x0 - 5, Yf(v) + 4));
      ctx.textAlign = 'left'; ctx.fillText('fracción perdida', x0 + 6, y1 - 10); ctx.textAlign = 'right'; ctx.fillText('A₀/A_f', x1, y0 + 30); ctx.textAlign = 'left';
      ctx.strokeStyle = col.warn; ctx.lineWidth = 2.2; ctx.beginPath();
      for (let i = 0; i <= 100; i++) { const v = i / 100, p = [X(v), Yf((1 - v) / (1 + v))]; if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }
      ctx.stroke();
      ctx.fillStyle = col.warn; ctx.beginPath(); ctx.arc(X(r), Yf((1 - r) / (1 + r)), 5, 0, 2 * Math.PI); ctx.fill();
      if (lect) {
        lect.textContent = 'u_f = ' + fmt(uf, 2) + ' m/s' +
          '\nBernoulli: p_f − p₀ = ' + fmt(ideal / 1000, 2) + ' kPa' +
          '\nimpulso: p_f − p₀ = ρu_f(u₀ − u_f) = ' + fmt(real / 1000, 2) + ' kPa' +
          '\npérdida = ½ρ(u₀ − u_f)² = ' + fmt(perd / 1000, 2) + ' kPa  (h_L = ' + fmt(perd / (rho * g), 3) + ' m)' +
          '\nfracción perdida = ' + fmt((1 - r) / (1 + r) * 100, 1) + ' %';
      }
    });
    function act() { sal.r.textContent = fmt(+ctl.r.value, 2); sal.u.textContent = fmt(+ctl.u.value, 1); dib.redibujar(); }
    Object.values(ctl).forEach(e => e.addEventListener('input', act));
    act();
  }

  /* ---------- 3. Resalto hidráulico ---------- */
  const R = document.getElementById('sim-resalto');
  if (R) {
    const q = s => R.querySelector(s);
    const ctl = { F: q('#r-F'), h: q('#r-h') };
    const sal = { F: q('#ro-F'), h: q('#ro-h') };
    const lect = q('#r-lectura');
    const dib = MF.lienzo(q('.lienzo'), (ctx, W, H, col) => {
      const Fr = +ctl.F.value, h1 = +ctl.h.value;
      const u1 = Fr * Math.sqrt(g * h1);
      const h2 = h1 * 0.5 * (Math.sqrt(1 + 8 * Fr * Fr) - 1), u2 = u1 * h1 / h2;
      const E1 = h1 + u1 * u1 / (2 * g), E2 = h2 + u2 * u2 / (2 * g), hL = E1 - E2;
      const zmax = Math.max(E1, h2) * 1.12;
      const xL = 20, xR = W - 20, fondo = H - 30, top = 26;
      const X = s => xL + (xR - xL) * s, Y = z => fondo - (fondo - top) * z / zmax;
      const perfil = s => h1 + (h2 - h1) * 0.5 * (1 + Math.tanh((s - 0.5) / 0.035));
      // agua
      ctx.beginPath(); ctx.moveTo(X(0), Y(0));
      for (let i = 0; i <= 200; i++) { const s = i / 200; ctx.lineTo(X(s), Y(perfil(s))); }
      ctx.lineTo(X(1), Y(0)); ctx.closePath();
      ctx.fillStyle = col.acc; ctx.globalAlpha = 0.25; ctx.fill(); ctx.globalAlpha = 1;
      ctx.strokeStyle = col.acc; ctx.lineWidth = 2; ctx.beginPath();
      for (let i = 0; i <= 200; i++) { const s = i / 200; const p = [X(s), Y(perfil(s))]; if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }
      ctx.stroke();
      // fondo
      ctx.strokeStyle = col.ink; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(1), Y(0)); ctx.stroke();
      // línea de energía
      ctx.strokeStyle = col.warn; ctx.lineWidth = 1.6; ctx.setLineDash([7, 5]); ctx.beginPath();
      ctx.moveTo(X(0), Y(E1)); ctx.lineTo(X(0.45), Y(E1)); ctx.lineTo(X(0.55), Y(E2)); ctx.lineTo(X(1), Y(E2)); ctx.stroke(); ctx.setLineDash([]);
      ctx.font = fuente; ctx.fillStyle = col.warn; ctx.fillText('h + u²/2g', X(0.02), Y(E1) - 6);
      // flechas de velocidad (longitud ∝ u)
      const lu = v => Math.min(120, 14 + v * 14);
      MF.flecha(ctx, X(0.08), Y(h1 / 2), X(0.08) + lu(u1), Y(h1 / 2), col.ink, 1.8, 8);
      MF.flecha(ctx, X(0.75), Y(h2 / 2), X(0.75) + lu(u2), Y(h2 / 2), col.ink, 1.8, 8);
      ctx.fillStyle = col['ink-2'];
      ctx.fillText('h₁ = ' + fmt(h1, 2) + ' m', X(0.08), Y(h1) - 8);
      ctx.fillText('h₂ = ' + fmt(h2, 3) + ' m', X(0.75), Y(h2) - 8);
      if (lect) {
        lect.textContent = 'u₁ = ' + fmt(u1, 2) + ' m/s,  u₂ = ' + fmt(u2, 2) + ' m/s' +
          '\nh₂ = ' + fmt(h2, 3) + ' m  (h₂/h₁ = ' + fmt(h2 / h1, 2) + ')' +
          '\nFr₂ = ' + fmt(u2 / Math.sqrt(g * h2), 3) +
          '\nE₁ = ' + fmt(E1, 3) + ' m,  E₂ = ' + fmt(E2, 3) + ' m' +
          '\npérdida h_L = ' + fmt(hL, 3) + ' m (' + fmt(E1 > 0 ? hL / E1 * 100 : 0, 1) + ' % de E₁)';
      }
    });
    function act() { sal.F.textContent = fmt(+ctl.F.value, 2); sal.h.textContent = fmt(+ctl.h.value, 2); dib.redibujar(); }
    Object.values(ctl).forEach(e => e.addEventListener('input', act));
    act();
  }
})();
