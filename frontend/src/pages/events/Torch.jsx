import { useEffect, useRef } from "react";
import { Poster } from "./parts.jsx";

/**
 * The poster in a dark room. The pointer or a finger carries the torch, and it
 * wanders by itself until then. `lit` turns the lights on.
 */
export default function Torch({ event, lit, still }) {
  const room = useRef(null);
  useEffect(() => {
    const node = room.current;
    // The whole section steers the light, so it finds the poster early.
    const area = node.closest("article");
    if (lit || !event.image) return;
    const calm =
      still || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let x = 0.6;
    let y = 0.55;
    let hand = null;
    let frame = 0;
    const paint = () => {
      node.style.setProperty("--x", x * 100 + "%");
      node.style.setProperty("--y", y * 100 + "%");
    };
    const move = (e) => {
      const box = node.getBoundingClientRect();
      const within = (value) => Math.min(1, Math.max(0, value));
      hand = [
        within((e.clientX - box.left) / box.width),
        within((e.clientY - box.top) / box.height),
      ];
      if (calm) {
        [x, y] = hand;
        paint();
      }
    };
    const leave = () => (hand = null);
    const tick = (now) => {
      const t = now / 1000;
      const [toX, toY] = hand ?? [
        0.5 + 0.32 * Math.sin(t * 0.7),
        0.5 + 0.36 * Math.sin(t * 0.46 + 1),
      ];
      const pull = hand ? 0.16 : 0.03;
      x += (toX - x) * pull;
      y += (toY - y) * pull;
      paint();
      frame = requestAnimationFrame(tick);
    };
    const watch = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry.isIntersecting && !calm) frame = requestAnimationFrame(tick);
    });
    paint();
    watch.observe(node);
    area.addEventListener("pointermove", move);
    area.addEventListener("pointerdown", move);
    area.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
      area.removeEventListener("pointermove", move);
      area.removeEventListener("pointerdown", move);
      area.removeEventListener("pointerleave", leave);
    };
  }, [event.image, lit, still]);

  return (
    <div className={"nx-torch" + (lit ? " is-lit" : "")} ref={room}>
      <Poster event={event} />
      {event.image && (
        <div className="nx-torch-beam">
          <Poster event={event} />
        </div>
      )}
    </div>
  );
}
