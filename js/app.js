import { ApiError, FRESH, getForecast, getRainToday } from "./api.js";
import { el } from "./dom.js";
import {
  clock,
  clockFromHour,
  dayName,
  degrees,
  millimeters,
  regionLabel,
  weatherName,
  windText,
} from "./format.js";
import { isRaining, localIso, parseForecast, readHours } from "./forecast.js";
import { iconName, lineIcon, weatherIcon } from "./icons.js";
import { createDayPicker, createHourPicker, isDaytime } from "./picker.js";
import { describeRain, WET } from "./rain.js";
import { createScene } from "./scene/scene.js";
import { setupSearch } from "./search.js";
import { read, write } from "./storage.js";
import { dailyTips, laundryWindow } from "./tips.js";

const CITIES = [
  { name: "Jakarta", region: "", country: "ID", lat: -6.21462, lon: 106.84513 },
  { name: "Surabaya", region: "Jawa Timur", country: "ID", lat: -7.24917, lon: 112.75083 },
  { name: "Bandung", region: "Jawa Barat", country: "ID", lat: -6.92222, lon: 107.60694 },
  { name: "Yogyakarta", region: "", country: "ID", lat: -7.80139, lon: 110.36472 },
  { name: "Denpasar", region: "Bali", country: "ID", lat: -8.65, lon: 115.21667 },
  { name: "Medan", region: "Sumatera Utara", country: "ID", lat: 3.58333, lon: 98.66667 },
  { name: "Makassar", region: "Sulawesi Selatan", country: "ID", lat: -5.14861, lon: 119.43194 },
];
const MAX_SAVED = 12;
const PLAY_SECONDS = 18; // lama memutar satu hari penuh

const PROBLEMS = {
  offline: "Tidak ada koneksi internet. Sambungkan lagi, lalu muat ulang.",
  timeout: "Server prakiraan tidak menjawab. Periksa koneksi, lalu muat ulang.",
  server: "Server prakiraan sedang bermasalah. Coba muat ulang beberapa menit lagi.",
  "limit-day":
    "Jatah harian Open-Meteo untuk jaringan ini sudah habis. Coba lagi besok atau pakai jaringan lain.",
  "limit-soon":
    "Terlalu banyak permintaan ke Open-Meteo dari jaringan ini. Tunggu beberapa menit, lalu muat ulang.",
};

const $ = (id) => document.getElementById(id);
const scene = createScene($("pemandangan"), $("kini"));
const hourPicker = createHourPicker($("jam"), (hour) => {
  stopPlaying();
  selectHour(hour);
});
const dayPicker = createDayPicker($("hari"), (day) => {
  stopPlaying();
  selectDay(day);
});

let place = placeFromUrl() ?? read("last", null) ?? CITIES[0];
let saved = read("saved", []);
let forecast = null;
let loadedAt = 0;
let controller;

// Yang sedang dilihat. `hour` null berarti saat ini juga, mengikuti jam asli.
let day = 0;
let hour = null;

const samePlace = (a, b) => Math.abs(a.lat - b.lat) < 0.005 && Math.abs(a.lon - b.lon) < 0.005;

/* Memuat data */

async function load(next, { force = false } = {}) {
  const changed = !samePlace(next, place) || !forecast;
  place = next;
  controller?.abort();
  controller = new AbortController();
  const { signal } = controller;

  stopPlaying();
  renderPlace();
  $("lembar").setAttribute("aria-busy", "true");
  $("lembar").classList.remove("is-failed");
  if (changed) {
    forecast = null;
    $("kini").hidden = true;
    $("lembar").classList.add("is-empty");
    showNotice(`Mengambil prakiraan ${place.name}…`);
  }

  try {
    const result = await getForecast(place, { signal, force });
    const first = !forecast;
    forecast = parseForecast(result.json);
    loadedAt = result.savedAt;
    renderForecast(first);
    showNotice(
      result.stale
        ? `${PROBLEMS[result.error.kind]} Yang tampil data pukul ${localTime(loadedAt)}.`
        : "",
      result.stale,
    );
    if (!place.device) write("last", place);
  } catch (error) {
    if (signal.aborted) return;
    if (!(error instanceof ApiError)) throw error;
    $("lembar").classList.toggle("is-failed", !forecast);
    showNotice(PROBLEMS[error.kind], true);
  } finally {
    if (!signal.aborted) $("lembar").removeAttribute("aria-busy");
  }
}

/** Ringkasan hujan di samping nama tiap kota tersimpan. Pelengkap, jadi kegagalannya diam. */
async function refreshSaved() {
  if (!saved.length) return;
  try {
    const answers = await getRainToday(saved);
    saved = saved.map((item, i) => {
      const { current, hourly, utc_offset_seconds: offset } = answers[i];
      const now = localIso(Date.now(), offset);
      const { wet, short } = describeRain(readHours(hourly, now.slice(0, 10)), {
        nowHour: Number(now.slice(11, 13)),
        rainingNow: isRaining(current),
      });
      return { ...item, rain: { wet, short } };
    });
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
  }
}

/* Menampilkan */

function renderPlace() {
  $("nama-kota").textContent = place.name;
  $("wilayah").textContent = regionLabel(place);
  document.title = `${place.name} | Kapan Hujan`;
  const isSaved = saved.some((item) => samePlace(item, place));
  const button = $("simpan");
  button.hidden = Boolean(place.device);
  button.setAttribute("aria-pressed", String(isSaved));
  button.replaceChildren(lineIcon("star"), el("span", {}, isSaved ? "Tersimpan" : "Simpan"));
}

function renderForecast(instant) {
  $("lembar").classList.remove("is-empty");
  $("kini").hidden = false;
  day = 0;
  hour = null;
  dayPicker.fill(forecast);
  renderDay(instant);
}

/** Semua yang berubah saat harinya berganti. */
function renderDay(instant = false) {
  const current = forecast.days[day];
  const isToday = current.date === forecast.today;
  const { name, date } = dayName(current.date, forecast.today);
  const nowHour = isToday ? Math.floor(forecast.now.hour) : null;

  dayPicker.select(day);
  hourPicker.fill(current, { nowHour, nowSlot: isToday ? currentSlot() : null });
  $("judul-jam").textContent = `${name}, ${date}`;
  $("judul-saran").textContent = `Enaknya ${day < 2 ? name.toLowerCase() : name} ngapain?`;
  $("saran-harian").replaceChildren(
    ...dailyTips(current, nowHour ?? 0).map((tip) =>
      el("div", {}, lineIcon(tip.icon), el("dt", {}, tip.title), el("dd", {}, tip.text)),
    ),
  );

  const rain = describeRain(
    current.hours,
    isToday ? { nowHour: forecast.now.hour, rainingNow: forecast.now.raining } : {},
  );
  $("jawaban").textContent = rain.headline;
  renderMoment(instant);
}

/** Semua yang berubah saat jamnya berganti. */
function renderMoment(instant = false) {
  const current = forecast.days[day];
  const live = hour === null;
  const at = live ? Math.floor(forecast.now.hour) : hour;
  const shown = live ? currentSlot() : current.hours[at];
  const { name, date } = dayName(current.date, forecast.today);

  $("suhu").textContent = degrees(shown.temp);
  $("ikon-kini").replaceChildren(weatherIcon(iconName(shown.code, isDaytime(current, at))));
  $("langit").textContent = weatherName(shown.code);
  $("waktu").textContent = live
    ? `Sekarang, ${clockFromHour(forecast.now.hour)}`
    : `${name}${day > 1 ? ` ${date}` : ""}, pukul ${clock(at)}`;
  $("rincian").replaceChildren(
    ...[
      ["Terasa", degrees(shown.feels)],
      windText(shown.wind, shown.windFrom),
      shown.rain >= WET
        ? [`Hujan ${millimeters(shown.rain)},`, `peluang ${shown.chance}%`]
        : ["Peluang hujan", `${shown.chance}%`],
    ].map(([first, second]) => el("li", {}, el("span", {}, first), " ", el("span", {}, second))),
  );

  hourPicker.select(at);
  $("kembali").hidden = live;
  showScene(live ? forecast.now.hour : at + 0.5, { instant });
}

/** Jam ini memakai pengamatan terbaru kalau masih segar, karena lebih tepat daripada prakiraan. */
function currentSlot() {
  const { now, days } = forecast;
  const slot = days[0].hours[Math.floor(now.hour)];
  if (!now.fresh) return slot;
  const { temp, feels, wind, windFrom, cloud } = now;
  return {
    ...slot,
    temp,
    feels,
    wind,
    windFrom,
    cloud,
    code: slot.rain >= WET ? slot.code : now.code,
  };
}

function showScene(time, { instant = false } = {}) {
  const current = forecast.days[day];
  const at = Math.min(23, Math.floor(time));
  const { rain, code, cloud, wind } = hour === null ? currentSlot() : current.hours[at];
  const drying = laundryWindow(current);
  const snowing = iconName(code, true) === "snow";
  const strength = rain >= WET ? 1 - Math.exp(-rain / 4) : 0;
  scene.show(
    {
      time,
      rise: current.daylight[0],
      set: current.daylight[1],
      cover: Math.max(cloud / 100, strength > 0 ? 0.85 : 0),
      rain: snowing ? 0 : Math.max(strength, strength > 0 ? 0.12 : 0),
      snow: snowing ? Math.max(strength, 0.3) : 0,
      fog: code === 45 || code === 48 ? 1 : 0,
      wind: Math.min(1, wind / 40),
      thunder: code >= 95,
      laundry: drying && at >= drying.start && at < drying.end ? 1 : 0,
      kite: wind >= 7 && wind <= 38,
      date: Date.parse(current.date) + time * 3_600_000,
    },
    { instant },
  );
}

function selectHour(next) {
  const isNow = day === 0 && next === Math.floor(forecast.now.hour);
  hour = isNow ? null : next;
  renderMoment();
}

function selectDay(next) {
  day = next;
  const { hours, date } = forecast.days[day];
  const isToday = date === forecast.today;
  // Hari basah dibuka di jam terderasnya, supaya hujannya langsung terlihat.
  hour = isToday ? null : (describeRain(hours).peakHour ?? 12);
  renderDay();
}

function showNotice(text, canRetry = false) {
  $("kabar").replaceChildren(text);
  if (!canRetry) return;
  const retry = el("button", { type: "button", class: "retry" }, "Muat ulang");
  retry.addEventListener("click", () => load(place, { force: true }));
  $("kabar").append(" ", retry);
}

/* Memutar waktu: tombol putar dan geser langit */

let playing = 0;
let playTime = 0;

function renderPlay() {
  $("putar").replaceChildren(
    lineIcon(playing ? "pause" : "play"),
    el("span", {}, playing ? "Jeda" : "Putar 24 jam"),
  );
}

function stopPlaying() {
  if (!playing) return;
  cancelAnimationFrame(playing);
  playing = 0;
  renderPlay();
}

function togglePlaying() {
  if (playing) return stopPlaying();
  playTime = 0;
  let last = performance.now();
  const step = (time) => {
    playTime += ((time - last) / 1000 / PLAY_SECONDS) * 24;
    last = time;
    if (playTime >= 24) {
      stopPlaying();
      if (day === 0) selectHour(Math.floor(forecast.now.hour));
      return;
    }
    moveTo(playTime);
    playing = requestAnimationFrame(step);
  };
  playing = requestAnimationFrame(step);
  renderPlay();
}

/** Memindahkan waktu sedikit demi sedikit. Tulisan hanya berganti kalau jamnya berganti. */
function moveTo(time) {
  const next = Math.min(23, Math.floor(time));
  if (next !== hour) {
    hour = next;
    renderMoment();
  }
  showScene(time);
}

function setupSkyDrag(stage) {
  let start = null;
  stage.addEventListener("pointerdown", (event) => {
    if (!forecast || event.button !== 0) return;
    if (event.target.closest("button, input, a, [role=listbox]")) return;
    const time = hour === null ? forecast.now.hour : hour + 0.5;
    start = { x: event.clientX, time, moved: false };
  });
  stage.addEventListener("pointermove", (event) => {
    if (!start) return;
    const distance = event.clientX - start.x;
    if (!start.moved) {
      if (Math.abs(distance) < 6) return;
      start.moved = true;
      stopPlaying();
      stage.setPointerCapture(event.pointerId);
      stage.classList.add("is-dragging");
      scene.show({ guide: 1 });
      $("petunjuk").hidden = true;
      write("hint-done", true);
    }
    const hours = (distance / Math.max(320, stage.clientWidth * 0.6)) * 24;
    moveTo(Math.min(23.99, Math.max(0, start.time + hours)));
  });
  const finish = () => {
    if (start?.moved) {
      scene.show({ guide: 0 });
      selectHour(hour);
    }
    start = null;
    stage.classList.remove("is-dragging");
  };
  stage.addEventListener("pointerup", finish);
  stage.addEventListener("pointercancel", finish);
}

/* Kota */

function toggleSaved() {
  const exists = saved.some((item) => samePlace(item, place));
  saved = exists
    ? saved.filter((item) => !samePlace(item, place))
    : [...saved, place].slice(-MAX_SAVED);
  write(
    "saved",
    saved.map(({ rain, ...item }) => item),
  );
  renderPlace();
  if (!exists) refreshSaved();
}

function go(next) {
  const url = new URL(location.href);
  // Koordinat perangkat tidak ditulis di alamat supaya tidak ikut terbagikan.
  url.search = next.device
    ? ""
    : new URLSearchParams({
        kota: next.name,
        wilayah: next.region,
        negara: next.country,
        lat: next.lat,
        lon: next.lon,
      });
  history.pushState(null, "", url);
  load(next);
}

function placeFromUrl() {
  const query = new URLSearchParams(location.search);
  const lat = Number.parseFloat(query.get("lat"));
  const lon = Number.parseFloat(query.get("lon"));
  if (!(Math.abs(lat) <= 90) || !(Math.abs(lon) <= 180)) return null;
  const country = query.get("negara") ?? "";
  return {
    name: query.get("kota") || "Tanpa nama",
    region: query.get("wilayah") ?? "",
    country: /^[A-Z]{2}$/.test(country) ? country : "",
    lat,
    lon,
  };
}

function useDeviceLocation() {
  if (!navigator.geolocation) {
    showNotice("Browser ini tidak bisa membaca lokasi. Cari nama kotanya saja.");
    return;
  }
  const button = $("lokasi");
  button.disabled = true;
  navigator.geolocation.getCurrentPosition(
    ({ coords }) => {
      button.disabled = false;
      go({
        name: "Lokasi saya",
        region: "",
        country: "",
        // Dua angka di belakang koma sekitar 1 km, cukup untuk cuaca.
        lat: Number(coords.latitude.toFixed(2)),
        lon: Number(coords.longitude.toFixed(2)),
        device: true,
      });
    },
    (error) => {
      button.disabled = false;
      showNotice(
        error.code === error.PERMISSION_DENIED
          ? "Izin lokasi ditolak. Cari nama kotanya saja."
          : "Lokasi tidak ditemukan. Cari nama kotanya saja.",
      );
    },
    { timeout: 10_000, maximumAge: 600_000 },
  );
}

const localTime = (time) =>
  new Date(time).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });

/** Jam di layar ikut berjalan selama halamannya dibiarkan terbuka. */
function followClock() {
  if (!forecast || document.hidden) return;
  if (Date.now() - loadedAt >= FRESH) {
    if (hour === null && day === 0) load(place);
    refreshSaved();
    return;
  }
  const elapsed = (Date.now() - followClock.last) / 3_600_000;
  followClock.last = Date.now();
  const before = Math.floor(forecast.now.hour);
  forecast.now.hour = Math.min(23.99, forecast.now.hour + elapsed);
  if (hour !== null || day !== 0 || playing) return;
  if (Math.floor(forecast.now.hour) !== before) renderDay();
  else renderMoment();
}
followClock.last = Date.now();

/* Menyalakan halaman */

$("belum-jalan").remove();
const openedAt = new Date();
scene.show({ time: openedAt.getHours() + openedAt.getMinutes() / 60 }, { instant: true });
$("lokasi").prepend(lineIcon("pin"));
$("cari").prepend(lineIcon("search"));
$("petunjuk").hidden = read("hint-done", false);
renderPlay();

setupSearch({
  form: $("cari"),
  input: $("kata-kunci"),
  list: $("saran"),
  status: $("status-cari"),
  onPick: go,
  shortcuts: () => [
    { title: "Tersimpan", places: saved },
    {
      title: "Kota besar",
      places: CITIES.filter((city) => !saved.some((item) => samePlace(item, city))),
    },
  ],
});
setupSkyDrag($("panggung"));
$("simpan").addEventListener("click", toggleSaved);
$("lokasi").addEventListener("click", useDeviceLocation);
$("putar").addEventListener("click", togglePlaying);
$("kembali").addEventListener("click", () => {
  stopPlaying();
  day = 0;
  hour = null;
  renderDay();
  // Tombolnya baru saja menghilang, jadi fokus keyboard dipindah ke jam sekarang.
  $("jam").querySelector(":checked").focus({ preventScroll: true });
});
window.addEventListener("popstate", () => load(placeFromUrl() ?? read("last", CITIES[0])));
document.addEventListener("visibilitychange", followClock);
setInterval(followClock, 60_000);

load(place);
refreshSaved();
