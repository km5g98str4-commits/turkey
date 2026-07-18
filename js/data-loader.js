/* Loads all JSON data files into TT.data. Plain-script global namespace. */
window.TT = window.TT || {};

TT.data = {};

TT.loadData = async function () {
  const files = {
    trip: "data/trip.json",
    cities: "data/cities.json",
    flights: "data/flights.json",
    hotels: "data/hotels.json",
    istanbulHotels: "data/istanbul-hotels.json",
    people: "data/people.json",
    activities: "data/activities.json",
  };
  const entries = await Promise.all(
    Object.entries(files).map(async ([key, path]) => {
      try {
        const res = await fetch(path, { cache: "no-cache" });
        if (!res.ok) throw new Error(res.status + " " + path);
        return [key, await res.json()];
      } catch (err) {
        console.error("تعذّر تحميل الملف:", path, err);
        return [key, null];
      }
    })
  );
  entries.forEach(([k, v]) => (TT.data[k] = v));
  return TT.data;
};

/* Small helpers reused across modules */
TT.util = {
  el(tag, cls, html) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  },
  fmtDate(iso) {
    // 2026-08-06 -> 06 أغسطس
    const months = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
    const d = new Date(iso + (iso.length === 10 ? "T00:00:00" : ""));
    return `${String(d.getDate()).padStart(2, "0")} ${months[d.getMonth()]}`;
  },
  cityById(id) { return (TT.data.cities || []).find((c) => c.id === id); },
  actLabel(cat) {
    const map = { nature:"طبيعة", viewpoint:"إطلالة", adventure:"مغامرة", food:"طعام", cafe:"مقهى", photo:"تصوير", market:"سوق", culture:"ثقافة", kids:"أطفال", cruise:"رحلة بحرية", museum:"متحف", park:"حديقة", mall:"مول", landmark:"معلم" };
    return map[cat] || cat;
  },
};
