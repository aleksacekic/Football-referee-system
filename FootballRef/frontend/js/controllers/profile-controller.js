import { loadCurrentUserProfile, saveCurrentUserProfile } from "../models/user-model.js";
import { getHomePage } from "../services/auth-service.js";
import { renderProfile } from "../views/profile-view.js";
import { readForm, showFormErrors, showFormMessage } from "../views/form-view.js";

export function initProfile() {
  const form = document.getElementById("profileForm");
  document.getElementById("backLink").href = getHomePage();
  renderProfile(loadCurrentUserProfile());

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const { profile, errors } = saveCurrentUserProfile(readForm(form));
    showFormErrors(form, errors);
    if (Object.keys(errors).length > 0) {
      showFormMessage(form, "");
      return;
    }
    renderProfile(profile);
    showFormMessage(form, "Changes saved.");
  });

  // Cancel vraca poslednje sacuvane vrednosti
  document.getElementById("cancelProfile").addEventListener("click", () => {
    showFormErrors(form, {});
    showFormMessage(form, "");
    renderProfile(loadCurrentUserProfile());
  });

  form.addEventListener("input", () => showFormMessage(form, ""));
}
