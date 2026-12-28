/* Clase 01 · simulaciones.
   1) #sim-lineas: trayectorias, líneas de corriente y líneas de traza en flujos planos (integración RK4 del campo dado).
   2) #sim-elemento: deformación de un elemento material en un flujo lineal u = A x, con x(t) = exp(A t) x0. */
(function () {
  'use strict';
  const MF = window.MF;
  if (!MF || !MF.lienzo) return;

  /* ---------- utilidades ---------- */
  function rk4(f, x, y, t, h) {
    const k1 = f(x, y, t);
    const k2 = f(x + h / 2 * k1[0], y + h / 2 * k1[1], t + h / 2);
    const k3 = f(x + h / 2 * k2[0], y + h / 2 * k2[1], t + h / 2);
    const k4 = f(x + h * k3[0], y + h * k3[1], t + h);
    return [x + h / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]), y + h / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1])];
  }

  /* ---------- 1. Líneas ---------- */
  const L = document.getElementById('sim-lineas');
  if (L) {
    const q = s => L.querySelector(s);
    const ctl = { flujo: q('#l-flujo'), t: q('#l-t'), a: q('#l-a'), w: q('#l-w') };
    const sal = { t: q('#lo-t'), a: q('#lo-a'), w: q('#lo-w') };
    const ver = { tr: q('#l-ver-tr'), co: q('#l-ver-co'), tz: q('#l-ver-tz') };
    const lect = q('#l-lectura');
    const play = q('#l-play');
    // Flujos adimensionales (U = 1). Dominio x∈[-0.5, 6.5], y centrado en la fuente de tinta.
    const flujos = {
      bandera: { nombre: 'u = (U, V cos ωt)', f: (p) => (x, y, t) => [1, p.a * Math.cos(p.w * t)], xr: [0, 0], dom: [-0.5, 6.5], est: false,
        exp: 'Corriente: rectas de pendiente (V/U) cos ωt. Trayectoria: y = (V/ω) sen(ωx/U). Traza: y = (V/ω)[sen ωt − sen ω(t − x/U)].' },
      pugliese: { nombre: 'u = U (1, t/τ)', f: (p) => (x, y, t) => [1, t / p.w], xr: [0, 0], dom: [-0.5, 6.5], est: false, abajo: true,
        exp: 'Corriente: rectas de pendiente t/τ. Trayectoria: parábola hacia arriba y = x²/(2Uτ). Traza: parábola hacia abajo, con máximo en la partícula soltada en t′ = 0.' },
      espiral: { nombre: 'fuente + vórtice (estacionario)', f: (p) => (x, y, t) => { const r2 = x * x + y * y + 1e-6; return [(0.6 * x - p.a * y) / r2, (0.6 * y + p.a * x) / r2]; }, xr: [0.6, 0], dom: [-3.5, 3.5], est: true,
        exp: 'Flujo estacionario: las tres familias de curvas coinciden (espirales logarítmicas).' }
    };
    function params() { return { t: +ctl.t.value, a: +ctl.a.value, w: +ctl.w.value }; }
    function integrar(f, x, y, t0, t1, n) {
      const pts = [[x, y]]; const h = (t1 - t0) / n;
      let t = t0;
      for (let i = 0; i < n; i++) { [x, y] = rk4(f, x, y, t, h); t += h; pts.push([x, y]); }
      return pts;
    }
    function lineaCorriente(f, x, y, t, sentido, n, ds) {
      const g = (xx, yy) => { const v = f(xx, yy, t); const m = Math.hypot(v[0], v[1]) || 1; return [sentido * v[0] / m, sentido * v[1] / m]; };
      const pts = [[x, y]];
      for (let i = 0; i < n; i++) { [x, y] = rk4((a, b) => g(a, b), x, y, 0, ds); pts.push([x, y]); if (Math.abs(x) > 50 || Math.abs(y) > 50) break; }
      return pts;
    }
    let anim = null;
    const dib = MF.lienzo(q('.lienzo'), (ctx, W, H, col) => {
      const F = flujos[ctl.flujo.value], p = params(), f = F.f(p);
      const [x0d, x1d] = F.dom; const esc = W / (x1d - x0d); const ymid = F.abajo ? H / (2 * esc) - 0.6 : 0;
      const X = x => (x - x0d) * esc, Y = y => H / 2 - (y - ymid) * esc;
      const traza = (pts, color, ancho, guion) => {
        ctx.strokeStyle = color; ctx.lineWidth = ancho; ctx.setLineDash(guion || []); ctx.beginPath();
        pts.forEach((q2, i) => { const px = X(q2[0]), py = Y(q2[1]); if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }); ctx.stroke(); ctx.setLineDash([]);
      };
      // ejes
      ctx.strokeStyle = col.line; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, Y(0)); ctx.lineTo(W, Y(0)); ctx.moveTo(X(0), 0); ctx.lineTo(X(0), H); ctx.stroke();
      // flechas del campo en el instante t
      const nx = 13, ny = Math.max(5, Math.round(nx * H / W));
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        const x = x0d + (i + 0.5) * (x1d - x0d) / nx, y = ymid + ((j + 0.5) / ny - 0.5) * H / esc;
        const v = f(x, y, p.t), m = Math.hypot(v[0], v[1]); if (!m) continue;
        const lg = Math.min(0.32, 0.18 * m) / m;
        MF.flecha(ctx, X(x), Y(y), X(x + lg * v[0]), Y(y + lg * v[1]), col.line, 1, 5);
      }
      // líneas de corriente en el instante t
      if (ver.co.checked) {
        const semillas = F.est ? [[0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6], [0.42, 0.42], [-0.42, -0.42]] : [-3, -2, -1, 0, 1, 2, 3, 4, 5].map(yy => [x0d + 0.3, ymid + yy * 0.9]).concat([[F.xr[0], F.xr[1]]]);
        semillas.forEach(s => {
          traza(lineaCorriente(f, s[0], s[1], p.t, 1, 400, 0.03), col.acc, 1.2, [6, 4]);
          if (!F.est) traza(lineaCorriente(f, s[0], s[1], p.t, -1, 60, 0.03), col.acc, 1.2, [6, 4]);
        });
      }
      // línea de traza: partículas soltadas desde xR en t′ ∈ [0, t]
      let tz = null;
      if (ver.tz.checked && p.t > 0) {
        const N = 140; tz = [];
        for (let i = 0; i <= N; i++) {
          const tp = p.t * i / N; const n = Math.max(2, Math.round(160 * (p.t - tp) / p.t));
          const r = integrar(f, F.xr[0], F.xr[1], tp, p.t, n); tz.push(r[r.length - 1]);
        }
        traza(tz, col.warn, 4.5);
      }
      // trayectoria de la partícula que pasa por la fuente de tinta en t = 0
      let pos = null;
      if (ver.tr.checked && p.t > 0) {
        const pts = integrar(f, F.xr[0], F.xr[1], 0, p.t, 300);
        traza(pts, col.eq, 2);
        pos = pts[pts.length - 1];
        ctx.fillStyle = col.eq; ctx.beginPath(); ctx.arc(X(pos[0]), Y(pos[1]), 5, 0, 2 * Math.PI); ctx.fill();
      }
      // fuente de tinta
      ctx.fillStyle = col.ink; ctx.beginPath(); ctx.arc(X(F.xr[0]), Y(F.xr[1]), 4, 0, 2 * Math.PI); ctx.fill();
      ctx.font = '13px "IBM Plex Sans", system-ui, sans-serif'; ctx.fillStyle = col['ink-2'];
      ctx.fillText('azul: trayectoria · naranja: traza · cian: corriente', 10, H - 10);
      if (lect) {
        lect.textContent = F.nombre + '\n' + 't = ' + MF.fmt(p.t, 2) + (F.est ? '' : '   (U = 1)') +
          (pos ? '\npartícula soltada en t = 0: (' + MF.fmt(pos[0], 2) + '; ' + MF.fmt(pos[1], 2) + ')' : '') +
          (tz ? '\nextremo de la traza (t′ = 0): (' + MF.fmt(tz[0][0], 2) + '; ' + MF.fmt(tz[0][1], 2) + ')' : '') +
          '\n' + F.exp;
      }
    });
    function etiquetas() {
      const F = flujos[ctl.flujo.value];
      q('#l-a-nombre').textContent = ctl.flujo.value === 'espiral' ? 'giro Γ/2π' : ctl.flujo.value === 'pugliese' ? '(sin uso)' : 'V/U';
      q('#l-w-nombre').textContent = ctl.flujo.value === 'pugliese' ? 'τ' : ctl.flujo.value === 'espiral' ? '(sin uso)' : 'ω';
      ctl.a.disabled = ctl.flujo.value === 'pugliese'; ctl.w.disabled = ctl.flujo.value === 'espiral';
      void F;
    }
    function actualizar() {
      sal.t.textContent = MF.fmt(+ctl.t.value, 2); sal.a.textContent = MF.fmt(+ctl.a.value, 2); sal.w.textContent = MF.fmt(+ctl.w.value, 2);
      etiquetas(); dib.redibujar();
    }
    Object.values(ctl).concat(Object.values(ver)).forEach(e => e.addEventListener('input', actualizar));
    ctl.flujo.addEventListener('change', actualizar);
    const reducir = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    play.addEventListener('click', () => {
      if (anim) { cancelAnimationFrame(anim); anim = null; play.textContent = 'Reproducir'; return; }
      if (reducir) { ctl.t.value = ctl.t.max; actualizar(); return; }
      if (+ctl.t.value >= +ctl.t.max) ctl.t.value = 0;
      play.textContent = 'Pausa';
      let ant = null;
      const paso = ts => {
        if (ant !== null) { ctl.t.value = Math.min(+ctl.t.max, +ctl.t.value + (ts - ant) / 1000 * 0.8); actualizar(); }
        ant = ts;
        if (+ctl.t.value < +ctl.t.max) anim = requestAnimationFrame(paso); else { anim = null; play.textContent = 'Reproducir'; }
      };
      anim = requestAnimationFrame(paso);
    });
    actualizar();
  }

  /* ---------- 2. Elemento material en un flujo lineal ---------- */
  const E = document.getElementById('sim-elemento');
  if (E) {
    const q = s => E.querySelector(s);
    const ctl = { th: q('#e-th'), d: q('#e-d'), s: q('#e-s'), w: q('#e-w'), t: q('#e-t') };
    const sal = { th: q('#eo-th'), d: q('#eo-d'), s: q('#eo-s'), w: q('#eo-w'), t: q('#eo-t') };
    const lect = q('#e-lectura');
    const v = () => ({ th: +ctl.th.value, d: +ctl.d.value, s: +ctl.s.value, w: +ctl.w.value, t: +ctl.t.value });
    // A_ij = ∂_j u_i = S_ij + Ω_ij, con S = [[θ/2+d, s],[s, θ/2−d]] y Ω_12 = −ω/2
    const matA = p => [[p.th / 2 + p.d, p.s - p.w / 2], [p.s + p.w / 2, p.th / 2 - p.d]];
    function expm(A, t) {
      let M = [[A[0][0] * t, A[0][1] * t], [A[1][0] * t, A[1][1] * t]];
      const nrm = Math.abs(M[0][0]) + Math.abs(M[0][1]) + Math.abs(M[1][0]) + Math.abs(M[1][1]);
      let k = 0; while (nrm / Math.pow(2, k) > 0.5) k++;
      M = M.map(r => r.map(x => x / Math.pow(2, k)));
      let R = [[1, 0], [0, 1]], T = [[1, 0], [0, 1]];
      for (let n = 1; n < 18; n++) { T = mul(T, M).map(r => r.map(x => x / n)); R = [[R[0][0] + T[0][0], R[0][1] + T[0][1]], [R[1][0] + T[1][0], R[1][1] + T[1][1]]]; }
      for (let i = 0; i < k; i++) R = mul(R, R);
      return R;
    }
    function mul(P, Q) { return [[P[0][0] * Q[0][0] + P[0][1] * Q[1][0], P[0][0] * Q[0][1] + P[0][1] * Q[1][1]], [P[1][0] * Q[0][0] + P[1][1] * Q[1][0], P[1][0] * Q[0][1] + P[1][1] * Q[1][1]]]; }
    const dib = MF.lienzo(q('.lienzo'), (ctx, W, H, col) => {
      const p = v(), A = matA(p), M = expm(A, p.t);
      const esc = Math.min(W, H) / 7, cx = W / 2, cy = H / 2;
      const X = x => cx + x * esc, Y = y => cy - y * esc;
      const map = (x, y) => [M[0][0] * x + M[0][1] * y, M[1][0] * x + M[1][1] * y];
      ctx.strokeStyle = col.line; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(W, cy); ctx.moveTo(cx, 0); ctx.lineTo(cx, H); ctx.stroke();
      // campo de velocidades
      for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
        const x = i * 0.9, y = j * 0.9; const u = [A[0][0] * x + A[0][1] * y, A[1][0] * x + A[1][1] * y];
        MF.flecha(ctx, X(x), Y(y), X(x + 0.25 * u[0]), Y(y + 0.25 * u[1]), col.line, 1, 5);
      }
      // cuadrado inicial
      const cuad = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      ctx.setLineDash([5, 4]); ctx.strokeStyle = col['ink-2']; ctx.lineWidth = 1.2; ctx.beginPath();
      cuad.forEach((c, i) => { if (i) ctx.lineTo(X(c[0]), Y(c[1])); else ctx.moveTo(X(c[0]), Y(c[1])); }); ctx.closePath(); ctx.stroke(); ctx.setLineDash([]);
      // elemento deformado (lados discretizados: el mapa es lineal, así que basta con los vértices)
      const def = cuad.map(c => map(c[0], c[1]));
      ctx.fillStyle = col['acc-soft'] || 'rgba(0,212,255,.15)'; ctx.strokeStyle = col.acc; ctx.lineWidth = 2; ctx.beginPath();
      def.forEach((c, i) => { if (i) ctx.lineTo(X(c[0]), Y(c[1])); else ctx.moveTo(X(c[0]), Y(c[1])); }); ctx.closePath(); ctx.globalAlpha = .35; ctx.fill(); ctx.globalAlpha = 1; ctx.stroke();
      // dos segmentos materiales inicialmente perpendiculares
      const e1 = map(1, 0), e2 = map(0, 1);
      MF.flecha(ctx, X(0), Y(0), X(e1[0]), Y(e1[1]), col.eq, 2.2, 9);
      MF.flecha(ctx, X(0), Y(0), X(e2[0]), Y(e2[1]), col.warn, 2.2, 9);
      ctx.font = '13px "IBM Plex Sans", system-ui, sans-serif'; ctx.fillStyle = col['ink-2'];
      ctx.fillText('a trazos: t = 0 · relleno: instante t · flechas: segmentos materiales', 10, H - 10);
      // lectura
      const J = M[0][0] * M[1][1] - M[0][1] * M[1][0];
      const ang = Math.acos(Math.max(-1, Math.min(1, (e1[0] * e2[0] + e1[1] * e2[1]) / Math.hypot(...e1) / Math.hypot(...e2)))) * 180 / Math.PI;
      const rot = Math.atan2(e1[1], e1[0]) * 180 / Math.PI;
      const f = MF.fmt;
      lect.textContent =
        'A = ∂ⱼuᵢ = [' + f(A[0][0], 2) + '  ' + f(A[0][1], 2) + ']\n' +
        '           [' + f(A[1][0], 2) + '  ' + f(A[1][1], 2) + ']\n' +
        '∇·u = ' + f(p.th, 2) + '   ω = ' + f(p.w, 2) + '\n' +
        'S = [' + f(p.th / 2 + p.d, 2) + '  ' + f(p.s, 2) + ' ; ' + f(p.s, 2) + '  ' + f(p.th / 2 - p.d, 2) + ']\n' +
        'área(t)/área(0) = det e^{At} = ' + f(J, 3) + '\n' +
        '  e^{(∇·u) t} = ' + f(Math.exp(p.th * p.t), 3) + '\n' +
        'ángulo entre los segmentos: ' + f(ang, 1) + '°\n' +
        'giro del segmento azul: ' + f(rot, 1) + '°';
    });
    function actualizar() {
      Object.keys(sal).forEach(k => { sal[k].textContent = MF.fmt(+ctl[k].value, 2); });
      dib.redibujar();
    }
    Object.values(ctl).forEach(e => e.addEventListener('input', actualizar));
    E.querySelectorAll('[data-preset]').forEach(b => b.addEventListener('click', () => {
      const pr = b.dataset.preset.split(',').map(Number);
      ['th', 'd', 's', 'w'].forEach((k, i) => { ctl[k].value = pr[i]; });
      ctl.t.value = pr[4] != null ? pr[4] : 1; actualizar();
    }));
    actualizar();
  }
})();
