import { openAssessment } from "./assessment-view.js";
import { el } from "./common-view.js";
import {
  createCalendarLink,
  createClock,
  createCrest,
  createEventBadge,
  createMapLink,
  createMatchState,
  createShirt,
} from "./football-view.js";
import { openLockMatch } from "./lock-match-view.js";
import { createTimeline } from "./match-timeline-view.js";
import { addTabs } from "./tabs-view.js";
import { formatDate, formatShortDate } from "../models/dates.js";

// Stranica meca (match.html): rezultat na terenu, sledeci korak, podaci, postave i sluzbena lica.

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

// Zapisnik zakljucanog meca, u gornjem desnom uglu stranice: na racunaru dugme sa natpisom,
// a na telefonu samo ikonica (vidi match.css).
function createReportLink(match) {
  const text = "Match report (PDF)";
  const link = el("a", {
    className: "report-link",
    attrs: { href: match.reportUrl, download: "", "aria-label": text, title: "Download the match report" },
  });
  link.appendChild(el("span", { className: "pdf-icon", attrs: { "aria-hidden": "true" } }));
  link.appendChild(el("span", { className: "report-link-text", text }));
  return link;
}

// Natpisi za sledeci korak sudije (nextStep sa servera).
const GAME_STEP_LABELS = {
  START_FIRST_HALF: "START GAME",
  END_FIRST_HALF: "END 1st HALF",
  START_SECOND_HALF: "START 2nd HALF",
  END_GAME: "END GAME",
  LOCK: "LOCK MATCH AS PLAYED",
};

// Posle koraka na isto mesto dolazi dugme za naredni, pa ga dupli dodir ne sme pogoditi.
const STEP_PAUSE_MS = 1000;
let stepRunning = false; // i dok se posle koraka crta nova stranica

// Dugme za sledeci korak meca. Vraca null ako nema koraka ili korisnik nema dozvolu.
function createGameStepButton(match, onGameStep) {
  if (!match.canRunNextStep) return null;
  const step = match.nextGameStep;

  const wrap = el("div", { className: "game-step" });
  const button = wrap.appendChild(
    el("button", { className: "start-game-button", text: GAME_STEP_LABELS[step], attrs: { type: "button" } })
  );
  const errorEl = wrap.appendChild(el("p", { className: "form-error", attrs: { role: "alert", hidden: "" } }));

  if (stepRunning) {
    button.disabled = true;
    setTimeout(() => (button.disabled = false), STEP_PAUSE_MS);
  }

  button.addEventListener("click", async () => {
    if (step === "LOCK") {
      openLockMatch(match, (note) => onGameStep(step, note));
      return;
    }
    button.disabled = stepRunning = true;
    errorEl.hidden = true;
    try {
      await onGameStep(step);
    } catch (error) {
      errorEl.textContent = error.message;
      errorEl.hidden = false;
      button.disabled = false;
    } finally {
      stepRunning = false;
    }
  });
  return wrap;
}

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

// Ocena sudije i dugme za izvestaj. Delegat ga pise; kad ga posalje, vide ga jos taj sudija i admin.
function createAssessmentCell(match, official, { onLoadAssessment, onSaveAssessment }) {
  const { assessment, canAssess } = official;
  const cell = el("div", { className: "official-assessment" });
  if (!canAssess) cell.appendChild(el("strong", { text: assessment.mark, attrs: { "aria-label": `Mark ${assessment.mark}` } }));

  const writeText = assessment ? "Continue assessment" : "Write assessment";
  const button = cell.appendChild(
    el("button", {
      className: canAssess ? "secondary-button" : "text-button",
      text: canAssess ? writeText : "View assessment",
      attrs: { type: "button" },
    })
  );
  const errorEl = cell.appendChild(el("p", { className: "form-error", attrs: { role: "alert", hidden: "" } }));

  button.addEventListener("click", async () => {
    button.disabled = true;
    errorEl.hidden = true;
    try {
      const loaded = await onLoadAssessment(official.userId);
      openAssessment(match, official, loaded, (data, submit) => onSaveAssessment(official.userId, data, submit));
    } catch (error) {
      errorEl.textContent = error.message;
      errorEl.hidden = false;
    } finally {
      button.disabled = false;
    }
  });
  return cell;
}

// Sudije i delegat. Svako kod svog imena upisuje kilometre; tudje dobija samo admin, i to za citanje.
function createOfficialsPanel(match, callbacks) {
  const panel = el("div");
  const list = panel.appendChild(el("ul", { className: "official-list" }));
  match.officials.forEach((official) => {
    const row = list.appendChild(el("li", { className: "official" }));
    const main = row.appendChild(el("div", { className: "member-main" }));
    main.appendChild(el("span", { className: "member-name" })).append(createOfficialName(official));
    main.appendChild(el("span", { className: "member-detail", text: official.role }));

    if (official.canEditMileage) {
      row.appendChild(createMileageForm(official, callbacks.onSaveMileage));
    } else if (official.mileage) {
      const { kilometers, amount } = official.mileage;
      row.appendChild(el("span", { className: "official-mileage", text: `${kilometers} km, ${amount}` }));
    }
    if (official.canAssess || official.assessment) row.appendChild(createAssessmentCell(match, official, callbacks));
  });
  if (match.officials.length === 0) {
    panel.replaceChildren(el("p", { className: "empty-text", text: "No officials assigned yet." }));
  } else if (match.status !== "PLAYED") {
    panel.appendChild(el("p", { className: "empty-text", text: "Mileage and assessments can be entered once the match is locked." }));
  }
  return panel;
}

function createInfoPanel(match) {
  const panel = el("div");

  const facts = el("dl", { className: "match-facts" });
  [
    ["Kick-off", `${formatDate(match.date)}, ${match.time}`],
    ["Stadium", createMapLink(match)],
    ["Competition", match.competition],
    ["Round", String(match.round)],
  ].forEach(([label, value]) => {
    const fact = el("div");
    fact.appendChild(el("dt", { text: label }));
    fact.appendChild(el("dd")).append(value);
    facts.appendChild(fact);
  });
  panel.appendChild(facts);
  if (match.status === "SCHEDULED") {
    panel.appendChild(el("p", { className: "match-links" })).appendChild(createCalendarLink(match));
  }
  const timeline = createTimeline(match);
  if (timeline) panel.appendChild(timeline);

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
  return panel;
}

// Jedan red: dres (ili uloga u stabu), ime, dogadjaji. Ako korisnik sme da menja mec,
// red je dugme; klik hvata renderMatchPage (data-member-id).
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
  const panel = el("div", { className: "lineups" });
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

// Traka sa tabovima ostaje na vrhu ekrana dok se skroluje; tada nov tab pocinje od svog vrha.
function scrollToPanelTop(root) {
  const panelTop = root.querySelector(".match-panel:not([hidden])").getBoundingClientRect().top;
  const covered = root.querySelector(".match-tabs").offsetHeight - panelTop;
  if (covered > 0) window.scrollBy(0, -covered);
}

// Crta celu stranicu. activeTab: otvoren tab, npr. "info".
// onTabChange(tab), onMemberClick(memberId) — klik na igraca, samo ako korisnik sme da menja mec
// Ostalo je async; ako baci gresku, poruka se ispise na mestu gde je korisnik kliknuo:
//   onGameStep(step, note) — note samo uz LOCK
//   onSaveMileage(kilometers)
//   onLoadAssessment(userId), onSaveAssessment(userId, assessment, submit)
export function renderMatchPage(match, { activeTab, onTabChange, onMemberClick, ...callbacks }) {
  const { home, away, score } = match.teams;
  const result = match.status === "SCHEDULED" ? "-" : score;
  document.title = `${home.name} ${result} ${away.name}`;
  document.getElementById("matchTitle").textContent = `${match.competition}, round ${match.round}`;
  document.getElementById("matchReport").replaceChildren(...(match.status === "PLAYED" ? [createReportLink(match)] : []));

  const root = el("div", { className: "match-details" });
  root.appendChild(createScoreboard(match));
  // Odmah ispod rezultata, da sudija na telefonu ne mora da skroluje do njega.
  const stepButton = createGameStepButton(match, callbacks.onGameStep);
  if (stepButton) root.appendChild(stepButton);

  const tabs = [
    { target: "info", label: "Info", content: createInfoPanel(match) },
    { target: "home", label: home.name, shortLabel: home.short, content: createLineupPanel(match, "home") },
    { target: "away", label: away.name, shortLabel: away.short, content: createLineupPanel(match, "away") },
    { target: "officials", label: "Referee", content: createOfficialsPanel(match, callbacks) },
  ];
  addTabs(root, tabs, {
    active: activeTab,
    onSelect(tab) {
      scrollToPanelTop(root);
      onTabChange(tab);
    },
  });

  root.addEventListener("click", (e) => {
    const member = e.target.closest("button[data-member-id]");
    if (member) onMemberClick(Number(member.dataset.memberId));
  });
  document.getElementById("match").replaceChildren(root);
}

// Mec nije ucitan: poruka umesto sadrzaja, a Back i dalje radi.
export function renderMatchError(message) {
  document.getElementById("match").replaceChildren(el("p", { className: "empty-text", text: message, attrs: { role: "alert" } }));
}
