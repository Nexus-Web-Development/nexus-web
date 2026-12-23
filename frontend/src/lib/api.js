/* The API answers on the site's own address: see vercel.json and vite.config.js. */
export const pageUrl = (slug) => "/api/pages/" + slug;

export const imageUrl = (id) =>
  typeof id === "number" ? "/api/images/" + id : id;

/** Clips and extra photos: an uploaded id, a new file, or a bundled address. */
export const mediaUrl = (media) =>
  typeof media === "number"
    ? "/api/media/" + media
    : (media?.url ?? media ?? null);
