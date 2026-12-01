import { el } from "./common-view.js";
import { createStandingsTable } from "./leagues-view.js";

function renderList(listId, rows, emptyText) {
  const list = document.getElementById(listId);
  list.replaceChildren(
    ...(rows.length ? rows : [[emptyText]]).map(([title, detail]) => {
      const li = el("li");
      li.appendChild(el("div", { text: title }));
      if (detail) li.appendChild(el("div", { className: "match-detail", text: detail }));
      return li;
    })
  );
}

// Delovi koji se menjaju posle kreiranja meca: liste i tabela.
export function renderClubData({ team, recentMatches, scheduledMatches, standings }) {
  renderList(
    "lastMatches",
    recentMatches.map((m) => [`${m.opponent} (${m.venue})`, `${m.date} — ${m.score} ${m.outcome}`]),
    "No played matches yet."
  );
  renderList(
    "scheduledMatches",
    scheduledMatches.map((m) => [
      `${m.opponent} (${m.venue})`,
      `${m.date} ${m.time} — round ${m.round}, ${m.location}`,
    ]),
    "No scheduled matches."
  );

  const table = createStandingsTable(standings);
  table.querySelector(`[data-team-id="${team.id}"]`)?.classList.add("own-team");
  document.getElementById("leagueTable").replaceChildren(table);
}

// Delovi koji se postavljaju jednom: zaglavlje i polja forme.
export function renderClubForm({ team, league, opponents }) {
  document.getElementById("clubName").textContent = team.name;
  document.getElementById("homeTeam").value = team.name;
  document.getElementById("leagueName").value = `${league.name} ${league.season}`;
  document.getElementById("awayTeam").replaceChildren(
    ...opponents.map((t) => el("option", { text: t.name, attrs: { value: String(t.id) } }))
  );
}

export function renderRound(round) {
  document.getElementById("round").value = round;
}

export function renderNoTeam() {
  document
    .querySelector(".dashboard-layout")
    .replaceChildren(el("p", { text: "Your account is not linked to a team." }));
}
