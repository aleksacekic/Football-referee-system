// Helper za kreiranje DOM elemenata — koriste ga svi view fajlovi
export function el(tag, opts = {}) {
  const e = document.createElement(tag);
  if (opts.className) e.className = opts.className;
  if (opts.text) e.textContent = opts.text;
  if (opts.html) e.innerHTML = opts.html;
  if (opts.attrs) {
    Object.entries(opts.attrs).forEach(([k, v]) => e.setAttribute(k, v));
  }
  return e;
}

// Natpisi za sledeci korak sudije (nextStep sa servera).
const GAME_STEP_LABELS = {
  START_FIRST_HALF: "START GAME",
  END_FIRST_HALF: "END 1st HALF",
  START_SECOND_HALF: "START 2nd HALF",
  END_GAME: "END GAME",
  LOCK: "LOCK MATCH AS PLAYED",
};

// Dugme za sledeci korak meca. Vraca null ako nema koraka ili korisnik nema dozvolu.
// Isto dugme koriste tab "My scheduled matches" i modal sa dashboard-a.
// onGameStep(matchId, step) — async; ako baci gresku, poruka se ispise ispod dugmeta.
export function createGameStepButton(matchDetails, onGameStep) {
  if (!matchDetails.canRunNextStep) return null;
  const step = matchDetails.nextGameStep;

  const wrap = el("div", { className: "game-step" });
  const btn = el("button", {
    className: "start-game-button",
    text: GAME_STEP_LABELS[step],
    attrs: { type: "button", "data-game-step": step },
  });
  const errorEl = el("p", { className: "form-error", attrs: { role: "alert", hidden: "" } });
  wrap.appendChild(btn);
  wrap.appendChild(errorEl);

  btn.addEventListener("click", async () => {
    btn.disabled = true;
    errorEl.hidden = true;
    try {
      await onGameStep(matchDetails.id, step);
    } catch (error) {
      errorEl.textContent = error.message;
      errorEl.hidden = false;
    } finally {
      btn.disabled = false;
    }
  });
  return wrap;
}

// Poruka o gresci na dnu stranice (npr. server nije dostupan).
export function showPageError(message) {
  hidePageError();
  document.body.appendChild(el("div", { className: "page-error", text: message, attrs: { role: "alert" } }));
}

export function hidePageError() {
  document.querySelector(".page-error")?.remove();
}

// Element sa data-tab="#neki-id" samo "klikne" pravi skriveni Bootstrap tab.
export function bindTabProxy(rootEl) {
  if (!rootEl) return;
  rootEl.addEventListener("click", (e) => {
    const link = e.target.closest("[data-tab]");
    if (!link) return;
    const realTab = document.querySelector(link.dataset.tab);
    if (realTab) realTab.click();
  });
}

// Sinhronizuje "active" klasu na bottom nav-u kad se top tab promeni.
// Ostaje korisno cak i posle uklanjanja hamburger sidebar-a, jer desktop
// korisnik moze da smanji prozor i tako "predje" na mobilni prikaz —
// bottom nav mora da zna koji je tab trenutno aktivan.
function syncBottomNavState() {
  const headerTabs = document.querySelectorAll("#mainTabs .nav-link");
  const bottomLinks = document.querySelectorAll("#bottomNav [data-tab]");

  headerTabs.forEach((tab) => {
    tab.addEventListener("shown.bs.tab", () => {
      const id = `#${tab.id}`;
      bottomLinks.forEach((l) =>
        l.classList.toggle("active", l.dataset.tab === id)
      );
    });
  });
}

export function initBottomNav() {
  syncBottomNavState();
  const bottomNav = document.getElementById("bottomNav");
  bindTabProxy(bottomNav);
}
