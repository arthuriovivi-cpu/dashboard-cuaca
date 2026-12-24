// Menjawab pertanyaan utama halaman ini: kapan hujan turun?

import { clock, isSnow, twoDigits } from "./format.js";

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
  if (windows.length === 0) return describeDry(isToday, rainingNow);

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
  const context = {
    noun: wet.filter((hour) => isSnow(hour.code)).length > wet.length / 2 ? "salju" : "hujan",
    sure: Math.max(...told.map((window) => window.chance)) >= LIKELY,
    allDay: wet.length >= ALL_DAY,
    rainingNow,
  };

  return {
    wet: true,
    peakHour: peak.hour,
    headline: current ? currentHeadline(current, later, context) : headline(main, context),
    short: shortLabel(told, current, context),
  };
}

function describeDry(isToday, rainingNow) {
  let text = isToday ? "Tidak ada hujan sampai tengah malam." : "Kering seharian.";
  if (rainingNow) text = "Sedang gerimis, diperkirakan segera reda.";
  return {
    wet: rainingNow,
    peakHour: null,
    headline: text,
    short: rainingNow ? "gerimis" : "kering",
  };
}

function currentHeadline({ end }, later, { noun, rainingNow }) {
  const falling = noun === "salju" ? "Sedang turun salju" : "Sedang hujan";
  if (later.length > 0) {
    // Hujan berikutnya wajib ikut disebut, apalagi kalau lebih besar dari yang sekarang.
    const now = rainingNow ? falling : `${capitalize(noun)} bisa turun`;
    const next = later.length > 1 ? "beberapa kali lagi" : `lagi ${range(later[0])}`;
    return `${now} sampai pukul ${clock(end)}, lalu ${next}.`;
  }
  const until = end === 24 ? "tengah malam" : `pukul ${clock(end)}`;
  if (!rainingNow) return `${capitalize(noun)} bisa turun kapan saja sampai ${until}.`;
  if (end === 24) return `${falling}, mungkin sampai tengah malam.`;
  return `${falling}, diperkirakan reda sekitar ${until}.`;
}

function headline(windows, { noun, sure, allDay }) {
  if (allDay) return `${capitalize(noun)} turun hampir sepanjang hari.`;
  if (windows.length === 2) {
    // Dua rentang sudah panjang, jadi pembukanya dipendekkan.
    const opening = sure ? capitalize(noun) : `Mungkin ${noun}`;
    return `${opening} ${windows.map(range).join(", lalu ")}.`;
  }
  const opening = sure ? `${capitalize(noun)} diperkirakan turun` : `Mungkin ${noun}`;
  return `${opening} ${windows.length > 2 ? "beberapa kali" : range(windows[0])}.`;
}

function range({ start, end }) {
  if (end - start === 1) return `sebentar sekitar pukul ${clock(start)}`;
  if (start === 0) return `dari tengah malam sampai pukul ${clock(end)}`;
  return `pukul ${clock(start)} sampai ${end === 24 ? "tengah malam" : clock(end)}`;
}

/** Versi pendek untuk pilihan hari dan daftar kota tersimpan. */
function shortLabel(windows, current, { noun, sure, allDay }) {
  const opening = sure ? noun : `mungkin ${noun}`;
  if (allDay) return `${opening} hampir seharian`;
  if (windows.length > 2) return `${opening} beberapa kali`;
  // Dua rentang ditulis tanpa menit supaya tetap muat: "hujan 04–06 dan 14–16".
  const at = windows.length === 1 ? clock : twoDigits;
  const times = windows.map((window) => {
    if (window === current) return `sampai ${at(window.end)}`;
    if (window.end - window.start === 1) return `sekitar ${at(window.start)}`;
    return `${at(window.start)}–${at(window.end)}`;
  });
  return `${opening} ${times.join(" dan ")}`;
}

const capitalize = (word) => word[0].toUpperCase() + word.slice(1);
