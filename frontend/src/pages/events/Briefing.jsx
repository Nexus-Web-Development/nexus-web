import { useEffect, useRef, useState } from "react";
import Clip from "../../components/Clip.jsx";
import { usePhone } from "../../lib/phone.js";
import { mediaOf } from "./moments.js";
import { EventLinks, Facts, Poster } from "./parts.jsx";

/** The event's poster, clip and photos, one at a time. */
function Viewer({ event }) {
  const media = mediaOf(event);
  const phone = usePhone();
  // A clip says the most about an event, so it goes first when there is one.
  // Phones start on a picture and load the clip only when it is chosen.
  const [index, setIndex] = useState(() =>
    Math.max(
      0,
      media.findIndex(({ video }) => Boolean(video) !== phone),
    ),
  );
  const shown = media[index];
  return (
    <figure>
      <div className="nx-brief-screen" key={index}>
        {shown?.video ? (
          <Clip
            className="nx-brief-clip"
            src={shown.video}
            poster={shown.src}
            onPhone
          />
        ) : (
          <Poster event={{ ...event, image: shown?.src }} />
        )}
      </div>
      {media.length > 1 && (
        <div className="nx-brief-strip" role="group" aria-label="Pictures">
          {media.map(({ kind, src }, i) => (
            <button
              key={i}
              type="button"
              aria-pressed={i === index}
              aria-label={`${kind}, ${i + 1} of ${media.length}`}
              onClick={() => setIndex(i)}
            >
              <img src={src} alt="" />
              {kind === "Clip" && <span aria-hidden="true">▶</span>}
            </button>
          ))}
        </div>
      )}
    </figure>
  );
}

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
        <Viewer key={event.key} event={event} />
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
          {event.summary && <p className="nx-ev-text">{event.summary}</p>}
          <Facts event={event} />
          {event.span && !over && (
            <div className="nx-actions">
              <EventLinks event={event} />
            </div>
          )}
          {event.recap_url && (
            <a
              className="nx-link nx-ev-more"
              href={event.recap_url}
              target="_blank"
              rel="noreferrer"
            >
              Watch the recap <span aria-hidden="true">↗</span>
            </a>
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
