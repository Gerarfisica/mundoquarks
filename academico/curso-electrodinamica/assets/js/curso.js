/* Electrodinámica · navegación común de las clases.
   Requiere en la página: <body data-clase="c00">, <main> con <section class="sec" id=... data-letra=... data-titulo=...>,
   un <nav id="toc"> en .lateral y (opcional) #barra, #prog-num, #prog-riel. */
(function () {
  'use strict';
  const almacen = {
    leer(k, def) { try { const v = localStorage.getItem(k); return v === null ? def : JSON.parse(v); } catch (e) { return def; } },
    guardar(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sin almacenamiento: seguimos igual */ } }
  };
  window.MF = window.MF || {};
  window.MF.almacen = almacen;

  const clase = document.body.dataset.clase || 'curso';
  const claveVistas = 'ft1:' + clase + ':vistas';

  function escapar(t) { return String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

  /* Fórmulas: KaTeX local con auto-render */
  function renderFormulas(raiz) {
    if (!window.renderMathInElement) return;
    window.renderMathInElement(raiz || document.body, {
      delimiters: [
        { left: '$$', right: '$$', display: true },
        { left: '\\[', right: '\\]', display: true },
        { left: '\\(', right: '\\)', display: false },
        { left: '$', right: '$', display: false }
      ],
      ignoredTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code', 'option', 'template'],
      throwOnError: false,
      macros: {
        '\\vb': '\\mathbf{#1}',
        '\\uv': '\\hat{\\mathbf{#1}}',
        '\\pd': '\\partial',
        '\\kT': 'k_{\\mathrm B}T',
        '\\dd': '\\mathrm{d}',
        '\\sen': '\\operatorname{sen}',
        '\\senh': '\\operatorname{senh}',
        '\\tr': '\\operatorname{tr}'
      }
    });
    ajustar(raiz || document.body);
  }
  window.MF.renderFormulas = renderFormulas;

  /* En pantallas angostas achica una fórmula hasta el 72 % para que entre; si no alcanza, queda con desplazamiento */
  let anchos = new WeakMap();
  function medir(e) {
    const w = e.clientWidth; if (!w || anchos.get(e) === w) return; anchos.set(e, w);
    e.style.fontSize = ''; const s = e.scrollWidth; if (s > w + 1) e.style.fontSize = Math.max(0.72, 0.985 * w / s).toFixed(3) + 'em';
  }
  const vigia = 'ResizeObserver' in window ? new ResizeObserver(l => l.forEach(x => medir(x.target))) : null;
  function ajustar(raiz) { raiz.querySelectorAll('.katex-display').forEach(e => { medir(e); if (vigia) vigia.observe(e); }); }
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => { anchos = new WeakMap(); document.querySelectorAll('.katex-display').forEach(medir); });

  /* Índice lateral */
  const secciones = Array.from(document.querySelectorAll('main section.sec'));
  const toc = document.getElementById('toc');
  const vistas = new Set(almacen.leer(claveVistas, []));
  if (toc && secciones.length) {
    const ul = document.createElement('ul');
    ul.className = 'toc';
    secciones.forEach(s => {
      const li = document.createElement('li');
      li.innerHTML = '<a href="#' + s.id + '" data-sec="' + s.id + '"><span class="l">' + escapar(s.dataset.letra || '') + '</span><span>' + escapar(s.dataset.titulo || s.id) + '</span></a>';
      const subs = s.querySelectorAll('h3[id]');
      if (subs.length && s.dataset.subindice !== 'no') {
        const sub = document.createElement('ul');
        subs.forEach(h => {
          const a = document.createElement('li');
          a.innerHTML = '<a href="#' + h.id + '">' + escapar(h.dataset.corto || h.textContent) + '</a>';
          sub.appendChild(a);
        });
        li.appendChild(sub);
      }
      ul.appendChild(li);
    });
    toc.appendChild(ul);
  }

  /* Botones anterior / siguiente al pie de cada sección */
  secciones.forEach((s, i) => {
    const pie = document.createElement('div');
    pie.className = 'pasos-sec';
    const ant = secciones[i - 1], sig = secciones[i + 1];
    pie.innerHTML =
      (ant ? '<a class="btn" href="#' + ant.id + '">← ' + escapar(ant.dataset.letra + '. ' + ant.dataset.titulo) + '</a>' : '<a class="btn" href="../index.html">← Índice del curso</a>') +
      (sig ? '<a class="btn prim" href="#' + sig.id + '">' + escapar(sig.dataset.letra + '. ' + sig.dataset.titulo) + ' →</a>' : '<a class="btn prim" href="../index.html">Volver al índice del curso</a>');
    s.appendChild(pie);
  });

  /* Progreso: secciones leídas (vistas al menos una vez hasta su final) */
  const numProg = document.getElementById('prog-num');
  const riel = document.getElementById('prog-riel');
  function pintarProgreso() {
    const n = secciones.filter(s => vistas.has(s.id)).length;
    const pct = secciones.length ? Math.round(100 * n / secciones.length) : 0;
    if (numProg) numProg.textContent = pct + '%';
    if (riel) riel.style.width = pct + '%';
    if (toc) toc.querySelectorAll('a[data-sec]').forEach(a => a.classList.toggle('vista', vistas.has(a.dataset.sec)));
  }
  pintarProgreso();

  const enlaces = toc ? Array.from(toc.querySelectorAll('a[data-sec]')) : [];
  if ('IntersectionObserver' in window) {
    const obsActiva = new IntersectionObserver(entradas => {
      entradas.forEach(e => {
        if (e.isIntersecting) enlaces.forEach(a => a.classList.toggle('act', a.dataset.sec === e.target.id));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    secciones.forEach(s => obsActiva.observe(s));
    // una sección cuenta como leída cuando su pie (botones) entra en pantalla
    const obsLeida = new IntersectionObserver(entradas => {
      entradas.forEach(e => {
        if (e.isIntersecting) {
          const id = e.target.closest('section.sec').id;
          if (!vistas.has(id)) { vistas.add(id); almacen.guardar(claveVistas, Array.from(vistas)); pintarProgreso(); }
        }
      });
    });
    document.querySelectorAll('section.sec>.pasos-sec').forEach(p => obsLeida.observe(p));
  }

  /* Un enlace a algo que está dentro de un desplegable cerrado lo abre y lleva hasta ahí */
  function abrirDestino() {
    let el = null;
    try { el = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (e) { return; }
    if (!el) return;
    let abri = false;
    for (let d = el.closest('details'); d; d = d.parentElement.closest('details')) if (!d.open) { d.open = true; abri = true; }
    if (abri) el.scrollIntoView();
  }
  window.addEventListener('hashchange', abrirDestino);
  window.addEventListener('load', abrirDestino);

  /* Barra de avance de lectura */
  const barra = document.getElementById('barra');
  function avance() {
    if (!barra) return;
    const h = document.documentElement;
    const max = h.scrollHeight - h.clientHeight;
    barra.style.width = (max > 0 ? 100 * h.scrollTop / max : 0) + '%';
  }
  window.addEventListener('scroll', avance, { passive: true });
  avance();

  /* Índice como cajón en pantallas angostas */
  const menu = document.getElementById('menu');
  if (menu) {
    menu.addEventListener('click', () => {
      const abierto = document.body.classList.toggle('toc-abierto');
      menu.setAttribute('aria-expanded', abierto ? 'true' : 'false');
    });
    document.querySelectorAll('.lateral a').forEach(a => a.addEventListener('click', () => {
      document.body.classList.remove('toc-abierto');
      menu.setAttribute('aria-expanded', 'false');
    }));
  }

  /* Reiniciar progreso de la clase */
  const reset = document.getElementById('reiniciar');
  if (reset) reset.addEventListener('click', () => {
    try { Object.keys(localStorage).filter(k => k.indexOf('ft1:' + clase + ':') === 0).forEach(k => localStorage.removeItem(k)); } catch (e) { }
    vistas.clear(); pintarProgreso();
    reset.textContent = 'Progreso borrado';
    setTimeout(() => { reset.textContent = 'Reiniciar progreso'; }, 1800);
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => renderFormulas());
  else renderFormulas();
})();
