import { initMatch } from "./controllers/match-controller.js";
import { requireLogin } from "./services/auth-service.js";

// Ulazna tacka za match.html. Ko sme da vidi mec odlucuje server.
if (await requireLogin()) initMatch();
