import assert from "node:assert/strict";
import { test } from "node:test";
import { describeRain, rainWindows } from "../js/rain.js";

/** 24 jam kering, lalu diisi hujan sesuai kebutuhan tiap tes. */
function day(wet = {}, { chance = 80, code = 61 } = {}) {
  return Array.from({ length: 24 }, (_, hour) =>
    hour in wet ? { rain: wet[hour], chance, code } : { rain: 0, chance: 0, code: 1 },
  );
}

test("jam basah yang berurutan jadi satu kelompok", () => {
  const windows = rainWindows(day({ 14: 1, 15: 6, 16: 2 }));
  assert.deepEqual(windows, [{ start: 14, end: 17, chance: 80, total: 9 }]);
});

test("jeda kering satu jam tidak memutus hujan, dua jam memutus", () => {
  assert.equal(rainWindows(day({ 13: 1, 15: 1 })).length, 1);
  assert.equal(rainWindows(day({ 13: 1, 16: 1 })).length, 2);
});

test("titik air di bawah 0,2 mm tidak dihitung hujan", () => {
  assert.equal(rainWindows(day({ 10: 0.1 })).length, 0);
});

test("kalimat untuk satu kali hujan", () => {
  const { headline, short, detail } = describeRain(day({ 14: 1, 15: 6.2, 16: 2 }));
  assert.equal(headline, "Hujan diperkirakan turun pukul 14.00 sampai 17.00.");
  assert.equal(short, "hujan 14.00–17.00");
  assert.equal(detail, "Paling deras sekitar pukul 15.00, 6,2 mm dalam satu jam. Peluangnya 80%.");
});

test("peluang kecil memakai kata mungkin", () => {
  const { headline, short } = describeRain(day({ 16: 0.6 }, { chance: 45 }));
  assert.equal(headline, "Mungkin hujan sebentar sekitar pukul 16.00.");
  assert.equal(short, "mungkin hujan sekitar 16.00");
});

test("dua kali hujan disebut dua-duanya", () => {
  const { headline } = describeRain(day({ 4: 1, 5: 1, 14: 3, 15: 4 }));
  assert.equal(
    headline,
    "Hujan diperkirakan turun pukul 04.00 sampai 06.00, lalu pukul 14.00 sampai 16.00.",
  );
});

test("batas tengah malam ditulis dengan kata", () => {
  assert.equal(
    describeRain(day({ 22: 1, 23: 1 })).headline,
    "Hujan diperkirakan turun pukul 22.00 sampai tengah malam.",
  );
  assert.equal(
    describeRain(day({ 0: 1, 1: 1 })).headline,
    "Hujan diperkirakan turun dari tengah malam sampai pukul 02.00.",
  );
});

test("hari ini mengabaikan jam yang sudah lewat", () => {
  const hours = day({ 5: 9, 6: 9 });
  assert.equal(
    describeRain(hours, { nowHour: 9.75 }).headline,
    "Tidak ada hujan sampai tengah malam.",
  );
});

test("saat sedang hujan, yang disebut adalah jam redanya", () => {
  const hours = day({ 14: 2, 15: 5, 16: 1 });
  assert.equal(
    describeRain(hours, { nowHour: 14.5, rainingNow: true }).headline,
    "Sedang hujan, diperkirakan reda sekitar pukul 17.00.",
  );
  assert.equal(
    describeRain(hours, { nowHour: 14.5, rainingNow: false }).headline,
    "Hujan bisa turun kapan saja sampai pukul 17.00.",
  );
});

test("gerimis kecil hanya disinggung, bukan disebut sebagai jadwal hujan", () => {
  const { headline, detail } = describeRain(day({ 0: 1, 9: 3, 10: 4, 11: 2, 20: 0.3 }));
  assert.equal(headline, "Hujan diperkirakan turun pukul 09.00 sampai 12.00.");
  assert.match(detail, /Di luar jam itu masih bisa gerimis\.$/);
});

test("jam terderas selalu di dalam hujan yang disebut", () => {
  const light = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [i + 7, 0.6]));
  const { headline, detail } = describeRain(day({ ...light, 0: 1 }));
  assert.equal(headline, "Hujan diperkirakan turun pukul 07.00 sampai 19.00.");
  assert.match(detail, /^Paling deras sekitar pukul 07\.00/);
});

test("sedang gerimis pagi, hujan besar sore tetap diberitahukan", () => {
  const { headline, detail, short } = describeRain(day({ 8: 0.3, 15: 8, 16: 6 }), {
    nowHour: 8.2,
    rainingNow: true,
  });
  assert.equal(headline, "Sedang hujan, diperkirakan reda sekitar pukul 09.00.");
  assert.match(detail, /^Setelah itu hujan lagi pukul 15\.00 sampai 17\.00\./);
  assert.equal(short, "hujan sampai 09.00, 15.00–17.00");
});

test("hujan panjang, petir, dan salju", () => {
  const long = Object.fromEntries(Array.from({ length: 16 }, (_, i) => [i + 4, 1]));
  assert.equal(describeRain(day(long)).headline, "Hujan turun hampir sepanjang hari.");
  assert.match(describeRain(day({ 15: 4 }, { code: 95 })).detail, /Ada potensi petir\.$/);
  assert.match(describeRain(day({ 9: 1, 10: 1 }, { code: 73 })).headline, /^Salju/);
});

test("hari kering tetap menyebut peluang yang lumayan", () => {
  const hours = day();
  hours[15].chance = 35;
  const { headline, detail, wet } = describeRain(hours);
  assert.equal(wet, false);
  assert.equal(headline, "Kering seharian.");
  assert.equal(detail, "Peluang hujan paling tinggi 35%, sekitar pukul 15.00.");
});
