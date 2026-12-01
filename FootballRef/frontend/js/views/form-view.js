// Zajednicko za forme na stranicama (profil, kreiranje meca).

// Vrednosti svih aktivnih polja forme, bez razmaka na krajevima. Fajlovi se preskacu.
export function readForm(form) {
  return Object.fromEntries(
    [...new FormData(form)]
      .filter(([, value]) => typeof value === "string")
      .map(([name, value]) => [name, value.trim()])
  );
}

// errors: { imePolja: poruka }. Poruka se ispisuje ispod polja; stare se brisu.
export function showFormErrors(form, errors) {
  form.querySelectorAll(".field-error").forEach((e) => e.remove());
  form.querySelectorAll("[aria-invalid]").forEach((e) => e.removeAttribute("aria-invalid"));

  Object.entries(errors).forEach(([name, message]) => {
    const input = form.elements[name];
    if (!input) return;
    input.setAttribute("aria-invalid", "true");
    const p = document.createElement("p");
    p.className = "field-error";
    p.textContent = message;
    input.after(p);
  });

  form.querySelector("[aria-invalid]")?.focus();
}

export function showFormMessage(form, text) {
  const el = form.querySelector(".form-message");
  if (el) el.textContent = text;
}
