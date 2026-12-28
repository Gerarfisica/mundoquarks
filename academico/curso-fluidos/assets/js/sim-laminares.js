/* Clase 11 · simulaciones de flujos laminares exactos. Todas evalúan soluciones cerradas de la clase.
   1) #sim-canal: u(η) = Uη + Pη(1−η), η = y/d, P = −Gd²/(2μ); τ d/μ = U + P(1−2η); q/d = U/2 + P/6.
   2) #sim-capas: dos capas sobre un plano (C4) con h1 = ρ1 = μ1 = g sinθ = 1; τ desde la superficie libre.
   3) #sim-taylor: Couette circular (C6) con b = 1, μ = 1: u = Ar + B/r, τ_rθ = −2B/r², N1/ℓ = −4πB.
   4) #sim-stokes: u = U0 e^(−y/δ) cos(ωt − y/δ), δ = √(2ν/ω), U0 = 0,1 m/s. */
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
  function curva(ctx, pts, color, ancho, guiones) {
    ctx.strokeStyle = color; ctx.lineWidth = ancho || 2; ctx.setLineDash(guiones || []);
    ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); ctx.setLineDash([]);
  }
  function rango(vals, incluir) {
    let lo = Math.min(...vals, ...incluir), hi = Math.max(...vals, ...incluir);
    if (hi - lo < 1e-9) { lo -= 1; hi += 1; }
    const m = 0.08 * (hi - lo); return [lo - m, hi + m];
  }

  /* ---------- 1. Canal plano ---------- */
  const K1 = document.getElementById('sim-canal');
  if (K1) {
    const q = s => K1.querySelector(s);
    const ctl = { U: q('#c-U'), P: q('#c-P') }, sal = { U: q('#co-U'), P: q('#co-P') }, lect = q('#c-lectura');
    const dib = MF.lienzo(q('.lienzo'), (ctx, W, H, col) => {
      const U = +ctl.U.value, P = +ctl.P.value;
      const N = 120, eta = [...Array(N + 1).keys()].map(i => i / N);
      const u = eta.map(e => U * e + P * e * (1 - e)), tau = eta.map(e => U + P * (1 - 2 * e));
      const Wl = Math.round(W * 0.6), top = 34, bot = H - 40;
      const Y = e => bot - (bot - top) * e;
      // paredes
      ctx.strokeStyle = col.ink; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(10, bot); ctx.lineTo(W - 10, bot); ctx.stroke();
      ctx.lineWidth = 1; ctx.strokeStyle = col['ink-2'];
      for (let x = 14; x < W - 14; x += 10) { ctx.beginPath(); ctx.moveTo(x, bot + 10); ctx.lineTo(x + 10, bot); ctx.stroke(); }
      ctx.fillStyle = col['ink-2']; ctx.globalAlpha = 0.6; ctx.fillRect(10, top - 8, W - 20, 8); ctx.globalAlpha = 1;
      if (Math.abs(U) > 1e-9) MF.flecha(ctx, Wl / 2 - 30 * Math.sign(U), top - 18, Wl / 2 + 30 * Math.sign(U), top - 18, col.ink, 2, 8);
      ctx.font = fuente; ctx.fillStyle = col.ink; ctx.fillText('U = ' + fmt(U, 2), Wl / 2 + 40, top - 14);
      // perfil
      const [ul, uh] = rango(u, [0, U]);
      const Xu = v => 24 + (Wl - 48) * (v - ul) / (uh - ul);
      ctx.strokeStyle = col.line; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(Xu(0), top); ctx.lineTo(Xu(0), bot); ctx.stroke(); ctx.setLineDash([]);
      for (let k = 1; k < 12; k++) {
        const e = k / 12, v = U * e + P * e * (1 - e);
        if (Math.abs(Xu(v) - Xu(0)) > 3) MF.flecha(ctx, Xu(0), Y(e), Xu(v), Y(e), v >= 0 ? col.acc : col.warn, 1.6, 7);
      }
      curva(ctx, eta.map((e, i) => [Xu(u[i]), Y(e)]), col.acc, 2.2);
      ctx.fillStyle = col['ink-2']; ctx.fillText('u(y)', Xu(uh) - 34, top + 16); ctx.fillText('0', Xu(0) - 4, bot + 24);
      // esfuerzo
      ctx.strokeStyle = col.line; ctx.beginPath(); ctx.moveTo(Wl + 0.5, top); ctx.lineTo(Wl + 0.5, bot); ctx.stroke();
      const [tl, th] = rango(tau, [0]);
      const Xt = v => Wl + 20 + (W - Wl - 40) * (v - tl) / (th - tl);
      ctx.strokeStyle = col.line; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(Xt(0), top); ctx.lineTo(Xt(0), bot); ctx.stroke(); ctx.setLineDash([]);
      curva(ctx, eta.map((e, i) => [Xt(tau[i]), Y(e)]), col.warn, 2.2);
      ctx.fillStyle = col.warn; ctx.fillText('τ_xy · d/μ', Wl + 14, top + 16);
      ctx.fillStyle = col['ink-2']; ctx.fillText('0', Xt(0) - 4, bot + 24);
      if (lect) {
        const qd = U / 2 + P / 6;
        let neg = false, pos = false; u.slice(1, -1).forEach(v => { if (v < -1e-9) neg = true; if (v > 1e-9) pos = true; });
        let s = 'u(η) = ' + fmt(U, 2) + ' η ' + (P < 0 ? '− ' : '+ ') + fmt(Math.abs(P), 2) + ' η(1 − η)';
        s += '\ncaudal q/d = U/2 + P/6 = ' + fmt(qd, 3) + (Math.abs(qd) < 5e-3 ? '  (nulo)' : '');
        s += '\ntracción sobre el piso: ' + fmt(U + P, 3) + ' μ/d';
        s += '\ntracción sobre la placa: ' + fmt(P - U, 3) + ' μ/d';
        s += '\nsuma = 2P = −Gd: ' + fmt(2 * P, 3);
        s += '\n' + (neg && pos ? 'hay contraflujo dentro del canal' : 'sin contraflujo');
        if (Math.abs(P) > 1e-9) { const em = (U + P) / (2 * P); if (em > 0 && em < 1) s += '\nτ = 0 (extremo de u) en η = ' + fmt(em, 3); }
        lect.textContent = s;
      }
    });
    function act() { sal.U.textContent = fmt(+ctl.U.value, 2); sal.P.textContent = fmt(+ctl.P.value, 2); dib.redibujar(); }
    Object.values(ctl).forEach(el => el.addEventListener('input', act));
    K1.querySelectorAll('[data-preset]').forEach(b => b.addEventListener('click', () => {
      const [U, P] = b.dataset.preset.split(',').map(Number); ctl.U.value = U; ctl.P.value = P; act();
    }));
    act();
  }

  /* ---------- 2. Dos capas ---------- */
  const K2 = document.getElementById('sim-capas');
  if (K2) {
    const q = s => K2.querySelector(s);
    const ctl = { m: q('#k-m'), r: q('#k-r'), h: q('#k-h') }, sal = { m: q('#ko-m'), r: q('#ko-r'), h: q('#ko-h') }, lect = q('#k-lectura');
    const dib = MF.lienzo(q('.lienzo'), (ctx, W, H, col) => {
      const m = Math.pow(10, +ctl.m.value), r = +ctl.r.value, h = +ctl.h.value, Ht = 1 + h;
      const u1 = y => (r * h + 1) * y - y * y / 2;
      const u = y => y <= 1 ? u1(y) : u1(1) + (r / m) * (Ht * (y - 1) - (y * y - 1) / 2);
      const tau = y => y <= 1 ? r * h + (1 - y) : r * (Ht - y);
      const solo = y => y * (2 * Ht - y) / 2;
      const N = 300, ys = [...Array(N + 1).keys()].map(i => Ht * i / N);
      const us = ys.map(u), ts = ys.map(tau), ss = ys.map(solo);
      const Wl = Math.round(W * 0.62), top = 24, bot = H - 34;
      const ymax = 3;
      const Y = y => bot - (bot - top) * y / ymax;
      // plano
      ctx.strokeStyle = col.ink; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(10, bot); ctx.lineTo(W - 10, bot); ctx.stroke();
      ctx.lineWidth = 1; ctx.strokeStyle = col['ink-2'];
      for (let x = 14; x < W - 14; x += 10) { ctx.beginPath(); ctx.moveTo(x, bot + 10); ctx.lineTo(x + 10, bot); ctx.stroke(); }
      // capas
      ctx.globalAlpha = 0.13; ctx.fillStyle = col.acc; ctx.fillRect(10, Y(1), W - 20, bot - Y(1));
      ctx.fillStyle = col.eq; ctx.fillRect(10, Y(Ht), W - 20, Y(1) - Y(Ht)); ctx.globalAlpha = 1;
      ctx.strokeStyle = col['ink-2']; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(10, Y(1)); ctx.lineTo(W - 10, Y(1)); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = col.eq; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(10, Y(Ht)); ctx.lineTo(W - 10, Y(Ht)); ctx.stroke();
      const umx = Math.max(...us, ...ss, 0.1);
      const Xu = v => 20 + (Wl - 50) * v / umx;
      curva(ctx, ys.map((y, i) => [Xu(ss[i]), Y(y)]), col['ink-2'], 1.2, [4, 4]);
      for (let k = 1; k < 14; k++) {
        const y = Ht * k / 14; MF.flecha(ctx, Xu(0), Y(y), Xu(u(y)), Y(y), y <= 1 ? col.acc : col.eq, 1.4, 6);
      }
      curva(ctx, ys.filter(y => y <= 1).map(y => [Xu(u(y)), Y(y)]), col.acc, 2.2);
      curva(ctx, ys.filter(y => y >= 1).map(y => [Xu(u(y)), Y(y)]), col.eq, 2.2);
      ctx.font = fuente; ctx.fillStyle = col['ink-2'];
      ctx.fillText('fluido 1', 16, Y(0.5) + 4); if (h > 0.15) ctx.fillText('fluido 2', 16, Y(1 + h / 2) + 4);
      ctx.fillText('u(y)', Wl - 60, top + 12);
      // esfuerzo
      ctx.strokeStyle = col.line; ctx.beginPath(); ctx.moveTo(Wl + 0.5, top); ctx.lineTo(Wl + 0.5, bot); ctx.stroke();
      const tmx = Math.max(...ts, 0.1), Xt = v => Wl + 14 + (W - Wl - 34) * v / tmx;
      curva(ctx, ys.map((y, i) => [Xt(ts[i]), Y(y)]), col.warn, 2.2);
      ctx.fillStyle = col.warn; ctx.fillText('τ_xy', Wl + 14, top + 12);
      if (lect) {
        let qv = 0; for (let i = 0; i < N; i++) qv += (us[i] + us[i + 1]) / 2 * (ys[i + 1] - ys[i]);
        let s = 'μ₂/μ₁ = ' + sci(m, 2) + ',  ρ₂/ρ₁ = ' + fmt(r, 2) + ',  h₂/h₁ = ' + fmt(h, 2);
        s += '\nu en la interfaz: ' + fmt(u(1), 3) + '\nu en la superficie: ' + fmt(u(Ht), 3);
        s += '\ncaudal (volumen): ' + fmt(qv, 3) + '   una sola capa del fluido 1: ' + fmt(Ht * Ht * Ht / 3, 3);
        s += '\nτ en la pared = ρ₁h₁ + ρ₂h₂ = ' + fmt(1 + r * h, 3);
        s += '\nτ en la interfaz = ρ₂h₂ = ' + fmt(r * h, 3);
        s += '\nu′₁/u′₂ en la interfaz = μ₂/μ₁ = ' + sci(m, 2);
        lect.textContent = s;
      }
    });
    function act() { sal.m.textContent = fmt(+ctl.m.value, 2); sal.r.textContent = fmt(+ctl.r.value, 2); sal.h.textContent = fmt(+ctl.h.value, 2); dib.redibujar(); }
    Object.values(ctl).forEach(el => el.addEventListener('input', act));
    act();
  }

  /* ---------- 3. Couette circular ---------- */
  const K3 = document.getElementById('sim-taylor');
  if (K3) {
    const q = s => K3.querySelector(s);
    const ctl = { O1: q('#t-O1'), O2: q('#t-O2'), a: q('#t-a') }, sal = { O1: q('#to-O1'), O2: q('#to-O2'), a: q('#to-a') }, lect = q('#t-lectura');
    const dib = MF.lienzo(q('.lienzo'), (ctx, W, H, col) => {
      const O1 = +ctl.O1.value, O2 = +ctl.O2.value, a = +ctl.a.value, b = 1;
      const A = (O2 * b * b - O1 * a * a) / (b * b - a * a), B = (O1 - O2) * a * a * b * b / (b * b - a * a);
      const u = r => A * r + B / r;
      const ancho = W < 560;
      const Wv = ancho ? W : Math.round(W * 0.45), Hv = ancho ? Math.round(H * 0.48) : H;
      // vista superior
      const R = Math.min(Wv, Hv) * 0.42, cx = Wv / 2, cy = Hv / 2;
      ctx.fillStyle = col.acc; ctx.globalAlpha = 0.1; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 2 * PI); ctx.fill(); ctx.globalAlpha = 1;
      ctx.strokeStyle = col.ink; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 2 * PI); ctx.stroke();
      ctx.fillStyle = col['ink-2']; ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.arc(cx, cy, R * a, 0, 2 * PI); ctx.fill(); ctx.globalAlpha = 1;
      ctx.stroke();
      const umx = Math.max(Math.abs(O1) * a, Math.abs(O2), 1e-6);
      [0.2, 0.5, 0.8].forEach(f => {
        const rr = a + (1 - a) * f;
        for (let k = 0; k < 12; k++) {
          const t = k * PI / 6 + f, x = cx + R * rr * Math.cos(t), y = cy - R * rr * Math.sin(t), L = 0.22 * R * u(rr) / umx;
          if (Math.abs(L) > 1.5) MF.flecha(ctx, x, y, x - L * Math.sin(t), y - L * Math.cos(t), col.acc, 1.5, 6);
        }
      });
      ctx.font = fuente; ctx.fillStyle = col['ink-2']; ctx.fillText('Ω₁ = ' + fmt(O1, 2) + ', Ω₂ = ' + fmt(O2, 2), 8, 16);
      // gráfico
      const gx0 = ancho ? 44 : Wv + 46, gx1 = W - 14, gy0 = ancho ? Hv + 26 : 26, gy1 = H - 30;
      ctx.strokeStyle = col.line; ctx.beginPath(); ctx.moveTo(gx0, gy0); ctx.lineTo(gx0, gy1); ctx.lineTo(gx1, gy1); ctx.stroke();
      const N = 150, rs = [...Array(N + 1).keys()].map(i => a + (1 - a) * i / N);
      const us = rs.map(u), Ar = rs.map(r => A * r), Br = rs.map(r => B / r), ts = rs.map(r => -2 * B / (r * r));
      const tsc = Math.max(...ts.map(Math.abs), 1e-9), usc = Math.max(...us.map(Math.abs), 1e-9);
      const X = r => gx0 + (gx1 - gx0) * (r - a) / (1 - a), Ym = (gy0 + gy1) / 2, Y = v => Ym - (gy1 - gy0) * 0.45 * v;
      ctx.strokeStyle = col.line; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(gx0, Ym); ctx.lineTo(gx1, Ym); ctx.stroke(); ctx.setLineDash([]);
      ctx.save(); ctx.beginPath(); ctx.rect(gx0, gy0, gx1 - gx0, gy1 - gy0); ctx.clip();
      curva(ctx, rs.map((r, i) => [X(r), Y(Ar[i] / usc)]), col['ink-2'], 1.1, [5, 4]);
      curva(ctx, rs.map((r, i) => [X(r), Y(Br[i] / usc)]), col['ink-2'], 1.1, [2, 3]);
      curva(ctx, rs.map((r, i) => [X(r), Y(us[i] / usc)]), col.acc, 2.4);
      if (Math.abs(B) > 1e-9) curva(ctx, rs.map((r, i) => [X(r), Y(ts[i] / tsc)]), col.warn, 2);
      ctx.restore();
      ctx.fillStyle = col['ink-2'];
      ctx.fillText('r = a', X(a) - 2, gy1 + 18); ctx.fillText('b', X(1) - 6, gy1 + 18);
      ctx.fillStyle = col.acc; ctx.fillText('u_θ', gx0 + 6, gy0 + 12); ctx.fillStyle = col.warn; ctx.fillText('τ_rθ (escala propia)', gx0 + 40, gy0 + 12);
      ctx.fillStyle = col['ink-2']; ctx.fillText('Ar  - - -    B/r  · · ·', gx0 + 6, gy1 - 8);
      if (lect) {
        const N1 = -4 * PI * B, P = N1 * (O2 - O1);
        let s = 'A = ' + fmt(A, 3) + ',  B = ' + fmt(B, 3) + '   (μ = 1, b = 1)';
        s += '\nτ_rθ(a) = ' + fmt(-2 * B / (a * a), 3) + ',  τ_rθ(b) = ' + fmt(-2 * B, 3);
        s += '\nr²τ_rθ = −2B = ' + fmt(-2 * B, 3) + ' en todo r';
        s += '\nmomento del fluido sobre el interior: ' + fmt(N1, 3) + ' por unidad de largo';
        s += '\nsobre el exterior: ' + fmt(-N1, 3);
        s += '\npotencia de los motores = disipación: ' + fmt(P, 3);
        if (Math.abs(O1 - O2) < 1e-9) s += '\nrotación rígida: sin esfuerzo';
        else if (O1 * O2 < 0) s += '\nu_θ = 0 en r = ' + fmt(Math.sqrt(-B / A), 3);
        lect.textContent = s;
      }
    });
    function act() { sal.O1.textContent = fmt(+ctl.O1.value, 2); sal.O2.textContent = fmt(+ctl.O2.value, 2); sal.a.textContent = fmt(+ctl.a.value, 2); dib.redibujar(); }
    Object.values(ctl).forEach(el => el.addEventListener('input', act));
    act();
  }

  /* ---------- 4. Capa de Stokes ---------- */
  const K4 = document.getElementById('sim-stokes');
  if (K4) {
    const q = s => K4.querySelector(s);
    const ctl = { fl: q('#s-fl'), f: q('#s-f'), t: q('#s-t') }, sal = { f: q('#so-f'), t: q('#so-t') }, lect = q('#s-lectura'), play = q('#s-play');
    const FL = { agua: { nu: 1.0e-6, rho: 1000 }, aire: { nu: 1.5e-5, rho: 1.2 }, aceite: { nu: 1.0e-4, rho: 900 } };
    const U0 = 0.1;
    let anim = null;
    const dib = MF.lienzo(q('.lienzo'), (ctx, W, H, col) => {
      const p = FL[ctl.fl.value], f = +ctl.f.value, w = 2 * PI * f, ph = +ctl.t.value * PI / 180;
      const de = Math.sqrt(2 * p.nu / w), mu = p.nu * p.rho;
      const ymax = 6 * de, top = 20, bot = H - 50, xl = 60, xr = W - 20, xc = (xl + xr) / 2;
      const Y = y => bot - (bot - top) * y / ymax, X = v => xc + (xr - xl) / 2 * 0.92 * v / U0;
      // placa
      ctx.fillStyle = col['ink-2']; ctx.globalAlpha = 0.6; ctx.fillRect(xl - 10, bot, xr - xl + 20, 10); ctx.globalAlpha = 1;
      const up = U0 * Math.cos(ph);
      if (Math.abs(up) > 1e-4) MF.flecha(ctx, xc, bot + 26, X(up), bot + 26, col.ink, 2.2, 8);
      ctx.font = fuente; ctx.fillStyle = col['ink-2']; ctx.fillText('placa', xl - 8, bot + 30);
      ctx.strokeStyle = col.line; ctx.beginPath(); ctx.moveTo(xc, top); ctx.lineTo(xc, bot); ctx.stroke();
      const N = 240, ys = [...Array(N + 1).keys()].map(i => ymax * i / N);
      curva(ctx, ys.map(y => [X(U0 * Math.exp(-y / de)), Y(y)]), col['ink-2'], 1.1, [4, 4]);
      curva(ctx, ys.map(y => [X(-U0 * Math.exp(-y / de)), Y(y)]), col['ink-2'], 1.1, [4, 4]);
      for (let k = 1; k <= 14; k++) {
        const y = ymax * k / 15 * 0.7, v = U0 * Math.exp(-y / de) * Math.cos(ph - y / de);
        if (Math.abs(X(v) - xc) > 2) MF.flecha(ctx, xc, Y(y), X(v), Y(y), col.acc, 1.3, 6);
      }
      curva(ctx, ys.map(y => [X(U0 * Math.exp(-y / de) * Math.cos(ph - y / de)), Y(y)]), col.acc, 2.4);
      const vd = U0 * Math.exp(-1) * Math.cos(ph - 1);
      ctx.fillStyle = col.warn; ctx.beginPath(); ctx.arc(X(vd), Y(de), 5, 0, 2 * PI); ctx.fill();
      ctx.fillStyle = col['ink-2'];
      for (let k = 0; k <= 6; k++) { ctx.fillText(k ? k + 'δ' : '0', 14, Y(k * de) + 4); }
      ctx.fillText('δ = ' + fmt(de * 1e3, 3) + ' mm', xr - 110, top + 12);
      if (lect) {
        const amp = Math.sqrt(p.rho * mu * w) * U0, tw = -amp * Math.cos(ph + PI / 4);
        let s = 'ω = ' + fmt(w, 2) + ' rad/s,  ν = ' + sci(p.nu, 2) + ' m²/s';
        s += '\nδ = √(2ν/ω) = ' + fmt(de * 1e3, 3) + ' mm';
        s += '\nlongitud de onda 2πδ = ' + fmt(2 * PI * de * 1e3, 3) + ' mm,  velocidad de fase ωδ = ' + sci(w * de, 3) + ' m/s';
        s += '\nplaca: u = ' + fmt(up, 4) + ' m/s;  partícula en y = δ: ' + fmt(vd, 4) + ' m/s';
        s += '\nesfuerzo del fluido sobre la placa: ' + sci(tw, 3) + ' Pa (amplitud ' + sci(amp, 3) + ')';
        s += '\npotencia media μU₀²/(2δ) = ' + sci(mu * U0 * U0 / (2 * de), 3) + ' W/m²';
        lect.textContent = s;
      }
    });
    function act() { sal.f.textContent = fmt(+ctl.f.value, 1); sal.t.textContent = fmt(+ctl.t.value, 0) + '°'; dib.redibujar(); }
    ctl.fl.addEventListener('change', act); ctl.f.addEventListener('input', act); ctl.t.addEventListener('input', act);
    if (play) play.addEventListener('click', () => {
      if (anim) { cancelAnimationFrame(anim); anim = null; play.textContent = 'Reproducir'; return; }
      play.textContent = 'Pausa';
      let t0 = null, ph0 = +ctl.t.value;
      const paso = ahora => {
        if (t0 === null) t0 = ahora;
        const v = (ph0 + (ahora - t0) * 0.12) % 360; // un período cada 3 s
        ctl.t.value = Math.round(v / 2) * 2; act();
        anim = requestAnimationFrame(paso);
      };
      anim = requestAnimationFrame(paso);
    });
    act();
  }
})();
