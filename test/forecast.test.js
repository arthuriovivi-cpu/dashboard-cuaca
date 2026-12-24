import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { parseForecast } from "../js/forecast.js";

// Jawaban asli Open-Meteo untuk Surabaya, diambil 25 Desember 2026 pukul 04.15 WIB.
const surabaya = JSON.parse(
  readFileSync(new URL("./fixtures/surabaya.json", import.meta.url), "utf8"),
);

const DATES = Array.from({ length: 8 }, (_, i) =>
  new Date(Date.UTC(2026, 11, 25 + i)).toISOString().slice(0, 10),
);

/** Jawaban tiruan: 8 hari di Surabaya (UTC+7). `rainAt` dan `codeAt` diisi per baris jam. */
function answer({ rainAt = {}, codeAt = {}, daily = {} } = {}) {
  const time = DATES.flatMap((date) =>
    Array.from({ length: 24 }, (_, hour) => `${date}T${String(hour).padStart(2, "0")}:00`),
  );
  const fill = (value) => time.map(() => value);
  return {
    utc_offset_seconds: 25_200,
    current: { time: "2026-12-25T09:45", temperature_2m: 31, precipitation: 0.4 },
    hourly: {
      time,
      temperature_2m: fill(30),
      apparent_temperature: fill(35),
      precipitation: time.map((iso) => rainAt[iso] ?? 0),
      precipitation_probability: fill(50),
      weather_code: time.map((iso) => codeAt[iso] ?? 1),
      cloud_cover: fill(40),
      wind_speed_10m: fill(10),
      wind_direction_10m: fill(90),
    },
    daily: {
      time: DATES,
      temperature_2m_max: DATES.map(() => 33),
      temperature_2m_min: DATES.map(() => 25),
      sunrise: DATES.map((date) => `${date}T05:15`),
      sunset: DATES.map((date) => `${date}T17:45`),
      daylight_duration: DATES.map(() => 45_000),
      ...daily,
    },
  };
}

const wib = (iso) => Date.parse(`${iso}:00+07:00`);
const MORNING = wib("2026-12-25T09:45");

test("hujan di baris 15.00 masuk ke rentang 14.00-15.00", () => {
  const { days } = parseForecast(answer({ rainAt: { "2026-12-25T15:00": 6.2 } }), MORNING);
  assert.equal(days[0].hours[14].rain, 6.2);
  assert.equal(days[0].hours[15].rain, 0);
});

test("hujan di baris 00.00 besok masuk ke jam terakhir hari ini", () => {
  const { days } = parseForecast(answer({ rainAt: { "2026-12-26T00:00": 3 } }), MORNING);
  assert.equal(days[0].hours[23].rain, 3);
  assert.equal(days[1].hours[0].rain, 0);
});

test("ikon hujan ikut bergeser, jadi tidak pernah bertentangan dengan jumlah hujannya", () => {
  const json = answer({
    rainAt: { "2026-12-25T15:00": 6.2, "2026-12-25T19:00": 0.5 },
    codeAt: { "2026-12-25T15:00": 63 },
  });
  const [{ hours }] = parseForecast(json, MORNING).days;
  assert.equal(hours[14].code, 63);
  assert.equal(hours[15].code, 3, "jam sesudahnya kering, jadi cukup berawan tebal");
  assert.equal(hours[18].code, 61, "ada hujan walau kodenya tidak menyebut hujan");
});

test("jam sekarang dihitung dari jam asli, bukan dari umur data", () => {
  const { today, now } = parseForecast(answer(), wib("2026-12-25T21:30"));
  assert.equal(today, "2026-12-25");
  assert.equal(now.hour, 21.5);
  assert.equal(now.fresh, false);
  assert.equal(now.raining, false, "pengamatan 12 jam lalu tidak berarti sedang hujan");
  assert.equal(parseForecast(answer(), MORNING).now.raining, true);
});

test("data yang disimpan sebelum tengah malam tidak salah menyebut hari ini", () => {
  const { today, days } = parseForecast(answer(), wib("2026-12-26T00:30"));
  assert.equal(today, "2026-12-26");
  assert.equal(days[0].date, "2026-12-26");
  assert.equal(days.length, 7);
});

test("siang dan malam, termasuk di dekat kutub", () => {
  const daylight = (seconds) => {
    const daily = seconds === undefined ? {} : { daylight_duration: DATES.map(() => seconds) };
    return parseForecast(answer({ daily }), MORNING).days[0].daylight;
  };
  assert.deepEqual(daylight(), [5.25, 17.75]);
  assert.deepEqual(daylight(0), [12, 12]);
  assert.deepEqual(daylight(86_400), [0, 24]);
});

test("jawaban asli Open-Meteo terbaca lengkap", () => {
  const { days, now } = parseForecast(surabaya, wib("2026-12-25T04:20"));
  assert.equal(days.length, 7);
  assert.equal(now.fresh, true);
  for (const { date, hours } of days) {
    assert.equal(hours.length, 24);
    for (const hour of hours) {
      for (const [key, value] of Object.entries(hour)) {
        assert.ok(Number.isFinite(value), `${date} ${key} harus berupa angka`);
      }
    }
  }
});
