import { apiFetch } from "../api/api-client.js";
import { toMatchDetails } from "./match-mapper.js";

// Mecevi na kojima je prijavljeni korisnik sluzbeno lice (admin: svi).
export async function loadMatches() {
  return (await apiFetch("/matches")).map(toMatchDetails);
}

export async function loadMatchDetails(matchId) {
  return toMatchDetails(await apiFetch(`/matches/${matchId}`));
}

// Upis dogadjaja i korak meca vracaju osvezen mec; bacaju ApiError ako server odbije.
export async function submitMatchEvent(matchId, event) {
  return toMatchDetails(await apiFetch(`/matches/${matchId}/events`, { method: "POST", body: event }));
}

export async function runGameStep(matchId, step) {
  return toMatchDetails(await apiFetch(`/matches/${matchId}/steps`, { method: "POST", body: { step } }));
}
