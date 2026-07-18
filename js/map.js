/* Interactive route map with Leaflet. Click a city to see hotel/activities summary. */
window.TT = window.TT || {};
TT.map = {};

TT.map.init = function () {
  const box = document.getElementById("map");
  if (typeof L === "undefined" || !box) {
    if (box) box.innerHTML = '<p style="padding:2rem;text-align:center">تعذّر تحميل مكتبة الخرائط.</p>';
    return;
  }
  const cities = TT.data.cities.filter((c) => c.type === "city");
  const map = L.map("map", { scrollWheelZoom: false }).setView([40.8, 39.9], 6);
  L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
    attribution: "© OpenStreetMap © CARTO", maxZoom: 19,
  }).addTo(map);

  const route = [];
  const seen = new Set();
  cities.forEach((c) => {
    const key = c.lat + "," + c.lng;
    const hotel = (TT.data.hotels || []).find((h) => h.cityId === c.id);
    const acts = ((TT.data.activities || {})[c.id] || []).slice(0, 4).map((a) => `${a.icon} ${a.title}`).join("<br>");
    const nights = c.dates && c.dates.nights ? `${c.dates.nights} ليلة` : (c.dates && c.dates.note) || "";
    const html = `<div style="min-width:180px">
      <strong style="font-size:1.05rem">${c.name}</strong><br>
      <span style="opacity:.75">${c.blurb || ""}</span><br>
      ${hotel ? `🏨 ${hotel.name}<br>` : ""}
      ${nights ? `🌙 ${nights}<br>` : ""}
      ${acts ? `<div style="margin-top:.4rem">${acts}</div>` : ""}
    </div>`;
    const marker = L.circleMarker([c.lat, c.lng], {
      radius: 8, color: "#e0a951", fillColor: "#e0a951", fillOpacity: 0.9, weight: 2,
    }).addTo(map).bindPopup(html);
    if (!seen.has(key)) { route.push([c.lat, c.lng]); seen.add(key); }
  });
  L.polyline(route, { color: "#e0a951", weight: 2, dashArray: "6 8", opacity: 0.7 }).addTo(map);

  // fix rendering when section becomes visible
  const io = new IntersectionObserver((ent) => {
    if (ent[0].isIntersecting) { map.invalidateSize(); io.disconnect(); }
  });
  io.observe(box);
};
