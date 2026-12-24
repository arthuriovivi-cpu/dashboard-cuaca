// Semua permintaan ke Open-Meteo. Gratis dan tanpa API key untuk pemakaian
// non-komersial, jadi hasilnya disimpan 15 menit supaya tidak boros.

import { read, write } from "./storage.js";

const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";
const SEARCH_URL = "https://geocoding-api.open-meteo.com/v1/search";
const TIMEOUT = 12_000;
const MAX_CACHED = 8;
const MAX_STALE = 12 * 3_600_000;
export const FRESH = 15 * 60_000;

export class ApiError extends Error {
  constructor(kind, options) {
    super(kind, options);
    this.name = "ApiError";
    this.kind = kind;
  }
}

/** Mengembalikan { json, savedAt, stale }. `stale` berarti data lama karena gagal memuat. */
export async function getForecast({ lat, lon }, { signal, force = false } = {}) {
  const key = `${lat.toFixed(2)},${lon.toFixed(2)}`;
  const cache = read("cache-2", {});
  const saved = cache[key];
  if (!force && saved && Date.now() - saved.savedAt < FRESH) {
    return { ...saved, stale: false };
  }

  const params = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    timezone: "auto",
    forecast_days: 8, // hari ke-8 dibutuhkan untuk jam terakhir hari ke-7
    current:
      "temperature_2m,apparent_temperature,precipitation,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m",
    hourly:
      "temperature_2m,apparent_temperature,precipitation,precipitation_probability,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m",
    daily: "temperature_2m_max,temperature_2m_min,sunrise,sunset,daylight_duration",
  });

  try {
    const json = await request(`${FORECAST_URL}?${params}`, signal);
    const entry = { json, savedAt: Date.now() };
    cache[key] = entry;
    write("cache-2", newestOnly(cache));
    return { ...entry, stale: false };
  } catch (error) {
    const usable = saved && Date.now() - saved.savedAt < MAX_STALE;
    if (error instanceof ApiError && usable) return { ...saved, stale: true, error };
    throw error;
  }
}

/** Hujan hari ini untuk banyak kota sekaligus, cukup dengan satu permintaan. */
export async function getRainToday(places, signal) {
  const params = new URLSearchParams({
    latitude: places.map((place) => place.lat).join(","),
    longitude: places.map((place) => place.lon).join(","),
    timezone: "auto",
    forecast_days: 2,
    current: "precipitation",
    hourly: "precipitation,precipitation_probability,weather_code",
  });
  const json = await request(`${FORECAST_URL}?${params}`, signal);
  return [json].flat(); // satu kota dijawab dengan objek, bukan array
}

export async function searchPlaces(query, signal) {
  const params = new URLSearchParams({ name: query, count: 8, language: "id", format: "json" });
  const { results = [] } = await request(`${SEARCH_URL}?${params}`, signal);
  return results.map((result) => ({
    name: result.name,
    region: result.admin1 ?? "",
    country: result.country_code ?? "",
    lat: result.latitude,
    lon: result.longitude,
  }));
}

async function request(url, signal) {
  const timeout = AbortSignal.timeout(TIMEOUT);
  const signals = signal ? AbortSignal.any([signal, timeout]) : timeout;
  let response;
  let body;
  try {
    response = await fetch(url, { signal: signals });
    body = await response.json();
  } catch (error) {
    if (signal?.aborted) throw error; // dibatalkan karena ada permintaan baru
    if (error.name === "TimeoutError") throw new ApiError("timeout", { cause: error });
    if (response) throw new ApiError("server", { cause: error });
    throw new ApiError(navigator.onLine ? "timeout" : "offline", { cause: error });
  }
  if (response.ok && !body.error) return body;

  const reason = body.reason ?? "";
  if (response.status === 429 || /limit exceeded/i.test(reason)) {
    throw new ApiError(/daily/i.test(reason) ? "limit-day" : "limit-soon");
  }
  throw new ApiError("server");
}

function newestOnly(cache) {
  const entries = Object.entries(cache).sort(([, a], [, b]) => b.savedAt - a.savedAt);
  return Object.fromEntries(entries.slice(0, MAX_CACHED));
}
