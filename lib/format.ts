/** The club keeps Tokyo time: reply dates close at midnight there. */
export function todayInTokyo() {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Tokyo" });
}

export function formatDate(iso: string, opts: Intl.DateTimeFormatOptions = {}) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    ...opts,
  });
}

/** "19:00" -> "7 pm", "19:30" -> "7:30 pm", "12:00" -> "12 noon". Null if not a 24-hour time. */
export function formatTime(hhmm: string): string | null {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(hhmm);
  if (!m) return null;
  const h = Number(m[1]);
  const min = m[2];
  if (h === 12 && min === "00") return "12 noon";
  if (h === 0 && min === "00") return "12 midnight";
  const hour12 = h % 12 || 12;
  return `${hour12}${min === "00" ? "" : `:${min}`} ${h < 12 ? "am" : "pm"}`;
}

/** The reverse of formatTime, for editing: "7:30 pm" -> "19:30". Null if it can't be read. */
export function parseTimeLabel(label: string): string | null {
  const t = label.trim().toLowerCase();
  if (t === "12 noon" || t === "noon") return "12:00";
  if (t === "12 midnight" || t === "midnight") return "00:00";
  const m = /^(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)$/.exec(t);
  if (!m) return null;
  const hour = Number(m[1]);
  const minute = m[2] ?? "00";
  if (hour < 1 || hour > 12 || Number(minute) > 59) return null;
  const h24 = (hour % 12) + (m[3] === "pm" ? 12 : 0);
  return `${String(h24).padStart(2, "0")}:${minute}`;
}
