import { useEffect, useRef } from "react";
import {
  calendarUrl,
  dateLabel,
  hasDay,
  hasTime,
  timeLabel,
} from "../../lib/events.js";
import { links } from "../home/data.js";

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
  const date = dateLabel(event);
  const facts = [
    ["Date", date || "Not listed"],
    ["Day", date && !hasDay(event) && "To be announced"],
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

const Out = (props) => <a target="_blank" rel="noreferrer" {...props} />;

/** Registration and calendar links, for events that have not ended. */
export function EventLinks({ event }) {
  return (
    <>
      {event.registration_url && (
        <Out
          className="nx-btn"
          href={event.registration_url}
          aria-label={"Register for " + event.title}
        >
          Register <span aria-hidden="true">→</span>
        </Out>
      )}
      {hasDay(event) ? (
        <Out
          className="nx-btn nx-btn-ghost"
          href={calendarUrl(event)}
          aria-label={"Add " + event.title + " to Google Calendar"}
        >
          Add to calendar
        </Out>
      ) : (
        <Out
          className={"nx-btn" + (event.registration_url ? " nx-btn-ghost" : "")}
          href={links.instagram}
        >
          Get the date first <span aria-hidden="true">→</span>
        </Out>
      )}
    </>
  );
}

/** Counts to the start. An event without a clock time counts in days only. */
export function Countdown({ event }) {
  const cells = useRef(null);
  const { start } = event.span;
  const units = hasTime(event)
    ? ["Days", "Hours", "Min", "Sec"]
    : [hasDay(event) ? "Days" : "Days to " + dateLabel(event).split(" ")[0]];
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
