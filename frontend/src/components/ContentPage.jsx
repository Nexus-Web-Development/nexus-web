import { imageUrl } from "../lib/api.js";
import { useEffect, useState } from "react";
import { getPageContent, fallbackContent } from "../lib/content.js";

export default function ContentPage({ page }) {
  const [content, setContent] = useState(null);

  useEffect(() => {
    let active = true;

    let pending = false;
    async function refresh() {
      if (pending || document.hidden) return;
      pending = true;
      const result = await getPageContent(page);
      pending = false;
      if (active)
        setContent((current) => result ?? current ?? fallbackContent[page]);
    }
    refresh();
    document.addEventListener("visibilitychange", refresh);
    const timer = import.meta.env.VITE_API_URL
      ? setInterval(refresh, 30000)
      : null;

    return () => {
      active = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [page]);

  if (!content) return <p className="page-status">Loading…</p>;

  return (
    <section className="page">
      <p className="eyebrow">Nexus Space-Tech Club</p>
      <h1>{content.title}</h1>
      <p className="page-intro">{content.description}</p>
      {content.items.length > 0 && (
        <ul className="content-list">
          {content.items.map((item, index) => (
            <li
              key={index}
              className={
                content.images?.[index] ? "photo-card " + page : undefined
              }
            >
              {content.images?.[index] && (
                <img
                  loading="lazy"
                  src={imageUrl(content.images[index])}
                  alt=""
                />
              )}
              {item}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
