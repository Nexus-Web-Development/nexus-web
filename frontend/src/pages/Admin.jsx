import PhotoEntries from "./PhotoEntries.jsx";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { pageUrl } from "../lib/api.js";
import "./Admin.css";

const sections = {
  home: "Home",
  about: "About Us",
  team: "Team",
  events: "Events",
  projects: "Projects",
  contact: "Contact",
};

export default function Admin() {
  const [slug, select] = useState("home");
  const [token, setToken] = useState("");
  return (
    <main className="editor">
      <header>
        <strong>Nexus / MUJ</strong>
        <Link
          to={slug === "home" ? "/" : "/" + slug}
          target="_blank"
          rel="noreferrer"
        >
          View public page ↗
        </Link>
      </header>
      <p className="eyebrow">Club administration</p>
      <h1>Page editor</h1>
      <div className="workspace">
        <nav aria-label="Choose page">
          {Object.entries(sections).map(([key, name]) => (
            <button
              key={key}
              aria-pressed={key === slug}
              onClick={() => select(key)}
            >
              {name}
            </button>
          ))}
        </nav>
        <Editor key={slug} slug={slug} token={token} setToken={setToken} />
      </div>
    </main>
  );
}

function Editor({ slug, token, setToken }) {
  const [page, setPage] = useState(null);
  const [message, report] = useState("");
  const [saving, setSaving] = useState(false);
  const [rows, setRows] = useState([]);
  const [processing, setProcessing] = useState(false);
  const url = pageUrl(slug);
  const supportsPhotos =
    ["team", "events", "projects"].includes(slug) &&
    Array.isArray(page?.images);
  function load(data) {
    setRows(
      data.items.map((text, index) => ({
        key: index,
        text,
        photo: data.images?.[index] ?? null,
      })),
    );
    setPage(data);
  }
  useEffect(() => {
    const controller = new AbortController();
    fetch(url, { signal: controller.signal, cache: "no-store" })
      .then((response) => {
        if (!response.ok) throw new Error();
        return response.json();
      })
      .then(load)
      .catch(() => {
        if (!controller.signal.aborted)
          report("Cannot load content. Check the API and reload.");
      });
    return () => controller.abort();
  }, [url]);

  async function publish(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const data = {
      title: values.get("title"),
      description: values.get("description"),
      images: supportsPhotos ? rows.map((row) => row.photo) : undefined,
      items: supportsPhotos
        ? rows.map((row) => row.text.trim())
        : values
            .get("items")
            .split("\n")
            .map((line) => line.trim())
            .filter(Boolean),
      version: page.version,
    };
    setSaving(true);
    report("");
    try {
      const response = await fetch(url, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token.trim(),
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        report(
          {
            401: "Check your editor token.",
            409: "Another editor saved first. Copy your changes and reload.",
            413: "Too much image data. Publish fewer photos at a time.",
            422: "Check names, formats and entry limits.",
            503: "Editing is disabled on the server.",
          }[response.status] || "Could not publish. Try again.",
        );
        return;
      }
      load(await response.json());
      report("Published to " + sections[slug] + ".");
    } catch {
      report("Connection lost. Check the public page before retrying.");
    } finally {
      setSaving(false);
    }
  }

  if (!page) return <p role="status">{message || "Loading…"}</p>;
  return (
    <form onSubmit={publish} onChange={() => report("")}>
      <fieldset disabled={saving || processing}>
        <legend>
          {sections[slug]} · Revision {page.version}
        </legend>
        <label>
          Title
          <input
            name="title"
            defaultValue={page.title}
            required
            maxLength={120}
          />
        </label>
        <label>
          Description
          <textarea
            name="description"
            rows={4}
            defaultValue={page.description}
            required
            maxLength={3000}
          />
        </label>
        {supportsPhotos ? (
          <PhotoEntries
            rows={rows}
            update={(next) => {
              setRows(next);
              report("");
            }}
            busy={setProcessing}
          />
        ) : (
          <label>
            Entries
            <span>
              One per line, up to 100 entries of 500 characters each. Remove a
              line to delete an entry.
            </span>
            <textarea
              name="items"
              rows={6}
              defaultValue={page.items.join("\n")}
            />
          </label>
        )}
        <label>
          Editor token
          <input
            type="password"
            autoComplete="off"
            required
            value={token}
            onChange={(e) => setToken(e.target.value)}
          />
        </label>
        <span>
          Publishing updates the live page immediately. Switching pages discards
          unsaved edits.
        </span>
        <footer>
          <button type="submit">
            {processing
              ? "Preparing image…"
              : saving
                ? "Publishing…"
                : "Publish changes"}
          </button>
          <button type="button" onClick={() => setToken("")}>
            Clear token
          </button>
        </footer>
      </fieldset>
      <p role="status">{message}</p>
    </form>
  );
}
