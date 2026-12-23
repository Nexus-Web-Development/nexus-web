import { useEffect, useRef, useState } from "react";
import Clip from "../../../components/Clip.jsx";

/*
 * Thin lines between a few points over the image in focus, with small tags,
 * after the annotated Earth imagery that opens the EnduroSat site.
 */
function Constellation({ marks, meta }) {
  const d = marks.map(([x, y], i) => `${i ? "L" : "M"}${x * 300} ${y * 200}`);
  const tags = [
    [marks[1], "Taken from orbit"],
    [marks[3], meta],
  ];
  return (
    <svg
      className="nx-ring-net"
      viewBox="0 0 300 200"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path d={d.join("")} pathLength="1" />
      {marks.map(([x, y], i) => (
        <rect
          key={i}
          x={x * 300 - 1.6}
          y={y * 200 - 1.6}
          width="3.2"
          height="3.2"
        />
      ))}
      {tags.map(([[x, y], t]) => (
        <text
          key={t}
          x={x * 300 + (x > 0.7 ? -6 : 6)}
          y={y * 200 + (y > 0.5 ? -6 : 10)}
          textAnchor={x > 0.7 ? "end" : "start"}
        >
          {t}
        </text>
      ))}
    </svg>
  );
}

/*
 * A curved gallery seen from inside a slowly turning cylinder. Cards nearest
 * the viewer face forward; side cards angle in and fall away. Drag or use the
 * buttons and arrow keys to turn it. Autoplay stops for reduced motion and
 * while the pointer or focus is inside, or when `still` is set.
 *
 * A frame is { key, src, video, portrait, tag, place, title, note }. `video`
 * plays only while its card is in front. `portrait` pictures are shown whole.
 * Choosing the front card, or pressing Enter, calls `onOpen(frame)`.
 */
export default function OrbitRing({ frames, label, still, onOpen }) {
  const stageRef = useRef(null);
  const cardsRef = useRef([]);
  const [active, setActive] = useState(0);
  const angleRef = useRef(0);
  const api = useRef({});
  const latest = useRef({});
  useEffect(() => {
    latest.current = { still, open: (i) => onOpen?.(frames[i]) };
  });

  useEffect(() => {
    const stage = stageRef.current;
    const n = frames.length;
    const step = 360 / n;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let radius = 600;
    let velocity = 0;
    let target = null;
    let dragging = false;
    let lastX = 0;
    let travel = 0;
    let pressed = -1;
    let lastT = 0;
    let paused = false;
    let visible = true;
    let raf = 0;
    let last = performance.now();
    let current = -1;

    function measure() {
      const w = stage.clientWidth;
      const card = cardsRef.current[0]?.offsetWidth || 420;
      // Neighbours sit nearer the viewer on an inside cylinder, so keep the
      // radius large enough that they never cover the focused card.
      // More cards need a wider ring for the same gap between them.
      const gap = (card * 0.97) / Math.sin((step * Math.PI) / 180);
      radius = Math.max(card * 1.65, gap, Math.min(w * 0.62, card * 1.7));
    }

    function place() {
      const a0 = angleRef.current;
      let best = 0;
      let bestD = 999;
      cardsRef.current.forEach((el, i) => {
        if (!el) return;
        let a = ((((i * step + a0) % 360) + 540) % 360) - 180;
        const ad = Math.abs(a);
        if (ad < bestD) {
          bestD = ad;
          best = i;
        }
        if (ad > 78) {
          el.style.visibility = "hidden";
          return;
        }
        const rad = (a * Math.PI) / 180;
        const x = Math.sin(rad) * radius;
        const z = (1 - Math.cos(rad)) * radius * 0.82;
        el.style.visibility = "visible";
        el.style.transform = `translate3d(${x}px,0,${z}px) rotateY(${-a}deg)`;
        el.style.opacity = String(Math.max(0, 1 - Math.pow(ad / 80, 3)));
        el.style.setProperty("--focus", String(Math.max(0, 1 - ad / step)));
        el.style.zIndex = String(100 - Math.round(ad));
      });
      if (best !== current) {
        current = best;
        setActive(best);
      }
    }

    function tick(now) {
      raf = 0;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (target !== null) {
        const diff = target - angleRef.current;
        angleRef.current += diff * Math.min(1, dt * 7);
        if (Math.abs(diff) < 0.05) {
          angleRef.current = target;
          target = null;
        }
      } else if (!dragging) {
        angleRef.current += velocity * dt;
        velocity *= Math.pow(0.08, dt);
        const rest = paused || reduced.matches || latest.current.still;
        if (!rest && Math.abs(velocity) < 6) angleRef.current -= 5 * dt;
      }
      place();
      if (visible && !document.hidden) raf = requestAnimationFrame(tick);
    }
    function start() {
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    }

    api.current.go = (dir) => {
      const base = target ?? angleRef.current;
      target = Math.round((base - dir * step) / step) * step;
      velocity = 0;
      start();
    };
    api.current.goTo = (i) => {
      const base = target ?? angleRef.current;
      let delta = -(i * step) - base;
      delta = ((((delta + 180) % 360) + 360) % 360) - 180;
      target = base + delta;
      start();
    };

    function down(e) {
      if (e.button !== 0) return;
      dragging = true;
      target = null;
      travel = 0;
      // The stage captures the pointer, so remember which card was pressed.
      pressed = cardsRef.current.findIndex((el) => el?.contains(e.target));
      lastX = e.clientX;
      lastT = performance.now();
      velocity = 0;
      stage.setPointerCapture(e.pointerId);
      stage.classList.add("is-dragging");
    }
    function move(e) {
      if (!dragging) return;
      const now = performance.now();
      const dx = e.clientX - lastX;
      travel += Math.abs(dx);
      const deg = (dx / stage.clientWidth) * 70;
      angleRef.current += deg;
      velocity = (deg / Math.max(1, now - lastT)) * 1000;
      lastX = e.clientX;
      lastT = now;
      start();
    }
    function up(e) {
      const tap = dragging && e.type === "pointerup" && travel < 8;
      dragging = false;
      stage.classList.remove("is-dragging");
      if (!tap || pressed < 0) return;
      if (pressed === current) latest.current.open(pressed);
      else api.current.goTo(pressed);
    }
    const enter = () => (paused = true);
    const leave = () => (paused = false);

    const ro = new ResizeObserver(() => {
      measure();
      place();
    });
    ro.observe(stage);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) start();
    });
    io.observe(stage);
    const onVis = () => !document.hidden && start();
    document.addEventListener("visibilitychange", onVis);
    stage.addEventListener("pointerdown", down);
    stage.addEventListener("pointermove", move);
    stage.addEventListener("pointerup", up);
    stage.addEventListener("pointercancel", up);
    stage.addEventListener("pointerenter", enter);
    stage.addEventListener("pointerleave", leave);
    stage.addEventListener("focusin", enter);
    stage.addEventListener("focusout", leave);
    measure();
    place();
    start();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      stage.removeEventListener("pointerdown", down);
      stage.removeEventListener("pointermove", move);
      stage.removeEventListener("pointerup", up);
      stage.removeEventListener("pointercancel", up);
      stage.removeEventListener("pointerenter", enter);
      stage.removeEventListener("pointerleave", leave);
      stage.removeEventListener("focusin", enter);
      stage.removeEventListener("focusout", leave);
    };
  }, [frames]);

  const frame = frames[active];
  const pad = (i) => String(i + 1).padStart(2, "0");

  return (
    <div className="nx-ring">
      <div
        className="nx-ring-stage"
        ref={stageRef}
        role="group"
        aria-roledescription="carousel"
        aria-label={label}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") api.current.go(1);
          if (e.key === "ArrowLeft") api.current.go(-1);
          if (e.key === "Enter") onOpen?.(frame);
        }}
      >
        <div className="nx-ring-track">
          {frames.map((f, i) => (
            <figure
              key={f.key}
              className={
                "nx-ring-card" +
                (i === active ? " is-active" : "") +
                (f.portrait ? " is-portrait" : "")
              }
              ref={(el) => (cardsRef.current[i] = el)}
              aria-hidden={i !== active}
            >
              <span className="nx-ring-label">
                <b>{f.tag}</b>
                {f.place}
                <i />
              </span>
              <div className="nx-ring-media">
                {f.portrait && (
                  <img src={f.src} alt="" loading="lazy" draggable="false" />
                )}
                {f.video ? (
                  <Clip
                    src={f.video}
                    poster={f.src}
                    play={i === active && !still}
                  />
                ) : (
                  <img
                    src={f.src}
                    alt={f.title}
                    loading="lazy"
                    decoding="async"
                    draggable="false"
                  />
                )}
                {f.marks && <Constellation marks={f.marks} meta={f.meta} />}
                <span className="nx-ring-meta">
                  {pad(i)} / {String(frames.length).padStart(2, "0")}
                </span>
                <span className="nx-ring-corners" />
              </div>
            </figure>
          ))}
        </div>
        <div className="nx-ring-reticle" aria-hidden="true" />
      </div>

      <div className="nx-ring-hud">
        <button
          type="button"
          className="nx-ring-btn"
          onClick={() => api.current.go(-1)}
          aria-label="Previous image"
        >
          ←
        </button>
        <p className="nx-ring-caption" aria-live="polite">
          <span className="nx-mono">
            {pad(active)} — {frame.place}
          </span>
          <strong>{frame.title}</strong>
          <span className="nx-ring-credit">{frame.note}</span>
        </p>
        <button
          type="button"
          className="nx-ring-btn"
          onClick={() => api.current.go(1)}
          aria-label="Next image"
        >
          →
        </button>
      </div>
      <div className="nx-ring-dots" aria-hidden="true">
        {frames.map((f, i) => (
          <button
            key={f.key}
            type="button"
            tabIndex={-1}
            className={i === active ? "is-active" : undefined}
            onClick={() => api.current.goTo(i)}
          />
        ))}
      </div>
    </div>
  );
}
