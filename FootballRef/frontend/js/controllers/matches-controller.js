import {
  initCalendar,
  toCalendarEvent,
  toUnavailableEvent,
  renderNextMatch,
  renderMatchesOnDashboard,
  renderPastMatches,
  renderScheduledMatches,
} from "../views/matches-view.js";
import { showPageError, hidePageError } from "../views/common-view.js";
import { renderStatistics } from "../views/statistics-view.js";
import { loadMatches } from "../models/matches-model.js";
import { loadStatistics } from "../models/statistics-model.js";
import { loadProfile } from "../models/user-model.js";
import { getCurrentUser } from "../services/auth-service.js";
import { todayIso } from "../models/dates.js";
import { refreshLeagues } from "./leagues-controller.js";

// Izabran dan i mesec u kalendaru: { selectedDate, month }. Stoje uz ovu stranicu u istoriji
// browsera, da ih povratak sa stranice meca zatekne; svako drugo otvaranje pocinje od danas.
const [navigation] = performance.getEntriesByType("navigation");
const calendarState = navigation?.type === "back_forward" ? { ...history.state } : {};

function rememberCalendar(changes) {
  Object.assign(calendarState, changes);
  history.replaceState(calendarState, "");
}

let calendarInstance = null;
let selectedDate = calendarState.selectedDate ?? todayIso(); // panel desno prikazuje njegove meceve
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
  const [loadedMatches, statistics, profile] = await Promise.all([loadMatches(), loadStatistics(), loadProfile()]);
  matches = loadedMatches;
  unavailabilities = profile.unavailabilities;
  renderStatistics(statistics, { showAll: getCurrentUser().role === "ADMIN" });
  renderPastMatches(matches);
  renderScheduledMatches(matches);
  renderDashboardPanel();
  // Mecevi stizu poredjani po vremenu, pa je prvi neodigran od danas ujedno i sledeci.
  renderNextMatch(matches.find((m) => m.status !== "PLAYED" && m.date >= todayIso()), "#next-match");

  if (calendarInstance) {
    calendarInstance.removeAllEvents();
    calendarInstance.addEventSource(getCalendarEvents());
  }
}

async function refreshAllViews() {
  try {
    await Promise.all([loadAndRenderMatches(), refreshLeagues()]);
    hidePageError();
  } catch (error) {
    showPageError(error.message);
  }
}

export async function initMatches() {
  await loadAndRenderMatches();

  calendarInstance = initCalendar("#calendar", {
    initialDate: calendarState.month,
    initialEvents: getCalendarEvents(),
    onDateClick(info) {
      selectedDate = info.dateStr;
      rememberCalendar({ selectedDate });
      highlightSelectedDay(selectedDate);
      renderDashboardPanel();
    },
    // i posle promene meseca, jer kalendar tada crta nove kucice
    onMonthChange(firstDay) {
      rememberCalendar({ month: firstDay });
      highlightSelectedDay(selectedDate);
    },
  });

  const dashboardTab = document.getElementById("tab-dashboard");
  if (dashboardTab) {
    dashboardTab.addEventListener("shown.bs.tab", () => {
      calendarInstance?.updateSize();
    });
  }

  // Povratak sa stranice meca: browser ume da prikaze zapamcenu stranicu, a mec se u medjuvremenu promenio.
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) refreshAllViews();
  });
}
