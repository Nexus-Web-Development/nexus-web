import "@fontsource/chakra-petch/latin-600.css";
import "./team.css";
import JumpLink from "../../components/JumpLink.jsx";
import PageHero, { SectionHead } from "../../components/PageHero.jsx";
import { entriesOf } from "../../lib/content.js";
import { usePageContent } from "../../lib/usePageContent.js";
import satellite from "../home/assets/satellite.webp";
import earthSmall from "./assets/earth-night-1440.webp";
import earth from "./assets/earth-night-2880.webp";
import Committees from "./Committees.jsx";
import { committees } from "./committees.js";
import Portrait from "./Portrait.jsx";

function Backdrop() {
  return (
    <div className="nx-team-sky" aria-hidden="true">
      <img
        className="nx-team-earth"
        src={earth}
        srcSet={`${earthSmall} 1440w, ${earth} 2880w`}
        sizes="(max-width: 900px) 190vh, max(100vw, 160vh)"
        alt=""
        fetchpriority="high"
      />
      <img className="nx-team-sat" src={satellite} alt="" />
    </div>
  );
}

function Person({ person, index, code }) {
  return (
    <li
      className="nx-leader"
      data-reveal
      style={{ "--d": (index % 4) * 80 + "ms" }}
    >
      <figure>
        <Portrait person={person} />
        <span className="nx-leader-n nx-mono" aria-hidden="true">
          {code}-{String(index + 1).padStart(2, "0")}
        </span>
      </figure>
      <h3>{person.title}</h3>
      {person.role && <p>{person.role}</p>}
    </li>
  );
}

/** People who share a role are listed together, in the editor's order. */
function byRole(people) {
  const rows = new Map();
  for (const person of people) {
    const role = person.role ?? "Members";
    rows.set(role, [...(rows.get(role) ?? []), person]);
  }
  return [...rows];
}

function Crew({ people }) {
  return (
    <div className="nx-crew">
      {byRole(people).map(([role, members]) => (
        <div className="nx-crew-row" key={role} data-reveal>
          <h3>{role}</h3>
          <ul>
            {members.map((person) => (
              <li key={person.key}>
                <span className="nx-crew-face">
                  <Portrait person={person} />
                </span>
                {person.title}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

export default function TeamPage() {
  const { content } = usePageContent("team");
  const people = entriesOf(content);
  const leaders = people.filter(({ group }) => group === "executive");
  // The web team's heads and the TechOps lead are credited here as well.
  const makers = [
    ...people
      .filter(
        ({ group, role }) =>
          ["core", "head"].includes(group) && /tech ?ops|web dev/i.test(role),
      )
      .map((person) =>
        person.group === "head"
          ? { ...person, role: person.role + " Head" }
          : person,
      ),
    ...people.filter(({ group }) => group === "web"),
  ];
  const crew = ["core", "head", "member", undefined].flatMap((group) =>
    people.filter((person) => person.group === group),
  );
  const shown = [leaders.length, crew.length, true, makers.length];
  const number = (section) =>
    String(shown.slice(0, section).filter(Boolean).length).padStart(2, "0");

  return (
    <>
      <PageHero
        page="team"
        label="Crew manifest"
        title={content.title}
        description={content.description}
        readout={[
          "On board",
          `${people.length} people · ${committees.length} committees`,
        ]}
        backdrop={<Backdrop />}
        credit="India at night · NASA Black Marble"
      >
        <JumpLink
          className="nx-btn"
          to={leaders.length ? "leadership" : "committees"}
        >
          See the crew <span aria-hidden="true">→</span>
        </JumpLink>
        <JumpLink className="nx-btn nx-btn-ghost" to="committees">
          Explore committees
        </JumpLink>
      </PageHero>

      {leaders.length > 0 && (
        <section
          className="nx-section nx-leaders"
          id="leadership"
          aria-labelledby="leaders-title"
        >
          <div className="nx-wrap">
            <SectionHead
              id="leaders-title"
              index={number(1)}
              label="Executive committee"
              title="Leadership"
            >
              <p className="nx-lede" data-reveal>
                They set the direction, plan the year and answer when something
                needs deciding.
              </p>
            </SectionHead>
            <ul className="nx-leader-grid">
              {leaders.map((person, index) => (
                <Person
                  key={person.key}
                  person={person}
                  index={index}
                  code="EC"
                />
              ))}
            </ul>
          </div>
        </section>
      )}

      {crew.length > 0 && (
        <section
          className="nx-section nx-crew-section"
          aria-labelledby="crew-title"
        >
          <div className="nx-wrap">
            <SectionHead
              id="crew-title"
              index={number(2)}
              label="Core committee and team heads"
              title="The crew"
            >
              <p className="nx-lede" data-reveal>
                Every team has someone to ask. Find the one that matches your
                question.
              </p>
            </SectionHead>
            <Crew people={crew} />
          </div>
        </section>
      )}

      <Committees index={number(3)} people={people} />

      {makers.length > 0 && (
        <section
          className="nx-section nx-makers"
          id="makers"
          aria-labelledby="makers-title"
        >
          <div className="nx-wrap">
            <SectionHead
              id="makers-title"
              index={number(4)}
              label="Web development and TechOps"
              title="Site makers"
            >
              <p className="nx-lede" data-reveal>
                The students who designed, wrote and tested this website.
              </p>
            </SectionHead>
            <ul className="nx-leader-grid nx-maker-grid">
              {makers.map((person, index) => (
                <Person
                  key={person.key}
                  person={person}
                  index={index}
                  code="WD"
                />
              ))}
            </ul>
          </div>
        </section>
      )}

      {people.some(({ placeholder }) => placeholder) && (
        <p className="nx-wrap nx-stand-in">
          Some portraits on this page are stock photos from Pexels, shown until
          members add their own.
        </p>
      )}
    </>
  );
}
