import { useEffect, useRef } from "react";
import * as THREE from "three";
import markup from "./markup.html?raw";
import { usePageContent } from "../../lib/usePageContent.js";
import startEvents from "./eventsScript.js";
import events from "./eventsData.js";
import logo from "../home/assets/nexus-wordmark.webp";
import "./Events.css";

const FONTS =
  "https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap";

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
  const { content } = usePageContent("events");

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

  // Loaded as its own link, so a slow or blocked font host cannot stop the page.
  useEffect(() => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = FONTS;
    document.head.append(link);
    return () => link.remove();
  }, []);

  // The heading follows the title set in the site editor.
  useEffect(() => {
    const title = root.current.querySelector("h1 em");
    if (title) title.textContent = `${content.title}.`;
  }, [content.title]);

  return <div className="ev-page" ref={root} />;
}
