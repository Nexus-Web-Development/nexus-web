import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import JumpLink from "../../components/JumpLink.jsx";
import PageHero, { SectionHead } from "../../components/PageHero.jsx";
import { entriesOf } from "../../lib/content.js";
import { slugOf, sortEvents } from "../../lib/events.js";
import { usePageContent } from "../../lib/usePageContent.js";
import globe from "../home/assets/earth/globe-still.webp";
import { links } from "../home/data.js";
import Briefing from "./Briefing.jsx";
import Calendar from "./Calendar.jsx";
import Deck from "./Deck.jsx";
import Reel from "./Reel.jsx";
import "./events.css";

/** Moves events between Upcoming and Completed without a reload. */
function useNow() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(id);
  }, []);
  return now;
}

function Backdrop() {
  return (
    <div className="nx-ev-sky" aria-hidden="true">
      <img src={globe} alt="" fetchpriority="high" />
    </div>
  );
}

function PadIsClear({ latest }) {
  return (
    <div className="nx-empty" data-reveal>
      <p className="nx-mono">Pad is clear</p>
      <h3>The next launch date is not public yet.</h3>
      <p>
        {latest && `Our last event was ${latest.title}. `}
        New events are announced on Instagram and Discord first.
      </p>
      <div className="nx-actions">
        <a
          className="nx-btn"
          href={links.instagram}
          target="_blank"
          rel="noreferrer"
        >
          Follow @nexus_muj <span aria-hidden="true">→</span>
        </a>
        <a
          className="nx-btn nx-btn-ghost"
          href={links.discord}
          target="_blank"
          rel="noreferrer"
        >
          Join the Discord
        </a>
      </div>
    </div>
  );
}

export default function EventsPage() {
  const { content, ready } = usePageContent("events");
  const now = useNow();
  const [search, setSearch] = useSearchParams();
  const { upcoming, past, undated } = sortEvents(entriesOf(content), now);
  const dated = [...past].reverse().concat(upcoming);
  const all = [...upcoming, ...past, ...undated];

  // The open briefing lives in the address, so it can be shared and Back
  // closes it.
  const wanted = search.get("event");
  const opened = ready
    ? all.findIndex(({ title }) => slugOf(title) === wanted)
    : -1;
  const open = (event, options) =>
    setSearch({ event: slugOf(event.title) }, options);
  const step = (by) =>
    open(all[(opened + by + all.length) % all.length], { replace: true });

  return (
    <>
      <PageHero
        page="events"
        label="Mission log"
        title={content.title}
        description={content.description}
        readout={[
          "Flight schedule",
          ready
            ? `${upcoming.length} upcoming · ${past.length} completed`
            : "Checking…",
        ]}
        backdrop={<Backdrop />}
        credit="Earth over Jaipur · NASA Blue Marble"
      >
        <JumpLink className="nx-btn" to="upcoming">
          Upcoming events <span aria-hidden="true">→</span>
        </JumpLink>
        {ready && all.length > 0 && (
          <JumpLink className="nx-btn nx-btn-ghost" to="calendar">
            Mission calendar
          </JumpLink>
        )}
      </PageHero>

      {ready && all.length > 0 && <Reel events={all} onOpen={open} />}

      <section
        className="nx-section nx-ev-upcoming"
        id="upcoming"
        aria-labelledby="upcoming-title"
        aria-busy={!ready}
      >
        <div className="nx-wrap">
          <SectionHead
            id="upcoming-title"
            index="01"
            label="Next launch windows"
            title="Upcoming"
          >
            <p className="nx-lede" data-reveal>
              Every date and time here is Jaipur time, wherever you open this
              page.
            </p>
          </SectionHead>
          {!ready ? (
            <div className="nx-ev-wait" role="status">
              <span className="nx-sr">Loading events…</span>
            </div>
          ) : upcoming.length > 0 ? (
            <Deck events={upcoming} now={now} onOpen={open} />
          ) : (
            <PadIsClear latest={past[0]} />
          )}
        </div>
      </section>

      {ready && all.length > 0 && (
        <section
          className="nx-section nx-ev-calendar"
          id="calendar"
          aria-labelledby="calendar-title"
        >
          <div className="nx-wrap">
            <SectionHead
              id="calendar-title"
              index="02"
              label="One orbit, twelve months"
              title="Mission calendar"
            >
              <p className="nx-lede" data-reveal>
                Pick a month to see what flew and what is scheduled.
              </p>
            </SectionHead>
            <Calendar
              events={dated}
              undated={undated}
              focus={upcoming[0] ?? past[0]}
              now={now}
              onOpen={open}
            />
          </div>
        </section>
      )}

      {opened >= 0 && (
        <Briefing
          event={all[opened]}
          now={now}
          onStep={all.length > 1 ? step : null}
          onClose={() => setSearch({}, { replace: true })}
        />
      )}
    </>
  );
}
