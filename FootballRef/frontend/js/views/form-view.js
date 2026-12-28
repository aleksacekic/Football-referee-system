// Zajednicko za forme na stranicama (profil, kreiranje meca).

// Vrednosti svih aktivnih polja forme, bez razmaka na krajevima (osim lozinki). Fajlovi se preskacu.
export function readForm(form) {
  return Object.fromEntries(
    [...new FormData(form)]
      .filter(([, value]) => typeof value === "string")
      .map(([name, value]) => [name, form.elements[name].type === "password" ? value : value.trim()])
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

export function showFormMessage(form, text, isError = false) {
  const el = form.querySelector(".form-message");
  if (!el) return;
  el.textContent = text;
  el.classList.toggle("form-message--error", isError);
}

// Salje formu serveru: send(data) je async i baca ApiError ako server odbije.
// Dok traje, dugme je iskljuceno. Greske polja idu ispod polja, ostale u poruku forme.
export async function submitForm(form, successText, send) {
  const button = form.querySelector("[type=submit]");
  showFormErrors(form, {});
  showFormMessage(form, "");
  button.disabled = true;
  try {
    await send(readForm(form));
    showFormMessage(form, successText);
  } catch (error) {
    showFormErrors(form, error.fields ?? {});
    if (!form.querySelector("[aria-invalid]")) showFormMessage(form, error.message, true);
  } finally {
    button.disabled = false;
    // poruka vazi samo dok se forma ponovo ne menja
    form.addEventListener("input", () => showFormMessage(form, ""), { once: true });
  }
}
