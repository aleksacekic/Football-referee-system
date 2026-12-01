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

export function todayIso() {
  return toLocalDateTime(Date.now()).date;
}
