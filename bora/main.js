/* ===================================================================
   main.js: todas las animaciones de Bora
   Usa GSAP (animaciones), ScrollTrigger (animar con el scroll),
   Flip (reordenar la carta), SplitText (separar letras y palabras),
   DrawSVG (dibujar líneas) y Lenis (scroll suave).
   =================================================================== */
(() => {
  'use strict';
  gsap.registerPlugin(ScrollTrigger, Flip, SplitText, DrawSVGPlugin);

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------------------------------------------------------
     A. Scroll suave con Lenis
     --------------------------------------------------------------- */
  let lenis = null;
  if (!reduced && window.Lenis) {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  // Los enlaces del menú también se desplazan suave
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const target = $(a.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(target, { offset: target.id === 'inicio' ? 0 : -60, duration: 1.4 });
    else target.scrollIntoView();
    history.replaceState(null, '', a.getAttribute('href'));
  }));

  /* ---------------------------------------------------------------
     B. PORTADA: las 4 bebidas destacadas
     --------------------------------------------------------------- */
  const root = document.documentElement;
  const nameEl = $('#hero-name');
  const descEl = $('#hero-desc');
  const ingEl = $('#hero-ing');
  const cupWrap = $('#hero-cup');
  const partsEl = $('#particles');
  const thumbsEl = $('#thumbs');
  const marquee = $('#marquee');

  // Capas: cupWrap (sigue al ratón) > cupFloat (flota) > svg (cambia)
  const cupFloat = document.createElement('div');
  cupFloat.className = 'cup-float';
  cupFloat.style.height = '100%';
  cupWrap.appendChild(cupFloat);

  // Miniaturas del selector
  FEATURED.forEach((d, i) => {
    const b = document.createElement('button');
    b.className = 'thumb';
    b.type = 'button';
    b.setAttribute('aria-pressed', i === 0);
    b.setAttribute('aria-label', d.name);
    b.innerHTML = cupSVG(d.cup) + `<span class="thumb-label" aria-hidden="true">${d.name}</span>`;
    b.addEventListener('click', () => show(i));
    thumbsEl.appendChild(b);
  });
  // Flechas del teclado para moverse entre bebidas
  thumbsEl.addEventListener('keydown', e => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const next = (current + (e.key === 'ArrowRight' ? 1 : -1) + FEATURED.length) % FEATURED.length;
    thumbsEl.children[next].focus();
    show(next);
  });

  let current = -1;
  let swap = null;      // la animación de cambio en curso
  let split = null;     // las letras del nombre

  function show(i, first = false) {
    if (i === current) return;
    current = i;
    const d = FEATURED[i];
    [...thumbsEl.children].forEach((b, k) => b.setAttribute('aria-pressed', k === i));

    // Texto gigante de fondo (se repite para que el bucle no se corte)
    const word = d.name.replace('Shake de ', '');
    marquee.innerHTML = Array.from({ length: 8 }, () => `<span>${word}</span>`).join('');

    if (reduced) {
      setTheme(d, 0);
      cupFloat.innerHTML = cupSVG(d.cup);
      setText(d);
      makeParticles(d, false);
      return;
    }

    // Si el usuario cambia rápido, cortamos la animación anterior y seguimos desde donde esté
    if (swap) swap.kill();
    const oldCup = cupFloat.querySelector('svg');
    const oldParts = $$('.particle', partsEl);
    const oldText = [nameEl, descEl, ingEl];

    swap = gsap.timeline({ defaults: { ease: 'power3.out' } });
    setTheme(d, 1.1);

    // 1. Sale lo anterior
    if (oldCup) {
      swap.to(oldCup, { y: 140, rotation: -9, scale: .88, opacity: 0, duration: .42, ease: 'power2.in', transformOrigin: '50% 100%' }, 0);
      swap.to(oldParts, { scale: 0, opacity: 0, x: () => gsap.utils.random(-120, 120), y: () => gsap.utils.random(-120, 120), duration: .4, ease: 'power2.in', stagger: .02 }, 0);
      swap.to(oldText, { y: -18, opacity: 0, duration: .3, ease: 'power2.in', stagger: .04 }, 0);
    }

    // 2. Cambiamos el contenido
    swap.add(() => {
      cupFloat.innerHTML = cupSVG(d.cup);
      setText(d);
      makeParticles(d, true);
      gsap.set(oldText, { y: 0, opacity: 1 });
      enterCup(cupFloat.querySelector('svg'), first);
      enterText(first);
    }, oldCup ? .44 : 0);
  }

  // Cambia los colores de toda la portada
  function setTheme(d, duration) {
    gsap.to(root, { '--bg': d.theme.bg, '--glow': d.theme.glow, '--accent': d.theme.accent, duration, ease: 'power2.inOut' });
    $('meta[name="theme-color"]').setAttribute('content', d.theme.bg);
  }

  function setText(d) {
    if (split) split.revert();
    nameEl.innerHTML = `<span class="name-in">${d.name}</span>`;
    descEl.textContent = d.desc;
    ingEl.innerHTML = d.ingredients.map(t => `<li>${t}</li>`).join('');
  }

  // Animación de entrada del vaso: sube, se llena y caen los hielos
  function enterCup(svg, first) {
    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    tl.from(svg, { y: 180, rotation: 8, scale: .9, opacity: 0, duration: first ? 1.1 : .9, ease: 'back.out(1.3)', transformOrigin: '50% 100%' })
      .from(svg.querySelector('.liquid'), { y: 330, duration: 1.1, ease: 'power2.out' }, '-=.55')
      .from(svg.querySelectorAll('.ice'), { y: -260, opacity: 0, rotation: () => gsap.utils.random(-40, 40), duration: .7, ease: 'bounce.out', stagger: .06 }, '-=.75')
      .from(svg.querySelectorAll('.cream, .lid, .cream ~ circle, .cream ~ ellipse'), { scale: 0, transformOrigin: '50% 100%', duration: .6, ease: 'back.out(2)', stagger: .03 }, '-=.6')
      .from(svg.querySelector('.straw'), { y: -140, opacity: 0, duration: .6 }, '-=.5');
    swap && swap.add(tl, '>-0.05');
  }

  // Animación de entrada del texto: las letras suben una a una
  function enterText(first) {
    split = SplitText.create(nameEl.firstElementChild, { type: 'words,chars', mask: 'words' });
    const tl = gsap.timeline({ delay: first ? .2 : 0 });
    tl.from(split.chars, { yPercent: 110, duration: .8, ease: 'power4.out', stagger: .025 })
      .from(descEl, { y: 16, opacity: 0, duration: .6, ease: 'power2.out' }, '-=.55')
      .from(ingEl.children, { y: 14, opacity: 0, scale: .9, duration: .45, ease: 'back.out(2)', stagger: .06 }, '-=.4');
    swap && swap.add(tl, '<');
  }

  // Partículas flotando alrededor del vaso
  const parallax = []; // para el efecto del ratón
  const spots = [[8, 18], [82, 12], [14, 62], [88, 52], [30, 86], [72, 84], [50, 4]];
  function makeParticles(d, animate) {
    partsEl.innerHTML = '';
    parallax.length = 0;
    d.particles.forEach((type, k) => {
      const p = document.createElement('div');
      p.className = 'particle';
      const [x, y] = spots[k % spots.length];
      const size = gsap.utils.random(.7, 1.35);
      p.style.left = x + '%';
      p.style.top = y + '%';
      p.innerHTML = `<div class="p-inner">${particleSVG(type)}</div>`;
      partsEl.appendChild(p);
      gsap.set(p, { scale: size, rotation: gsap.utils.random(-40, 40) });
      if (reduced) return;
      const depth = gsap.utils.random(.4, 1.4);
      parallax.push({ x: gsap.quickTo(p, 'x', { duration: .9, ease: 'power3' }), y: gsap.quickTo(p, 'y', { duration: .9, ease: 'power3' }), depth });
      const inner = p.firstElementChild;
      // Flota arriba y abajo para siempre
      gsap.to(inner, { y: gsap.utils.random(-22, 22), rotation: gsap.utils.random(-25, 25), duration: gsap.utils.random(2.4, 4), ease: 'sine.inOut', yoyo: true, repeat: -1 });
      if (animate) gsap.from(inner, { scale: 0, opacity: 0, duration: .8, delay: .25 + k * .06, ease: 'back.out(2.2)' });
    });
  }

  // El vaso flota suavemente
  if (!reduced) gsap.to(cupFloat, { y: -14, rotation: 1.2, duration: 2.8, ease: 'sine.inOut', yoyo: true, repeat: -1 });

  // El vaso y las partículas siguen al ratón (efecto profundidad)
  if (!reduced && matchMedia('(pointer: fine)').matches) {
    const cupX = gsap.quickTo(cupWrap, 'x', { duration: 1, ease: 'power3' });
    const cupR = gsap.quickTo(cupWrap, 'rotationY', { duration: 1, ease: 'power3' });
    gsap.set(cupWrap, { transformPerspective: 900 });
    $('.hero').addEventListener('pointermove', e => {
      const mx = e.clientX / innerWidth - .5;
      const my = e.clientY / innerHeight - .5;
      cupX(mx * 30);
      cupR(mx * 14);
      parallax.forEach(p => { p.x(mx * 90 * p.depth); p.y(my * 70 * p.depth); });
    });
  }

  // Primera bebida al cargar + entrada de la barra
  show(0, true);
  if (!reduced) {
    gsap.from('.nav > *', { y: -24, opacity: 0, duration: .8, ease: 'power3.out', stagger: .08, delay: .1 });
    gsap.from('.hero-kicker, .ing-title, .hero-copy .btn', { y: 20, opacity: 0, duration: .8, ease: 'power3.out', stagger: .1, delay: .5 });
    gsap.from('.pick-title, .thumb, .pick-hint', { x: 40, opacity: 0, duration: .8, ease: 'power3.out', stagger: .07, delay: .6 });
  }

  // Al bajar, la portada se aleja y la carta la tapa
  if (!reduced) {
    gsap.to('.hero-stage', {
      scale: .9, y: 60, opacity: .35, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
    });
    gsap.to('.scroll-cue', { opacity: 0, scrollTrigger: { trigger: '.hero', start: 'top top', end: '15% top', scrub: true } });
  }

  /* ---------------------------------------------------------------
     D. CARTA: tarjetas, filtros e inclinación 3D
     --------------------------------------------------------------- */
  const grid = $('#grid');
  MENU.forEach(item => {
    const li = document.createElement('li');
    li.className = 'card';
    li.dataset.type = item.type;
    const tint = item.cup.kind === 'mug' ? item.cup.crema : item.cup.stops[0][1];
    const tag = item.cup.kind === 'mug' ? 'Caliente' : 'Frío';
    li.innerHTML = `
      <div class="card-art" style="--tint:${tint}55">${cupSVG(item.cup)}<span class="tag">${tag}</span></div>
      <h3>${item.name}</h3>
      <p>${item.note}</p>
      <span class="price">$${item.price.toFixed(2)}</span>`;
    grid.appendChild(li);
  });
  const cards = $$('.card', grid);

  if (!reduced) {
    // Título: letras que suben
    const t = SplitText.create('#carta-title', { type: 'chars', mask: 'chars' });
    gsap.from(t.chars, { yPercent: 100, duration: .9, ease: 'power4.out', stagger: .04, scrollTrigger: { trigger: '#carta-title', start: 'top 85%' } });
    gsap.from('.section-lead, .filters', { y: 30, opacity: 0, duration: .8, stagger: .1, ease: 'power3.out', scrollTrigger: { trigger: '.catalog-head', start: 'top 80%' } });

    // Tarjetas: aparecen en cascada al llegar
    gsap.set(cards, { y: 80, opacity: 0, rotation: 2 });
    ScrollTrigger.batch(cards, {
      start: 'top 92%',
      onEnter: batch => gsap.to(batch, { y: 0, opacity: 1, rotation: 0, duration: .9, ease: 'power3.out', stagger: .08, overwrite: true })
    });

    // Inclinación 3D siguiendo el ratón
    if (matchMedia('(pointer: fine)').matches) cards.forEach(card => {
      const rx = gsap.quickTo(card, 'rotationX', { duration: .5, ease: 'power3' });
      const ry = gsap.quickTo(card, 'rotationY', { duration: .5, ease: 'power3' });
      gsap.set(card, { transformPerspective: 800 });
      card.addEventListener('pointermove', e => {
        const r = card.getBoundingClientRect();
        ry(((e.clientX - r.left) / r.width - .5) * 14);
        rx(-((e.clientY - r.top) / r.height - .5) * 14);
      });
      card.addEventListener('pointerleave', () => { rx(0); ry(0); });
    });
  }

  // Filtros: las tarjetas se reordenan animadas con Flip
  $$('.chip').forEach(chip => chip.addEventListener('click', () => {
    const f = chip.dataset.filter;
    $$('.chip').forEach(c => { c.classList.toggle('is-on', c === chip); c.setAttribute('aria-pressed', c === chip); });
    const state = Flip.getState(cards);
    cards.forEach(c => { c.hidden = !(f === 'todo' || c.dataset.type === f); });
    if (reduced) return;
    gsap.set(cards, { opacity: 1, y: 0, rotation: 0 });
    Flip.from(state, {
      duration: .7, ease: 'power3.inOut', stagger: .03, absolute: true,
      onEnter: els => gsap.fromTo(els, { opacity: 0, scale: .8, y: 30 }, { opacity: 1, scale: 1, y: 0, duration: .6, ease: 'back.out(1.6)', stagger: .04 }),
      onComplete: () => ScrollTrigger.refresh()
    });
  }));

  /* ---------------------------------------------------------------
     E. HISTORIA: las palabras se encienden al hacer scroll
     --------------------------------------------------------------- */
  const words = SplitText.create('#story-text', { type: 'words', wordsClass: 'word' });
  if (!reduced) {
    gsap.to(words.words, {
      opacity: 1, stagger: .05, ease: 'none',
      scrollTrigger: { trigger: '#story-text', start: 'top 80%', end: 'bottom 45%', scrub: true }
    });
    gsap.from('#historia-title', { y: 50, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.story', start: 'top 75%' } });
  }

  /* ---------------------------------------------------------------
     F. ORIGEN: mapa con rutas que se dibujan
     --------------------------------------------------------------- */
  const ORIGINS = [
    { name: 'Colombia', where: 'Huila · café', x: 290.3, y: 243.1, text: 'Café lavado de fincas pequeñas en la montaña. Sabe a panela y cacao. Es la base de nuestro espresso.' },
    { name: 'Kenia', where: 'Nyeri · café', x: 602.6, y: 251.2, text: 'Granos de tierra volcánica, frutales y ácidos. Sabe a grosella y limón. Con él hacemos el cold brew.' },
    { name: 'Shanghái', where: 'China · té', x: 837.4, y: 163.3, text: 'Té verde y de jazmín que compramos a casas de té de la ciudad. Lo servimos caliente o con hielo.' }
  ];
  const HOME = { x: 277.3, y: 178.4 }; // Miami

  $('#land').setAttribute('d', window.MAP_DOTS || '');
  const svgNS = 'http://www.w3.org/2000/svg';
  const routes = ORIGINS.map(o => {
    const p = document.createElementNS(svgNS, 'path');
    const mx = (o.x + HOME.x) / 2, my = Math.min(o.y, HOME.y) - Math.hypot(o.x - HOME.x, o.y - HOME.y) * .32;
    p.setAttribute('d', `M${o.x} ${o.y} Q${o.name === 'Colombia' ? mx + 60 : mx} ${o.name === 'Colombia' ? (o.y + HOME.y) / 2 : my} ${HOME.x} ${HOME.y}`);
    p.setAttribute('class', 'route');
    $('#routes').appendChild(p);
    return p;
  });
  const pin = (o, label, cls, dx, dy) => {
    const g = document.createElementNS(svgNS, 'g');
    g.setAttribute('class', 'pin ' + cls);
    g.innerHTML = `<circle class="ring" cx="${o.x}" cy="${o.y}" r="12"/><circle class="core" cx="${o.x}" cy="${o.y}" r="5"/><text x="${o.x + dx}" y="${o.y + dy}">${label}</text>`;
    $('#pins').appendChild(g);
    return g;
  };
  const homePin = pin(HOME, 'Bora · Miami', 'home', -96, -16);
  const pins = ORIGINS.map(o => pin(o, o.name, '', 14, o.name === 'Shanghái' ? -14 : 22));

  $('#steps').innerHTML = ORIGINS.map(o => `<li class="step"><p class="where">${o.where}</p><h3>${o.name}</h3><p>${o.text}</p></li>`).join('');
  const steps = $$('.step');

  if (reduced) {
    steps.forEach(s => s.classList.add('is-on'));
  } else {
    // Los anillos de los puntos laten
    gsap.to('.pin .ring', { scale: 2.2, opacity: 0, duration: 1.8, ease: 'power1.out', repeat: -1, stagger: .4 });
    gsap.set(routes, { drawSVG: '0%' });
    gsap.set([...pins], { opacity: 0, scale: 0, transformOrigin: 'center', transformBox: 'fill-box' });

    const mm = gsap.matchMedia();
    // Pantallas grandes: la sección se queda fija y avanzas por los 3 orígenes
    mm.add('(min-width: 1021px)', () => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: '.origins', start: 'top top', end: '+=220%', scrub: .6, pin: '.origins-pin',
          onUpdate: self => {
            const n = Math.min(2, Math.floor(self.progress * 3.2));
            steps.forEach((s, k) => s.classList.toggle('is-on', k <= n && self.progress > .04));
          }
        }
      });
      tl.from('#land', { opacity: 0, scale: .96, transformOrigin: '50% 50%', duration: .5 })
        .from(homePin, { opacity: 0, duration: .2 }, '<.2');
      ORIGINS.forEach((o, k) => {
        tl.to(pins[k], { opacity: 1, scale: 1, duration: .25, ease: 'back.out(3)' })
          .to(routes[k], { drawSVG: '100%', duration: .7, ease: 'power1.inOut' }, '<.1')
          .to({}, { duration: .3 });
      });
    });
    // Móvil y tableta: todo aparece al llegar, sin fijar la sección
    mm.add('(max-width: 1020px)', () => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: '.origins-map', start: 'top 75%' } });
      tl.from('#land', { opacity: 0, duration: .6 });
      ORIGINS.forEach((o, k) => tl.to(pins[k], { opacity: 1, scale: 1, duration: .3, ease: 'back.out(3)' }).to(routes[k], { drawSVG: '100%', duration: .7 }, '<'));
      steps.forEach(s => ScrollTrigger.create({ trigger: s, start: 'top 80%', onEnter: () => s.classList.add('is-on') }));
    });
  }

  /* ---------------------------------------------------------------
     G. VISÍTANOS: título, datos y mapa
     --------------------------------------------------------------- */
  if (!reduced) {
    const vt = SplitText.create('#visit-title', { type: 'words,chars', mask: 'words' });
    gsap.from(vt.chars, { yPercent: 105, duration: 1, ease: 'power4.out', stagger: .02, scrollTrigger: { trigger: '#visit-title', start: 'top 85%' } });
    gsap.from('.info-block', { y: 40, opacity: 0, duration: .8, ease: 'power3.out', stagger: .12, scrollTrigger: { trigger: '.visit-grid', start: 'top 80%' } });
    gsap.from('.visit-map', { clipPath: 'inset(18% 18% 18% 18% round 120px)', duration: 1.3, ease: 'power3.inOut', scrollTrigger: { trigger: '.visit-map', start: 'top 85%' } });
    gsap.from('.map-pin', { y: -80, opacity: 0, duration: .9, ease: 'bounce.out', delay: .9, scrollTrigger: { trigger: '.visit-map', start: 'top 85%' } });
  }

  /* ---------------------------------------------------------------
     H. Barra de navegación: clara sobre las secciones claras
     (va al final para contar el espacio de la sección fija)
     --------------------------------------------------------------- */
  const nav = $('#nav');
  ['.catalog', '.visit'].forEach(sel => ScrollTrigger.create({
    trigger: sel, start: 'top 40px', end: sel === '.visit' ? 'max' : 'bottom 40px',
    onToggle: self => nav.classList.toggle('is-light', self.isActive)
  }));

  // Recalcula posiciones cuando cargan las fuentes
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
})();
