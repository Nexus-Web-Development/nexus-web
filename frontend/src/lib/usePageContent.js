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
    let active = true;
    let pending = false;
    async function refresh() {
      if (pending || document.hidden) return;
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
    refresh();
    // A sleeping API can take a minute. Show the starting copy long before.
    const patience = setTimeout(
      () => setState((current) => ({ ...current, ready: true })),
      2500,
    );
    document.addEventListener("visibilitychange", refresh);
    const timer = import.meta.env.PROD ? setInterval(refresh, 30000) : null;
    return () => {
      active = false;
      clearTimeout(patience);
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [page]);

  return state;
}
