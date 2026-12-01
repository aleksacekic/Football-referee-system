const AVATAR_PLACEHOLDER = "/assets/images/avatar-placeholder.jpg";

// Popunjava zaglavlje i formu podacima korisnika.
export function renderProfile(profile) {
  document.getElementById("profileName").textContent = `${profile.firstName} ${profile.lastName}`;
  document.getElementById("profileEmail").textContent = profile.email;
  document.getElementById("profileAvatar").src = profile.photo || AVATAR_PLACEHOLDER;

  const form = document.getElementById("profileForm");
  [...form.elements].forEach((input) => {
    if (input.name) input.value = profile[input.name] ?? "";
  });

  // Planirana neaktivnost postoji samo za sudije. Iskljucen fieldset ne ulazi u podatke forme.
  const inactivity = document.getElementById("inactivitySection");
  inactivity.hidden = profile.role !== "referee";
  inactivity.disabled = inactivity.hidden;
}
