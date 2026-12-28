import { el } from "./common-view.js";

// Prozor preko stranice. Zatvara se na ×, Esc i klik van njega.
// Vraca { modal, close }; sadrzaj dodaje onaj ko ga otvara.
export function openModal(label, { className = "", role = "dialog" } = {}) {
  const opener = document.activeElement; // posle zatvaranja fokus se vraca ovde

  const overlay = el("div", { className: "modal-overlay" });
  const modal = el("div", {
    className: `team-modal ${className}`,
    attrs: { role, "aria-modal": "true", "aria-label": label, tabindex: "-1" },
  });
  const closeBtn = el("button", {
    className: "team-modal__close",
    text: "×",
    attrs: { type: "button", "aria-label": "Close modal" },
  });
  modal.appendChild(closeBtn);
  overlay.appendChild(modal);
  document.body.appendChild(overlay);
  modal.focus();

  const close = () => {
    overlay.remove();
    if (opener?.isConnected) opener.focus({ preventScroll: true });
  };
  overlay.addEventListener("keydown", (e) => {
    if (e.key === "Escape") close();
  });
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) close();
  });
  closeBtn.addEventListener("click", close);

  return { modal, close };
}

// Pitanje pre necega sto ne moze da se vrati. onConfirm() — async; ako baci gresku,
// prozor ostaje otvoren i prikazuje poruku.
export function confirmAction({ title, text, label, buttonClass = "submit-button", onConfirm }) {
  const { modal, close } = openModal(title, { className: "confirm-modal", role: "alertdialog" });
  modal.appendChild(el("h3", { className: "team-modal__title", text: title }));
  modal.appendChild(el("p", { text }));

  const errorEl = el("p", { className: "form-error", attrs: { role: "alert", hidden: "" } });
  modal.appendChild(errorEl);

  const cancelBtn = el("button", { className: "secondary-button", text: "Cancel", attrs: { type: "button" } });
  const confirmBtn = el("button", { className: buttonClass, text: label, attrs: { type: "button" } });
  const buttons = modal.appendChild(el("div", { className: "button-row" }));
  buttons.append(cancelBtn, confirmBtn);

  cancelBtn.focus(); // slucajan Enter ne sme da potvrdi
  cancelBtn.addEventListener("click", close);
  confirmBtn.addEventListener("click", async () => {
    confirmBtn.disabled = true;
    errorEl.hidden = true;
    try {
      await onConfirm();
      close();
    } catch (error) {
      errorEl.textContent = error.message;
      errorEl.hidden = false;
      confirmBtn.disabled = false;
    }
  });
}

// Obavezno pre svakog brisanja.
export function confirmDelete(options) {
  confirmAction({ ...options, label: "Delete", buttonClass: "danger-button" });
}
