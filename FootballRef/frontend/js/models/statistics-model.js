import { apiFetch } from "../api/api-client.js";
import { OFFICIAL_ROLE_LABELS, formatMoney } from "./match-mapper.js";

// Statistika po sezonama, najnovija prva. Sudija i delegat dobijaju samo svoju, admin od svih:
// [{ season, officials: [{ name, matches, roles, asReferee, kilometers, amount }] }]
export async function loadStatistics() {
  const seasons = await apiFetch("/matches/statistics");
  return seasons.map(({ season, officials }) => ({
    season,
    officials: officials.map((o) => ({
      ...o,
      roles: o.roles.map((r) => ({ label: OFFICIAL_ROLE_LABELS[r.role], matches: r.matches })),
      amount: formatMoney(o.amount),
    })),
  }));
}
