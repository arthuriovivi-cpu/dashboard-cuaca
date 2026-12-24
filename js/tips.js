// Mengubah prakiraan jadi keputusan sehari-hari: jemur baju, jas hujan, olahraga.

import { clock, degrees } from "./format.js";
import { rainWindows, WET } from "./rain.js";

const RISKY = 50; // persen peluang hujan yang sudah tidak layak untuk menjemur
const DRYING_HOURS = 3;
const ACTIVE = [5, 22]; // jam orang biasanya di jalan

/** Rentang kering dan terang paling panjang, atau null kalau tidak cukup lama. */
export function laundryWindow({ hours, daylight }, from = 0) {
  const first = Math.max(from, Math.ceil(daylight[0]));
  const last = Math.floor(daylight[1]);
  let best = null;
  let start = null;
  for (let hour = first; hour <= last; hour += 1) {
    const dry = hour < last && hours[hour].rain < WET && hours[hour].chance < RISKY;
    if (dry) start ??= hour;
    else if (start !== null) {
      if (!best || hour - start > best.end - best.start) best = { start, end: hour };
      start = null;
    }
  }
  return best && best.end - best.start >= DRYING_HOURS ? best : null;
}

/** Dua jam kering yang terasa paling sejuk antara pagi dan sore. */
export function coolestHours({ hours, daylight }, from = 0) {
  const first = Math.max(from, Math.floor(daylight[0]));
  const last = Math.min(Math.ceil(daylight[1]), 24) - 1;
  let best = null;
  for (let hour = first; hour < last; hour += 1) {
    const pair = [hours[hour], hours[hour + 1]];
    if (pair.some(({ rain, chance }) => rain >= WET || chance >= RISKY)) continue;
    const feels = (pair[0].feels + pair[1].feels) / 2;
    if (!best || feels < best.feels) best = { start: hour, end: hour + 2, feels };
  }
  return best;
}

export function dailyTips(day, from = 0) {
  const span = ({ start, end }) => `${clock(start)} sampai ${clock(end)}`;
  const tooLate = from > day.daylight[1] - DRYING_HOURS;
  const laundry = laundryWindow(day, from);
  const cool = coolestHours(day, from);
  const wet = rainWindows(day.hours, Math.max(from, ACTIVE[0])).find(
    ({ start }) => start < ACTIVE[1],
  );

  let laundryText = "Lebih aman di dalam rumah";
  if (laundry) laundryText = `Kering dan terang ${span(laundry)}`;
  else if (tooLate) laundryText = "Sudah terlalu sore, coba besok";

  let rideText = "Tidak perlu jas hujan";
  if (wet) {
    const falling = wet.start === from && from > 0;
    rideText = falling
      ? `Pakai jas hujan sampai ${clock(wet.end)}`
      : `Bawa jas hujan, mulai basah pukul ${clock(wet.start)}`;
  }

  let sportText = "Basah atau berisiko hujan, di dalam saja";
  if (cool) sportText = `Paling sejuk ${span(cool)}, terasa ${degrees(cool.feels)}`;
  else if (from >= Math.floor(day.daylight[1])) sportText = "Sudah gelap, coba besok pagi";

  return [
    { icon: "shirt", title: "Jemur baju", text: laundryText },
    { icon: "scooter", title: "Naik motor", text: rideText },
    { icon: "shoe", title: "Olahraga di luar", text: sportText },
  ];
}
