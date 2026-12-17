import { useEffect, useMemo, useState } from "react";
import { imageUrl } from "../lib/api.js";
import { fallbackContent, getPageContent } from "../lib/content.js";
import { links } from "./home/data.js";
import "./events.css";

const JAIPUR_TZ = "Asia/Kolkata";

function jaipurTodayKey(nowMs = Date.now()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: JAIPUR_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(nowMs));
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${map.year}-${map.month}-${map.day}`;
}

function jaipurNowLabel(nowMs = Date.now()) {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: JAIPUR_TZ,
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(nowMs));
}

function parseJaipurTimestamp(value) {
  if (!value) return null;
  const raw = String(value).trim();
  if (!raw) return null;
  // Treat naive YYYY-MM-DD or YYYY-MM-DDTHH:mm strings as Jaipur time (IST).
  let iso = raw;
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    iso = `${raw}T23:59:59+05:30`;
  } else if (/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2})?$/.test(raw)) {
    iso = `${raw.replace(" ", "T")}+05:30`;
  }
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : null;
}

function formatJaipurDate(ms, fallbackText) {
  if (fallbackText) return fallbackText;
  if (!Number.isFinite(ms)) return "Date TBA (IST)";
  return `${new Intl.DateTimeFormat("en-IN", {
    timeZone: JAIPUR_TZ,
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(ms))} IST`;
}

function normalizeEvent(item, index, images = [], nowMs = Date.now()) {
  if (item && typeof item === "object") {
    const startMs = parseJaipurTimestamp(item.startsAt ?? item.date);
    const endMs = parseJaipurTimestamp(item.endsAt) ?? startMs;
    const isUpcoming =
      typeof item.upcoming === "boolean"
        ? item.upcoming
        : endMs !== null
          ? endMs >= nowMs
          : false;
    const regUrl = String(
      item.registrationUrl || item.registerUrl || item.link || "",
    ).trim();
    return {
      id: item.id || `event-${index}`,
      kicker: item.kicker || "Nexus Event",
      title: item.title || `Event ${index + 1}`,
      summary: item.summary || item.description || "",
      displayDate: formatJaipurDate(
        startMs,
        item.displayDate || (startMs === null ? item.date : ""),
      ),
      sortMs: startMs ?? 0,
      venue: item.venue || item.location || "",
      teamSize: item.teamSize || "",
      prizePool: item.prizePool || "",
      registrationUrl: /^https?:\/\//i.test(regUrl) ? regUrl : "",
      registrationLabel: item.registrationLabel || "Register",
      image: item.image
        ? String(item.image).startsWith("data:") ||
          String(item.image).startsWith("http") ||
          String(item.image).startsWith("/")
          ? item.image
          : imageUrl(item.image)
        : images[index]
          ? imageUrl(images[index])
          : "",
      imageAlt: item.imageAlt || "",
      isUpcoming,
    };
  }

  const text = String(item ?? "").trim();
  const [heading, ...rest] = text.split(/\s+[·—-]\s+/);
  return {
    id: `event-${index}`,
    kicker: "Nexus Event",
    title: heading || `Event ${index + 1}`,
    summary: rest.join(" · "),
    displayDate: "Schedule note (IST)",
    sortMs: 0,
    venue: "",
    teamSize: "",
    prizePool: "",
    registrationUrl: "",
    registrationLabel: "Register",
    image: images[index] ? imageUrl(images[index]) : "",
    imageAlt: "",
    isUpcoming: false,
  };
}

function EventCard({ event }) {
  const details = [
    event.displayDate,
    event.venue,
    event.teamSize,
    event.prizePool,
  ].filter(Boolean);
  return (
    <li className="nx-event-card">
      {event.image && (
        <div className="nx-event-media">
          <img
            src={event.image}
            alt={event.imageAlt}
            loading="lazy"
            width={640}
            height={360}
          />
        </div>
      )}
      <div className="nx-event-body">
        <div className="nx-event-kicker-row">
          <span className="nx-event-kicker">{event.kicker}</span>
          <span
            className={`nx-event-badge ${event.isUpcoming ? "is-upcoming" : "is-past"}`}
          >
            {event.isUpcoming ? "Upcoming" : "Past"}
          </span>
        </div>
        <h3>{event.title}</h3>
        {event.summary && <p className="nx-event-summary">{event.summary}</p>}
        {details.length > 0 && (
          <ul className="nx-event-meta" aria-label="Event details">
            {details.map((entry) => (
              <li key={entry}>{entry}</li>
            ))}
          </ul>
        )}
        {event.isUpcoming && event.registrationUrl && (
          <div className="nx-event-footer">
            <a
              className="nx-events-action"
              href={event.registrationUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              {event.registrationLabel}
            </a>
          </div>
        )}
      </div>
    </li>
  );
}

export default function Events() {
  const [content, setContent] = useState(null);
  const [filter, setFilter] = useState("all");
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    let active = true;
    let pending = false;

    async function refresh() {
      if (pending || document.hidden) return;
      pending = true;
      const result = await getPageContent("events");
      pending = false;
      if (active) {
        setContent((current) => result ?? current ?? fallbackContent.events);
        setNowMs(Date.now());
      }
    }

    refresh();
    document.addEventListener("visibilitychange", refresh);
    const timer = import.meta.env.VITE_API_URL
      ? setInterval(refresh, 30000)
      : null;

    return () => {
      active = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  const events = useMemo(() => {
    if (!content) return [];
    const items = Array.isArray(content.items) ? content.items : [];
    const images = Array.isArray(content.images) ? content.images : [];
    return items.map((item, idx) => normalizeEvent(item, idx, images, nowMs));
  }, [content, nowMs]);

  const upcoming = useMemo(
    () =>
      events.filter((e) => e.isUpcoming).sort((a, b) => a.sortMs - b.sortMs),
    [events],
  );

  const past = useMemo(
    () =>
      events.filter((e) => !e.isUpcoming).sort((a, b) => b.sortMs - a.sortMs),
    [events],
  );

  if (!content) return <p className="page-status">Loading…</p>;

  const showUpcoming = filter === "all" || filter === "upcoming";
  const showPast = filter === "all" || filter === "past";

  return (
    <section className="page nx-events" data-ist-date={jaipurTodayKey(nowMs)}>
      <div className="nx-events-head">
        <div>
          <p className="eyebrow">04 · Events</p>
          <h1>
            {content.title}
            <span className="nx-events-dot">.</span>
          </h1>
          <p className="page-intro">{content.description}</p>
        </div>
        <div
          className="nx-events-clock"
          aria-label="Reference timezone Jaipur time"
        >
          <span className="nx-events-clock-pulse" aria-hidden="true" />
          <span>Jaipur IST · {jaipurNowLabel(nowMs)}</span>
        </div>
      </div>

      <div className="nx-events-toolbar">
        <div className="nx-events-tabs" role="group" aria-label="Filter events">
          {[
            { id: "all", label: `All (${events.length})` },
            { id: "upcoming", label: `Upcoming (${upcoming.length})` },
            { id: "past", label: `Past (${past.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              className="nx-events-tab"
              aria-pressed={filter === tab.id}
              onClick={() => setFilter(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {showUpcoming && (
        <section
          className="nx-events-section"
          aria-labelledby="events-upcoming-heading"
        >
          <div className="nx-events-section-head">
            <h2 id="events-upcoming-heading">Upcoming in Jaipur time</h2>
            <span className="nx-events-count">{upcoming.length} scheduled</span>
          </div>
          {upcoming.length === 0 ? (
            <div className="nx-events-empty">
              <p>
                No upcoming events are open for registration yet. Follow{" "}
                <strong>@nexus_muj</strong> on Instagram or join Discord for the
                next event announcement and registration link.
              </p>
              <div className="nx-event-footer">
                <a
                  className="nx-events-action"
                  href={links.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Follow @nexus_muj
                </a>
                <a
                  className="nx-events-action is-secondary"
                  href={links.discord}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Join Discord
                </a>
              </div>
            </div>
          ) : (
            <ul className="nx-events-grid">
              {upcoming.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </ul>
          )}
        </section>
      )}

      {showPast && (
        <section
          className="nx-events-section"
          aria-labelledby="events-past-heading"
        >
          <div className="nx-events-section-head">
            <h2 id="events-past-heading">Past events</h2>
            <span className="nx-events-count">{past.length} archive</span>
          </div>
          {past.length === 0 ? (
            <div className="nx-events-empty">
              <p>No archived events recorded yet.</p>
            </div>
          ) : (
            <ul className="nx-events-grid">
              {past.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </ul>
          )}
        </section>
      )}
    </section>
  );
}
