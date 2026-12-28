import { el, createGameStepButton } from "./common-view.js";
import { createClock, createCrest, createEventBadge, createMatchState, createShirt } from "./football-view.js";
import { openLockMatch } from "./lock-match-view.js";
import { openMemberActions } from "./member-actions-view.js";
import { openModal } from "./modal-view.js";
import { formatDate, formatShortDate } from "../models/dates.js";

// Detalji jednog meca: rezultat na terenu, sledeci korak, podaci i postave.
// Isti prikaz koriste modal sa dashboard-a i kartice u tabovima "Scheduled" / "Past".

const PHASE_LABELS = { FIRST_HALF: "1st half", SECOND_HALF: "2nd half" };

// Igraci koji vise nisu na terenu su izbledeli.
const OFF_PITCH = ["SUBBED_OUT", "SENT_OFF"];

function createScoreboard(match) {
  const { home, away, score } = match.teams;
  const team = (t) => {
    const node = el("div", { className: "scoreboard-team" });
    node.appendChild(createCrest(t));
    node.appendChild(el("div", { text: t.name }));
    return node;
  };

  // Pre pocetka je u krugu vreme pocetka, posle toga rezultat.
  const scheduled = match.status === "SCHEDULED";
  const center = el("div", { className: "scoreboard-center" });
  center.appendChild(el("div", { className: "scoreboard-score", text: scheduled ? match.time : score }));
  if (match.runningHalf) {
    center.appendChild(createClock(match, (clock) => clock?.time ?? "", "scoreboard-clock"));
  }
  center.appendChild(
    createMatchState(match, { showMinute: false }) ?? el("div", { className: "match-state", text: formatShortDate(match.date) })
  );

  const board = el("div", { className: "scoreboard" });
  board.append(team(home), center, team(away));
  return board;
}

// Stadion otvara navigaciju, u novom tabu da mec ostane otvoren.
export function createMapLink(match, text = match.stadium) {
  return el("a", {
    className: "action-link",
    text,
    attrs: { href: match.mapUrl, target: "_blank", rel: "noopener", title: "Open in Google Maps" },
  });
}

const createDownloadLink = (text, href) => el("a", { className: "action-link", text, attrs: { href, download: "" } });

export const createCalendarLink = (match) => createDownloadLink("Add to calendar", match.calendarUrl);

// Ime zove broj; bez broja (nije upisan ili je to sam korisnik) ostaje obican tekst.
function createOfficialName({ name, phone }) {
  if (!phone) return name;
  return el("a", {
    className: "action-link",
    text: name,
    attrs: { href: `tel:${phone.replace(/[^\d+]/g, "")}`, title: `Call ${phone}` },
  });
}

// Kilometri prijavljenog sluzbenog lica za ovaj mec. Iznos racuna server.
function createMileageForm({ mileage }, onSave) {
  const form = el("form", { className: "mileage-form" });
  const field = form.appendChild(el("label"));
  field.appendChild(el("span", { className: "form-label", text: "Kilometers, there and back" }));
  const input = field.appendChild(
    el("input", { attrs: { name: "kilometers", type: "number", inputmode: "numeric", min: "1", max: "2000", step: "1" } })
  );
  input.value = mileage?.kilometers ?? "";
  const button = form.appendChild(el("button", { className: "secondary-button", text: "Save", attrs: { type: "submit" } }));
  if (mileage) {
    const text = `${mileage.kilometers} km at ${mileage.rate} per km: ${mileage.amount}`;
    form.appendChild(el("p", { className: "mileage-amount", text }));
  }
  const errorEl = form.appendChild(el("p", { className: "form-error", attrs: { role: "alert", hidden: "" } }));

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    button.disabled = true;
    errorEl.hidden = true;
    try {
      await onSave(input.value === "" ? null : Number(input.value));
    } catch (error) {
      errorEl.textContent = error.message;
      errorEl.hidden = false;
    } finally {
      button.disabled = false;
    }
  });
  return form;
}

// Svako sluzbeno lice upisuje svoje kilometre; tudje dobija samo admin, i to samo za citanje.
function createMileageSection(match, onSaveMileage) {
  const own = match.officials.find((o) => o.canEditMileage);
  const others = match.officials.filter((o) => o.mileage && o !== own);
  if (!own && others.length === 0) return null;

  const section = el("section", { className: "match-section" });
  section.appendChild(el("h4", { text: "Mileage" }));
  if (own) section.appendChild(createMileageForm(own, (kilometers) => onSaveMileage(match.id, kilometers)));
  others.forEach(({ name, mileage }) =>
    section.appendChild(el("p", { text: `${name}: ${mileage.kilometers} km, ${mileage.amount}` }))
  );
  return section;
}

function createInfoPanel(match, onSaveMileage) {
  const panel = el("div");

  const facts = el("dl", { className: "match-facts" });
  [
    ["Kick-off", `${formatDate(match.date)}, ${match.time}`],
    ["Stadium", createMapLink(match)],
    ["Competition", match.competition],
    ["Round", String(match.round)],
    ...match.officials.map((o) => [o.role, createOfficialName(o)]),
  ].forEach(([label, value]) => {
    const fact = el("div");
    fact.appendChild(el("dt", { text: label }));
    fact.appendChild(el("dd")).append(value);
    facts.appendChild(fact);
  });
  panel.appendChild(facts);
  const link = {
    SCHEDULED: () => createCalendarLink(match),
    PLAYED: () => createDownloadLink("Match report (PDF)", match.reportUrl),
  }[match.status]?.();
  if (link) panel.appendChild(el("p", { className: "match-links" })).appendChild(link);

  const table = el("table", { className: "match-phases" });
  const head = el("tr");
  ["Half", "Start", "End", "Added", "Score"].forEach((text) =>
    head.appendChild(el("th", { text, attrs: { scope: "col" } }))
  );
  table.appendChild(el("thead")).appendChild(head);

  // Uvek oba poluvremena; crtica = jos nije pocelo ili zavrseno.
  const body = table.appendChild(el("tbody"));
  Object.entries(PHASE_LABELS).forEach(([phase, label]) => {
    const data = match.matchTimes.find((t) => t.phase === phase) ?? {};
    const row = el("tr");
    row.appendChild(el("th", { text: label, attrs: { scope: "row" } }));
    [data.start, data.end, data.extra, data.result].forEach((value) =>
      row.appendChild(el("td", { text: value || "–" }))
    );
    body.appendChild(row);
  });
  panel.appendChild(table);

  if (match.refereeNote) {
    const section = panel.appendChild(el("section", { className: "match-section" }));
    section.appendChild(el("h4", { text: "Referee's note" }));
    section.appendChild(el("p", { className: "referee-note", text: match.refereeNote }));
  }
  const mileage = createMileageSection(match, onSaveMileage);
  if (mileage) panel.appendChild(mileage);
  return panel;
}

// Jedan red: dres (ili uloga u stabu), ime, dogadjaji. Ako korisnik sme da menja mec,
// red je dugme; klik hvata onaj ko prikazuje detalje (data-member-id).
function createMemberRow(member, team, canEdit) {
  const row = el(canEdit ? "button" : "div", {
    className: OFF_PITCH.includes(member.state) ? "member member--off" : "member",
    attrs: { "data-member-id": String(member.id), ...(canEdit && { type: "button", title: "Add or edit actions" }) },
  });
  if (member.lineupRole !== "STAFF") row.appendChild(createShirt(team.short, member.num));

  const main = el("span", { className: "member-main" });
  main.appendChild(el("span", { className: "member-name", text: member.captain ? `${member.name} (C)` : member.name }));
  const details = [member.role, ...member.events.map((e) => e.detail)].filter(Boolean).join(". ");
  if (details) main.appendChild(el("span", { className: "member-detail", text: details }));
  row.appendChild(main);

  const events = el("span", { className: "member-events" });
  member.events.forEach((e) => events.appendChild(createEventBadge(e)));
  row.appendChild(events);
  return row;
}

function createLineupPanel(match, side) {
  const panel = el("div");
  const { starting, substitutes, officials } = match.players[side];
  [
    ["Starting lineup", starting],
    ["Substitutes", substitutes],
    ["Team officials", officials],
  ].forEach(([title, members]) => {
    if (members.length === 0) return;
    const section = el("section", { className: "lineup" });
    section.appendChild(el("h4", { text: title }));
    const list = el("ul");
    members.forEach((m) =>
      list.appendChild(el("li")).appendChild(createMemberRow(m, match.teams[side], match.canEdit))
    );
    section.appendChild(list);
    panel.appendChild(section);
  });
  if (!panel.children.length) panel.appendChild(el("p", { className: "empty-text", text: "No lineup yet." }));
  return panel;
}

// Otvoren unutrasnji tab: "info", "home" ili "away".
export function getActiveTab(details) {
  return details.querySelector(".match-tab.active").dataset.target;
}

export function selectTab(details, target) {
  details.querySelectorAll(".match-tab").forEach((tab) => {
    const active = tab.dataset.target === target;
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-selected", String(active));
  });
  details.querySelectorAll(".match-panel").forEach((panel) => {
    panel.hidden = panel.dataset.panel !== target;
  });
}

// callbacks (async; ako bace gresku, poruka se ispise na mestu gde je korisnik kliknuo):
//   onGameStep(matchId, step, note) — vidi createGameStepButton; note samo uz LOCK
//   onSaveMileage(matchId, kilometers)
export function createMatchDetails(match, { onGameStep, onSaveMileage }) {
  const root = el("div", { className: "match-details", attrs: { "data-match-id": String(match.id) } });
  root.appendChild(createScoreboard(match));

  // Odmah ispod rezultata, da sudija na telefonu ne mora da skroluje do njega.
  const stepButton = createGameStepButton(match, (matchId, step) =>
    step === "LOCK" ? openLockMatch(match, (note) => onGameStep(matchId, step, note)) : onGameStep(matchId, step)
  );
  if (stepButton) root.appendChild(stepButton);

  const tabs = el("div", { className: "match-tabs", attrs: { role: "tablist" } });
  root.appendChild(tabs);
  [
    ["info", "Info", createInfoPanel(match, onSaveMileage)],
    ["home", match.teams.home.name, createLineupPanel(match, "home")],
    ["away", match.teams.away.name, createLineupPanel(match, "away")],
  ].forEach(([target, label, content]) => {
    tabs.appendChild(
      el("button", { className: "match-tab", text: label, attrs: { type: "button", role: "tab", "data-target": target } })
    );
    const panel = el("div", { className: "match-panel", attrs: { role: "tabpanel", "data-panel": target } });
    panel.appendChild(content);
    root.appendChild(panel);
  });
  tabs.addEventListener("click", (e) => {
    const tab = e.target.closest(".match-tab");
    if (tab) selectTab(root, tab.dataset.target);
  });
  selectTab(root, "info");
  return root;
}

// callbacks:
//   eventActions: { onAdd, onEdit, onDelete }, vidi openMemberActions
//   onGameStep, onSaveMileage, vidi createMatchDetails
export function showMatchDetailsModal(match, { eventActions, onGameStep, onSaveMileage }) {
  const { modal, close } = openModal(`${match.teams.home.name} - ${match.teams.away.name}`, {
    className: "team-modal--wide match-modal",
  });

  // Posle koraka meca modal se zatvara, a controller osvezava sve prikaze.
  const buildDetails = (m) =>
    createMatchDetails(m, {
      onGameStep: async (...args) => {
        await onGameStep(...args);
        close();
      },
      onSaveMileage: thenRedraw(onSaveMileage),
    });

  // Posle svake akcije crtamo sve ponovo iz podataka, a otvoren tab ostaje.
  const thenRedraw = (action) => async (...args) => {
    current = await action(...args);
    const fresh = buildDetails(current);
    selectTab(fresh, getActiveTab(details));
    details.replaceWith(fresh);
    details = fresh;
    return current;
  };

  let current = match;
  let details = modal.appendChild(buildDetails(current));
  const actions = Object.fromEntries(Object.entries(eventActions).map(([name, fn]) => [name, thenRedraw(fn)]));

  modal.addEventListener("click", (e) => {
    const member = e.target.closest("[data-member-id]");
    if (member && current.canEdit) openMemberActions(current, Number(member.dataset.memberId), actions);
  });
}
