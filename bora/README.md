# Bora: web de prueba

Página única de una cafetería imaginaria en Coconut Grove, Miami.

## Cómo verla en tu ordenador

Dentro de esta carpeta, arranca un servidor sencillo y abre http://localhost:8000:

    python3 -m http.server 8000

## Dónde se cambia cada cosa

- `index.html`: los textos y las secciones, en orden (entrada con el nombre, portada, carta, el local, origen, visítanos).
- `drinks.js`: las bebidas. Las 4 destacadas están en `FEATURED` (los batidos tienen tamaños S, M y L en `sizes`) y la carta en `MENU`. Cambia nombres, ingredientes, colores y precios aquí.
- `place-art.js`: la ilustración del local.
- `street-map.js`: los datos del mapa de calles de Coconut Grove.
- `styles.css`: colores, tamaños y diseño. Los colores fijos están arriba, en `:root`.
- `main.js`: las animaciones. Cada parte tiene un título (A, B, C…) que dice qué anima.

## Datos de ejemplo

Precios, horario, teléfono, redes y dirección son de ejemplo.

## Librerías y fuentes

- GSAP 3.15.1 con ScrollTrigger, Flip, SplitText y DrawSVG (licencia estándar gratuita de GSAP) y Lenis 1.3.32 (MIT), en `vendor/`.
- Fuentes Unbounded (logo), Fraunces (títulos de las secciones), Bodoni Moda (portada) e Instrument Sans (textos), todas con SIL Open Font License, en `fonts/`. Unbounded sustituye a Borsen y Fraunces a Liber, que son de pago: si tienes sus archivos, cámbialos en `fonts/fonts.css` y en las variables `--logo` y `--title` de `styles.css`.
- Mapa de calles con datos de Overture Maps (incluye OpenStreetMap, licencia ODbL).
- Mapa de puntos generado con world-atlas (Natural Earth, dominio público).

## Seguridad

- No hay claves ni contraseñas en el código. Si algún día hacen falta, van en un archivo `.env` (ignorado por git); `.env.example` explica cómo.
- `netlify.toml` (en la raíz del repositorio) tiene las cabeceras de seguridad (CSP, HSTS, nosniff, X-Frame-Options, Referrer-Policy) y publica la carpeta `bora/`. En otro hosting hay que copiar esas cabeceras a su configuración.
- La web no tiene formularios ni pagos. Si se añade un formulario, hay que validarlo en el servidor y ponerle anti-spam.
- Librerías revisadas con `npm audit`: GSAP 3.15.1 y Lenis 1.3.32, sin vulnerabilidades conocidas.
- Los enlaces de Privacidad, Cookies y Aviso legal del pie de página están marcados como [PENDIENTE].
