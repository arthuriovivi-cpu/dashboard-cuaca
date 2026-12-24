import { ApiError, FRESH, getForecast, getRainToday } from "./api.js";
import { renderDays } from "./days.js";
import { el } from "./dom.js";
import {
  clockFromHour,
  clockFromIso,
  degrees,
  regionLabel,
  weatherName,
  windName,
} from "./format.js";
import { isRaining, localIso, parseForecast, readHours } from "./forecast.js";
import { describeRain } from "./rain.js";
import { setupSearch } from "./search.js";
import { read, write } from "./storage.js";

const DEFAULT_PLACE = { name: "Jakarta", region: "", country: "ID", lat: -6.2146, lon: 106.8451 };
const MAX_SAVED = 12;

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
const page = {
  main: $("isi"),
  name: $("nama-kota"),
  region: $("wilayah"),
  now: $("sekarang"),
  save: $("simpan"),
  notice: $("kabar"),
  days: $("hari"),
  saved: $("tersimpan"),
  locate: $("lokasi"),
};

let place = placeFromUrl() ?? read("last", null) ?? DEFAULT_PLACE;
let saved = read("saved", []);
let loadedAt = 0;
let controller;

const samePlace = (a, b) => Math.abs(a.lat - b.lat) < 0.005 && Math.abs(a.lon - b.lon) < 0.005;

async function load(next, { force = false } = {}) {
  const changed = !samePlace(next, place) || !page.days.children.length;
  place = next;
  controller?.abort();
  controller = new AbortController();
  const { signal } = controller;

  renderHeading();
  renderSaved();
  page.main.setAttribute("aria-busy", "true");
  if (changed) {
    page.now.textContent = "";
    page.days.replaceChildren();
    showNotice(`Mengambil prakiraan ${place.name}…`);
  }

  try {
    const result = await getForecast(place, { signal, force });
    const forecast = parseForecast(result.json);
    loadedAt = result.savedAt;
    renderForecast(forecast);
    if (result.stale) {
      showNotice(
        `${PROBLEMS[result.error.kind]} Yang tampil data pukul ${localTime(loadedAt)}.`,
        true,
      );
    } else {
      showNotice("");
    }
    if (!place.device) write("last", place);
  } catch (error) {
    if (signal.aborted) return;
    if (!(error instanceof ApiError)) throw error;
    showNotice(PROBLEMS[error.kind], true);
  } finally {
    if (!signal.aborted) page.main.removeAttribute("aria-busy");
  }
}

function renderHeading() {
  page.name.textContent = place.name;
  page.region.textContent = regionLabel(place);
  document.title = `${place.name} | Kapan Hujan`;
  const isSaved = saved.some((item) => samePlace(item, place));
  page.save.hidden = Boolean(place.device);
  page.save.textContent = isSaved ? "Hapus dari simpanan" : "Simpan kota";
}

function renderForecast(forecast) {
  const { now, days } = forecast;
  page.now.replaceChildren(
    el("strong", {}, degrees(now.temp)),
    ` pukul ${clockFromIso(now.time)}, terasa ${degrees(now.feels)}. ` +
      `${weatherName(now.code)}, kelembapan ${now.humidity}%, ` +
      `angin ${Math.round(now.wind)} km/j dari ${windName(now.windFrom)}.`,
  );
  const [sunrise, sunset] = days[0].daylight;
  if (sunrise > 0 && sunset < 24 && sunrise < sunset) {
    page.now.append(
      ` Matahari terbit ${clockFromHour(sunrise)}, terbenam ${clockFromHour(sunset)}.`,
    );
  }
  // Pita gelap di latar halaman: sebelum matahari terbit dan setelah terbenam.
  document.body.style.setProperty("--sunrise", `${(sunrise / 24) * 100}%`);
  document.body.style.setProperty("--sunset", `${(sunset / 24) * 100}%`);
  renderDays(page.days, forecast);
}

function showNotice(text, canRetry = false) {
  page.notice.replaceChildren(text);
  if (!canRetry) return;
  const retry = el("button", { type: "button", class: "button" }, "Muat ulang");
  retry.addEventListener("click", () => load(place, { force: true }));
  page.notice.append(" ", retry);
}

function renderSaved() {
  page.saved.hidden = saved.length === 0;
  page.saved.replaceChildren(
    ...saved.map((item) => {
      const button = el(
        "button",
        { type: "button", "aria-current": samePlace(item, place) ? "true" : null },
        el("span", {}, item.name),
        item.rain
          ? el("span", { class: item.rain.wet ? "is-wet" : "is-dry" }, ` ${item.rain.short}`)
          : null,
      );
      button.addEventListener("click", () => go(item));
      return button;
    }),
  );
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
    renderSaved();
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
  }
}

function toggleSaved() {
  const exists = saved.some((item) => samePlace(item, place));
  saved = exists
    ? saved.filter((item) => !samePlace(item, place))
    : [...saved, place].slice(-MAX_SAVED);
  write(
    "saved",
    saved.map(({ rain, ...item }) => item),
  );
  renderHeading();
  renderSaved();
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
  page.locate.disabled = true;
  navigator.geolocation.getCurrentPosition(
    ({ coords }) => {
      page.locate.disabled = false;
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
      page.locate.disabled = false;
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

setupSearch({
  form: $("cari"),
  input: $("kata-kunci"),
  list: $("saran"),
  status: $("status-cari"),
  onPick: go,
});
page.save.addEventListener("click", toggleSaved);
page.locate.addEventListener("click", useDeviceLocation);
window.addEventListener("popstate", () => load(placeFromUrl() ?? read("last", DEFAULT_PLACE)));
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "visible" || Date.now() - loadedAt < FRESH) return;
  load(place);
  refreshSaved();
});

$("belum-jalan").remove();
load(place);
refreshSaved();
