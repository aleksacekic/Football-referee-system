import { el } from "./common-view.js";
import { createEventIcon } from "./football-view.js";
import { EVENT_LABELS } from "../models/match-mapper.js";

// Forma za dodavanje i izmenu dogadjaja na mecu (gol, karton, izmena...).
// Nudi samo ono sto ima smisla; konacnu proveru radi server.

const PITCH_ACTIONS = ["GOAL", "PENALTY", "MISSED_PENALTY", "OWN_GOAL"];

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

const PHASE_LABELS = {
  BEFORE_MATCH: "Before match",
  FIRST_HALF: HALVES.FIRST_HALF.label,
  SECOND_HALF: HALVES.SECOND_HALF.label,
  AFTER_MATCH: "After match",
};

const hasEvent = (events, type) => events.some((e) => e.type === type);

// Akcije koje clan tima moze da dobije, ako su events njegovi (ostali) dogadjaji.
function getActions(member, events, matchStarted) {
  const sentOff = hasEvent(events, "RED_CARD");
  // Kartone mogu dobiti i igraci i sluzbena lica tima, i pre i posle meca; crveni samo jednom.
  const cards = sentOff ? ["YELLOW_CARD"] : ["YELLOW_CARD", "RED_CARD"];
  if (member.lineupRole === "STAFF" || !matchStarted) return cards;

  // Gol i penal samo za onog ko je bio na terenu; igrac sa klupe moze samo da udje.
  if (member.lineupRole === "STARTER" || hasEvent(events, "SUB_IN")) return [...PITCH_ACTIONS, ...cards];
  return sentOff ? cards : ["SUBSTITUTION", ...cards];
}

function isOnPitch(member, events) {
  return (
    (member.lineupRole === "STARTER" || hasEvent(events, "SUB_IN")) &&
    !hasEvent(events, "SUB_OUT") &&
    !hasEvent(events, "RED_CARD")
  );
}

// Vidljiv natpis i polje; label obuhvata polje, pa klik na natpis vodi u njega.
function field(labelText, control) {
  const wrap = el("label", { className: "form-field" });
  wrap.appendChild(el("span", { className: "form-label", text: labelText }));
  wrap.appendChild(control);
  return wrap;
}

// members: ponudjeni clanovi tima; izbor ostaje ako je i dalje u ponudi.
function fillMemberSelect(select, members, selectedId) {
  select.replaceChildren(
    ...members.map((m) => el("option", { text: [m.num, m.name].filter(Boolean).join(" "), attrs: { value: m.id } }))
  );
  if (members.some((m) => m.id === selectedId)) select.value = String(selectedId);
}

// Dugme za izbor (radio): jedan dodir umesto otvaranja liste.
function createChoice(name, value, text, { icon, checked }) {
  const choice = el("label", { className: "choice" });
  const input = el("input", { attrs: { type: "radio", name, value } });
  input.checked = checked;
  choice.appendChild(input);
  const face = choice.appendChild(el("span", { className: "choice-face" }));
  if (icon) face.appendChild(createEventIcon(icon));
  face.append(text);
  return choice;
}

// member: na koga je korisnik kliknuo. event: dogadjaj koji se menja (sa servera); bez njega se dodaje nov.
// onSubmit(event) — async; ako baci gresku, poruka se ispise u formi.
export function createActionForm(match, side, member, { event = null, onSubmit, onCancel }) {
  const { starting, substitutes, officials } = match.players[side];
  const players = [...starting, ...substitutes];
  const startedHalves = match.matchTimes.map((t) => t.phase);
  const matchEnded = match.nextGameStep === "LOCK";

  // Dogadjaj koji se menja ne racuna se u ono sto je igrac vec dobio, a ono sto je
  // u njemu vec upisano uvek ostaje u ponudi.
  const otherEvents = (m) => m.events.filter((e) => e.id !== event?.id);
  const onPitch = players.filter((p) => p.id === event?.relatedMemberId || isOnPitch(p, otherEvents(p)));
  const actionsOf = (m) => {
    const actions = getActions(m, otherEvents(m), startedHalves.length > 0).filter(
      (type) => type !== "SUBSTITUTION" || onPitch.length > 0
    );
    return m.id === event?.memberId && !actions.includes(event.type) ? [event.type, ...actions] : actions;
  };

  // ---------- polja ----------
  const actionChoices = el("div", {
    className: "action-choices",
    attrs: { role: "radiogroup", "aria-label": "Action" },
  });
  // Kod izmene moze da se promeni i igrac (npr. gol upisan pogresnom strelcu).
  const memberSelect = el("select", { attrs: { name: "memberId" } });
  const memberField = field("Player", memberSelect);
  memberField.hidden = !event;

  const phaseChoices = el("div", {
    className: "phase-choices",
    attrs: { role: "radiogroup", "aria-label": "When" },
  });

  const minuteInput = el("input", { attrs: { type: "number", name: "minute", inputmode: "numeric" } });
  const addedInput = el("input", {
    attrs: { type: "number", name: "addedMinute", inputmode: "numeric", min: "1", max: "30", placeholder: "Optional" },
  });
  const minuteField = field("Minute", minuteInput);
  const addedField = field("Added time", addedInput);
  const minuteRow = el("div", { className: "minute-row" });
  minuteRow.append(minuteField, addedField);

  const reasonSelect = el("select", { attrs: { name: "reason" } });
  new Set([event?.reason, ...CARD_REASONS].filter(Boolean)).forEach((r) =>
    reasonSelect.appendChild(el("option", { text: r, attrs: { value: r } }))
  );
  const subOffSelect = el("select", { attrs: { name: "relatedMemberId" } });
  fillMemberSelect(subOffSelect, onPitch, event?.relatedMemberId);
  const noteInput = el("textarea", {
    attrs: { name: "note", rows: "2", maxlength: "1000", placeholder: "Optional" },
  });
  const reasonField = field("Reason", reasonSelect);
  const subOffField = field("Player going off", subOffSelect);
  const noteField = field("Description", noteInput);

  const errorEl = el("p", { className: "form-error", attrs: { role: "alert", hidden: "" } });
  const submitBtn = el("button", { className: "submit-button", attrs: { type: "submit" } });
  const buttons = el("div", { className: "button-row" });
  if (onCancel) {
    const cancelBtn = el("button", { className: "secondary-button", text: "Cancel", attrs: { type: "button" } });
    cancelBtn.addEventListener("click", onCancel);
    buttons.appendChild(cancelBtn);
  }
  buttons.appendChild(submitBtn);

  const form = el("form", { className: "team-modal__form" });
  form.append(actionChoices, memberField, subOffField, phaseChoices, minuteRow, reasonField, noteField, errorEl, buttons);

  const getChoice = (name) => form.querySelector(`[name="${name}"]:checked`)?.value;

  const selectedMember = () => [...players, ...officials].find((m) => m.id === Number(memberSelect.value));

  function updateActions(selected) {
    const actions = actionsOf(selectedMember());
    const current = actions.includes(selected) ? selected : actions[0];
    actionChoices.replaceChildren(
      ...actions.map((type) => createChoice("type", type, EVENT_LABELS[type], { icon: type, checked: type === current }))
    );
  }

  // Samo clanovi tima koji mogu da dobiju izabranu akciju.
  function updateMembers(selectedId) {
    const type = getChoice("type");
    fillMemberSelect(memberSelect, [...players, ...officials].filter((m) => actionsOf(m).includes(type)), selectedId);
  }

  // Poluvremena koja su pocela; za kartone i pre i posle meca.
  function updatePhases(previous = getChoice("phase")) {
    const card = isCard(getChoice("type"));
    const phases = [
      ...(card ? ["BEFORE_MATCH"] : []),
      ...startedHalves,
      ...(card && matchEnded ? ["AFTER_MATCH"] : []),
    ];
    const selected = phases.includes(previous) ? previous : startedHalves.at(-1) ?? phases[0];
    phaseChoices.replaceChildren(
      ...phases.map((p) => createChoice("phase", p, PHASE_LABELS[p], { checked: p === selected }))
    );
  }

  // Prikazuje samo polja koja imaju smisla za izabranu akciju.
  function updateVisibility() {
    const type = getChoice("type");
    const half = HALVES[getChoice("phase")];

    reasonField.hidden = !isCard(type);
    noteField.hidden = !isCard(type);
    subOffField.hidden = type !== "SUBSTITUTION";
    minuteRow.hidden = !half;
    minuteInput.required = Boolean(half);
    if (half) {
      minuteInput.min = half.min;
      minuteInput.max = half.max;
      minuteInput.placeholder = `${half.min} to ${half.max}`;
    }
    // Nadoknada postoji samo u poslednjem minutu poluvremena (45+ ili 90+).
    addedField.hidden = !half || Number(minuteInput.value) !== half.max;
    if (addedField.hidden) addedInput.value = "";

    memberField.firstChild.textContent = type === "SUBSTITUTION" ? "Player coming on" : "Player";
    submitBtn.textContent = event ? "Save changes" : `Add ${EVENT_LABELS[type].toLowerCase()}`;
  }

  actionChoices.addEventListener("change", () => {
    updateMembers(Number(memberSelect.value));
    updatePhases();
    updateVisibility();
  });
  memberSelect.addEventListener("change", () => {
    updateActions(getChoice("type"));
    updatePhases();
    updateVisibility();
  });
  phaseChoices.addEventListener("change", updateVisibility);
  minuteInput.addEventListener("input", updateVisibility);

  // ---------- pocetne vrednosti ----------
  const memberId = event?.memberId ?? member.id; // kod izmene igraca to je onaj ko ULAZI
  fillMemberSelect(memberSelect, [...players, ...officials], memberId);
  updateActions(event?.type);
  updateMembers(memberId);
  updatePhases(event?.phase);
  minuteInput.value = event?.minute ?? "";
  if (event?.reason) reasonSelect.value = event.reason;
  noteInput.value = event?.note ?? "";
  updateVisibility();
  addedInput.value = event?.addedMinute ?? "";

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const type = getChoice("type");
    const card = isCard(type);

    submitBtn.disabled = true;
    errorEl.hidden = true;
    try {
      await onSubmit({
        type,
        phase: getChoice("phase"),
        // kod izmene igraca: memberId ULAZI, a relatedMemberId IZLAZI
        memberId: Number(memberSelect.value),
        relatedMemberId: type === "SUBSTITUTION" ? Number(subOffSelect.value) : null,
        minute: minuteRow.hidden ? null : Number(minuteInput.value),
        addedMinute: addedInput.value ? Number(addedInput.value) : null,
        reason: card ? reasonSelect.value : null,
        note: card ? noteInput.value.trim() || null : null,
      });
    } catch (error) {
      errorEl.textContent = error.message;
      errorEl.hidden = false;
      submitBtn.disabled = false;
    }
  });
  return form;
}
