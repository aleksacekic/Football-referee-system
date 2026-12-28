import { el } from "./common-view.js";
import { confirmAction, confirmDelete, openModal } from "./modal-view.js";
import { addTabs, selectTab } from "./tabs-view.js";
import { DIFFICULTY_LABELS, findMissing, GENERAL } from "../models/assessment-model.js";
import { formatDate } from "../models/dates.js";
import { getDraft, removeDraft, setDraft } from "../models/drafts.js";

// Prozor sa ocenom i izvestajem o jednom sudiji. Delegat ga popunjava, a kad ga posalje,
// isti prozor je samo za citanje. Polja upisuju pravo u assessment, a cuva se ceo odjednom.

const RATINGS = [
  ["PLUS", "+", "Plus"],
  ["NEUTRAL", "0", "Neutral"],
  ["MINUS", "−", "Minus"],
];

function createField(label, control) {
  const field = el("label", { className: "form-field" });
  field.appendChild(el("span", { className: "form-label", text: label }));
  field.appendChild(control);
  return field;
}

// ---------- OCENE I TEZINA UTAKMICE (tab General) ----------

function createSummary({ mark, markWithoutError, difficulty }) {
  const summary = el("dl", { className: "assessment-summary" });
  [
    ["Final mark", mark, "assessment-mark"],
    ["Mark without clear error", markWithoutError, "assessment-mark"],
    ["Difficulty of the match", DIFFICULTY_LABELS[difficulty], ""],
  ].forEach(([label, value, className]) => {
    if (!value) return; // drugu ocenu ima samo sudija sa ocigledno pogresnom odlukom
    const item = summary.appendChild(el("div"));
    item.appendChild(el("dt", { className: "form-label", text: label }));
    item.appendChild(el("dd", { className, text: value }));
  });
  return summary;
}

// name: polje u assessment. Tekst umesto number: "8,4" bi u number polju bilo odbaceno bez poruke.
function createMarkField(assessment, name, label, hint) {
  const input = el("input", { attrs: { name, inputmode: "decimal", maxlength: "4", autocomplete: "off" } });
  input.value = assessment[name];
  input.addEventListener("input", () => (assessment[name] = input.value));
  const field = createField(label, input);
  field.classList.add("mark-field");
  field.appendChild(el("span", { className: "form-hint", text: hint }));
  return field;
}

function createDifficultyChoices(assessment) {
  const group = el("div", { attrs: { role: "radiogroup", "aria-label": "Difficulty of the match" } });
  group.appendChild(el("span", { className: "form-label", text: "Difficulty of the match" }));
  const choices = group.appendChild(el("div", { className: "difficulty-choices" }));
  Object.entries(DIFFICULTY_LABELS).forEach(([value, label]) => {
    const choice = choices.appendChild(el("label", { className: "choice" }));
    const input = choice.appendChild(el("input", { attrs: { type: "radio", name: "difficulty", value } }));
    input.checked = assessment.difficulty === value;
    input.addEventListener("input", () => (assessment.difficulty = value));
    choice.appendChild(el("span", { className: "choice-face", text: label }));
  });
  return group;
}

function createMarks(assessment) {
  if (!assessment.canEdit) return createSummary(assessment);
  const marks = el("div", { className: "assessment-marks" });
  marks.append(
    createMarkField(assessment, "mark", "Final mark", "From 6.0 to 10.0. 8.4 is expected for a good performance."),
    createMarkField(assessment, "markWithoutError", "Without clear error", "Only if an error lowered the mark."),
    createDifficultyChoices(assessment)
  );
  return marks;
}

// ---------- STAVKE SA +, 0, − ----------

function createRatingBadge(rating) {
  const [value, symbol, name] = RATINGS.find(([r]) => r === rating);
  return el("span", {
    className: `rating rating--${value.toLowerCase()}`,
    text: symbol,
    attrs: { role: "img", "aria-label": name },
  });
}

function createRatingChoices(item) {
  const group = el("div", { className: "rating-choices", attrs: { role: "radiogroup", "aria-label": item.label } });
  RATINGS.forEach(([value, symbol, name]) => {
    const choice = group.appendChild(el("label", { className: "choice" }));
    const attrs = { type: "radio", name: item.criterion, value, "aria-label": name };
    const input = choice.appendChild(el("input", { attrs }));
    input.checked = item.rating === value;
    input.addEventListener("input", () => (item.rating = value));
    choice.appendChild(el("span", { className: `choice-face rating--${value.toLowerCase()}`, text: symbol }));
  });
  return group;
}

function createRatings(ratings, canEdit) {
  const list = el("ul", { className: "rating-list" });
  ratings.forEach((item) => {
    const row = list.appendChild(el("li"));
    row.appendChild(canEdit ? createRatingChoices(item) : createRatingBadge(item.rating));
    row.appendChild(el("span", { text: item.label }));
  });
  return list;
}

// ---------- SITUACIJE PO MINUTIMA ----------

function createSituationRow(situation, onRemove) {
  const row = el("li", { className: "situation" });
  const attrs = { type: "number", inputmode: "numeric", min: "1", max: "130", placeholder: "Min", "aria-label": "Minute" };
  const minute = row.appendChild(el("input", { attrs }));
  minute.value = situation.minute;
  minute.addEventListener("input", () => (situation.minute = minute.value));

  const description = row.appendChild(
    el("textarea", { attrs: { rows: "2", maxlength: "500", placeholder: "What happened", "aria-label": "Description" } })
  );
  description.value = situation.description;
  description.addEventListener("input", () => (situation.description = description.value));

  const remove = row.appendChild(
    el("button", { className: "situation-remove", text: "×", attrs: { type: "button", "aria-label": "Delete situation" } })
  );
  remove.addEventListener("click", onRemove);
  return row;
}

function createSituations(part, canEdit, onChange) {
  const section = el("section", { className: "situations" });
  const header = section.appendChild(el("div", { className: "situations-header" }));
  header.appendChild(el("h4", { text: "Situations" }));
  const list = section.appendChild(el("ul"));

  if (!canEdit) {
    part.situations.forEach(({ minute, description }) => {
      const row = list.appendChild(el("li", { className: "situation" }));
      row.appendChild(el("b", { text: `${minute}'` }));
      row.appendChild(el("span", { text: description }));
    });
    if (part.situations.length === 0) list.replaceWith(el("p", { className: "empty-text", text: "No situations." }));
    return section;
  }

  function remove(situation, row) {
    const removeNow = () => {
      part.situations.splice(part.situations.indexOf(situation), 1);
      row.remove();
      onChange();
    };
    if (!situation.minute && !situation.description.trim()) return removeNow();
    confirmDelete({
      title: "Delete this situation?",
      text: `Are you sure you want to delete "${[situation.minute && `${situation.minute}'`, situation.description].filter(Boolean).join(" ")}"?`,
      onConfirm: async () => removeNow(),
    });
  }

  function addRow(situation) {
    const row = createSituationRow(situation, () => remove(situation, row));
    list.appendChild(row);
    return row;
  }
  part.situations.forEach(addRow);

  const addButton = header.appendChild(
    el("button", { className: "text-button", text: "Add situation", attrs: { type: "button" } })
  );
  addButton.addEventListener("click", () => {
    const situation = { minute: "", description: "" };
    part.situations.push(situation);
    addRow(situation).querySelector("input").focus();
  });
  return section;
}

// ---------- JEDAN DEO IZVESTAJA ----------

function createPartPanel(part, assessment, onChange) {
  const { canEdit } = assessment;
  const panel = el("div", { className: "assessment-part" });
  if (part.title) panel.appendChild(el("p", { className: "assessment-title", text: part.title }));
  if (part.section === GENERAL) panel.appendChild(createMarks(assessment));
  if (part.ratings) panel.appendChild(createRatings(part.ratings, canEdit));
  if (part.situations) panel.appendChild(createSituations(part, canEdit, onChange));

  if (canEdit) {
    const notes = el("textarea", { attrs: { rows: "5", maxlength: "4000" } });
    notes.value = part.notes;
    notes.addEventListener("input", () => (part.notes = notes.value));
    panel.appendChild(createField(part.notesRequired ? "Notes, required to submit" : "Notes", notes));
  } else {
    const section = panel.appendChild(el("section"));
    section.appendChild(el("p", { className: "form-label", text: "Notes" }));
    section.appendChild(el("p", { className: "referee-note", text: part.notes || "No notes." }));
  }
  return panel;
}

// ---------- PROZOR ----------

// assessment: iz loadAssessment. onSave(assessment, submit) — async; ako baci gresku, prozor
// ostaje otvoren i prikazuje poruku.
export function openAssessment(match, official, assessment, onSave) {
  const draftKey = `assessment-${match.id}-${official.userId}`;
  const { canEdit } = assessment;
  const data = (canEdit && getDraft(draftKey)) || assessment;
  const markUnsaved = () => {
    setDraft(draftKey, data);
    statusEl.textContent = "";
    showError("");
  };

  const { modal, close } = openModal(`Assessment of ${official.name}`, { className: "assessment-modal" });
  const { home, away, score } = match.teams;
  const header = modal.appendChild(el("div", { className: "assessment-header" }));
  header.appendChild(el("h3", { text: official.name }));
  header.appendChild(el("p", { text: `${official.role}. ${home.name} ${score} ${away.name}` }));
  if (data.submittedOn) {
    header.appendChild(el("p", { text: `Assessed by ${data.author} on ${formatDate(data.submittedOn)}` }));
  }

  const form = modal.appendChild(el("form", { className: "team-modal__form assessment-form", attrs: { novalidate: "" } }));
  const statusEl = el("p", { className: "form-status", attrs: { role: "status" } });
  const errorEl = el("p", { className: "form-error", attrs: { role: "alert", hidden: "" } });
  const showError = (message) => {
    errorEl.textContent = message;
    errorEl.hidden = !message;
  };

  const items = data.sections.map((part) => ({
    target: part.section,
    label: part.label,
    content: createPartPanel(part, data, markUnsaved),
  }));
  // Na telefonu se ne vide svi tabovi, pa svaki deo vodi na sledeci.
  items.slice(0, -1).forEach(({ content }, i) => {
    const next = items[i + 1];
    const attrs = { type: "button" };
    const button = content.appendChild(el("button", { className: "text-button next-part", text: `Next: ${next.label}`, attrs }));
    button.addEventListener("click", () => {
      selectTab(form, next.target);
      modal.scrollTop = 0;
    });
  });
  addTabs(form, items);
  if (!canEdit) return;

  form.addEventListener("input", markUnsaved); // posle polja, koja upisuju vrednost na isti dogadjaj
  const footer = form.appendChild(el("div", { className: "assessment-footer" }));
  const buttons = el("div", { className: "button-row" });
  const saveBtn = el("button", { className: "secondary-button", text: "Save draft", attrs: { type: "button" } });
  const submitBtn = el("button", { className: "submit-button", text: "Submit", attrs: { type: "submit" } });
  buttons.append(saveBtn, submitBtn);
  footer.append(errorEl, statusEl, buttons);

  async function save(submit) {
    removeDraft(draftKey); // sto se otkuca dok cuvanje traje, ponovo je nesacuvano
    try {
      await onSave(data, submit);
    } catch (error) {
      setDraft(draftKey, data);
      throw error;
    }
  }

  saveBtn.addEventListener("click", async () => {
    saveBtn.disabled = submitBtn.disabled = true;
    showError("");
    statusEl.textContent = "";
    try {
      await save(false);
      statusEl.textContent = "Draft saved. Only you can see it.";
    } catch (error) {
      showError(error.message);
    } finally {
      saveBtn.disabled = submitBtn.disabled = false;
    }
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const missing = findMissing(data);
    statusEl.textContent = "";
    showError(missing?.message ?? "");
    if (missing) {
      selectTab(form, missing.target);
      return;
    }
    const empty = data.sections.filter((s) => !s.notes.trim()).map((s) => s.label);
    confirmAction({
      title: "Submit this assessment?",
      text:
        `${official.name} gets ${data.mark} and can read the assessment. After submitting, it cannot be changed.` +
        (empty.length > 0 ? ` Parts without notes: ${empty.join(", ")}.` : ""),
      label: "Submit",
      onConfirm: async () => {
        await save(true);
        close();
      },
    });
  });
}
