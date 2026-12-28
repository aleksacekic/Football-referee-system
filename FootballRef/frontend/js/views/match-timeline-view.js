import { el } from "./common-view.js";
import { createEventIcon } from "./football-view.js";

// Tok meca u Info tabu: golovi, kartoni i izmene oba tima po minutima.
// Domacin je levo, gost desno, a minut na sredini, isto kao na terenu iznad.

const PHASES = [
  ["BEFORE_MATCH", "Before the match"],
  ["FIRST_HALF", "1st half"],
  ["SECOND_HALF", "2nd half"],
  ["AFTER_MATCH", "After the match"],
];

// Gde ikonica ne govori sve, vrsta dogadjaja se i ispise.
const SHOWN_LABELS = ["PENALTY", "OWN_GOAL", "MISSED_PENALTY", "SECOND_YELLOW", "RED_CARD"];

function createEvent(event, canEdit) {
  const { side, type, label, when, memberId, name, number, role, swappedWith, reason, score } = event;
  const item = el("li", { className: `timeline-event timeline-event--${side}` });

  // Karton pre ili posle meca nema minut.
  if (when) {
    const time = item.appendChild(el("span", { className: "timeline-time" }));
    time.appendChild(el("span", { text: when }));
    if (score) time.appendChild(el("strong", { className: "timeline-score", text: score }));
  }

  // Isti prozor kao iz postave; klik hvata renderMatchPage (data-member-id).
  const attrs = canEdit ? { type: "button", title: "Add or edit actions", "data-member-id": String(memberId) } : {};
  const main = item.appendChild(el(canEdit ? "button" : "div", { className: "timeline-main", attrs }));
  main.appendChild(createEventIcon(type));
  const text = main.appendChild(el("span", { className: "timeline-text" }));

  const shown = SHOWN_LABELS.includes(type);
  if (!shown) text.appendChild(el("span", { className: "visually-hidden", text: `${label}: ` }));
  const player = text.appendChild(el("span", { className: "timeline-name" }));
  if (number) player.appendChild(el("span", { className: "timeline-number", text: `${number} ` }));
  player.append(name);

  const details = [role, shown && label, swappedWith && `For ${swappedWith}`, reason].filter(Boolean).join(". ");
  if (details) text.appendChild(el("span", { className: "timeline-detail", text: details }));
  return item;
}

// null za mec koji nije poceo i nema nijedan upis.
export function createTimeline({ status, timeline, canEdit }) {
  if (status === "SCHEDULED" && timeline.length === 0) return null;

  const section = el("section", { className: "match-section timeline" });
  section.appendChild(el("h4", { text: "Match events" }));
  PHASES.forEach(([phase, label]) => {
    const events = timeline.filter((e) => e.phase === phase);
    if (events.length === 0) return;
    section.appendChild(el("h5", { text: label }));
    section.appendChild(el("ol")).append(...events.map((e) => createEvent(e, canEdit)));
  });
  if (timeline.length === 0) {
    section.appendChild(el("p", { className: "empty-text", text: status === "PLAYED" ? "No events." : "No events yet." }));
  }
  return section;
}
