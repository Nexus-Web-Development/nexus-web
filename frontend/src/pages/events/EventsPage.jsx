import { useEffect, useRef } from "react";
import * as THREE from "three";
import markup from "./markup.html?raw";
import startEvents from "./eventsScript.js";
import events from "./eventsData.js";
import logo from "../home/assets/nexus-wordmark.webp";
import "./Events.css";

// Gives the script its own timers and listeners, and returns a way to undo them all.
function createScope(host) {
  const listeners = [];
  const timers = new Set();
  let alive = true;
  const listen = (target) => (type, handler, options) => {
    target.addEventListener(type, handler, options);
    listeners.push([target, type, handler, options]);
  };
  const wrap = (target, extra) =>
    new Proxy(target, {
      get(object, key) {
        if (key in extra) return extra[key];
        const value = Reflect.get(object, key);
        const isMethod = typeof value === "function" && /^[a-z]/.test(key);
        return isMethod ? value.bind(object) : value;
      },
      set: (object, key, value) => Reflect.set(object, key, value),
    });

  const scope = {
    window: wrap(window, { addEventListener: listen(window), THREE }),
    document: wrap(document, { addEventListener: listen(document) }),
    setTimeout: (fn, ms) => {
      const id = window.setTimeout(fn, ms);
      timers.add(id);
      return id;
    },
    setInterval: (fn, ms) => {
      const id = window.setInterval(fn, ms);
      timers.add(id);
      return id;
    },
    requestAnimationFrame: (fn) =>
      alive ? window.requestAnimationFrame((t) => alive && fn(t)) : 0,
    cancelAnimationFrame: (id) => window.cancelAnimationFrame(id),
    NEXUS_EVENTS: events,
    THREE,
  };

  const stop = () => {
    alive = false;
    timers.forEach((id) => window.clearTimeout(id));
    listeners.forEach(([t, type, fn, options]) =>
      t.removeEventListener(type, fn, options),
    );
    document.body.style.overflow = "";
    host.innerHTML = "";
  };
  return { scope, stop };
}

export default function EventsPage() {
  const root = useRef(null);

  useEffect(() => {
    const host = root.current;
    host.innerHTML = markup.replace("./assets/nexus-transparent.svg", logo);
    const { scope, stop } = createScope(host);

    // In-page links scroll. A plain #id would be read as a route on GitHub Pages.
    const jump = (event) => {
      const link = event.target.closest('a[href^="#"]');
      if (!link) return;
      event.preventDefault();
      const id = link.getAttribute("href").slice(1);
      if (id)
        document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    };
    host.addEventListener("click", jump);

    startEvents(scope);
    return () => {
      host.removeEventListener("click", jump);
      stop();
    };
  }, []);

  return <div className="ev-page" ref={root} />;
}
