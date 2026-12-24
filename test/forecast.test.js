import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { parseForecast } from "../js/forecast.js";

// Jawaban asli Open-Meteo untuk Surabaya, diambil 25 Desember 2026 pukul 03.45 WIB.
const surabaya = JSON.parse(
  readFileSync(new URL("./fixtures/surabaya.json", import.meta.url), "utf8"),
);

const DATES = Array.from({ length: 8 }, (_, i) =>
  new Date(Date.UTC(2026, 11, 25 + i)).toISOString().slice(0, 10),
);

/** Jawaban Open-Meteo tiruan: 8 hari di Surabaya (UTC+7), `overrides` mengisi hujan per jam. */
function answer(rainAt = {}, daily = {}) {
  const time = DATES.flatMap((date) =>
    Array.from({ length: 24 }, (_, hour) => `${date}T${String(hour).padStart(2, "0")}:00`),
  );
  const fill = (value) => time.map(() => value);
  return {
    utc_offset_seconds: 25_200,
    current: { time: "2026-12-25T09:45", temperature_2m: 31, precipitation: 0.4 },
    hourly: {
      time,
      temperature_2m: time.map((_, i) => i),
      apparent_temperature: fill(35),
      precipitation: time.map((iso) => rainAt[iso] ?? 0),
      precipitation_probability: fill(50),
      weather_code: fill(1),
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

test("hujan di baris 15.00 masuk ke rentang 14.00-15.00", () => {
  const { days } = parseForecast(answer({ "2026-12-25T15:00": 6.2 }), wib("2026-12-25T09:45"));
  assert.equal(days[0].hours[14].rain, 6.2);
  assert.equal(days[0].hours[15].rain, 0);
});

test("hujan di baris 00.00 besok masuk ke jam terakhir hari ini", () => {
  const { days } = parseForecast(answer({ "2026-12-26T00:00": 3 }), wib("2026-12-25T09:45"));
  assert.equal(days[0].hours[23].rain, 3);
  assert.equal(days[1].hours[0].rain, 0);
});

test("selalu tujuh hari, masing-masing 24 jam dan 25 titik suhu", () => {
  const { days } = parseForecast(answer(), wib("2026-12-25T09:45"));
  assert.equal(days.length, 7);
  assert.ok(days.every((day) => day.hours.length === 24 && day.temps.length === 25));
  assert.equal(days[0].temps[24], days[1].temps[0]);
});

test("jam sekarang dihitung dari jam asli, bukan dari umur data", () => {
  const { today, now } = parseForecast(answer(), wib("2026-12-25T21:30"));
  assert.equal(today, "2026-12-25");
  assert.equal(now.hour, 21.5);
  assert.equal(now.raining, false, "pengamatan 12 jam lalu tidak berarti sedang hujan");
});

test("data yang disimpan sebelum tengah malam tidak salah menyebut hari ini", () => {
  const { today, days } = parseForecast(answer(), wib("2026-12-26T00:30"));
  assert.equal(today, "2026-12-26");
  assert.equal(days[0].date, "2026-12-26");
  assert.equal(days.length, 7);
});

test("siang dan malam, termasuk di dekat kutub", () => {
  const at = wib("2026-12-25T09:45");
  assert.deepEqual(parseForecast(answer(), at).days[0].daylight, [5.25, 17.75]);
  const polarNight = { daylight_duration: DATES.map(() => 0) };
  assert.deepEqual(parseForecast(answer({}, polarNight), at).days[0].daylight, [12, 12]);
  const midnightSun = { daylight_duration: DATES.map(() => 86_400) };
  assert.deepEqual(parseForecast(answer({}, midnightSun), at).days[0].daylight, [0, 24]);
});

test("jawaban asli Open-Meteo terbaca lengkap", () => {
  const { days, now } = parseForecast(surabaya, wib("2026-12-25T03:50"));
  assert.equal(days.length, 7);
  assert.equal(now.temp, 25.5);
  assert.equal(days[0].hours[20].rain, 5.9, "5,9 mm tercatat di baris 21.00");
  for (const day of days) {
    assert.ok(day.temps.every(Number.isFinite));
    for (const hour of day.hours) {
      for (const [key, value] of Object.entries(hour)) {
        assert.ok(Number.isFinite(value), `${day.date} ${key} harus berupa angka`);
      }
    }
  }
});
