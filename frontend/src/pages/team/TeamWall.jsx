import { useEffect, useRef } from "react";
import planning from "../events/assets/sherlock-3.webp";
import sign from "../events/assets/upside-down-1.webp";
import briefing from "./assets/wall/briefing.webp";
import committee from "./assets/wall/committee.webp";
import corridor from "./assets/wall/corridor.webp";
import crew from "./assets/wall/crew.webp";
import desk from "./assets/wall/desk.webp";
import outdoors from "./assets/wall/outdoors.webp";
import registration from "./assets/wall/registration.webp";

/** The middle picture of a column is the one in view when the page opens. */
const COLUMNS = [
  [outdoors, desk, planning],
  [briefing, crew, corridor],
  [registration, committee, sign],
];

/**
 * Real photos of the team on a leaning wall. The pointer tilts it and brings
 * back the colour, and scrolling slides its columns past each other. Nothing
 * moves by itself once the wall has settled, so it needs no pause control.
 */
export default function TeamWall() {
  const wall = useRef(null);
  useEffect(() => {
    const node = wall.current;
    const hero = node.closest("section");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    // Rest the light on the group photos until a pointer takes it.
    const rest = { x: 0.72, y: 0.4 };
    let goal = rest;
    let light = { ...rest };
    let frame = 0;
    let scroll = 0;

    function paint() {
      const step = calm.matches ? 1 : 0.09;
      light = {
        x: light.x + (goal.x - light.x) * step,
        y: light.y + (goal.y - light.y) * step,
      };
      const slide = calm.matches ? 0 : window.scrollY / hero.offsetHeight;
      scroll += (slide - scroll) * (calm.matches ? 1 : 0.16);
      node.style.setProperty("--x", light.x * 100 + "%");
      node.style.setProperty("--y", light.y * 100 + "%");
      node.style.setProperty("--tilt-x", calm.matches ? 0 : light.x - 0.5);
      node.style.setProperty("--tilt-y", calm.matches ? 0 : light.y - 0.5);
      node.style.setProperty("--scroll", scroll);
      const moving =
        Math.abs(goal.x - light.x) +
          Math.abs(goal.y - light.y) +
          Math.abs(slide - scroll) >
        0.001;
      frame = moving ? requestAnimationFrame(paint) : 0;
    }
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(paint);
    };
    const move = (event) => {
      const box = hero.getBoundingClientRect();
      goal = {
        x: (event.clientX - box.left) / box.width,
        y: (event.clientY - box.top) / box.height,
      };
      wake();
    };
    const leave = () => {
      goal = rest;
      wake();
    };
    const onScroll = () => {
      if (window.scrollY < hero.offsetHeight * 1.2) wake();
    };
    wake();
    hero.addEventListener("pointermove", move);
    hero.addEventListener("pointerleave", leave);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      hero.removeEventListener("pointermove", move);
      hero.removeEventListener("pointerleave", leave);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <div className="nx-wall" ref={wall} aria-hidden="true">
      <div className="nx-wall-plane">
        {COLUMNS.map((photos, column) => (
          <div key={column} style={{ "--way": column % 2 ? 1 : -1 }}>
            {photos.map((src) => (
              <img
                key={src}
                src={src}
                alt=""
                fetchpriority={src === crew ? "high" : undefined}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="nx-wall-grade" />
    </div>
  );
}
