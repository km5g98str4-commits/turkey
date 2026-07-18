/* Scroll-driven storytelling: theme + atmosphere transitions, traveling SUV,
   reveal animations, progress dots. Built on GSAP ScrollTrigger with graceful fallback. */
window.TT = window.TT || {};
TT.scroll = {};

TT.scroll.init = function () {
  const hasGSAP = typeof gsap !== "undefined" && typeof ScrollTrigger !== "undefined";
  if (hasGSAP) gsap.registerPlugin(ScrollTrigger);

  const chapters = Array.from(document.querySelectorAll("section.chapter"));
  const atmos = document.getElementById("atmosphere");
  const layers = {
    sky: document.getElementById("layer-sky"),
    road: document.getElementById("layer-road"),
    fog: document.getElementById("layer-fog"),
    night: document.getElementById("layer-night"),
  };
  const roadLayer = document.getElementById("roadLayer");
  const rain = document.getElementById("rain");
  const suv = document.getElementById("suv");
  const dotsWrap = document.getElementById("progress");

  // build progress dots
  chapters.forEach((ch, i) => {
    const b = document.createElement("button");
    b.setAttribute("aria-label", ch.dataset.title || "قسم " + (i + 1));
    b.addEventListener("click", () => ch.scrollIntoView({ behavior: "smooth" }));
    dotsWrap.appendChild(b);
  });
  const dots = Array.from(dotsWrap.children);

  const setAtmos = (name) => {
    Object.values(layers).forEach((l) => l && l.classList.remove("active"));
    if (layers[name]) layers[name].classList.add("active");
    roadLayer.classList.toggle("active", name === "road" || name === "fog");
    rain.classList.toggle("active", name === "fog");
  };

  const activate = (i) => {
    const ch = chapters[i];
    document.body.setAttribute("data-theme", ch.dataset.theme || "night");
    setAtmos(ch.dataset.atmos || "night");
    dots.forEach((d, k) => d.classList.toggle("active", k === i));
    if (ch.dataset.city && TT.widgets.setActiveCity) TT.widgets.setActiveCity(ch.dataset.city);
    if (ch.id === "end" && TT.fireworks) TT.fireworks.start();
  };

  if (hasGSAP) {
    chapters.forEach((ch, i) => {
      ScrollTrigger.create({
        trigger: ch, start: "top 55%", end: "bottom 45%",
        onEnter: () => activate(i), onEnterBack: () => activate(i),
      });
      // travel scenes: move the SUV across as you scroll through
      if (ch.dataset.travel === "true") {
        gsap.fromTo(suv, { xPercent: -40 }, {
          xPercent: 320, ease: "none",
          scrollTrigger: { trigger: ch, start: "top bottom", end: "bottom top", scrub: true },
        });
      }
    });

    // reveal
    gsap.utils.toArray(".reveal").forEach((el) => {
      ScrollTrigger.create({
        trigger: el, start: "top 88%",
        onEnter: () => el.classList.add("in"),
      });
    });

    // subtle parallax on hero copy
    const heroCopy = document.querySelector("#hero .hero-copy");
    if (heroCopy) {
      gsap.to(heroCopy, { yPercent: 40, opacity: 0, ease: "none",
        scrollTrigger: { trigger: "#hero", start: "top top", end: "bottom top", scrub: true } });
    }
  } else {
    // Fallback: IntersectionObserver
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          const i = chapters.indexOf(e.target);
          if (i >= 0) activate(i);
          e.target.querySelectorAll(".reveal").forEach((r) => r.classList.add("in"));
        }
      });
    }, { threshold: 0.4 });
    chapters.forEach((ch) => io.observe(ch));
  }

  // Smooth scrolling via Lenis if present
  if (typeof Lenis !== "undefined" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 0.9 });
    function raf(t) { lenis.raf(t); requestAnimationFrame(raf); }
    requestAnimationFrame(raf);
    if (hasGSAP) lenis.on("scroll", ScrollTrigger.update);
  }

  activate(0);
};
