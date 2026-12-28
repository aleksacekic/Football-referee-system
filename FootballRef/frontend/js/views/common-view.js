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

// Otvoren tab stoji u adresi (/dashboard.html#past), pa na njemu ostaju i osvezavanje i povratak
// sa stranice meca. Poziva se posle initBottomNav, da i donja navigacija prati tab.
export function initTabMemory() {
  document.querySelectorAll("#mainTabs .nav-link").forEach((tab) => {
    tab.addEventListener("shown.bs.tab", () => {
      history.replaceState(history.state, "", `#${tab.id.replace("tab-", "")}`);
    });
  });
  document.getElementById(`tab-${location.hash.slice(1)}`)?.click();
}
