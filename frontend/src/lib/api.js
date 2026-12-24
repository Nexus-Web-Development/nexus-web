/* The API answers on the site's own address: see vercel.json and vite.config.js. */
export const pageUrl = (slug) => "/api/pages/" + slug;

const request = (slug) => fetch(pageUrl(slug), { cache: "no-store" });
let early = null;

/** Asks for the opening page's content while its code is still loading. */
export function fetchEarly(slug) {
  early = { slug, answer: request(slug).catch(() => null) };
}

/** The page's content. Uses the early request once, if it was for this page. */
export function fetchPage(slug) {
  const started = early?.slug === slug ? early.answer : null;
  early = null;
  return started ?? request(slug);
}

export const imageUrl = (id) =>
  typeof id === "number" ? "/api/images/" + id : id;

/** Clips and extra photos: an uploaded id, a new file, or a bundled address. */
export const mediaUrl = (media) =>
  typeof media === "number"
    ? "/api/media/" + media
    : (media?.url ?? media ?? null);
