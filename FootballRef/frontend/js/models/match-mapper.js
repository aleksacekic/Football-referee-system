import { formatMark } from "./assessment-model.js";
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

export const OFFICIAL_ROLE_LABELS = {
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
  SECOND_YELLOW: "Second yellow card",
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

// Vrsta dogadjaja za prikaz, iz ugla jednog clana tima: izmena je za jednog ulazak (SUB_IN),
// za drugog izlazak (SUB_OUT), a drugi zuti ima svoju ikonicu jer znaci iskljucenje.
function getDisplayType(event, comesOn) {
  if (event.type === "SUBSTITUTION") return comesOn ? "SUB_IN" : "SUB_OUT";
  return event.secondYellow ? "SECOND_YELLOW" : event.type;
}

// Dogadjaji jednog clana tima.
function getMemberEvents(memberId, events, nameOf) {
  return events
    .filter((e) => e.memberId === memberId || e.relatedMemberId === memberId)
    .map((e) => {
      const comesOn = e.memberId === memberId;
      const type = getDisplayType(e, comesOn);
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

// Tok meca: dogadjaji oba tima redom, kako ih je server poredjao.
function toTimeline({ home, away, events }) {
  const members = new Map([...home.lineup, ...away.lineup].map((m) => [m.memberId, m]));
  return events.map((e) => {
    const type = e.secondYellow ? "SECOND_YELLOW" : e.type;
    const { name, shirtNumber, staffRole } = members.get(e.memberId);
    return {
      phase: e.phase,
      // autogol stoji na strani tima kome se racuna
      side: (e.teamId === home.teamId) !== (e.type === "OWN_GOAL") ? "home" : "away",
      type,
      label: EVENT_LABELS[type],
      when: e.minute === null ? "" : formatWhen(e),
      memberId: e.memberId, // kod izmene: ko ulazi
      name,
      number: shirtNumber,
      role: STAFF_ROLE_LABELS[staffRole],
      swappedWith: members.get(e.relatedMemberId)?.name,
      reason: e.reason, // napomena uz karton je duza, pa stoji samo kod igraca
      score: e.scoreAfter && formatScore(e.scoreAfter),
    };
  });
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

const moneyFormat = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 2 });

// 4500 -> "4,500 RSD"
export const formatMoney = (amount) => `${moneyFormat.format(amount)} RSD`;

function toOfficial(official) {
  const { userId, name, phone, mileage, canEditMileage, assessment, canAssess } = official;
  return {
    userId,
    role: OFFICIAL_ROLE_LABELS[official.role],
    name,
    phone,
    canEditMileage, // samo kod prijavljenog korisnika, na odigranom mecu
    mileage: mileage && {
      kilometers: mileage.kilometers,
      rate: formatMoney(mileage.ratePerKm),
      amount: formatMoney(mileage.amount),
    },
    canAssess, // samo delegat, dok ocenu ne posalje
    assessment: assessment && { mark: formatMark(assessment.mark), submitted: assessment.submitted },
  };
}

// Rec "Stadion" je potrebna: za "Čair, Niš" Google Maps otvara naselje, a ne stadion.
const toMapUrl = (venue) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`Stadion ${venue}`)}`;

export function toMatchDetails(match) {
  const { date, time } = toLocalDateTime(match.kickoffAt);
  return {
    id: match.id,
    status: match.status,
    date,
    time,
    competition: match.competition,
    stadium: match.venue,
    pageUrl: `/match.html?id=${match.id}`,
    mapUrl: toMapUrl(match.venue),
    calendarUrl: `/api/matches/${match.id}/calendar.ics`,
    round: match.round,
    teams: {
      home: toTeam(match.home, match.score.home),
      away: toTeam(match.away, match.score.away),
      score: formatScore(match.score),
    },
    officials: match.officials.map(toOfficial),
    refereeNote: match.refereeNote,
    reportUrl: `/api/matches/${match.id}/report.pdf`, // postoji tek kad je mec zakljucan
    matchTimes: match.phases.map(toPhase),
    halfLength: match.halfLength,
    runningHalf: match.phases.find((p) => p.endedAt === null) ?? null, // za sat uzivo
    nextGameStep: match.nextStep,
    canEdit: match.canEdit,
    canRunNextStep: match.canRunNextStep,
    players: {
      home: toSide(match.home, match.events),
      away: toSide(match.away, match.events),
    },
    timeline: toTimeline(match),
  };
}
