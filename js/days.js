// Tujuh baris hari. Semua baris memakai sumbu waktu yang sama selebar layar:
// tepi kiri tengah malam, tepi kanan tengah malam berikutnya. Karena itu pola
// seperti "hujan selalu sore" langsung terlihat dari atas ke bawah.

import { smoothPath } from "./curve.js";
import { el, svg } from "./dom.js";
import { clock, dayName, degrees, millimeters, windName } from "./format.js";
import { describeRain, WET } from "./rain.js";

const HOURS = 24;
const TICKS = [0, 3, 6, 9, 12, 15, 18, 21, 24];
const OPEN_MS = 380;

/** Mengisi `root` dan mengembalikan ringkasan hujan hari ini. */
export function renderDays(root, forecast) {
  const scale = weekScale(forecast.days);
  const items = forecast.days.map((day, index) => createDay(day, index, forecast, scale));

  function open(index) {
    items.forEach((item, i) => item.setOpen(i === index));
  }
  items.forEach((item, index) => {
    item.onToggle(() => {
      keepInPlace(item.node, OPEN_MS);
      open(item.isOpen() ? -1 : index);
    });
  });

  root.replaceChildren(...items.map((item) => item.node));
  open(0);
  return items[0].rain;
}

/** Skala dibuat sekali untuk seminggu supaya antar hari bisa dibandingkan. */
function weekScale(days) {
  const temps = days.flatMap((day) => day.temps);
  const rains = days.flatMap((day) => day.hours.map((hour) => hour.rain));
  const low = Math.min(...temps) - 0.5;
  const high = Math.max(...temps) + 0.5;
  return {
    tempY: (value) => ((high - value) / (high - low)) * 100,
    rainHeight: (value) => (value / Math.max(4, ...rains)) * 100,
  };
}

function createDay(day, index, { today, now }, scale) {
  const isToday = day.date === today;
  const nowHour = Math.floor(now.hour);
  const rain = describeRain(
    day.hours,
    isToday ? { nowHour: now.hour, rainingNow: now.raining } : {},
  );
  const wettest = indexOfMax(day.hours.map((hour) => hour.rain));
  const name = dayName(day.date, today);
  const panelId = `hari-${index}`;

  const head = el(
    "button",
    { class: "day-head", type: "button", "aria-expanded": "false", "aria-controls": panelId },
    el(
      "span",
      { class: "day-name" },
      name.main,
      name.extra ? el("span", { class: "day-date" }, ` ${name.extra}`) : null,
    ),
    el("span", { class: rain.wet ? "day-rain is-wet" : "day-rain" }, rain.short),
    el("span", { class: "day-temp" }, `${Math.round(day.min)}–${degrees(day.max)}`),
    chevron(),
  );

  const answer = el(
    "div",
    { class: "answer", id: panelId },
    el(
      "div",
      { class: "answer-inner" },
      el("p", { class: rain.wet ? "headline is-wet" : "headline" }, rain.headline),
      rain.detail ? el("p", { class: "detail" }, rain.detail) : null,
    ),
  );

  const readout = el("div", { class: "readout" });
  const cursor = el("div", { class: "cursor", "aria-hidden": "true" }, readout);
  const scrub = el("input", {
    class: "scrub",
    type: "range",
    min: 0,
    max: HOURS - 1,
    step: 1,
    "aria-label": `Pilih jam, ${name.main}`,
  });
  const plot = el(
    "div",
    { class: "plot" },
    rainBars(day.hours, scale, wettest, isToday ? nowHour : 0),
    temperatureLine(day.temps, scale, wettest),
    scrub,
    cursor,
  );
  const node = el(
    "li",
    { class: "day" },
    el("h2", {}, head),
    answer,
    plot,
    hourAxis(isToday ? now.hour : null),
  );

  function showHour(hour) {
    const data = day.hours[hour];
    const lines = describeHour(data);
    scrub.value = hour;
    scrub.setAttribute("aria-valuetext", `Pukul ${clock(hour)}. ${lines.join(". ")}`);
    cursor.style.setProperty("--hour", hour);
    cursor.classList.toggle("is-late", hour >= HOURS / 2);
    // Di jam ini keterangan penunjuk sudah menyebut angkanya, labelnya jadi dobel.
    plot.classList.toggle("on-wettest", hour === wettest);
    const [temperature, rainfall, wind] = lines;
    readout.replaceChildren(
      el("span", {}, el("strong", {}, clock(hour)), ` ${temperature}`),
      el("span", { class: data.rain > 0 ? "is-wet" : null }, rainfall),
      el("span", {}, wind),
    );
  }
  showHour(isToday ? nowHour : (rain.peakHour ?? indexOfMax(day.temps.slice(0, HOURS))));
  enableScrubbing(scrub, showHour);

  let isOpen = false;
  let toggle = () => {};
  head.addEventListener("click", () => toggle());
  plot.addEventListener("click", () => isOpen || toggle());

  return {
    node,
    rain,
    isOpen: () => isOpen,
    onToggle: (callback) => (toggle = callback),
    setOpen(value) {
      isOpen = value;
      node.classList.toggle("is-open", value);
      head.setAttribute("aria-expanded", value);
      answer.inert = !value;
      scrub.disabled = !value;
    },
  };
}

function describeHour({ temp, feels, rain, chance, wind, windFrom }) {
  let rainText = "Tidak hujan";
  if (rain > 0) rainText = `Hujan ${millimeters(rain)}, peluang ${chance}%`;
  else if (chance >= 10) rainText = `Peluang hujan ${chance}%`;
  return [
    `${degrees(temp)}, terasa ${degrees(feels)}`,
    rainText,
    `Angin ${Math.round(wind)} km/j dari ${windName(windFrom)}`,
  ];
}

function rainBars(hours, scale, wettest, pastUntil) {
  return el(
    "div",
    { class: "bars", "aria-hidden": "true" },
    ...hours.map(({ rain }, hour) =>
      el(
        "span",
        {
          class: hour < pastUntil ? "bar is-past" : "bar",
          "--height": rain >= WET ? `max(3px, ${scale.rainHeight(rain).toFixed(1)}%)` : "0px",
        },
        hour === wettest && rain >= WET ? el("span", { class: "amount" }, millimeters(rain)) : null,
      ),
    ),
  );
}

function temperatureLine(temps, scale, wettest) {
  const highest = indexOfMax(temps);
  const lowest = lowestHour(temps, wettest);
  const label = (hour, className) =>
    el(
      "span",
      {
        class: `temp-label ${className}`,
        "--at": hour,
        "--y": `${scale.tempY(temps[hour]).toFixed(1)}%`,
      },
      degrees(temps[hour]),
    );
  return el(
    "div",
    { class: "temps", "aria-hidden": "true" },
    svg(
      "svg",
      { viewBox: `0 0 ${HOURS} 100`, preserveAspectRatio: "none" },
      svg("path", { d: smoothPath(temps, scale.tempY) }),
    ),
    label(highest, "is-high"),
    label(lowest, isNear(lowest, wettest) ? "is-high" : "is-low"),
  );
}

const isNear = (hour, wettest) => Math.abs(hour - (wettest + 0.5)) < 2.5;

/**
 * Jam untuk label suhu terendah. Beberapa jam biasanya sama-sama tertulis,
 * misalnya, 25°, jadi pilih yang tidak menimpa label hujan di bawahnya.
 */
function lowestHour(temps, wettest) {
  const shown = Math.round(Math.min(...temps));
  const candidates = temps
    .map((temp, hour) => ({ temp, hour }))
    .filter(({ temp }) => Math.round(temp) === shown)
    .sort((a, b) => a.temp - b.temp);
  return (candidates.find(({ hour }) => !isNear(hour, wettest)) ?? candidates[0]).hour;
}

function hourAxis(now) {
  return el(
    "div",
    { class: "axis", "aria-hidden": "true" },
    ...TICKS.map((hour) =>
      el("span", { class: "tick", "--at": hour }, String(hour).padStart(2, "0")),
    ),
    now === null ? null : el("span", { class: "now-mark", "--at": now }),
  );
}

/** Geser dengan mouse, jari, atau tombol panah. */
function enableScrubbing(scrub, showHour) {
  let pointerHour = null;
  const fromPointer = (event) => {
    const box = scrub.getBoundingClientRect();
    const hour = Math.floor(((event.clientX - box.left) / box.width) * HOURS);
    pointerHour = Math.min(HOURS - 1, Math.max(0, hour));
    showHour(pointerHour);
  };
  scrub.addEventListener("pointerdown", fromPointer);
  scrub.addEventListener("pointermove", fromPointer);
  scrub.addEventListener("pointerleave", () => (pointerHour = null));
  scrub.addEventListener("keydown", () => (pointerHour = null));
  // Saat diseret, browser menghitung posisi dengan caranya sendiri. Posisi
  // pointer kita lebih tepat karena pas dengan lebar tiap jam.
  scrub.addEventListener("input", () => showHour(pointerHour ?? Number(scrub.value)));
}

/** Menahan baris yang diklik di tempatnya saat baris lain menutup di atasnya. */
function keepInPlace(node, duration) {
  const top = node.getBoundingClientRect().top;
  const start = performance.now();
  const step = (time) => {
    const moved = node.getBoundingClientRect().top - top;
    if (Math.abs(moved) > 0.5) window.scrollBy(0, moved);
    if (time - start < duration) requestAnimationFrame(step);
    else node.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };
  requestAnimationFrame(step);
}

function chevron() {
  return svg(
    "svg",
    { class: "chevron", viewBox: "0 0 12 8", "aria-hidden": "true" },
    svg("path", { d: "M1 1.5 6 6.5l5-5" }),
  );
}

function indexOfMax(values) {
  return values.reduce((best, value, i) => (value > values[best] ? i : best), 0);
}
