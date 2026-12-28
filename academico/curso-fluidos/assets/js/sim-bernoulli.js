/* Clase 04 · simulaciones.
   1) #sim-venturi: Venturi horizontal con piezómetros (Bernoulli 1 + continuidad), agua.
   2) #sim-tanque: vaciado de un tanque, Torricelli cuasi estacionario contra Bernoulli no estacionario.
      No estacionario: h U' + ½U²(R²−1) = g h, R = A/a, U = −dh/dt, U(h0) = 0.
      Con h como variable, W = U² cumple dW/dh − (R²−1) W/h = −2g, cuya solución es
      W = 2gh/(R²−2) [1 − (h/h0)^(R²−2)]  (límite R² = 2: W = 2gh ln(h0/h)).
      t(h) = ∫ dh/√W se integra con el cambio h = h0 (1−s²)², que deja el integrando acotado en ambos extremos.
   3) #sim-escape: velocidad de salida de un gas (Bernoulli 4), fórmula incompresible y bloqueo sónico. */
(function () {
  'use strict';
  const MF = window.MF;
  if (!MF || !MF.lienzo) return;
  const fmt = MF.fmt;
  const fuente = '13px "IBM Plex Sans", system-ui, sans-serif';

  function ejes(ctx, x0, y0, x1, y1, col, etX, etY) {
    ctx.strokeStyle = col['ink-2']; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(x0, y1); ctx.lineTo(x0, y0); ctx.lineTo(x1, y0); ctx.stroke();
    ctx.font = fuente; ctx.fillStyle = col['ink-2'];
    ctx.textAlign = 'right'; ctx.fillText(etX, x1, y0 + 30);
    ctx.textAlign = 'left'; ctx.fillText(etY, x0 + 6, y1 - 8);
  }

  /* ---------- 1. Venturi ---------- */
  const V = document.getElementById('sim-venturi');
  if (V) {
    const q = s => V.querySelector(s);
    const ctl = { Q: q('#v-Q'), r: q('#v-r') };
    const sal = { Q: q('#vo-Q'), r: q('#vo-r') };
    const lect = q('#v-lectura');
    const rho = 1000, g = 9.8, D1 = 0.10, p1m = 50e3, patm = 101.3e3, pv = 2.3e3;
    const A1 = Math.PI * D1 * D1 / 4;
    // perfil del diámetro relativo D(x)/D1, x en [0,1]
    const suave = s => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, s)));
    const Drel = (x, r) => {
      if (x < 0.25) return 1;
      if (x < 0.40) return 1 - (1 - r) * suave((x - 0.25) / 0.15);
      if (x < 0.52) return r;
      if (x < 0.82) return r + (1 - r) * suave((x - 0.52) / 0.30);
      return 1;
    };
    const tomas = [0.10, 0.30, 0.36, 0.46, 0.60, 0.70, 0.92];
    const Hmax = 7.5; // m de escala vertical fija, para comparar al mover los deslizadores
    const dib = MF.lienzo(q('.lienzo'), (ctx, W, Hp, col) => {
      const Q = +ctl.Q.value / 1000, r = +ctl.r.value;
      const u1 = Q / A1;
      const u = x => u1 / (Drel(x, r) * Drel(x, r));
      const pm = x => p1m - 0.5 * rho * (u(x) * u(x) - u1 * u1); // manométrica
      const Ht = p1m / (rho * g) + u1 * u1 / (2 * g);           // carga total (manométrica)
      const xL = 30, xR = W - 20, eje = Hp - 55, R0 = Math.min(30, Hp * 0.09);
      const X = x => xL + (xR - xL) * x;
      const top = Hp - 55 - R0;          // borde superior del caño (sección ancha)
      const esc = (top - 30) / Hmax;     // px por metro de columna
      // caño
      const N = 200;
      ctx.beginPath();
      for (let i = 0; i <= N; i++) { const x = i / N; const y = eje - R0 * Drel(x, r); if (i) ctx.lineTo(X(x), y); else ctx.moveTo(X(x), y); }
      for (let i = N; i >= 0; i--) { const x = i / N; ctx.lineTo(X(x), eje + R0 * Drel(x, r)); }
      ctx.closePath(); ctx.fillStyle = col.acc; ctx.globalAlpha = 0.18; ctx.fill(); ctx.globalAlpha = 1;
      ctx.strokeStyle = col.ink; ctx.lineWidth = 2; ctx.stroke();
      // carga total: la columna medida desde el borde de cada toma (el eje del caño es la referencia común: z igual)
      // Para que la línea de carga sea horizontal se miden todas las columnas desde el eje.
      const Yeje = hm => eje - hm * esc;
      ctx.strokeStyle = col.acc; ctx.lineWidth = 1.4; ctx.setLineDash([7, 5]);
      ctx.beginPath(); ctx.moveTo(X(0), Yeje(Ht)); ctx.lineTo(X(1), Yeje(Ht)); ctx.stroke(); ctx.setLineDash([]);
      ctx.font = fuente; ctx.fillStyle = col.acc; ctx.textAlign = 'left';
      ctx.fillText('carga total p/ρg + u²/2g', X(0) + 4, Yeje(Ht) - 6);
      // piezómetros
      let pminAbs = Infinity;
      for (const x of tomas) {
        const hm = pm(x) / (rho * g);
        pminAbs = Math.min(pminAbs, pm(x) + patm);
        const yb = eje - R0 * Drel(x, r);
        const w = 9;
        ctx.strokeStyle = col['ink-2']; ctx.lineWidth = 1.2;
        ctx.strokeRect(X(x) - w / 2, 24, w, yb - 24);
        if (hm > 0) {
          const ytop = Math.max(24, Yeje(hm));
          ctx.fillStyle = col.acc; ctx.globalAlpha = 0.55; ctx.fillRect(X(x) - w / 2 + 1, ytop, w - 2, yb - ytop); ctx.globalAlpha = 1;
          ctx.strokeStyle = col.acc; ctx.beginPath(); ctx.moveTo(X(x) - w, ytop); ctx.lineTo(X(x) + w, ytop); ctx.stroke();
        } else {
          ctx.fillStyle = col.warn; ctx.textAlign = 'center';
          ctx.fillText('p<pₐ', X(x), yb - 8);
        }
      }
      ctx.textAlign = 'left';
      const cav = pminAbs < pv;
      if (cav) { ctx.fillStyle = col.warn; ctx.fillText('cavitación en la garganta: el modelo deja de valer', 8, 16); }
      // flecha del caudal
      if (Q > 0) MF.flecha(ctx, X(0.02), eje, X(0.17), eje, col.ink, 1.6, 8);
      if (lect) {
        const u2 = u(0.46), p2 = pm(0.46);
        lect.textContent = 'u₁ = ' + fmt(u1, 2) + ' m/s,  u₂ = ' + fmt(u2, 2) + ' m/s' +
          '\nΔp = p₁ − p₂ = ' + fmt((p1m - p2) / 1000, 2) + ' kPa' +
          '\np₂ absoluta = ' + fmt((p2 + patm) / 1000, 1) + ' kPa' +
          '\ncarga total = ' + fmt(Ht, 2) + ' m (constante)' +
          (cav ? '\np₂ < p_v = 2,3 kPa: el agua hierve en la garganta (cavitación). Bernoulli para un líquido ya no describe el flujo.' : '');
      }
    });
    function act() { sal.Q.textContent = fmt(+ctl.Q.value, 1); sal.r.textContent = fmt(+ctl.r.value, 2); dib.redibujar(); }
    Object.values(ctl).forEach(e => e.addEventListener('input', act));
    act();
  }

  /* ---------- 2. Vaciado de un tanque ---------- */
  const K = document.getElementById('sim-tanque');
  if (K) {
    const q = s => K.querySelector(s);
    const ctl = { h: q('#k-h'), r: q('#k-r'), t: q('#k-t') };
    const sal = { h: q('#ko-h'), r: q('#ko-r'), t: q('#ko-t') };
    const lect = q('#k-lectura');
    const g = 9.8;
    const aA = s => 1e-3 * Math.pow(900, +s); // 1e-3 ... 0.9, logarítmico
    // curva no estacionaria: devuelve arreglos t[], h[] (h decreciente) y el tiempo total
    function noEst(h0, R2) {
      const e = R2 - 2;
      const Wf = h => {
        if (h <= 0) return 0;
        if (Math.abs(e) < 1e-9) return 2 * g * h * Math.log(h0 / h);
        return 2 * g * h / e * (1 - Math.pow(h / h0, e));
      };
      const N = 3000, ts = [0], hs = [h0];
      let t = 0;
      for (let i = 0; i < N; i++) {
        const sm = (i + 0.5) / N; // punto medio
        const hm = h0 * Math.pow(1 - sm * sm, 2);
        const dhds = 4 * h0 * sm * (1 - sm * sm); // |dh/ds|
        const W = Wf(hm);
        t += W > 0 ? dhds / Math.sqrt(W) / N : 0;
        const s1 = (i + 1) / N;
        ts.push(t); hs.push(h0 * Math.pow(1 - s1 * s1, 2));
      }
      return { ts, hs, Tt: t };
    }
    const interp = (ts, hs, t) => {
      if (t <= 0) return hs[0];
      if (t >= ts[ts.length - 1]) return 0;
      let lo = 0, hi = ts.length - 1;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (ts[m] <= t) lo = m; else hi = m; }
      const f = (t - ts[lo]) / (ts[hi] - ts[lo] || 1);
      return hs[lo] + f * (hs[hi] - hs[lo]);
    };
    const dib = MF.lienzo(q('.lienzo'), (ctx, W, Hp, col) => {
      const h0 = +ctl.h.value, ra = aA(ctl.r.value), R2 = 1 / (ra * ra);
      const T = Math.sqrt(2 * h0 * (R2 - 1) / g);
      const ne = noEst(h0, R2);
      const tmaxN = Math.max(1, ne.Tt / T) * 1.05;
      const x0 = 46, y0 = Hp - 40, x1 = W - 16, y1 = 30;
      const X = tn => x0 + (x1 - x0) * tn / tmaxN, Y = hn => y0 - (y0 - y1) * hn;
      ejes(ctx, x0, y0, x1, y1, col, 't / T', 'h / h₀');
      ctx.font = fuente; ctx.fillStyle = col['ink-2']; ctx.textAlign = 'center';
      for (let k = 0; k <= Math.floor(tmaxN * 4); k++) { const v = k / 4; ctx.fillText(fmt(v, 2), X(v), y0 + 16); }
      ctx.textAlign = 'right'; [0, 0.5, 1].forEach(v => ctx.fillText(fmt(v, 1), x0 - 6, Y(v) + 4));
      ctx.textAlign = 'left';
      // cuasi estacionaria
      ctx.strokeStyle = col.acc; ctx.lineWidth = 2.4; ctx.beginPath();
      for (let i = 0; i <= 200; i++) { const tn = i / 200; const p = [X(tn), Y((1 - tn) * (1 - tn))]; if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }
      ctx.stroke();
      // no estacionaria
      ctx.strokeStyle = col.warn; ctx.lineWidth = 2; ctx.setLineDash([6, 3]); ctx.beginPath();
      for (let i = 0; i < ne.ts.length; i += 5) { const p = [X(ne.ts[i] / T), Y(ne.hs[i] / h0)]; if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }
      ctx.lineTo(X(ne.Tt / T), Y(0)); ctx.stroke(); ctx.setLineDash([]);
      // instante
      const tn = +ctl.t.value, ts = tn * T;
      const hq = h0 * (1 - tn) * (1 - tn), hn = interp(ne.ts, ne.hs, ts);
      ctx.strokeStyle = col.line; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X(tn), y0); ctx.lineTo(X(tn), y1); ctx.stroke();
      ctx.fillStyle = col.acc; ctx.beginPath(); ctx.arc(X(tn), Y(hq / h0), 4.5, 0, 2 * Math.PI); ctx.fill();
      ctx.fillStyle = col.warn; ctx.beginPath(); ctx.arc(X(tn), Y(hn / h0), 4.5, 0, 2 * Math.PI); ctx.fill();
      ctx.fillStyle = col.acc; ctx.fillText('cuasi estacionario', x1 - 150, y1 + 12);
      ctx.fillStyle = col.warn; ctx.fillText('no estacionario', x1 - 150, y1 + 30);
      if (lect) {
        const tf = v => v >= 100 ? fmt(v, 0) : v >= 1 ? fmt(v, 2) : fmt(v, 3);
        lect.textContent = 'a/A = ' + (ra < 0.01 ? ra.toExponential(2).replace('.', ',') : fmt(ra, 3)) +
          '\nT (cuasi estacionario) = ' + tf(T) + ' s' +
          '\nvaciado no estacionario = ' + tf(ne.Tt) + ' s (' + fmt(ne.Tt / T, 3) + ' T)' +
          '\nen t = ' + tf(ts) + ' s:  h_cuasi = ' + fmt(hq, 3) + ' m,  h_no est = ' + fmt(hn, 3) + ' m' +
          '\ndiferencia = ' + fmt(Math.abs(hn - hq) * 100, 1) + ' cm (' + fmt(Math.abs(hn - hq) / h0 * 100, 1) + ' % de h₀)';
      }
    });
    function act() {
      sal.h.textContent = fmt(+ctl.h.value, 1);
      const ra = aA(ctl.r.value);
      sal.r.textContent = ra < 0.01 ? ra.toExponential(1).replace('.', ',') : fmt(ra, 3);
      sal.t.textContent = fmt(+ctl.t.value, 3);
      dib.redibujar();
    }
    Object.values(ctl).forEach(e => e.addEventListener('input', act));
    act();
  }

  /* ---------- 3. Gas que escapa ---------- */
  const E = document.getElementById('sim-escape');
  if (E) {
    const q = s => E.querySelector(s);
    const ctl = { T: q('#e-T'), g: q('#e-g'), x: q('#e-x') };
    const sal = { T: q('#eo-T'), g: q('#eo-g'), x: q('#eo-x') };
    const lect = q('#e-lectura');
    const Rg = 287;
    const dib = MF.lienzo(q('.lienzo'), (ctx, W, Hp, col) => {
      const T = +ctl.T.value, ga = +ctl.g.value, xs = +ctl.x.value;
      const m = (ga - 1) / ga;
      const vB = x => Math.sqrt(2 * ga / (ga - 1) * Rg * T * (1 - Math.pow(x, m)));
      const vI = x => Math.sqrt(2 * Rg * T * (1 - x));
      const xc = Math.pow(2 / (ga + 1), ga / (ga - 1));
      const cst = Math.sqrt(2 * ga * Rg * T / (ga + 1));
      const vR = x => x < xc ? cst : vB(x);
      const vmax = Math.max(vB(0), vI(0)) * 1.05;
      const x0 = 56, y0 = Hp - 40, x1 = W - 16, y1 = 30;
      const X = x => x0 + (x1 - x0) * x, Y = v => y0 - (y0 - y1) * v / vmax;
      ejes(ctx, x0, y0, x1, y1, col, 'p_afuera / p', 'v (m/s)');
      ctx.font = fuente; ctx.fillStyle = col['ink-2']; ctx.textAlign = 'center';
      [0, 0.25, 0.5, 0.75, 1].forEach(v => ctx.fillText(fmt(v, 2), X(v), y0 + 16));
      ctx.textAlign = 'right';
      const paso = vmax > 1200 ? 400 : 200;
      for (let v = 0; v < vmax; v += paso) ctx.fillText(String(v), x0 - 6, Y(v) + 4);
      ctx.textAlign = 'left';
      const curva = (f, c, w, dash) => {
        ctx.strokeStyle = c; ctx.lineWidth = w; ctx.setLineDash(dash || []); ctx.beginPath();
        for (let i = 0; i <= 300; i++) { const x = i / 300; const p = [X(x), Y(f(x))]; if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }
        ctx.stroke(); ctx.setLineDash([]);
      };
      // zona bloqueada
      ctx.fillStyle = col.warn; ctx.globalAlpha = 0.08; ctx.fillRect(X(0), y1, X(xc) - X(0), y0 - y1); ctx.globalAlpha = 1;
      curva(vI, col['ink-2'], 1.4, [6, 4]);
      curva(vB, col.acc, 2.2);
      curva(vR, col.warn, 2, [3, 3]);
      ctx.strokeStyle = col.line; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X(xs), y0); ctx.lineTo(X(xs), y1); ctx.stroke();
      [[vB, col.acc], [vI, col['ink-2']], [vR, col.warn]].forEach(([f, c]) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(X(xs), Y(f(xs)), 4, 0, 2 * Math.PI); ctx.fill(); });
      ctx.fillStyle = col.warn; ctx.fillText('zona de bloqueo sónico', X(0) + 6, y0 - 10);
      if (lect) {
        const bloq = xs < xc;
        const xe = bloq ? xc : xs;
        const Te = T * Math.pow(xe, m), ve = vB(xe), Ma = ve / Math.sqrt(ga * Rg * Te);
        lect.textContent = 'Bernoulli 4: v = ' + fmt(vB(xs), 1) + ' m/s' +
          '\nincompresible: v = ' + fmt(vI(xs), 1) + ' m/s' +
          '\ncociente crítico (2/(γ+1))^(γ/(γ−1)) = ' + fmt(xc, 4) +
          (bloq
            ? '\nFLUJO BLOQUEADO: la salida queda a Mach 1, v = c* = ' + fmt(cst, 1) + ' m/s; el chorro termina de expandirse afuera.'
            : '\nsalida subsónica: T_salida = ' + fmt(Te, 0) + ' K, Mach = ' + fmt(Ma, 3));
      }
    });
    function act() { sal.T.textContent = fmt(+ctl.T.value, 0); sal.g.textContent = fmt(+ctl.g.value, 2); sal.x.textContent = fmt(+ctl.x.value, 3); dib.redibujar(); }
    Object.values(ctl).forEach(e => e.addEventListener('input', act));
    act();
  }
})();
