import { apiFetch } from "../api/api-client.js";

// Sesiju cuva server u HttpOnly kolacicu. Ovde je samo odgovor na pitanje "ko sam ja".
// Dozvole ispod samo sakrivaju dugmad; pravu proveru radi server.

// Gde korisnik ide posle prijave, prema ulozi naloga.
const HOME_PAGE_BY_ROLE = {
  REFEREE: "/dashboard.html",
  DELEGATE: "/dashboard.html",
  ADMIN: "/dashboard.html",
  CLUB_REPRESENTATIVE: "/club-representative.html",
};

let currentUser = null; // { id, email, firstName, lastName, role } ili null

// Pita server ko je prijavljen. null = niko. Baca ApiError ako server nije dostupan.
export async function loadSession() {
  try {
    currentUser = await apiFetch("/auth/me");
  } catch (error) {
    if (error.status !== 401) throw error;
    currentUser = null;
  }
  return currentUser;
}

export function getCurrentUser() {
  return currentUser;
}

export function getHomePage() {
  return HOME_PAGE_BY_ROLE[currentUser?.role] ?? "/";
}

// Baca ApiError (401 = pogresan email ili lozinka).
export async function login(email, password) {
  currentUser = await apiFetch("/auth/login", { method: "POST", body: { email, password } });
}

export async function logout() {
  await apiFetch("/auth/logout", { method: "POST" });
  currentUser = null;
}

// Stranice koje traze prijavu ovo pozivaju prve. Ako korisnik nije prijavljen
// (ili nema odgovarajucu ulogu, ili server ne radi), salje ga na login i vraca false.
export async function requireLogin(allowedRoles = null) {
  const user = await loadSession().catch(() => null);
  const allowed = user !== null && (!allowedRoles || allowedRoles.includes(user.role));
  if (!allowed) location.replace("/");
  return allowed;
}

function getAssignmentForMatch(matchDetails) {
  if (!currentUser) return null;
  return matchDetails.officialsRaw.find((o) => o.userId === currentUser.id) || null;
}

export function canEditMatch(matchDetails) {
  if (!currentUser) return false;
  if (currentUser.role === "ADMIN") return true;
  if (matchDetails.status === "PLAYED") return false;

  const assignment = getAssignmentForMatch(matchDetails);
  if (!assignment) return false;

  return ["REFEREE", "DELEGATE"].includes(assignment.role);
}

export function canSetMatchToPlayed(matchDetails) {
  if (matchDetails.status !== "LIVE") return false;

  const assignment = getAssignmentForMatch(matchDetails);
  return assignment?.role === "REFEREE";
}

// Sme li trenutni korisnik da izvrsi sledeci korak meca (START GAME ... LOCK).
// Zakljucavanje (LOCK) sme samo glavni sudija; ostale korake svako ko sme da menja mec.
export function canRunGameStep(matchDetails) {
  const step = matchDetails.nextGameStep;
  if (!step) return false;
  if (step === "LOCK") return canSetMatchToPlayed(matchDetails);
  return canEditMatch(matchDetails);
}
