import { loadAssessment, saveAssessment } from "../models/assessment-model.js";
import {
  loadMatchDetails,
  submitMatchEvent,
  updateMatchEvent,
  deleteMatchEvent,
  runGameStep,
  saveMileage,
} from "../models/matches-model.js";
import { getHomePage } from "../services/auth-service.js";
import { hidePageError, showPageError } from "../views/common-view.js";
import { renderMatchError, renderMatchPage } from "../views/match-details-view.js";
import { openMemberActions } from "../views/member-actions-view.js";

// Stranica meca: /match.html?id=2#officials (posle # je otvoren tab).
const matchId = Number(new URLSearchParams(location.search).get("id"));

let match = null; // poslednje stanje sa servera

// Posle svake promene se stranica crta ponovo, a otvoren tab ostaje.
function show(freshMatch) {
  match = freshMatch;
  renderMatchPage(match, { activeTab: location.hash.slice(1), ...callbacks });
  hidePageError();
  return match;
}

// Greske prikazuje sama: promena je tada mozda vec upisana, pa ne sme da izgleda kao da nije uspela.
async function refresh() {
  try {
    show(await loadMatchDetails(matchId));
    return true;
  } catch (error) {
    showPageError(error.message);
    return false;
  }
}

// Zahtevi koji vracaju osvezen mec; gresku prikazuje onaj ko ih je pozvao, tu gde je korisnik kliknuo.
const thenShow = (request) => async (...args) => show(await request(matchId, ...args));

const eventActions = {
  onAdd: thenShow(submitMatchEvent),
  onEdit: thenShow(updateMatchEvent),
  onDelete: thenShow(deleteMatchEvent),
};

// Vidi renderMatchPage.
const callbacks = {
  onTabChange: (tab) => history.replaceState(null, "", `#${tab}`), // bez novog koraka za Back
  onGameStep: thenShow(runGameStep),
  onSaveMileage: thenShow(saveMileage),
  onLoadAssessment: (userId) => loadAssessment(matchId, userId),
  async onSaveAssessment(userId, assessment, submit) {
    await saveAssessment(matchId, userId, assessment, submit);
    await refresh(); // ocena stoji i uz ime sudije
  },
  // Prvo najsvezije stanje: mozda je neko drugi u medjuvremenu upisao izmenu ili zakljucao mec.
  async onMemberClick(memberId) {
    if ((await refresh()) && match.canEdit) openMemberActions(match, memberId, eventActions);
  },
};

function initBackLink() {
  const link = document.getElementById("backLink");
  link.href = getHomePage();
  // Ko je dosao sa pocetne vraca se tacno gde je bio: isti tab i isti dan u kalendaru.
  const cameFromHome = document.referrer.startsWith(location.origin + getHomePage());
  link.addEventListener("click", (e) => {
    if (!cameFromHome || history.length === 1) return; // npr. mec otvoren u novom tabu
    e.preventDefault();
    history.back();
  });
}

export async function initMatch() {
  initBackLink();
  try {
    show(await loadMatchDetails(matchId));
  } catch (error) {
    renderMatchError(
      error.status === 404 ? "This match does not exist, or you are not one of its officials." : error.message
    );
    return;
  }

  // Dugmad Back i Forward umeju da prikazu zapamcenu stranicu, sa starim podacima.
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) refresh();
  });
}
