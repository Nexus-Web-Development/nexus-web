import { useState } from "react";
import { dateLabel, monthOf } from "../../lib/events.js";
import { Poster } from "./parts.jsx";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const C = 210;

function at(radius, degrees) {
  const angle = ((degrees - 90) * Math.PI) / 180;
  return [C + radius * Math.cos(angle), C + radius * Math.sin(angle)]
    .map((value) => value.toFixed(1))
    .join(" ");
}

const wedge = (degrees) =>
  `M${at(118, degrees - 15)} L${at(186, degrees - 15)} ` +
  `A186 186 0 0 1 ${at(186, degrees + 15)} L${at(118, degrees + 15)} ` +
  `A118 118 0 0 0 ${at(118, degrees - 15)}Z`;

/**
 * Twelve months around one orbit. Pointers can pick a month on the dial; the
 * step buttons and the list beside it do the same for everyone else.
 */
function Dial({ year, month, turn, busy, onPick }) {
  return (
    <div className="nx-dial">
      <svg viewBox="0 0 420 420" aria-hidden="true">
        {[186, 118, 94].map((r) => (
          <circle key={r} className="nx-dial-ring" cx={C} cy={C} r={r} />
        ))}
        <circle className="nx-dial-orbit" cx={C} cy={C} r="152" />
        {Array.from({ length: 72 }, (_, i) => (
          <path
            key={i}
            className={"nx-dial-tick" + (i % 6 ? "" : " is-major")}
            d={`M${at(189, i * 5)} L${at(i % 6 ? 193 : 197, i * 5)}`}
          />
        ))}
        {MONTHS.map((name, index) => {
          const [x, y] = at(170, index * 30).split(" ");
          const [dotX, dotY] = at(136, index * 30).split(" ");
          const has = busy.has(index);
          return (
            <g
              key={name}
              className={
                "nx-dial-month" +
                (has ? " has-events" : "") +
                (index === month ? " is-on" : "")
              }
              onClick={() => onPick(index)}
            >
              <path d={wedge(index * 30)} />
              <text x={x} y={y}>
                {name.slice(0, 3)}
              </text>
              <circle cx={dotX} cy={dotY} r={has ? 4.5 : 2} />
            </g>
          );
        })}
        <g
          className="nx-dial-needle"
          style={{ transform: `rotate(${turn * 30}deg)` }}
        >
          <path d={`M${C} ${C - 94}V${C - 118}`} />
          <path d={`M${C} ${C - 124}l5 9h-10z`} />
        </g>
      </svg>
      <p className="nx-dial-read" aria-hidden="true">
        <span className="nx-mono">{year}</span>
        <em>{MONTHS[month]}</em>
      </p>
    </div>
  );
}

function MonthCard({ event, past, onOpen }) {
  return (
    <li>
      <button
        type="button"
        className="nx-cal-card"
        onClick={() => onOpen(event)}
      >
        <Poster event={event} />
        <span className="nx-cal-text">
          <span className="nx-mono">
            {dateLabel(event)} · {past ? "Completed" : "Upcoming"}
          </span>
          <strong>{event.title}</strong>
          {event.summary && <span>{event.summary}</span>}
          <span className="nx-mono nx-cal-open">Open briefing →</span>
        </span>
      </button>
    </li>
  );
}

/** `events` are dated, soonest first. `focus` is the event to start on. */
export default function Calendar({ events, undated, focus, now, onOpen }) {
  const start = monthOf(focus?.span.start ?? now);
  const [picked, setPicked] = useState(null);
  // `turn` counts months without wrapping, so the needle never spins back.
  const turn = picked ?? start.year * 12 + start.month;
  const year = Math.floor(turn / 12);
  const month = turn % 12;

  const dated = events.map((event) => ({
    ...event,
    ...monthOf(event.span.start),
  }));
  const years = [
    ...new Set([...dated.map((event) => event.year), monthOf(now).year]),
  ].sort((a, b) => b - a);
  const inYear = dated.filter((event) => event.year === year);
  const inMonth = inYear.filter((event) => event.month === month);

  function openYear(next) {
    const first = dated.find((event) => event.year === next);
    setPicked(next * 12 + (first?.month ?? month));
  }

  return (
    <div className="nx-cal" data-reveal>
      <div className="nx-cal-dial">
        <Dial
          year={year}
          month={month}
          turn={turn}
          busy={new Set(inYear.map((event) => event.month))}
          onPick={(index) => setPicked(year * 12 + index)}
        />
        <div className="nx-cal-steps">
          <button
            type="button"
            className="nx-ev-pill nx-mono"
            onClick={() => setPicked(turn - 1)}
            aria-label="Previous month"
          >
            ← Prev
          </button>
          <div role="group" aria-label="Year">
            {years.map((value) => (
              <button
                key={value}
                type="button"
                className="nx-ev-pill nx-mono"
                aria-pressed={value === year}
                onClick={() => openYear(value)}
              >
                {value}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="nx-ev-pill nx-mono"
            onClick={() => setPicked(turn + 1)}
            aria-label="Next month"
          >
            Next →
          </button>
        </div>
      </div>

      <div className="nx-cal-console">
        <h3 aria-live="polite">
          {MONTHS[month]} <em>{year}</em>
        </h3>
        {inMonth.length > 0 ? (
          <ul className="nx-cal-list">
            {inMonth.map((event) => (
              <MonthCard
                key={event.key}
                event={event}
                past={event.span.end <= now}
                onOpen={onOpen}
              />
            ))}
          </ul>
        ) : (
          <p className="nx-cal-none">Nothing on record for this month.</p>
        )}
        {inYear.length > 0 && (
          <div className="nx-cal-nodes">
            <p className="nx-mono">All of {year}</p>
            <ul>
              {inYear.map((event) => (
                <li key={event.key}>
                  <button
                    type="button"
                    className="nx-ev-pill"
                    aria-pressed={event.month === month}
                    onClick={() => setPicked(year * 12 + event.month)}
                  >
                    <span className="nx-mono">
                      {MONTHS[event.month].slice(0, 3)}
                    </span>
                    {event.title}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        {undated.length > 0 && (
          <div className="nx-cal-nodes">
            <p className="nx-mono">Date not listed</p>
            <ul>
              {undated.map((event) => (
                <li key={event.key}>
                  <button
                    type="button"
                    className="nx-ev-pill"
                    onClick={() => onOpen(event)}
                  >
                    {event.title}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
