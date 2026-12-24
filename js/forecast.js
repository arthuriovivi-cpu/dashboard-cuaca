// Mengubah jawaban Open-Meteo menjadi bentuk yang enak dipakai halaman ini:
// satu hari berisi 24 jam, jam ke-14 berarti rentang 14.00 sampai 15.00.

const HOURS = 24;
const HALF_HOUR = 30 * 60_000;
const DRIZZLE = 0.1; // mm dalam 15 menit. Di bawah ini belum pantas disebut hujan.

/**
 * `at` adalah saat halaman dibuka. Data bisa saja diambil lebih dulu dan
 * disimpan, jadi "sekarang" dihitung dari jam asli, bukan dari isi datanya.
 */
export function parseForecast(json, at = Date.now()) {
  const { current, hourly, daily, utc_offset_seconds: offset } = json;
  const localNow = localIso(at, offset);
  const today = localNow.slice(0, 10);
  const firstDay = Math.max(0, daily.time.indexOf(today));
  const measuredAt = Date.parse(`${current.time}Z`) - offset * 1000;

  return {
    today,
    now: {
      hour: decimalHour(localNow),
      time: current.time,
      temp: current.temperature_2m,
      feels: current.apparent_temperature,
      humidity: current.relative_humidity_2m,
      wind: current.wind_speed_10m,
      windFrom: current.wind_direction_10m,
      code: current.weather_code,
      // Pengamatan yang sudah lama tidak bisa dipakai untuk bilang "sedang hujan".
      raining: at - measuredAt < HALF_HOUR && isRaining(current),
    },
    days: daily.time.slice(firstDay, firstDay + 7).map((date, i) => {
      const index = firstDay + i;
      return {
        date,
        min: daily.temperature_2m_min[index],
        max: daily.temperature_2m_max[index],
        daylight: daylight(
          date,
          daily.sunrise[index],
          daily.sunset[index],
          daily.daylight_duration[index],
        ),
        hours: readHours(hourly, date),
        temps: readTemps(hourly, date),
      };
    }),
  };
}

export const isRaining = (current) => current.precipitation >= DRIZZLE;

/** Waktu setempat di kota itu, misalnya "2026-12-25T09:45". */
export function localIso(at, offsetSeconds) {
  return new Date(at + offsetSeconds * 1000).toISOString().slice(0, 16);
}

export function readHours(hourly, date) {
  const first = hourly.time.indexOf(`${date}T00:00`);
  return Array.from({ length: HOURS }, (_, hour) => {
    const i = first + hour;
    return {
      temp: hourly.temperature_2m?.[i] ?? null,
      feels: hourly.apparent_temperature?.[i] ?? null,
      wind: hourly.wind_speed_10m?.[i] ?? null,
      windFrom: hourly.wind_direction_10m?.[i] ?? null,
      code: hourly.weather_code?.[i] ?? null,
      // Hujan di API dijumlahkan dari satu jam SEBELUMNYA. Jadi hujan untuk
      // rentang 14.00-15.00 tersimpan di baris 15.00.
      rain: hourly.precipitation[i + 1] ?? 0,
      chance: hourly.precipitation_probability[i + 1] ?? 0,
    };
  });
}

/** 25 titik suhu, supaya garisnya menyambung sampai pukul 24.00. */
function readTemps(hourly, date) {
  const first = hourly.time.indexOf(`${date}T00:00`);
  const temps = hourly.temperature_2m.slice(first, first + HOURS + 1);
  while (temps.length < HOURS + 1) temps.push(temps.at(-1));
  return temps;
}

function daylight(date, sunrise, sunset, seconds) {
  // Dekat kutub matahari bisa tidak terbit atau tidak terbenam sama sekali.
  if (seconds <= 0) return [12, 12];
  if (seconds >= 86_400) return [0, HOURS];
  const start = sunrise.startsWith(date) ? decimalHour(sunrise) : 0;
  const end = sunset.startsWith(date) ? decimalHour(sunset) : HOURS;
  return [start, end];
}

function decimalHour(iso) {
  return Number(iso.slice(11, 13)) + Number(iso.slice(14, 16)) / 60;
}
