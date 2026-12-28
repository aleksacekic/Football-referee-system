import { el, createGameStepButton } from "./common-view.js";
import { createCrest, createEventBadge, createMatchState, createShirt } from "./football-view.js";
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
  center.appendChild(
    createMatchState(match) ?? el("div", { className: "match-state", text: formatShortDate(match.date) })
  );

  const board = el("div", { className: "scoreboard" });
  board.append(team(home), center, team(away));
  return board;
}

function createInfoPanel(match) {
  const panel = el("div");

  const facts = el("dl", { className: "match-facts" });
  [
    ["Kick-off", `${formatDate(match.date)}, ${match.time}`],
    ["Stadium", match.stadium],
    ["Competition", match.competition],
    ["Round", String(match.round)],
    ...match.officials.map((o) => [o.role, o.name]),
  ].forEach(([label, value]) => {
    const fact = el("div");
    fact.appendChild(el("dt", { text: label }));
    fact.appendChild(el("dd", { text: value }));
    facts.appendChild(fact);
  });
  panel.appendChild(facts);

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

// onGameStep(matchId, step) — async; vidi createGameStepButton.
export function createMatchDetails(match, { onGameStep } = {}) {
  const root = el("div", { className: "match-details", attrs: { "data-match-id": String(match.id) } });
  root.appendChild(createScoreboard(match));

  // Odmah ispod rezultata, da sudija na telefonu ne mora da skroluje do njega.
  const stepButton = onGameStep && createGameStepButton(match, onGameStep);
  if (stepButton) root.appendChild(stepButton);

  const tabs = el("div", { className: "match-tabs", attrs: { role: "tablist" } });
  root.appendChild(tabs);
  [
    ["info", "Info", createInfoPanel(match)],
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
//   onGameStep(matchId, step) -> Promise; START GAME / END 1st HALF / ... / LOCK
export function showMatchDetailsModal(match, { eventActions, onGameStep }) {
  const { modal, close } = openModal(`${match.teams.home.name} - ${match.teams.away.name}`, {
    className: "team-modal--wide match-modal",
  });

  // Posle koraka meca modal se zatvara, a controller osvezava sve prikaze.
  const buildDetails = (m) =>
    createMatchDetails(m, {
      onGameStep: async (matchId, step) => {
        await onGameStep(matchId, step);
        close();
      },
    });

  let current = match;
  let details = modal.appendChild(buildDetails(current));

  // Posle svake akcije crtamo sve ponovo iz podataka, a otvoren tab ostaje.
  const thenRedraw = (action) => async (...args) => {
    current = await action(...args);
    const fresh = buildDetails(current);
    selectTab(fresh, getActiveTab(details));
    details.replaceWith(fresh);
    details = fresh;
    return current;
  };
  const actions = Object.fromEntries(Object.entries(eventActions).map(([name, fn]) => [name, thenRedraw(fn)]));

  modal.addEventListener("click", (e) => {
    const member = e.target.closest("[data-member-id]");
    if (member && current.canEdit) openMemberActions(current, Number(member.dataset.memberId), actions);
  });
}
