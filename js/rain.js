// Menjawab pertanyaan utama halaman ini: kapan hujan turun?

import { clock, isSnow, isThunder, millimeters } from "./format.js";

export const WET = 0.2; // mm per jam. Di bawah ini lebih mirip titik air daripada hujan.
const LIKELY = 60; // persen. Di bawah ini kalimatnya memakai "mungkin".
const MINOR = 0.2; // hujan yang totalnya di bawah 20% dari yang terbesar cukup disinggung
const ALL_DAY = 14; // jam basah dalam sehari

/** Kelompok jam hujan. Jeda kering satu jam dianggap masih hujan yang sama. */
export function rainWindows(hours, from = 0) {
  const windows = [];
  for (let hour = from; hour < hours.length; hour += 1) {
    const { rain, chance } = hours[hour];
    if (rain < WET) continue;
    let current = windows.at(-1);
    if (!current || hour - current.end > 1) {
      current = { start: hour, end: hour, chance: 0, total: 0 };
      windows.push(current);
    }
    current.end = hour + 1;
    current.chance = Math.max(current.chance, chance);
    current.total += rain;
  }
  return windows;
}

/**
 * Ringkasan hujan satu hari.
 * `nowHour` hanya diisi untuk hari ini, supaya jam yang sudah lewat diabaikan.
 */
export function describeRain(hours, { nowHour = null, rainingNow = false } = {}) {
  const isToday = nowHour !== null;
  const from = isToday ? Math.floor(nowHour) : 0;
  const windows = rainWindows(hours, from);
  if (windows.length === 0) return describeDry(hours, from, isToday, rainingNow);

  const heaviest = Math.max(...windows.map((window) => window.total));
  const main = windows.filter((window) => window.total >= heaviest * MINOR);
  // Kalau jam ini sudah basah, itu yang disebut lebih dulu walau hujannya kecil.
  const current = isToday && windows[0].start === from ? windows[0] : null;
  const later = main.filter((window) => window !== current);
  const told = current ? [current, ...later] : main;

  const wet = told.flatMap(({ start, end }) =>
    hours.slice(start, end).map((data, i) => ({ ...data, hour: start + i })),
  );
  const peak = wet.reduce((best, hour) => (hour.rain > best.rain ? hour : best));
  const chance = Math.max(...told.map((window) => window.chance));
  const context = {
    noun: wet.filter((hour) => isSnow(hour.code)).length > wet.length / 2 ? "Salju" : "Hujan",
    sure: chance >= LIKELY,
    allDay: wet.length >= ALL_DAY,
    rainingNow,
  };

  return {
    wet: true,
    peakHour: peak.hour,
    headline: current ? currentHeadline(current, context) : headline(main, context),
    short: shortLabel(told, current, context),
    detail: [
      current && later.length > 0
        ? `Setelah itu ${context.noun.toLowerCase()} lagi ${later.map(range).join(", lalu ")}.`
        : "",
      `Paling deras sekitar pukul ${clock(peak.hour)}, ${millimeters(peak.rain)} dalam satu jam.`,
      `Peluangnya ${chance}%.`,
      wet.some((hour) => isThunder(hour.code)) ? "Ada potensi petir." : "",
      told.length < windows.length && !context.allDay ? "Di luar jam itu masih bisa gerimis." : "",
    ]
      .filter(Boolean)
      .join(" "),
  };
}

function describeDry(hours, from, isToday, rainingNow) {
  const chance = Math.max(...hours.slice(from).map((hour) => hour.chance));
  const at = hours.findIndex((hour, i) => i >= from && hour.chance === chance);
  let text = isToday ? "Tidak ada hujan sampai tengah malam." : "Kering seharian.";
  if (rainingNow) text = "Sedang gerimis, diperkirakan segera reda.";
  return {
    wet: rainingNow,
    peakHour: null,
    headline: text,
    short: rainingNow ? "gerimis" : "kering",
    detail:
      chance >= 20 ? `Peluang hujan paling tinggi ${chance}%, sekitar pukul ${clock(at)}.` : "",
  };
}

function currentHeadline({ end }, { noun, rainingNow }) {
  const until = end === 24 ? "tengah malam" : `pukul ${clock(end)}`;
  if (!rainingNow) return `${noun} bisa turun kapan saja sampai ${until}.`;
  const now = noun === "Salju" ? "Sedang turun salju" : "Sedang hujan";
  if (end === 24) return `${now}, mungkin sampai tengah malam.`;
  return `${now}, diperkirakan reda sekitar ${until}.`;
}

function headline(windows, { noun, sure, allDay }) {
  if (allDay) return `${noun} turun hampir sepanjang hari.`;
  const opening = sure ? `${noun} diperkirakan turun` : `Mungkin ${noun.toLowerCase()}`;
  if (windows.length > 2) return `${opening} beberapa kali.`;
  return `${opening} ${windows.map(range).join(", lalu ")}.`;
}

function range({ start, end }) {
  if (end - start === 1) return `sebentar sekitar pukul ${clock(start)}`;
  if (start === 0) return `dari tengah malam sampai pukul ${clock(end)}`;
  return `pukul ${clock(start)} sampai ${end === 24 ? "tengah malam" : clock(end)}`;
}

/** Versi pendek untuk baris yang tertutup dan daftar kota tersimpan. */
function shortLabel(windows, current, { noun, sure, allDay }) {
  const opening = sure ? noun.toLowerCase() : `mungkin ${noun.toLowerCase()}`;
  if (allDay) return `${opening} hampir seharian`;
  if (windows.length > 2) return `${opening} beberapa kali`;
  const times = windows.map((window) => {
    if (window === current) return `sampai ${clock(window.end)}`;
    if (window.end - window.start === 1) return `sekitar ${clock(window.start)}`;
    return `${clock(window.start)}–${clock(window.end)}`;
  });
  return `${opening} ${times.join(", ")}`;
}
