/**
 * RECORD 03, the next drop. `date` stays null until DUGAZI confirms it: the film title card and the /drop countdown
 * then show "DATE TBC". Set it as an ISO time with the IST offset, e.g. "2027-01-24T19:00:00+05:30".
 */
export const DROP = {
  name: "RECORD 03",
  season: "SS '26",
  date: null as string | null,
};

/** "24 · 01 · 2027" for the title card, or null while the date is not set. */
export function dropDate() {
  if (!DROP.date) return null;
  // Mumbai time on server and client alike, so the server render matches the browser's
  const f = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", day: "2-digit", month: "2-digit", year: "numeric" });
  return f.format(new Date(DROP.date)).split("/").join(" · ");
}
