import {
  initCalendar,
  toCalendarEvent,
  toUnavailableEvent,
  renderNextMatch,
  renderMatchesOnDashboard,
  renderPastMatches,
  renderScheduledMatches,
  initMatchClickHandler,
} from "../views/matches-view.js";
import { showPageError, hidePageError } from "../views/common-view.js";
import { showMatchDetailsModal } from "../views/match-details-view.js";
import { openMemberActions } from "../views/member-actions-view.js";
import { renderStatistics } from "../views/statistics-view.js";
import {
  loadMatches,
  loadMatchDetails,
  submitMatchEvent,
  updateMatchEvent,
  deleteMatchEvent,
  runGameStep,
  saveMileage,
} from "../models/matches-model.js";
import { loadAssessment, saveAssessment } from "../models/assessment-model.js";
import { loadStatistics } from "../models/statistics-model.js";
import { loadProfile } from "../models/user-model.js";
import { getCurrentUser } from "../services/auth-service.js";
import { todayIso } from "../models/dates.js";
import { refreshLeagues } from "./leagues-controller.js";

let calendarInstance = null;
let selectedDate = todayIso(); // dan izabran u kalendaru (panel desno)
let matches = []; // poslednje ucitani mecevi
let unavailabilities = []; // periodi neaktivnosti; menjaju se samo na stranici profila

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
    unavailabilities.find((u) => u.dateFrom <= selectedDate && selectedDate <= u.dateTo),
    "#matches-panel"
  );
}

const getCalendarEvents = () => [...matches.map(toCalendarEvent), ...unavailabilities.map(toUnavailableEvent)];

async function loadAndRenderMatches() {
  const [loadedMatches, statistics] = await Promise.all([loadMatches(), loadStatistics()]);
  matches = loadedMatches;
  renderStatistics(statistics, { showAll: getCurrentUser().role === "ADMIN" });
  renderPastMatches(matches, detailsCallbacks);
  renderScheduledMatches(matches, detailsCallbacks);
  renderDashboardPanel();
  // Mecevi stizu poredjani po vremenu, pa je prvi neodigran od danas ujedno i sledeci.
  renderNextMatch(matches.find((m) => m.status !== "PLAYED" && m.date >= todayIso()), "#next-match");

  if (calendarInstance) {
    calendarInstance.removeAllEvents();
    calendarInstance.addEventSource(getCalendarEvents());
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
async function handleGameStep(matchId, step, note) {
  await runGameStep(matchId, step, note);
  await refreshAllViews();
}

async function handleSaveMileage(matchId, kilometers) {
  const updated = await saveMileage(matchId, kilometers);
  await refreshAllViews(); // i zbir u statistici sezone
  return updated;
}

// Nacrt ili slanje ocene. Vraca osvezen mec, jer ocena stoji i uz ime sudije.
async function handleSaveAssessment(matchId, userId, assessment, submit) {
  await saveAssessment(matchId, userId, assessment, submit);
  await refreshAllViews();
  return matches.find((m) => m.id === matchId);
}

// Sta detalji meca mogu da traze, i u modalu i u tabovima; vidi createMatchDetails.
const detailsCallbacks = {
  onGameStep: handleGameStep,
  onSaveMileage: handleSaveMileage,
  onLoadAssessment: loadAssessment,
  onSaveAssessment: handleSaveAssessment,
};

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
    showMatchDetailsModal(details, getEventActions(details.id), detailsCallbacks);
  } catch (error) {
    showPageError(error.message);
  }
}

export async function initMatches() {
  unavailabilities = (await loadProfile()).unavailabilities;
  await loadAndRenderMatches();

  initMatchClickHandler("#next-match", openMatchModal);
  initMatchClickHandler("#matches-panel", openMatchModal);

  calendarInstance = initCalendar("#calendar", {
    initialEvents: getCalendarEvents(),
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
