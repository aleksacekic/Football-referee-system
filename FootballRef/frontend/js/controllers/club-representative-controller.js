import { loadClubDashboard, createMatch, getNextRound } from "../models/club-representative-model.js";
import { loadRecentMatchesForTeam } from "../models/leagues-model.js";
import {
  renderClubData,
  renderClubForm,
  renderNoTeam,
  renderRound,
} from "../views/club-representative-view.js";
import { readTeamRow, showTeamModal } from "../views/leagues-view.js";
import { readForm, showFormErrors, showFormMessage } from "../views/form-view.js";

export function initClubRepresentative() {
  const club = loadClubDashboard();
  if (!club) {
    renderNoTeam();
    return;
  }

  const form = document.getElementById("createMatchForm");
  const refreshRound = () =>
    renderRound(getNextRound(club.team.id, Number(form.elements.awayTeam.value)));

  renderClubForm(club);
  renderClubData(club);
  refreshRound();

  form.elements.awayTeam.addEventListener("change", refreshRound);
  form.addEventListener("input", () => showFormMessage(form, ""));

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const { match, errors } = createMatch(readForm(form), form.elements.mupPdf.files[0] ?? null);
    showFormErrors(form, errors);
    if (!match) {
      showFormMessage(form, "");
      return;
    }

    ["matchDate", "matchTime", "location", "mupPdf"].forEach((name) => {
      form.elements[name].value = "";
    });
    renderClubData(loadClubDashboard());
    refreshRound();
    showFormMessage(form, "Match created. Referees will be assigned later.");
  });

  // Klik na tim u tabeli — isti modal kao u tabu Leagues
  document.getElementById("leagueTable").addEventListener("click", (e) => {
    const row = e.target.closest(".team-table");
    if (!row) return;
    const team = readTeamRow(row);
    showTeamModal(team, loadRecentMatchesForTeam(team.teamId));
  });
}
