import { apiFetch } from "../api/api-client.js";
import { toMatchDetails } from "./match-mapper.js";

// Mecevi na kojima je prijavljeni korisnik sluzbeno lice (admin: svi).
export async function loadMatches() {
  return (await apiFetch("/matches")).map(toMatchDetails);
}

export async function loadMatchDetails(matchId) {
  return toMatchDetails(await apiFetch(`/matches/${matchId}`));
}

// Upis, izmena i brisanje dogadjaja i korak meca vracaju osvezen mec; bacaju ApiError ako server odbije.
export async function submitMatchEvent(matchId, event) {
  return toMatchDetails(await apiFetch(`/matches/${matchId}/events`, { method: "POST", body: event }));
}

export async function updateMatchEvent(matchId, eventId, event) {
  return toMatchDetails(await apiFetch(`/matches/${matchId}/events/${eventId}`, { method: "PUT", body: event }));
}

export async function deleteMatchEvent(matchId, eventId) {
  return toMatchDetails(await apiFetch(`/matches/${matchId}/events/${eventId}`, { method: "DELETE" }));
}

// note: napomena za zapisnik, samo uz zakljucavanje
export async function runGameStep(matchId, step, note) {
  return toMatchDetails(await apiFetch(`/matches/${matchId}/steps`, { method: "POST", body: { step, note } }));
}

// Svoji kilometri za odigran mec, tamo i nazad; null brise unos.
export async function saveMileage(matchId, kilometers) {
  return toMatchDetails(await apiFetch(`/matches/${matchId}/mileage`, { method: "PUT", body: { kilometers } }));
}
