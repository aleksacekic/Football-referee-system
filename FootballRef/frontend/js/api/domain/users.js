import { loadTable, saveTable } from "./storage.js";

// Lazni profili dok profil ne predje na server. Prijava vec ide preko servera,
// pa id-jevi i uloge moraju biti isti kao u bazi (DevSeeder.cs).
const seed = [
  { id: 1, firstName: "Admin", lastName: "System", email: "admin@system.com", phone: null, role: "ADMIN", photo: null },
  {
    id: 2,
    firstName: "Marko",
    lastName: "Marković",
    email: "marko.ref@fss.rs",
    phone: "+38163123456",
    role: "REFEREE",
    inactivityFrom: null,
    inactivityTo: null,
    inactivityReason: null,
    photo: null,
  },
  {
    id: 3,
    firstName: "Babo",
    lastName: "Bajković",
    email: "marko.ref111@fss.rs",
    phone: "+38167777777",
    role: "REFEREE",
    inactivityFrom: null,
    inactivityTo: null,
    inactivityReason: null,
    photo: null,
  },
  { id: 4, firstName: "Dragan", lastName: "Delegatović", email: "delegat@fss.rs", phone: null, role: "DELEGATE", photo: null },
  {
    id: 5,
    firstName: "Aleksa",
    lastName: "Cekić",
    email: "aleksa@club.com",
    phone: "+38164111222",
    role: "CLUB_REPRESENTATIVE",
    teamId: 1,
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
