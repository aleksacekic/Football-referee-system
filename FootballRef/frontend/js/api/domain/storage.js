// Cuva "tabele" lazne baze u sessionStorage, da izmene prezive prelazak na drugu
// stranicu i osvezavanje. Brise se zatvaranjem taba. Nestaje kad dodje backend.
const PREFIX = "footballref.db.";
const seeds = new Map();

// Vraca sacuvane redove, ili pocetne podatke (seed) ako nista nije sacuvano.
// Ako se seed u kodu promeni, stara sacuvana verzija se odbacuje.
export function loadTable(name, seed) {
  const seedJson = JSON.stringify(seed);
  seeds.set(name, seedJson);
  try {
    const saved = JSON.parse(sessionStorage.getItem(PREFIX + name));
    if (saved?.seed === seedJson) return saved.rows;
  } catch {
    // sessionStorage nije dostupan — radimo samo u memoriji
  }
  return seed;
}

export function saveTable(name, rows) {
  try {
    sessionStorage.setItem(PREFIX + name, JSON.stringify({ seed: seeds.get(name), rows }));
  } catch {
    // isto kao gore
  }
}
