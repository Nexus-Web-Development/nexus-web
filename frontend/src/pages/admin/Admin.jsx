import { Access, Login, request } from "./Access.jsx";
import Records, { collections, toDetails } from "./Records.jsx";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import "@fontsource-variable/space-grotesk";
import "@fontsource-variable/jetbrains-mono";
import "../home/home.css";
import "./Admin.css";
import { origin, pageUrl } from "../../lib/api.js";
import { withStarter } from "../../lib/content.js";
import { uploadable } from "../../lib/photo.js";
import { forgetUploads, uploadMedia } from "../../lib/upload.js";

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
  const [user, login] = useState(null);
  const unsaved = useRef(false);
  useEffect(() => {
    document.title = "Editor · NEXUS MUJ";
    const warn = (event) => unsaved.current && event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);
  const leave = () => {
    if (unsaved.current && !window.confirm("Discard your unpublished changes?"))
      return false;
    unsaved.current = false;
    return true;
  };
  if (!user) return <Login onLogin={login} />;
  const local = user.role === "local";
  const allowed =
    user.role === "editor" ? user.sections : Object.keys(sections);
  const selected =
    allowed.includes(slug) || (slug === "access" && user.role === "super_admin")
      ? slug
      : allowed[0];
  async function logout() {
    if (!leave()) return;
    if (!local)
      try {
        await request("logout", user.token, {});
      } catch {
        window.alert(
          "Server logout failed. The session will expire automatically.",
        );
      }
    window.google?.accounts.id.disableAutoSelect();
    login(null);
    select("home");
  }
  return (
    <main className="nx-home editor">
      <header>
        <strong>Nexus / MUJ</strong>
        <span>
          {local
            ? "Local editor"
            : user.email + " · " + user.role.replace("_", " ")}
        </span>
        <button onClick={logout}>Sign out</button>
        {selected !== "access" && (
          <Link
            to={selected === "home" ? "/" : "/" + selected}
            target="_blank"
            rel="noreferrer"
          >
            View public page ↗
          </Link>
        )}
      </header>
      <p className="nx-mono">Club administration</p>
      <h1>
        {selected === "access"
          ? "Team and activity"
          : user.role === "viewer"
            ? "Page preview"
            : "Page editor"}
      </h1>
      <div className="workspace">
        <nav aria-label="Choose page">
          {Object.entries({
            ...sections,
            ...(user.role === "super_admin" ? { access: "Access & logs" } : {}),
          })
            .filter(([key]) => key === "access" || allowed.includes(key))
            .map(([key, name]) => (
              <button
                key={key}
                aria-pressed={key === selected}
                onClick={() => key !== selected && leave() && select(key)}
              >
                {name}
              </button>
            ))}
        </nav>
        {selected === "access" ? (
          <Access token={user.token} sections={sections} />
        ) : (
          <Editor
            key={selected}
            slug={selected}
            token={user.token}
            unsaved={unsaved}
            readonly={user.role === "viewer"}
          />
        )}
      </div>
    </main>
  );
}

const failures = {
  401: "Session ended. Sign out and sign in again.",
  403: "You cannot edit this page.",
  409: "Another editor saved first. Copy your changes and reload.",
  413: "Too much image data. Publish fewer photos at a time.",
  422: "Check names, formats and entry limits.",
  503: "Editing is disabled on the server.",
};

function Editor({ slug, token, unsaved, readonly }) {
  const [page, setPage] = useState(null);
  const [message, report] = useState("");
  const [problem, setProblem] = useState(null);
  const [saving, setSaving] = useState(false);
  const [rows, setRows] = useState([]);
  const [processing, setProcessing] = useState(false);
  const structured = slug in collections;
  const load = useCallback(
    (data, keys = []) => {
      setRows(
        data.items.map((text, index) => ({
          key: keys[index] ?? data.version + "-" + index,
          text,
          photo: data.images[index] ?? null,
          details: data.details[index] ?? {},
        })),
      );
      setPage(data);
      unsaved.current = false;
    },
    [unsaved],
  );
  useEffect(() => {
    const controller = new AbortController();
    // The public page leaves archived entries out. Load the full one.
    fetch(origin + "/api/admin/pages/" + slug, {
      signal: controller.signal,
      cache: "no-store",
      headers: { Authorization: "Bearer " + token },
    })
      .then(async (response) => {
        if (!response.ok) throw new Error(failures[response.status]);
        load(withStarter(slug, await response.json()));
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          report(
            failures[401] === error.message || failures[403] === error.message
              ? error.message
              : "Cannot load content. Check the API and reload.",
          );
      });
    return () => controller.abort();
  }, [slug, token, load]);

  function changed() {
    unsaved.current = true;
    report("");
    setProblem(null);
  }

  async function publish(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setSaving(true);
    report("");
    setProblem(null);
    try {
      const data = {
        title: values.get("title").trim(),
        description: values.get("description").trim(),
        version: page.version,
        ...(structured
          ? {
              items: rows.map((row) => row.text.trim()),
              images:
                slug === "about"
                  ? []
                  : await Promise.all(rows.map((row) => uploadable(row.photo))),
              details: await uploadMedia(
                slug,
                token,
                rows.map((row) => toDetails(slug, row)),
                (done, total) => report(`Uploading file ${done} of ${total}…`),
              ),
            }
          : {
              items: values
                .get("items")
                .split("\n")
                .map((line) => line.trim())
                .filter(Boolean),
            }),
      };
      const response = await fetch(pageUrl(slug), {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify(data),
      });
      forgetUploads();
      if (!response.ok) {
        const { detail } = await response.json().catch(() => ({}));
        if (response.status === 422 && Number.isInteger(detail?.entry)) {
          setProblem({ ...detail, key: rows[detail.entry].key });
          report(`Not published. Check entry ${detail.entry + 1}.`);
        } else
          report(failures[response.status] || "Could not publish. Try again.");
        return;
      }
      // Keep the keys, so entries that are open stay open.
      load(
        await response.json(),
        rows.map((row) => row.key),
      );
      report("Published to " + sections[slug] + ".");
    } catch (error) {
      report(
        error.status === 413
          ? "Clip storage is full. Remove a clip from an older event, publish, then try again."
          : failures[error.status] ||
              "Connection lost. Check the public page before retrying.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (!page) return <p role="status">{message || "Loading…"}</p>;
  return (
    <form onSubmit={publish} onChange={changed}>
      <fieldset disabled={readonly || saving || processing}>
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
        {structured ? (
          <Records
            slug={slug}
            rows={rows}
            problem={problem}
            update={(next) => {
              setRows(next);
              changed();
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
        {!readonly && (
          <footer>
            <button type="submit">
              {processing
                ? "Preparing files…"
                : saving
                  ? "Publishing…"
                  : "Publish changes"}
            </button>
            <span>Publishing updates the live page immediately.</span>
          </footer>
        )}
      </fieldset>
      <p role="status">{message}</p>
    </form>
  );
}
