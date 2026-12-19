/* ===================================================================
   place-art.js: ilustración del local dibujada en SVG.
   Cada capa (pared, barra, mesa…) es un grupo con data-depth:
   main.js las mueve a distinta velocidad al hacer scroll (parallax).
   =================================================================== */
window.placeArtSVG = function () {
  const juice = ['#e2574c', '#f08a3a', '#f6c445', '#9cc764', '#e76f8a', '#f3a83a', '#7fae45', '#c9364f'];

  // Listones de la pared
  let planks = '';
  for (let y = 96; y < 560; y += 26) planks += `<line x1="0" y1="${y}" x2="600" y2="${y}"/>`;

  // Botellas de la nevera: 5 baldas, 6 botellas por balda
  let bottles = '';
  for (let row = 0; row < 5; row++) {
    const base = 330 + row * 62;
    for (let i = 0; i < 6; i++) {
      const x = 436 + i * 22, h = 34 + ((row * 7 + i * 5) % 12), c = juice[(row * 3 + i) % juice.length];
      bottles += `<g class="bottle"><rect x="${x}" y="${base - h}" width="16" height="${h}" rx="4" fill="${c}"/><rect x="${x + 4}" y="${base - h - 7}" width="8" height="8" rx="2" fill="#f4efe6"/><rect x="${x + 2}" y="${base - h + 8}" width="12" height="10" rx="2" fill="#fff" opacity=".55"/></g>`;
    }
  }

  // Croissants en la vitrina
  const croissant = (x, y, s = 1) => `<path class="pastry" transform="translate(${x} ${y}) scale(${s})" d="M-22 4 C-20 -10 -8 -14 0 -14 C8 -14 20 -10 22 4 C14 0 8 -2 0 -2 C-8 -2 -14 0 -22 4Z" fill="#d9a25a"/>`;

  // Silla de ratán
  const chair = (x, flip) => `
    <g class="chair" transform="translate(${x} 0) scale(${flip ? -1 : 1} 1)">
      <path d="M-58 690 L-66 790 M58 690 L66 790 M-40 700 L-44 790 M40 700 L44 790" stroke="#d8b98a" stroke-width="7" stroke-linecap="round"/>
      <path d="M-62 560 C-66 470 66 470 62 560 L58 650 L-58 650 Z" fill="url(#weave)" stroke="#efe5d3" stroke-width="12" stroke-linejoin="round"/>
      <path d="M-62 560 C-66 470 66 470 62 560 L58 650 L-58 650 Z" fill="none" stroke="#c9b48f" stroke-width="2"/>
      <ellipse cx="0" cy="670" rx="74" ry="24" fill="#efe5d3" stroke="#c9b48f" stroke-width="2"/>
      <ellipse cx="0" cy="666" rx="64" ry="17" fill="url(#weave)"/>
      <path d="M-74 672 C-60 700 60 700 74 672" stroke="#d8b98a" stroke-width="6" fill="none"/>
    </g>`;

  return `
<svg viewBox="0 0 600 800" class="place-svg" aria-hidden="true">
  <defs>
    <clipPath id="arch-clip"><path d="M0 800 V300 A300 300 0 0 1 600 300 V800 Z"/></clipPath>
    <pattern id="weave" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="10" height="10" fill="#d9c7a6"/><path d="M0 5 H10 M5 0 V10" stroke="#f3ead9" stroke-width="3.4"/>
    </pattern>
    <radialGradient id="spot" cx=".5" cy="0" r="1"><stop offset="0" stop-color="#fff3d6" stop-opacity=".95"/><stop offset="1" stop-color="#fff3d6" stop-opacity="0"/></radialGradient>
    <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e6ddd0"/><stop offset="1" stop-color="#d7ccbc"/></linearGradient>
    <linearGradient id="fridge-glow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffdf6"/><stop offset="1" stop-color="#fff4dc"/></linearGradient>
    <filter id="halo" x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="10"/></filter>
  </defs>
  <g clip-path="url(#arch-clip)">
    <!-- Pared y techo -->
    <g data-depth="0" class="layer-wall">
      <rect width="600" height="800" fill="#f4f0e9"/>
      <g stroke="#e3dbcf" stroke-width="1.6">${planks}</g>
      <rect width="600" height="92" fill="#ebe4d9"/>
      <g class="lights">
        ${[150, 300, 450].map(x => `<ellipse cx="${x}" cy="92" rx="120" ry="200" fill="url(#spot)" opacity=".75"/><rect x="${x - 10}" y="86" width="20" height="5" rx="2" fill="#fffaf0"/>`).join('')}
      </g>
      <!-- Letrero iluminado -->
      <g class="sign">
        <text class="sign-halo" x="230" y="238" text-anchor="middle" filter="url(#halo)">BORA</text>
        <text class="sign-text" x="230" y="238" text-anchor="middle">BORA</text>
        <text class="sign-sub" x="230" y="266" text-anchor="middle">Coconut Grove</text>
      </g>
    </g>

    <!-- Nevera de jugos -->
    <g data-depth="0.25" class="layer-fridge">
      <rect x="418" y="200" width="168" height="460" rx="8" fill="#dcc8a6"/>
      <rect x="418" y="200" width="168" height="54" rx="8" fill="#d2bd98"/>
      <rect class="fridge-light" x="428" y="262" width="148" height="330" rx="4" fill="url(#fridge-glow)"/>
      <g stroke="#e8dcc6" stroke-width="3">${[0, 1, 2, 3, 4].map(r => `<line x1="428" y1="${331 + r * 62}" x2="576" y2="${331 + r * 62}"/>`).join('')}</g>
      ${bottles}
      <rect x="428" y="262" width="148" height="330" rx="4" fill="none" stroke="#c9b38d" stroke-width="3"/>
      <path d="M440 270 L470 270 L446 580 L432 580Z" fill="#fff" opacity=".35"/>
      <rect x="418" y="600" width="168" height="60" rx="6" fill="#d2bd98"/>
      <g stroke="#c2ab83" stroke-width="2">${[0, 1, 2, 3].map(i => `<line x1="430" y1="${612 + i * 11}" x2="574" y2="${612 + i * 11}"/>`).join('')}</g>
    </g>

    <!-- Barra con cafetera y vitrina -->
    <g data-depth="0.4" class="layer-bar">
      <rect x="-10" y="478" width="380" height="182" fill="#efe8dd"/>
      <rect x="-10" y="462" width="390" height="20" rx="4" fill="#e3ddd3"/>
      <path d="M20 466 C80 470 120 462 180 468 S300 472 360 466" stroke="#d3cbbf" stroke-width="1.5" fill="none"/>
      <rect class="bar-glow" x="-10" y="482" width="380" height="6" fill="#ffe2ad" opacity=".9"/>
      <!-- cafetera -->
      <rect x="24" y="392" width="104" height="70" rx="8" fill="#c9cdd0"/>
      <rect x="32" y="400" width="88" height="22" rx="4" fill="#e4e7e9"/>
      <rect x="44" y="430" width="12" height="18" rx="2" fill="#6b6f72"/><rect x="96" y="430" width="12" height="18" rx="2" fill="#6b6f72"/>
      <rect x="60" y="380" width="32" height="12" rx="3" fill="#f4efe6"/>
      <g class="steam"><path d="M68 374 C60 360 76 352 68 338"/><path d="M84 374 C76 358 92 350 84 334"/></g>
      <!-- vitrina -->
      <rect x="170" y="400" width="150" height="62" rx="6" fill="#fff" opacity=".35" stroke="#d6cdbf" stroke-width="2"/>
      <rect x="170" y="440" width="150" height="4" fill="#e3ddd3"/>
      ${croissant(200, 430)}${croissant(244, 428, 1.1)}${croissant(290, 431)}
      ${croissant(214, 456, .9)}${croissant(276, 455, .95)}
      <!-- planta en la barra -->
      <g class="plant" transform="translate(350 462)">
        <rect x="-16" y="-34" width="32" height="34" rx="6" fill="#f7f3ec"/>
        <g class="leaves">
          <path d="M0 -34 C-30 -60 -34 -96 -10 -118 C-4 -84 -2 -60 0 -34Z" fill="#7fae45"/>
          <path d="M0 -34 C20 -64 44 -80 54 -112 C26 -100 10 -70 0 -34Z" fill="#6c9a3b"/>
          <path d="M0 -34 C6 -70 2 -100 -2 -130 C14 -104 16 -66 0 -34Z" fill="#8fbf55"/>
        </g>
      </g>
    </g>

    <!-- Suelo -->
    <rect x="0" y="660" width="600" height="140" fill="url(#floor)"/>

    <!-- Mesa y sillas (lo más cercano, se mueve más) -->
    <g data-depth="1" class="layer-front">
      ${chair(118, false)}
      ${chair(482, true)}
      <ellipse cx="300" cy="786" rx="70" ry="12" fill="#000" opacity=".08"/>
      <rect x="286" y="640" width="28" height="140" fill="#d9c4a0"/>
      <ellipse cx="300" cy="780" rx="54" ry="10" fill="#cbb48d"/>
      <ellipse cx="300" cy="646" rx="128" ry="28" fill="#cbb48d"/>
      <ellipse cx="300" cy="640" rx="128" ry="26" fill="#e1cfae"/>
      <path d="M190 636 C240 628 320 650 410 634" stroke="#d3be98" stroke-width="2" fill="none"/>
      <!-- maceta y vaso sobre la mesa -->
      <g class="plant small" transform="translate(262 640)">
        <rect x="-15" y="-30" width="30" height="30" rx="6" fill="#f7f3ec"/>
        <g class="leaves">
          <path d="M0 -30 C-20 -44 -24 -62 -8 -74 C-4 -54 -2 -42 0 -30Z" fill="#7fae45"/>
          <path d="M0 -30 C14 -48 28 -54 34 -72 C16 -66 6 -48 0 -30Z" fill="#6c9a3b"/>
        </g>
      </g>
      <g class="table-cup" transform="translate(338 640)">
        <line x1="4" y1="-48" x2="12" y2="-78" stroke="#a9cf6e" stroke-width="5" stroke-linecap="round"/>
        <path d="M-16 -50 L20 -50 L15 0 L-11 0Z" fill="#b5d47e"/>
        <path d="M-16 -50 L20 -50 L18 -28 L-14 -28Z" fill="#8fbf55"/>
        <path d="M-16 -50 L20 -50 L15 0 L-11 0Z" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2"/>
      </g>
    </g>
  </g>
  <path d="M0 800 V300 A300 300 0 0 1 600 300 V800" fill="none" stroke="rgba(242,235,223,.18)" stroke-width="2"/>
</svg>`;
};
