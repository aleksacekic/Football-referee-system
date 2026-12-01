import { renderLeagues, showTeamModal } from "../views/leagues-view.js";
import { showPageError } from "../views/common-view.js";
import { loadLeagues, loadRecentMatchesForTeam } from "../models/leagues-model.js";

async function handleTeamClick(team) {
  try {
    showTeamModal(team, await loadRecentMatchesForTeam(team.teamId));
  } catch (error) {
    showPageError(error.message);
  }
}

export async function initLeagues() {
  const leagues = await loadLeagues();
  renderLeagues(leagues, { onTeamClick: handleTeamClick });
}

// Poziva se kad se promeni neki mec (npr. zakljucan kao PLAYED) — tabela se racuna ponovo.
export const refreshLeagues = initLeagues;
