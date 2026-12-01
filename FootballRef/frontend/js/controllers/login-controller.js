import { loadSession, login, getHomePage } from "../services/auth-service.js";

const form = document.querySelector(".login-form");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const submitBtn = form.querySelector("button[type=submit]");
const errorEl = document.getElementById("loginError");

const ERROR_MESSAGES = {
  0: "The server is not available. Try again later.",
  400: "Enter your email and password.",
  401: "Wrong email or password.",
  429: "Too many attempts. Try again in a minute.",
};

function showError(error) {
  errorEl.textContent = ERROR_MESSAGES[error.status] ?? "Login failed. Try again.";
  errorEl.hidden = false;
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  submitBtn.disabled = true;
  try {
    await login(emailInput.value, passwordInput.value);
    location.replace(getHomePage());
  } catch (error) {
    showError(error);
    passwordInput.value = "";
    submitBtn.disabled = false;
  }
});

form.addEventListener("input", () => {
  errorEl.hidden = true;
});

// Ako je korisnik vec prijavljen, nema potrebe za login stranicom.
try {
  if (await loadSession()) location.replace(getHomePage());
} catch (error) {
  showError(error);
}
