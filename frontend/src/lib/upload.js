import { pageUrl } from "./api.js";

/** Uploads that worked, so a second try at publishing sends nothing twice. */
const sent = new Map();

async function upload(slug, token, media) {
  // A bundled clip or photo is fetched once and stored with the event.
  const body = media.blob ?? (await (await fetch(media)).blob());
  const response = await fetch(pageUrl(slug) + "/media", {
    method: "POST",
    headers: { "Content-Type": body.type, Authorization: "Bearer " + token },
    body,
  });
  if (!response.ok)
    throw Object.assign(new Error("Upload refused"), {
      status: response.status,
    });
  sent.set(media, (await response.json()).id);
}

const AT_ONCE = 3;

/** Replace every new file in the event details with its stored id. */
export async function uploadMedia(slug, token, details, onStep) {
  const isNew = (media) =>
    media && typeof media !== "number" && !sent.has(media);
  const waiting = [
    ...new Set(details.flatMap(({ video, photos = [] }) => [video, ...photos])),
  ].filter(isNew);
  const total = waiting.length;
  let started = 0;
  async function work() {
    while (waiting.length) {
      const media = waiting.shift();
      onStep(++started, total);
      await upload(slug, token, media);
    }
  }
  await Promise.all(Array.from({ length: AT_ONCE }, work));
  const idOf = (media) => sent.get(media) ?? media;
  return details.map((detail) => ({
    ...detail,
    ...(detail.video && { video: idOf(detail.video) }),
    ...(detail.photos && { photos: detail.photos.map(idOf) }),
  }));
}

/** Stored ids can vanish when the server refuses them, so start again. */
export const forgetUploads = () => sent.clear();
