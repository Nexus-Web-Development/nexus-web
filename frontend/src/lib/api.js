const origin = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
export const editingEnabled =
  import.meta.env.MODE !== "pages" || Boolean(origin);
export const pageUrl = (slug) => origin + "/api/pages/" + slug;

export const imageUrl = (id) =>
  typeof id === "number" ? origin + "/api/images/" + id : id;
