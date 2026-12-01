import { loadTable, saveTable } from "./storage.js";

// Korisnici sistema. Email mora biti jedinstven — po njemu se (za sada lazno) prijavljuje.
// Uloge: referee | club-representative | super-admin
const seed = [
  {
    id: 1,
    firstName: "Aleksa",
    lastName: "Cekić",
    email: "aleksa@club.com",
    phone: "+38164111222",
    role: "club-representative",
    teamId: 1,
    photo: null, // slika jos ne postoji u assets/
  },
  {
    id: 2,
    firstName: "Marko",
    lastName: "Marković",
    email: "marko.ref@fss.rs",
    phone: "+38163123456",
    role: "referee",

    // referee availability
    inactivityFrom: "2025-03-10",
    inactivityTo: "2025-03-20",
    inactivityReason: "Injury",
    photo: null, // slika jos ne postoji u assets/
  },
  {
    id: 3,
    firstName: "Admin",
    lastName: "System",
    email: "admin@system.com",
    phone: null,
    role: "super-admin",
    photo: null,
  },
  // id 4 je bio duplikat korisnika 1 (isti email) — obrisan
  {
    id: 5,
    firstName: "Babo",
    lastName: "Bajkovic",
    email: "marko.ref111@fss.rs",
    phone: "+38167777777",
    role: "referee",

    // referee availability
    inactivityFrom: "2025-03-10",
    inactivityTo: "2025-03-20",
    inactivityReason: "State briga",
    photo: null, // slika jos ne postoji u assets/
  },
  {
    id: 6,
    firstName: "Admin1",
    lastName: "System1",
    email: "admin1@system.com",
    phone: null,
    role: "super-admin",
    photo: null,
  },
];

export const users = loadTable("users", seed);

export function updateUser(id, changes) {
  const user = users.find((u) => u.id === id);
  if (!user) return null;
  Object.assign(user, changes);
  saveTable("users", users);
  return user;
}
