import { el } from "./common-view.js";
import { getClock } from "../models/match-clock.js";

// Mali fudbalski elementi koje dele pocetna, stranica meca i stranica kluba:
// grb, dres sa brojem, stanje meca, ikonice dogadjaja i linkovi za mapu i kalendar. Izgled je u football.css.

// Boje dresa: glavna, druga i boja broja. Tim bez svog grba dobija boje iz skracenice,
// pa isti tim svuda izgleda isto. Nema zelene, jer grb stoji i na zelenom terenu.
const KITS = [
  ["#e2e8f0", "#334155", "#0b1120"],
  ["#facc15", "#1e3a8a", "#0b1120"],
  ["#9f1239", "#7dd3fc", "#ffffff"],
  ["#dc2626", "#f8fafc", "#ffffff"],
  ["#f97316", "#1f2937", "#0b1120"],
  ["#7dd3fc", "#f8fafc", "#0b1120"],
  ["#2563eb", "#f8fafc", "#ffffff"],
];
const CREST_PATTERNS = ["halves", "stripes", "sash"];

function hash(text) {
  return [...(text ?? "")].reduce((sum, char) => (sum * 41 + char.codePointAt(0)) % 9973, 7);
}

function applyKit(node, short) {
  const [main, second, number] = KITS[hash(short) % KITS.length];
  node.style.setProperty("--kit-main", main);
  node.style.setProperty("--kit-second", second);
  node.style.setProperty("--kit-number", number);
}

function createDrawnCrest(short) {
  const pattern = CREST_PATTERNS[hash(short) % CREST_PATTERNS.length];
  const crest = el("span", {
    className: `crest crest--drawn crest--${pattern}`,
    attrs: { "aria-hidden": "true" },
  });
  applyKit(crest, short);
  return crest;
}

// Grb tima; ime uvek stoji pored, pa je za citace ekrana samo ukras.
export function createCrest({ short, logo }) {
  if (!logo) return createDrawnCrest(short);
  const img = el("img", { className: "crest", attrs: { src: logo, alt: "" } });
  img.addEventListener("error", () => img.replaceWith(createDrawnCrest(short)));
  return img;
}

export function createShirt(short, number) {
  const shirt = el("span", { className: "shirt", text: String(number) });
  applyKit(shirt, short);
  return shirt;
}

// Satovi na stranici: jedan tajmer osvezava sve koji su trenutno prikazani.
const clockTicks = new WeakMap();
let clockTimer = null;

// format(clock) -> tekst; clock je null kad sat vise nema smisla, vidi getClock.
export function createClock(match, format, className = "") {
  const node = el("span", { className: `match-clock ${className}` });
  const tick = () => {
    node.textContent = format(getClock(match));
  };
  tick();
  clockTicks.set(node, tick);
  clockTimer ??= setInterval(
    () => document.querySelectorAll(".match-clock").forEach((clock) => clockTicks.get(clock)?.()),
    1000
  );
  return node;
}

const LIVE_STATE_LABELS = {
  END_FIRST_HALF: "1st half",
  START_SECOND_HALF: "Half-time",
  END_GAME: "2nd half",
  LOCK: "Not locked",
};

// "24'", "Half-time", "Full time"... Zakazan mec nema stanje (null).
// showMinute: false ispisuje "1st half" umesto minuta, tamo gde sat vec stoji pored.
export function createMatchState(match, { showMinute = true } = {}) {
  if (match.status === "SCHEDULED") return null;
  if (match.status === "PLAYED") return el("span", { className: "match-state", text: "Full time" });

  const label = LIVE_STATE_LABELS[match.nextGameStep];
  const className = "match-state match-state--live";
  if (!showMinute || !match.runningHalf) return el("span", { className, text: label });
  const state = el("span", { className });
  state.appendChild(createClock(match, (clock) => clock?.label ?? label));
  return state;
}

// Dogadjaji koji dele istu ikonicu razlikuju se kratkim dodatkom.
const EVENT_SUFFIXES = { OWN_GOAL: " OG", PENALTY: " P", MISSED_PENALTY: " missed P" };

export function createEventIcon(type) {
  return el("span", {
    className: `event-icon event-icon--${type.toLowerCase().replaceAll("_", "-")}`,
    attrs: { "aria-hidden": "true" },
  });
}

// Ikonica i minut, npr. zuti karton 20'
export function createEventBadge({ type, label, when }) {
  const badge = el("span", { className: "event-badge", attrs: { title: label } });
  badge.appendChild(createEventIcon(type));
  badge.appendChild(el("span", { className: "visually-hidden", text: label }));
  badge.append(`${when}${EVENT_SUFFIXES[type] ?? ""}`);
  return badge;
}

// Stadion otvara navigaciju, u novom tabu da stranica ostane otvorena.
export function createMapLink(match, text = match.stadium) {
  return el("a", {
    className: "action-link",
    text,
    attrs: { href: match.mapUrl, target: "_blank", rel: "noopener", title: "Open in Google Maps" },
  });
}

export function createCalendarLink(match) {
  return el("a", {
    className: "action-link",
    text: "Add to calendar",
    attrs: { href: match.calendarUrl, download: "" },
  });
}
