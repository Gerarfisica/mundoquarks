/* Clase 14 · simulaciones de inestabilidades.
   1) #sim-kh: Kelvin-Helmholtz/Rayleigh-Taylor de dos capas profundas (C6, C7). Abajo agua (ρ₂ = 1000, U₂ = 0), arriba ρ₁ con U₁ = ΔU.
      γ² = ρ₁ρ₂k²ΔU²/(ρ₁+ρ₂)² − k[g(ρ₂−ρ₁) + σk²]/(ρ₁+ρ₂); c_r = ρ₁ΔU/(ρ₁+ρ₂).
   2) #sim-ruido: rampa de G2 (U₀ = L = 1), γ(k) = ½√(e^{−4k} − (1−2k)²) para k < 0,639; 300 modos con fases al azar en un dominio periódico de largo 400.
   3) #sim-tramos: relaciones de dispersión de G2, G3, G4, I7 y la lámina (fórmulas de la clase, x = kL, ĉ = c/U₀).
   4) #sim-rayleigh: ecuación de Rayleigh discretizada (práctica 19-10, con el signo corregido, C9): 𝕃f = c𝕄f, autovalores de 𝕄⁻¹𝕃
      por balanceo + Hessenberg + QR con desplazamientos de Francis; autofunción por iteración inversa compleja. */
(function () {
  'use strict';
  const MF = window.MF;
  if (!MF || !MF.lienzo) return;
  const fmt = MF.fmt;
  const fuente = '13px "IBM Plex Sans", system-ui, sans-serif';
  const chica = '12px "IBM Plex Sans", system-ui, sans-serif';
  const $ = id => document.getElementById(id);
  const coma = s => String(s).replace('.', ',');
  const f2 = (x, d) => coma(fmt(x, d));
  function curva(ctx, pts, color, ancho, guiones) {
    ctx.strokeStyle = color; ctx.lineWidth = ancho || 2; ctx.setLineDash(guiones || []);
    ctx.beginPath(); let pen = false;
    pts.forEach(p => { if (!p || !isFinite(p[0]) || !isFinite(p[1])) { pen = false; return; } if (pen) ctx.lineTo(p[0], p[1]); else { ctx.moveTo(p[0], p[1]); pen = true; } });
    ctx.stroke(); ctx.setLineDash([]);
  }
  function punto(ctx, x, y, color, r) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r || 4, 0, 2 * Math.PI); ctx.fill(); }
  function texto(ctx, s, x, y, color, al, f) { ctx.fillStyle = color; ctx.font = f || fuente; ctx.textAlign = al || 'left'; ctx.fillText(s, x, y); }
  function deslizador(id, out, f) { const e = $(id), o = $(out); const v = () => { const x = +e.value; if (o) o.textContent = f(x); return x; }; return { e, v }; }
  /* ejes de un gráfico: devuelve la función de transformación */
  function grafico(ctx, col, X0, X1, Y0, Y1, x0, x1, y0, y1, opc) {
    opc = opc || {};
    const tx = x => X0 + (x - x0) / (x1 - x0) * (X1 - X0), ty = y => Y1 - (y - y0) / (y1 - y0) * (Y1 - Y0);
    ctx.strokeStyle = col.line; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(X0, Y0); ctx.lineTo(X0, Y1); ctx.lineTo(X1, Y1); ctx.stroke();
    (opc.tx || []).forEach(t => { const X = tx(t.v); ctx.beginPath(); ctx.moveTo(X, Y1); ctx.lineTo(X, Y1 + 4); ctx.stroke(); texto(ctx, t.s, X, Y1 + 16, col['ink-2'], 'center', chica); });
    (opc.ty || []).forEach(t => { const Y = ty(t.v); ctx.beginPath(); ctx.moveTo(X0 - 4, Y); ctx.lineTo(X0, Y); ctx.stroke(); texto(ctx, t.s, X0 - 6, Y + 4, col['ink-2'], 'right', chica); });
    if (opc.cero && y0 < 0 && y1 > 0) { ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(X0, ty(0)); ctx.lineTo(X1, ty(0)); ctx.stroke(); ctx.setLineDash([]); }
    if (opc.ex) texto(ctx, opc.ex, (X0 + X1) / 2, Y1 + 30, col['ink-2'], 'center', chica);
    if (opc.ey) texto(ctx, opc.ey, X0 + 4, Y0 - 6, col['ink-2'], 'left', chica);
    return { tx, ty };
  }
  function marcas(a, b, n) { // marcas "lindas" entre a y b
    const paso0 = (b - a) / (n || 5), e = Math.pow(10, Math.floor(Math.log10(paso0))), m = paso0 / e;
    const paso = (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * e, out = [];
    for (let v = Math.ceil(a / paso) * paso; v <= b + 1e-9 * paso; v += paso) out.push({ v, s: coma(+v.toPrecision(6)) });
    return out;
  }
  /* ---------- autovalores de una matriz real (Hessenberg + QR con desplazamientos de Francis; NR §11.5–11.6) ---------- */
  function balancear(a, n) {
    const R = 2, sq = R * R; let hecho = false;
    while (!hecho) {
      hecho = true;
      for (let i = 0; i < n; i++) {
        let r = 0, c = 0;
        for (let j = 0; j < n; j++) if (j !== i) { c += Math.abs(a[j][i]); r += Math.abs(a[i][j]); }
        if (c !== 0 && r !== 0) {
          let g = r / R, f = 1; const s = c + r;
          while (c < g) { f *= R; c *= sq; }
          g = r * R;
          while (c > g) { f /= R; c /= sq; }
          if ((c + r) / f < 0.95 * s) { hecho = false; g = 1 / f; for (let j = 0; j < n; j++) a[i][j] *= g; for (let j = 0; j < n; j++) a[j][i] *= f; }
        }
      }
    }
  }
  function hessenberg(a, n) {
    for (let m = 1; m < n - 1; m++) {
      let x = 0, i = m;
      for (let j = m; j < n; j++) if (Math.abs(a[j][m - 1]) > Math.abs(x)) { x = a[j][m - 1]; i = j; }
      if (i !== m) {
        for (let j = m - 1; j < n; j++) { const t = a[i][j]; a[i][j] = a[m][j]; a[m][j] = t; }
        for (let j = 0; j < n; j++) { const t = a[j][i]; a[j][i] = a[j][m]; a[j][m] = t; }
      }
      if (x !== 0) {
        for (i = m + 1; i < n; i++) {
          let y = a[i][m - 1];
          if (y !== 0) {
            y /= x; a[i][m - 1] = y;
            for (let j = m; j < n; j++) a[i][j] -= y * a[m][j];
            for (let j = 0; j < n; j++) a[j][m] += y * a[j][i];
          }
        }
      }
    }
    for (let i = 2; i < n; i++) for (let j = 0; j < i - 1; j++) a[i][j] = 0;
  }
  function qrHess(a, n) {
    const wr = new Float64Array(n), wi = new Float64Array(n);
    let nn, m, l, k, j, its, i, mmin, z = 0, y, x, w, v, u, t, s, r = 0, q = 0, p = 0, anorm = 0;
    for (i = 0; i < n; i++) for (j = Math.max(i - 1, 0); j < n; j++) anorm += Math.abs(a[i][j]);
    nn = n - 1; t = 0;
    while (nn >= 0) {
      its = 0;
      do {
        for (l = nn; l >= 1; l--) {
          s = Math.abs(a[l - 1][l - 1]) + Math.abs(a[l][l]);
          if (s === 0) s = anorm;
          if (Math.abs(a[l][l - 1]) <= 2.220446049250313e-16 * s) { a[l][l - 1] = 0; break; }
        }
        x = a[nn][nn];
        if (l === nn) { wr[nn] = x + t; wi[nn--] = 0; }
        else {
          y = a[nn - 1][nn - 1]; w = a[nn][nn - 1] * a[nn - 1][nn];
          if (l === nn - 1) {
            p = 0.5 * (y - x); q = p * p + w; z = Math.sqrt(Math.abs(q)); x += t;
            if (q >= 0) { z = p + (p >= 0 ? Math.abs(z) : -Math.abs(z)); wr[nn - 1] = wr[nn] = x + z; if (z) wr[nn] = x - w / z; wi[nn - 1] = wi[nn] = 0; }
            else { wr[nn - 1] = wr[nn] = x + p; wi[nn - 1] = -(wi[nn] = z); }
            nn -= 2;
          } else {
            if (its === 120) throw new Error('QR no converge');
            if (its > 0 && its % 10 === 0) {
              t += x; for (i = 0; i <= nn; i++) a[i][i] -= x;
              s = Math.abs(a[nn][nn - 1]) + Math.abs(a[nn - 1][nn - 2]); y = x = 0.75 * s; w = -0.4375 * s * s;
            }
            ++its;
            for (m = nn - 2; m >= l; m--) {
              z = a[m][m]; r = x - z; s = y - z;
              p = (r * s - w) / a[m + 1][m] + a[m][m + 1]; q = a[m + 1][m + 1] - z - r - s; r = a[m + 2][m + 1];
              s = Math.abs(p) + Math.abs(q) + Math.abs(r); p /= s; q /= s; r /= s;
              if (m === l) break;
              u = Math.abs(a[m][m - 1]) * (Math.abs(q) + Math.abs(r));
              v = Math.abs(p) * (Math.abs(a[m - 1][m - 1]) + Math.abs(z) + Math.abs(a[m + 1][m + 1]));
              if (u <= 2.220446049250313e-16 * v) break;
            }
            for (i = m; i < nn - 1; i++) { a[i + 2][i] = 0; if (i !== m) a[i + 2][i - 1] = 0; }
            for (k = m; k < nn; k++) {
              if (k !== m) {
                p = a[k][k - 1]; q = a[k + 1][k - 1]; r = 0;
                if (k + 1 !== nn) r = a[k + 2][k - 1];
                if ((x = Math.abs(p) + Math.abs(q) + Math.abs(r)) !== 0) { p /= x; q /= x; r /= x; }
              }
              s = Math.sqrt(p * p + q * q + r * r); if (p < 0) s = -s;
              if (s !== 0) {
                if (k === m) { if (l !== m) a[k][k - 1] = -a[k][k - 1]; } else a[k][k - 1] = -s * x;
                p += s; x = p / s; y = q / s; z = r / s; q /= p; r /= p;
                for (j = k; j <= nn; j++) {
                  p = a[k][j] + q * a[k + 1][j];
                  if (k + 1 !== nn) { p += r * a[k + 2][j]; a[k + 2][j] -= p * z; }
                  a[k + 1][j] -= p * y; a[k][j] -= p * x;
                }
                mmin = nn < k + 3 ? nn : k + 3;
                for (i = l; i <= mmin; i++) {
                  p = x * a[i][k] + y * a[i][k + 1];
                  if (k + 1 !== nn) { p += z * a[i][k + 2]; a[i][k + 2] -= p * r; }
                  a[i][k + 1] -= p * q; a[i][k] -= p;
                }
              }
            }
          }
        }
      } while (l < nn - 1);
    }
    return { wr, wi };
  }
  /* Rayleigh discretizada (práctica 19-10, con el signo corregido): U_i(f_{i+1} − 2f_i + f_{i−1} − k²Δz² f_i) − Δz² U''_i f_i = c (f_{i+1} − 2f_i + f_{i−1} − k²Δz² f_i)
     con f_0 = f_{N+1} = 0. Se arma A = M⁻¹L (M tridiagonal, por Thomas columna a columna) y se calculan sus autovalores c. */
  function rayleighAutovalores(U, Upp, k, a, N) {
    const dz = 2 * a / (N + 1), z = [], u = [], upp = [];
    for (let i = 1; i <= N; i++) { const zi = -a + i * dz; z.push(zi); u.push(U(zi)); upp.push(Upp(zi)); }
    const d = -2 - (k * dz) * (k * dz);
    // L tridiagonal: L_ii = U_i d − Δz² U''_i ; L_{i,i±1} = U_i
    const A = [];
    for (let i = 0; i < N; i++) A.push(new Float64Array(N));
    // resolver M X = L, M = tridiag(1, d, 1): Thomas con factorización común
    const cp = new Float64Array(N), den = new Float64Array(N);
    cp[0] = 1 / d; den[0] = d;
    for (let i = 1; i < N; i++) { den[i] = d - cp[i - 1]; cp[i] = 1 / den[i]; }
    const col = new Float64Array(N), y = new Float64Array(N);
    for (let j = 0; j < N; j++) {
      col.fill(0);
      col[j] = u[j] * d - dz * dz * upp[j];
      if (j > 0) col[j - 1] = u[j - 1];   // fila j−1, columna j: L_{j−1,j} = U_{j−1}
      if (j < N - 1) col[j + 1] = u[j + 1]; // fila j+1, columna j: L_{j+1,j} = U_{j+1}
      y[0] = col[0] / den[0];
      for (let i = 1; i < N; i++) y[i] = (col[i] - y[i - 1]) / den[i];
      for (let i = N - 2; i >= 0; i--) y[i] -= cp[i] * y[i + 1];
      for (let i = 0; i < N; i++) A[i][j] = y[i];
    }
    const B = A.map(r => Array.from(r));
    balancear(B, N); hessenberg(B, N);
    const ev = qrHess(B, N);
    return { cr: ev.wr, ci: ev.wi, z, u, A };
  }
  /* autovector para un autovalor complejo c: (L − cM) f = 0, por iteración inversa compleja con el sistema tridiagonal */
  function autofuncion(U, Upp, k, a, N, cr, ci) {
    const dz = 2 * a / (N + 1), d = -2 - (k * dz) * (k * dz);
    const sr = cr + 1e-7, si = ci + 1e-7; // desplazamiento cercano
    // (L − sM): diagonal: (U_i − s) d − Δz² U''_i ; sub/super: (U_i − s) (fila i)
    const z = [], diag = [], off = [];
    for (let i = 1; i <= N; i++) { const zi = -a + i * dz; z.push(zi); const ui = U(zi), up = Upp(zi); diag.push([(ui - sr) * d - dz * dz * up, -si * d]); off.push([ui - sr, -si]); }
    const cm = (p, q) => [p[0] * q[0] - p[1] * q[1], p[0] * q[1] + p[1] * q[0]];
    const cd = (p, q) => { const t = q[0] * q[0] + q[1] * q[1]; return [(p[0] * q[0] + p[1] * q[1]) / t, (p[1] * q[0] - p[0] * q[1]) / t]; };
    const cs = (p, q) => [p[0] - q[0], p[1] - q[1]];
    let f = z.map(() => [1, 0]);
    for (let it = 0; it < 3; it++) {
      // fila i: off[i]*f[i−1] + diag[i]*f[i] + off[i]*f[i+1] = rhs[i]
      const cP = [], dP = [];
      let b0 = diag[0];
      cP[0] = cd(off[0], b0); dP[0] = cd(f[0], b0);
      for (let i = 1; i < N; i++) {
        const den = cs(diag[i], cm(off[i], cP[i - 1]));
        cP[i] = cd(off[i], den); dP[i] = cd(cs(f[i], cm(off[i], dP[i - 1])), den);
      }
      const x = new Array(N); x[N - 1] = dP[N - 1];
      for (let i = N - 2; i >= 0; i--) x[i] = cs(dP[i], cm(cP[i], x[i + 1]));
      let mx = 0; x.forEach(v => { mx = Math.max(mx, Math.hypot(v[0], v[1])); });
      f = x.map(v => [v[0] / mx, v[1] / mx]);
    }
    return { z, f };
  }

  /* ---------- 1) Kelvin-Helmholtz y Rayleigh-Taylor ---------- */
  (function () {
    const sm = $('sim-kh'); if (!sm) return;
    const rho1 = v => 1.225 * Math.pow(1000 / 1.225, v / 80);
    const sr = deslizador('kh-r', 'kho-r', v => { const r = rho1(v); return f2(r, r < 10 ? 3 : r < 100 ? 1 : 0); });
    const su = deslizador('kh-u', 'kho-u', v => f2(v, 1));
    const ss = deslizador('kh-s', 'kho-s', v => f2(v, 4));
    const cg = $('kh-g'), lec = $('kh-lectura');
    const r2 = 1000;
    const lz = MF.lienzo(sm.querySelector('.lienzo'), (ctx, W, H, col) => {
      const r1 = rho1(sr.v()), dU = su.v(), sg = ss.v(), g = cg.checked ? 9.81 : 0;
      const gam2 = k => r1 * r2 * k * k * dU * dU / Math.pow(r1 + r2, 2) - k * (g * (r2 - r1) + sg * k * k) / (r1 + r2);
      const lmin = -3, lmax = 0, n = 600, pts = [];
      let gmax = 0, lm = NaN, banda = [], dentro = false, desde = 0;
      for (let i = 0; i <= n; i++) {
        const ll = lmin + (lmax - lmin) * i / n, lam = Math.pow(10, ll), k = 2 * Math.PI / lam, q = gam2(k);
        const gm = q > 0 ? Math.sqrt(q) : 0; pts.push([ll, gm]);
        if (gm > gmax) { gmax = gm; lm = lam; }
        if (q > 0 && !dentro) { dentro = true; desde = lam; }
        if (q <= 0 && dentro) { dentro = false; banda.push([desde, lam]); }
      }
      if (dentro) banda.push([desde, Infinity]);
      const ytop = gmax > 0 ? gmax * 1.15 : 10;
      const G = grafico(ctx, col, 62, W - 16, 22, H - 44, lmin, lmax, 0, ytop, {
        tx: [{ v: -3, s: '1 mm' }, { v: -2, s: '1 cm' }, { v: -1, s: '10 cm' }, { v: 0, s: '1 m' }],
        ty: marcas(0, ytop, 4), ex: 'longitud de onda λ', ey: 'γ (1/s)'
      });
      ctx.fillStyle = col.acc; ctx.globalAlpha = 0.15; ctx.beginPath(); ctx.moveTo(G.tx(lmin), G.ty(0));
      pts.forEach(p => ctx.lineTo(G.tx(p[0]), G.ty(p[1]))); ctx.lineTo(G.tx(lmax), G.ty(0)); ctx.fill(); ctx.globalAlpha = 1;
      curva(ctx, pts.map(p => [G.tx(p[0]), G.ty(p[1])]), col.acc, 2.4);
      if (gmax > 0) { punto(ctx, G.tx(Math.log10(lm)), G.ty(gmax), col.warn, 4.5); }
      if (sg > 0 && g > 0 && r1 !== r2) {
        const kc = Math.sqrt(g * Math.abs(r2 - r1) / sg), lc = 2 * Math.PI / kc;
        if (Math.log10(lc) > lmin && Math.log10(lc) < lmax) {
          ctx.strokeStyle = col['ink-2']; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(G.tx(Math.log10(lc)), G.ty(0)); ctx.lineTo(G.tx(Math.log10(lc)), G.ty(ytop)); ctx.stroke(); ctx.setLineDash([]);
          texto(ctx, 'σk² = gΔρ', G.tx(Math.log10(lc)) + 4, 36, col['ink-2'], 'left', chica);
        }
      }
      const cm = x => x >= 1 ? f2(x, 2) + ' m' : x >= 0.01 ? f2(100 * x, 2) + ' cm' : f2(1000 * x, 2) + ' mm';
      let s = '<b>ρ₁ = ' + f2(r1, r1 < 10 ? 3 : 0) + ' kg/m³</b> ' + (r1 > r2 ? '(pesado arriba)' : '(liviano arriba)') + '<br>';
      if (gmax > 0) {
        s += 'Inestable para λ entre ' + banda.map(b => cm(b[0]) + ' y ' + (isFinite(b[1]) ? cm(b[1]) : 'más de 1 m')).join('; ') + '.<br>';
        s += 'Máximo: γ = ' + f2(gmax, 2) + ' 1/s en λ = ' + cm(lm) + ' (crece un factor e en ' + f2(1000 / gmax, 1) + ' ms).<br>';
        s += 'Velocidad de fase del modo inestable: c_r = ' + f2(r1 * dU / (r1 + r2), 3) + ' m/s.';
      } else s += 'Estable en todo el rango graficado.';
      if (r2 > r1 && sg > 0 && g > 0) s += '<br>Umbral de Kelvin-Helmholtz: ΔU_min = ' + f2(Math.sqrt(2 * (r1 + r2) / (r1 * r2) * Math.sqrt(g * sg * (r2 - r1))), 2) + ' m/s.';
      if (r1 > r2 && g > 0) s += '<br>Rayleigh-Taylor: ' + (sg > 0 ? 'estable sólo para λ &lt; ' + cm(2 * Math.PI / Math.sqrt(g * (r1 - r2) / sg)) : 'sin tensión superficial, inestable para todo λ') + '.';
      lec.innerHTML = s;
    });
    [sr.e, su.e, ss.e, cg].forEach(e => e.addEventListener('input', lz.redibujar));
  })();

  /* ---------- 2) amplificación del ruido ---------- */
  (function () {
    const sm = $('sim-ruido'); if (!sm) return;
    const st = deslizador('ru-t', 'ruo-t', v => f2(v, 1));
    const lec = $('ru-lectura'), bPlay = $('ru-play'), bSem = $('ru-semilla');
    const X = 400, NM = 300, NP = 700;
    const gam = k => { const q = Math.exp(-4 * k) - (1 - 2 * k) * (1 - 2 * k); return k < 0.64 && q > 0 ? 0.5 * Math.sqrt(q) : 0; };
    let semilla = 12345, amp = [], fase = [], kk = [], gg = [];
    const azar = () => { semilla = (semilla * 1103515245 + 12345) % 2147483648; return semilla / 2147483648; };
    function nuevo() { amp = []; fase = []; kk = []; gg = []; for (let n = 1; n <= NM; n++) { const k = 2 * Math.PI * n / X; kk.push(k); gg.push(gam(k)); amp.push(0.5 + azar()); fase.push(2 * Math.PI * azar()); } }
    nuevo();
    const cosx = []; // tabla de cos para velocidad: se calcula al vuelo
    const lz = MF.lienzo(sm.querySelector('.lienzo'), (ctx, W, H, col) => {
      const t = st.v();
      const a = amp.map((A, i) => A * Math.exp(gg[i] * t));
      const z = new Float64Array(NP + 1);
      let mx = 0;
      for (let j = 0; j <= NP; j++) { const x = X * j / NP; let s = 0; for (let i = 0; i < NM; i++) s += a[i] * Math.cos(kk[i] * x + fase[i]); z[j] = s; mx = Math.max(mx, Math.abs(s)); }
      const Hs = H * 0.55;
      const G = grafico(ctx, col, 50, W - 14, 14, Hs - 20, 0, X, -1.15, 1.15, { tx: marcas(0, X, 4), ty: [{ v: -1, s: '−1' }, { v: 0, s: '0' }, { v: 1, s: '1' }], ey: 'ζ / ζ_max' });
      texto(ctx, 'x / L', W - 14, Hs + 2, col['ink-2'], 'right', chica);
      curva(ctx, Array.from(z).map((v, j) => [G.tx(X * j / NP), G.ty(v / mx)]), col.acc, 1.6);
      // espectro
      const la = a.map(v => Math.log10(v)), lmax = Math.max(...la);
      const G2 = grafico(ctx, col, 50, W - 14, Hs + 22, H - 40, 0, 2.5, Math.min(-0.5, lmax - 8), lmax + 0.5, { tx: marcas(0, 2.5, 5), ty: marcas(Math.min(-0.5, lmax - 8), lmax + 0.5, 4), ex: 'kL', ey: 'log₁₀ amplitud' });
      ctx.fillStyle = col.eq;
      kk.forEach((k, i) => { if (k <= 2.5) { const X0 = G2.tx(k), Y0 = G2.ty(la[i]); ctx.fillRect(X0 - 1, Y0 - 1, 2.5, 2.5); } });
      let im = 0; a.forEach((v, i) => { if (v > a[im]) im = i; });
      const rms0 = Math.sqrt(amp.reduce((s, v) => s + v * v, 0) / 2), rms = Math.sqrt(a.reduce((s, v) => s + v * v, 0) / 2);
      lec.innerHTML = 'Amplitud cuadrática media: ×' + (rms / rms0 < 1e4 ? f2(rms / rms0, 1) : '10^' + f2(Math.log10(rms / rms0), 1)) + ' respecto de t = 0.<br>' +
        'Componente más grande: kL = ' + f2(kk[im], 3) + ' (λ = ' + f2(2 * Math.PI / kk[im], 1) + ' L), con γ = ' + f2(gg[im], 3) + ' U₀/L.<br>' +
        'Máximo teórico: kL = 0,398, λ = 15,8 L, γ = 0,201 U₀/L.';
    });
    st.e.addEventListener('input', lz.redibujar);
    let anim = null;
    bPlay.addEventListener('click', () => {
      if (anim) { cancelAnimationFrame(anim); anim = null; bPlay.textContent = 'Reproducir'; return; }
      if (+st.e.value >= 80) st.e.value = 0;
      bPlay.textContent = 'Pausa';
      let ant = null;
      const paso = ts => { if (ant != null) { st.e.value = Math.min(80, +st.e.value + (ts - ant) / 1000 * 12); lz.redibujar(); } ant = ts; if (+st.e.value < 80) anim = requestAnimationFrame(paso); else { anim = null; bPlay.textContent = 'Reproducir'; } };
      anim = requestAnimationFrame(paso);
    });
    bSem.addEventListener('click', () => { semilla = (semilla + 7919 * 31) % 2147483648; nuevo(); lz.redibujar(); });
  })();

  /* ---------- 3) perfiles por tramos ---------- */
  (function () {
    const sm = $('sim-tramos'); if (!sm) return;
    const modo = $('tr-modo'), lec = $('tr-lectura'), lab = $('trl-p');
    const sp = deslizador('tr-p', 'tro-p', v => f2(v, 2));
    function raices(a, b, c) { // a ĉ² + b ĉ + c = 0
      const d = b * b - 4 * a * c;
      if (d < 0) return [{ re: -b / (2 * a), im: Math.sqrt(-d) / (2 * a) }, { re: -b / (2 * a), im: -Math.sqrt(-d) / (2 * a) }];
      return [{ re: (-b + Math.sqrt(d)) / (2 * a), im: 0 }, { re: (-b - Math.sqrt(d)) / (2 * a), im: 0 }];
    }
    function cdex(m, x, p) {
      const E = Math.exp(-2 * x), E2 = E * E;
      if (m === 'rampa') { const q = (1 - 2 * x) * (1 - 2 * x) - E2, s = 1 / (2 * x); return q < 0 ? [{ re: 0, im: s * Math.sqrt(-q) }, { re: 0, im: -s * Math.sqrt(-q) }] : [{ re: s * Math.sqrt(q), im: 0 }, { re: -s * Math.sqrt(q), im: 0 }]; }
      if (m === 'salto') { const w2 = -x * p * (x * p + Math.tanh(x)); return w2 < 0 ? [{ re: 0, im: Math.sqrt(-w2) / x }, { re: 0, im: -Math.sqrt(-w2) / x }] : [{ re: Math.sqrt(w2) / x, im: 0 }, { re: -Math.sqrt(w2) / x, im: 0 }]; }
      if (m === 'pared') return raices(4 * x * x, -2 * x * (2 * x - E + E2), (1 - E) * (2 * x - 1 + E));
      if (m === 'sin') return raices(1, -(1 - (E - E2) / (2 * x)), (2 * x * (1 + E2) - (1 - E2)) / (4 * x * x));
      if (m === 'var') return raices(1, -(1 + (E - E2) / (2 * x)), (2 * x * (1 - E2) - (1 - E) * (1 - E)) / (4 * x * x));
      return [{ re: 0, im: 1 }, { re: 0, im: -1 }]; // lámina con ΔU = 2U₀
    }
    function poner() { const s = modo.value === 'salto'; sp.e.disabled = !s; lab.textContent = s ? 'ΔU/(2U₀)' : 'sin parámetro en este perfil'; }
    const lz = MF.lienzo(sm.querySelector('.lienzo'), (ctx, W, H, col) => {
      const m = modo.value, p = sp.v(), n = 600, xs = [], gs = [], c1 = [], c2 = [];
      let gmax = 0, xm = NaN, crm = NaN, banda = [], dentro = false, desde = 0;
      for (let i = 1; i <= n; i++) {
        const x = 3 * i / n, r = cdex(m, x, p), g = x * Math.max(r[0].im, r[1].im);
        xs.push(x); gs.push(g); c1.push(r[0].re); c2.push(r[1].re);
        if (g > gmax) { gmax = g; xm = x; crm = r[0].re; }
        if (g > 1e-9 && !dentro) { dentro = true; desde = x; }
        if (g <= 1e-9 && dentro) { dentro = false; banda.push([desde, x]); }
      }
      if (dentro) banda.push([desde, 3]);
      const yt = Math.max(0.25, gmax * 1.15), Hm = H * 0.55;
      const G = grafico(ctx, col, 56, W - 14, 18, Hm - 22, 0, 3, 0, yt, { tx: marcas(0, 3, 6), ty: marcas(0, yt, 4), ey: 'γL/U₀' });
      curva(ctx, xs.map((x, i) => [G.tx(x), G.ty(gs[i])]), col.acc, 2.4);
      if (gmax > 0) punto(ctx, G.tx(xm), G.ty(gmax), col.warn, 4.5);
      const cmn = Math.min(-0.2, ...c1, ...c2) - 0.1, cmx = Math.max(1.1, ...c1, ...c2) + 0.1;
      const G2 = grafico(ctx, col, 56, W - 14, Hm + 18, H - 40, 0, 3, Math.max(cmn, -2.5), Math.min(cmx, 2.5), { tx: marcas(0, 3, 6), ty: marcas(Math.max(cmn, -2.5), Math.min(cmx, 2.5), 4), ex: 'kL', ey: 'c_r/U₀', cero: true });
      curva(ctx, xs.map((x, i) => [G2.tx(x), G2.ty(c1[i])]), col.eq, 1.8, [6, 4]);
      curva(ctx, xs.map((x, i) => [G2.tx(x), G2.ty(c2[i])]), col.eq, 1.8, [6, 4]);
      let s = '';
      if (gmax > 0) {
        s += 'Inestable para kL en ' + banda.map(b => '(' + f2(b[0] < 0.01 ? 0 : b[0], 3) + '; ' + (b[1] >= 3 ? '3 o más' : f2(b[1], 3)) + ')').join(' y ') + '.<br>';
        s += 'Máximo: γ = ' + f2(gmax, 3) + ' U₀/L en kL = ' + f2(xm, 3) + ', con c_r = ' + f2(crm, 3) + ' U₀.';
      } else s += 'Estable para todo kL graficado: las dos c son reales.';
      if (m === 'lamina') s += '<br>Lámina con ΔU = 2U₀: γ = kU₀ sin máximo (L sólo fija la escala).';
      lec.innerHTML = s;
    });
    modo.addEventListener('change', () => { poner(); lz.redibujar(); });
    sp.e.addEventListener('input', lz.redibujar);
    poner();
  })();

  /* ---------- 4) Rayleigh numérico ---------- */
  (function () {
    const sm = $('sim-rayleigh'); if (!sm) return;
    const sel = $('ra-perfil'), selN = $('ra-n'), lec = $('ra-lectura'), bC = $('ra-curva');
    const sk = deslizador('ra-k', 'rao-k', v => f2(v, 2)), sb = deslizador('ra-b', 'rao-b', v => f2(v, 2));
    const sech = x => 1 / Math.cosh(x), th = Math.tanh;
    const perfiles = {
      tanh: { U: th, Upp: z => -2 * th(z) * sech(z) ** 2, a: () => 8 },
      sech: { U: z => sech(z) ** 2, Upp: z => 2 * sech(z) ** 2 * (2 * th(z) ** 2 - sech(z) ** 2), a: () => 8 },
      pois: { U: z => 1 - z * z, Upp: () => -2, a: () => 1 },
      couette: { U: z => z, Upp: () => 0, a: () => 1 },
      cubo: { U: z => z * z * z, Upp: z => 6 * z, a: () => 1 },
      seno: { U: Math.sin, Upp: z => -Math.sin(z), a: () => sb.v() }
    };
    let res = null, curvaG = null, claveCurva = '', trabajando = false;
    const clave = () => sel.value + '|' + (sel.value === 'seno' ? sb.v() : '') + '|' + selN.value;
    const TOL = 1e-5;
    function calcular() {
      const P = perfiles[sel.value], k = sk.v(), N = +selN.value, a = P.a();
      try {
        const r = rayleighAutovalores(P.U, P.Upp, k, a, N);
        let im = -1; for (let i = 0; i < N; i++) if (r.ci[i] > TOL && (im < 0 || r.ci[i] > r.ci[im])) im = i;
        let af = null; if (im >= 0) af = autofuncion(P.U, P.Upp, k, a, N, r.cr[im], r.ci[im]);
        res = { r, im, af, k, a, N, P, err: null };
      } catch (e) { res = { err: e.message }; }
    }
    const lz = MF.lienzo(sm.querySelector('.lienzo'), (ctx, W, H, col) => {
      if (!res) return;
      if (res.err) { texto(ctx, 'No convergió: ' + res.err, 20, 30, col.bad); return; }
      const { r, im, af, k, a, N, P } = res;
      let umin = Infinity, umax = -Infinity; for (let i = 0; i <= 200; i++) { const u = P.U(-a + 2 * a * i / 200); umin = Math.min(umin, u); umax = Math.max(umax, u); }
      let cimax = 0; for (let i = 0; i < N; i++) cimax = Math.max(cimax, Math.abs(r.ci[i]));
      const yl = Math.max(0.1, cimax * 1.25), Ht = H * 0.58, mitad = W * 0.55;
      const dx = 0.15 * (umax - umin);
      const G = grafico(ctx, col, 52, mitad - 14, 18, Ht - 26, umin - dx, umax + dx, -yl, yl, { tx: marcas(umin - dx, umax + dx, 4), ty: marcas(-yl, yl, 4), ex: 'c_r', ey: 'c_i', cero: true });
      for (let i = 0; i < N; i++) { const inest = Math.abs(r.ci[i]) > TOL; punto(ctx, G.tx(r.cr[i]), G.ty(inest ? r.ci[i] : 0), inest ? (r.ci[i] > 0 ? col.warn : col.eq) : col['ink-2'], inest ? 4.5 : 2.2); }
      // perfil y autofunción
      const G2 = grafico(ctx, col, mitad + 30, W - 12, 18, Ht - 26, Math.min(umin, 0) - 0.1, Math.max(umax, 1) + 0.1, -a, a, { tx: marcas(Math.min(umin, 0) - 0.1, Math.max(umax, 1) + 0.1, 3), ty: marcas(-a, a, 4), ex: 'U  y  |f|', ey: 'z' });
      const pu = []; for (let i = 0; i <= 200; i++) { const z = -a + 2 * a * i / 200; pu.push([G2.tx(P.U(z)), G2.ty(z)]); }
      curva(ctx, pu, col.acc, 2.2);
      if (af) { let m = 0; af.f.forEach(v => { m = Math.max(m, Math.hypot(v[0], v[1])); }); curva(ctx, af.z.map((z, i) => [G2.tx(Math.hypot(af.f[i][0], af.f[i][1]) / m), G2.ty(z)]), col.warn, 1.8, [5, 3]); }
      // curva γ(k)
      const G3 = grafico(ctx, col, 52, W - 12, Ht + 14, H - 38, 0, 2.5, 0, curvaG && clave() === claveCurva ? Math.max(0.05, 1.2 * Math.max(...curvaG.map(p => p[1]))) : 0.25, { tx: marcas(0, 2.5, 5), ty: [], ex: 'k', ey: 'γ = k c_i' });
      if (curvaG && clave() === claveCurva) {
        curva(ctx, curvaG.map(p => [G3.tx(p[0]), G3.ty(p[1])]), col.eq, 2);
        const gm = Math.max(...curvaG.map(p => p[1])); texto(ctx, 'máx ' + f2(gm, 3), W - 14, Ht + 30, col['ink-2'], 'right', chica);
      } else texto(ctx, trabajando ? 'calculando…' : 'tocá «Calcular γ(k)»', (52 + W) / 2, (Ht + H) / 2 - 10, col['ink-2'], 'center', chica);
      const XK = G3.tx(k); ctx.strokeStyle = col.warn; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(XK, Ht + 14); ctx.lineTo(XK, H - 38); ctx.stroke(); ctx.setLineDash([]);
      let nC = 0; for (let i = 0; i < N; i++) if (r.ci[i] > TOL) nC++;
      lec.innerHTML = (im >= 0 ? '<b>Inestable</b> para k = ' + f2(k, 2) + ': c = ' + f2(r.cr[im], 4) + ' + ' + f2(r.ci[im], 4) + 'i, γ = k c_i = ' + f2(k * r.ci[im], 4) + '.' : '<b>Sin autovalores con c_i &gt; 0</b> para k = ' + f2(k, 2) + ': todos son reales (espectro continuo discretizado).') +
        '<br>Autovalores: ' + N + ' (' + nC + ' con c_i &gt; 0). Dominio [−' + f2(a, 2) + ', ' + f2(a, 2) + '], Δz = ' + f2(2 * a / (N + 1), 3) + '.';
    });
    function todo() { calcular(); lz.redibujar(); }
    let pend = false;
    const pedir = () => { if (pend) return; pend = true; requestAnimationFrame(() => { pend = false; todo(); }); };
    [sk.e, sb.e].forEach(e => e.addEventListener('input', pedir));
    [sel, selN].forEach(e => e.addEventListener('change', pedir));
    bC.addEventListener('click', () => {
      if (trabajando) return;
      trabajando = true; const cl = clave(), P = perfiles[sel.value], a = P.a(), pts = []; curvaG = pts; claveCurva = cl;
      const ks = []; for (let k = 0.05; k <= 2.5001; k += 0.05) ks.push(k);
      let i = 0;
      const paso = () => {
        if (clave() !== cl) { trabajando = false; lz.redibujar(); return; }
        const t0 = performance.now();
        while (i < ks.length && performance.now() - t0 < 40) {
          let g = 0; try { const r = rayleighAutovalores(P.U, P.Upp, ks[i], a, 100); for (let j = 0; j < 100; j++) if (r.ci[j] > TOL) g = Math.max(g, ks[i] * r.ci[j]); } catch (e) { g = NaN; }
          pts.push([ks[i], g]); i++;
        }
        lz.redibujar();
        if (i < ks.length) setTimeout(paso, 0); else { trabajando = false; lz.redibujar(); }
      };
      lz.redibujar(); setTimeout(paso, 0);
    });
    todo();
  })();
})();
