import { getCurrentUser, logout } from "../services/auth-service.js";

// Header: ime prijavljenog korisnika.
export function initHeader() {
  const user = getCurrentUser();
  const fullName = `${user.firstName} ${user.lastName}`;
  document.querySelector(".user-name").textContent = fullName;
  document.querySelector(".user-avatar").alt = fullName;
}

// Logout: server brise kolacic prijave i vraca na login stranicu.
export function initLogout(selector = "#logoutLink") {
  document.querySelector(selector)?.addEventListener("click", async (e) => {
    e.preventDefault();
    try {
      await logout();
      location.replace("/");
    } catch {
      alert("Logout failed: the server is not available.");
    }
  });
}
