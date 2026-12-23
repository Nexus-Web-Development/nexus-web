import { useState } from "react";
import { dayLabel, timeLabel } from "../../lib/events.js";
import { Countdown, EventLinks, Facts, Poster } from "./parts.jsx";

/** The chosen upcoming event, beside the list of everything scheduled. */
export default function Deck({ events, now, onOpen }) {
  const [picked, setPicked] = useState(null);
  const event = events.find(({ key }) => key === picked) ?? events[0];
  const live = event.span.start <= now;
  return (
    <div className="nx-deck" data-reveal>
      <article className="nx-deck-stage" key={event.key}>
        <Poster event={event} />
        <div className="nx-deck-body">
          <p className="nx-ev-state nx-mono">
            <i className={live ? "is-live" : undefined} aria-hidden="true" />
            {live ? "Happening now" : "Upcoming"}
          </p>
          <h3>{event.title}</h3>
          {event.summary && <p className="nx-deck-text">{event.summary}</p>}
          <Facts event={event} />
          {!live && <Countdown event={event} />}
          <div className="nx-actions">
            <EventLinks event={event} />
            <button
              type="button"
              className="nx-link nx-ev-more"
              onClick={() => onOpen(event)}
            >
              Open briefing
            </button>
          </div>
        </div>
      </article>
      {events.length > 1 && (
        <div className="nx-deck-queue">
          <p className="nx-mono">Launch manifest</p>
          <ol>
            {events.map((item, index) => (
              <li key={item.key}>
                <button
                  type="button"
                  aria-pressed={item === event}
                  onClick={() => setPicked(item.key)}
                >
                  <span className="nx-mono" aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span>
                    <strong>{item.title}</strong>
                    <small className="nx-mono">
                      {[dayLabel(item.span.start), timeLabel(item), item.venue]
                        .filter(Boolean)
                        .join(" · ")}
                    </small>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
