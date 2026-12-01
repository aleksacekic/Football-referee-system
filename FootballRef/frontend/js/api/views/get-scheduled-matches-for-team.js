import { matches } from "../domain/matches.js";
import { teams } from "../domain/teams.js";

// Zakazani mecevi tima i mecevi u toku, po datumu i vremenu.
export function getScheduledMatchesForTeam(teamId) {
  return matches
    .filter(
      (m) => m.status !== "PLAYED" && (m.homeTeamId === teamId || m.awayTeamId === teamId)
    )
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))
    .map((m) => {
      const isHome = m.homeTeamId === teamId;
      const opponent = teams.find((t) => t.id === (isHome ? m.awayTeamId : m.homeTeamId));
      return {
        matchId: m.id,
        date: m.date,
        time: m.time,
        round: m.round,
        location: m.location,
        opponent: opponent?.name ?? "Unknown team",
        venue: isHome ? "H" : "A",
      };
    });
}
