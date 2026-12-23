import { useEffect, useRef } from "react";
import {
  calendarUrl,
  dateLabel,
  hasTime,
  timeLabel,
} from "../../lib/events.js";

/** Shows the whole poster, with a blurred copy filling the frame behind it. */
export function Poster({ event }) {
  if (!event.image)
    return (
      <span className="nx-poster nx-poster-blank" aria-hidden="true">
        {event.title.charAt(0)}
      </span>
    );
  return (
    <span className="nx-poster">
      <img src={event.image} alt="" loading="lazy" />
      <img src={event.image} alt="" loading="lazy" />
    </span>
  );
}

export function Facts({ event }) {
  const facts = [
    ["Date", dateLabel(event) || "Not listed"],
    ["Time", timeLabel(event)],
    ["Venue", event.venue],
  ].filter(([, value]) => value);
  return (
    <dl className="nx-ev-facts">
      {facts.map(([name, value]) => (
        <div key={name}>
          <dt className="nx-mono">{name}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Registration and calendar links, for events that have not ended. */
export function EventLinks({ event }) {
  return (
    <>
      {event.registration_url && (
        <a
          className="nx-btn"
          href={event.registration_url}
          target="_blank"
          rel="noreferrer"
          aria-label={"Register for " + event.title}
        >
          Register <span aria-hidden="true">→</span>
        </a>
      )}
      <a
        className="nx-btn nx-btn-ghost"
        href={calendarUrl(event)}
        target="_blank"
        rel="noreferrer"
        aria-label={"Add " + event.title + " to Google Calendar"}
      >
        Add to calendar
      </a>
    </>
  );
}

/** Counts to the start. An event without a clock time counts in days only. */
export function Countdown({ event }) {
  const cells = useRef(null);
  const { start } = event.span;
  const units = hasTime(event) ? ["Days", "Hours", "Min", "Sec"] : ["Days"];
  useEffect(() => {
    const tick = () => {
      const left = Math.max(0, Math.floor((start - Date.now()) / 1000));
      const values = [
        Math.floor(left / 86400),
        Math.floor(left / 3600) % 24,
        Math.floor(left / 60) % 60,
        left % 60,
      ];
      [...(cells.current?.children ?? [])].forEach((cell, i) => {
        const text = String(values[i]).padStart(2, "0");
        if (cell.firstChild.textContent !== text)
          cell.firstChild.textContent = text;
      });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [start]);
  return (
    <div className="nx-count" ref={cells} aria-hidden="true">
      {units.map((unit) => (
        <p key={unit}>
          <b>00</b>
          <span className="nx-mono">{unit}</span>
        </p>
      ))}
    </div>
  );
}
