import { getMatchesForReferee } from "../api/views/get-matches-for-referee.js";
import { getMatchDetailsById } from "../api/views/build-match-details.js";
import { addMatchEvent } from "../api/domain/match-events.js";
import { updateMatchStatus } from "../api/domain/matches.js";
import {
  getTimesForMatch,
  startMatchPhase,
  endMatchPhase,
} from "../api/domain/match-times.js";

const HALF_LENGTH_MINUTES = 45;

export async function loadMatches(refereeUserId) {
  return getMatchesForReferee(refereeUserId);
}

export async function loadMatchesForDate(refereeUserId, date) {
  return getMatchesForReferee(refereeUserId, date);
}

export function loadMatchDetails(matchId) {
  return getMatchDetailsById(matchId);
}

export function submitMatchEvent(eventPayload) {
  addMatchEvent(eventPayload);
  return getMatchDetailsById(eventPayload.matchId);
}

// ---------------------------------------------------------------------------
// Tok meca (dugme START GAME / END 1st HALF / ... / LOCK AS PLAYED)
// ---------------------------------------------------------------------------

function nowHHMM() {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
}

function minutesBetween(startHHMM, endHHMM) {
  const toMinutes = (t) => {
    const [h, m] = t.split(":").map(Number);
    return h * 60 + m;
  };
  const diff = toMinutes(endHHMM) - toMinutes(startHHMM);
  return diff >= 0 ? diff : diff + 24 * 60; // preko ponoci
}

// Zatvara poluvreme: golovi U TOM poluvremenu = trenutni rezultat (iz dogadjaja)
// minus golovi iz ranije zavrsenih poluvremena.
function finishPhase(matchId, phase, details) {
  const [liveHome, liveAway] = details.teams.score.split(":").map(Number);
  const earlier = getTimesForMatch(matchId).filter((t) => t.phase !== phase && t.end);
  const earlierHome = earlier.reduce((sum, t) => sum + t.homeGoals, 0);
  const earlierAway = earlier.reduce((sum, t) => sum + t.awayGoals, 0);

  const time = getTimesForMatch(matchId).find((t) => t.phase === phase);
  const end = nowHHMM();

  endMatchPhase(matchId, phase, {
    end,
    extraMinutes: Math.max(0, minutesBetween(time.start, end) - HALF_LENGTH_MINUTES),
    homeGoals: liveHome - earlierHome,
    awayGoals: liveAway - earlierAway,
  });
}

// Izvrsava sledeci korak (details.nextGameStep) i vraca osvezene detalje meca.
export function advanceGameStep(matchId) {
  const id = Number(matchId);
  const details = getMatchDetailsById(id);
  if (!details) return null;

  switch (details.nextGameStep) {
    case "START_FIRST_HALF":
      startMatchPhase(id, "FIRST_HALF", nowHHMM());
      updateMatchStatus(id, "LIVE");
      break;
    case "END_FIRST_HALF":
      finishPhase(id, "FIRST_HALF", details);
      break;
    case "START_SECOND_HALF":
      startMatchPhase(id, "SECOND_HALF", nowHHMM());
      break;
    case "END_GAME":
      finishPhase(id, "SECOND_HALF", details);
      break;
    case "LOCK":
      updateMatchStatus(id, "PLAYED");
      break;
    default:
      return details; // mec je vec zakljucan
  }

  return getMatchDetailsById(id);
}
