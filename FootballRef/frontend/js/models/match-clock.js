import { serverNow } from "../api/api-client.js";

// Sat poluvremena koje je u toku. Nista se ne cuva: racuna se od pocetka
// poluvremena po vremenu servera, pa je isti na svakom uredjaju i posle osvezavanja.

const MAX_ADDED_MINUTES = 30; // koliko nadoknade prima server

const formatTime = (seconds) =>
  `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

// { time: "45:00 +1:20", label: "45+2'", minute: 45, addedMinute: 2 }
// null ako nijedno poluvreme ne traje ili je zaboravljeno da se zavrsi.
export function getClock({ runningHalf, halfLength }) {
  if (!runningHalf) return null;
  const seconds = Math.max(0, Math.floor((serverNow() - Date.parse(runningHalf.startedAt)) / 1000));
  const over = seconds - halfLength * 60;
  if (over >= MAX_ADDED_MINUTES * 60) return null;

  const start = runningHalf.phase === "FIRST_HALF" ? 0 : halfLength;
  const end = start + halfLength;
  // Minut koji traje: u 0:30 je prvi, u 45:10 je 45+1.
  if (over < 0) {
    const minute = start + Math.floor(seconds / 60) + 1;
    return { time: formatTime(start * 60 + seconds), label: `${minute}'`, minute, addedMinute: null };
  }
  const addedMinute = Math.floor(over / 60) + 1;
  return { time: `${end}:00 +${formatTime(over)}`, label: `${end}+${addedMinute}'`, minute: end, addedMinute };
}
