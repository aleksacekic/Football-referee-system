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

export const EVENT_LABELS = {
  GOAL: "Goal",
  OWN_GOAL: "Own goal",
  PENALTY: "Penalty goal",
  MISSED_PENALTY: "Missed penalty",
  YELLOW_CARD: "Yellow card",
  RED_CARD: "Red card",
  SUBSTITUTION: "Substitution",
  SUB_IN: "Substitution in",
  SUB_OUT: "Substitution out",
};

const OUTSIDE_PLAY_LABELS = {
  BEFORE_MATCH: "before match",
  AFTER_MATCH: "after match",
};

function formatWhen(event) {
  if (event.minute === null) return OUTSIDE_PLAY_LABELS[event.phase];
  return `${event.minute}${event.addedMinute ? `+${event.addedMinute}` : ""}'`;
}

// Dogadjaji jednog clana tima. Izmena je za jednog igraca ulazak (SUB_IN), za drugog izlazak (SUB_OUT).
function getMemberEvents(memberId, events, nameOf) {
  return events
    .filter((e) => e.memberId === memberId || e.relatedMemberId === memberId)
    .map((e) => {
      const comesOn = e.memberId === memberId;
      const type = e.type === "SUBSTITUTION" ? (comesOn ? "SUB_IN" : "SUB_OUT") : e.type;
      return {
        id: e.id,
        raw: e, // za formu za izmenu
        type,
        label: EVENT_LABELS[type],
        when: formatWhen(e),
        detail: [e.reason, e.note].filter(Boolean).join(": "),
        swappedWith: e.relatedMemberId && nameOf(comesOn ? e.relatedMemberId : e.memberId),
      };
    });
}

function toSide(team, events) {
  const nameOf = (id) => team.lineup.find((m) => m.memberId === id)?.name;
  const members = team.lineup.map((m) => ({
    id: m.memberId,
    num: m.shirtNumber ?? "",
    name: m.name,
    captain: m.isCaptain,
    events: getMemberEvents(m.memberId, events, nameOf),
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

const toTeam = (team, goals) => ({ name: team.name, short: team.shortName, logo: team.logo, goals });

const formatScore = (score) => `${score.home}:${score.away}`;

function toPhase(phase) {
  const ended = phase.endedAt !== null;
  return {
    phase: phase.phase,
    start: toLocalDateTime(phase.startedAt).time,
    end: ended ? toLocalDateTime(phase.endedAt).time : "",
    extra: ended ? `+${phase.addedMinutes ?? 0}` : "",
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
    competition: match.competition,
    stadium: match.venue,
    round: match.round,
    teams: {
      home: toTeam(match.home, match.score.home),
      away: toTeam(match.away, match.score.away),
      score: formatScore(match.score),
    },
    officials: match.officials.map((o) => ({ role: OFFICIAL_ROLE_LABELS[o.role], name: o.name })),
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
