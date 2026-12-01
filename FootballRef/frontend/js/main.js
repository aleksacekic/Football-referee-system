import { initBottomNav, showPageError } from "./views/common-view.js";
import { initMatches, initMatchTabActions } from "./controllers/matches-controller.js";
import { initLeagues } from "./controllers/leagues-controller.js";
import { initHeader, initLogout } from "./controllers/ui-controller.js";
import { requireLogin } from "./services/auth-service.js";

// Dashboard je za sudije, delegate i admina. Bez prijave -> nazad na login.
if (await requireLogin(["REFEREE", "DELEGATE", "ADMIN"])) {
  initHeader();
  initLogout();
  initBottomNav();
  initMatchTabActions();

  try {
    await Promise.all([initMatches(), initLeagues()]);
  } catch (error) {
    showPageError(error.message);
  }
}
