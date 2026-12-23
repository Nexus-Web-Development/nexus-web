import { useEffect, useRef } from "react";
import sign from "../assets/pass-sign.webp";

const LINKS = 9; // Pieces of strap between the ceiling and the pass.
const GRAVITY = 2800; // px/s²
const STEP = 1 / 120;
const DRAG = 0.989;

/**
 * The club's facts on a pass that hangs from a strap. It swings in when it
 * comes into view and can be pulled around. The strap is a chain of points
 * (Verlet), and the pass is one last, long and heavy link. Nothing runs while
 * it hangs still, off screen or with reduced motion.
 */
export default function CrewPass({ facts }) {
  const hostRef = useRef(null);
  const cardRef = useRef(null);
  const strapRef = useRef(null);

  useEffect(() => {
    const host = hostRef.current;
    const card = cardRef.current;
    const strap = strapRef.current;
    let points = [];
    let middle = 0;
    let length = 0;
    let height = 0;
    let grab = null;
    let raf = 0;
    let last = 0;
    let quiet = 0;
    let visible = false;
    let arrived = false;

    /** Hangs the whole chain at an angle. 0 is straight down. */
    function hang(angle) {
      middle = host.clientWidth / 2;
      length = card.offsetTop;
      height = card.offsetHeight;
      points = Array.from({ length: LINKS + 2 }, (_, i) => {
        const along = i <= LINKS ? (length * i) / LINKS : length + height;
        const x = middle + Math.sin(angle) * along;
        const y = Math.cos(angle) * along;
        return { x, y, px: x, py: y };
      });
    }

    function draw() {
      const top = points[LINKS];
      const foot = points[LINKS + 1];
      const turn = Math.atan2(top.x - foot.x, foot.y - top.y);
      const speed = (foot.x - foot.px) / STEP;
      card.style.setProperty("--x", `${(top.x - middle).toFixed(2)}px`);
      card.style.setProperty("--y", `${(top.y - length).toFixed(2)}px`);
      card.style.setProperty("--turn", `${turn.toFixed(4)}rad`);
      const sway = Math.max(-22, Math.min(22, speed / 45));
      card.style.setProperty("--sway", `${sway.toFixed(2)}deg`);
      card.style.setProperty("--shine", (turn * 1.6 + sway / 40).toFixed(3));
      let d = `M${points[0].x} ${points[0].y}`;
      for (let i = 1; i < LINKS; i++) {
        const a = points[i];
        const b = i === LINKS - 1 ? top : points[i + 1];
        const x = i === LINKS - 1 ? b.x : (a.x + b.x) / 2;
        const y = i === LINKS - 1 ? b.y : (a.y + b.y) / 2;
        d += `Q${a.x.toFixed(1)} ${a.y.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
      }
      strap.setAttribute("d", d);
    }

    function step() {
      for (let i = 1; i < points.length; i++) {
        const p = points[i];
        const vx = (p.x - p.px) * DRAG;
        const vy = (p.y - p.py) * DRAG;
        p.px = p.x;
        p.py = p.y;
        p.x += vx;
        p.y += vy + GRAVITY * STEP * STEP;
      }
      const top = points[LINKS];
      const foot = points[LINKS + 1];
      for (let k = 0; k < 24; k++) {
        if (grab) {
          const f = grab.along;
          const share = 1 / ((1 - f) ** 2 + f ** 2);
          const dx = (grab.x - (top.x + (foot.x - top.x) * f)) * share;
          const dy = (grab.y - (top.y + (foot.y - top.y) * f)) * share;
          top.x += dx * (1 - f);
          top.y += dy * (1 - f);
          foot.x += dx * f;
          foot.y += dy * f;
        }
        for (let i = 0; i <= LINKS; i++) {
          const a = points[i];
          const b = points[i + 1];
          const want = i === LINKS ? height : length / LINKS;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const gap = Math.hypot(dx, dy) || 1;
          const off = (gap - want) / gap;
          // The ceiling never moves, and the pass outweighs the strap.
          const mine = i === 0 ? 0 : i === LINKS - 1 ? 0.8 : 0.5;
          a.x += dx * off * mine;
          a.y += dy * off * mine;
          b.x -= dx * off * (1 - mine);
          b.y -= dy * off * (1 - mine);
        }
      }
    }

    function frame(now) {
      const steps = Math.min(5, Math.max(1, Math.round((now - last) / 8.33)));
      last = now;
      for (let i = 0; i < steps; i++) step();
      const foot = points[LINKS + 1];
      const moving =
        Math.hypot(foot.x - foot.px, foot.y - foot.py) > 0.02 ||
        Math.abs(foot.x - middle) > 0.6;
      quiet = grab || moving ? 0 : quiet + 1;
      if (quiet > 30) {
        hang(0);
        draw();
        raf = 0;
        return;
      }
      draw();
      raf = requestAnimationFrame(frame);
    }

    function wake() {
      quiet = 0;
      if (raf || !visible) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }

    hang(0);
    draw();
    const resize = new ResizeObserver(() => {
      if (
        middle === host.clientWidth / 2 &&
        length === card.offsetTop &&
        height === card.offsetHeight
      )
        return;
      hang(0);
      draw();
    });
    resize.observe(host);
    resize.observe(card);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      return () => resize.disconnect();

    host.classList.add("is-live");
    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (!visible) {
          cancelAnimationFrame(raf);
          raf = 0;
          return;
        }
        if (!arrived) {
          arrived = true;
          hang(0.42);
        }
        wake();
      },
      { threshold: 0.15 },
    );
    io.observe(host);

    const place = (event) => {
      const box = host.getBoundingClientRect();
      return [event.clientX - box.left, event.clientY - box.top];
    };
    /** Follows the pointer, but only as far as the strap reaches. */
    const pull = (x, y) => {
      const reach = length + height * grab.along;
      const dx = x - grab.dx - middle;
      const dy = y - grab.dy;
      const k = Math.min(1, reach / (Math.hypot(dx, dy) || 1));
      grab.x = middle + dx * k;
      grab.y = dy * k;
    };
    const down = (event) => {
      if (event.button !== 0) return;
      const [x, y] = place(event);
      const top = points[LINKS];
      const foot = points[LINKS + 1];
      const ax = (foot.x - top.x) / height;
      const ay = (foot.y - top.y) / height;
      const t = ((x - top.x) * ax + (y - top.y) * ay) / height;
      const along = Math.max(0.05, Math.min(1, t));
      grab = {
        along,
        dx: x - (top.x + ax * height * along),
        dy: y - (top.y + ay * height * along),
      };
      pull(x, y);
      card.setPointerCapture(event.pointerId);
      host.classList.add("is-held");
      wake();
    };
    const move = (event) => {
      if (grab) pull(...place(event));
      if (event.pointerType !== "mouse") return;
      const box = card.getBoundingClientRect();
      const fx = (event.clientX - box.left) / box.width;
      const fy = (event.clientY - box.top) / box.height;
      card.style.setProperty("--fx", fx.toFixed(3));
      card.style.setProperty("--fy", fy.toFixed(3));
    };
    const drop = () => {
      grab = null;
      host.classList.remove("is-held");
    };
    const rest = () => {
      card.style.setProperty("--fx", "0.5");
      card.style.setProperty("--fy", "0.5");
    };
    card.addEventListener("pointerdown", down);
    card.addEventListener("pointermove", move);
    card.addEventListener("pointerleave", rest);
    card.addEventListener("lostpointercapture", drop);
    return () => {
      cancelAnimationFrame(raf);
      resize.disconnect();
      io.disconnect();
      card.removeEventListener("pointerdown", down);
      card.removeEventListener("pointermove", move);
      card.removeEventListener("pointerleave", rest);
      card.removeEventListener("lostpointercapture", drop);
    };
  }, []);

  return (
    <aside className="nx-pass" ref={hostRef} aria-label="Club file">
      <svg className="nx-pass-strap" aria-hidden="true">
        <defs>
          <linearGradient
            id="nx-pass-fade"
            gradientUnits="userSpaceOnUse"
            x1="0"
            y1="0"
            x2="0"
            y2="150"
          >
            <stop offset="0" stopColor="#1d2838" stopOpacity="0" />
            <stop offset="1" stopColor="#1d2838" />
          </linearGradient>
        </defs>
        <path id="nx-pass-line" ref={strapRef} />
        <text className="nx-mono" dy="4">
          <textPath href="#nx-pass-line" startOffset="100%" textAnchor="end">
            NEXUS · MUJ · NEXUS · MUJ —
          </textPath>
        </text>
      </svg>
      <div className="nx-pass-card" ref={cardRef}>
        <span className="nx-pass-clip" aria-hidden="true" />
        <div className="nx-pass-face">
          <p className="nx-pass-head nx-mono">
            <span>Crew pass</span>
            <span>NX-2020</span>
          </p>
          <img src={sign} alt="" loading="lazy" draggable="false" />
          <dl>
            {facts.map(([name, value]) => (
              <div key={name}>
                <dt className="nx-mono">{name}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <span className="nx-pass-code" aria-hidden="true" />
          <span className="nx-pass-foil" aria-hidden="true" />
        </div>
      </div>
      <p className="nx-pass-hint nx-mono" aria-hidden="true">
        Give it a pull
      </p>
    </aside>
  );
}
