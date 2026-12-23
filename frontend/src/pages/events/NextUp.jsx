import { useState } from "react";
import { shortDate, timeLabel } from "../../lib/events.js";
import Lock from "./Lock.jsx";
import Torch from "./Torch.jsx";
import { Countdown, EventLinks, Facts } from "./parts.jsx";

function Stage({ event, now, still, onOpen }) {
  const [lit, setLit] = useState(false);
  const [solved, setSolved] = useState(false);
  const live = event.span.start <= now;
  return (
    <article className={"nx-next" + (solved ? " is-solved" : "")}>
      <div className="nx-next-body">
        <p className="nx-ev-state nx-mono">
          <i className={live ? "is-live" : undefined} aria-hidden="true" />
          {live ? "Happening now" : "Upcoming"}
        </p>
        <h3>{event.title}</h3>
        {event.summary && <p className="nx-ev-text">{event.summary}</p>}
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
        {event.lock_code && (
          <Lock
            event={event}
            open={solved}
            onOpen={() => {
              setSolved(true);
              setLit(true);
            }}
          />
        )}
      </div>
      <figure>
        <Torch event={event} lit={lit} still={still} />
        {event.image && (
          <button
            type="button"
            className="nx-ev-pill"
            aria-pressed={lit}
            onClick={() => setLit(!lit)}
          >
            {lit ? "Lights off" : "Lights on"}
          </button>
        )}
      </figure>
    </article>
  );
}

/** The next event in full, with everything after it listed below. */
export default function NextUp({ events, now, still, onOpen }) {
  const [picked, setPicked] = useState(null);
  const event = events.find(({ key }) => key === picked) ?? events[0];
  return (
    <div data-reveal>
      <Stage
        key={event.key + event.title}
        event={event}
        now={now}
        still={still}
        onOpen={onOpen}
      />
      {events.length > 1 && (
        <ol className="nx-queue" aria-label="Scheduled events">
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
                <strong>{item.title}</strong>
                <small className="nx-mono">
                  {[shortDate(item), timeLabel(item)]
                    .filter(Boolean)
                    .join(" · ")}
                </small>
              </button>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
