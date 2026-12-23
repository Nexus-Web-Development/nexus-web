import { useEffect, useState } from "react";
import { fallbackContent, getPageContent } from "./content.js";

const loaded = new Map();

/**
 * The page's content, kept fresh while the tab is visible. `ready` is false
 * until the first answer (or failure), so pages can avoid flashing old lists.
 */
export function usePageContent(page) {
  const [state, setState] = useState(() => ({
    content: loaded.get(page) ?? fallbackContent[page],
    ready: loaded.has(page),
  }));

  useEffect(() => {
    setState({
      content: loaded.get(page) ?? fallbackContent[page],
      ready: loaded.has(page),
    });

    let active = true;
    let pending = false;
    async function refresh(initial = false) {
      if (pending || (!initial && document.hidden)) return;
      pending = true;
      const result = await getPageContent(page);
      pending = false;
      if (!active) return;
      if (result) loaded.set(page, result);
      setState((current) => ({
        content: result ?? current.content,
        ready: true,
      }));
    }
    refresh(true);
    // A sleeping API can take a minute. Show the starting copy long before.
    const patience = setTimeout(
      () => setState((current) => ({ ...current, ready: true })),
      2500,
    );
    const onVisibility = () => refresh(false);
    document.addEventListener("visibilitychange", onVisibility);
    const timer = import.meta.env.PROD
      ? setInterval(() => refresh(false), 30000)
      : null;
    return () => {
      active = false;
      clearTimeout(patience);
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [page]);

  return state;
}
