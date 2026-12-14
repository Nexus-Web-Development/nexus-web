import { useState } from "react";
import { imageUrl } from "../lib/api.js";

async function prepare(file) {
  if (
    !file ||
    !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
    file.size > 10 * 1024 * 1024
  )
    throw new Error();
  const photo = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 1200 / Math.max(photo.width, photo.height));
  canvas.width = Math.max(1, Math.round(photo.width * scale));
  canvas.height = Math.max(1, Math.round(photo.height * scale));
  canvas.getContext("2d").drawImage(photo, 0, 0, canvas.width, canvas.height);
  photo.close();
  const data = canvas.toDataURL("image/webp", 0.86);
  if (data.length > 1500000) throw new Error();
  return data;
}

export default function PhotoEntries({ rows, update, busy }) {
  const [error, setError] = useState("");
  async function choose(input, row) {
    const file = input.files[0];
    if (!file) return;
    input.value = "";
    setError("");
    busy(true);
    try {
      const photo = await prepare(file);
      update(rows.map((entry) => (entry === row ? { ...row, photo } : entry)));
    } catch {
      setError(
        "Choose a smaller JPG, PNG or WebP up to 10 MB. The previous image is unchanged.",
      );
    } finally {
      busy(false);
    }
  }
  return (
    <section className="photos">
      <h2>Entries</h2>
      <span>
        Give each entry a name or caption. Photos are optional. Publish to save
        changes.
      </span>
      {rows.map((row, index) => (
        <div className="entry" key={row.key}>
          {row.photo && (
            <img src={imageUrl(row.photo)} alt={row.text || "Selected photo"} />
          )}
          <label>
            Name or caption {index + 1}
            <input
              required
              maxLength={500}
              value={row.text}
              onChange={(e) =>
                update(
                  rows.map((item) =>
                    item === row ? { ...item, text: e.target.value } : item,
                  ),
                )
              }
            />
          </label>
          <label>
            {row.photo ? "Replace" : "Upload"} image {index + 1}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => choose(e.target, row)}
            />
          </label>
          {row.photo && (
            <button
              type="button"
              onClick={() =>
                update(
                  rows.map((entry) =>
                    entry === row ? { ...row, photo: null } : entry,
                  ),
                )
              }
            >
              Remove image
            </button>
          )}
          <button
            type="button"
            onClick={() => update(rows.filter((entry) => entry !== row))}
          >
            Delete entry
          </button>
        </div>
      ))}
      {error && <p role="alert">{error}</p>}
      <button
        type="button"
        disabled={rows.length >= 100}
        onClick={() =>
          update([...rows, { key: crypto.randomUUID(), text: "", photo: null }])
        }
      >
        + Add entry
      </button>
    </section>
  );
}
