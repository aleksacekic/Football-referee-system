import {
  loadProfile,
  saveProfile,
  changePassword,
  addUnavailability,
  removeUnavailability,
} from "../models/user-model.js";
import { todayIso } from "../models/dates.js";
import { getCurrentUser, getHomePage } from "../services/auth-service.js";
import { showPageError, hidePageError } from "../views/common-view.js";
import { showFormErrors, showFormMessage, submitForm } from "../views/form-view.js";
import { renderProfile, renderUnavailabilities } from "../views/profile-view.js";

let profile = null; // poslednje sacuvano stanje sa servera

function initPersonalForm() {
  const form = document.getElementById("profileForm");
  renderProfile(profile);

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    submitForm(form, "Changes saved.", async (data) => {
      profile = await saveProfile(data);
      renderProfile(profile);
    });
  });

  // Cancel vraca poslednje sacuvane vrednosti
  document.getElementById("cancelProfile").addEventListener("click", () => {
    showFormErrors(form, {});
    showFormMessage(form, "");
    renderProfile(profile);
  });
}

// Samo sudije: periodi kad ne mogu da sude.
function initUnavailability() {
  const form = document.getElementById("unavailabilityForm");
  const { dateFrom, dateTo } = form.elements;
  const today = todayIso();
  const nextYear = `${Number(today.slice(0, 4)) + 1}${today.slice(4)}`;
  [dateFrom, dateTo].forEach((input) => {
    input.min = today;
    input.max = nextYear;
  });

  document.getElementById("unavailabilitySection").hidden = false;
  renderUnavailabilities(profile.unavailabilities);

  // Najcesce je u pitanju jedan dan
  dateFrom.addEventListener("change", () => {
    if (!dateTo.value || dateTo.value < dateFrom.value) dateTo.value = dateFrom.value;
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    submitForm(form, "Inactivity added.", async (data) => {
      profile = await addUnavailability(data);
      renderUnavailabilities(profile.unavailabilities);
      form.reset();
    });
  });

  document.getElementById("unavailabilityList").addEventListener("click", async (e) => {
    const button = e.target.closest("[data-period-id]");
    if (!button) return;
    button.disabled = true;
    showFormMessage(form, "");
    try {
      profile = await removeUnavailability(button.dataset.periodId);
      renderUnavailabilities(profile.unavailabilities);
      hidePageError();
    } catch (error) {
      button.disabled = false;
      showPageError(error.message);
    }
  });
}

function initPasswordForm() {
  const form = document.getElementById("passwordForm");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    submitForm(form, "Password changed. Other devices are logged out.", async (data) => {
      await changePassword(data);
      form.reset();
    });
  });
}

export async function initProfile() {
  document.getElementById("backLink").href = getHomePage();
  try {
    profile = await loadProfile();
  } catch (error) {
    showPageError(error.message);
    return;
  }

  initPersonalForm();
  if (getCurrentUser().role === "REFEREE") initUnavailability();
  initPasswordForm();
  document.getElementById("profileContent").hidden = false; // tek kad forme rade
}
