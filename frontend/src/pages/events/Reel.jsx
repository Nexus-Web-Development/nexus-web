import { useState } from "react";

/** Enough copies to fill half the strip, so the loop never shows a gap. */
const MIN_TILES = 8;

function Tile({ event, copy, onOpen }) {
  return (
    <button
      type="button"
      className="nx-reel-tile"
      onClick={() => onOpen(event)}
      tabIndex={copy ? -1 : undefined}
      aria-label={"Open " + event.title}
    >
      {event.image ? (
        <img src={event.image} alt="" />
      ) : (
        <span className="nx-reel-blank">{event.title}</span>
      )}
    </button>
  );
}

function Row({ events, reverse, copy, onOpen }) {
  const repeats = Math.ceil(MIN_TILES / events.length);
  const half = Array.from({ length: repeats }, () => events).flat();
  const strip = [...half, ...half];
  return (
    <ul className={"nx-reel-row" + (reverse ? " is-reverse" : "")}>
      {strip.map((event, index) => {
        const extra = copy || index >= events.length;
        return (
          <li key={index} aria-hidden={extra || undefined}>
            <Tile event={event} copy={extra} onOpen={onOpen} />
          </li>
        );
      })}
    </ul>
  );
}

/** Two tilted rows of event posters. Each one opens its briefing. */
export default function Reel({ events, onOpen }) {
  const [paused, setPaused] = useState(false);
  const half = Math.ceil(events.length / 2);
  const shifted = [...events.slice(half), ...events.slice(0, half)];
  return (
    <section
      className={"nx-reel" + (paused ? " is-paused" : "")}
      aria-label="Event posters"
    >
      <div className="nx-reel-view">
        <div className="nx-reel-tilt">
          <Row events={events} onOpen={onOpen} />
          <Row events={shifted} reverse copy onOpen={onOpen} />
        </div>
      </div>
      <div className="nx-wrap nx-reel-bar nx-mono">
        <p>Choose a poster to open its briefing</p>
        <button
          type="button"
          className="nx-ev-pill"
          onClick={() => setPaused(!paused)}
        >
          {paused ? "Play reel" : "Pause reel"}
        </button>
      </div>
    </section>
  );
}
