/* ============================================================
   Kairo Studios — cambia aquí tus datos de contacto
   ============================================================ */
const CONTACTO = {
  // Número de WhatsApp con prefijo de país, solo dígitos (ej. 34600111222)
  whatsapp: "34612345678",
  // Mensaje que aparece escrito al abrir WhatsApp
  mensaje: "Hola Kairo Studios, me gustaría una web para mi negocio.",
  // Tu correo
  email: "hola@kairostudios.com",
  asunto: "Quiero una web",
};

document.documentElement.classList.add("js");

/* ---------- Enlaces de contacto ---------- */
const waUrl = `https://wa.me/${CONTACTO.whatsapp}?text=${encodeURIComponent(CONTACTO.mensaje)}`;
const mailUrl = `mailto:${CONTACTO.email}?subject=${encodeURIComponent(CONTACTO.asunto)}`;
document.querySelectorAll("[data-wa]").forEach((a) => {
  a.href = waUrl;
  a.target = "_blank";
  a.rel = "noopener";
});
document.querySelectorAll("[data-mail]").forEach((a) => {
  a.href = mailUrl;
  if (a.hasAttribute("data-mail-text")) a.textContent = CONTACTO.email;
});
document.querySelectorAll("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));

const reduce = matchMedia("(prefers-reduced-motion: reduce)");

/* ---------- Color de fondo según la sección ---------- */
const themed = document.querySelectorAll("main section[data-theme], footer[data-theme]");
const themeIO = new IntersectionObserver(
  (entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) document.body.dataset.theme = e.target.dataset.theme;
    });
  },
  { rootMargin: "-68% 0px -32% 0px" }
);
themed.forEach((s) => themeIO.observe(s));

/* ---------- Apariciones ---------- */
const revealIO = new IntersectionObserver(
  (entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add("in");
        revealIO.unobserve(e.target);
      }
    });
  },
  { rootMargin: "0px 0px -12% 0px" }
);
document.querySelectorAll(".reveal, .card").forEach((el) => revealIO.observe(el));

/* ---------- Testimonios: separar en palabras ---------- */
document.querySelectorAll("[data-words] blockquote p").forEach((p) => {
  const words = p.textContent.trim().split(/\s+/);
  p.setAttribute("aria-label", p.textContent.trim());
  p.innerHTML = words.map((w) => `<span class="w" aria-hidden="true">${w}</span>`).join(" ");
});

/* ---------- Animaciones ligadas al scroll ---------- */
const hero = document.querySelector(".hero");
const build = hero.querySelector(".build");
const pct = hero.querySelector("[data-pct]");
const statusText = hero.querySelector("[data-status]");
const work = document.querySelector(".work");
const track = work.querySelector("[data-track]");
const progress = work.querySelector(".work-progress span");
const ribbons = [...document.querySelectorAll("[data-ribbon]")];
const ribbon = document.querySelector(".ribbon");
const quotes = [...document.querySelectorAll(".quote")];
const cards = [...document.querySelectorAll(".card")];

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t) => 1 - Math.pow(1 - t, 3);

// Progreso 0→1 de una sección "pegada" (sticky) mientras la recorres
function pinProgress(el) {
  const r = el.getBoundingClientRect();
  const dist = r.height - innerHeight;
  return dist > 0 ? clamp(-r.top / dist) : 1;
}
// Progreso 0→1 de un elemento que cruza la pantalla
function passProgress(el, start = 1, end = 0) {
  const r = el.getBoundingClientRect();
  const a = innerHeight * start;
  const b = innerHeight * end - r.height;
  return clamp((a - r.top) / (a - b));
}

let lastBuild = -1;
function frame() {
  ticking = false;
  if (reduce.matches) return;

  // 1 · La web se arma
  const hp = clamp(pinProgress(hero) / 0.85);
  if (hp !== lastBuild) {
    lastBuild = hp;
    build.style.setProperty("--p", ease(hp).toFixed(4));
    const n = Math.round(hp * 100);
    pct.textContent = n + "%";
    const done = n >= 100;
    build.classList.toggle("done", done);
    statusText.textContent = done ? "Lista para publicar" : "Montando tu web";
  }

  // 2 · Cintas
  const rp = passProgress(ribbon);
  ribbons.forEach((t) => {
    const dir = Number(t.dataset.dir || 1);
    const max = Math.max(0, t.scrollWidth - innerWidth);
    const x = dir > 0 ? -rp * max : -(1 - rp) * max;
    t.style.setProperty("--x", x.toFixed(1) + "px");
  });

  // 3 · Tarjetas: la de atrás se encoge un poco al taparla la siguiente
  cards.forEach((c, i) => {
    const next = cards[i + 1];
    if (!next) return;
    const top = c.getBoundingClientRect().top;
    const nTop = next.getBoundingClientRect().top;
    const covered = clamp(1 - (nTop - top) / c.offsetHeight);
    c.style.setProperty("--s", (1 - covered * 0.06).toFixed(4));
  });

  // 4 · Portafolio horizontal
  const wp = pinProgress(work);
  const maxX = Math.max(0, track.scrollWidth - innerWidth);
  track.style.setProperty("--x", (-wp * maxX).toFixed(1) + "px");
  progress.style.setProperty("--p", wp.toFixed(4));

  // 5 · Testimonios: las palabras se encienden al leer
  quotes.forEach((q) => {
    const p = passProgress(q, 0.9, 0.45);
    const ws = q.querySelectorAll(".w");
    const lit = Math.round(p * ws.length);
    ws.forEach((w, i) => w.classList.toggle("on", i < lit));
  });
}

let ticking = false;
function request() {
  if (!ticking) {
    ticking = true;
    requestAnimationFrame(frame);
  }
}
addEventListener("scroll", request, { passive: true });
addEventListener("resize", request);
reduce.addEventListener("change", () => {
  if (reduce.matches) {
    build.style.setProperty("--p", 1);
    build.classList.add("done");
    statusText.textContent = "Lista para publicar";
    ribbons.forEach((t) => t.style.removeProperty("--x"));
    track.style.removeProperty("--x");
  }
  request();
});
if (reduce.matches) {
  build.classList.add("done");
  statusText.textContent = "Lista para publicar";
}
frame();
