import { useEffect, useRef, useState } from "react";
import { EventLinks, Facts, Poster } from "./parts.jsx";

/** One event in full. The browser's own dialog keeps focus inside it. */
export default function Briefing({ event, now, onStep, onClose }) {
  const dialog = useRef(null);
  const [copied, setCopied] = useState(null);

  useEffect(() => {
    const node = dialog.current;
    const opener = document.activeElement;
    node.showModal();
    document.documentElement.classList.add("nx-lock");
    return () => {
      document.documentElement.classList.remove("nx-lock");
      node.close();
      // The dialog is already off the page here, so return focus by hand.
      opener?.focus({ preventScroll: true });
    };
  }, []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(event.key);
    } catch {
      setCopied(null);
    }
  }

  function steer({ key }) {
    if (key === "ArrowLeft") onStep?.(-1);
    if (key === "ArrowRight") onStep?.(1);
  }

  const over = event.span && event.span.end <= now;
  const state = !event.span
    ? "Date not listed"
    : over
      ? "Completed"
      : event.span.start <= now
        ? "Happening now"
        : "Upcoming";

  return (
    <dialog
      ref={dialog}
      className="nx-brief"
      aria-labelledby="brief-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === dialog.current && onClose()}
      onKeyDown={steer}
    >
      <div className="nx-brief-grid">
        <figure>
          <Poster key={event.key} event={event} />
        </figure>
        <div className="nx-brief-body">
          <div className="nx-brief-top">
            <p className="nx-ev-state nx-mono">
              <i className={over ? "is-over" : undefined} aria-hidden="true" />
              {state}
            </p>
            <button
              type="button"
              className="nx-ev-pill nx-mono"
              onClick={onClose}
            >
              Close
            </button>
          </div>
          <h2 id="brief-title">{event.title}</h2>
          {event.summary && <p className="nx-deck-text">{event.summary}</p>}
          <Facts event={event} />
          {event.span && !over && (
            <div className="nx-actions">
              <EventLinks event={event} />
            </div>
          )}
          <div className="nx-brief-foot">
            <button type="button" className="nx-ev-pill nx-mono" onClick={copy}>
              {copied === event.key ? "Link copied" : "Copy link"}
            </button>
            {onStep && (
              <div>
                <button
                  type="button"
                  className="nx-ev-pill nx-mono"
                  onClick={() => onStep(-1)}
                  aria-label="Previous event"
                >
                  ←
                </button>
                <button
                  type="button"
                  className="nx-ev-pill nx-mono"
                  onClick={() => onStep(1)}
                  aria-label="Next event"
                >
                  →
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </dialog>
  );
}
