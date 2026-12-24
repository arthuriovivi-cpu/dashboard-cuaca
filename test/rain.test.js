import assert from "node:assert/strict";
import { test } from "node:test";
import { describeRain, rainWindows } from "../js/rain.js";
import { hours } from "./helpers.js";

test("jam basah yang berurutan jadi satu kelompok", () => {
  const windows = rainWindows(hours({ 14: 1, 15: 6, 16: 2 }));
  assert.deepEqual(windows, [{ start: 14, end: 17, chance: 80, total: 9 }]);
});

test("jeda kering satu jam tidak memutus hujan, dua jam memutus", () => {
  assert.equal(rainWindows(hours({ 13: 1, 15: 1 })).length, 1);
  assert.equal(rainWindows(hours({ 13: 1, 16: 1 })).length, 2);
});

test("titik air di bawah 0,2 mm tidak dihitung hujan", () => {
  assert.equal(rainWindows(hours({ 10: 0.1 })).length, 0);
});

test("satu kali hujan", () => {
  const { headline, short, peakHour } = describeRain(hours({ 14: 1, 15: 6.2, 16: 2 }));
  assert.equal(headline, "Hujan diperkirakan turun pukul 14.00 sampai 17.00.");
  assert.equal(short, "hujan 14.00–17.00");
  assert.equal(peakHour, 15);
});

test("peluang kecil memakai kata mungkin", () => {
  const { headline, short } = describeRain(hours({ 16: 0.6 }, { chance: 45 }));
  assert.equal(headline, "Mungkin hujan sebentar sekitar pukul 16.00.");
  assert.equal(short, "mungkin hujan sekitar 16.00");
});

test("dua kali hujan disebut dua-duanya, tiga kali diringkas", () => {
  const twice = describeRain(hours({ 4: 1, 5: 1, 14: 3, 15: 4 }));
  assert.equal(twice.headline, "Hujan pukul 04.00 sampai 06.00, lalu pukul 14.00 sampai 16.00.");
  assert.equal(twice.short, "hujan 04–06 dan 14–16");
  const often = describeRain(hours({ 2: 2, 8: 2, 14: 2 }));
  assert.equal(often.headline, "Hujan diperkirakan turun beberapa kali.");
});

test("batas tengah malam ditulis dengan kata", () => {
  assert.equal(
    describeRain(hours({ 22: 1, 23: 1 })).headline,
    "Hujan diperkirakan turun pukul 22.00 sampai tengah malam.",
  );
  assert.equal(
    describeRain(hours({ 0: 1, 1: 1 })).headline,
    "Hujan diperkirakan turun dari tengah malam sampai pukul 02.00.",
  );
});

test("hari ini mengabaikan jam yang sudah lewat", () => {
  const { headline, wet } = describeRain(hours({ 5: 9, 6: 9 }), { nowHour: 9.75 });
  assert.equal(headline, "Tidak ada hujan sampai tengah malam.");
  assert.equal(wet, false);
});

test("saat sedang hujan, yang disebut adalah jam redanya", () => {
  const day = hours({ 14: 2, 15: 5, 16: 1 });
  assert.equal(
    describeRain(day, { nowHour: 14.5, rainingNow: true }).headline,
    "Sedang hujan, diperkirakan reda sekitar pukul 17.00.",
  );
  assert.equal(
    describeRain(day, { nowHour: 14.5 }).headline,
    "Hujan bisa turun kapan saja sampai pukul 17.00.",
  );
});

test("sedang gerimis pagi, hujan besar sore tetap diberitahukan", () => {
  const day = hours({ 8: 0.3, 15: 8, 16: 6 });
  const { headline, short } = describeRain(day, { nowHour: 8.2, rainingNow: true });
  assert.equal(headline, "Sedang hujan sampai pukul 09.00, lalu lagi pukul 15.00 sampai 17.00.");
  assert.equal(short, "hujan sampai 09 dan 15–17");
});

test("gerimis kecil tidak disebut sebagai jadwal hujan", () => {
  const { headline } = describeRain(hours({ 0: 1, 9: 3, 10: 4, 11: 2, 20: 0.3 }));
  assert.equal(headline, "Hujan diperkirakan turun pukul 09.00 sampai 12.00.");
});

test("jam terderas selalu di dalam hujan yang disebut", () => {
  const light = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [i + 7, 0.6]));
  const { headline, peakHour } = describeRain(hours({ ...light, 0: 1 }));
  assert.equal(headline, "Hujan diperkirakan turun pukul 07.00 sampai 19.00.");
  assert.equal(peakHour, 7);
});

test("hujan panjang, salju, dan hari kering", () => {
  const long = Object.fromEntries(Array.from({ length: 16 }, (_, i) => [i + 4, 1]));
  assert.equal(describeRain(hours(long)).headline, "Hujan turun hampir sepanjang hari.");
  assert.match(describeRain(hours({ 9: 1, 10: 1 }, { code: 73 })).headline, /^Salju diperkirakan/);
  assert.equal(describeRain(hours()).headline, "Kering seharian.");
});
