import { el } from "./common-view.js";
import { openModal } from "./modal-view.js";
import { getDraft, removeDraft, setDraft } from "../models/drafts.js";

// Zakljucavanje ne moze da se vrati, pa pre njega ide ovaj prozor, sa napomenom za zapisnik.
// onLock(note) — async; ako baci gresku, prozor ostaje otvoren i prikazuje poruku.
export function openLockMatch(match, onLock) {
  const draftKey = `note-${match.id}`;
  const { home, away, score } = match.teams;
  const { modal, close } = openModal("Lock match");
  modal.appendChild(el("h3", { className: "team-modal__title", text: "Lock match" }));

  const form = modal.appendChild(el("form", { className: "team-modal__form" }));
  form.appendChild(el("p", { className: "lock-result", text: `${home.name} ${score} ${away.name}` }));
  form.appendChild(el("p", { className: "form-warning", text: "After locking, nobody can change this match." }));

  const field = form.appendChild(el("label", { className: "form-field" }));
  field.appendChild(el("span", { className: "form-label", text: "Referee's note for the match report (optional)" }));
  const note = field.appendChild(el("textarea", { attrs: { name: "note", rows: "5", maxlength: "2000" } }));
  note.value = getDraft(draftKey) ?? "";
  note.addEventListener("input", () => setDraft(draftKey, note.value));

  const errorEl = form.appendChild(el("p", { className: "form-error", attrs: { role: "alert", hidden: "" } }));
  const buttons = form.appendChild(el("div", { className: "button-row" }));
  const cancelBtn = el("button", { className: "secondary-button", text: "Cancel", attrs: { type: "button" } });
  const lockBtn = el("button", { className: "submit-button", text: "Lock match", attrs: { type: "submit" } });
  buttons.append(cancelBtn, lockBtn);

  cancelBtn.addEventListener("click", close);
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    lockBtn.disabled = true;
    errorEl.hidden = true;
    try {
      await onLock(note.value.trim() || null);
      removeDraft(draftKey);
      close();
    } catch (error) {
      errorEl.textContent = error.message;
      errorEl.hidden = false;
      lockBtn.disabled = false;
    }
  });
}
