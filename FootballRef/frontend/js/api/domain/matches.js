import { loadTable, saveTable } from "./storage.js";

// Mecevi. Status: SCHEDULED (zakazan) -> LIVE (u toku) -> PLAYED (odigran i zakljucan).
// Liga 1 ima 3 tima, pa u svakom kolu igra jedan mec (treci tim je slobodan).
const seed = [
  // ---------------- ZAKAZANI ----------------
  {
    id: 1,
    leagueId: 1,
    homeTeamId: 1,
    awayTeamId: 2,
    date: "2026-11-01",
    time: "15:00",
    location: "Cair",
    round: 12,
    officials: [
      { userId: 2, role: "REFEREE" },
      { userId: 5, role: "ASSISTANT_1" },
      { userId: 1, role: "DELEGATE" },
    ],
    status: "SCHEDULED",
    mupDocument: null,
  },
  {
    id: 2,
    leagueId: 1,
    homeTeamId: 3,
    awayTeamId: 1,
    date: "2026-11-08",
    time: "16:00",
    location: "Pirot",
    round: 13,
    officials: [
      { userId: 2, role: "REFEREE" },
      { userId: 5, role: "ASSISTANT_1" },
      { userId: 1, role: "DELEGATE" },
    ],
    status: "SCHEDULED",
    mupDocument: null,
  },
  {
    id: 3,
    leagueId: 1,
    homeTeamId: 2,
    awayTeamId: 3,
    date: "2026-11-15",
    time: "12:00",
    location: "Leskovac",
    round: 14,
    officials: [
      { userId: 2, role: "REFEREE" },
      { userId: 1, role: "DELEGATE" },
    ],
    status: "SCHEDULED",
    mupDocument: null,
  },

  // ---------------- ODIGRANI ----------------
  {
    id: 4,
    leagueId: 1,
    homeTeamId: 1,
    awayTeamId: 2,
    date: "2026-10-04",
    time: "15:00",
    location: "Cair",
    round: 9,
    officials: [
      { userId: 2, role: "REFEREE" },
      { userId: 5, role: "ASSISTANT_1" },
      { userId: 1, role: "DELEGATE" },
    ],
    status: "PLAYED",
    mupDocument: null,
  },
  {
    id: 5,
    leagueId: 1,
    homeTeamId: 3,
    awayTeamId: 1,
    date: "2026-10-11",
    time: "16:00",
    location: "Pirot",
    round: 10,
    officials: [
      { userId: 2, role: "REFEREE" },
      { userId: 5, role: "ASSISTANT_1" },
      { userId: 1, role: "DELEGATE" },
    ],
    status: "PLAYED",
    mupDocument: null,
  },
  {
    id: 6,
    leagueId: 1,
    homeTeamId: 2,
    awayTeamId: 3,
    date: "2026-10-18",
    time: "12:00",
    location: "Leskovac",
    round: 11,
    officials: [
      { userId: 2, role: "REFEREE" },
      { userId: 1, role: "DELEGATE" },
    ],
    status: "PLAYED",
    mupDocument: null,
  },
];

export const matches = loadTable("matches", seed);

let nextId = Math.max(0, ...matches.map((m) => m.id)) + 1;

export function addMatch(match) {
  const newMatch = { id: nextId++, ...match };
  matches.push(newMatch);
  saveTable("matches", matches);
  return newMatch;
}

export function updateMatchStatus(id, status) {
  const match = matches.find((m) => m.id === id);
  if (!match) return null;
  match.status = status;
  saveTable("matches", matches);
  return match;
}
