// Barisan pilihan jam dan hari. Isinya radio button asli, jadi tombol panah dan
// pembaca layar langsung bekerja. Sorotan kuningnya bergeser ke pilihan aktif.

import { clock, dayName, degrees, twoDigits } from "./format.js";
import { el } from "./dom.js";
import { iconName, weatherIcon } from "./icons.js";
import { describeRain, WET } from "./rain.js";

const legendOf = (root) => root.querySelector("legend");

function createPicker(root, name, onPick) {
  const thumb = el("span", { class: "thumb", "aria-hidden": "true" });
  let inputs = [];
  let selected = -1;

  root.addEventListener("change", (event) => onPick(Number(event.target.value)));

  return {
    fill(options) {
      selected = -1;
      inputs = options.map((option, value) =>
        el("input", { type: "radio", name, value, class: "sr-only", "aria-label": option.label }),
      );
      root.replaceChildren(
        legendOf(root),
        thumb,
        ...options.map((option, i) =>
          el(
            "label",
            { class: option.past ? "option is-past" : "option" },
            inputs[i],
            ...option.content,
          ),
        ),
      );
    },
    select(index) {
      const input = inputs[index];
      if (!input || index === selected) return;
      selected = index;
      input.checked = true;
      root.style.setProperty("--index", index);
      const { offsetLeft, offsetWidth } = input.parentElement;
      const hidden =
        offsetLeft < root.scrollLeft + offsetWidth ||
        offsetLeft + offsetWidth * 2 > root.scrollLeft + root.clientWidth;
      if (hidden) root.scrollTo({ left: offsetLeft - root.clientWidth / 2 + offsetWidth / 2 });
    },
  };
}

export function createHourPicker(root, onPick) {
  const picker = createPicker(root, "jam", onPick);

  // Selain diklik, jam bisa disapu sambil menahan tombol mouse.
  root.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse" || event.buttons !== 1) return;
    const input = document
      .elementFromPoint(event.clientX, event.clientY)
      ?.closest(".option")
      ?.querySelector("input");
    if (input && !input.checked && root.contains(input)) onPick(Number(input.value));
  });

  return {
    ...picker,
    /** `nowSlot` adalah pengamatan terbaru, dipakai di kolom jam ini. */
    fill(day, { nowHour, nowSlot }) {
      picker.fill(
        day.hours.map((slot, hour) => {
          const { temp, code, rain, chance } = hour === nowHour ? nowSlot : slot;
          const isDay = isDaytime(day, hour);
          const showChance = rain >= WET || chance >= 30;
          return {
            past: nowHour !== null && hour < nowHour,
            label:
              `Pukul ${clock(hour)}, ${degrees(temp)}` +
              (showChance ? `, peluang hujan ${chance}%` : ""),
            content: [
              el("span", { class: "hour-time" }, hour === nowHour ? "Kini" : twoDigits(hour)),
              weatherIcon(iconName(code, isDay)),
              el("span", { class: "hour-temp" }, degrees(temp)),
              el("span", { class: "hour-chance" }, showChance ? `${chance}%` : ""),
            ],
          };
        }),
      );
    },
  };
}

export function createDayPicker(root, onPick) {
  const picker = createPicker(root, "hari", onPick);
  return {
    ...picker,
    fill({ days, today, now }) {
      picker.fill(
        days.map((day) => {
          const { name, date } = dayName(day.date, today);
          const rain = describeRain(
            day.hours,
            day.date === today ? { nowHour: now.hour, rainingNow: now.raining } : {},
          );
          return {
            label: `${name} ${date}, ${degrees(day.min)} sampai ${degrees(day.max)}, ${rain.short}`,
            content: [
              el(
                "span",
                { class: "day-name" },
                name,
                el("span", { class: "day-date" }, ` ${date}`),
              ),
              weatherIcon(dayIcon(day, rain)),
              el(
                "span",
                { class: "day-temp" },
                degrees(day.max),
                el("span", { class: "day-min" }, ` ${degrees(day.min)}`),
              ),
              el(
                "span",
                { class: rain.wet ? "day-rain is-wet" : "day-rain" },
                unbroken(rain.short),
              ),
            ],
          };
        }),
      );
    },
  };
}

/** Rentang jam seperti 13.00–23.00 tidak boleh terpotong di akhir baris. */
const unbroken = (text) => text.replaceAll("–", "\u2060–\u2060");

export const isDaytime = ({ daylight: [rise, set] }, hour) =>
  hour + 0.5 >= rise && hour + 0.5 <= set;

/** Hari basah memakai ikon jam terderasnya, hari kering memakai rata-rata awan siang hari. */
function dayIcon(day, rain) {
  if (rain.wet && rain.peakHour !== null) return iconName(day.hours[rain.peakHour].code, true);
  const daytime = day.hours.filter((_, hour) => isDaytime(day, hour));
  const cloud = daytime.reduce((sum, hour) => sum + (hour.cloud ?? 50), 0) / (daytime.length || 1);
  if (cloud < 20) return "clear-day";
  return cloud < 75 ? "partly-day" : "cloudy";
}
