// Mengubah jawaban Open-Meteo menjadi bentuk yang enak dipakai halaman ini:
// satu hari berisi 24 jam, jam ke-14 berarti rentang 14.00 sampai 15.00.

const HOURS = 24;
const HALF_HOUR = 30 * 60_000;
const FIRST_WET_CODE = 51;
const LIGHT_RAIN = 61;
const OVERCAST = 3;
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
      temp: current.temperature_2m,
      feels: current.apparent_temperature,
      wind: current.wind_speed_10m,
      windFrom: current.wind_direction_10m,
      code: current.weather_code,
      cloud: current.cloud_cover,
      // Pengamatan yang sudah lama tidak bisa dipakai untuk bilang "sedang hujan",
      // dan prakiraan jam ini lebih tepat daripada suhu dua jam lalu.
      fresh: at - measuredAt < HALF_HOUR,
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
      cloud: hourly.cloud_cover?.[i] ?? null,
      code: hourCode(hourly, i),
      // Hujan di API dijumlahkan dari satu jam SEBELUMNYA. Jadi hujan untuk
      // rentang 14.00-15.00 tersimpan di baris 15.00.
      rain: hourly.precipitation[i + 1] ?? 0,
      chance: hourly.precipitation_probability[i + 1] ?? 0,
    };
  });
}

/**
 * Kode cuaca untuk satu rentang jam. Kode hujan mengikuti baris berikutnya,
 * sama seperti jumlah hujannya, supaya ikon dan angkanya tidak bertentangan.
 */
function hourCode({ weather_code: codes, precipitation }, i) {
  const next = codes[i + 1] ?? codes[i];
  if (next >= FIRST_WET_CODE) return next;
  if ((precipitation[i + 1] ?? 0) >= 0.2) return LIGHT_RAIN;
  return codes[i] >= FIRST_WET_CODE ? OVERCAST : codes[i];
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
