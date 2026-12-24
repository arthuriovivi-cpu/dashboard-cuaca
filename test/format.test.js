import assert from "node:assert/strict";
import { test } from "node:test";
import {
  clockFromHour,
  dayName,
  millimeters,
  regionLabel,
  windName,
  windText,
} from "../js/format.js";

test("angka dan jam ditulis cara Indonesia", () => {
  assert.equal(millimeters(6.24), "6,2 mm");
  assert.equal(clockFromHour(5.2), "05.12");
  assert.equal(clockFromHour(17.75), "17.45");
});

test("nama hari", () => {
  const today = "2026-12-25";
  assert.deepEqual(dayName(today, today), { name: "Hari ini", date: "25 Des" });
  assert.deepEqual(dayName("2026-12-26", today), { name: "Besok", date: "26 Des" });
  assert.deepEqual(dayName("2027-01-01", today), { name: "Jumat", date: "1 Jan" });
});

test("angin", () => {
  assert.equal(windName(0), "utara");
  assert.equal(windName(350), "utara");
  assert.equal(windName(135), "tenggara");
  assert.deepEqual(windText(12.4, 270), ["Angin 12 km/j", "dari barat"]);
  assert.deepEqual(windText(0.4, 270), ["Hampir", "tanpa angin"]);
});

test("wilayah tidak mengulang nama kota, negara hanya untuk luar Indonesia", () => {
  assert.equal(regionLabel({ name: "Malang", region: "Jawa Timur", country: "ID" }), "Jawa Timur");
  assert.equal(regionLabel({ name: "Ubud", region: "Provinsi Bali", country: "ID" }), "Bali");
  assert.equal(regionLabel({ name: "Tokyo", region: "Tokyo", country: "JP" }), "Jepang");
  assert.equal(regionLabel({ name: "Jakarta", region: "", country: "ID" }), "");
});
