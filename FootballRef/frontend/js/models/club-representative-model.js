import { matches, addMatch } from "../api/domain/matches.js";
import { teams } from "../api/domain/teams.js";
import { leagues } from "../api/domain/leagues.js";
import { buildLeagueStandings } from "../api/views/build-league-standings.js";
import { getRecentMatchesForTeam } from "../api/views/get-recent-matches-for-team.js";
import { getScheduledMatchesForTeam } from "../api/views/get-scheduled-matches-for-team.js";
import { users } from "../api/domain/users.js";
import { getCurrentUser } from "../services/auth-service.js";

const involves = (match, teamId) => match.homeTeamId === teamId || match.awayTeamId === teamId;

// Sve sto treba stranici kluba. null = nalog nije povezan ni sa jednim timom.
export function loadClubDashboard() {
  const account = users.find((u) => u.id === getCurrentUser().id);
  const team = teams.find((t) => t.id === account?.teamId);
  if (!team) return null;

  return {
    team,
    league: leagues.find((l) => l.id === team.leagueId),
    opponents: teams.filter((t) => t.leagueId === team.leagueId && t.id !== team.id),
    recentMatches: getRecentMatchesForTeam(team.id),
    scheduledMatches: getScheduledMatchesForTeam(team.id),
    standings: buildLeagueStandings().find((l) => l.leagueId === team.leagueId),
  };
}

// Sledece kolo: prvo posle poslednjeg kola u kom ima mec bilo koji od dva tima.
export function getNextRound(homeTeamId, awayTeamId) {
  const rounds = matches
    .filter((m) => involves(m, homeTeamId) || involves(m, awayTeamId))
    .map((m) => m.round);
  return Math.max(0, ...rounds) + 1;
}

function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function validateMatch(team, data, file) {
  const errors = {};

  const opponent = teams.find((t) => t.id === Number(data.awayTeam));
  if (!opponent || opponent.id === team.id || opponent.leagueId !== team.leagueId) {
    errors.awayTeam = "Choose an opponent.";
  }

  if (!data.matchDate) {
    errors.matchDate = "Date is required.";
  } else if (data.matchDate < todayIso()) {
    errors.matchDate = "Date must not be in the past.";
  } else {
    const sameDay = matches.filter((m) => m.date === data.matchDate);
    if (sameDay.some((m) => involves(m, team.id))) {
      errors.matchDate = "Your team already has a match on this date.";
    } else if (opponent && sameDay.some((m) => involves(m, opponent.id))) {
      errors.matchDate = "The opponent already has a match on this date.";
    }
  }

  if (!data.matchTime) errors.matchTime = "Time is required.";
  if (!data.location) errors.location = "Location is required.";
  if (file && file.type !== "application/pdf") errors.mupPdf = "The document must be a PDF.";

  return errors;
}

// Pravi mec u kom je klub domacin. Vraca { match, errors }.
// Sudije jos nisu dodeljene (officials: []) — to ce raditi administrator.
export function createMatch(data, file) {
  const { team } = loadClubDashboard();
  const errors = validateMatch(team, data, file);
  if (Object.keys(errors).length > 0) return { match: null, errors };

  const awayTeamId = Number(data.awayTeam);
  const match = addMatch({
    leagueId: team.leagueId,
    homeTeamId: team.id,
    awayTeamId,
    date: data.matchDate,
    time: data.matchTime,
    location: data.location,
    round: getNextRound(team.id, awayTeamId),
    officials: [],
    status: "SCHEDULED",
    // za sada samo ime fajla — sam PDF moze da se sacuva tek na serveru
    mupDocument: file?.name ?? null,
  });
  return { match, errors };
}

export function loadRecentMatches(teamId) {
  return getRecentMatchesForTeam(teamId);
}
