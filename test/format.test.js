import assert from "node:assert/strict";
import { test } from "node:test";
import {
  clockFromHour,
  clockFromIso,
  dayName,
  millimeters,
  regionLabel,
  windName,
} from "../js/format.js";

test("angka dan jam ditulis cara Indonesia", () => {
  assert.equal(millimeters(6.24), "6,2 mm");
  assert.equal(clockFromIso("2026-12-25T09:45"), "09.45");
  assert.equal(clockFromHour(5.2), "05.12");
  assert.equal(clockFromHour(17.75), "17.45");
});

test("nama hari", () => {
  assert.deepEqual(dayName("2026-12-25", "2026-12-25"), {
    main: "Hari ini",
    extra: "Jumat 25 Des",
  });
  assert.deepEqual(dayName("2026-12-26", "2026-12-25"), { main: "Besok", extra: "Sabtu 26 Des" });
  assert.deepEqual(dayName("2027-01-01", "2026-12-25"), { main: "Jumat 1 Jan", extra: "" });
});

test("arah angin", () => {
  assert.equal(windName(0), "utara");
  assert.equal(windName(350), "utara");
  assert.equal(windName(135), "tenggara");
  assert.equal(windName(270), "barat");
});

test("wilayah tidak mengulang nama kota, negara hanya untuk luar Indonesia", () => {
  assert.equal(regionLabel({ name: "Malang", region: "Jawa Timur", country: "ID" }), "Jawa Timur");
  assert.equal(regionLabel({ name: "Tokyo", region: "Tokyo", country: "JP" }), "Jepang");
  assert.equal(regionLabel({ name: "Jakarta", region: "", country: "ID" }), "");
});
