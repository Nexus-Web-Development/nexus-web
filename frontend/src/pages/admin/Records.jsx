import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { imageUrl } from "../../lib/api.js";
import { preparePhoto } from "../../lib/photo.js";

/** Names, limits and choices match backend/records.py. */
export const collections = {
  about: {
    fields: [{ name: "summary", label: "Summary", type: "long", max: 1500 }],
    groups: [
      { noun: "activity", title: "Activity", heading: "What we do" },
      {
        noun: "achievement",
        title: "Achievement title",
        heading: "Achievements",
      },
      { noun: "goal", title: "Goal title", heading: "Our goals" },
    ],
  },
  events: {
    noun: "event",
    title: "Event name",
    hint: "The Events page sorts by date, so order only matters for entries without one.",
    fields: [
      { name: "starts_at", label: "Starts", type: "when" },
      { name: "ends_at", label: "Ends", type: "when" },
      { name: "venue", label: "Venue", max: 120 },
      { name: "registration_url", label: "Registration link", type: "url" },
      { name: "summary", label: "Summary", type: "long", max: 1500 },
    ],
  },
  projects: {
    noun: "project",
    title: "Project name",
    hint: "The Projects page shows entries in this order.",
    fields: [
      {
        name: "status",
        label: "Status",
        options: [
          ["Planned", "Planned"],
          ["In progress", "In progress"],
          ["Testing", "Testing"],
          ["Completed", "Completed"],
        ],
      },
      { name: "area", label: "Area", max: 120 },
      { name: "summary", label: "Summary", type: "long", max: 1500 },
      { name: "links", label: "Links", type: "links" },
    ],
  },
  team: {
    noun: "member",
    title: "Full name",
    hint: "The Team page shows people in this order. Heads who share a role are grouped.",
    fields: [
      { name: "role", label: "Role or team", max: 120 },
      {
        name: "group",
        label: "Section",
        options: [
          ["executive", "Executive committee"],
          ["core", "Core committee"],
          ["head", "Team head"],
          ["web", "Website team"],
          ["member", "Member"],
        ],
      },
    ],
  },
};

/** Drop blanks so the API stores only what was filled in. */
export function toDetails(slug, row) {
  const details = {};
  if (slug === "about" && row.details.kind) details.kind = row.details.kind;
  for (const { name, type } of collections[slug].fields) {
    const value = row.details[name];
    if (type === "links") {
      const links = (value ?? [])
        .map(({ label, url }) => ({ label: label.trim(), url: url.trim() }))
        .filter(({ label, url }) => label || url);
      if (links.length) details[name] = links;
    } else if (value?.trim()) details[name] = value.trim();
  }
  if (row.details.archived) details.archived = true;
  if (row.details.placeholder) details.placeholder = true;
  return details;
}

function When({ label, value = "", onChange }) {
  const day = value.slice(0, 10);
  const time = value.slice(11, 16);
  const join = (nextDay, nextTime) =>
    onChange(nextDay && nextTime ? `${nextDay}T${nextTime}+05:30` : nextDay);
  return (
    <fieldset className="when">
      <legend>{label}</legend>
      <label>
        Date
        <input
          type="date"
          value={day}
          min="2000-01-01"
          max="2100-12-31"
          onChange={(event) => join(event.target.value, time)}
        />
      </label>
      <label>
        Time in Jaipur
        <input
          type="time"
          value={time}
          disabled={!day}
          onChange={(event) => join(day, event.target.value)}
        />
      </label>
    </fieldset>
  );
}

function Links({ value = [], onChange }) {
  const set = (index, change) =>
    onChange(
      value.map((link, i) => (i === index ? { ...link, ...change } : link)),
    );
  return (
    <fieldset className="links">
      <legend>Links</legend>
      {value.map((link, index) => (
        <div key={index}>
          <label>
            Label {index + 1}
            <input
              value={link.label}
              maxLength={60}
              required
              onChange={(event) => set(index, { label: event.target.value })}
            />
          </label>
          <label>
            Address {index + 1}
            <input
              type="url"
              value={link.url}
              maxLength={500}
              placeholder="https://"
              pattern="https?://.+"
              title="Start with https://"
              required
              onChange={(event) => set(index, { url: event.target.value })}
            />
          </label>
          <button
            type="button"
            onClick={() => onChange(value.filter((_, i) => i !== index))}
          >
            Remove link {index + 1}
          </button>
        </div>
      ))}
      <button
        type="button"
        disabled={value.length >= 5}
        onClick={() => onChange([...value, { label: "", url: "" }])}
      >
        + Add link
      </button>
    </fieldset>
  );
}

function Field({ field, value, onChange }) {
  const { label, type, max, options } = field;
  if (type === "when")
    return <When label={label} value={value} onChange={onChange} />;
  if (type === "links") return <Links value={value} onChange={onChange} />;
  const props = {
    value: value ?? "",
    maxLength: max,
    onChange: (event) => onChange(event.target.value),
  };
  return (
    <label className={type === "long" ? "wide" : undefined}>
      {label}
      {options ? (
        <select {...props}>
          <option value="">Not set</option>
          {options.map(([key, name]) => (
            <option key={key} value={key}>
              {name}
            </option>
          ))}
        </select>
      ) : type === "long" ? (
        <textarea rows={4} {...props} />
      ) : type === "url" ? (
        <input
          type="url"
          placeholder="https://"
          pattern="https?://.+"
          title="Start with https://"
          {...props}
          maxLength={500}
        />
      ) : (
        <input {...props} />
      )}
    </label>
  );
}

function Entry({
  slug,
  group,
  row,
  index,
  total,
  open,
  problem,
  actions,
  busy,
}) {
  const { fields } = collections[slug];
  const { title, noun } = group ?? collections[slug];
  const [error, setError] = useState("");
  const name = row.text.trim() || "New " + noun;
  const archived = Boolean(row.details.archived);
  const edit = (name, value) =>
    actions.edit({ ...row, details: { ...row.details, [name]: value } });

  async function choose(input) {
    const file = input.files[0];
    input.value = "";
    if (!file) return;
    setError("");
    busy(true);
    try {
      actions.edit({
        ...row,
        photo: await preparePhoto(file, slug === "team"),
        details: { ...row.details, placeholder: undefined },
      });
    } catch {
      setError(
        "Choose a JPG, PNG or WebP up to 10 MB. The previous photo is unchanged.",
      );
    } finally {
      busy(false);
    }
  }

  return (
    <li
      className={"entry" + (archived ? " is-archived" : "")}
      data-row={row.key}
      onInvalidCapture={actions.reveal}
    >
      <div className="entry-bar">
        <button
          type="button"
          className="entry-toggle"
          aria-expanded={open}
          onClick={actions.toggle}
        >
          <span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
          <strong>{name}</strong>
          <small>
            {archived
              ? "Archived"
              : (row.details.role ??
                row.details.status ??
                row.details.starts_at?.slice(0, 10))}
          </small>
        </button>
        <button
          type="button"
          data-move="up"
          aria-label={`Move ${name} up`}
          disabled={index === 0}
          onClick={() => actions.move(-1)}
        >
          ↑
        </button>
        <button
          type="button"
          data-move="down"
          aria-label={`Move ${name} down`}
          disabled={index === total - 1}
          onClick={() => actions.move(1)}
        >
          ↓
        </button>
      </div>
      {problem && (
        <p role="alert">
          {(fields.find((field) => problem.field.startsWith(field.name))
            ?.label ?? "This entry") +
            ": " +
            problem.message}
        </p>
      )}
      {/* Closed entries stay in the form so the browser still checks them. */}
      <div className="entry-body" hidden={!open}>
        <label className="wide">
          {title}
          <input
            required
            maxLength={500}
            pattern=".*\S.*"
            title="Enter a name"
            value={row.text}
            onChange={(event) =>
              actions.edit({ ...row, text: event.target.value })
            }
          />
        </label>
        {fields.map((field) => (
          <Field
            key={field.name}
            field={field}
            value={row.details[field.name]}
            onChange={(value) => edit(field.name, value)}
          />
        ))}
        {slug !== "about" && (
          <div className="entry-photo wide">
            {row.photo && (
              <img src={imageUrl(row.photo)} alt={"Photo for " + name} />
            )}
            <label>
              {row.photo ? "Replace photo" : "Add photo"}
              <span>
                {row.details.placeholder
                  ? "This is a stock photo. Replace it with the member’s own."
                  : slug === "team"
                    ? "Cropped to a 4:5 portrait. Ask the person before you publish it."
                    : "JPG, PNG or WebP, up to 10 MB."}
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => choose(event.target)}
              />
            </label>
            {row.photo && (
              <button
                type="button"
                onClick={() =>
                  actions.edit({
                    ...row,
                    photo: null,
                    details: { ...row.details, placeholder: undefined },
                  })
                }
              >
                Remove photo
              </button>
            )}
            {error && <p role="alert">{error}</p>}
          </div>
        )}
        <div className="entry-end wide">
          <button type="button" onClick={() => edit("archived", !archived)}>
            {archived ? "Restore to page" : "Archive"}
          </button>
          <button
            type="button"
            className="danger"
            onClick={() => {
              if (
                !row.text.trim() ||
                window.confirm(
                  `Delete ${name}? Archive it instead to hide it and keep the details.`,
                )
              )
                actions.remove();
            }}
          >
            Delete entry
          </button>
        </div>
      </div>
    </li>
  );
}

export default function Records(props) {
  const { groups } = collections[props.slug];
  if (!groups) return <RecordList {...props} />;
  return (
    <>
      <p>
        Select an entry to edit it. Archive it to hide it from the page.
        Sections with no visible entries stay hidden.
      </p>
      {groups.map((group) => (
        <RecordList key={group.noun} {...props} group={group} />
      ))}
    </>
  );
}

function RecordList({ slug, rows, update, busy, problem, group }) {
  const { noun, hint, heading } = group ?? collections[slug];
  const entries = group
    ? rows.filter((row) => (row.details.kind ?? "activity") === noun)
    : rows;
  const [open, setOpen] = useState(() => new Set());
  const list = useRef(null);
  const focus = useRef(null);

  // Reordering moves the DOM node, which drops focus. Put it back.
  useEffect(() => {
    if (!focus.current) return;
    const { key, direction } = focus.current;
    focus.current = null;
    const row = list.current.querySelector(`[data-row="${key}"]`);
    const wanted = row?.querySelector(`[data-move="${direction}"]`);
    const other = row?.querySelector(`[data-move]:not(:disabled)`);
    if (direction === "name") row?.querySelector("input")?.focus();
    else (wanted?.disabled ? other : wanted)?.focus();
  }, [rows]);

  const show = (key) => setOpen((current) => new Set(current).add(key));
  useEffect(() => {
    if (problem) show(problem.key);
  }, [problem]);

  function toggle(key) {
    setOpen((current) => {
      const next = new Set(current);
      if (!next.delete(key)) next.add(key);
      return next;
    });
  }
  function move(index, step) {
    const next = [...rows];
    // Swap neighbours in this section, keeping the other sections in place.
    const from = rows.indexOf(entries[index]);
    const to = rows.indexOf(entries[index + step]);
    [next[from], next[to]] = [next[to], next[from]];
    focus.current = {
      key: entries[index].key,
      direction: step < 0 ? "up" : "down",
    };
    update(next);
  }
  function add() {
    const key = crypto.randomUUID();
    show(key);
    focus.current = { key, direction: "name" };
    const details = group ? { kind: noun } : {};
    update([...rows, { key, text: "", photo: null, details }]);
  }

  return (
    <section className="records" aria-label={heading ?? "Entries"}>
      <h2>
        {heading ?? `${rows.length} ${noun}${rows.length === 1 ? "" : "s"}`}
      </h2>
      {!group && (
        <span>
          {hint} Archived entries stay here and leave the public page.
        </span>
      )}
      <ol ref={list}>
        {entries.map((row, index) => (
          <Entry
            key={row.key}
            slug={slug}
            group={group}
            row={row}
            index={index}
            total={entries.length}
            open={open.has(row.key)}
            problem={problem?.key === row.key ? problem : null}
            busy={busy}
            actions={{
              toggle: () => toggle(row.key),
              // Open the entry now, so the browser can point at the bad field.
              reveal: () => flushSync(() => show(row.key)),
              move: (step) => move(index, step),
              edit: (next) =>
                update((current) =>
                  current.map((entry) =>
                    entry.key === row.key ? next : entry,
                  ),
                ),
              remove: () =>
                update(rows.filter((entry) => entry.key !== row.key)),
            }}
          />
        ))}
      </ol>
      <button type="button" disabled={rows.length >= 100} onClick={add}>
        + Add {noun}
      </button>
    </section>
  );
}
