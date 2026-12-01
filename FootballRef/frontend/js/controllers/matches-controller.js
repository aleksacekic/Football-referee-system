import {
  initCalendar,
  renderMatchesOnDashboard,
  renderPastMatches,
  renderScheduledMatches,
  initMatchClickHandler,
} from "../views/matches-view.js";
import { showPageError, hidePageError } from "../views/common-view.js";
import { showMatchDetailsModal } from "../views/match-details-view.js";
import { openMatchActionForm } from "../views/match-action-form.js";
import { loadMatches, loadMatchDetails, submitMatchEvent, runGameStep } from "../models/matches-model.js";
import { todayIso } from "../models/dates.js";
import { refreshLeagues } from "./leagues-controller.js";

let calendarInstance = null;
let selectedDate = todayIso(); // dan izabran u kalendaru (panel desno)
let matches = []; // poslednje ucitani mecevi

function highlightSelectedDay(dateStr) {
  document
    .querySelectorAll(".fc-day-selected")
    .forEach((d) => d.classList.remove("fc-day-selected"));

  const dayCell = document.querySelector(`[data-date="${dateStr}"]`);
  if (dayCell) {
    dayCell.classList.add("fc-day-selected");
  }
}

function toCalendarEvents() {
  return matches.map((m) => ({
    id: String(m.id),
    title: `${m.teams.home.name} - ${m.teams.away.name}`,
    start: m.date,
    extendedProps: { matchId: m.id, status: m.status },
  }));
}

function renderDashboardPanel() {
  renderMatchesOnDashboard(
    matches.filter((m) => m.date === selectedDate),
    "#matches-panel"
  );
}

async function loadAndRenderMatches() {
  matches = await loadMatches();
  renderPastMatches(matches);
  renderScheduledMatches(matches, { onGameStep: handleGameStep });
  renderDashboardPanel();

  if (calendarInstance) {
    calendarInstance.removeAllEvents();
    calendarInstance.addEventSource(toCalendarEvents());
  }
}

// Posle svake promene (dogadjaj na mecu, korak meca) sve prikaze crtamo ponovo
// sa servera — kalendar, panel, oba taba i tabelu lige. Greske prikazuje sama:
// promena je tada vec upisana, pa ne sme da izgleda kao da nije uspela.
async function refreshAllViews() {
  try {
    await Promise.all([loadAndRenderMatches(), refreshLeagues()]);
    hidePageError();
  } catch (error) {
    showPageError(error.message);
  }
}

// START GAME / END 1st HALF / START 2nd HALF / END GAME / LOCK
async function handleGameStep(matchId, step) {
  await runGameStep(matchId, step);
  await refreshAllViews();
}

async function addEvent(matchId, event) {
  const updated = await submitMatchEvent(matchId, event);
  await refreshAllViews();
  return updated;
}

async function openMatchModal(matchId) {
  try {
    const details = await loadMatchDetails(matchId);
    showMatchDetailsModal(details, {
      onActionAdded: (event) => addEvent(details.id, event),
      onGameStep: handleGameStep,
    });
  } catch (error) {
    showPageError(error.message);
  }
}

export async function initMatches() {
  await loadAndRenderMatches();

  initMatchClickHandler("#matches-panel", openMatchModal);

  calendarInstance = initCalendar("#calendar", {
    initialEvents: toCalendarEvents(),
    onDateClick(info) {
      selectedDate = info.dateStr;
      highlightSelectedDay(selectedDate);
      renderDashboardPanel();
    },
    onEventClick(event) {
      openMatchModal(event.extendedProps.matchId);
    },
  });
  highlightSelectedDay(selectedDate);

  const dashboardTab = document.getElementById("tab-dashboard");
  if (dashboardTab) {
    dashboardTab.addEventListener("shown.bs.tab", () => {
      calendarInstance?.updateSize();
    });
  }
}

// Klikovi na igrace/sluzbena lica u tabovima "Scheduled" i "Past".
// Slusamo SAMO na ta dva kontejnera (postoje u HTML-u od starta) — ne na
// celom document-u, jer bi inace hvatali i klikove u modalu sa dashboard-a,
// pa bi se otvarale dve forme jedna preko druge.
const MATCH_TAB_ROOTS = [".scheduled-matches-root", ".past-matches-root"];

// Ista forma kao u modalu. Da li mec sme da se menja odlucuje server (canEdit).
async function handleMemberClick(matchId, memberId) {
  if (!matches.find((m) => m.id === matchId)?.canEdit) return;
  try {
    const details = await loadMatchDetails(matchId); // najsvezije: ko je sada na terenu
    openMatchActionForm(details, memberId, (event) => addEvent(matchId, event));
  } catch (error) {
    showPageError(error.message);
  }
}

export function initMatchTabActions(rootSelectors = MATCH_TAB_ROOTS) {
  rootSelectors.forEach((selector) => {
    const root = document.querySelector(selector);
    if (!root) return;
    root.addEventListener("click", (e) => {
      const item = e.target.closest("[data-member-id]");
      const matchId = item?.closest(".match-info")?.dataset.matchId;
      if (item && matchId) handleMemberClick(Number(matchId), Number(item.dataset.memberId));
    });
  });
}
