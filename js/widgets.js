/* Countdowns, trip bar, weather, prayer times, currency. All keyless public APIs. */
window.TT = window.TT || {};
TT.widgets = {};

const _U = () => TT.util;

/* ---------- Haversine ---------- */
function haversine(a, b) {
  const R = 6371, toRad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * toRad, dLng = (b.lng - a.lng) * toRad;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * toRad) * Math.cos(b.lat * toRad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

/* ---------- Countdown (main + per-flight) ---------- */
TT.widgets.startCountdowns = function () {
  const target = new Date(TT.data.trip.tripStart).getTime();
  const main = document.getElementById("mainCountdown");

  const render = () => {
    const now = Date.now();
    let diff = Math.max(0, target - now);
    const d = Math.floor(diff / 864e5);
    const h = Math.floor((diff % 864e5) / 36e5);
    const m = Math.floor((diff % 36e5) / 6e4);
    const s = Math.floor((diff % 6e4) / 1e3);
    if (main) {
      main.innerHTML = `
        ${unit(d, "يوم")}${unit(h, "ساعة")}${unit(m, "دقيقة")}${unit(s, "ثانية")}`;
    }
    // per-flight
    document.querySelectorAll("[data-flight-count]").forEach((el) => {
      const t = new Date(el.getAttribute("data-flight-count")).getTime();
      let fd = t - now;
      if (fd <= 0) { el.textContent = "أقلعت ✈️"; return; }
      const dd = Math.floor(fd / 864e5), hh = Math.floor((fd % 864e5) / 36e5), mm = Math.floor((fd % 36e5) / 6e4);
      el.textContent = `${dd}ي ${hh}س ${mm}د`;
    });
  };
  const unit = (n, l) => `<div class="cd-unit"><div class="n">${String(n).padStart(2, "0")}</div><div class="l">${l}</div></div>`;
  render();
  setInterval(render, 1000);
};

/* ---------- Trip bar ---------- */
TT.widgets.initTripbar = function () {
  const bar = document.getElementById("tripbar");
  const order = ["trabzon", "uzungol", "ayder", "hamsikoy", "trabzon2", "istanbul"];
  const cities = TT.data.cities;
  const routeCoords = order.map((id) => cities.find((c) => c.id === id)).filter(Boolean);
  let totalDist = 0;
  for (let i = 1; i < routeCoords.length; i++) totalDist += haversine(routeCoords[i - 1], routeCoords[i]);

  const cur = document.getElementById("tbCurrent");
  const next = document.getElementById("tbNext");
  const dist = document.getElementById("tbDist");
  const days = document.getElementById("tbDays");

  const remainingDays = () => {
    const end = new Date(TT.data.trip.tripEnd).getTime();
    const start = new Date(TT.data.trip.tripStart).getTime();
    const now = Date.now();
    if (now < start) return Math.ceil((start - now) / 864e5) + " للانطلاق";
    if (now > end) return "انتهت";
    return Math.ceil((end - now) / 864e5) + " متبقّية";
  };

  let activeIdx = 0;
  TT.widgets.setActiveCity = (cityId) => {
    const idx = order.indexOf(cityId);
    if (idx < 0) return;
    activeIdx = idx;
    const c = routeCoords[idx];
    cur.textContent = c ? c.name : "—";
    next.textContent = routeCoords[idx + 1] ? routeCoords[idx + 1].name : "العودة";
    let covered = 0;
    for (let i = 1; i <= idx; i++) covered += haversine(routeCoords[i - 1], routeCoords[i]);
    dist.textContent = Math.round(covered) + " / " + Math.round(totalDist) + " كم";
    days.textContent = remainingDays();
  };

  // show after leaving hero
  window.addEventListener("scroll", () => {
    if (window.scrollY > window.innerHeight * 0.9) bar.classList.add("show");
    else bar.classList.remove("show");
  }, { passive: true });

  TT.widgets.setActiveCity("trabzon");
  setInterval(() => { days.textContent = remainingDays(); }, 60000);
};

/* ---------- Weather (Open-Meteo, keyless) ---------- */
TT.widgets.initWeather = function (mount) {
  const cities = TT.data.cities.filter((c) => c.type === "city" && c.id !== "trabzon2");
  const sel = _U().el("div", "city-select");
  const panel = _U().el("div", "widget glass");
  panel.innerHTML = `<h3>🌦️ الطقس</h3><div id="wxBody">اختر مدينة…</div>`;

  const codeText = (c) => {
    if (c === 0) return ["مشمس", "☀️"];
    if ([1,2,3].includes(c)) return ["غائم جزئيًا", "⛅"];
    if ([45,48].includes(c)) return ["ضباب", "🌫️"];
    if ([51,53,55,61,63,65,80,81,82].includes(c)) return ["مطر", "🌧️"];
    if ([71,73,75,85,86].includes(c)) return ["ثلوج", "🌨️"];
    if ([95,96,99].includes(c)) return ["عواصف", "⛈️"];
    return ["—", "🌡️"];
  };

  const load = async (city) => {
    const body = panel.querySelector("#wxBody");
    body.innerHTML = "…جارٍ التحميل";
    try {
      const url = `${TT.data.trip.api.weatherBase}?latitude=${city.lat}&longitude=${city.lng}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&daily=temperature_2m_max,temperature_2m_min,weather_code&timezone=auto&forecast_days=3`;
      const r = await fetch(url); const j = await r.json();
      const cur = j.current; const [txt, emo] = codeText(cur.weather_code);
      let fc = "";
      const days = ["الأحد","الإثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"];
      j.daily.time.forEach((t, i) => {
        const dn = days[new Date(t).getDay()];
        const [, e] = codeText(j.daily.weather_code[i]);
        fc += `<div class="wx-row"><span>${dn} ${e}</span><span class="num">${Math.round(j.daily.temperature_2m_min[i])}° / ${Math.round(j.daily.temperature_2m_max[i])}°</span></div>`;
      });
      body.innerHTML = `
        <div style="display:flex;align-items:center;gap:.8rem;margin-bottom:.6rem">
          <div style="font-size:2.4rem">${emo}</div>
          <div><div class="wx-temp">${Math.round(cur.temperature_2m)}°</div><div style="opacity:.8">${txt} · ${city.name}</div></div>
        </div>
        <div class="wx-row"><span>الرطوبة 💧</span><span class="num">${cur.relative_humidity_2m}%</span></div>
        <div class="wx-row"><span>الرياح 💨</span><span class="num">${Math.round(cur.wind_speed_10m)} كم/س</span></div>
        <div style="margin-top:.6rem;opacity:.8;font-size:.8rem">التوقعات:</div>${fc}`;
    } catch (e) {
      body.innerHTML = "تعذّر جلب الطقس الآن. تحقق من الاتصال.";
    }
  };

  cities.forEach((c, i) => {
    const b = _U().el("button", "chip" + (i === 0 ? " active" : ""), c.name);
    b.addEventListener("click", () => {
      sel.querySelectorAll(".chip").forEach((x) => x.classList.remove("active"));
      b.classList.add("active"); load(c);
    });
    sel.appendChild(b);
  });
  mount.appendChild(sel);
  mount.appendChild(panel);
  load(cities[0]);
};

/* ---------- Prayer times (Aladhan, method 13 = Diyanet Turkey) ---------- */
TT.widgets.initPrayer = function (mount) {
  const cities = TT.data.cities.filter((c) => c.type === "city" && c.id !== "trabzon2");
  const sel = _U().el("div", "city-select");
  const panel = _U().el("div", "widget glass");
  panel.innerHTML = `<h3>🕌 مواقيت الصلاة</h3><div id="prBody">اختر مدينة…</div>`;
  const names = { Fajr: "الفجر", Sunrise: "الشروق", Dhuhr: "الظهر", Asr: "العصر", Maghrib: "المغرب", Isha: "العشاء" };

  const load = async (city) => {
    const body = panel.querySelector("#prBody");
    body.innerHTML = "…جارٍ التحميل";
    try {
      const d = new Date();
      const ds = `${String(d.getDate()).padStart(2,"0")}-${String(d.getMonth()+1).padStart(2,"0")}-${d.getFullYear()}`;
      const url = `${TT.data.trip.api.prayerBase}/${ds}?latitude=${city.lat}&longitude=${city.lng}&method=13`;
      const r = await fetch(url); const j = await r.json();
      const t = j.data.timings;
      const nowMin = d.getHours() * 60 + d.getMinutes();
      const order = ["Fajr","Sunrise","Dhuhr","Asr","Maghrib","Isha"];
      let nextKey = order.find((k) => { const [h,m] = t[k].split(":").map(Number); return h*60+m > nowMin; }) || order[0];
      body.innerHTML = order.map((k) =>
        `<div class="prayer-row ${k===nextKey?"next":""}"><span>${names[k]}${k===nextKey?" ⏰":""}</span><span class="t">${t[k]}</span></div>`
      ).join("") + `<div style="opacity:.7;font-size:.76rem;margin-top:.5rem">${city.name} · توقيت ديانت</div>`;
    } catch (e) {
      body.innerHTML = "تعذّر جلب المواقيت الآن.";
    }
  };
  cities.forEach((c, i) => {
    const b = _U().el("button", "chip" + (i === 0 ? " active" : ""), c.name);
    b.addEventListener("click", () => {
      sel.querySelectorAll(".chip").forEach((x) => x.classList.remove("active"));
      b.classList.add("active"); load(c);
    });
    sel.appendChild(b);
  });
  mount.appendChild(sel);
  mount.appendChild(panel);
  load(cities[0]);
};

/* ---------- Currency SAR <-> TRY ---------- */
TT.widgets.initCurrency = function (mount) {
  const panel = _U().el("div", "widget glass fx");
  panel.innerHTML = `
    <h3>💱 تحويل العملات</h3>
    <div class="field"><input id="fxSar" type="number" value="100" inputmode="decimal"><span class="cur">SAR</span></div>
    <button class="btn btn-ghost btn-sm swap" id="fxSwap">⇅</button>
    <div class="field"><input id="fxTry" type="number" value="0" inputmode="decimal"><span class="cur">TRY</span></div>
    <div class="rate" id="fxRate">…جارٍ جلب سعر الصرف</div>`;
  mount.appendChild(panel);

  let rate = 10.7; // fallback SAR->TRY, updated live
  const sar = panel.querySelector("#fxSar");
  const tryf = panel.querySelector("#fxTry");
  const rateEl = panel.querySelector("#fxRate");
  const fromSar = () => { tryf.value = (parseFloat(sar.value || 0) * rate).toFixed(2); };
  const fromTry = () => { sar.value = (parseFloat(tryf.value || 0) / rate).toFixed(2); };
  sar.addEventListener("input", fromSar);
  tryf.addEventListener("input", fromTry);
  panel.querySelector("#fxSwap").addEventListener("click", () => {
    const s = sar.value; sar.value = tryf.value; tryf.value = s;
  });

  fetch(TT.data.trip.api.fxBase).then((r) => r.json()).then((j) => {
    if (j && j.rates && j.rates.TRY) {
      rate = j.rates.TRY;
      rateEl.textContent = `1 SAR = ${rate.toFixed(2)} TRY · تحديث مباشر`;
    } else throw new Error("no rate");
  }).catch(() => {
    rateEl.textContent = `1 SAR ≈ ${rate.toFixed(2)} TRY · سعر تقريبي (بدون اتصال)`;
  }).finally(fromSar);
  fromSar();
};
