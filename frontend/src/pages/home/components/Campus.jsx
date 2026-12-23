import { useEffect, useRef, useState } from "react";
import { canDraw3d } from "../../../lib/graphics.js";
import JumpLink from "../../../components/JumpLink.jsx";
import still from "../assets/campus-still.webp";

/** The flight, as parts of the scroll. `at` is where each part is best seen. */
const chapters = [
  {
    from: 0,
    at: 0.05,
    label: "Scan",
    title: "This is home base",
    text: "A satellite passes over Jaipur and starts to draw. Point by point, our campus appears.",
  },
  {
    from: 0.145,
    at: 0.21,
    label: "Campus",
    title: "Manipal University Jaipur",
    text: "Built from open map data, block by block: hostels to the west, classrooms to the east, a highway in between.",
  },
  {
    from: 0.285,
    at: 0.35,
    label: "Hostels",
    title: "Painted like Jaipur",
    text: "Ochre, orange and maroon walls, white window frames and notched rooftops line the avenue on the hostel side.",
  },
  {
    from: 0.42,
    at: 0.51,
    label: "Gate",
    title: "Come on in",
    text: "Ochre pillars, small white pavilions on top and black iron gates that swing open. This is how every day here starts.",
  },
  {
    from: 0.6,
    at: 0.65,
    label: "Academics",
    title: "Where our events happen",
    text: "Treasure hunts and tech mysteries have filled the lobby of Academic Block 1. By dusk, its arcades glow.",
  },
  {
    from: 0.735,
    at: 0.85,
    label: "Dome",
    title: "Meet the dome",
    text: "Red steps, tall columns and a golden dome: the administrative block is the campus at its most recognisable.",
  },
  {
    from: 0.905,
    at: 1,
    label: "Signal",
    title: "Ours opens to the sky",
    text: "The real dome stays firmly shut. In our version it opens and calls a satellite. That is Nexus.",
  },
];

const places = [
  ["Administrative block", 103, 50, 171],
  ["Academic Block 1", -44, 20, 84],
  ["Academic Block 2", 132, 20, -2],
  ["Academic Block 3", -70, 24, -92],
  ["Hostels", -270, 32, 150],
  ["Cricket ground", -72, 6, -256],
];

const clamp = (n) => Math.min(1, Math.max(0, n));

export default function Campus({ next }) {
  const trackRef = useRef(null);
  const hostRef = useRef(null);
  const altitude = useRef(null);
  const labels = useRef([]);
  const [status, setStatus] = useState("waiting");
  const [active, setActive] = useState(0);

  useEffect(() => {
    const track = trackRef.current;
    const stop = new AbortController();
    const { signal } = stop;
    let scene = null;

    const progress = () => {
      const box = track.getBoundingClientRect();
      return clamp(-box.top / Math.max(1, box.height - innerHeight));
    };
    const fail = () => {
      if (signal.aborted) return;
      scene = null;
      setStatus("still");
    };
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (calm || navigator.connection?.saveData || !canDraw3d()) {
      setStatus("still");
      return undefined;
    }

    let scrollRaf = 0;
    let lastAlt = "";
    let lastP = "";
    let lastChapter = 0;
    addEventListener(
      "scroll",
      () => {
        if (!scrollRaf) {
          scrollRaf = requestAnimationFrame(() => {
            scrollRaf = 0;
            scene?.go(progress());
          });
        }
      },
      { passive: true, signal },
    );
    const near = new IntersectionObserver(
      async ([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        try {
          const { createCampus } = await import("../campus/scene.js");
          if (signal.aborted) return;
          scene = await createCampus({
            host: hostRef.current,
            small: innerWidth < 900,
            places: places.map(([, x, y, z], i) => ({
              element: labels.current[i],
              x,
              y,
              z,
            })),
            onFrame(p, height) {
              const nextAlt = `${Math.round(height).toLocaleString("en-IN")} m`;
              if (altitude.current && nextAlt !== lastAlt) {
                lastAlt = nextAlt;
                altitude.current.textContent = nextAlt;
              }
              const nextP = p.toFixed(4);
              if (nextP !== lastP) {
                lastP = nextP;
                track.style.setProperty("--p", nextP);
              }
              const nextChapter = chapters.findLastIndex(
                ({ from }) => p >= from,
              );
              if (nextChapter !== lastChapter) {
                lastChapter = nextChapter;
                setActive(nextChapter);
              }
            },
            onLost: fail,
            signal,
          });
          if (signal.aborted || !scene) return;
          scene.go(progress());
          setStatus("ready");
        } catch {
          fail();
        }
      },
      { rootMargin: "400px" },
    );
    near.observe(track);
    return () => {
      cancelAnimationFrame(scrollRaf);
      near.disconnect();
      stop.abort();
    };
  }, []);

  function visit(at) {
    const track = trackRef.current;
    const top = track.getBoundingClientRect().top + scrollY;
    scrollTo({
      top: top + at * (track.offsetHeight - innerHeight),
      behavior: "smooth",
    });
  }

  return (
    <section
      className="nx-campus"
      id="nx-campus"
      data-status={status}
      aria-labelledby="nx-campus-title"
      ref={trackRef}
    >
      <div className="nx-campus-stage">
        <div className="nx-campus-view" ref={hostRef} aria-hidden="true">
          {status === "still" && <img src={still} alt="" />}
        </div>
        <div className="nx-campus-labels nx-mono" aria-hidden="true">
          {places.map(([name], i) => (
            <span key={name} ref={(el) => (labels.current[i] = el)}>
              <b>{name}</b>
            </span>
          ))}
        </div>
        <div className="nx-campus-hud">
          <div className="nx-campus-top">
            <h2 id="nx-campus-title" className="nx-kicker nx-mono">
              <span>01</span> Our campus, from orbit
            </h2>
            <dl className="nx-campus-read nx-mono" aria-hidden="true">
              <div>
                <dt>Altitude</dt>
                <dd ref={altitude}>980 m</dd>
              </div>
              <div>
                <dt>Position</dt>
                <dd>26.8432° N, 75.5649° E</dd>
              </div>
            </dl>
          </div>
          <ol className="nx-campus-story">
            {chapters.map(({ label, title, text }, i) => (
              <li key={label} className={i === active ? "is-on" : undefined}>
                <h3>
                  {title}
                  <span className="nx-dot">.</span>
                </h3>
                <p>{text}</p>
              </li>
            ))}
          </ol>
          <nav
            className="nx-campus-nav nx-mono"
            aria-label="Parts of the campus"
          >
            {chapters.map(({ label, at }, i) => (
              <button
                key={label}
                type="button"
                aria-current={i === active ? "step" : undefined}
                onClick={() => visit(at)}
              >
                {label}
              </button>
            ))}
            <JumpLink to={next}>Skip ↓</JumpLink>
          </nav>
          <p className="nx-campus-credit">
            Map data ©{" "}
            <a
              href="https://www.openstreetmap.org/copyright"
              target="_blank"
              rel="noreferrer"
            >
              OpenStreetMap contributors
            </a>
            . Details are modelled from photos and simplified.
          </p>
        </div>
      </div>
    </section>
  );
}
