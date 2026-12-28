import { el } from "./common-view.js";

// Zaglavlje i forma sa licnim podacima.
export function renderProfile(profile) {
  document.getElementById("profileName").textContent = `${profile.firstName} ${profile.lastName}`;
  document.getElementById("profileEmail").textContent = profile.email;

  [...document.getElementById("profileForm").elements].forEach((input) => {
    if (input.name) input.value = profile[input.name] ?? "";
  });
}

export function renderUnavailabilities(periods) {
  const items = periods.map(({ id, dateFrom, dateTo, reason }) => {
    const days = dateFrom === dateTo ? [dateFrom] : [dateFrom, dateTo];
    const li = el("li", { className: "period" });

    const info = el("div", { className: "period-info" });
    const dates = el("div", { className: "period-dates" });
    days.forEach((day, i) => dates.append(i ? " – " : "", el("span", { text: day })));
    info.appendChild(dates);
    if (reason) info.appendChild(el("div", { className: "period-reason", text: reason }));
    li.appendChild(info);

    li.appendChild(
      el("button", {
        className: "btn ghost",
        text: "Remove",
        attrs: { type: "button", "data-period-id": id, "aria-label": `Remove ${days.join(" – ")}` },
      })
    );
    return li;
  });

  document
    .getElementById("unavailabilityList")
    .replaceChildren(...(items.length ? items : [el("li", { className: "hint", text: "No planned inactivity." })]));
}
