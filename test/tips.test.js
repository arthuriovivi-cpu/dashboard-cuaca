import assert from "node:assert/strict";
import { test } from "node:test";
import { coolestHours, dailyTips, laundryWindow } from "../js/tips.js";
import { hours } from "./helpers.js";

const daylight = [5.2, 17.6]; // kira-kira Surabaya di bulan Desember
const day = (wet, options) => ({ hours: hours(wet, options), daylight });
const texts = (value, from) => dailyTips(value, from).map((tip) => tip.text);

test("menjemur memakai rentang kering dan terang yang paling panjang", () => {
  assert.deepEqual(laundryWindow(day({ 13: 2, 14: 3 })), { start: 6, end: 13 });
  assert.deepEqual(laundryWindow(day({ 7: 1, 8: 1 })), { start: 9, end: 17 });
});

test("kering kurang dari tiga jam tidak cukup untuk menjemur", () => {
  assert.equal(laundryWindow(day({ 8: 1, 10: 1, 12: 1, 14: 1, 16: 1 })), null);
});

test("jam yang belum hujan tapi peluangnya besar tetap dihindari", () => {
  const risky = day();
  for (let hour = 11; hour < 18; hour += 1) risky.hours[hour].chance = 70;
  assert.deepEqual(laundryWindow(risky), { start: 6, end: 11 });
});

test("jam paling sejuk hanya dicari saat terang dan kering", () => {
  const warming = { feels: (hour) => 26 + hour / 2 };
  assert.equal(coolestHours(day({}, warming)).start, 5, "bukan tengah malam");
  assert.equal(coolestHours(day({ 5: 1, 6: 1 }, warming)).start, 7);
});

test("saran untuk hari yang hujan sore", () => {
  assert.deepEqual(texts(day({ 14: 2, 15: 4 })), [
    "Kering dan terang 06.00 sampai 14.00",
    "Bawa jas hujan, mulai basah pukul 14.00",
    "Paling sejuk 05.00 sampai 07.00, terasa 33°",
  ]);
});

test("saran ikut berubah setelah jamnya lewat", () => {
  assert.deepEqual(texts(day({ 14: 2, 15: 4 }), 15), [
    "Sudah terlalu sore, coba besok",
    "Pakai jas hujan sampai 16.00",
    "Paling sejuk 16.00 sampai 18.00, terasa 33°",
  ]);
  assert.deepEqual(texts(day(), 20), [
    "Sudah terlalu sore, coba besok",
    "Tidak perlu jas hujan",
    "Sudah gelap, coba besok pagi",
  ]);
});
