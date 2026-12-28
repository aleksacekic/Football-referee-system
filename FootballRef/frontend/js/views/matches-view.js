import { el } from "./common-view.js";
import { createCrest, createMatchState } from "./football-view.js";
import { createCalendarLink, createMapLink, createMatchDetails } from "./match-details-view.js";
import { getActiveTab, selectTab } from "./tabs-view.js";
import { addDays, daysUntil, formatDate, formatDay, formatShortDate } from "../models/dates.js";

// ---------- KALENDAR ----------

// U kucici dana: vreme i "RDN 2:1 DUB". Na telefonu ostaju samo skracenice, jedna ispod druge (CSS).
function createCalendarMatch(match) {
  const { home, away, score } = match.teams;
  const node = el("div", { className: "calendar-match" });
  node.appendChild(el("span", { className: "calendar-match-time", text: match.time }));
  node.appendChild(el("b", { text: home.short }));
  node.appendChild(
    el("span", { className: "calendar-match-score", text: match.status === "SCHEDULED" ? "–" : score })
  );
  node.appendChild(el("b", { text: away.short }));
  return node;
}

// Mec u obliku koji trazi FullCalendar.
export function toCalendarEvent(match) {
  return {
    id: String(match.id),
    title: `${match.teams.home.name} - ${match.teams.away.name}`,
    start: match.date,
    classNames: [`calendar-event--${match.status.toLowerCase()}`],
    extendedProps: { match },
  };
}

// Dani neaktivnosti su osencena pozadina; kraj je kod FullCalendar-a prvi dan POSLE perioda.
export function toUnavailableEvent(period) {
  return {
    title: "You are unavailable",
    start: period.dateFrom,
    end: addDays(period.dateTo, 1),
    display: "background",
    classNames: ["calendar-unavailable"],
  };
}

export function initCalendar(selector, { onDateClick, onMatchClick, onMonthChange, initialEvents = [] }) {
  const calendar = new FullCalendar.Calendar(document.querySelector(selector), {
    initialView: "dayGridMonth",
    firstDay: 1, // ponedeljak
    fixedWeekCount: false, // bez praznog reda sledeceg meseca
    height: "auto",
    buttonText: { today: "Today" },
    eventInteractive: true, // mec moze da se otvori i tastaturom
    events: initialEvents,
    eventContent: ({ event }) => ({
      domNodes: event.extendedProps.match ? [createCalendarMatch(event.extendedProps.match)] : [],
    }),
    eventDidMount: ({ el: node, event }) => {
      node.title = event.title;
    },
    dateClick: onDateClick,
    eventClick: ({ event }) => event.extendedProps.match && onMatchClick(event.extendedProps.match.id),
    datesSet: onMonthChange,
  });
  calendar.render();

  // controller cuva instancu, da posle promene meca osvezi dogadjaje
  return calendar;
}

// ---------- RED MECA ----------

// Vreme i stanje levo, timovi jedan ispod drugog, golovi desno.
// Isti red koriste panel na dashboard-u i liste u tabovima.
function createFixture(match, { showDate = false } = {}) {
  const fixture = el("span", { className: "fixture" });

  const when = fixture.appendChild(el("span", { className: "fixture-when" }));
  if (showDate) when.appendChild(el("span", { className: "fixture-date", text: formatShortDate(match.date) }));
  when.appendChild(el("time", { text: match.time, attrs: { datetime: `${match.date}T${match.time}` } }));
  const state = createMatchState(match);
  if (state) when.appendChild(state);

  const teams = fixture.appendChild(el("span", { className: "fixture-teams" }));
  const { home, away } = match.teams;
  [[home, away], [away, home]].forEach(([team, opponent]) => {
    const lost = match.status === "PLAYED" && team.goals < opponent.goals;
    const row = teams.appendChild(el("span", { className: lost ? "fixture-team fixture-team--lost" : "fixture-team" }));
    row.appendChild(createCrest(team));
    row.appendChild(el("span", { className: "fixture-name", text: team.name }));
    if (match.status !== "SCHEDULED") {
      row.appendChild(el("span", { className: "fixture-goals", text: String(team.goals) }));
    }
  });

  fixture.appendChild(
    el("span", { className: "fixture-meta", text: `${match.competition}, round ${match.round}. ${match.stadium}` })
  );
  return fixture;
}

// Red meca kao dugme koje otvara detalje; klik hvata initMatchClickHandler.
function createMatchButton(match, options) {
  const button = el("button", { className: "match-item", attrs: { type: "button", "data-match-id": match.id } });
  button.appendChild(createFixture(match, options));
  return button;
}

// ---------- SLEDECI MEC ----------

function formatDaysUntil(date) {
  const days = daysUntil(date);
  if (days === 0) return "Today";
  return days === 1 ? "Tomorrow" : `In ${days} days`;
}

// match: prvi mec koji nije odigran, od danas pa nadalje; bez njega kartice nema.
export function renderNextMatch(match, containerSelector) {
  const container = document.querySelector(containerSelector);
  container.hidden = !match;
  if (!match) return;

  const title = match.status === "LIVE" ? "Match in progress" : "Next match";
  const header = el("div", { className: "next-match-header" });
  header.appendChild(el("h3", { className: "matches-title", text: title }));
  header.appendChild(el("strong", { text: formatDaysUntil(match.date) }));

  const links = el("div", { className: "next-match-links" });
  links.appendChild(createMapLink(match, "Directions"));
  if (match.status === "SCHEDULED") links.appendChild(createCalendarLink(match));

  container.replaceChildren(header, createMatchButton(match, { showDate: true }), links);
}

// ---------- PANEL NA DASHBOARD-U ----------

// unavailability: period neaktivnosti koji obuhvata taj dan, ako postoji.
export function renderMatchesOnDashboard(matches, date, unavailability, containerSelector) {
  const container = document.querySelector(containerSelector);
  container.replaceChildren(el("h3", { className: "matches-title", text: formatDay(date) }));

  if (unavailability) {
    const { dateFrom, dateTo, reason } = unavailability;
    const period = dateFrom === dateTo ? formatDate(dateFrom) : `${formatDate(dateFrom)} to ${formatDate(dateTo)}`;
    const note = container.appendChild(el("p", { className: "unavailable-note" }));
    note.appendChild(el("strong", { text: "You are unavailable" }));
    note.append(` ${period}${reason ? `. Reason: ${reason}` : ""}`);
  }
  matches.forEach((m) => container.appendChild(createMatchButton(m)));
  if (matches.length === 0) {
    container.appendChild(el("p", { className: "empty-text", text: "No matches on this day." }));
  }
}

export function initMatchClickHandler(containerSelector, onMatchClick) {
  document.querySelector(containerSelector).addEventListener("click", (e) => {
    const item = e.target.closest(".match-item");
    if (item) onMatchClick(item.dataset.matchId);
  });
}

// ---------- TABOVI "SCHEDULED" I "PAST" ----------

const PAST_ROOT = ".past-matches-root";
const SCHEDULED_ROOT = ".scheduled-matches-root";

function setOpen(card, open) {
  card.classList.toggle("match-card--open", open);
  card.querySelector(".match-card-toggle").setAttribute("aria-expanded", String(open));
  card.querySelector(".match-details").hidden = !open;
}

// Kartica meca: klik na red otvara detalje i zatvara ostale kartice u tom tabu.
function createMatchCard(match, callbacks) {
  const card = el("div", { className: "match-card" });
  const toggle = card.appendChild(el("button", { className: "match-card-toggle", attrs: { type: "button" } }));
  toggle.appendChild(createFixture(match, { showDate: true }));
  card.appendChild(createMatchDetails(match, callbacks));
  setOpen(card, false);

  toggle.addEventListener("click", () => {
    const open = !card.classList.contains("match-card--open");
    card.parentElement.querySelectorAll(".match-card--open").forEach((c) => setOpen(c, false));
    setOpen(card, open);
  });
  return card;
}

function renderMatchList(rootSelector, matches, emptyText, callbacks) {
  const container = document.querySelector(rootSelector);

  // Posle ponovnog iscrtavanja korisnik ostaje na istom mecu i unutrasnjem tabu.
  const open = container.querySelector(".match-card--open .match-details");
  const openMatch = open && { id: Number(open.dataset.matchId), tab: getActiveTab(open) };

  container.replaceChildren(
    ...matches.map((m) => {
      const card = createMatchCard(m, callbacks);
      if (m.id === openMatch?.id) {
        selectTab(card.querySelector(".match-details"), openMatch.tab);
        setOpen(card, true);
      }
      return card;
    })
  );
  if (matches.length === 0) container.appendChild(el("p", { className: "empty-text", text: emptyText }));
}

// Odigrani mecevi, najnoviji prvi. callbacks: vidi createMatchDetails.
export function renderPastMatches(matches, callbacks) {
  const past = matches.filter((m) => m.status === "PLAYED").reverse();
  renderMatchList(PAST_ROOT, past, "No past matches yet.", callbacks);
}

// Zakazani mecevi i mecevi u toku, po redu.
// callbacks: vidi createMatchDetails.
export function renderScheduledMatches(matches, callbacks) {
  const scheduled = matches.filter((m) => m.status !== "PLAYED");
  renderMatchList(SCHEDULED_ROOT, scheduled, "No scheduled matches.", callbacks);
}
