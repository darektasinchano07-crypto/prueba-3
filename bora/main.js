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

  // mode: 'static' dibuja sin animar (antes de entrar por el arco)
  function show(i, mode) {
    if (i === current) return;
    const first = mode === 'first';
    current = i;
    const d = FEATURED[i];
    [...thumbsEl.children].forEach((b, k) => b.setAttribute('aria-pressed', k === i));

    // Texto gigante de fondo (se repite para que el bucle no se corte)
    const word = d.name.replace('Shake de ', '');
    marquee.innerHTML = Array.from({ length: 8 }, () => `<span>${word}</span>`).join('');

    if (reduced || mode === 'static') {
      setTheme(d, 0);
      cupFloat.innerHTML = cupSVG(d.cup);
      setText(d);
      setBuy(d, false);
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
      setBuy(d, true);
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

  /* Tamaños S, M y L (solo batidos) y precio */
  const sizesEl = $('#sizes');
  const sizeBtns = $$('button', sizesEl);
  const glide = $('.size-glide', sizesEl);
  const priceEl = $('#price');
  const ozEl = $('#oz');
  const priceNow = { v: FEATURED[0].price };
  const SCALE = [.8, .9, 1]; // el vaso crece con el tamaño

  function setBuy(d, animate) {
    const has = !!d.sizes;
    sizesEl.classList.toggle('is-off', !has);
    sizesEl.setAttribute('aria-hidden', !has);
    sizeBtns.forEach(b => { b.tabIndex = has ? 0 : -1; });
    pickSize(has ? 1 : -1, d, animate);
  }

  function pickSize(k, d, animate) {
    const [oz, price] = k >= 0 ? d.sizes[k] : [d.oz, d.price];
    sizeBtns.forEach((b, j) => b.setAttribute('aria-checked', j === k));
    ozEl.textContent = oz + ' oz';
    const dur = animate && !reduced ? 1 : 0;
    if (k >= 0) {
      const b = sizeBtns[k];
      gsap.to(glide, { x: b.offsetLeft, width: b.offsetWidth, duration: dur * .5, ease: 'back.out(1.6)' });
    }
    // El precio cuenta hasta el nuevo valor
    gsap.to(priceNow, { v: price, duration: dur * .6, ease: 'power2.out', onUpdate: () => { priceEl.textContent = '$' + priceNow.v.toFixed(2); } });
    gsap.to(cupWrap, { scale: k >= 0 ? SCALE[k] : 1, transformOrigin: '50% 92%', duration: dur * .9, ease: 'back.out(1.8)' });
  }

  sizeBtns.forEach((b, k) => b.addEventListener('click', () => pickSize(k, FEATURED[current], true)));
  sizesEl.addEventListener('keydown', e => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const now = sizeBtns.findIndex(b => b.getAttribute('aria-checked') === 'true');
    const next = Math.max(0, Math.min(2, now + (e.key === 'ArrowRight' ? 1 : -1)));
    sizeBtns[next].focus();
    pickSize(next, FEATURED[current], true);
  });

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

  /* ---------------------------------------------------------------
     B2. ENTRADA: BORA en grande y la portada se abre en forma de arco
     --------------------------------------------------------------- */
  const stage = $('#hero-stage');
  const intro = $('.intro');
  show(0, 'static');

  // Lo que entra cuando se abre el arco (una sola vez)
  let entered = false;
  function enterHero() {
    if (entered || reduced) return;
    entered = true;
    const d = FEATURED[current];
    swap = gsap.timeline();
    makeParticles(d, true);
    enterCup(cupFloat.querySelector('svg'), true);
    enterText(true);
    gsap.from('.hero-kicker, .ing-title, .buy, .hero-copy .btn', { y: 20, opacity: 0, duration: .8, ease: 'power3.out', stagger: .08, delay: .3 });
    gsap.from('.pick-title, .thumb, .pick-hint', { x: 40, opacity: 0, duration: .8, ease: 'power3.out', stagger: .06, delay: .35 });
  }

  if (reduced) {
    intro.hidden = true;
  } else {
    const letters = SplitText.create('#intro-name', { type: 'chars' }).chars;
    const phone = matchMedia('(max-width: 680px)').matches;
    // El arco empieza pequeño, como una puerta al fondo de la pantalla.
    // Se mide en píxeles porque la portada puede ser más alta que la pantalla.
    const side = phone ? 18 : 37, r = phone ? '40vw' : '14vw';
    // En ordenador el arco baja hasta el borde; en el móvil enmarca el vaso
    const archBottom = () => {
      if (!phone) return Math.min(stage.offsetHeight, innerHeight);
      const d = $('#hero-drink');
      return d.offsetTop + d.offsetHeight;
    };
    const archAt = top => `inset(${Math.round(top)}px ${side}% ${Math.round(stage.offsetHeight - archBottom())}px ${side}% round ${r} ${r} 0vw 0vw)`;
    const arch = () => archAt(phone ? Math.max(innerHeight * .2, archBottom() - innerHeight * .36) : innerHeight * .46);
    const open = 'inset(0px 0% 0px 0% round 0vw 0vw 0vw 0vw)';
    gsap.set('.nav .brand', { opacity: 0 });

    // Al cargar: las letras suben y la puerta se abre un poco
    gsap.from(letters, { yPercent: 115, rotation: i => (i - 1.5) * 10, opacity: 0, duration: 1.3, ease: 'expo.out', stagger: .08, delay: .15 });
    gsap.fromTo(stage, { clipPath: archAt(archBottom()) }, { clipPath: arch(), duration: 1.4, ease: 'expo.out', delay: .45 });
    gsap.from('.intro-line, .intro-hint', { y: 20, opacity: 0, duration: .9, ease: 'power3.out', stagger: .1, delay: .8 });
    gsap.from('.nav nav, .nav .btn', { y: -24, opacity: 0, duration: .8, ease: 'power3.out', stagger: .08, delay: .2 });

    // Al hacer scroll: el arco crece hasta llenar la pantalla
    // y las letras salen hacia fuera dibujando un arco
    const tl = gsap.timeline({
      scrollTrigger: { trigger: '.hero', start: 'top top', end: '+=140%', scrub: .8, pin: true, anticipatePin: 1, invalidateOnRefresh: true }
    });
    tl.fromTo(stage, { clipPath: arch }, { clipPath: open, ease: 'power2.inOut', duration: 1, immediateRender: false }, 0)
      .to(letters, {
        x: i => (i - 1.5) * (phone ? 30 : 42) + 'vw',
        y: i => -(2.2 - Math.abs(i - 1.5)) * 22 + 'vh',
        rotation: i => (i - 1.5) * 38,
        scale: 1.5, opacity: 0, ease: 'power2.in', duration: .75
      }, 0)
      .to('.intro-line, .intro-hint', { y: -30, opacity: 0, duration: .25 }, 0)
      .to('.nav .brand', { opacity: 1, duration: .15 }, .85)
      .call(enterHero, null, .7)
      .to({}, { duration: .25 }); // un respiro con la portada abierta antes de seguir
  }

  // Al seguir bajando, la portada se aleja y la carta la tapa
  if (!reduced) {
    gsap.to(stage, {
      scale: .92, opacity: .4, ease: 'none',
      scrollTrigger: { trigger: '.catalog', start: 'top bottom', end: 'top top', scrub: true }
    });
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
     E. EL LOCAL: ilustración que se enciende y se mueve con el scroll
     --------------------------------------------------------------- */
  $('#place-art').innerHTML = placeArtSVG();
  if (!reduced) {
    const art = $('#place-art svg');
    const q = sel => art.querySelectorAll(sel);
    const tl = gsap.timeline({ scrollTrigger: { trigger: '.place', start: 'top 65%' } });
    tl.from('#place-art', { clipPath: 'inset(100% 0% 0% 0% round 50% 50% 0% 0%)', duration: 1.3, ease: 'power3.inOut' })
      .from('.place-copy > *', { y: 34, opacity: 0, duration: .8, ease: 'power3.out', stagger: .1 }, 0)
      .from(q('.lights ellipse'), { opacity: 0, duration: .5, stagger: .18 }, '-=.4')
      // El letrero parpadea al encenderse
      .fromTo(q('.sign-halo'), { opacity: 0 }, { keyframes: [{ opacity: .9, duration: .06 }, { opacity: .1, duration: .1 }, { opacity: 1, duration: .05 }, { opacity: .25, duration: .14 }, { opacity: 1, duration: .35 }] }, '-=.2')
      .from(q('.fridge-light, .bar-glow'), { opacity: .15, duration: .5 }, '<')
      .from(q('.bottle'), { scaleY: 0, transformOrigin: '50% 100%', duration: .45, ease: 'back.out(2.4)', stagger: { each: .018, from: 'random' } }, '<')
      .from(q('.pastry'), { scale: 0, transformOrigin: '50% 50%', duration: .5, ease: 'back.out(3)', stagger: .07 }, '-=.6')
      .from(q('.layer-front'), { opacity: 0, duration: .8 }, .5);

    // Parallax: cada capa se mueve distinto al hacer scroll
    q('[data-depth]').forEach(g => {
      const d = +g.dataset.depth;
      gsap.fromTo(g, { y: d * 60 }, { y: -d * 60, ease: 'none', scrollTrigger: { trigger: '.place', start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    // Las plantas se mecen y el letrero tiembla de vez en cuando
    gsap.to(q('.plant .leaves'), { rotation: 5, transformOrigin: '50% 100%', duration: 2.4, ease: 'sine.inOut', yoyo: true, repeat: -1, stagger: .6 });
    gsap.timeline({ repeat: -1, repeatDelay: 5, delay: 4 }).to(q('.sign-halo'), { opacity: .3, duration: .05 }).to(q('.sign-halo'), { opacity: 1, duration: .08 }).to(q('.sign-halo'), { opacity: .5, duration: .05 }).to(q('.sign-halo'), { opacity: 1, duration: .2 });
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
    g.innerHTML = `<circle class="core" cx="${o.x}" cy="${o.y}" r="5"/><text x="${o.x + dx}" y="${o.y + dy}">${label}</text>`;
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
    gsap.set(routes, { drawSVG: '0%' });
    // Cada punto crece desde su sitio exacto en el mapa
    pins.forEach((p, k) => gsap.set(p, { opacity: 0, scale: 0, svgOrigin: `${ORIGINS[k].x} ${ORIGINS[k].y}` }));

    const mm = gsap.matchMedia();
    // Pantallas grandes: la sección se queda fija y avanzas por los 3 orígenes
    mm.add('(min-width: 1021px)', () => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: '.origins', start: 'top top', end: '+=220%', scrub: .6, pin: '.origins-pin',
          onUpdate: self => {
            const n = Math.min(2, Math.floor(self.progress * 3.2));
            steps.forEach((s, k) => { s.classList.toggle('is-on', k <= n && self.progress > .04); s.classList.toggle('is-current', k === n); });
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
  const S = window.STREET;
  const street = $('#street');
  street.setAttribute('viewBox', `0 0 ${S.w} ${S.h}`);
  street.setAttribute('preserveAspectRatio', 'xMidYMid slice');
  const [px, py] = S.pin;
  street.innerHTML = `
    <rect class="m-land" width="${S.w}" height="${S.h}"/>
    <path class="m-park" d="${S.park}"/>
    <path class="m-water" d="${S.water}"/>
    ${['path', 'service', 'minor', 'mid', 'major'].map(k => `<path class="m-road m-${k}" d="${S.roads[k] || ''}"/>`).join('')}
    <path class="m-grand" d="${S.grand}"/>
    <g class="m-labels">${S.labels.map((l, i) => `<path id="street-l${i}" d="${l.d}" fill="none"/><text><textPath href="#street-l${i}" startOffset="50%" text-anchor="middle">${l.name}</textPath></text>`).join('')}</g>
    <text class="m-bay" x="${S.w * .78}" y="${S.h * .8}" text-anchor="middle">Bahía de Biscayne</text>
    <g class="m-pin" transform="translate(${px} ${py})"><g class="m-pin-in">
      <path d="M0 0 L-12 -20 H-58 a14 14 0 0 1 -14 -14 V-66 a14 14 0 0 1 14 -14 H58 a14 14 0 0 1 14 14 V-34 a14 14 0 0 1 -14 14 H12 Z"/>
      <text x="0" y="-41" text-anchor="middle">BORA</text>
      <circle r="6"/>
    </g></g>`;

  // Que el texto del mapa se lea igual de grande en cualquier pantalla
  const fitMap = () => {
    const r = street.getBoundingClientRect();
    if (!r.width) return;
    const k = Math.max(r.width / S.w, r.height / S.h); // escala del dibujo en pantalla
    street.style.setProperty('--label', (13 / k).toFixed(1) + 'px');
    $('.m-pin-in', street).setAttribute('transform', `scale(${Math.min(1.8, .8 / k).toFixed(2)})`);
  };
  const mapResize = new ResizeObserver(fitMap);
  mapResize.observe(street);

  if (!reduced) {
    // Calles que se dibujan, agua y parques que aparecen y el pin que cae
    gsap.set(street.querySelectorAll('.m-road'), { drawSVG: '0%' });
    const mt = gsap.timeline({ scrollTrigger: { trigger: '.visit-map', start: 'top 80%' } });
    mt.from('.visit-map', { clipPath: 'inset(18% 18% 18% 18% round 120px)', duration: 1.3, ease: 'power3.inOut' })
      .from(street.querySelectorAll('.m-water, .m-park'), { opacity: 0, duration: .8 }, .3)
      .to(street.querySelector('.m-major'), { drawSVG: '100%', duration: 1.1, ease: 'power2.inOut' }, .4)
      .from(street.querySelector('.m-grand'), { drawSVG: '0%', duration: 1.2, ease: 'power2.inOut' }, 1.2)
      .to(street.querySelector('.m-mid'), { drawSVG: '100%', duration: 1.2, ease: 'power2.inOut' }, .6)
      .to(street.querySelectorAll('.m-minor, .m-service, .m-path'), { drawSVG: '100%', duration: 1.8, ease: 'power1.inOut' }, .7)
      .from(street.querySelectorAll('.m-labels text, .m-bay'), { opacity: 0, duration: .6, stagger: .08 }, 1.6)
      .from('.m-pin', { y: -160, opacity: 0, duration: 1, ease: 'bounce.out' }, 1.5);
    // Zoom suave mientras bajas
    gsap.fromTo(street, { scale: 1.18 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.visit-map', start: 'top bottom', end: 'bottom 60%', scrub: true } });
  }

  if (!reduced) {
    const vt = SplitText.create('#visit-title', { type: 'words,chars', mask: 'words' });
    gsap.from(vt.chars, { yPercent: 105, duration: 1, ease: 'power4.out', stagger: .02, scrollTrigger: { trigger: '#visit-title', start: 'top 85%' } });
    gsap.from('.info-block', { y: 40, opacity: 0, duration: .8, ease: 'power3.out', stagger: .12, scrollTrigger: { trigger: '.visit-grid', start: 'top 80%' } });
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
