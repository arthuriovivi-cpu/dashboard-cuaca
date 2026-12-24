// Fungsi kecil untuk mengubah angka dan kode dari API menjadi tulisan Indonesia.

const longDate = new Intl.DateTimeFormat("id-ID", {
  weekday: "long",
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});
const decimal = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 });
const countryNames = new Intl.DisplayNames("id-ID", { type: "region" });

export const degrees = (value) => `${Math.round(value)}°`;
export const millimeters = (value) => `${decimal.format(value)} mm`;

export function clock(hour) {
  return `${String(hour).padStart(2, "0")}.00`;
}

/** "2026-12-25T09:45" menjadi "09.45". */
export function clockFromIso(iso) {
  return iso.slice(11, 16).replace(":", ".");
}

/** 17.75 menjadi "17.45". */
export function clockFromHour(hour) {
  const minutes = Math.round(hour * 60);
  const pad = (value) => String(value).padStart(2, "0");
  return `${pad(Math.floor(minutes / 60))}.${pad(minutes % 60)}`;
}

/** Nama hari relatif terhadap `today`. Keduanya berformat "YYYY-MM-DD". */
export function dayName(date, today) {
  const distance = (Date.parse(date) - Date.parse(today)) / 86_400_000;
  const full = longDate.format(new Date(date)).replace(",", "");
  if (distance === 0) return { main: "Hari ini", extra: full };
  if (distance === 1) return { main: "Besok", extra: full };
  return { main: full, extra: "" };
}

const WIND_NAMES = [
  "utara",
  "timur laut",
  "timur",
  "tenggara",
  "selatan",
  "barat daya",
  "barat",
  "barat laut",
];

/** Arah asal angin. 0 derajat berarti angin datang dari utara. */
export function windName(direction) {
  return WIND_NAMES[Math.round(direction / 45) % 8];
}

// Kode cuaca WMO yang dipakai Open-Meteo.
const WEATHER_NAMES = {
  0: "Cerah",
  1: "Cerah berawan",
  2: "Berawan",
  3: "Berawan tebal",
  45: "Berkabut",
  48: "Berkabut",
  51: "Gerimis",
  53: "Gerimis",
  55: "Gerimis rapat",
  56: "Gerimis beku",
  57: "Gerimis beku",
  61: "Hujan ringan",
  63: "Hujan sedang",
  65: "Hujan lebat",
  66: "Hujan beku",
  67: "Hujan beku",
  71: "Salju ringan",
  73: "Salju sedang",
  75: "Salju lebat",
  77: "Butiran salju",
  80: "Hujan ringan",
  81: "Hujan sedang",
  82: "Hujan sangat lebat",
  85: "Salju ringan",
  86: "Salju lebat",
  95: "Hujan petir",
  96: "Hujan petir dan es",
  97: "Hujan petir lebat",
  99: "Hujan petir dan es",
};

export const weatherName = (code) => WEATHER_NAMES[code] ?? "Cuaca tidak dikenal";
export const isSnow = (code) => (code >= 71 && code <= 77) || code === 85 || code === 86;
export const isThunder = (code) => code >= 95;

/**
 * Keterangan wilayah di bawah nama kota. Negara hanya ditulis kalau di luar
 * Indonesia, dan nama yang sama tidak diulang (misalnya "Tokyo, Tokyo").
 */
export function regionLabel({ name, region, country }) {
  const parts = [];
  if (region && region !== name) parts.push(region);
  if (country && country !== "ID") parts.push(countryNames.of(country));
  return parts.join(", ");
}
