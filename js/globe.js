/* Globe.gl hero: rotating earth, glowing arc MED -> TZX, plane travelling the arc.
   Degrades gracefully if the CDN library is unavailable. */
window.TT = window.TT || {};
TT.globe = {};

let globe = null;
let planeEl = null;

function greatCirclePoint(a, b, t) {
  // spherical interpolation between two lat/lng points (degrees)
  const toRad = Math.PI / 180, toDeg = 180 / Math.PI;
  const φ1 = a.lat * toRad, λ1 = a.lng * toRad;
  const φ2 = b.lat * toRad, λ2 = b.lng * toRad;
  const Δ = 2 * Math.asin(Math.sqrt(
    Math.sin((φ2 - φ1) / 2) ** 2 +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin((λ2 - λ1) / 2) ** 2));
  if (Δ === 0) return { lat: a.lat, lng: a.lng };
  const A = Math.sin((1 - t) * Δ) / Math.sin(Δ);
  const B = Math.sin(t * Δ) / Math.sin(Δ);
  const x = A * Math.cos(φ1) * Math.cos(λ1) + B * Math.cos(φ2) * Math.cos(λ2);
  const y = A * Math.cos(φ1) * Math.sin(λ1) + B * Math.cos(φ2) * Math.sin(λ2);
  const z = A * Math.sin(φ1) + B * Math.sin(φ2);
  return {
    lat: Math.atan2(z, Math.sqrt(x * x + y * y)) * toDeg,
    lng: Math.atan2(y, x) * toDeg,
  };
}

TT.globe.init = function () {
  const wrap = document.getElementById("globeWrap");
  if (typeof Globe === "undefined" || !wrap) {
    if (wrap) wrap.classList.add("globe-fallback");
    console.warn("Globe.gl غير متوفّر — سيتم تجاوز الكرة الأرضية.");
    return false;
  }
  planeEl = document.createElement("div");
  planeEl.textContent = "✈️";
  planeEl.style.cssText = "font-size:26px;transform:translate(-50%,-50%) scaleX(-1);filter:drop-shadow(0 4px 8px rgba(0,0,0,.5));transition:opacity .4s";
  planeEl.style.opacity = "0";

  globe = Globe()(wrap)
    .globeImageUrl("//unpkg.com/three-globe/example/img/earth-night.jpg")
    .bumpImageUrl("//unpkg.com/three-globe/example/img/earth-topology.png")
    .backgroundColor("rgba(0,0,0,0)")
    .atmosphereColor("#7fb0cf")
    .atmosphereAltitude(0.22)
    .showGraticules(true)
    .htmlElementsData([{ lat: 24.55, lng: 39.70, el: planeEl }])
    .htmlElement((d) => d.el)
    .pointsData([
      { lat: 24.55, lng: 39.70, label: "المدينة المنورة", color: "#f4c9a8" },
      { lat: 40.99, lng: 39.79, label: "طرابزون", color: "#2e7d5b" },
    ])
    .pointColor("color")
    .pointAltitude(0.02)
    .pointRadius(0.5)
    .pointLabel("label");

  const controls = globe.controls();
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.6;
  controls.enableZoom = false;

  const resize = () => { globe.width(wrap.clientWidth).height(wrap.clientHeight); };
  resize();
  window.addEventListener("resize", resize);
  globe.pointOfView({ lat: 30, lng: 39, altitude: 2.4 }, 0);
  return true;
};

/* Draw arc + fly the plane MED -> TZX. Returns a Promise resolved on arrival. */
TT.globe.startJourney = function () {
  return new Promise((resolve) => {
    if (!globe) { setTimeout(resolve, 400); return; }
    const A = { lat: 24.55, lng: 39.70 }, B = { lat: 40.99, lng: 39.79 };

    globe.arcsData([{ startLat: A.lat, startLng: A.lng, endLat: B.lat, endLng: B.lng }])
      .arcColor(() => ["rgba(240,210,155,0.1)", "#e0a951"])
      .arcAltitude(0.28)
      .arcStroke(1.1)
      .arcDashLength(0.5)
      .arcDashGap(0.9)
      .arcDashInitialGap(1)
      .arcDashAnimateTime(3200);

    globe.controls().autoRotateSpeed = 0.2;
    globe.pointOfView({ lat: 33, lng: 39.7, altitude: 1.8 }, 1600);
    if (planeEl) planeEl.style.opacity = "1";

    const dur = 5200;
    const start = performance.now();
    const step = (now) => {
      let t = Math.min(1, (now - start) / dur);
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const p = greatCirclePoint(A, B, eased);
      globe.htmlElementsData([{ lat: p.lat, lng: p.lng, el: planeEl }]);
      if (t < 1) requestAnimationFrame(step);
      else { globe.pointOfView({ lat: 41, lng: 39.8, altitude: 1.4 }, 1200); resolve(); }
    };
    requestAnimationFrame(step);
  });
};

TT.globe.pause = function () { if (globe) globe.controls().autoRotate = false; };
