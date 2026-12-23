import { useEffect, useState } from "react";
import {
  fallbackContent,
  getPageContent,
  rememberedContent,
} from "./content.js";

const loaded = new Map();
const fields = ["title", "description", "items", "images", "details"];
const text = (content) =>
  JSON.stringify(fields.map((field) => content[field] ?? []));

function begin(page) {
  if (!loaded.has(page)) {
    const known = rememberedContent(page);
    if (known) loaded.set(page, known);
  }
  return {
    content: loaded.get(page) ?? fallbackContent[page],
    ready: loaded.has(page),
  };
}

/**
 * The page's content, kept fresh while the tab is visible. It opens with the
 * content of the last visit. On a first visit `ready` stays false until the
 * API answers or `patience` runs out, so a page can avoid flashing old lists.
 */
export function usePageContent(page, patience = 2500) {
  const [state, setState] = useState(() => begin(page));

  useEffect(() => {
    setState(begin(page));

    let active = true;
    let pending = false;
    async function refresh(initial = false) {
      if (pending || (!initial && document.hidden)) return;
      pending = true;
      const result = await getPageContent(page);
      pending = false;
      if (!active) return;
      setState((current) => {
        // The same content keeps its identity, so nothing on the page restarts.
        const content =
          result && text(result) !== text(current.content)
            ? result
            : current.content;
        if (result) loaded.set(page, content);
        return content === current.content && current.ready
          ? current
          : { content, ready: true };
      });
    }
    refresh(true);
    // A sleeping API can take a minute. Show the starting copy long before.
    const wait = setTimeout(
      () =>
        setState((current) =>
          current.ready ? current : { ...current, ready: true },
        ),
      patience,
    );
    const onVisibility = () => refresh(false);
    document.addEventListener("visibilitychange", onVisibility);
    const timer = import.meta.env.PROD
      ? setInterval(() => refresh(false), 30000)
      : null;
    return () => {
      active = false;
      clearTimeout(wait);
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [page, patience]);

  return state;
}
