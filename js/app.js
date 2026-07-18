/* Orchestrator: load data -> render -> init widgets/map/files -> wire intro -> init scroll. */
(async function () {
  const $ = (id) => document.getElementById(id);

  // Generate atmosphere decor (clouds, stars, rain)
  function buildAtmosphere() {
    const sky = $("layer-sky");
    for (let i = 0; i < 7; i++) {
      const c = document.createElement("div");
      c.className = "cloud";
      const w = 120 + Math.random() * 260;
      c.style.width = w + "px"; c.style.height = w * 0.5 + "px";
      c.style.top = Math.random() * 70 + "%"; c.style.left = Math.random() * 90 + "%";
      c.style.opacity = 0.5 + Math.random() * 0.4;
      const dur = 40 + Math.random() * 40;
      c.animate([{ transform: "translateX(0)" }, { transform: "translateX(60px)" }],
        { duration: dur * 1000, direction: "alternate", iterations: Infinity, easing: "ease-in-out" });
      sky.appendChild(c);
    }
    const night = $("layer-night");
    for (let i = 0; i < 90; i++) {
      const s = document.createElement("div");
      s.className = "star";
      s.style.top = Math.random() * 80 + "%"; s.style.left = Math.random() * 100 + "%";
      s.style.opacity = 0.3 + Math.random() * 0.7;
      s.animate([{ opacity: s.style.opacity }, { opacity: 0.15 }],
        { duration: 1500 + Math.random() * 2500, direction: "alternate", iterations: Infinity });
      night.appendChild(s);
    }
    night.style.background = "radial-gradient(120% 90% at 50% 0%, rgba(18,58,94,0.5), rgba(6,13,26,0.9))";
    const rain = $("rain");
    for (let i = 0; i < 60; i++) {
      const d = document.createElement("div");
      d.className = "raindrop";
      d.style.left = Math.random() * 100 + "%";
      d.style.animationDuration = 0.5 + Math.random() * 0.6 + "s";
      d.style.animationDelay = Math.random() * 2 + "s";
      d.style.height = 40 + Math.random() * 40 + "px";
      rain.appendChild(d);
    }
  }

  try {
    await TT.loadData();
  } catch (e) {
    console.error(e);
    $("introLines").innerHTML = "<p>تعذّر تحميل بيانات الرحلة. شغّل الموقع عبر خادم محلي أو GitHub Pages.</p>";
    return;
  }

  buildAtmosphere();
  TT.render.intro();

  // ---- Flights ----
  const flights = TT.data.flights;
  const byId = (id) => flights.find((f) => f.id === id);

  // Run each block in isolation: a failure in one module (e.g. a CDN that
  // didn't load) must never blank out the rest of the page.
  const safe = (label, fn) => { try { fn(); } catch (e) { console.error("[" + label + "] " + (e && e.message)); } };

  safe("flights", () => {
    $("flight1Mount").appendChild(TT.render.flightCard(byId("outbound")));
    $("flight2Mount").appendChild(TT.render.flightCard(byId("trabzon-istanbul")));
    $("returnMount").appendChild(TT.render.flightCard(byId("return")));
  });

  // ---- Hotels per city ----
  safe("hotels", () => {
    const hotelBy = (cityId) => TT.data.hotels.find((h) => h.cityId === cityId);
    const mountHotel = (mountId, cityId) => { const h = hotelBy(cityId); if (h) $(mountId).appendChild(TT.render.hotelCard(h)); };
    mountHotel("uzungolHotel", "uzungol");
    mountHotel("ayderHotel", "ayder");
    mountHotel("hamsikoyHotel", "hamsikoy");
    mountHotel("trabzon2Hotel", "trabzon2");
  });

  // ---- Activities ----
  safe("activities", () => {
    TT.render.activities("uzungol", $("uzungolActs"));
    TT.render.activities("ayder", $("ayderActs"));
    TT.render.activities("hamsikoy", $("hamsikoyActs"));
    TT.render.activities("istanbul", $("istanbulActs"));
  });

  // ---- Istanbul picker, people, timeline, gallery ----
  safe("istanbulPicker", () => TT.render.istanbulPicker($("istanbulPicker")));
  safe("people", () => TT.render.people($("peopleMount")));
  safe("timeline", () => TT.render.timeline($("timelineMount")));
  safe("gallery", () => TT.render.gallery($("galleryMount")));

  // ---- Widgets ----
  safe("countdowns", () => TT.widgets.startCountdowns());
  safe("weather", () => TT.widgets.initWeather($("widgetsMount")));
  safe("prayer", () => TT.widgets.initPrayer($("widgetsMount")));
  safe("currency", () => TT.widgets.initCurrency($("widgetsMount")));

  // ---- Map & files ----
  safe("map", () => TT.map.init());
  safe("files", () => TT.files.init());

  // ---- Globe (hero) ----
  safe("globe", () => TT.globe.init());

  // ---- Intro CTA: start journey ----
  const intro = $("intro");
  $("introCta").addEventListener("click", async () => {
    intro.classList.add("gone");
    document.body.classList.remove("locked");
    try { await TT.globe.startJourney(); } catch (e) { console.error("[startJourney] " + (e && e.message)); }
    // gently nudge the user downward after arrival
    setTimeout(() => {
      const c = $("countdown");
      if (c && window.scrollY < 40) c.scrollIntoView({ behavior: "smooth" });
    }, 900);
  });

  // ---- Trip bar + scroll engine (last, after DOM built) ----
  safe("tripbar", () => TT.widgets.initTripbar());
  safe("scroll", () => TT.scroll.init());

  // reveal anything already on-screen
  requestAnimationFrame(() => {
    document.querySelectorAll(".reveal").forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.95) el.classList.add("in");
    });
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  });
})();
