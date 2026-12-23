import { useState } from "react";

function Wheel({ value, index, total, onTurn }) {
  const turn = (by) => onTurn((value + by + 10) % 10);
  function keys(event) {
    if (/^\d$/.test(event.key)) onTurn(Number(event.key));
    else if (event.key === "ArrowUp") turn(1);
    else if (event.key === "ArrowDown") turn(-1);
    else return;
    event.preventDefault();
  }
  return (
    <div className="nx-wheel">
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        onClick={() => turn(1)}
      >
        <svg viewBox="0 0 12 8">
          <path d="M1 7l5-5 5 5" />
        </svg>
      </button>
      <div
        role="spinbutton"
        tabIndex={0}
        aria-label={`Digit ${index + 1} of ${total}`}
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={9}
        onKeyDown={keys}
      >
        <span style={{ transform: `translateY(${value * -10}%)` }}>
          {Array.from({ length: 10 }, (_, digit) => (
            <i key={digit}>{digit}</i>
          ))}
        </span>
      </div>
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        onClick={() => turn(-1)}
      >
        <svg viewBox="0 0 12 8">
          <path d="M1 1l5 5 5-5" />
        </svg>
      </button>
    </div>
  );
}

/** A padlock with an editor's clue. It opens as soon as the digits match. */
export default function Lock({ event, open, onOpen }) {
  const { lock_clue: clue, lock_code: code, lock_reward: reward } = event;
  const [digits, setDigits] = useState(() => [...code].map(() => 0));
  function turn(index, value) {
    const next = digits.map((digit, i) => (i === index ? value : digit));
    setDigits(next);
    if (next.join("") === code) onOpen();
  }
  return (
    <section
      className={"nx-padlock" + (open ? " is-open" : "")}
      aria-label="Puzzle"
    >
      <svg className="nx-padlock-icon" viewBox="0 0 32 36" aria-hidden="true">
        <path className="nx-padlock-shackle" d="M8 17V10a8 8 0 0 1 16 0v7" />
        <rect x="4" y="16" width="24" height="18" rx="3" />
        <path d="M16 23v5" />
      </svg>
      <div className="nx-padlock-text" aria-live="polite">
        <p className="nx-mono">{open ? "Unlocked" : "Crack the lock"}</p>
        <p>{open ? reward || "You cracked it." : clue}</p>
      </div>
      {!open && (
        <div className="nx-padlock-wheels" role="group" aria-label="Code">
          {digits.map((value, index) => (
            <Wheel
              key={index}
              value={value}
              index={index}
              total={digits.length}
              onTurn={(next) => turn(index, next)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
