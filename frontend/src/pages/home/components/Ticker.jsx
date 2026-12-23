import { useState } from "react";
import { Link } from "react-router-dom";
import JumpLink from "../../../components/JumpLink.jsx";
import { fallbackContent } from "../../../lib/content.js";
import { channelIcons } from "../../contact/channelIcons.js";
import amongUs from "../assets/events/among-us-thumb.webp";
import escapeRoom from "../assets/events/escape-room-thumb.webp";
import sherlock from "../assets/events/sherlock-thumb.webp";
import upsideDown from "../assets/events/upside-down-banner-thumb.webp";
import { links } from "../data.js";
import NexusSymbol from "./NexusSymbol.jsx";

/**
 * Editors write plain text, so the artwork and link follow from the words.
 * An update that matches nothing gets the Nexus mark.
 */
const looks = [
  { match: /escape room/i, art: [escapeRoom], to: "/events" },
  {
    match: /among us|sherlock|techideate/i,
    art: [amongUs, sherlock],
    to: "#nx-dispatch",
  },
  { match: /upside down|stranger/i, art: [upsideDown], to: "#nx-dispatch" },
  { match: /@nexus_muj|instagram/i, icon: "instagram", to: links.instagram },
  { match: /linkedin/i, icon: "linkedin", to: links.linkedin },
  { match: /discord/i, icon: "discord", to: links.discord },
  { match: /team|heads|crew/i, to: "/team" },
];

const Glyph = ({ path }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={path} />
  </svg>
);

function Update({ text }) {
  const look = looks.find(({ match }) => match.test(text)) || {};
  const [title, ...rest] = text.split(" · ");
  const body = (
    <>
      <span className={"nx-tick-art" + (look.icon ? ` is-${look.icon}` : "")}>
        {look.art ? (
          look.art.map((src) => <img key={src} src={src} alt="" />)
        ) : look.icon ? (
          <Glyph path={channelIcons[look.icon]} />
        ) : (
          <NexusSymbol dotScale={1.6} />
        )}
      </span>
      <span className="nx-tick-text">
        <strong>{title}</strong>
        {rest.length > 0 && <span>{rest.join(" · ")}</span>}
      </span>
      {look.to && (
        <span className="nx-tick-go" aria-hidden="true">
          {look.to.startsWith("http") ? "↗" : "→"}
        </span>
      )}
    </>
  );
  const props = { className: "nx-tick" };
  if (!look.to) return <span className="nx-tick">{body}</span>;
  if (look.to.startsWith("#"))
    return (
      <JumpLink to={look.to.slice(1)} {...props}>
        {body}
      </JumpLink>
    );
  if (look.to.startsWith("/"))
    return (
      <Link to={look.to} {...props}>
        {body}
      </Link>
    );
  return (
    <a href={look.to} target="_blank" rel="noreferrer" {...props}>
      {body}
    </a>
  );
}

/** One line of updates that glides on its own and rests under the pointer. */
export default function Ticker({ items }) {
  const [paused, setPaused] = useState(false);
  const list = items.length ? items : fallbackContent.home.items;
  // The copies only fill the loop, so they are inert.
  const copies = [0, 1, 2].map((copy) => (
    <ul key={copy} {...(copy && { "aria-hidden": true, inert: "" })}>
      {list.map((text, i) => (
        <li key={i}>
          <Update text={text} />
        </li>
      ))}
    </ul>
  ));
  return (
    <section
      className={paused ? "nx-ticker is-paused" : "nx-ticker"}
      aria-label="Club updates"
    >
      <div className="nx-ticker-row">
        <div
          className="nx-ticker-track"
          style={{ "--time": `${list.length * 9}s` }}
        >
          {copies}
        </div>
      </div>
      <button
        type="button"
        className="nx-ticker-pause"
        aria-pressed={paused}
        aria-label="Pause the moving updates"
        onClick={() => setPaused(!paused)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path
            d={paused ? "M8 5v14l11-7z" : "M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"}
          />
        </svg>
      </button>
    </section>
  );
}
