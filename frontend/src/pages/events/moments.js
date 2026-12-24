import { dateLabel } from "../../lib/events.js";

/** Everything an event can show: its poster, its clip, then its photos. */
export function mediaOf({ image, video, photos = [] }) {
  return [
    image && { kind: "Poster", src: image },
    video && { kind: "Clip", src: photos[0] ?? image, video },
    ...photos.map((src) => ({ kind: "Photo", src })),
  ].filter(Boolean);
}

const HERO_PANELS = 5;
const PHONE_PANELS = 3;

/**
 * Panels for the hero, left to right: photos, then the latest clips, then the
 * poster of the next event at the right edge, clear of the title. Three fill
 * a phone, so it never downloads the others.
 */
export function heroPanels(upcoming, past, phone) {
  const filmed = past.filter(({ video }) => video).slice(0, 3);
  const next = upcoming.find(({ image }) => image);
  const main = [
    ...filmed.map((event) => mediaOf(event).find(({ video }) => video)),
    next && { src: next.image },
  ].filter(Boolean);
  const photos = past
    .flatMap(({ photos, image }) => [...photos.slice(1), image])
    .filter(Boolean)
    .map((src) => ({ src }));
  const panels = [
    ...photos.slice(0, Math.max(0, HERO_PANELS - main.length)),
    ...main,
  ];
  return phone ? panels.slice(-PHONE_PANELS) : panels;
}

const RING_MIN = 10;
const RING_MAX = 12;

/**
 * Takes one picture from each event in turn, so no event fills the ring.
 * Posters come last because the rest of the page shows them already. Phones
 * skip a clip whose still image is also in the event's photos.
 */
export function ringFrames(events, phone) {
  const sets = events.map((event) => ({
    event,
    media: mediaOf(event)
      .filter(({ video }) => !(phone && video && event.photos?.length))
      .sort((a, b) => (a.kind === "Poster") - (b.kind === "Poster")),
  }));
  const frames = [];
  for (let turn = 0; frames.length < RING_MAX; turn++) {
    const round = sets.filter(({ media }) => media[turn]);
    if (!round.length) break;
    for (const { event, media } of round)
      frames.push({
        ...media[turn],
        event,
        portrait: media[turn].kind === "Poster",
        tag: media[turn].kind,
        place: dateLabel(event) || "Date not listed",
        title: event.title,
        note: "Choose the picture to open the event",
      });
  }
  if (!frames.length) return [];
  // The ring needs a full circle, so a short list goes round again.
  const size = Math.min(RING_MAX, Math.max(RING_MIN, frames.length));
  return Array.from({ length: size }, (_, i) => ({
    ...frames[i % frames.length],
    key: i,
  }));
}
