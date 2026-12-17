import { useEffect, useMemo, useState } from "react";
import { fallbackContent, getPageContent } from "../lib/content.js";
import { MUJ, clubFile } from "./home/data.js";
import "./contact.css";

function safeHref(rawUrl) {
  const value = String(rawUrl ?? "").trim();
  if (/^https?:\/\//i.test(value) || /^mailto:/i.test(value)) return value;
  return "";
}

function normalizeChannel(item, index) {
  if (item && typeof item === "object") {
    const title = item.title || item.channel || `Channel ${index + 1}`;
    const url = safeHref(item.url || item.href || item.link);
    return {
      id: item.id || `channel-${index}`,
      label: item.label || "Channel",
      title,
      handle: item.handle || item.value || "",
      description: item.description || item.summary || "",
      url,
      actionLabel: item.actionLabel || `Open ${title}`,
    };
  }
  const text = String(item ?? "").trim();
  return {
    id: `channel-${index}`,
    label: "Channel",
    title: text || `Channel ${index + 1}`,
    handle: "",
    description: "",
    url: "",
    actionLabel: "",
  };
}

export default function Contact() {
  const [content, setContent] = useState(null);

  useEffect(() => {
    let active = true;
    let pending = false;

    async function refresh() {
      if (pending || document.hidden) return;
      pending = true;
      const result = await getPageContent("contact");
      pending = false;
      if (active) {
        setContent((current) => result ?? current ?? fallbackContent.contact);
      }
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
  }, []);

  const channels = useMemo(() => {
    if (!content) return [];
    const items = Array.isArray(content.items) ? content.items : [];
    return items.map(normalizeChannel);
  }, [content]);

  if (!content) return <p className="page-status">Loading…</p>;

  return (
    <section className="page nx-contact">
      <div className="nx-contact-head">
        <p className="eyebrow">06 · Contact</p>
        <h1>
          {content.title}
          <span className="nx-contact-dot">.</span>
        </h1>
        <p className="page-intro">{content.description}</p>
      </div>

      <div className="nx-contact-layout">
        <div>
          {channels.length === 0 ? (
            <div className="nx-contact-empty">
              No contact channels are currently listed. Check back soon or meet
              the chapter on campus at Manipal University Jaipur.
            </div>
          ) : (
            <ul className="nx-contact-channels" aria-label="Contact channels">
              {channels.map((ch) => (
                <li key={ch.id} className="nx-contact-card">
                  <span className="nx-contact-label">{ch.label}</span>
                  <h2>{ch.title}</h2>
                  {ch.handle && (
                    <p className="nx-contact-handle">{ch.handle}</p>
                  )}
                  {ch.description && (
                    <p className="nx-contact-desc">{ch.description}</p>
                  )}
                  {ch.url && (
                    <a
                      className="nx-contact-link"
                      href={ch.url}
                      target={
                        ch.url.startsWith("mailto:") ? undefined : "_blank"
                      }
                      rel={
                        ch.url.startsWith("mailto:")
                          ? undefined
                          : "noopener noreferrer"
                      }
                      aria-label={`${ch.actionLabel} — ${ch.title}`}
                    >
                      {ch.actionLabel}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        <aside
          className="nx-contact-aside"
          aria-labelledby="contact-base-title"
        >
          <span className="nx-contact-label">Campus Base · IST</span>
          <h2 id="contact-base-title">Manipal University Jaipur</h2>
          <address className="nx-contact-address">
            Department of Computer Science &amp; Engineering
            <br />
            Manipal University Jaipur, Rajasthan, India
            <br />
            {MUJ.lat.toFixed(4)}° N, {MUJ.lon.toFixed(4)}° E
          </address>
          <dl className="nx-contact-facts">
            {clubFile.map(([term, val]) => (
              <div key={term}>
                <dt>{term}</dt>
                <dd>{val}</dd>
              </div>
            ))}
          </dl>
          <p className="nx-contact-note">
            No club email address is published yet; direct inquiries go through
            the verified channels alongside.
          </p>
        </aside>
      </div>
    </section>
  );
}
