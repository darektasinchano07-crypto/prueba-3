/* ============================================================
   Kairo Studios — cambia aquí tus datos de contacto
   (son datos de ejemplo: pon los tuyos antes de publicar)
   ============================================================ */
const CONTACTO = {
  // Número de WhatsApp con prefijo de país, solo dígitos
  whatsapp: "34612345678",
  // Mensaje que aparece escrito al abrir WhatsApp
  mensaje: "Hola Kairo Studios, me gustaría hablar sobre una web para mi marca.",
  email: "hola@kairostudios.com",
  asunto: "Nuevo proyecto web",
};

{
  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* ---------- Enlaces de contacto ---------- */
  const waUrl = `https://wa.me/${CONTACTO.whatsapp}?text=${encodeURIComponent(CONTACTO.mensaje)}`;
  const mailUrl = `mailto:${CONTACTO.email}?subject=${encodeURIComponent(CONTACTO.asunto)}`;
  $$("[data-wa]").forEach((a) => { a.href = waUrl; a.target = "_blank"; a.rel = "noopener"; });
  $$("[data-mail]").forEach((a) => {
    a.href = mailUrl;
    if (a.hasAttribute("data-mail-text")) a.textContent = CONTACTO.email;
  });
  $$("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));

  /* ---------- Servicios: el primero empieza activo ---------- */
  const svcs = $$(".svc");
  const setSvc = (i) => svcs.forEach((s, k) => s.classList.toggle("is-active", k === i));
  setSvc(0);

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ready = window.gsap && window.ScrollTrigger && window.SplitText;

  if (reduce || !ready) {
    root.classList.add("loaded");
  } else {
    start();
  }

  function start() {
    root.classList.add("anim");
    gsap.registerPlugin(ScrollTrigger, SplitText);
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    scrollTo(0, 0);

    /* ---------- Scroll suave ---------- */
    let lenis = null;
    if (window.Lenis) {
      lenis = new Lenis({ lerp: 0.085 });
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
      lenis.stop();
    }
    const unlock = () => { root.classList.add("loaded"); lenis && lenis.start(); };
    setTimeout(unlock, 5500);

    $$('a[href^="#"]').forEach((a) => {
      a.addEventListener("click", (e) => {
        const id = a.getAttribute("href");
        const target = id.length > 1 && document.querySelector(id);
        if (!target) return;
        e.preventDefault();
        if (lenis) lenis.scrollTo(target, { duration: 1.6 });
        else target.scrollIntoView({ behavior: "smooth" });
        target.setAttribute("tabindex", "-1");
        target.focus({ preventScroll: true });
      });
    });

    const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
    fontsReady.then(build);

    function build() {
      const mm = gsap.matchMedia();

      /* ---------- Textos por líneas ---------- */
      const lines = (el) => SplitText.create(el, { type: "lines", mask: "lines", linesClass: "line" });

      const heroTitle = lines($(".hero-title"));
      const heroAfter = lines($(".hero-after p"));

      $$("[data-lines]")
        .filter((el) => !el.closest(".hero"))
        .forEach((el) => {
          SplitText.create(el, {
            type: "lines", mask: "lines", linesClass: "line", autoSplit: true,
            onSplit: (self) => gsap.from(self.lines, {
              yPercent: 110, duration: 1.4, ease: "expo.out", stagger: 0.09,
              scrollTrigger: { trigger: el, start: "top 86%", once: true },
            }),
          });
        });

      $$("[data-fade]")
        .filter((el) => !el.closest(".hero"))
        .forEach((el) => gsap.from(el, {
          autoAlpha: 0, y: 30, duration: 1.2, ease: "expo.out",
          scrollTrigger: { trigger: el, start: "top 90%", once: true },
        }));

      /* ---------- 1 · Apertura: el arco se abre y el sol se pone ---------- */
      const scene = $(".scene");
      const sceneInner = $(".scene-inner");
      const archFull = "inset(0% 0% 0% 0% round 0vw 0vw 0vw 0vw)";
      const archStart = matchMedia("(max-width: 800px)").matches
        ? "inset(50% 10% 0% 10% round 40vw 40vw 0vw 0vw)"
        : "inset(36% 33% 0% 33% round 17vw 17vw 0vw 0vw)";
      gsap.set(sceneInner, { scale: 1.18, yPercent: 100 });
      gsap.set(heroTitle.lines, { yPercent: 110 });
      gsap.set($$(".hero [data-fade]"), { autoAlpha: 0, y: 24 });

      const heroTl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: ".hero-stage", start: "top top", end: "+=180%", pin: true, scrub: 1 },
      });
      heroTl
        .fromTo(scene, { clipPath: archStart }, { clipPath: archFull, duration: 1, ease: "power2.inOut" }, 0)
        .to(sceneInner, { scale: 1, duration: 1, ease: "power2.inOut" }, 0)
        .to(".hero-copy", { autoAlpha: 0, yPercent: -14, duration: 0.45, ease: "power1.in" }, 0)
        .to(".scroll-hint", { autoAlpha: 0, duration: 0.15 }, 0)
        .to(".sun", { top: "82%", duration: 1.15, ease: "power1.in" }, 0.15)
        .to(".sky-dusk", { opacity: 1, duration: 1 }, 0.3)
        .to(".sea", { "--dusk": 1, duration: 1 }, 0.3)
        .to(".sea-glow", { opacity: 0.15, duration: 0.9 }, 0.35)
        .set(".hero-after", { visibility: "visible" }, 0.72)
        .from(heroAfter.lines, { yPercent: 110, duration: 0.45, stagger: 0.07, ease: "power3.out" }, 0.74)
        .to({}, { duration: 0.35 });

      /* ---------- 2 · Texto que se ilumina palabra a palabra ---------- */
      const words = SplitText.create(".intro-text", { type: "words", wordsClass: "word" });
      gsap.fromTo(words.words, { opacity: 0.14 }, {
        opacity: 1, stagger: 0.05, ease: "none",
        scrollTrigger: { trigger: ".intro-text", start: "top 78%", end: "bottom 42%", scrub: true },
      });

      /* ---------- 3 · Cinta que acelera con el scroll ---------- */
      const loop = gsap.to("[data-marquee]", { xPercent: -50, duration: 38, ease: "none", repeat: -1 });
      let dir = 1;
      ScrollTrigger.create({
        start: 0, end: "max",
        onUpdate(self) {
          dir = self.direction;
          const boost = Math.min(Math.abs(self.getVelocity()) / 350, 6);
          gsap.to(loop, {
            timeScale: dir * (1 + boost), duration: 0.25, overwrite: true,
            onComplete: () => gsap.to(loop, { timeScale: dir, duration: 1.4, ease: "power2.out" }),
          });
        },
      });

      /* ---------- 4 · Servicios ---------- */
      const arts = $$(".svc-art");
      mm.add("(min-width: 900px)", () => {
        const n = svcs.length;
        const bar = $(".svc-progress i");
        const tl = gsap.timeline({
          defaults: { ease: "power2.inOut" },
          scrollTrigger: {
            trigger: ".services-pin", start: "top top", end: `+=${n * 75}%`, pin: true, scrub: 1,
            onUpdate(self) {
              setSvc(Math.min(n - 1, Math.round(self.progress * (n - 1))));
              bar.style.transform = `scaleX(${self.progress})`;
            },
          },
        });
        arts.forEach((art, i) => {
          if (i === 0) return;
          tl.fromTo(art, { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1 }, i - 1)
            .fromTo($(".art-bg", art), { scale: 1.35 }, { scale: 1, duration: 1 }, i - 1)
            .fromTo($(".art-ui", art), { yPercent: 60, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.8, ease: "power3.out" }, i - 0.75);
        });
        tl.to({}, { duration: 0.3 });
        return () => { setSvc(0); bar.style.transform = ""; };
      });
      mm.add("(max-width: 899px)", () => {
        svcs.forEach((s) => s.classList.add("is-active"));
        arts.forEach((art) => {
          gsap.fromTo(art, { clipPath: "inset(100% 0% 0% 0%)" }, {
            clipPath: "inset(0% 0% 0% 0%)", duration: 1.6, ease: "expo.out",
            scrollTrigger: { trigger: art, start: "top 88%", once: true },
          });
          gsap.fromTo($(".art-bg", art), { scale: 1.3 }, {
            scale: 1, duration: 1.8, ease: "expo.out",
            scrollTrigger: { trigger: art, start: "top 88%", once: true },
          });
        });
        return () => setSvc(0);
      });

      /* ---------- 5 · Proyectos en horizontal ---------- */
      const track = $(".work-track");
      const workBar = $(".work-progress i");
      const distance = () => Math.max(0, track.scrollWidth - innerWidth);
      const hTween = gsap.to(track, {
        x: () => -distance(), ease: "none",
        scrollTrigger: {
          trigger: ".work-pin", start: "top top", end: () => `+=${distance()}`, pin: true, scrub: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => (workBar.style.transform = `scaleX(${self.progress})`),
        },
      });
      $$(".project").forEach((p) => {
        const page = $(".mock-page", p);
        const art = $(".mock-page > div:last-child", p);
        const hero = $(".mock-hero", p);
        const st = { trigger: p, containerAnimation: hTween, start: "left right", end: "right left", scrub: true };
        gsap.fromTo(art, { xPercent: -18 }, { xPercent: 18, ease: "none", scrollTrigger: st });
        gsap.fromTo(hero, { xPercent: 10 }, { xPercent: -10, ease: "none", scrollTrigger: { ...st } });
        gsap.fromTo(page, { scale: 1.18 }, {
          scale: 1, ease: "none",
          scrollTrigger: { trigger: p, containerAnimation: hTween, start: "left right", end: "center center", scrub: true },
        });
        gsap.from($(".project-info", p), {
          autoAlpha: 0, y: 24, ease: "power2.out",
          scrollTrigger: { trigger: p, containerAnimation: hTween, start: "left 75%", end: "left 45%", scrub: true },
        });
      });

      /* ---------- 6 · Opiniones que se relevan ---------- */
      const quotes = $$(".quote");
      const dots = $$(".quote-dots i");
      const qSplits = quotes.map((q) => lines($("p", q)));
      const caps = quotes.map((q) => $("figcaption", q));
      quotes.forEach((q, i) => {
        if (i === 0) return;
        gsap.set(qSplits[i].lines, { yPercent: 110 });
        gsap.set(caps[i], { autoAlpha: 0, y: 12 });
      });
      dots[0] && dots[0].classList.add("on");
      const qTl = gsap.timeline({
        defaults: { ease: "power3.inOut" },
        scrollTrigger: {
          trigger: ".quotes-pin", start: "top top", end: `+=${quotes.length * 70}%`, pin: true, scrub: 1,
          onUpdate(self) {
            const i = Math.min(quotes.length - 1, Math.round(self.progress * (quotes.length - 1)));
            dots.forEach((d, k) => d.classList.toggle("on", k === i));
          },
        },
      });
      quotes.forEach((q, i) => {
        if (i === 0) return;
        const t = i - 1 + 0.3;
        qTl.to(qSplits[i - 1].lines, { yPercent: -110, duration: 0.5, stagger: 0.04 }, t)
          .to(caps[i - 1], { autoAlpha: 0, y: -12, duration: 0.3 }, t)
          .to(qSplits[i].lines, { yPercent: 0, duration: 0.55, stagger: 0.05 }, t + 0.35)
          .to(caps[i], { autoAlpha: 1, y: 0, duration: 0.35 }, t + 0.55);
      });
      qTl.to({}, { duration: 0.3 });

      /* ---------- 8 · Logotipo gigante del pie ---------- */
      const mark = SplitText.create(".wordmark", { type: "chars", charsClass: "char" });
      gsap.from(mark.chars, {
        yPercent: 105, stagger: 0.06, ease: "power3.out",
        scrollTrigger: { trigger: ".wordmark", start: "top 95%", end: "bottom bottom", scrub: 1 },
      });

      /* ---------- Navegación que se esconde al bajar ---------- */
      const nav = $(".nav");
      ScrollTrigger.create({
        start: 0, end: "max",
        onUpdate: (self) => nav.classList.toggle("hide", self.direction === 1 && self.scroll() > innerHeight * 0.6),
      });

      /* ---------- Cursor, botones magnéticos y luz del contacto ---------- */
      if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
        const cursor = $(".cursor");
        const label = $(".cursor-label");
        const cx = gsap.quickTo(cursor, "x", { duration: 0.45, ease: "power3" });
        const cy = gsap.quickTo(cursor, "y", { duration: 0.45, ease: "power3" });
        addEventListener("pointermove", (e) => { cursor.classList.add("on"); cx(e.clientX); cy(e.clientY); });
        document.addEventListener("pointerleave", () => cursor.classList.remove("on"));
        $$("[data-cursor]").forEach((el) => {
          el.addEventListener("pointerenter", () => { label.textContent = el.dataset.cursor; cursor.classList.add("big"); });
          el.addEventListener("pointerleave", () => cursor.classList.remove("big"));
        });
        $$(".work, .foot").forEach((el) => {
          el.addEventListener("pointerenter", () => cursor.classList.add("light"));
          el.addEventListener("pointerleave", () => cursor.classList.remove("light"));
        });

        $$("[data-magnetic]").forEach((el) => {
          const mx = gsap.quickTo(el, "x", { duration: 0.6, ease: "power3" });
          const my = gsap.quickTo(el, "y", { duration: 0.6, ease: "power3" });
          el.addEventListener("pointermove", (e) => {
            const r = el.getBoundingClientRect();
            mx((e.clientX - r.left - r.width / 2) * 0.35);
            my((e.clientY - r.top - r.height / 2) * 0.35);
          });
          el.addEventListener("pointerleave", () => {
            gsap.to(el, { x: 0, y: 0, duration: 1, ease: "elastic.out(1, 0.4)", overwrite: true });
          });
        });

        const contact = $(".contact");
        const glow = $(".contact-glow");
        const gx = gsap.quickTo(glow, "x", { duration: 1.2, ease: "power3" });
        const gy = gsap.quickTo(glow, "y", { duration: 1.2, ease: "power3" });
        gsap.set(glow, { x: innerWidth / 2, y: innerHeight / 2 });
        contact.addEventListener("pointermove", (e) => {
          const r = contact.getBoundingClientRect();
          gx(e.clientX - r.left); gy(e.clientY - r.top);
        });
      } else {
        gsap.set(".contact-glow", { x: innerWidth / 2, y: innerHeight * 0.4 });
      }

      ScrollTrigger.refresh();

      /* ---------- Pantalla de carga y entrada ---------- */
      const count = $("[data-count]");
      const bar = $(".loader-line i");
      const c = { v: 0 };
      const paint = () => { count.textContent = Math.round(c.v); bar.style.transform = `scaleX(${c.v / 100})`; };
      gsap.timeline()
        .to(c, { v: 100, duration: 1.5, ease: "power2.inOut", onUpdate: paint })
        .to(".loader-mark, .loader-line", { autoAlpha: 0, y: -24, duration: 0.6, ease: "power3.in" }, "+=0.15")
        .to(".loader", { clipPath: "inset(0% 0% 100% 0%)", duration: 1.1, ease: "expo.inOut" }, "-=0.2")
        .add(() => root.classList.add("loaded"))
        .to(sceneInner, { yPercent: 0, duration: 1.8, ease: "expo.out" }, "-=0.7")
        .to(heroTitle.lines, { yPercent: 0, duration: 1.4, stagger: 0.1, ease: "expo.out" }, "<0.1")
        .to($$(".hero [data-fade]"), { autoAlpha: 1, y: 0, duration: 1.2, stagger: 0.1, ease: "expo.out" }, "<0.3")
        .add(() => lenis && lenis.start(), "<");
    }
  }
}
