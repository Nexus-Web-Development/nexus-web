/** Event dates. Everything is Jaipur time, wherever the visitor is. */

const ZONE = "Asia/Kolkata";
const DAY = 86400000;
const dateOnly = (value) => value.length === 10;
const dayStart = (day) => Date.parse(day + "T00:00:00+05:30");
const jaipurDay = (ms) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: ZONE }).format(ms);

/** Start and end in milliseconds, or null when no date is set. */
export function span({ starts_at, ends_at }) {
  if (!starts_at) return null;
  const start = dateOnly(starts_at)
    ? dayStart(starts_at)
    : Date.parse(starts_at);
  // Without an end time, an event runs until its last day is over in Jaipur.
  const last = ends_at ?? jaipurDay(start);
  const end = dateOnly(last) ? dayStart(last) + DAY : Date.parse(last);
  return { start, end };
}

/** Upcoming is soonest first, past is latest first. */
export function sortEvents(events, now) {
  const dated = events
    .map((event) => ({ ...event, span: span(event) }))
    .filter((event) => event.span);
  return {
    upcoming: dated
      .filter((event) => event.span.end > now)
      .sort((a, b) => a.span.start - b.span.start),
    past: dated
      .filter((event) => event.span.end <= now)
      .sort((a, b) => b.span.start - a.span.start),
    undated: events.filter((event) => !event.starts_at),
  };
}

const format = (ms, options) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: ZONE, ...options }).format(ms);

export const dayLabel = (ms) =>
  format(ms, { weekday: "short", day: "numeric", month: "short" });

export function dateLabel(event) {
  const range = span(event);
  if (!range) return "";
  const full = { day: "numeric", month: "long", year: "numeric" };
  const first = format(range.start, full);
  // An event that ends at midnight belongs to the day before.
  const last = format(range.end - 1, full);
  return first === last ? first : first + " – " + last;
}

export function timeLabel({ starts_at, ends_at }) {
  if (!starts_at || dateOnly(starts_at)) return "";
  const time = (value) =>
    format(Date.parse(value), {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  const end = ends_at && !dateOnly(ends_at) ? " – " + time(ends_at) : "";
  return time(starts_at) + end + " IST";
}

export function calendarUrl(event) {
  const { start, end } = span(event);
  const stamp = dateOnly(event.starts_at)
    ? (ms) => jaipurDay(ms).replaceAll("-", "")
    : (ms) => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, "");
  return (
    "https://calendar.google.com/calendar/render?" +
    new URLSearchParams({
      action: "TEMPLATE",
      text: event.title,
      dates: stamp(start) + "/" + stamp(end),
      details: event.summary ?? "",
      location: event.venue ?? "",
    })
  );
}

/** Year and month (0–11) in Jaipur. */
export function monthOf(ms) {
  const [year, month] = jaipurDay(ms).split("-").map(Number);
  return { year, month: month - 1 };
}

/** True when the editor gave a clock time, not only a day. */
export const hasTime = ({ starts_at }) =>
  Boolean(starts_at) && !dateOnly(starts_at);

/** The name used in a link to one event, such as ?event=among-us. */
export const slugOf = (title) =>
  title
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "");
