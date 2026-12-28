// Server salje vreme u UTC; svuda se prikazuje vreme u Srbiji.
const formatter = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/Belgrade",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

// { date: "2026-12-08", time: "15:00" }
export function toLocalDateTime(value) {
  const [date, time] = formatter.format(new Date(value)).split(" ");
  return { date, time };
}

// Datum "2026-12-08" za prikaz: "8 Dec 2026", "Tue 8 Dec", "Tuesday 8 December".
function dateFormat(options) {
  const format = new Intl.DateTimeFormat("en-GB", options);
  return (isoDate) => format.format(new Date(`${isoDate}T00:00`)).replace(",", "");
}

export const formatDate = dateFormat({ day: "numeric", month: "short", year: "numeric" });
export const formatShortDate = dateFormat({ weekday: "short", day: "numeric", month: "short" });
export const formatDay = dateFormat({ weekday: "long", day: "numeric", month: "long" });

export function todayIso() {
  return toLocalDateTime(Date.now()).date;
}
