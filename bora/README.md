# Bora: web de prueba

Página única de una cafetería imaginaria en Coconut Grove, Miami.

## Cómo verla en tu ordenador

Dentro de esta carpeta, arranca un servidor sencillo y abre http://localhost:8000:

    python3 -m http.server 8000

## Dónde se cambia cada cosa

- `index.html`: los textos y las secciones, en orden (portada, carta, historia, origen, visítanos).
- `drinks.js`: las bebidas. Las 4 destacadas están en `FEATURED` y la carta en `MENU`. Cambia nombres, ingredientes, colores y precios aquí.
- `styles.css`: colores, tamaños y diseño. Los colores fijos están arriba, en `:root`.
- `main.js`: las animaciones. Cada parte tiene un título (A, B, C…) que dice qué anima.

## Datos de ejemplo

Precios, horario, teléfono, redes y dirección son de ejemplo.

## Librerías y fuentes

- GSAP 3.15.1 con ScrollTrigger, Flip, SplitText y DrawSVG (licencia estándar gratuita de GSAP) y Lenis 1.3.32 (MIT), en `vendor/`.
- Fuentes Bodoni Moda e Instrument Sans (SIL Open Font License), en `fonts/`.
- Mapa de puntos generado con world-atlas (Natural Earth, dominio público).
