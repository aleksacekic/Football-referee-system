import { el } from "./common-view.js";
import { createEventIcon } from "./football-view.js";

// Statistika sezone iznad odigranih meceva. Sudija i delegat vide svoju, admin tabelu svih.

const STATISTICS_ROOT = ".season-statistics-root";

let selectedSeason = null; // null = najnovija

function createFigure(label, value, { detail, icon } = {}) {
  const figure = el("div");
  const term = figure.appendChild(el("dt"));
  if (icon) term.appendChild(createEventIcon(icon));
  term.append(label);
  figure.appendChild(el("dd", { text: String(value) }));
  if (detail) figure.appendChild(el("dd", { className: "season-detail", text: detail }));
  return figure;
}

function createOwnStatistics({ matches, roles, asReferee, kilometers, amount }) {
  const list = el("dl", { className: "season-figures" });
  list.appendChild(
    createFigure("Matches", matches, { detail: roles.map((r) => `${r.label}: ${r.matches}`).join(", ") })
  );
  list.appendChild(createFigure("Mileage", `${kilometers} km`, { detail: amount }));
  // Samo sa meceva na kojima je bio glavni sudija.
  if (asReferee) {
    list.appendChild(createFigure("Yellow cards", asReferee.yellowCards, { icon: "YELLOW_CARD" }));
    list.appendChild(createFigure("Sent off", asReferee.sentOff, { icon: "RED_CARD" }));
    list.appendChild(createFigure("Penalties", asReferee.penalties, { icon: "PENALTY" }));
  }
  return list;
}

function createOfficialsTable(officials) {
  const table = el("table", { className: "season-table" });
  const head = table.appendChild(el("thead")).appendChild(el("tr"));
  ["Official", "Matches", "Mileage", "Amount"].forEach((text) =>
    head.appendChild(el("th", { text, attrs: { scope: "col" } }))
  );
  const body = table.appendChild(el("tbody"));
  officials.forEach((o) => {
    const row = body.appendChild(el("tr"));
    row.appendChild(el("th", { text: o.name, attrs: { scope: "row" } }));
    [o.matches, `${o.kilometers} km`, o.amount].forEach((value) => row.appendChild(el("td", { text: String(value) })));
  });
  return table;
}

function createSeasonSelect(seasons, season, onChange) {
  const select = el("select", { attrs: { "aria-label": "Season" } });
  seasons.forEach((s) => select.appendChild(el("option", { text: s.season, attrs: { value: s.season } })));
  select.value = season;
  select.addEventListener("change", () => onChange(select.value));
  return select;
}

// Bez odigranih meceva nema ni statistike, pa se ne prikazuje.
export function renderStatistics(seasons, { showAll }) {
  const container = document.querySelector(STATISTICS_ROOT);
  container.hidden = seasons.length === 0;
  if (seasons.length === 0) return;

  const current = seasons.find((s) => s.season === selectedSeason) ?? seasons[0];
  const header = el("div", { className: "season-header" });
  header.appendChild(el("h3", { text: `Season ${current.season}` }));
  if (seasons.length > 1) {
    header.appendChild(
      createSeasonSelect(seasons, current.season, (season) => {
        selectedSeason = season;
        renderStatistics(seasons, { showAll });
        container.querySelector("select").focus();
      })
    );
  }
  container.replaceChildren(
    header,
    showAll ? createOfficialsTable(current.officials) : createOwnStatistics(current.officials[0])
  );
}
