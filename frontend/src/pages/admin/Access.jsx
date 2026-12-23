import { useEffect, useRef, useState } from "react";

export async function request(path, token, body) {
  const response = await fetch("/api/admin/" + path, {
    cache: "no-store",
    method: body ? (path === "members" ? "PUT" : "POST") : "GET",
    headers: {
      ...(token ? { Authorization: "Bearer " + token } : {}),
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (response.status === 429) {
    const seconds = response.headers.get("Retry-After") || "60";
    throw new Error(
      `Too many sign-in attempts. Try again in ${seconds} seconds.`,
    );
  }
  if (response.status === 503)
    throw new Error(
      "Editing is temporarily unavailable. Please try again later.",
    );
  if (!response.ok)
    throw new Error(
      response.status === 401
        ? "Session expired. Sign in again."
        : response.status === 403
          ? "Access denied. Ask the club owner for access."
          : "Request failed. Check the account and try again.",
    );
  return response.json();
}

export function Login({ onLogin }) {
  const button = useRef(null);
  const [error, setError] = useState("");
  const [paused, setPaused] = useState(false);
  const [local, setLocal] = useState(false);
  useEffect(() => {
    let active = true;
    const script = document.createElement("script");
    request("config")
      .then(({ client_id, local, read_only }) => {
        if (!active) return;
        if (read_only) {
          setPaused(true);
          setError(
            "Editing is temporarily paused. Public pages are still available.",
          );
          return;
        }
        if (!client_id) {
          if (local) setLocal(true);
          else setError("Google sign-in is awaiting server configuration.");
          return;
        }
        script.src = "https://accounts.google.com/gsi/client";
        script.onerror = () =>
          setError("Google sign-in could not load. Reload to retry.");
        script.onload = () => {
          if (!active) return;
          const google = window.google.accounts.id;
          google.initialize({
            client_id,
            callback: async ({ credential }) => {
              try {
                const session = await request("login", null, { credential });
                if (active) onLogin(session);
              } catch (e) {
                setError(e.message);
              }
            },
          });
          google.renderButton(button.current, {
            theme: "outline",
            size: "large",
          });
        };
        document.head.append(script);
      })
      .catch(() => {
        if (active) setError("Cannot reach the club API. Reload to try again.");
      });
    return () => {
      active = false;
      script.remove();
    };
  }, [onLogin]);
  async function openLocal(event) {
    event.preventDefault();
    const token = new FormData(event.currentTarget).get("token").trim();
    try {
      await request("pages/home", token);
      onLogin({ role: "local", token });
    } catch {
      setError("Check your editor token.");
    }
  }
  return (
    <main className="nx-home editor">
      <div className="editor-login">
        <p className="nx-mono">Nexus / MUJ</p>
        <h1>Club administration</h1>
        {!paused && !local && <p>Use your approved Google account.</p>}
        <div ref={button} />
        {local && (
          <form onSubmit={openLocal}>
            <label>
              Editor token
              <input
                name="token"
                type="password"
                autoComplete="off"
                required
                autoFocus
              />
            </label>
            <button type="submit">Open editor</button>
          </form>
        )}
        <p role="alert">{error}</p>
      </div>
    </main>
  );
}

export function Access({ token, sections }) {
  const [data, setData] = useState([[], []]);
  const [message, report] = useState("");
  const [draft, set] = useState({ email: "", role: "viewer", sections: [] });
  async function refresh(key) {
    const result = await Promise.all(
      ["members", "activity"].map((path) => request(path, key)),
    );
    setData(result);
  }
  useEffect(() => {
    refresh(token).catch((e) => report(e.message));
  }, [token]);
  async function save(value) {
    try {
      await request("members", token, value);
      set({ email: "", role: "viewer", sections: [] });
      await refresh(token);
      report("Access updated for " + value.email);
    } catch (e) {
      report(e.message);
    }
  }
  return (
    <section className="access">
      <h2>Member access</h2>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save(draft);
        }}
      >
        <label>
          Google email
          <input
            type="email"
            required
            value={draft.email}
            onChange={(e) => set({ ...draft, email: e.target.value })}
          />
        </label>
        <label>
          Role
          <select
            value={draft.role}
            onChange={(e) => set({ ...draft, role: e.target.value })}
          >
            <option value="viewer">Viewer · read only</option>
            <option value="editor">Editor · selected pages</option>
            <option value="admin">Admin · all pages</option>
          </select>
        </label>
        {draft.role === "editor" &&
          Object.entries(sections).map(([slug, name]) => (
            <label key={slug}>
              <input
                type="checkbox"
                checked={draft.sections.includes(slug)}
                onChange={(e) =>
                  set({
                    ...draft,
                    sections: e.target.checked
                      ? [...draft.sections, slug]
                      : draft.sections.filter((s) => s !== slug),
                  })
                }
              />
              {name}
            </label>
          ))}
        <button
          type="submit"
          disabled={draft.role === "editor" && !draft.sections.length}
        >
          Save access
        </button>
        <p role="status">{message}</p>
      </form>
      {data[0].map((m) => (
        <article key={m.email}>
          <strong>{m.email}</strong> · {m.role.replace("_", " ")}{" "}
          {m.sections.join(", ")}
          {m.role !== "super_admin" && (
            <div>
              <button onClick={() => set(m)}>Edit role</button>
              <button
                onClick={() => {
                  if (window.confirm("Remove access for " + m.email + "?"))
                    save({ ...m, role: "remove" });
                }}
              >
                Remove
              </button>
            </div>
          )}
        </article>
      ))}
      <h2>Recent activity</h2>
      <button onClick={() => refresh(token).catch((e) => report(e.message))}>
        Refresh activity
      </button>
      {data[1].map((event) => (
        <article key={event.id}>
          <strong>{event.action}</strong> · {event.target}
          <span>
            {event.actor} · {new Date(event.at).toLocaleString()}
          </span>
        </article>
      ))}
    </section>
  );
}
