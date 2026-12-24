// Kotak cari kota, mengikuti pola "combobox" WAI-ARIA: panah untuk memilih,
// Enter untuk membuka, Esc untuk menutup. Saat masih kosong, isinya kota
// tersimpan dan beberapa kota besar supaya tidak perlu mengetik.

import { ApiError, searchPlaces } from "./api.js";
import { el } from "./dom.js";
import { regionLabel } from "./format.js";

const WAIT = 250; // ms sejak ketikan terakhir, supaya tidak meminta tiap huruf

export function setupSearch({ form, input, list, status, onPick, shortcuts }) {
  let places = [];
  let active = -1;
  let timer;
  let controller;

  function close() {
    clearTimeout(timer);
    controller?.abort();
    places = [];
    active = -1;
    list.hidden = true;
    list.replaceChildren();
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
  }

  function pick(index) {
    const place = places[index];
    if (!place) return;
    close();
    status.textContent = "";
    input.value = "";
    input.blur();
    onPick(place);
  }

  const options = () => [...list.querySelectorAll('[role="option"]')];

  function highlight(index) {
    active = (index + places.length) % places.length;
    options().forEach((option, i) => option.setAttribute("aria-selected", i === active));
    input.setAttribute("aria-activedescendant", `saran-${active}`);
    options()[active].scrollIntoView({ block: "nearest" });
  }

  /** `groups` berisi { title, places }. Judul boleh kosong. */
  function show(groups) {
    const filled = groups.filter((group) => group.places.length);
    places = filled.flatMap((group) => group.places);
    active = -1;
    input.removeAttribute("aria-activedescendant");
    list.hidden = places.length === 0;
    input.setAttribute("aria-expanded", String(places.length > 0));
    let index = -1;
    list.replaceChildren(
      ...filled.map((group) =>
        el(
          "div",
          { role: "group", "aria-label": group.title || null },
          group.title
            ? el("p", { class: "group-title", "aria-hidden": "true" }, group.title)
            : null,
          ...group.places.map((place) => createOption(place, (index += 1))),
        ),
      ),
    );
  }

  function createOption(place, index) {
    const note = place.rain
      ? el("span", { class: place.rain.wet ? "note is-wet" : "note" }, place.rain.short)
      : el("span", { class: "note" }, regionLabel(place));
    const option = el(
      "div",
      { id: `saran-${index}`, role: "option", "aria-selected": "false" },
      el("span", {}, place.name),
      note,
    );
    // Tanpa ini kotak cari kehilangan fokus sebelum klik sempat diproses.
    option.addEventListener("pointerdown", (event) => event.preventDefault());
    option.addEventListener("click", () => pick(index));
    return option;
  }

  async function search(query) {
    controller?.abort();
    controller = new AbortController();
    const { signal } = controller;
    try {
      const results = await searchPlaces(query, signal);
      if (signal.aborted) return;
      show([{ title: "", places: results }]);
      if (!results.length) {
        status.textContent = `Tidak ada tempat bernama "${query}". Coba ejaan lain.`;
      }
    } catch (error) {
      if (signal.aborted || !(error instanceof ApiError)) return;
      close();
      status.textContent = "Pencarian gagal. Periksa koneksi internet, lalu coba lagi.";
    }
  }

  function update() {
    clearTimeout(timer);
    status.textContent = "";
    const query = input.value.trim();
    if (query.length === 0) show(shortcuts());
    else if (query.length === 1) close();
    else timer = setTimeout(search, WAIT, query);
  }

  input.addEventListener("input", update);
  input.addEventListener("focus", update);
  input.addEventListener("click", () => list.hidden && update());
  input.addEventListener("blur", close);
  input.addEventListener("keydown", (event) => {
    if (event.key === "Escape") close();
    if (!places.length || !["ArrowDown", "ArrowUp"].includes(event.key)) return;
    event.preventDefault();
    if (event.key === "ArrowDown") highlight(active + 1);
    else highlight(active < 0 ? places.length - 1 : active - 1);
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (places.length && (active >= 0 || input.value.trim())) pick(Math.max(active, 0));
  });
}
