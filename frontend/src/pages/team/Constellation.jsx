import { useEffect, useRef, useState } from "react";
import { canDraw3d } from "../../lib/graphics.js";
import cloudLarge from "./assets/earth/cloud-2k.webp";
import cloudSmall from "./assets/earth/cloud-1k.webp";
import dayLarge from "./assets/earth/day-3k.webp";
import daySmall from "./assets/earth/day-1k.webp";
import nightLarge from "./assets/earth/night-3k.webp";
import nightSmall from "./assets/earth/night-1k.webp";
import still from "./assets/earth/constellation.webp";
import { code, committees, links } from "./committees.js";

/**
 * The committees as a satellite constellation. The list beside it does the same
 * job, so assistive technology skips this one. three.js and the textures load
 * only when the section is close.
 */
export default function Constellation({ active, onSelect }) {
  const host = useRef(null);
  const labels = useRef([]);
  const scene = useRef(null);
  const latest = useRef({ active, onSelect });
  const [status, setStatus] = useState("waiting");

  useEffect(() => {
    latest.current = { active, onSelect };
    scene.current?.select(active);
  }, [active, onSelect]);

  useEffect(() => {
    const stop = new AbortController();
    const fail = () => {
      if (stop.signal.aborted) return;
      scene.current = null;
      setStatus("failed");
    };
    const near = new IntersectionObserver(
      async ([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        if (navigator.connection?.saveData || !canDraw3d()) {
          fail();
          return;
        }
        try {
          const { createConstellation } = await import("./constellation.js");
          if (stop.signal.aborted) return;
          const small = innerWidth < 900;
          const made = await createConstellation({
            host: host.current,
            // A copy: React empties the refs just before the scene stops.
            labels: [...labels.current],
            teams: committees,
            links,
            active: latest.current.active,
            maps: small
              ? [daySmall, nightSmall, cloudSmall]
              : [dayLarge, nightLarge, cloudLarge],
            onSelect: (i) => latest.current.onSelect(i),
            onLost: fail,
            signal: stop.signal,
          });
          if (stop.signal.aborted || !made) return;
          scene.current = made;
          made.select(latest.current.active);
          setStatus("ready");
        } catch {
          fail();
        }
      },
      { rootMargin: "700px" },
    );
    near.observe(host.current);
    return () => {
      near.disconnect();
      stop.abort();
      scene.current = null;
    };
  }, []);

  return (
    <div className="nx-sky" data-status={status} ref={host} aria-hidden="true">
      <img className="nx-sky-still" src={still} alt="" loading="lazy" />
      {committees.map(({ name }, i) => (
        <p
          key={name}
          className={i === active ? "nx-sat is-on" : "nx-sat"}
          ref={(element) => {
            labels.current[i] = element;
          }}
        >
          <span className="nx-mono">{code(i)}</span>
          <strong>{name}</strong>
        </p>
      ))}
    </div>
  );
}
