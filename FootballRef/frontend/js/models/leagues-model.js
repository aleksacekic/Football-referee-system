import { buildLeagueStandings } from "../api/views/build-league-standings.js";
import { getRecentMatchesForTeam } from "../api/views/get-recent-matches-for-team.js";

export async function loadLeagues() {
  return buildLeagueStandings();
}

export function loadRecentMatchesForTeam(teamId) {
  return getRecentMatchesForTeam(teamId);
}
