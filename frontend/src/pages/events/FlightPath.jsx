import { useEffect, useRef, useState } from "react";
import { hasDay, monthOf, shortDate } from "../../lib/events.js";
import { LAND_BITS, LAND_H, LAND_W } from "../home/lib/landmask.js";

const MONTHS = "Jul Aug Sep Oct Nov Dec Jan Feb Mar Apr May Jun".split(" ");
const HEIGHT = 500;
const MIDDLE = 232;
const SWING = 44;
const CARD = 218;
const GAP = 14;
const LANES = [16, 330];

/** A college year runs from July to June. 2026 means 2026–27. */
function seasonOf(ms) {
  const { year, month } = monthOf(ms);
  return month >= 6 ? year : year - 1;
}

/** Months since July, with the part of the month that has passed. */
function monthsIn(ms) {
  const { year, month } = monthOf(ms);
  const start = (y, m) =>
    Date.parse(`${y}-${String(m + 1).padStart(2, "0")}-01T00:00:00+05:30`);
  const from = start(year, month);
  const to = month === 11 ? start(year + 1, 0) : start(year, month + 1);
  return ((month + 6) % 12) + (ms - from) / (to - from);
}

const curve = (x, width) =>
  MIDDLE + SWING * Math.sin((x / width) * Math.PI * 5 + 0.6);

/** Places every card near its date without covering another card. */
function layout(events, width) {
  const lanes = LANES.map(() => []);
  const nodes = events.map((event) => {
    const months = hasDay(event)
      ? monthsIn(event.span.start)
      : Math.floor(monthsIn(event.span.start)) + 0.5;
    return { event, x: (months / 12) * width };
  });
  for (const [index, node] of nodes.entries()) {
    const room = lanes.map((lane) =>
      lane.length ? node.x - lane.at(-1).x : Infinity,
    );
    const first = index % LANES.length;
    const lane =
      room[first] >= CARD + GAP ? first : room.indexOf(Math.max(...room));
    node.lane = lane;
    node.left = node.x - CARD / 2;
    lanes[lane].push(node);
  }
  for (const lane of lanes) {
    let edge = 0;
    for (const node of lane) {
      node.left = Math.max(edge, node.left);
      edge = node.left + CARD + GAP;
    }
    edge = width;
    for (const node of [...lane].reverse()) {
      node.left = Math.min(edge - CARD, node.left);
      edge = node.left - GAP;
    }
  }
  return nodes;
}

/** Dotted coastlines behind the path, as on a tracking screen. */
function Chart({ width }) {
  const canvas = useRef(null);
  useEffect(() => {
    const node = canvas.current;
    const bits = atob(LAND_BITS);
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    node.width = width * ratio;
    node.height = HEIGHT * ratio;
    const pen = node.getContext("2d");
    pen.scale(ratio, ratio);
    pen.fillStyle = "rgba(140, 205, 255, 0.2)";
    const rows = [6, 76];
    const step = [width / LAND_W, HEIGHT / (rows[1] - rows[0])];
    for (let y = rows[0]; y < rows[1]; y++)
      for (let x = 0; x < LAND_W; x++) {
        const cell = Math.min(y, LAND_H - 1) * LAND_W + x;
        if (!((bits.charCodeAt(cell >> 3) >> (cell & 7)) & 1)) continue;
        pen.fillRect((x + 0.3) * step[0], (y - rows[0] + 0.3) * step[1], 2, 2);
      }
  }, [width]);
  return <canvas ref={canvas} aria-hidden="true" />;
}

function Sky({ nodes, width, today }) {
  const line = Array.from({ length: 121 }, (_, i) => {
    const x = (i / 120) * width;
    return `${i ? "L" : "M"}${x.toFixed(1)} ${curve(x, width).toFixed(1)}`;
  }).join("");
  return (
    <svg
      viewBox={`0 0 ${width} ${HEIGHT}`}
      width={width}
      height={HEIGHT}
      aria-hidden="true"
    >
      <clipPath id="nx-flown">
        <rect width={Math.max(0, today)} height={HEIGHT} />
      </clipPath>
      {MONTHS.map((_, i) => (
        <path
          key={i}
          className="nx-fp-grid"
          d={`M${(i / 12) * width} 0V${HEIGHT}`}
        />
      ))}
      {nodes
        .filter(({ event }) => !hasDay(event))
        .map(({ event, x }) => (
          <rect
            key={event.key}
            className="nx-fp-window"
            x={x - width / 24}
            width={width / 12}
            height={HEIGHT}
          />
        ))}
      <path className="nx-fp-ahead" d={line} />
      <path className="nx-fp-flown" d={line} clipPath="url(#nx-flown)" />
      {nodes.map(({ event, x, left, lane }) => {
        const y = curve(x, width);
        const edge = lane ? LANES[1] : LANES[0] + 104;
        // The leader meets the card, wherever the card had to move to.
        const end = Math.min(left + CARD - 20, Math.max(left + 20, x));
        return (
          <g key={event.key} className="nx-fp-node">
            <path d={`M${x} ${y}L${end} ${edge}`} />
            <circle cx={x} cy={y} r="11" />
            <circle cx={x} cy={y} r="4.5" />
          </g>
        );
      })}
      {today > 0 && today < width && (
        <g
          className="nx-fp-now"
          style={{
            transform: `translate(${today}px, ${curve(today, width)}px)`,
          }}
        >
          <circle r="18" />
          <path d="M-4-4h8v8h-8zM-19-5h12V5h-12zM7-5h12V5H7zM-13-5V5M13-5V5" />
          <text y="-26">Today</text>
        </g>
      )}
    </svg>
  );
}

/**
 * A college year drawn as a satellite's ground track. The solid part has been
 * flown, the satellite marks today and every event hangs from its date.
 */
export default function FlightPath({ events, undated, focus, now, onOpen }) {
  const view = useRef(null);
  const [room, setRoom] = useState(1200);
  const [picked, setPicked] = useState(null);
  const season = picked ?? seasonOf(focus?.span.start ?? now);
  const seasons = [
    ...new Set([seasonOf(now), ...events.map((e) => seasonOf(e.span.start))]),
  ].sort((a, b) => a - b);
  const shown = events.filter((e) => seasonOf(e.span.start) === season);
  const width = Math.max(
    room,
    1040,
    Math.ceil(shown.length / LANES.length) * (CARD + GAP),
  );
  const nodes = layout(shown, width);
  const current = seasonOf(now);
  const today =
    season < current
      ? width
      : season > current
        ? 0
        : (monthsIn(now) / 12) * width;

  useEffect(() => {
    const node = view.current;
    const watch = new ResizeObserver(() => setRoom(node.clientWidth));
    watch.observe(node);
    return () => watch.disconnect();
  }, []);

  // On a phone the path is wider than the screen. Start at what matters now.
  const target =
    nodes.find(({ event }) => event.key === focus?.key)?.x ?? today;
  useEffect(() => {
    const node = view.current;
    node.scrollLeft = target - node.clientWidth / 2;
    // Only when the year or the width changes, never under a moving finger.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [season, width]);

  return (
    <div className="nx-fp" data-reveal>
      <div className="nx-fp-bar">
        <div role="group" aria-label="College year">
          {seasons.map((year) => (
            <button
              key={year}
              type="button"
              className="nx-ev-pill nx-mono"
              aria-pressed={year === season}
              onClick={() => setPicked(year)}
            >
              {year}–{String(year + 1).slice(2)}
            </button>
          ))}
        </div>
        <p className="nx-mono nx-fp-key" aria-hidden="true">
          <span>Flown</span>
          <span>Ahead</span>
        </p>
      </div>
      <div className="nx-fp-view" ref={view}>
        <div
          className="nx-fp-map"
          key={season}
          style={{ width, height: HEIGHT }}
        >
          <Chart width={width} />
          <Sky nodes={nodes} width={width} today={today} />
          <ol>
            {nodes.map(({ event, left, lane }) => (
              <li
                key={event.key}
                style={{ left, top: LANES[lane], width: CARD }}
              >
                <button
                  type="button"
                  aria-label={"Open " + event.title}
                  onClick={() => onOpen(event)}
                >
                  {event.image ? (
                    <img src={event.image} alt="" loading="lazy" />
                  ) : (
                    <i aria-hidden="true">{event.title.charAt(0)}</i>
                  )}
                  <span>
                    <small className="nx-mono">{shortDate(event)}</small>
                    <strong>{event.title}</strong>
                    <small
                      className={
                        "nx-mono" + (event.span.end > now ? " is-ahead" : "")
                      }
                    >
                      {event.span.end > now ? "Upcoming" : "Completed"}
                    </small>
                  </span>
                </button>
              </li>
            ))}
          </ol>
          {nodes.length === 0 && (
            <p className="nx-fp-none">Nothing on record for this year.</p>
          )}
          <p className="nx-fp-months nx-mono" aria-hidden="true">
            {MONTHS.map((name) => (
              <span key={name}>{name}</span>
            ))}
          </p>
        </div>
      </div>
      {undated.length > 0 && (
        <div className="nx-fp-loose">
          <p className="nx-mono">Date not listed</p>
          {undated.map((event) => (
            <button
              key={event.key}
              type="button"
              className="nx-ev-pill"
              onClick={() => onOpen(event)}
            >
              {event.title}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
