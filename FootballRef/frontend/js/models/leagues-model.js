import { apiFetch } from "../api/api-client.js";
import { toLocalDateTime } from "./dates.js";

export async function loadLeagues() {
  const competitions = await apiFetch("/standings");
  return competitions.map((c) => ({
    leagueId: c.competitionId,
    leagueName: c.name,
    standings: c.standings.map((s) => {
      const diff = s.goalsFor - s.goalsAgainst;
      return {
        pos: s.position,
        teamId: s.teamId,
        teamName: s.teamName,
        short: s.shortName,
        logo: s.logo,
        played: s.played,
        w: s.won,
        d: s.drawn,
        l: s.lost,
        g: `${s.goalsFor}:${s.goalsAgainst}`,
        gd: `${diff >= 0 ? "+" : ""}${diff}`,
        points: s.points,
      };
    }),
  }));
}

// Poslednji odigrani mecevi tima, iz ugla tog tima.
export async function loadRecentMatchesForTeam(teamId) {
  const matches = await apiFetch(`/teams/${teamId}/recent-matches`);
  return matches.map((m) => ({
    matchId: m.matchId,
    date: toLocalDateTime(m.kickoffAt).date,
    opponent: m.opponent,
    venue: m.isHome ? "H" : "A",
    score: `${m.goalsFor}:${m.goalsAgainst}`,
    outcome: m.goalsFor > m.goalsAgainst ? "W" : m.goalsFor < m.goalsAgainst ? "L" : "D",
  }));
}
