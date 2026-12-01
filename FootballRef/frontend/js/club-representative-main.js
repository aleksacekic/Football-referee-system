import { initClubRepresentative } from "./controllers/club-representative-controller.js";
import { initLogout } from "./controllers/ui-controller.js";
import { requireLogin } from "./services/auth-service.js";

// Ulazna tacka za club-representative.html (kao main.js za dashboard).
if (await requireLogin(["CLUB_REPRESENTATIVE"])) {
  initLogout("#logoutBtn");
  initClubRepresentative();
}
