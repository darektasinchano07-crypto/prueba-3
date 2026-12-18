// Page logic that works with or without WebGL. main.js reads window.umbral.
{
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const ORIGINS = [
    { name: 'Huila, Colombia', alt: '1.700 m', proc: 'Lavado', notes: 'Panela, mandarina, cacao', harvest: 'Mayo' },
    { name: 'Yirgacheffe, Etiopía', alt: '1.950 m', proc: 'Natural', notes: 'Arándano, jazmín, bergamota', harvest: 'Diciembre' },
    { name: 'Cajamarca, Perú', alt: '1.800 m', proc: 'Honey', notes: 'Ciruela, almendra tostada, miel', harvest: 'Julio' }
  ];
  const ROAST = [
    { at: 0, name: 'Verde', temp: '25 °C', notes: 'Huele a hierba y a guisante. Todavía no se puede moler ni beber.' },
    { at: 34, name: 'Claro', temp: '205 °C', notes: 'Flores, té negro y acidez de cítrico. Lo usamos en los filtrados.' },
    { at: 67, name: 'Medio', temp: '218 °C', notes: 'Caramelo, cacao y cuerpo redondo. Es nuestro espresso de la casa.' },
    { at: 100, name: 'Oscuro', temp: '230 °C', notes: 'Chocolate amargo y humo, poca acidez. Solo lo tostamos por encargo.' }
  ];
  const METHODS = [
    { name: 'V60', dose: '15 g de café · 250 ml de agua a 94 °C', steps: [['Moler medio-fino', '15 g'], ['Pre-infusión', '40 ml · 30 s'], ['Verter en círculos', 'hasta 250 ml'], ['Servir', 'a los 3:30']] },
    { name: 'Chemex', dose: '30 g de café · 500 ml de agua a 94 °C', steps: [['Moler medio-grueso', '30 g'], ['Pre-infusión', '60 ml · 45 s'], ['Verter en tres tandas', 'hasta 500 ml'], ['Servir', 'a los 4:30']] },
    { name: 'Espresso', dose: '18 g de café · 36 g en taza a 93 °C', steps: [['Moler fino', '18 g'], ['Compactar', 'nivelado'], ['Extraer', '27 s'], ['Servir', 'al momento']] }
  ];
  const MENU = [
    { name: 'Espresso', desc: 'Tueste medio, 36 g en taza.', price: '1,80 €' },
    { name: 'Cortado', desc: 'Espresso con un dedo de leche templada.', price: '2,10 €' },
    { name: 'Flat white', desc: 'Doble espresso y leche en microespuma.', price: '3,20 €' },
    { name: 'Filtrado del día', desc: 'V60 con el lote de la semana, tueste claro.', price: '3,50 €' }
  ];
  // [label, days (0=domingo), open, close] in Madrid time
  const HOURS = [
    ['Lunes a viernes', [1, 2, 3, 4, 5], '07:30', '19:00'],
    ['Sábado', [6], '08:30', '20:00'],
    ['Domingo', [0], '09:00', '15:00']
  ];
  const SLOTS = ['08:30', '09:30', '10:30', '11:00', '12:00', '13:00', '16:00', '17:00', '18:00'];

  const state = {
    s: 0, locals: [], origin: 0, roast: 0, roastTouched: false, method: 0, menu: 0, menuHover: -1,
    guests: 2, hour: 12, open: true, reduce: matchMedia('(prefers-reduced-motion: reduce)').matches,
    ORIGINS, MENU, METHODS, listeners: {}
  };
  const emit = (k, v) => (state.listeners[k] || []).forEach(f => f(v));
  state.on = (k, f) => ((state.listeners[k] ||= []).push(f));
  window.umbral = state;
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', e => { state.reduce = e.matches; });

  /* ---------- reveal ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && e.target.classList.add('in')), { threshold: 0.15 });
  $$('.reveal').forEach(el => io.observe(el));

  /* ---------- origins ---------- */
  const facts = $('#originFacts');
  function setOrigin(i) {
    state.origin = i;
    const o = ORIGINS[i];
    facts.innerHTML = [['Altura', o.alt], ['Proceso', o.proc], ['En taza', o.notes], ['Cosecha', o.harvest]]
      .map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('');
    $$('[data-origin]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.origin === i)));
    emit('origin', i);
  }
  $$('[data-origin]').forEach(b => b.addEventListener('click', () => setOrigin(+b.dataset.origin)));
  state.setOrigin = setOrigin;
  setOrigin(0);

  /* ---------- roast ---------- */
  const roast = $('#roast'), roastOut = $('#roastOut');
  function stageOf(v) { return v < 17 ? 0 : v < 50 ? 1 : v < 84 ? 2 : 3; }
  let lastStage = -1;
  function setRoast(v, fromUser) {
    state.roast = v;
    if (fromUser) state.roastTouched = true;
    if (+roast.value !== Math.round(v)) roast.value = Math.round(v);
    const st = stageOf(v);
    if (st !== lastStage) {
      lastStage = st;
      const r = ROAST[st];
      roastOut.innerHTML = `<b>${r.name}</b>, unos ${r.temp}. ${esc(r.notes)}`;
    }
  }
  roast.addEventListener('input', () => setRoast(+roast.value, true));
  setRoast(0);

  /* ---------- brew methods ---------- */
  const stepsEl = $('#steps'), doseEl = $('#dose');
  function setMethod(i) {
    state.method = i;
    const m = METHODS[i];
    doseEl.textContent = m.dose;
    stepsEl.innerHTML = m.steps.map(([a, b]) => `<li><span>${esc(a)}</span><small>${esc(b)}</small></li>`).join('');
    $$('[data-method]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.method === i)));
    lastStep = -1;
    state.refresh?.();
    emit('method', i);
  }
  let lastStep = -1;
  $$('[data-method]').forEach(b => b.addEventListener('click', () => setMethod(+b.dataset.method)));
  setMethod(0);

  /* ---------- menu ---------- */
  const menuList = $('#menuList');
  menuList.innerHTML = MENU.map((m, i) => `<li><button type="button" data-cup="${i}" aria-pressed="${i === 0}"><span class="n">${esc(m.name)}</span><span class="p">${esc(m.price)}</span><span class="d">${esc(m.desc)}</span></button></li>`).join('');
  function setMenu(i) {
    state.menu = i;
    $$('[data-cup]').forEach(b => { const on = +b.dataset.cup === i; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
  }
  $$('[data-cup]').forEach(b => {
    b.addEventListener('click', () => setMenu(+b.dataset.cup));
    b.addEventListener('pointerenter', () => { state.menuHover = +b.dataset.cup; });
    b.addEventListener('pointerleave', () => { state.menuHover = -1; });
    b.addEventListener('focus', () => setMenu(+b.dataset.cup));
  });
  state.setMenu = setMenu;
  setMenu(0);

  /* ---------- hours, live in Madrid ---------- */
  const hoursEl = $('#hours'), live = $('#live');
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const toMin = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  function madridNow() {
    const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
    const g = t => parts.find(p => p.type === t)?.value;
    return { day: DAYS.indexOf(g('weekday')), h: +g('hour'), m: +g('minute') };
  }
  function tickHours() {
    const now = madridNow();
    const mins = now.h * 60 + now.m;
    state.hour = now.h + now.m / 60;
    const row = HOURS.find(r => r[1].includes(now.day));
    const open = row && mins >= toMin(row[2]) && mins < toMin(row[3]);
    state.open = !!open;
    hoursEl.innerHTML = HOURS.map(r => `<tr class="${r === row ? 'today' : ''}"><td>${r[0]}</td><td>${r[2]} – ${r[3]}</td></tr>`).join('');
    const clock = `${String(now.h).padStart(2, '0')}:${String(now.m).padStart(2, '0')}`;
    let msg;
    if (open) msg = `Ahora en Madrid son las ${clock}. Abierto, cerramos a las ${row[3]}.`;
    else {
      let next = null;
      for (let k = 0; k < 8 && !next; k++) {
        const d = (now.day + k) % 7, r = HOURS.find(x => x[1].includes(d));
        if (r && (k > 0 || mins < toMin(r[2]))) next = { k, t: r[2] };
      }
      const when = next.k === 0 ? 'hoy' : next.k === 1 ? 'mañana' : 'el ' + ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'][(now.day + next.k) % 7];
      msg = `Ahora en Madrid son las ${clock}. Cerrado, abrimos ${when} a las ${next.t}.`;
    }
    live.classList.toggle('open', !!open);
    live.innerHTML = `<i aria-hidden="true"></i><span>${msg}</span>`;
  }
  tickHours();
  setInterval(tickHours, 30000);

  /* ---------- booking ---------- */
  const form = $('#book'), bDate = $('#bDate'), bTime = $('#bTime'), gOut = $('#gOut'), gIn = $('#bGuests'), summary = $('#summary'), done = $('#done');
  bTime.innerHTML = SLOTS.map(s => `<option>${s}</option>`).join('');
  bTime.value = '10:30';
  const pad = n => String(n).padStart(2, '0');
  const today = new Date();
  const localISO = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  bDate.min = localISO(today);
  const tomorrow = new Date(today); tomorrow.setDate(today.getDate() + 1);
  bDate.value = localISO(tomorrow);
  function nextSaturday() { const d = new Date(today); d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7 || 7)); return d; }

  function setGuests(n, quiet) {
    n = Math.max(1, Math.min(form.kind.value === 'cata' ? 8 : 6, n));
    state.guests = n;
    gOut.textContent = n;
    if (String(gIn.value) !== String(n)) { gIn.value = n; if (!quiet) gIn.dispatchEvent(new Event('input', { bubbles: true })); }
    updateSummary();
  }
  function updateSummary() {
    const cata = form.kind.value === 'cata';
    if (cata) {
      const [y, m, d] = bDate.value.split('-').map(Number);
      if (bDate.value && new Date(y, m - 1, d).getDay() !== 6) bDate.value = localISO(nextSaturday());
      bTime.value = '11:00';
    }
    bTime.disabled = cata;
    const [y, m, d] = (bDate.value || localISO(tomorrow)).split('-').map(Number);
    const date = new Date(y, m - 1, d).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
    const who = state.guests === 1 ? '1 persona' : `${state.guests} personas`;
    summary.textContent = cata
      ? `Cata guiada el ${date} a las 11:00, ${who}. Total: ${state.guests * 18} €.`
      : `Mesa en la barra el ${date} a las ${bTime.value}, ${who}.`;
    done.hidden = true;
  }
  $('#gMinus').addEventListener('click', () => setGuests(state.guests - 1));
  $('#gPlus').addEventListener('click', () => setGuests(state.guests + 1));
  gIn.addEventListener('input', () => setGuests(+gIn.value || 2, true));
  [bDate, bTime, ...$$('input[name=kind]')].forEach(el => el.addEventListener('change', () => { setGuests(state.guests, true); updateSummary(); }));
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!bDate.value) { bDate.focus(); return; }
    done.hidden = false;
    done.textContent = `Lo tienes preparado: ${summary.textContent} Esto es una demostración, así que no se ha enviado ninguna reserva.`;
    emit('booked');
  });
  setGuests(2, true);

  /* ---------- scroll position as a scene index ---------- */
  const scenes = $$('.scene');
  const railLinks = $$('.rail a');
  const bar = $('.bar');
  let centers = [], tops = [], heights = [];
  function measure() {
    centers = scenes.map(s => s.offsetTop + s.offsetHeight / 2);
    tops = scenes.map(s => s.offsetTop);
    heights = scenes.map(s => s.offsetHeight);
  }
  let current = -1;
  function onScroll() {
    const y = scrollY + innerHeight / 2;
    let s = 0;
    if (y <= centers[0]) s = 0;
    else if (y >= centers[centers.length - 1]) s = centers.length - 1;
    else for (let i = 0; i < centers.length - 1; i++) if (y < centers[i + 1]) { s = i + (y - centers[i]) / (centers[i + 1] - centers[i]); break; }
    state.s = s;
    state.locals = tops.map((t, i) => Math.min(1, Math.max(0, (y - t) / heights[i])));
    const idx = Math.round(s);
    if (idx !== current) {
      current = idx;
      railLinks.forEach((a, i) => { a.classList.toggle('on', i === idx); if (i === idx) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current'); });
    }
    bar.classList.toggle('on', scrollY > innerHeight * 0.6);
    // follow the scroll in the roast scene until the visitor takes over
    if (!state.roastTouched) setRoast(Math.min(100, Math.max(0, (state.locals[3] - 0.25) / 0.5 * 100)));
    const step = Math.min(3, Math.max(0, Math.floor((state.locals[4] - 0.25) / 0.5 * 4)));
    if (step !== lastStep) { lastStep = step; $$('#steps li').forEach((li, i) => li.classList.toggle('on', i <= step && state.locals[4] > 0.25)); }
    if (state.locals[4] <= 0.25 && lastStep !== -2) { lastStep = -2; $$('#steps li').forEach(li => li.classList.remove('on')); }
    const r = state.locals[7];
    $$('#route li').forEach((li, i) => li.classList.toggle('on', r > 0.28 + i * 0.12));
  }
  state.refresh = onScroll;
  measure();
  onScroll();
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => { measure(); onScroll(); });
  addEventListener('load', () => { measure(); onScroll(); });
  new ResizeObserver(() => { measure(); onScroll(); }).observe(document.body);
}
