import { useEffect, useRef } from "react";
import * as THREE from "three";
import { imageUrl } from "../../lib/api.js";
import { usePageContent } from "../../lib/usePageContent.js";
import "./Events.css";

// Sample events for now. +05:30 means Jaipur time.
const events = [
  {
    title: "Nexus Hackathon",
    date: "2027-01-23T10:00:00+05:30",
    venue: "Venue to be announced",
    description: "Form a team and build a working tech project in one day.",
    link: "https://example.com/register",
  },
  {
    title: "Code Sprint",
    date: "2027-01-30T15:00:00+05:30",
    venue: "Venue to be announced",
    description: "Solve programming challenges against the clock.",
    link: "",
  },
  {
    title: "Game Night",
    date: "2027-02-06T17:00:00+05:30",
    venue: "Venue to be announced",
    description: "Fun gameplay rounds, friendly contests and prizes.",
    link: "",
  },
  {
    title: "Web Dev Workshop",
    date: "2027-02-20T14:00:00+05:30",
    venue: "Venue to be announced",
    description: "Build and publish your first website.",
    link: "",
  },
  {
    title: "Tech Quiz",
    date: "2026-11-14T16:00:00+05:30",
    venue: "Venue to be announced",
    description: "Teams battled it out on coding and technology trivia.",
    link: "",
  },
];

const formatDate = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Kolkata",
});

// Whole days since 1970, counted in Jaipur time.
const jaipurDay = (date) => Math.floor((date.getTime() + 19800000) / 86400000);

function countdown(date, now) {
  const days = jaipurDay(new Date(date)) - jaipurDay(now);
  if (days === 0) return "Starts today";
  return days === 1 ? "Starts tomorrow" : `Starts in ${days} days`;
}

// Builds the 3D scene and returns a function that removes it.
function startFlight(root, holder) {
  const GAP = 90;
  const R = Math.random;
  const T = Math.PI * 2;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const sections = [...root.querySelectorAll(".flight-stop")];
  const count = sections.length;
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  holder.append(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x03060f);
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 600);
  const made = [];

  const texture = (ch) => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d");
    g.font = "bold 46px monospace";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.shadowColor = "#8ea6ff";
    g.shadowBlur = 12;
    g.fillStyle = "#fff";
    g.fillText(ch, 32, 34);
    const map = new THREE.CanvasTexture(c);
    made.push(map);
    return map;
  };
  const zero = texture("0");
  const one = texture("1");
  const dot = texture("•");
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const cloud = (points, color, size, map, parent = scene) => {
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const material = new THREE.PointsMaterial({
      map,
      color,
      size,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    made.push(geometry, material);
    const mesh = new THREE.Points(geometry, material);
    parent.add(mesh);
    return mesh;
  };

  const satellite = [];
  const cube = [];
  const planet = [];
  const rings = [];
  const rocket = [];
  const galaxy = [];
  for (let x = -2; x <= 2; x += 0.45)
    for (let y = -3; y <= 3; y += 0.5)
      for (const z of [-1.6, 1.6]) satellite.push(V(x, y, z));
  for (const s of [-1, 1])
    for (let x = 3; x <= 10; x += 0.5)
      for (let y = -2; y <= 2; y += 0.55) satellite.push(V(s * x, y, 0));
  for (const h of [6, 3.5, 1.5])
    for (let t = -h; t <= h; t += h / 11)
      for (const a of [-h, h])
        for (const b of [-h, h]) cube.push(V(t, a, b), V(a, t, b), V(a, b, t));
  for (let i = 0; i < 1300; i++) {
    const y = 1 - i / 650;
    const q = Math.sqrt(1 - y * y);
    planet.push(
      V(Math.cos(i * 2.39996) * q * 5, y * 5, Math.sin(i * 2.39996) * q * 5),
    );
  }
  for (let i = 0; i < 900; i++) {
    const a = R() * T;
    const r = 6.5 + R() * 3;
    rings.push(V(Math.cos(a) * r, (R() - 0.5) * 0.2, Math.sin(a) * r));
  }
  for (let y = -8; y <= 4; y += 0.45) {
    const r = y < -4 ? 2.3 * Math.sqrt((y + 8) / 4) : 2.3;
    for (let a = 0; a < T; a += 0.5 / Math.max(r, 0.5))
      rocket.push(V(Math.cos(a) * r, y + 1, Math.sin(a) * r));
  }
  for (let i = 0; i < 1800; i++) {
    const r = R() * 10;
    const a = r * 0.7 + ((i % 3) * T) / 3 + R() * 0.5;
    galaxy.push(
      V(Math.cos(a) * r, (R() - 0.5) * (1.8 - r * 0.15), Math.sin(a) * r),
    );
  }

  const shapes = [satellite, cube, planet, rocket, galaxy];
  const colors = [0x6f8cff, 0x7c9cff, 0x5570e0, 0x8ea6ff, 0xa9bcff];
  const models = sections.map((_, i) => {
    const kind = i === 0 ? 0 : i === count - 1 ? 4 : 1 + ((i - 1) % 3);
    const group = new THREE.Group();
    cloud(
      shapes[kind].filter((_, k) => k % 2),
      colors[kind],
      0.75,
      zero,
      group,
    );
    cloud(
      shapes[kind].filter((_, k) => !(k % 2)),
      0xffffff,
      0.75,
      one,
      group,
    );
    if (kind === 2) cloud(rings, 0xf0b27a, 0.45, dot, group);
    group.position.z = -i * GAP;
    group.userData = { kind, turn: i, tilt: 0 };
    scene.add(group);
    return group;
  });
  const stars = Array.from({ length: 2600 }, () =>
    V(
      (R() - 0.5) * 160,
      (R() - 0.5) * 110,
      30 - R() * (GAP * (count - 1) + 150),
    ),
  );
  cloud(stars, 0xcdd8ff, 0.55, dot);
  const nodes = Array.from({ length: 420 }, () =>
    V(
      (R() - 0.5) * 160,
      (R() - 0.5) * 110,
      30 - R() * (GAP * (count - 1) + 150),
    ),
  );
  const lines = [];
  nodes.forEach((a) =>
    nodes
      .filter((b) => b !== a && a.distanceTo(b) < 17)
      .slice(0, 2)
      .forEach((b) => lines.push(a, b)),
  );
  const lineGeometry = new THREE.BufferGeometry().setFromPoints(lines);
  const lineMaterial = new THREE.LineBasicMaterial({
    color: 0x34467e,
    transparent: true,
    opacity: 0.5,
  });
  made.push(lineGeometry, lineMaterial);
  scene.add(new THREE.LineSegments(lineGeometry, lineMaterial));
  cloud(nodes, 0xffffff, 1.2, dot);
  const gates = Array.from({ length: count - 1 }, (_, i) => {
    const ring = Array.from({ length: 90 }, (_, k) =>
      V(Math.cos((k * T) / 90) * 17, Math.sin((k * T) / 90) * 17, 0),
    );
    const gate = cloud(ring, 0x4f6cff, 0.9, i % 2 ? zero : one);
    gate.position.z = -i * GAP - GAP / 2;
    return gate;
  });
  const flames = models
    .filter((m) => m.userData.kind === 3)
    .map((m) =>
      cloud(
        Array.from({ length: 260 }, () => V(0, 0, 0)),
        0xffa860,
        0.9,
        one,
        m,
      ),
    );

  let current = 0;
  let time = 0;
  let frame = 0;
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = holder;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  resize();
  window.addEventListener("resize", resize);

  let drag = null;
  let held = null;
  let mouseX = 0;
  let mouseY = 0;
  const down = (e) => {
    if (e.target.closest("a, button, .flight-card")) return;
    drag = [e.clientX, e.clientY];
    held = models[Math.round(current)];
    root.classList.add("dragging");
  };
  const move = (e) => {
    mouseX = e.clientX / window.innerWidth - 0.5;
    mouseY = e.clientY / window.innerHeight - 0.5;
    if (!drag) return;
    held.userData.turn += (e.clientX - drag[0]) * 0.01;
    held.userData.tilt = Math.max(
      -1.2,
      Math.min(1.2, held.userData.tilt + (e.clientY - drag[1]) * 0.008),
    );
    drag = [e.clientX, e.clientY];
  };
  const up = () => {
    drag = null;
    held = null;
    root.classList.remove("dragging");
  };
  root.addEventListener("pointerdown", down);
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", up);
  const dots = [...root.querySelectorAll(".flight-dots button")];
  dots.forEach((b, i) => {
    b.onclick = () =>
      sections[i].scrollIntoView({ behavior: still ? "auto" : "smooth" });
  });

  let burst = 0;
  const celebrate = (e) => {
    if (!still && e.target.closest("a[data-register]")) burst = 1;
  };
  root.addEventListener("click", celebrate);

  const draw = () => {
    const box = root.getBoundingClientRect();
    const progress = Math.min(
      1,
      Math.max(0, -box.top / Math.max(1, box.height - window.innerHeight)),
    );
    const speed = progress * (count - 1) - current;
    current += still ? speed : speed * 0.07;
    if (!still) time += 0.016;
    camera.position.set(
      still ? 0 : mouseX * 5,
      still ? 0 : -mouseY * 4,
      -current * GAP + 28,
    );
    camera.lookAt(still ? 0 : mouseX, 0, -current * GAP);
    camera.fov = 60 + (still ? 0 : Math.min(28, Math.abs(speed) * 45));
    camera.updateProjectionMatrix();
    const wide = holder.clientWidth > 800;
    models.forEach((m) => {
      m.position.x = wide ? 9 : 0;
      m.position.y = wide ? 0 : 6;
      const kind = m.userData.kind;
      m.scale.setScalar((wide ? 1 : 0.65) * (kind === 0 ? 1.15 : 1));
      if (!still && m !== held) m.userData.turn += 0.005;
      const lean = [0.25, time * 0.2, 0.35, 0, 0.7][kind];
      m.rotation.set(
        lean + m.userData.tilt,
        m.userData.turn,
        kind === 3 ? -0.25 : 0,
      );
    });
    sections.forEach((section, i) => {
      const d = Math.max(-1, Math.min(1, i - current));
      const card = section.firstElementChild;
      card.style.opacity = 1 - Math.min(0.9, Math.abs(d) * 1.2);
      card.style.transform = still
        ? ""
        : `rotateY(${d * 40}deg) translateZ(${-Math.abs(d) * 200}px)`;
    });
    flames.forEach((flame) => {
      const spot = flame.geometry.attributes.position;
      for (let i = 0; i < spot.count; i++) {
        const p = (i / spot.count + time * 1.3) % 1;
        spot.setXYZ(
          i,
          Math.cos(i * 2.4) * p * 2.2,
          5 + p * 8,
          Math.sin(i * 2.4) * p * 2.2,
        );
      }
      spot.needsUpdate = true;
    });
    gates.forEach((gate, i) => {
      gate.rotation.z = time * (i % 2 ? 0.15 : -0.15);
    });
    dots.forEach((b, i) => b.classList.toggle("on", Math.round(current) === i));
    if (burst) {
      const active = models[Math.round(current)];
      active.scale.multiplyScalar(
        1 + Math.sin(Math.min(1, burst / 70) * Math.PI) * 0.45,
      );
      burst = burst > 70 ? 0 : burst + 1;
    }
    renderer.render(scene, camera);
    frame = requestAnimationFrame(draw);
  };
  draw();

  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("resize", resize);
    root.removeEventListener("click", celebrate);
    root.removeEventListener("pointerdown", down);
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", up);
    made.forEach((item) => item.dispose());
    renderer.dispose();
    renderer.domElement.remove();
  };
}

export default function EventsPage() {
  const root = useRef(null);
  const holder = useRef(null);
  const { content: page } = usePageContent("events");

  // Entries added in the website's editor replace the samples.
  const entries = page.items ?? [];
  const stops = (entries.length || events.length) + 2;

  // Rebuild the scene when the number of stops changes.
  useEffect(() => {
    try {
      return startFlight(root.current, holder.current);
    } catch (error) {
      console.error("3D view unavailable", error);
    }
  }, [stops, entries.length]);

  const now = new Date();
  const upcoming = events
    .filter((e) => new Date(e.date) >= now)
    .sort((a, b) => new Date(a.date) - new Date(b.date));
  const past = events
    .filter((e) => new Date(e.date) < now)
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  return (
    <div className="flight" ref={root}>
      <div className="flight-sky" ref={holder} aria-hidden="true" />
      <nav className="flight-dots" aria-label="Events sections">
        {Array.from({ length: stops }, (_, i) => (
          <button type="button" key={i} aria-label={`Go to section ${i + 1}`}>
            ✦
          </button>
        ))}
      </nav>
      <div className="flight-stops">
        <section className="flight-stop">
          <div>
            <small>NEXUS / TECH EVENTS</small>
            <h1>{page.title}</h1>
            <p>{page.description}</p>
            <p>Scroll to fly through. Drag to rotate.</p>
          </div>
        </section>
        {entries.map((item, index) => (
          <section className="flight-stop" key={index}>
            <ul className="flight-entry">
              <li className="flight-card">
                <small>FROM THE CLUB</small>
                {page.images?.[index] && (
                  <img src={imageUrl(page.images[index])} alt="" />
                )}
                <h2>{item}</h2>
              </li>
            </ul>
          </section>
        ))}
        {(entries.length ? [] : [...upcoming, ...past]).map((event) => {
          const isPast = new Date(event.date) < now;
          return (
            <section className="flight-stop" key={event.title}>
              <div className="flight-card">
                <small>{isPast ? "PAST EVENT" : "UPCOMING EVENT"}</small>
                <h2>{event.title}</h2>
                <p>
                  <time dateTime={event.date}>
                    {formatDate.format(new Date(event.date))}
                  </time>
                  <br />
                  {event.venue}
                </p>
                <p>{event.description}</p>
                {event === upcoming[0] && (
                  <p className="flight-countdown">
                    {countdown(event.date, now)}
                  </p>
                )}
                {!isPast &&
                  (event.link ? (
                    <a
                      data-register
                      href={event.link}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Register
                    </a>
                  ) : (
                    <p>Registration opens soon</p>
                  ))}
              </div>
            </section>
          );
        })}
        <section className="flight-stop">
          <div className="flight-card">
            <h2>Join Nexus</h2>
            <p>Come to the next event and meet the club.</p>
          </div>
        </section>
      </div>
    </div>
  );
}
