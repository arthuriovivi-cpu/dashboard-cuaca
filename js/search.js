// Kotak cari kota dengan daftar saran, mengikuti pola "combobox" WAI-ARIA:
// panah untuk memilih, Enter untuk membuka, Esc untuk menutup.

import { ApiError, searchPlaces } from "./api.js";
import { el } from "./dom.js";
import { regionLabel } from "./format.js";

const WAIT = 250; // ms sejak ketikan terakhir, supaya tidak meminta tiap huruf

export function setupSearch({ form, input, list, status, onPick }) {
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

  function highlight(index) {
    active = (index + places.length) % places.length;
    [...list.children].forEach((option, i) => option.setAttribute("aria-selected", i === active));
    input.setAttribute("aria-activedescendant", `saran-${active}`);
    list.children[active].scrollIntoView({ block: "nearest" });
  }

  function show(results, query) {
    places = results;
    active = -1;
    input.removeAttribute("aria-activedescendant");
    list.hidden = results.length === 0;
    input.setAttribute("aria-expanded", String(results.length > 0));
    list.replaceChildren(
      ...results.map((place, index) => {
        const option = el(
          "li",
          { id: `saran-${index}`, role: "option", "aria-selected": "false" },
          el("span", {}, place.name),
          el("span", { class: "region" }, regionLabel(place)),
        );
        // Tanpa ini kotak cari kehilangan fokus sebelum klik sempat diproses.
        option.addEventListener("pointerdown", (event) => event.preventDefault());
        option.addEventListener("click", () => pick(index));
        return option;
      }),
    );
    status.textContent = results.length
      ? ""
      : `Tidak ada tempat bernama "${query}". Coba ejaan lain.`;
  }

  async function search(query) {
    controller?.abort();
    controller = new AbortController();
    const { signal } = controller;
    try {
      const results = await searchPlaces(query, signal);
      if (!signal.aborted) show(results, query);
    } catch (error) {
      if (signal.aborted || !(error instanceof ApiError)) return;
      close();
      status.textContent = "Pencarian gagal. Periksa koneksi internet, lalu coba lagi.";
    }
  }

  input.addEventListener("input", () => {
    clearTimeout(timer);
    status.textContent = "";
    const query = input.value.trim();
    if (query.length < 2) close();
    else timer = setTimeout(search, WAIT, query);
  });

  input.addEventListener("keydown", (event) => {
    if (event.key === "Escape") close();
    if (!places.length) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (event.key === "ArrowDown") highlight(active + 1);
      else highlight(active < 0 ? places.length - 1 : active - 1);
    }
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (places.length) pick(Math.max(active, 0));
  });

  input.addEventListener("blur", close);
}
