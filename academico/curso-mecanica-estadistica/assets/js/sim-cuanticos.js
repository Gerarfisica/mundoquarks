/* Funciones de Fermi y de Bose para las clases 11 a 15.  MF.cuant */
(function () {
  'use strict';
  const MF = window.MF; if (!MF) return;
  const G = x => Math.exp(MF.sim.lnGamma(x));
  /* h_ν(e^η): s = +1 Fermi, −1 Bose. Con x = y², por Simpson; vale para cualquier η en Fermi y η < 0 en Bose. */
  function integral(nu, eta, s) {
    if (eta < -3) { let t = 0; const z = Math.exp(eta); for (let l = 1; l < 25; l++) t += (s > 0 && l % 2 === 0 ? -1 : 1) * Math.pow(z, l) / Math.pow(l, nu); return t; }
    /* Bose cerca de z = 1: se resta la singularidad con la serie de Robinson sólo para ν = 3/2, 5/2, 2, 3 */
    if (s < 0 && eta > -0.2) return bose(nu, -eta);
    const Y = Math.sqrt(Math.max(eta, 0) + 45), n = 600, h = Y / n, f = y => y <= 0 ? (nu > 0.5 ? 0 : 2 / (Math.exp(-eta) + s)) : 2 * Math.pow(y, 2 * nu - 1) / (Math.exp(y * y - eta) + s);
    let t = f(0) + f(Y); for (let i = 1; i < n; i++) t += (i % 2 ? 4 : 2) * f(i * h); return t * h / 3 / G(nu);
  }
  const Z = { '4': 1.0823232337, '3.5': 1.1267338673, '3': 1.2020569032, '2.5': 1.3414872573, '2': 1.6449340668, '1.5': 2.6123753487, '0.5': -1.4603545088, '0': -0.5, '-0.5': -0.2078862250, '-1': -1 / 12, '-1.5': -0.0254852019, '-2': 0, '-2.5': 0.0085169287, '-3': 1 / 120 };
  /* g_ν(e^−a) para a chico */
  function bose(nu, a) {
    if (a <= 0) return Z[nu] !== undefined && nu > 1 ? Z[nu] : Infinity;
    if (nu === 1) return -Math.log(1 - Math.exp(-a));
    const e = nu % 1 !== 0; let t = 0, k = 1;
    if (e) { t = Math.PI / Math.sin(Math.PI * nu) / G(nu) * Math.pow(a, nu - 1); for (let j = 0; j < 4; j++) { const q = Z[nu - j]; if (q !== undefined) t += k * q; k *= -a / (j + 1); } return t; }
    /* entero: términos de Robinson */
    let arm = 0, fac = 1; for (let j = 1; j < nu; j++) { arm += 1 / j; fac *= j; }
    t = Math.pow(-a, nu - 1) / fac * (arm - Math.log(a)); for (let j = 0; j < nu + 4; j++) { if (j !== nu - 1 && Z[nu - j] !== undefined) t += k * Z[nu - j]; k *= -a / (j + 1); } return t;
  }
  const fermi = (nu, eta) => nu === 1 ? (eta > 30 ? eta : Math.log(1 + Math.exp(eta))) : nu === 0 ? 1 / (1 + Math.exp(-eta)) : integral(nu, eta, 1), g = (nu, eta) => eta >= 0 ? bose(nu, 0) : nu === 1 ? -Math.log(1 - Math.exp(eta)) : integral(nu, eta, -1);
  /* resuelve h(η) = v para h creciente */
  function invertir(h, v, a, b) { for (let i = 0; i < 70; i++) { const m = (a + b) / 2; if (h(m) < v) a = m; else b = m; } return (a + b) / 2; }
  MF.cuant = { fermi, bose: g, invertir, zeta: Z };
})();
