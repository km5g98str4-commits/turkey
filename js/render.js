/* Builds all data-driven DOM: flights, cities, hotels, activities, people, timeline, istanbul picker */
window.TT = window.TT || {};
TT.render = {};

const U = () => TT.util;
const D = () => TT.data;

/* ---------- Intro / welcome ---------- */
TT.render.intro = function () {
  const w = D().trip.welcome;
  document.getElementById("introGreeting").textContent = w.greeting;
  const box = document.getElementById("introLines");
  box.innerHTML = "";
  w.lines.forEach((l) => box.appendChild(U().el("p", null, l)));
  document.getElementById("introCta").textContent = w.cta;
  const e = D().trip.ending;
  document.getElementById("endTitle").textContent = e.title;
  const el = document.getElementById("endLines");
  el.innerHTML = "";
  e.lines.forEach((l) => el.appendChild(U().el("p", null, l)));
};

/* ---------- Flight boarding pass ---------- */
TT.render.flightCard = function (f) {
  const wrap = U().el("div", "glass boarding reveal");
  wrap.innerHTML = `
    <div class="port">
      <div class="code">${f.from.code}</div>
      <div class="city">${f.from.city}</div>
    </div>
    <div class="mid">
      <div class="plane">✈️</div>
      <div class="line"></div>
      <div class="dur">${f.duration}</div>
    </div>
    <div class="port">
      <div class="code">${f.to.code}</div>
      <div class="city">${f.to.city}</div>
    </div>`;
  const meta = U().el("div", "flight-meta");
  meta.innerHTML = `
    <div class="m"><div class="k">التاريخ</div><div class="v num">${f.date}</div></div>
    <div class="m"><div class="k">الإقلاع</div><div class="v num">${f.depart}</div></div>
    <div class="m"><div class="k">الوصول</div><div class="v num">${f.arrive}</div></div>
    <div class="m"><div class="k">شركة الطيران</div><div class="v">${f.airline}</div></div>
    <div class="m"><div class="k">رقم الرحلة</div><div class="v num">${f.flightNo}</div></div>`;
  const actions = U().el("div", "flight-actions");
  const track = U().el("a", "btn btn-primary btn-sm", "🛰️ Track Flight");
  if (f.trackUrl) { track.href = f.trackUrl; track.target = "_blank"; track.rel = "noopener"; }
  else { track.setAttribute("disabled", ""); track.title = "أضف رابط التتبع لاحقًا"; track.href = "#"; }
  actions.appendChild(track);
  const mini = U().el("div", "mini-count", `<span>العد للرحلة:</span> <b data-flight-count="${f.date}T${f.depart}:00+03:00">—</b>`);
  actions.appendChild(mini);

  const container = U().el("div", "stack");
  container.appendChild(wrap);
  container.appendChild(meta);
  container.appendChild(actions);
  return container;
};

/* ---------- Hotel card ---------- */
TT.render.hotelCard = function (h) {
  const card = U().el("div", "glass hotel reveal");
  const img = h.image
    ? `<img class="thumb" src="${h.image}" alt="فندق ${h.name}" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'thumb',textContent:'🏨'}))">`
    : `<div class="thumb">🏨</div>`;
  const booking = h.bookingUrl ? `href="${h.bookingUrl}" target="_blank" rel="noopener"` : `href="#" onclick="return false" title="أضف الرابط لاحقًا"`;
  const maps = h.mapsUrl ? `href="${h.mapsUrl}" target="_blank" rel="noopener"` : `href="#" onclick="return false" title="أضف الرابط لاحقًا"`;
  const nav = h.navUrl ? `href="${h.navUrl}" target="_blank" rel="noopener"` : (h.mapsUrl ? `href="${h.mapsUrl}" target="_blank" rel="noopener"` : `href="#" onclick="return false"`);
  card.innerHTML = `
    ${img}
    <div class="body">
      <h3>${h.name}</h3>
      <div class="stay">${U().fmtDate(h.checkin)} → ${U().fmtDate(h.checkout)}</div>
      <span class="nights">${h.nights} ${h.nights === 1 ? "ليلة" : "ليالٍ"}</span>
      ${h.notes ? `<p class="note-inline">${h.notes}</p>` : ""}
      <div class="hotel-actions">
        <a class="btn btn-ghost btn-sm" ${booking}>Booking</a>
        <a class="btn btn-ghost btn-sm" ${maps}>Google Maps</a>
        <a class="btn btn-ghost btn-sm" ${nav}>Navigation</a>
      </div>
    </div>`;
  return card;
};

/* ---------- Activities grid with filters ---------- */
TT.render.activities = function (cityId, mount) {
  const list = (D().activities || {})[cityId] || [];
  if (!list.length) return;
  const cats = ["all", ...Array.from(new Set(list.map((a) => a.cat)))];
  const filter = U().el("div", "filter-row");
  const grid = U().el("div", "act-grid");

  const draw = (cat) => {
    grid.innerHTML = "";
    list.filter((a) => cat === "all" || a.cat === cat).forEach((a) => {
      const card = U().el("div", "act");
      card.innerHTML = `<div class="ic">${a.icon || "📍"}</div>
        <h4>${a.title}</h4><p>${a.desc || ""}</p>
        <span class="tag">${U().actLabel(a.cat)}</span>`;
      grid.appendChild(card);
    });
  };

  cats.forEach((c, i) => {
    const chip = U().el("button", "chip" + (i === 0 ? " active" : ""), c === "all" ? "الكل" : U().actLabel(c));
    chip.addEventListener("click", () => {
      filter.querySelectorAll(".chip").forEach((x) => x.classList.remove("active"));
      chip.classList.add("active");
      draw(c);
    });
    filter.appendChild(chip);
  });

  const count = U().el("p", "note-inline", `${list.length} نشاطًا ومكانًا مقترحًا`);
  mount.appendChild(count);
  mount.appendChild(filter);
  mount.appendChild(grid);
  draw("all");
};

/* ---------- People ---------- */
TT.render.people = function (mount) {
  const grid = U().el("div", "people-grid");
  (D().people || []).forEach((p) => {
    const card = U().el("div", "glass person reveal");
    card.style.setProperty("--accent", p.accent || "var(--gold)");
    const avatar = p.photo
      ? `<img class="avatar" src="${p.photo}" alt="${p.name}" style="border-color:${p.accent}" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'avatar',textContent:'${p.emoji}'}))">`
      : `<div class="avatar">${p.emoji}</div>`;
    card.innerHTML = `${avatar}<h4>${p.name}</h4>
      <div class="roleAr">${p.roleAr || ""}</div>
      <div class="role">${p.role}</div>`;
    grid.appendChild(card);
  });
  mount.appendChild(grid);
};

/* ---------- Hotels timeline ---------- */
TT.render.timeline = function (mount) {
  const tl = U().el("div", "timeline");
  (D().hotels || []).forEach((h) => {
    const item = U().el("div", "tl-item");
    const booking = h.bookingUrl ? `href="${h.bookingUrl}" target="_blank" rel="noopener"` : `href="#" onclick="return false"`;
    const maps = h.mapsUrl ? `href="${h.mapsUrl}" target="_blank" rel="noopener"` : `href="#" onclick="return false"`;
    const thumb = h.image
      ? `<img class="thumb" src="${h.image}" alt="${h.name}" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'thumb',textContent:'🏨'}))">`
      : `<div class="thumb">🏨</div>`;
    item.innerHTML = `<div class="tl-card">
        ${thumb}
        <div>
          <h4>${h.city} — ${h.name}</h4>
          <div class="stay">${U().fmtDate(h.checkin)} → ${U().fmtDate(h.checkout)} · ${h.nights} ${h.nights===1?"ليلة":"ليالٍ"}</div>
          <div class="tl-actions">
            <a class="btn btn-ghost btn-sm" ${booking}>Booking</a>
            <a class="btn btn-ghost btn-sm" ${maps}>Maps</a>
          </div>
        </div>
      </div>`;
    tl.appendChild(item);
  });
  mount.appendChild(tl);
};

/* ---------- Istanbul hotel picker (persists to localStorage) ---------- */
TT.render.istanbulPicker = function (mount) {
  const KEY = "tt_istanbul_hotels";
  let cands = JSON.parse(localStorage.getItem(KEY) || "null") || D().istanbulHotels;
  const picker = U().el("div", "picker");

  const save = () => localStorage.setItem(KEY, JSON.stringify(cands));

  const draw = () => {
    picker.innerHTML = "";
    cands.forEach((c, idx) => {
      const card = U().el("div", "glass cand" + (c.selected ? " selected" : ""));
      card.innerHTML = `
        ${c.selected ? '<span class="badge">المعتمد</span>' : ""}
        <div class="thumb">🏙️</div>
        <input data-k="name" placeholder="اسم الفندق" value="${c.name || ""}">
        <input data-k="bookingUrl" placeholder="رابط Booking" value="${c.bookingUrl || ""}">
        <input data-k="mapsUrl" placeholder="رابط Google Maps" value="${c.mapsUrl || ""}">
        <input data-k="rating" type="number" min="0" max="10" step="0.1" placeholder="التقييم (0-10)" value="${c.rating || ""}">
        <textarea data-k="notes" placeholder="ملاحظات">${c.notes || ""}</textarea>
        <div class="cand-actions">
          <button class="btn btn-primary btn-sm set">${c.selected ? "معتمد ✓" : "Set as Selected"}</button>
          ${c.bookingUrl ? `<a class="btn btn-ghost btn-sm" href="${c.bookingUrl}" target="_blank" rel="noopener">Booking</a>` : ""}
          ${c.mapsUrl ? `<a class="btn btn-ghost btn-sm" href="${c.mapsUrl}" target="_blank" rel="noopener">Maps</a>` : ""}
        </div>`;
      card.querySelectorAll("[data-k]").forEach((inp) => {
        inp.addEventListener("input", () => { cands[idx][inp.dataset.k] = inp.value; save(); });
      });
      card.querySelector(".set").addEventListener("click", () => {
        cands.forEach((x, i) => (x.selected = i === idx));
        save(); draw();
      });
      picker.appendChild(card);
    });
    // add-new button
    const add = U().el("button", "glass cand", `<div class="thumb">➕</div><p style="text-align:center;opacity:.8">إضافة فندق للمقارنة</p>`);
    add.style.display = "grid"; add.style.placeItems = "center";
    add.addEventListener("click", () => {
      cands.push({ id: "c" + Date.now(), name: "", image: "", rating: 0, bookingUrl: "", mapsUrl: "", notes: "", selected: false });
      save(); draw();
    });
    picker.appendChild(add);
  };
  draw();
  mount.appendChild(picker);
};

/* ---------- Gallery placeholders per city ---------- */
TT.render.gallery = function (mount) {
  const g = U().el("div", "gallery");
  for (let i = 0; i < 8; i++) g.appendChild(U().el("div", "cell", "🖼️"));
  mount.appendChild(g);
};
