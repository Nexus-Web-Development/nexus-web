import { Link } from "react-router-dom";
import PageHero from "../../components/PageHero.jsx";
import { entriesOf } from "../../lib/content.js";
import { usePhone } from "../../lib/phone.js";
import { usePageContent } from "../../lib/usePageContent.js";
import { clubFile } from "../home/data.js";
import deskPhone from "./assets/nexus-desk-phone.webp";
import desk from "./assets/nexus-desk.webp";
import organisers from "./assets/organisers.webp";
import crowd from "./assets/crowd.webp";
import teamwork from "./assets/teamwork.webp";
import classroom from "./assets/classroom.webp";
import discussion from "./assets/discussion.webp";
import group from "./assets/group.webp";
import "./about.css";

const established = clubFile.find(([key]) => key === "Established")?.[1];

function AboutSection({ id, index, label, title, photos, children }) {
  return (
    <section
      className={`nx-section about-${id}`}
      aria-labelledby={`about-${id}`}
    >
      <div className="nx-wrap about-layout">
        <div className="about-copy" data-reveal>
          <p className="nx-kicker nx-mono">
            <span>{String(index).padStart(2, "0")}</span> {label}
          </p>
          <h2 id={`about-${id}`}>
            {title}
            <span className="nx-dot" aria-hidden="true">
              .
            </span>
          </h2>
          {children}
        </div>
        <div className="about-photos" data-reveal>
          {photos}
        </div>
      </div>
    </section>
  );
}

function Highlights({ entries }) {
  return (
    <ol>
      {entries.map(({ key, title, summary }, index) => (
        <li key={key}>
          <span className="nx-mono" aria-hidden="true">
            {String(index + 1).padStart(2, "0")}
          </span>
          <div>
            <h3>{title}</h3>
            {summary && <p>{summary}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}

export default function AboutPage() {
  const { content, ready } = usePageContent("about", 400);
  const phone = usePhone();
  const entries = ready ? entriesOf(content) : [];
  const activities = entries.filter(({ kind }) => !kind || kind === "activity");
  const achievements = entries.filter(({ kind }) => kind === "achievement");
  const goals = entries.filter(({ kind }) => kind === "goal");
  const lists = [activities, achievements, goals];
  // A section without entries is hidden, so count only the ones before it.
  const number = (section) =>
    lists.slice(0, section).filter(({ length }) => length > 0).length + 1;

  return (
    <article className="about">
      <PageHero
        page="about"
        label="Satellite & Space-Tech Club"
        title={content.title}
        description={content.description}
        readout={[
          "Established",
          <a
            key="directory"
            href="https://www.jaipur.manipal.edu/dsw-student-clubs.php#:~:text=Nexus%20(Satellite%20Club%20MUJ)"
            target="_blank"
            rel="noreferrer"
          >
            {established} ↗
            <span className="nx-sr">
              {" "}
              MUJ club directory (opens in a new tab)
            </span>
          </a>,
        ]}
        photo={phone ? deskPhone : desk}
      >
        <Link className="nx-btn" to="/projects">
          Explore projects <span aria-hidden="true">→</span>
        </Link>
        <Link className="nx-btn nx-btn-ghost" to="/team">
          Meet the team
        </Link>
      </PageHero>

      {/* Holds the space, so nothing jumps when the content arrives. */}
      {!ready && <div className="nx-page-wait" />}

      {activities.length > 0 && (
        <AboutSection
          id="activities"
          index={number(0)}
          label="Hardware, signals and puzzles"
          title="What we do"
          photos={
            <img
              src={organisers}
              loading="lazy"
              alt="Nexus organisers gathered around a laptop at the event desk."
            />
          }
        >
          <ul>
            {activities.map(({ key, title, summary }) => (
              <li key={key}>
                <div>
                  {title}
                  {summary && <p>{summary}</p>}
                </div>
              </li>
            ))}
          </ul>
          <Link className="nx-link" to="/events">
            Explore events <span aria-hidden="true">→</span>
          </Link>
        </AboutSection>
      )}

      {achievements.length > 0 && (
        <AboutSection
          id="achievements"
          index={number(1)}
          label="On the record"
          title="Achievements"
          photos={
            <>
              <img
                src={crowd}
                loading="lazy"
                alt="Students cheering together at a Nexus event."
              />
              <img
                src={teamwork}
                loading="lazy"
                alt="Two students comparing notes in the hall."
              />
            </>
          }
        >
          <Highlights entries={achievements} />
        </AboutSection>
      )}

      {goals.length > 0 && (
        <AboutSection
          id="goals"
          index={number(2)}
          label="Flight plan"
          title="Our goals"
          photos={
            <>
              <img
                src={classroom}
                loading="lazy"
                alt="Nexus members presenting to a classroom of students."
              />
              <img
                src={discussion}
                loading="lazy"
                alt="Students gathered in a small discussion circle."
              />
            </>
          }
        >
          <Highlights entries={goals} />
        </AboutSection>
      )}

      {ready && (
        <AboutSection
          id="contact"
          index={number(3)}
          label="Open channel"
          title="Contact us"
          photos={
            <img
              src={group}
              loading="lazy"
              alt="Nexus members posing together in a classroom at MUJ."
            />
          }
        >
          <p>
            Have a project idea, a question about an event or an interest in
            joining Nexus? Get in touch with the team.
          </p>
          <Link className="nx-btn" to="/contact">
            Contact us <span aria-hidden="true">→</span>
          </Link>
        </AboutSection>
      )}
    </article>
  );
}
