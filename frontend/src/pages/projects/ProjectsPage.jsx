import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import "./projects.css";
import JumpLink from "../../components/JumpLink.jsx";
import PageHero, { SectionHead } from "../../components/PageHero.jsx";
import { entriesOf } from "../../lib/content.js";
import { usePageContent } from "../../lib/usePageContent.js";
import marcoCubesats from "../home/assets/orbit/marco-cubesats.webp";
import { tracks } from "../home/data.js";

const pad = (i) => String(i + 1).padStart(2, "0");

const steps = [
  [
    "Write the brief",
    "One page: what it should do, what limits it and who wants to work on it.",
  ],
  [
    "Design it on paper",
    "Sketches, schematics, simulations. Mistakes are cheapest here.",
  ],
  [
    "Test the parts",
    "Bring up one piece at a time and write down what actually happened.",
  ],
  [
    "Share the result",
    "Publish the code, the numbers and the lessons, including what failed.",
  ],
];

function Dossier({ project, onClose }) {
  const dialog = useRef(null);
  useEffect(() => {
    const element = dialog.current;
    const root = document.documentElement;
    // showModal traps focus, closes on Escape and returns focus afterwards.
    element.showModal();
    root.classList.add("nx-lock");
    return () => {
      root.classList.remove("nx-lock");
      element.close();
    };
  }, []);
  return (
    <dialog
      className="nx-dossier"
      ref={dialog}
      aria-labelledby="nx-dossier-title"
      // Ignore the close event that a remount fires after reopening.
      onClose={() => !dialog.current?.open && onClose()}
      onClick={(event) => event.target === dialog.current && onClose()}
    >
      <div className="nx-dossier-inner">
        <div className="nx-dossier-head nx-mono">
          <span>{project.status ?? "Project"}</span>
          <button type="button" onClick={onClose}>
            Close <span aria-hidden="true">✕</span>
          </button>
        </div>
        {project.image && (
          <img className="nx-dossier-media" src={project.image} alt="" />
        )}
        <div className="nx-dossier-body">
          {project.area && (
            <p className="nx-dossier-area nx-mono">{project.area}</p>
          )}
          <h2 id="nx-dossier-title">{project.title}</h2>
          {project.summary && <p>{project.summary}</p>}
          <ProjectLinks project={project} />
        </div>
      </div>
    </dialog>
  );
}

function ProjectLinks({ project }) {
  if (!project.links?.length) return null;
  return (
    <ul className="nx-proj-links">
      {project.links.map(({ label, url }, i) => (
        <li key={`${url}-${i}`}>
          <a className="nx-link" href={url} target="_blank" rel="noreferrer">
            {label} <span aria-hidden="true">↗</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

function Index({ projects }) {
  const [status, setStatus] = useState("All");
  const [hovered, setHovered] = useState(-1);
  const [openKey, setOpenKey] = useState(null);
  const open =
    openKey === null
      ? null
      : (projects.find((project) => project.key === openKey) ?? null);
  const host = useRef(null);
  const preview = useRef(null);
  const statuses = ["Planned", "In progress", "Testing", "Completed"].filter(
    (name) => projects.some((project) => project.status === name),
  );
  // The chosen status can disappear when content refreshes.
  const chosen = statuses.includes(status) ? status : "All";
  const visible = projects.filter(
    (project) => chosen === "All" || project.status === chosen,
  );

  function follow(event) {
    const box = host.current.getBoundingClientRect();
    preview.current?.style.setProperty("--px", event.clientX - box.left + "px");
    preview.current?.style.setProperty("--py", event.clientY - box.top + "px");
  }

  return (
    <>
      {statuses.length > 1 && (
        <div
          className="nx-proj-filters nx-mono"
          role="group"
          aria-label="Filter projects by status"
        >
          {["All", ...statuses].map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={chosen === name}
              onClick={() => {
                setStatus(name);
                setHovered(-1);
              }}
            >
              {name}{" "}
              <span>
                {name === "All"
                  ? projects.length
                  : projects.filter((project) => project.status === name)
                      .length}
              </span>
            </button>
          ))}
        </div>
      )}
      <div
        className="nx-proj-wrap"
        ref={host}
        onPointerMove={follow}
        onPointerLeave={() => setHovered(-1)}
      >
        <ul className="nx-proj-list">
          {visible.map((project, i) => (
            <li
              key={project.key}
              className="nx-proj-row"
              data-hover={hovered === i ? "" : undefined}
              onPointerEnter={() => setHovered(i)}
            >
              <span className="nx-proj-n nx-mono" aria-hidden="true">
                {pad(i)}
              </span>
              <div className="nx-proj-main">
                <h3>
                  <button type="button" onClick={() => setOpenKey(project.key)}>
                    {project.title}
                  </button>
                </h3>
                {project.area && <p className="nx-mono">{project.area}</p>}
              </div>
              <p className="nx-proj-text">{project.summary}</p>
              <div className="nx-proj-side">
                {project.status && (
                  <span className="nx-chip nx-mono">{project.status}</span>
                )}
                <ProjectLinks project={project} />
              </div>
              {project.image && (
                <img
                  className="nx-proj-thumb"
                  src={project.image}
                  alt=""
                  loading="lazy"
                />
              )}
            </li>
          ))}
        </ul>
        <div
          className={
            "nx-proj-preview" + (visible[hovered]?.image ? " is-on" : "")
          }
          ref={preview}
          aria-hidden="true"
        >
          {visible[hovered]?.image && (
            <img src={visible[hovered].image} alt="" />
          )}
        </div>
      </div>
      {open && <Dossier project={open} onClose={() => setOpenKey(null)} />}
    </>
  );
}

function OpenBench() {
  return (
    <>
      <div className="nx-empty" data-reveal>
        <p className="nx-mono">Bench is open</p>
        <h3>No published builds yet. Yours could be the first.</h3>
        <p>
          Projects appear here once a team is ready to show its work. If you
          have an idea in one of the areas below, tell us about it.
        </p>
        <Link className="nx-btn" to="/contact">
          Pitch a project <span aria-hidden="true">→</span>
        </Link>
      </div>
      <ul className="nx-bench">
        {tracks.map((track, i) => (
          <li
            key={track.title}
            data-reveal
            style={{ "--d": (i % 3) * 90 + "ms" }}
          >
            <img src={track.image} alt="" loading="lazy" />
            <div>
              <p className="nx-mono">{track.tags.join(" · ")}</p>
              <h3>{track.title}</h3>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

export default function ProjectsPage() {
  const { content, ready } = usePageContent("projects");
  const projects = ready ? entriesOf(content) : [];
  const count = projects.length;

  return (
    <>
      <PageHero
        page="projects"
        label="Hardware · Software · Data"
        title={content.title}
        description={content.description}
        readout={[
          "Project index",
          !ready
            ? "Checking…"
            : count
              ? count + (count === 1 ? " build" : " builds")
              : "Open for ideas",
        ]}
        photo={marcoCubesats}
        credit="The MarCO CubeSats before flight · NASA/JPL-Caltech"
      >
        <JumpLink className="nx-btn" to="projects-index">
          {count ? "Browse the index" : "See open areas"}{" "}
          <span aria-hidden="true">→</span>
        </JumpLink>
        <Link className="nx-btn nx-btn-ghost" to="/contact">
          Pitch a project
        </Link>
      </PageHero>

      <section
        className="nx-section nx-proj"
        id="projects-index"
        aria-labelledby="projects-title"
        aria-busy={!ready}
      >
        <div className="nx-wrap">
          <SectionHead
            id="projects-title"
            index="01"
            label="Project index"
            title="On the bench"
          >
            <p className="nx-lede" data-reveal>
              {count
                ? "Open a project to see what it does, where it stands and where to find the work."
                : "Six areas we want to build in. Pick one, or bring your own."}
            </p>
          </SectionHead>
          {count ? <Index projects={projects} /> : ready && <OpenBench />}
        </div>
      </section>

      <section className="nx-paper" aria-labelledby="steps-title">
        <div className="nx-wrap">
          <div className="nx-paper-top nx-mono">
            <span>Field notes</span>
            <span>Nexus · Manipal University Jaipur</span>
            <span>For first builds</span>
          </div>
          <h2 className="nx-masthead" id="steps-title">
            How to start one
          </h2>
          <p className="nx-paper-sub">
            <em>Four steps that work for a rover, a radio or a web app.</em>
          </p>
          <ol className="nx-proj-steps">
            {steps.map(([title, text], i) => (
              <li key={title} data-reveal style={{ "--d": i * 80 + "ms" }}>
                <span className="nx-mono">{pad(i)}</span>
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ol>
          <div className="nx-proj-cta">
            <h3>Have something worth building?</h3>
            <Link className="nx-paper-btn" to="/contact">
              Tell us about it&nbsp;<span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
