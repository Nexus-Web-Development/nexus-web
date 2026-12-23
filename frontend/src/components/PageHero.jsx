import { useRef } from "react";
import Starfield from "../pages/home/components/Starfield.jsx";
import { IstClock, Scramble } from "../pages/home/components/fx.jsx";
import { MUJ, pages } from "../pages/home/data.js";

/** The page title. Its last word is set in the serif accent. */
export function Headline({ id, children }) {
  const words = children.trim().replace(/\.$/, "").split(/\s+/);
  const last = words.length > 1 ? words.pop() : null;
  return (
    <h1 id={id} className="nx-page-title">
      {words.join(" ")}
      {last && (
        <>
          {" "}
          <em>{last}</em>
        </>
      )}
      <i className="nx-stop" aria-hidden="true" />
    </h1>
  );
}

/**
 * Opening section for every page except Home: a readout row, the title, the
 * introduction and one photograph fading out of the dark.
 */
export default function PageHero({
  page,
  label,
  title,
  description,
  readout,
  photo,
  credit,
  backdrop,
  children,
}) {
  const host = useRef(null);
  const index = pages.findIndex(({ to }) => to === "/" + page);
  const pageLabel = pages[index]?.label ?? label;
  const pageNumber = index >= 0 ? String(index + 1).padStart(2, "0") : "00";
  return (
    <section
      className={"nx-page-hero nx-page-hero-" + page}
      ref={host}
      aria-labelledby="nx-page-title"
    >
      <Starfield hostRef={host} density={0.8} />
      {backdrop}
      {photo && (
        <img
          className="nx-page-photo"
          src={photo}
          alt=""
          fetchpriority="high"
        />
      )}
      <div className="nx-wrap nx-page-hud nx-mono">
        <p>
          <span>&gt; Nexus</span>
          {pageLabel}
        </p>
        <p>
          <span>Manipal University Jaipur</span>
          {MUJ.lat}° N, {MUJ.lon}° E
        </p>
        <p>
          <span>Local time · IST</span>
          <IstClock />
        </p>
        <p>
          <span>{readout[0]}</span>
          {readout[1]}
        </p>
      </div>
      <div className="nx-wrap nx-page-intro">
        <p className="nx-kicker nx-mono">
          <span>{pageNumber}</span>
          <Scramble text={label} delay={200} />
        </p>
        <Headline id="nx-page-title">{title}</Headline>
        <p className="nx-page-lede">{description}</p>
        {children && <div className="nx-actions">{children}</div>}
      </div>
      {credit && <p className="nx-page-credit nx-mono">{credit}</p>}
    </section>
  );
}

/** Numbered section heading, the same one Home uses. */
export function SectionHead({ id, index, label, title, children }) {
  return (
    <div className="nx-head nx-head-split">
      <div data-reveal>
        <p className="nx-kicker nx-mono">
          <span>{index}</span> {label}
        </p>
        <h2 id={id}>
          {title}
          <span className="nx-dot">.</span>
        </h2>
      </div>
      {children}
    </div>
  );
}
