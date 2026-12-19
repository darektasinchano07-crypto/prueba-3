/* ===================================================================
   drinks.js: los datos de las bebidas y el dibujo de cada vaso.
   Cada bebida se dibuja en SVG (código, no foto), así podemos
   animar el líquido, el hielo y los colores.
   Para usar fotos reales más adelante, cambia cupSVG() por un <img>.
   =================================================================== */

/* ---------- 1. Las 4 bebidas destacadas de la portada (precios de ejemplo) ----------
   Los batidos tienen tamaños S, M y L en sizes; las demás, un solo tamaño. */
window.FEATURED = [
  {
    id: 'matcha',
    name: 'Iced Matcha',
    desc: 'Matcha batido a mano sobre leche fría y hielo. Suave, verde y apenas dulce.',
    ingredients: ['Matcha ceremonial', 'Leche entera o de avena', 'Hielo', 'Sirope de vainilla'],
    sizes: [[12, 4.95], [16, 5.75], [20, 6.50]], // tamaño S, M y L: onzas y precio
    theme: { bg: '#0d1710', glow: '#2f4a23', accent: '#a9cf6e' },
    cup: { kind: 'iced', stops: [['0', '#7fae45'], ['.42', '#9cc764'], ['.6', '#d9e6bf'], ['1', '#eef2e2']], ice: true, straw: '#a9cf6e' },
    particles: ['ice', 'leaf', 'ice', 'leaf', 'ice', 'powder', 'leaf']
  },
  {
    id: 'coffee',
    name: 'Iced Coffee',
    desc: 'Doble espresso de Colombia sobre leche fría. Se mezcla solo mientras lo miras.',
    ingredients: ['Doble espresso de Huila', 'Leche fría', 'Hielo', 'Azúcar de caña, opcional'],
    sizes: [[12, 4.50], [16, 5.25], [20, 5.95]],
    theme: { bg: '#150e09', glow: '#4a2c18', accent: '#d9a46c' },
    cup: { kind: 'iced', stops: [['0', '#3d2213'], ['.3', '#6f4226'], ['.58', '#c49a70'], ['1', '#f0e4d2']], ice: true, marble: true, straw: '#1d1410' },
    particles: ['bean', 'ice', 'bean', 'bean', 'ice', 'bean', 'ice']
  },
  {
    id: 'pistachio',
    name: 'Shake de Pistacho',
    desc: 'Crema de pistacho, helado de vainilla y leche, batidos hasta quedar espesos.',
    ingredients: ['Crema de pistacho', 'Helado de vainilla', 'Leche', 'Nata montada', 'Pistacho troceado'],
    sizes: [[12, 6.50], [16, 7.50], [20, 8.50]], // tamaño S, M y L: onzas y precio
    theme: { bg: '#11150b', glow: '#3c4721', accent: '#c7d78c' },
    cup: { kind: 'shake', stops: [['0', '#c9d891'], ['.5', '#bccd7f'], ['1', '#a9bd69']], cream: '#f4f1e4', crumbs: '#7f9a3c', straw: '#e7d9b4' },
    particles: ['pistachio', 'pistachio', 'crumb', 'pistachio', 'crumb', 'pistachio', 'crumb']
  },
  {
    id: 'maracuya',
    name: 'Shake de Maracuyá',
    desc: 'Pulpa de maracuyá con yogur y hielo. Ácido, frío y con sus semillas.',
    ingredients: ['Pulpa de maracuyá', 'Yogur natural', 'Hielo', 'Miel', 'Nata montada'],
    sizes: [[12, 6.25], [16, 7.25], [20, 8.25]],
    theme: { bg: '#1a1007', glow: '#5a3410', accent: '#f4b63c' },
    cup: { kind: 'shake', stops: [['0', '#f7c74c'], ['.55', '#f3a83a'], ['1', '#e9852b']], cream: '#fbf3df', seeds: true, straw: '#3a2414' },
    particles: ['passion', 'seed', 'passion', 'seed', 'seed', 'passion', 'seed']
  }
];

/* ---------- 2. La carta completa (catálogo). Precios de ejemplo ---------- */
const hot = (top, crema, art) => ({ kind: 'mug', top, crema, art });
window.MENU = [
  { name: 'Espresso', type: 'cafe', note: 'Corto e intenso. Colombia Huila.', price: 3.25, cup: hot('#3a1f10', '#a86a3c') },
  { name: 'Americano', type: 'cafe', note: 'Espresso alargado con agua caliente.', price: 3.75, cup: hot('#2e180c', '#7a4a28') },
  { name: 'Cappuccino', type: 'cafe', note: 'Espresso, leche y mucha espuma.', price: 4.75, cup: hot('#c9a27a', '#efe2cc', 'heart') },
  { name: 'Flat White', type: 'cafe', note: 'Doble espresso y leche sedosa.', price: 4.95, cup: hot('#b58357', '#e8d3b8', 'tulip') },
  { name: 'Cold Brew', type: 'cafe', note: 'Café de Kenia en frío durante 18 horas.', price: 5.25, cup: { kind: 'iced', stops: [['0', '#2a160b'], ['1', '#4a2814']], ice: true, straw: '#1d1410' } },
  { name: 'Caramel Latte frío', type: 'cafe', note: 'Espresso, leche, caramelo y hielo.', price: 5.75, cup: { kind: 'iced', stops: [['0', '#8a5530'], ['.45', '#c48d58'], ['1', '#f1e1c8']], ice: true, marble: true, straw: '#d9a46c' } },
  { name: 'Mocha frío', type: 'cafe', note: 'Espresso con chocolate y leche.', price: 5.95, cup: { kind: 'iced', stops: [['0', '#3b2216'], ['.5', '#6b4130'], ['1', '#b78b70']], ice: true, straw: '#f0e4d2' } },
  { name: 'Té de jazmín', type: 'te', note: 'Té verde con flor de jazmín, de Shanghái.', price: 3.95, cup: hot('#d9b25a', '#ecd28a') },
  { name: 'Matcha latte caliente', type: 'te', note: 'Matcha batido con leche caliente.', price: 5.25, cup: hot('#8fb85a', '#d9e6bf', 'heart') },
  { name: 'Chai latte', type: 'te', note: 'Té negro con especias y leche.', price: 4.95, cup: hot('#b98a5e', '#e6cfae') },
  { name: 'Hibisco frío', type: 'te', note: 'Flor de hibisco, limón y hielo.', price: 4.25, cup: { kind: 'iced', stops: [['0', '#9c1f3a'], ['1', '#c9364f']], ice: true, straw: '#f0e4d2' } },
  { name: 'Té verde frío', type: 'te', note: 'Té verde de Shanghái con limón.', price: 4.25, cup: { kind: 'iced', stops: [['0', '#c9b65a'], ['1', '#e2d48c']], ice: true, straw: '#a9cf6e' } },
  { name: 'Shake de fresa', type: 'shake', note: 'Fresa natural, helado y leche.', price: 6.50, cup: { kind: 'shake', stops: [['0', '#f2a3b0'], ['1', '#e27a8e']], cream: '#fbf1ee', straw: '#c9364f' } },
  { name: 'Shake de mango', type: 'shake', note: 'Mango maduro, yogur y hielo.', price: 6.50, cup: { kind: 'shake', stops: [['0', '#ffc24d'], ['1', '#f59a2e']], cream: '#fbf3df', straw: '#2e7d4f' } },
  { name: 'Shake de coco', type: 'shake', note: 'Leche de coco, helado y coco rallado.', price: 6.75, cup: { kind: 'shake', stops: [['0', '#f6f0e4'], ['1', '#e5dccb']], cream: '#ffffff', crumbs: '#d8ccb3', straw: '#7a4a28' } },
  { name: 'Shake de cacao', type: 'shake', note: 'Cacao, helado de vainilla y leche.', price: 6.75, cup: { kind: 'shake', stops: [['0', '#6b4130'], ['1', '#4a2a1d']], cream: '#f4eadb', crumbs: '#3a2216', straw: '#f0e4d2' } }
];

/* ---------- 3. Dibujar un vaso en SVG ---------- */
let uidCounter = 0;
window.cupSVG = function (cup) {
  const id = 'c' + (++uidCounter);
  return cup.kind === 'mug' ? mugSVG(cup, id) : icedSVG(cup, id);
};

function icedSVG(cup, id) {
  const shake = cup.kind === 'shake';
  const top = shake ? 150 : 128; // dónde empieza el líquido
  const stops = cup.stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('');

  // Cubos de hielo
  const ice = cup.ice ? [
    [70, 132, 52, -12], [128, 120, 56, 9], [186, 136, 50, -6], [96, 182, 46, 18], [160, 190, 48, -16], [118, 240, 40, 8]
  ].map(([x, y, s, r]) => `<rect class="ice" x="${x}" y="${y}" width="${s}" height="${s}" rx="9" transform="rotate(${r} ${x + s / 2} ${y + s / 2})"/>`).join('') : '';

  // Vetas de leche para el café
  const marble = cup.marble ? `
    <path class="marble" d="M60 250 C110 230 120 300 170 280 S230 250 250 290" />
    <path class="marble" d="M70 320 C120 300 140 360 190 330 S240 320 245 350" />
    <path class="marble thin" d="M90 215 C130 200 150 250 200 230" />` : '';

  // Semillas de maracuyá
  const seeds = cup.seeds ? Array.from({ length: 22 }, (_, i) => {
    const x = 70 + ((i * 47) % 160), y = 170 + ((i * 71) % 230);
    return `<ellipse class="seed" cx="${x}" cy="${y}" rx="4" ry="5.5" transform="rotate(${(i * 37) % 180} ${x} ${y})"/>`;
  }).join('') : '';

  const lid = shake ? `
    <path class="lid" d="M38 100 C38 40 262 40 262 100 Z"/>
    <path class="cream" fill="${cup.cream}" d="M52 104 C50 74 82 62 100 72 C108 46 150 40 166 62 C186 46 224 60 222 84 C246 84 252 100 248 106 Z"/>
    ${cup.crumbs ? [[96, 74], [130, 60], [150, 78], [182, 70], [208, 88], [118, 90], [168, 92]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="${cup.crumbs}"/>`).join('') : ''}
    ${cup.seeds ? [[110, 80], [140, 66], [170, 82], [196, 76]].map(([x, y]) => `<ellipse class="seed" cx="${x}" cy="${y}" rx="4" ry="5.5"/>`).join('') : ''}` : '';

  return `
<svg class="cup" viewBox="0 0 300 480" role="img" aria-hidden="true">
  <defs>
    <linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1">${stops}</linearGradient>
    <clipPath id="${id}k"><path d="M46 ${shake ? 104 : 96} L254 ${shake ? 104 : 96} L222 440 L78 440 Z"/></clipPath>
    <linearGradient id="${id}s" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".0"/><stop offset=".15" stop-color="#fff" stop-opacity=".35"/><stop offset=".3" stop-color="#fff" stop-opacity="0"/></linearGradient>
  </defs>
  <ellipse class="shadow" cx="150" cy="452" rx="98" ry="12"/>
  <line class="straw" x1="168" y1="430" x2="${shake ? 214 : 206}" y2="${shake ? -6 : 8}" stroke="${cup.straw}"/>
  <g clip-path="url(#${id}k)">
    <g class="liquid">
      <rect x="30" y="${top}" width="240" height="${440 - top}" fill="url(#${id}g)"/>
      <path class="surface" d="M30 ${top} Q90 ${top - 8} 150 ${top} T270 ${top} V${top + 10} H30 Z" fill="#fff" opacity=".12"/>
      ${marble}${seeds}
    </g>
    ${ice}
  </g>
  <path class="glass" d="M46 ${shake ? 104 : 96} L254 ${shake ? 104 : 96} L222 440 L78 440 Z"/>
  <path d="M46 ${shake ? 104 : 96} L254 ${shake ? 104 : 96} L222 440 L78 440 Z" fill="url(#${id}s)"/>
  ${shake ? lid : ''}
  <rect class="rim" x="38" y="${shake ? 98 : 88}" width="224" height="12" rx="6"/>
</svg>`;
}

function mugSVG(cup, id) {
  const art = cup.art === 'heart'
    ? `<path d="M150 268 C140 252 116 258 122 274 C126 284 142 290 150 298 C158 290 174 284 178 274 C184 258 160 252 150 268Z" fill="${cup.crema}" opacity=".95"/>`
    : cup.art === 'tulip'
      ? `<ellipse cx="150" cy="274" rx="30" ry="9" fill="${cup.crema}"/><ellipse cx="150" cy="262" rx="18" ry="6" fill="${cup.crema}" opacity=".85"/>`
      : '';
  return `
<svg class="cup mug" viewBox="0 0 300 480" role="img" aria-hidden="true">
  <defs>
    <radialGradient id="${id}r" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="${cup.crema}"/><stop offset="1" stop-color="${cup.top}"/></radialGradient>
  </defs>
  <g class="steam">
    <path d="M120 230 C105 200 135 185 120 150"/>
    <path d="M152 226 C137 190 167 175 152 132"/>
    <path d="M184 230 C169 200 199 185 184 152"/>
  </g>
  <ellipse class="shadow" cx="150" cy="446" rx="118" ry="14"/>
  <ellipse class="saucer" cx="150" cy="430" rx="122" ry="22"/>
  <ellipse class="saucer-in" cx="150" cy="426" rx="70" ry="10"/>
  <path class="handle" d="M232 290 C282 286 284 360 222 368"/>
  <path class="body" d="M64 262 L236 262 C234 360 214 418 150 420 C86 418 66 360 64 262 Z"/>
  <ellipse class="mouth" cx="150" cy="264" rx="86" ry="20"/>
  <ellipse cx="150" cy="268" rx="76" ry="15" fill="url(#${id}r)"/>
  ${art}
  <path class="sheen" d="M84 288 C86 340 100 384 124 404"/>
</svg>`;
}

/* ---------- 4. Partículas que flotan en la portada ---------- */
window.particleSVG = function (type) {
  switch (type) {
    case 'ice': return '<svg viewBox="0 0 60 60"><rect x="6" y="6" width="48" height="48" rx="11" fill="#fff" fill-opacity=".16" stroke="#fff" stroke-opacity=".5" stroke-width="2"/><path d="M16 18 h14" stroke="#fff" stroke-opacity=".7" stroke-width="4" stroke-linecap="round"/></svg>';
    case 'leaf': return '<svg viewBox="0 0 60 60"><path d="M8 52 C8 20 30 6 54 6 C54 34 38 52 8 52Z" fill="#7fae45"/><path d="M10 50 C24 36 34 24 48 12" stroke="#c9e29a" stroke-width="2" fill="none"/></svg>';
    case 'powder': return '<svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="22" fill="#9cc764" opacity=".55"/><circle cx="22" cy="24" r="8" fill="#b9da86" opacity=".6"/></svg>';
    case 'bean': return '<svg viewBox="0 0 60 60"><ellipse cx="30" cy="30" rx="18" ry="25" fill="#6a3b1d" transform="rotate(25 30 30)"/><path d="M22 10 C36 22 22 38 38 50" stroke="#2c170a" stroke-width="3" fill="none"/></svg>';
    case 'pistachio': return '<svg viewBox="0 0 60 60"><ellipse cx="30" cy="30" rx="16" ry="24" fill="#e2cf9d" transform="rotate(-20 30 30)"/><ellipse cx="31" cy="30" rx="10" ry="17" fill="#8fae3e" transform="rotate(-20 30 30)"/><ellipse cx="28" cy="24" rx="4" ry="7" fill="#b6cf6a" transform="rotate(-20 30 30)"/></svg>';
    case 'crumb': return '<svg viewBox="0 0 60 60"><path d="M14 30 L30 12 L48 26 L40 48 L18 46Z" fill="#8fae3e"/></svg>';
    case 'passion': return '<svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="26" fill="#5b2a4a"/><circle cx="30" cy="30" r="20" fill="#f7c74c"/>' +
      [[24, 24], [34, 22], [38, 32], [28, 36], [20, 32], [30, 29]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="2.4" ry="3.2" fill="#1d1208"/>`).join('') + '</svg>';
    case 'hibiscus': return hibiscusSVG(Math.random() < .5 ? 'red' : 'orange', { drops: false });
    case 'seed': return '<svg viewBox="0 0 60 60"><ellipse cx="30" cy="30" rx="10" ry="14" fill="#f3a83a" opacity=".8"/><ellipse cx="30" cy="31" rx="5" ry="7" fill="#1d1208"/></svg>';
  }
  return '';
};

/* ---------- 5. Hibisco dibujado (rojo o naranja) ---------- */
// Cada flor son 5 pétalos ondulados girados 72°, con degradado desde el centro,
// nervios, el pistilo largo con polen y unas gotas de agua.
let hibiscusId = 0;
const HIBISCUS = {
  red: { core: '#7d0617', mid: '#e3202d', edge: '#ff5d4f', vein: '#ffb3a6' },
  orange: { core: '#c41f45', mid: '#f7843a', edge: '#ffb56e', vein: '#ffe0b8' }
};
window.hibiscusSVG = function (tone = 'red', opts = {}) {
  const c = HIBISCUS[tone] || HIBISCUS.red;
  const id = 'hib' + (++hibiscusId);
  const turn = opts.turn ?? 0, drops = opts.drops ?? true;
  // Un pétalo apuntando hacia arriba, con el borde de arriba ondulado
  const petal = 'M100 100 C76 86 44 56 48 30 C51 12 66 6 78 12 C84 4 96 2 104 9 C114 2 130 4 138 16 C150 34 140 70 100 100 Z';
  const scales = [1, .96, 1.03, .98, 1.01];
  const petals = scales.map((k, i) => {
    const a = turn + i * 72;
    const veins = [-18, -8, 2, 12, 22].map(v =>
      `<path d="M100 100 Q${100 + v * .6} 64 ${100 + v * 1.5} ${26 + Math.abs(v) * .6}" fill="none" stroke="${c.vein}" stroke-opacity=".28" stroke-width="1.1"/>`).join('');
    return `<g transform="rotate(${a} 100 100) translate(100 100) scale(${k}) translate(-100 -100)">
      <path d="${petal}" fill="url(#${id}g)" stroke="${c.core}" stroke-opacity=".25" stroke-width="1"/>
      ${veins}
      <path d="M62 24 C72 16 82 18 88 12" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="2.5" stroke-linecap="round"/>
    </g>`;
  }).join('');
  // Pistilo: sale del centro hacia arriba a la derecha
  const pollen = [[146, 46], [151, 52], [141, 40], [154, 44], [147, 36], [137, 47], [156, 38], [143, 55], [151, 30]]
    .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.2" fill="#ffd23f" stroke="#e59a12" stroke-width=".8"/>`).join('');
  const tips = [[158, 26], [163, 30], [161, 22], [166, 25], [157, 20]]
    .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="${c.core}"/>`).join('');
  const water = drops ? [[70, 70, 3.2], [128, 128, 2.6], [64, 136, 2.2], [132, 74, 2]]
    .map(([x, y, r]) => `<g><circle cx="${x}" cy="${y}" r="${r}" fill="#fff" fill-opacity=".35"/><circle cx="${x - r * .35}" cy="${y - r * .35}" r="${r * .35}" fill="#fff" fill-opacity=".9"/></g>`).join('') : '';
  return `<svg class="hibiscus" viewBox="0 0 200 200" aria-hidden="true">
    <defs><radialGradient id="${id}g" cx="100" cy="100" r="100" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="${c.core}"/><stop offset=".26" stop-color="${c.core}"/>
      <stop offset=".46" stop-color="${c.mid}"/><stop offset="1" stop-color="${c.edge}"/>
    </radialGradient></defs>
    <g class="petals">${petals}</g>
    <circle cx="100" cy="100" r="14" fill="${c.core}" opacity=".85"/>
    <g class="stamen"><path d="M100 100 C118 82 132 62 150 40" fill="none" stroke="${tone === 'red' ? '#d51c2c' : '#e84a4a'}" stroke-width="4.5" stroke-linecap="round"/>
      ${pollen}<path d="M150 40 L160 25" stroke="${c.core}" stroke-width="2.5" stroke-linecap="round"/>${tips}</g>
    ${water}
  </svg>`;
};
// Una hoja brillante de hibisco
window.hibiscusLeafSVG = function () {
  return `<svg class="hib-leaf" viewBox="0 0 120 60" aria-hidden="true">
    <path d="M4 30 C28 4 80 2 116 30 C80 58 28 56 4 30 Z" fill="#1f5a2c"/>
    <path d="M4 30 C28 8 76 6 110 28 C76 20 34 22 4 30 Z" fill="#2f7a3c" opacity=".8"/>
    <path d="M6 30 L112 30" stroke="#8fc27a" stroke-opacity=".6" stroke-width="1.4"/>
    ${[24, 44, 64, 84].map(x => `<path d="M${x} 30 L${x + 12} 16 M${x} 30 L${x + 12} 44" stroke="#8fc27a" stroke-opacity=".35" stroke-width="1"/>`).join('')}
  </svg>`;
};
