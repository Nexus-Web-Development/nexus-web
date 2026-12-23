import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import "./MissionBrief.css";
import CrewPass from "./CrewPass.jsx";
import launch from "../assets/orbit/artemis-launch.webp";
import dishes from "../assets/orbit/dsn-madrid-night.webp";
import earth from "../assets/earth/globe-still.webp";
import crew from "../../events/assets/sherlock-3.webp";

/* The club in one breath. A phrase with a picture opens it as it is read. */
const LINE = [
  "We are the satellite and space-tech chapter of Manipal University Jaipur. We study how things",
  { text: "reach orbit,", image: launch, at: "46% 40%" },
  "how they",
  { text: "talk to the ground", image: dishes, at: "88% 45%" },
  "and what they see when they look back at",
  { text: "Earth.", image: earth, at: "50% 48%" },
  "Then we learn by",
  { text: "building:", image: crew, at: "50% 45%" },
  "code, circuits, competitions and ideas worth launching.",
];

const count = (part) => (part.text ?? part).split(" ").length;
const TOTAL = LINE.reduce((sum, part) => sum + count(part), 0);
const PARTS = LINE.map((part, i) => ({
  words: (part.text ?? part).split(" "),
  start: LINE.slice(0, i).reduce((sum, p) => sum + count(p), 0),
  image: part.image,
  at: part.at,
}));
const when = (word) => ({ "--w": (word / TOTAL).toFixed(3) });

function Words({ part }) {
  return part.words.map((word, i) => (
    <span key={i} className="nx-mb-word" style={when(part.start + i)}>
      {word}{" "}
    </span>
  ));
}

export default function MissionBrief({ facts }) {
  const ref = useRef(null);

  // Reading progress: 0 when the text comes in, 1 once it can all be read.
  useEffect(() => {
    const el = ref.current;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.style.setProperty("--p", "1.2");
      return;
    }
    let raf = 0;
    const update = () => {
      raf = 0;
      const b = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const p = (vh * 0.82 - b.top) / (b.height + vh * 0.08);
      el.style.setProperty("--p", Math.max(0, Math.min(1.2, p)).toFixed(3));
    };
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
    };
  }, []);

  return (
    <section
      className="nx-section nx-mb"
      id="nx-brief"
      aria-labelledby="nx-mb-title"
    >
      <div className="nx-wrap nx-mb-grid">
        <div>
          <h2 className="nx-kicker nx-mono" id="nx-mb-title" data-reveal>
            <span>02</span> Mission brief
          </h2>
          <p className="nx-mb-text" ref={ref}>
            {PARTS.map((part) =>
              part.image ? (
                <span
                  key={part.start}
                  className="nx-mb-key"
                  style={when(part.start)}
                >
                  <span className="nx-mb-pic" aria-hidden="true">
                    <img
                      src={part.image}
                      alt=""
                      loading="lazy"
                      style={{ objectPosition: part.at }}
                    />
                  </span>
                  <Words part={part} />
                </span>
              ) : (
                <Words key={part.start} part={part} />
              ),
            )}
          </p>
          <Link className="nx-btn nx-btn-ghost nx-mb-more" to="/about">
            Read our story <span aria-hidden="true">→</span>
          </Link>
        </div>
        <CrewPass facts={facts} />
      </div>
    </section>
  );
}
