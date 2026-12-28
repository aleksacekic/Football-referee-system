import {
  initCalendar,
  toCalendarEvent,
  renderMatchesOnDashboard,
  renderPastMatches,
  renderScheduledMatches,
  initMatchClickHandler,
} from "../views/matches-view.js";
import { showPageError, hidePageError } from "../views/common-view.js";
import { showMatchDetailsModal } from "../views/match-details-view.js";
import { openMemberActions } from "../views/member-actions-view.js";
import {
  loadMatches,
  loadMatchDetails,
  submitMatchEvent,
  updateMatchEvent,
  deleteMatchEvent,
  runGameStep,
} from "../models/matches-model.js";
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

function renderDashboardPanel() {
  renderMatchesOnDashboard(
    matches.filter((m) => m.date === selectedDate),
    selectedDate,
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
    calendarInstance.addEventSource(matches.map(toCalendarEvent));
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

// Upis, izmena i brisanje akcija jednog meca; svaka vraca osvezen mec.
function getEventActions(matchId) {
  const thenRefresh = (request) => async (...args) => {
    const updated = await request(matchId, ...args);
    await refreshAllViews();
    return updated;
  };
  return {
    onAdd: thenRefresh(submitMatchEvent),
    onEdit: thenRefresh(updateMatchEvent),
    onDelete: thenRefresh(deleteMatchEvent),
  };
}

async function openMatchModal(matchId) {
  try {
    const details = await loadMatchDetails(matchId);
    showMatchDetailsModal(details, {
      eventActions: getEventActions(details.id),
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
    initialEvents: matches.map(toCalendarEvent),
    onDateClick(info) {
      selectedDate = info.dateStr;
      highlightSelectedDay(selectedDate);
      renderDashboardPanel();
    },
    onMatchClick: openMatchModal,
    // i posle promene meseca, jer kalendar tada crta nove kucice
    onMonthChange: () => highlightSelectedDay(selectedDate),
  });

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

// Isti prozor kao iz modala. Da li mec sme da se menja odlucuje server (canEdit).
async function handleMemberClick(matchId, memberId) {
  if (!matches.find((m) => m.id === matchId)?.canEdit) return;
  try {
    const details = await loadMatchDetails(matchId); // najsvezije: ko je sada na terenu
    openMemberActions(details, memberId, getEventActions(matchId));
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
      const matchId = item?.closest(".match-details")?.dataset.matchId;
      if (item && matchId) handleMemberClick(Number(matchId), Number(item.dataset.memberId));
    });
  });
}
