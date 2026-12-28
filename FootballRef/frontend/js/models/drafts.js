// Nesacuvan tekst (izvestaj delegata, napomena sudije): prezivi slucajno zatvoren prozor i odlazak
// sa stranice meca. Postoji samo u ovom tabu browsera, a odjava ga brise.
const PREFIX = "draft:";

// null ako nacrta nema
export function getDraft(key) {
  return JSON.parse(sessionStorage.getItem(PREFIX + key));
}

export function setDraft(key, value) {
  sessionStorage.setItem(PREFIX + key, JSON.stringify(value));
}

export function removeDraft(key) {
  sessionStorage.removeItem(PREFIX + key);
}

export function clearDrafts() {
  Object.keys(sessionStorage)
    .filter((key) => key.startsWith(PREFIX))
    .forEach((key) => sessionStorage.removeItem(key));
}
