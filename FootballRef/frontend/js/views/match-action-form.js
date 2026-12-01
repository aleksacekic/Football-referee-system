import { el } from "./common-view.js";

// Forma za dodavanje dogadjaja na mecu (gol, karton, izmena...).
// Koriste je i modal sa dashboard-a i tabovi "Scheduled" / "Past".
// Nudi samo ono sto ima smisla; konacnu proveru radi server.

const PLAYER_ACTIONS = [
  ["GOAL", "Goal"],
  ["OWN_GOAL", "Own goal"],
  ["PENALTY", "Penalty scored"],
  ["MISSED_PENALTY", "Missed penalty"],
];

// Kartone mogu dobiti i igraci i sluzbena lica tima, i pre i posle meca.
const CARD_ACTIONS = [
  ["YELLOW_CARD", "Yellow card"],
  ["RED_CARD", "Red card"],
];

const CARD_REASONS = [
  "Rough start",
  "Preventing a promising attack",
  "Preventing obvious opportunity to obtain a goal",
  "Pausing the game",
  "Neglecting words or movements",
  "Frequent violation of the game rules",
  "Misconduct",
];

const HALVES = {
  FIRST_HALF: { label: "1st half", min: 1, max: 45 },
  SECOND_HALF: { label: "2nd half", min: 46, max: 90 },
};

const isCard = (type) => type === "YELLOW_CARD" || type === "RED_CARD";

// Pronalazi clana tima (igraca ili sluzbeno lice) u detaljima meca.
function findMember(matchDetails, memberId) {
  for (const side of ["home", "away"]) {
    const { starting, substitutes, officials } = matchDetails.players[side];
    const player = [...starting, ...substitutes].find((p) => p.id === memberId);
    if (player) return { side, member: player, kind: "PLAYER" };
    const official = officials.find((o) => o.id === memberId);
    if (official) return { side, member: official, kind: "STAFF" };
  }
  return null;
}

function addOption(select, value, label) {
  select.appendChild(el("option", { text: label ?? value, attrs: { value } }));
}

function field(labelText, control) {
  const wrap = el("div", { className: "form-field" });
  if (labelText) wrap.appendChild(el("label", { text: labelText }));
  wrap.appendChild(control);
  return wrap;
}

// onSubmit(event) — async; forma se zatvara kad uspe, a prikazuje poruku ako baci gresku.
export function openMatchActionForm(matchDetails, memberId, onSubmit) {
  const found = findMember(matchDetails, memberId);
  if (!found) return;
  const { side, member, kind } = found;

  const { starting, substitutes } = matchDetails.players[side];
  // Izlaziti mogu samo igraci SVOG tima koji su trenutno na terenu.
  const playersOnPitch = [...starting, ...substitutes].filter((p) => p.state === "ON_PITCH");
  const startedHalves = matchDetails.matchTimes.map((t) => t.phase);
  const matchEnded = matchDetails.nextGameStep === "LOCK";

  // Pre pocetka meca moguci su samo kartoni.
  const inPlayActions = kind === "PLAYER" && startedHalves.length > 0 ? [...PLAYER_ACTIONS] : [];
  // Uci moze samo igrac sa klupe koji jos nije ulazio.
  if (inPlayActions.length > 0 && member.state === "BENCH" && playersOnPitch.length > 0) {
    inPlayActions.push(["SUBSTITUTION", "Substitution"]);
  }

  // ---------- polja ----------
  const actionSelect = el("select", { attrs: { name: "type" } });
  [...inPlayActions, ...CARD_ACTIONS].forEach(([v, l]) => addOption(actionSelect, v, l));

  const phaseSelect = el("select", { attrs: { name: "phase" } });
  const minuteInput = el("input", { attrs: { type: "number", name: "minute", placeholder: "Minute" } });
  const addedInput = el("input", {
    attrs: { type: "number", name: "addedMinute", min: "1", max: "30", placeholder: "Added time, e.g. 2 for 45+2 (optional)" },
  });

  const reasonSelect = el("select", { attrs: { name: "reason" } });
  CARD_REASONS.forEach((r) => addOption(reasonSelect, r));

  const subOffSelect = el("select", { attrs: { name: "relatedMemberId" } });
  playersOnPitch.forEach((p) => addOption(subOffSelect, String(p.id), `${p.num} ${p.name}`));

  const noteInput = el("textarea", {
    className: "description-input",
    attrs: { name: "note", rows: "3", maxlength: "1000", placeholder: "Description (optional)" },
  });

  const minuteField = field(null, minuteInput);
  const addedField = field(null, addedInput);
  const reasonField = field("Reason:", reasonSelect);
  const subOffField = field("Player going off:", subOffSelect);
  const noteField = field(null, noteInput);
  const errorEl = el("p", { className: "form-error", attrs: { role: "alert", hidden: "" } });
  const submitBtn = el("button", { className: "submit-button", text: "Add action", attrs: { type: "submit" } });

  const form = el("form", { className: "team-modal__form" });
  [
    field(null, actionSelect),
    field("When:", phaseSelect),
    minuteField,
    addedField,
    reasonField,
    subOffField,
    noteField,
    errorEl,
    submitBtn,
  ].forEach((f) => form.appendChild(f));

  // Poluvremena koja su pocela; za kartone i pre i posle meca.
  function updatePhases() {
    const selected = phaseSelect.value;
    const card = isCard(actionSelect.value);
    phaseSelect.replaceChildren();
    if (card) addOption(phaseSelect, "BEFORE_MATCH", "Before match");
    startedHalves.forEach((h) => addOption(phaseSelect, h, HALVES[h].label));
    if (card && matchEnded) addOption(phaseSelect, "AFTER_MATCH", "After match");

    const values = [...phaseSelect.options].map((o) => o.value);
    phaseSelect.value = values.includes(selected) ? selected : startedHalves.at(-1) ?? values[0];
  }

  // Prikazuje samo polja koja imaju smisla za izabranu akciju.
  function updateVisibility() {
    const type = actionSelect.value;
    const half = HALVES[phaseSelect.value];

    reasonField.hidden = !isCard(type);
    noteField.hidden = !isCard(type);
    subOffField.hidden = type !== "SUBSTITUTION";
    minuteField.hidden = !half;
    minuteInput.required = Boolean(half);
    if (half) {
      minuteInput.min = half.min;
      minuteInput.max = half.max;
    }
    // Nadoknada postoji samo u poslednjem minutu poluvremena (45+ ili 90+).
    addedField.hidden = !half || Number(minuteInput.value) !== half.max;
    if (addedField.hidden) addedInput.value = "";
  }

  actionSelect.addEventListener("change", () => {
    updatePhases();
    updateVisibility();
  });
  phaseSelect.addEventListener("change", updateVisibility);
  minuteInput.addEventListener("input", updateVisibility);
  updatePhases();
  updateVisibility();

  // ---------- modal ----------
  const overlay = el("div", { className: "modal-overlay" });
  const modal = el("div", { className: "team-modal" });
  const closeBtn = el("button", {
    className: "team-modal__close",
    text: "×",
    attrs: { type: "button", "aria-label": "Close modal" },
  });
  modal.appendChild(closeBtn);
  modal.appendChild(el("h3", { className: "team-modal__title", text: `${member.name} — Add action` }));
  modal.appendChild(form);
  overlay.appendChild(modal);
  document.body.appendChild(overlay);

  const close = () => overlay.remove();
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) close();
  });
  closeBtn.addEventListener("click", close);

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const type = actionSelect.value;
    const card = isCard(type);

    submitBtn.disabled = true;
    errorEl.hidden = true;
    try {
      await onSubmit({
        type,
        phase: phaseSelect.value,
        // kod izmene: kliknuti igrac sa klupe ULAZI, a izabrani IZLAZI
        memberId: member.id,
        relatedMemberId: type === "SUBSTITUTION" ? Number(subOffSelect.value) : null,
        minute: minuteField.hidden ? null : Number(minuteInput.value),
        addedMinute: addedInput.value ? Number(addedInput.value) : null,
        reason: card ? reasonSelect.value : null,
        note: card ? noteInput.value.trim() || null : null,
      });
      close();
    } catch (error) {
      errorEl.textContent = error.message;
      errorEl.hidden = false;
      submitBtn.disabled = false;
    }
  });
}
