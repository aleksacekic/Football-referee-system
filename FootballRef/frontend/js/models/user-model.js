import { ApiError, apiFetch } from "../api/api-client.js";

// Profil prijavljenog korisnika: { email, firstName, lastName, phone, unavailabilities }.
// Validaciju radi server; ApiError.fields nosi poruke po poljima forme.
// Sve izmene osim lozinke vracaju osvezen profil.
export function loadProfile() {
  return apiFetch("/profile");
}

export function saveProfile({ firstName, lastName, phone }) {
  return apiFetch("/profile", { method: "PUT", body: { firstName, lastName, phone } });
}

// Ponovljena lozinka sluzi samo protiv greske u kucanju, pa se ne salje serveru.
export async function changePassword({ currentPassword, newPassword, repeatPassword }) {
  if (newPassword !== repeatPassword) {
    throw new ApiError(400, null, { repeatPassword: "The passwords do not match." });
  }
  await apiFetch("/profile/password", { method: "POST", body: { currentPassword, newPassword } });
}

export function addUnavailability({ dateFrom, dateTo, reason }) {
  return apiFetch("/profile/unavailability", {
    method: "POST",
    body: { dateFrom: dateFrom || null, dateTo: dateTo || null, reason },
  });
}

export function removeUnavailability(id) {
  return apiFetch(`/profile/unavailability/${id}`, { method: "DELETE" });
}
