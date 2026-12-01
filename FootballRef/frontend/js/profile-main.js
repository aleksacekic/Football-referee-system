import { initProfile } from "./controllers/profile-controller.js";
import { initLogout } from "./controllers/ui-controller.js";
import { requireLogin } from "./services/auth-service.js";

// Ulazna tacka za profile.html — profil ima svaki prijavljen korisnik.
if (await requireLogin()) {
  initLogout();
  initProfile();
}
