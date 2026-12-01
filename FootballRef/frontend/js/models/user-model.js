import { users, updateUser } from "../api/domain/users.js";
import { getCurrentUser } from "../services/auth-service.js";

// Profil trenutno ulogovanog korisnika (ime, email, slika...).
export function loadCurrentUserProfile() {
  const { userId } = getCurrentUser();
  return users.find((u) => u.id === userId) ?? null;
}

// Vraca { polje: poruka } za neispravna polja; prazan objekat = sve je u redu.
function validateProfile(profile, data) {
  const errors = {};
  if (!data.firstName) errors.firstName = "First name is required.";
  if (!data.lastName) errors.lastName = "Last name is required.";

  if (!data.email) {
    errors.email = "Email is required.";
  } else if (!/^\S+@\S+\.\S+$/.test(data.email)) {
    errors.email = "Enter a valid email address.";
  } else if (
    users.some((u) => u.id !== profile.id && u.email.toLowerCase() === data.email.toLowerCase())
  ) {
    errors.email = "Another account already uses this email.";
  }

  // Neaktivnost: ili oba datuma ili nijedan (ISO datumi se porede kao tekst).
  const { inactivityFrom: from, inactivityTo: to, inactivityReason: reason } = data;
  if (from && !to) errors.inactivityTo = "Enter the end date.";
  if (!from && (to || reason)) errors.inactivityFrom = "Enter the start date.";
  if (from && to && to < from) errors.inactivityTo = "End date must not be before the start date.";

  return errors;
}

// Cuva profil. Vraca { profile, errors } — ako ima gresaka, nista nije sacuvano.
export function saveCurrentUserProfile(data) {
  const profile = loadCurrentUserProfile();
  const errors = validateProfile(profile, data);
  if (Object.keys(errors).length > 0) return { profile, errors };

  // prazna neobavezna polja se cuvaju kao null
  const changes = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, v || null]));
  return { profile: updateUser(profile.id, changes), errors };
}
