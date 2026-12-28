import { el } from "./common-view.js";

// Tabovi unutar jednog prikaza: detalji meca i izvestaj delegata.

// Na telefonu nema mesta za puna imena timova, pa tab tima tamo nosi skracenicu (match.css).
function createTab({ target, label, shortLabel }) {
  const tab = el("button", {
    className: "match-tab",
    attrs: { type: "button", role: "tab", "data-target": target, "aria-label": label },
  });
  tab.appendChild(el("span", { className: shortLabel ? "match-tab-full" : "", text: label }));
  if (shortLabel) tab.appendChild(el("span", { className: "match-tab-short", text: shortLabel }));
  return tab;
}

// items: [{ target, label, shortLabel, content }]. Dodaje tabove i njihove panele u root i otvara prvi.
export function addTabs(root, items) {
  const tabs = root.appendChild(el("div", { className: "match-tabs", attrs: { role: "tablist" } }));
  items.forEach((item) => {
    tabs.appendChild(createTab(item));
    const attrs = { role: "tabpanel", "data-panel": item.target };
    root.appendChild(el("div", { className: "match-panel", attrs })).appendChild(item.content);
  });
  tabs.addEventListener("click", (e) => {
    const tab = e.target.closest(".match-tab");
    if (tab) selectTab(root, tab.dataset.target);
  });
  selectTab(root, items[0].target);
}

// Otvoren tab, npr. "info".
export function getActiveTab(root) {
  return root.querySelector(".match-tab.active").dataset.target;
}

export function selectTab(root, target) {
  root.querySelectorAll(".match-tab").forEach((tab) => {
    const active = tab.dataset.target === target;
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-selected", String(active));
    // Kad tabovi ne staju u red, otvoren dolazi na sredinu.
    const strip = tab.parentElement;
    if (active) strip.scrollLeft = tab.offsetLeft - (strip.clientWidth - tab.offsetWidth) / 2;
  });
  root.querySelectorAll(".match-panel").forEach((panel) => {
    panel.hidden = panel.dataset.panel !== target;
  });
}
