import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import JumpLink from "../../components/JumpLink.jsx";
import PageHero, { SectionHead } from "../../components/PageHero.jsx";
import { entriesOf, forPhone } from "../../lib/content.js";
import { slugOf, sortEvents } from "../../lib/events.js";
import { usePhone } from "../../lib/phone.js";
import { usePageContent } from "../../lib/usePageContent.js";
import Clip from "../../components/Clip.jsx";
import globe from "../home/assets/earth/globe-still.webp";
import OrbitRing from "../home/components/OrbitRing.jsx";
import { links } from "../home/data.js";
import Briefing from "./Briefing.jsx";
import FlightPath from "./FlightPath.jsx";
import NextUp from "./NextUp.jsx";
import { heroPanels, ringFrames } from "./moments.js";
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

/** Real event footage in tall panels, or Earth until there is any. */
function Backdrop({ panels, still }) {
  if (!panels.length)
    return (
      <div className="nx-ev-sky" aria-hidden="true">
        <img src={globe} alt="" fetchpriority="high" />
      </div>
    );
  return (
    <div className="nx-ev-wall" aria-hidden="true">
      {panels.map(({ src, video }, index) => (
        <div
          key={index}
          className={video ? "is-clip" : undefined}
          style={{ "--i": index }}
        >
          {video ? (
            <Clip src={video} poster={src} play={!still} />
          ) : (
            <img src={src} alt="" />
          )}
        </div>
      ))}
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
  // Wait briefly for the published events, then show the built-in ones.
  const { content, ready } = usePageContent("events", 400);
  const phone = usePhone();
  const now = useNow();
  const [search, setSearch] = useSearchParams();
  const [still, setStill] = useState(false);
  const events = useMemo(() => {
    const entries = entriesOf(content);
    return phone ? entries.map(forPhone) : entries;
  }, [content, phone]);
  const { upcoming, past, undated } = sortEvents(events, now);
  const dated = [...past].reverse().concat(upcoming);
  const all = [...upcoming, ...past, ...undated];
  // Built once per publish. The clock above must not restart the ring.
  const { panels, frames } = useMemo(() => {
    const { upcoming, past, undated } = sortEvents(events, Date.now());
    return {
      panels: heroPanels(upcoming, past, phone),
      frames: ringFrames([...past, ...upcoming, ...undated], phone),
    };
  }, [events, phone]);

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
        backdrop={ready && <Backdrop panels={panels} still={still} />}
        credit={
          panels.length ? undefined : "Earth over Jaipur · NASA Blue Marble"
        }
      >
        <JumpLink className="nx-btn" to="upcoming">
          {upcoming.length ? "See what’s next" : "Upcoming events"}{" "}
          <span aria-hidden="true">→</span>
        </JumpLink>
        {frames.length > 0 && (
          <>
            <JumpLink className="nx-btn nx-btn-ghost" to="moments">
              Relive the last ones
            </JumpLink>
            <button
              type="button"
              className="nx-ev-pill"
              aria-pressed={still}
              onClick={() => setStill(!still)}
            >
              {still ? "Play motion" : "Pause motion"}
            </button>
          </>
        )}
      </PageHero>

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
            label="Next launch window"
            title="Up next"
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
            <NextUp events={upcoming} now={now} still={still} onOpen={open} />
          ) : (
            <PadIsClear latest={past[0]} />
          )}
        </div>
      </section>

      {ready && frames.length > 0 && (
        <section
          className="nx-section nx-ev-moments"
          id="moments"
          aria-labelledby="moments-title"
        >
          <div className="nx-wrap">
            <SectionHead
              id="moments-title"
              index="02"
              label="Straight from the floor"
              title="Relive it"
            >
              <p className="nx-lede" data-reveal>
                Drag the ring or use the arrows. Choose the picture in front to
                open its event.
              </p>
            </SectionHead>
          </div>
          <div data-reveal>
            <OrbitRing
              key={`${content.version ?? 0}-${phone}`}
              frames={frames}
              label="Pictures from Nexus events"
              still={still}
              onOpen={(frame) => open(frame.event)}
            />
          </div>
        </section>
      )}

      {ready && all.length > 0 && (
        <section
          className="nx-section nx-ev-path"
          id="path"
          aria-labelledby="path-title"
        >
          <div className="nx-wrap">
            <SectionHead
              id="path-title"
              index="03"
              label="One year, one orbit"
              title="Flight path"
            >
              <p className="nx-lede" data-reveal>
                The college year as a ground track. The satellite is where we
                are today.
              </p>
            </SectionHead>
            <FlightPath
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
