/* Clase 00 · simulaciones.
   1) #sim-cauchy: tensor de esfuerzos 2D simétrico. Vector tracción t_i = σ_ij n_j sobre una circunferencia de normales
      y transformación de componentes σ'_ij = a_ip a_jq σ_pq al girar los ejes un ángulo θ.
   2) #sim-levi: tabla de ε_ijk y verificación término a término de ε_ijk ε_imn = δ_jm δ_kn − δ_jn δ_km. */
(function () {
  'use strict';
  const MF = window.MF;

  /* ---------- 1. Cauchy y rotación de ejes ---------- */
  const raiz = document.getElementById('sim-cauchy');
  if (raiz && MF && MF.lienzo) {
    const q = s => raiz.querySelector(s);
    const ent = { s11: q('#c-s11'), s22: q('#c-s22'), s12: q('#c-s12'), th: q('#c-th') };
    const sal = { s11: q('#o-s11'), s22: q('#o-s22'), s12: q('#o-s12'), th: q('#o-th') };
    const lect = q('#c-lectura');
    const val = () => ({ s11: +ent.s11.value, s22: +ent.s22.value, s12: +ent.s12.value, th: +ent.th.value * Math.PI / 180 });

    function calc(v) {
      const c = Math.cos(v.th), s = Math.sin(v.th);
      const S = [[v.s11, v.s12], [v.s12, v.s22]];
      const a = [[c, s], [-s, c]]; // a_ij = e'_i · e_j
      const P = [[0, 0], [0, 0]];
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { let t = 0; for (let p = 0; p < 2; p++) for (let r = 0; r < 2; r++) t += a[i][p] * a[j][r] * S[p][r]; P[i][j] = t; }
      const tr = v.s11 + v.s22, det = v.s11 * v.s22 - v.s12 * v.s12;
      const rad = Math.sqrt(Math.max(0, tr * tr / 4 - det));
      const l1 = tr / 2 + rad, l2 = tr / 2 - rad;
      const fi = 0.5 * Math.atan2(2 * v.s12, v.s11 - v.s22); // dirección principal de l1
      return { S, P, tr, det, l1, l2, fi, c, s };
    }

    const dib = MF.lienzo(q('.lienzo'), (ctx, W, H, col) => {
      const v = val(), r = calc(v);
      const cx = W / 2, cy = H / 2, R = Math.min(W, H) * 0.27;
      const esc = R * 0.75 / Math.max(1, Math.abs(r.l1), Math.abs(r.l2));
      const X = x => cx + x, Y = y => cy - y; // eje y hacia arriba
      ctx.font = '13px "IBM Plex Sans", system-ui, sans-serif';
      // ejes originales
      ctx.strokeStyle = col['ink-2']; ctx.lineWidth = 1; ctx.setLineDash([]);
      MF.flecha(ctx, X(-R * 1.75), Y(0), X(R * 1.75), Y(0), col['ink-2'], 1, 8);
      MF.flecha(ctx, X(0), Y(-R * 1.75), X(0), Y(R * 1.75), col['ink-2'], 1, 8);
      ctx.fillStyle = col['ink-2']; ctx.fillText('x₁', X(R * 1.75) - 18, Y(0) + 18); ctx.fillText('x₂', X(0) + 8, Y(R * 1.75) + 12);
      // direcciones principales
      ctx.setLineDash([5, 5]); ctx.strokeStyle = col.pr; ctx.lineWidth = 1.2;
      [r.fi, r.fi + Math.PI / 2].forEach(f => { ctx.beginPath(); ctx.moveTo(X(-R * 1.55 * Math.cos(f)), Y(-R * 1.55 * Math.sin(f))); ctx.lineTo(X(R * 1.55 * Math.cos(f)), Y(R * 1.55 * Math.sin(f))); ctx.stroke(); });
      ctx.setLineDash([]);
      // circunferencia de normales
      ctx.strokeStyle = col.line; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 2 * Math.PI); ctx.stroke();
      // tracciones sobre 24 normales
      for (let k = 0; k < 24; k++) {
        const f = k * Math.PI / 12, n = [Math.cos(f), Math.sin(f)];
        const t = [v.s11 * n[0] + v.s12 * n[1], v.s12 * n[0] + v.s22 * n[1]];
        const tn = t[0] * n[0] + t[1] * n[1];
        const x0 = R * n[0], y0 = R * n[1];
        MF.flecha(ctx, X(x0), Y(y0), X(x0 + esc * t[0]), Y(y0 + esc * t[1]), tn >= 0 ? col.acc : col.warn, 1.3, 7);
      }
      // ejes rotados y tracción sobre la cara de normal e'_1
      const e1 = [r.c, r.s], e2 = [-r.s, r.c];
      MF.flecha(ctx, X(0), Y(0), X(R * 1.45 * e1[0]), Y(R * 1.45 * e1[1]), col.eq, 2, 10);
      MF.flecha(ctx, X(0), Y(0), X(R * 1.45 * e2[0]), Y(R * 1.45 * e2[1]), col.eq, 2, 10);
      ctx.fillStyle = col.eq; ctx.fillText("x₁'", X(R * 1.55 * e1[0]) - 6, Y(R * 1.55 * e1[1]) + 4); ctx.fillText("x₂'", X(R * 1.55 * e2[0]) - 6, Y(R * 1.55 * e2[1]) + 4);
      const t1 = [v.s11 * e1[0] + v.s12 * e1[1], v.s12 * e1[0] + v.s22 * e1[1]];
      const P0 = [R * e1[0], R * e1[1]];
      // componentes normal (σ'11) y tangencial (σ'21)
      ctx.setLineDash([4, 4]);
      MF.flecha(ctx, X(P0[0]), Y(P0[1]), X(P0[0] + esc * r.P[0][0] * e1[0]), Y(P0[1] + esc * r.P[0][0] * e1[1]), col.ink, 1.4, 7);
      MF.flecha(ctx, X(P0[0]), Y(P0[1]), X(P0[0] + esc * r.P[1][0] * e2[0]), Y(P0[1] + esc * r.P[1][0] * e2[1]), col.ink, 1.4, 7);
      ctx.setLineDash([]);
      MF.flecha(ctx, X(P0[0]), Y(P0[1]), X(P0[0] + esc * t1[0]), Y(P0[1] + esc * t1[1]), col.ink, 2.6, 11);
      ctx.fillStyle = col.ink; ctx.fillText('t(e′₁)', X(P0[0] + esc * t1[0]) + 6, Y(P0[1] + esc * t1[1]) - 6);
      // leyenda
      ctx.fillStyle = col['ink-2'];
      ctx.fillText('cian: tracción (t·n > 0)   naranja: compresión', 12, H - 30);
      ctx.fillText('violeta: direcciones principales   gruesa: t(e′₁)', 12, H - 12);
    });

    function actualizar() {
      const v = val(), r = calc(v), f = MF.fmt;
      sal.s11.textContent = f(v.s11, 1); sal.s22.textContent = f(v.s22, 1); sal.s12.textContent = f(v.s12, 1); sal.th.textContent = ent.th.value + '°';
      const ang = ((r.fi * 180 / Math.PI) % 180 + 180) % 180;
      lect.textContent =
        'σ (ejes x₁,x₂) [kPa]\n' +
        '  [' + f(r.S[0][0], 3) + '  ' + f(r.S[0][1], 3) + ']\n' +
        '  [' + f(r.S[1][0], 3) + '  ' + f(r.S[1][1], 3) + ']\n' +
        "σ' (ejes girados θ = " + ent.th.value + '°)\n' +
        '  [' + f(r.P[0][0], 3) + '  ' + f(r.P[0][1], 3) + ']\n' +
        '  [' + f(r.P[1][0], 3) + '  ' + f(r.P[1][1], 3) + ']\n' +
        "tr σ = tr σ' = " + f(r.tr, 3) + '\n' +
        "det σ = det σ' = " + f(r.det, 3) + '\n' +
        'principales: ' + f(r.l1, 3) + ' y ' + f(r.l2, 3) + '\n' +
        '  (la mayor a ' + f(ang, 1) + '° de x₁)';
      dib.redibujar();
    }
    Object.values(ent).forEach(e => e.addEventListener('input', actualizar));
    raiz.querySelectorAll('[data-preset]').forEach(b => b.addEventListener('click', () => {
      const p = b.dataset.preset.split(',').map(Number);
      ent.s11.value = p[0]; ent.s22.value = p[1]; ent.s12.value = p[2]; ent.th.value = p[3];
      actualizar();
    }));
    actualizar();
  }

  /* ---------- 2. Levi-Civita ---------- */
  const lc = document.getElementById('sim-levi');
  if (lc) {
    const eps = (i, j, k) => (i - j) * (j - k) * (k - i) / 2; // índices 1..3
    const del = (a, b) => (a === b ? 1 : 0);
    const grid = lc.querySelector('.lc-grid');
    let html = '';
    for (let i = 1; i <= 3; i++) {
      html += '<div class="lc-capa"><b>i = ' + i + '  (filas j, columnas k)</b><table><tr><th></th><th>k=1</th><th>k=2</th><th>k=3</th></tr>';
      for (let j = 1; j <= 3; j++) {
        html += '<tr><th>j=' + j + '</th>';
        for (let k = 1; k <= 3; k++) { const e = eps(i, j, k); html += '<td class="' + (e > 0 ? 'p' : e < 0 ? 'n' : 'c') + '">' + (e > 0 ? '+1' : e < 0 ? '−1' : '0') + '</td>'; }
        html += '</tr>';
      }
      html += '</table></div>';
    }
    grid.innerHTML = html;
    const sel = ['j', 'k', 'm', 'n'].map(x => lc.querySelector('#lc-' + x));
    const out = lc.querySelector('#lc-lectura');
    function calcular() {
      const [j, k, m, n] = sel.map(s => +s.value);
      let suma = 0; const terms = [];
      for (let i = 1; i <= 3; i++) { const a = eps(i, j, k), b = eps(i, m, n); suma += a * b; terms.push('ε' + i + j + k + '·ε' + i + m + n + ' = (' + a + ')(' + b + ') = ' + a * b); }
      const der = del(j, m) * del(k, n) - del(j, n) * del(k, m);
      out.textContent = 'Σᵢ εᵢ' + j + k + ' εᵢ' + m + n + ':\n  ' + terms.join('\n  ') + '\n  suma = ' + suma +
        '\nδ' + j + m + ' δ' + k + n + ' − δ' + j + n + ' δ' + k + m + ' = ' + del(j, m) + '·' + del(k, n) + ' − ' + del(j, n) + '·' + del(k, m) + ' = ' + der +
        '\n' + (suma === der ? '→ coinciden, como afirma la identidad.' : '→ NO coinciden (no debería ocurrir).');
    }
    sel.forEach(s => s.addEventListener('change', calcular));
    calcular();
  }
})();
