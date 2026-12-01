import { toLocalDateTime } from "./dates.js";

// Pretvara mec sa servera (MatchResponse) u oblik koji koriste view fajlovi.
// Pravila (rezultat, stanje igraca, sledeci korak, dozvole) racuna server.

const STAFF_ROLE_LABELS = {
  HEAD_COACH: "Head coach",
  ASSISTANT_COACH: "Assistant coach",
  GOALKEEPER_COACH: "Goalkeeper coach",
  PHYSIO: "Physiotherapist",
  DOCTOR: "Doctor",
  TEAM_MANAGER: "Team manager",
};

const OFFICIAL_ROLE_LABELS = {
  REFEREE: "Referee",
  ASSISTANT_1: "1st assistant referee",
  ASSISTANT_2: "2nd assistant referee",
  FOURTH_OFFICIAL: "4th official",
  DELEGATE: "Delegate",
  VAR: "VAR",
  AVAR: "AVAR",
};

const EVENT_LABELS = {
  GOAL: "Goal",
  OWN_GOAL: "Own goal",
  PENALTY: "Penalty scored",
  MISSED_PENALTY: "Missed penalty",
  YELLOW_CARD: "Yellow card",
  RED_CARD: "Red card",
};

const OUTSIDE_PLAY_LABELS = {
  BEFORE_MATCH: "before match",
  AFTER_MATCH: "after match",
};

function formatWhen(event) {
  if (event.minute === null) return OUTSIDE_PLAY_LABELS[event.phase];
  return `${event.minute}${event.addedMinute ? `+${event.addedMinute}` : ""}'`;
}

// Tekst akcija jednog clana tima, npr. "Goal (23'), Yellow card (45+2') — Misconduct".
function getMemberAction(memberId, events) {
  return events
    .filter((e) => e.memberId === memberId || e.relatedMemberId === memberId)
    .map((e) => {
      const label =
        e.type === "SUBSTITUTION"
          ? `Substitution ${e.memberId === memberId ? "in" : "out"}`
          : EVENT_LABELS[e.type];
      const reason = e.reason ? ` — ${e.reason}` : "";
      const note = e.note ? ` (${e.note})` : "";
      return `${label} (${formatWhen(e)})${reason}${note}`;
    })
    .join(", ");
}

function toSide(team, events) {
  const members = team.lineup.map((m) => ({
    id: m.memberId,
    num: m.shirtNumber ?? "",
    name: m.name,
    action: getMemberAction(m.memberId, events),
    state: m.state,
    lineupRole: m.role,
    role: STAFF_ROLE_LABELS[m.staffRole],
  }));
  return {
    starting: members.filter((m) => m.lineupRole === "STARTER"),
    substitutes: members.filter((m) => m.lineupRole === "SUBSTITUTE"),
    officials: members.filter((m) => m.lineupRole === "STAFF"),
  };
}

const formatScore = (score) => `${score.home}:${score.away}`;

function toPhase(phase) {
  const ended = phase.endedAt !== null;
  return {
    phase: phase.phase,
    start: toLocalDateTime(phase.startedAt).time,
    end: ended ? toLocalDateTime(phase.endedAt).time : "",
    extra: ended ? phase.addedMinutes : "",
    result: ended ? formatScore(phase.score) : "",
  };
}

export function toMatchDetails(match) {
  const { date, time } = toLocalDateTime(match.kickoffAt);
  return {
    id: match.id,
    status: match.status,
    date,
    time,
    datetime: `${date} ${time}`,
    competition: match.competition,
    stadium: match.venue,
    round: match.round,
    teams: {
      home: { name: match.home.name, logo: match.home.logo },
      away: { name: match.away.name, logo: match.away.logo },
      score: formatScore(match.score),
    },
    officials: match.officials.map((o) => `${OFFICIAL_ROLE_LABELS[o.role]}: ${o.name}`),
    matchTimes: match.phases.map(toPhase),
    nextGameStep: match.nextStep,
    canEdit: match.canEdit,
    canRunNextStep: match.canRunNextStep,
    players: {
      home: toSide(match.home, match.events),
      away: toSide(match.away, match.events),
    },
  };
}
