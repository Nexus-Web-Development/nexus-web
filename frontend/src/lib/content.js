import { fetchPage, imageUrl, mediaUrl } from "./api.js";
import escapeRoomPhone from "../pages/events/assets/escape-room-phone.webp";
import escapeRoom from "../pages/events/assets/escape-room.webp";
import amongUs from "../pages/home/assets/events/among-us.webp";
import designAThon from "../pages/home/assets/events/design-a-thon.webp";
import sherlock from "../pages/home/assets/events/sherlock.webp";
import upsideDown from "../pages/home/assets/events/upside-down-banner.webp";

/** Clips and photos cut from the club's own @nexus_muj reels. */
const shots = import.meta.glob("../pages/events/assets/*-[0-9].webp", {
  eager: true,
  import: "default",
  query: "?url",
});
const clips = import.meta.glob("../pages/events/assets/*.mp4", {
  eager: true,
  import: "default",
  query: "?url",
});
const recap = (name) => ({
  video: clips[`../pages/events/assets/${name}.mp4`],
  photos: Object.keys(shots)
    .filter((path) => path.includes(`/${name}-`))
    .sort()
    .map((path) => shots[path]),
});

const portraits = import.meta.glob("../pages/team/assets/portraits/*.webp", {
  eager: true,
  import: "default",
  query: "?url",
});

/** Stock portraits (Pexels licence, file name = photo id) until real ones. */
const people = (group, entries) =>
  entries.map(([name, role, photo]) => [
    name,
    { role, group, placeholder: true },
    portraits[`../pages/team/assets/portraits/${photo}.webp`],
  ]);
const finance = "Finance and Registration & Sponsorship and Curation";

const roster = [
  ...people("executive", [
    ["Aaroh Sinha", "President", 3400560],
    ["Vedant Mohan Sharma", "Vice President", 5728023],
    ["Renesh Balaji Lachireddy", "Technical Secretary", 20139590],
    ["Maulik Sharma", "General Secretary", 4962580],
    ["Eeshaan Singh", "Managing Director", 33261949],
    ["Shrikar Chennamsetty", "Events Director", 32836590],
    ["Saket Sharma", "Creative Director", 37556617],
    ["Rahul Kumawat", "Treasurer", 26872232],
  ]),
  ...people("core", [
    ["Tejas Narula", "TechOps Lead", 3771317],
    ["Kavyansh", "Finance Head", 12592315],
  ]),
  ...people("head", [
    ["Labya Chandrakar", "Events", 37720910],
    ["Aryan Tyagi", "Events", 7580994],
    ["Lakshita", "Events", 7688302],
    ["Reneeka Sharma", "Events", 39308263],
    ["Dishi", "Events", 10620268],
    ["Prachi", "Events", 29811345],
    ["Rashi", "Marketing", 14349071],
    ["Preksha Jain", finance, 10041272],
    ["Aditya Sarkar", finance, 20139545],
    ["Sarvagya Singh", "Operations & Logistics", 4307869],
    ["Dhruv", "Operations & Logistics", 16449213],
    ["Ridhima Gupta", "Social Media", 32358666],
    ["Anwesha", "Graphic Design", 8101969],
    ["Kaustav Paul", "Web Development", 20139530],
    ["Shaaz Adil", "Web Development", 19746166],
    ["Kaustav Halder", "Web Development", 7580940],
  ]),
];

/** Taken from @nexus_muj posts, like the Dispatch on the home page. */
const events = [
  [
    "Escape Room",
    {
      starts_at: "2027-03",
      summary:
        "A locked door, a wall of clues and a case file stamped top secret. Read the room, work it out and get out. The exact day, venue and registration link are on the way.",
      lock_clue: "Count the letters in each word: ESCAPE · ROOM · MARCH",
      lock_code: "645",
      lock_reward:
        "You’re in. Follow @nexus_muj so you hear the moment registration opens.",
    },
    escapeRoom,
  ],
  [
    "Sherlock Holmes: A Tech Mystery",
    {
      starts_at: "2026-10-10T12:00+05:30",
      ends_at: "2026-10-10T18:00+05:30",
      venue: "AB1 lobby",
      summary:
        "Clues, codes and secrets. Teams followed a trail of technical puzzles to close the case. Part of TechIdeate ’26 × Nexus, with a ₹15,000 prize pool.",
      ...recap("sherlock"),
      recap_url: "https://www.instagram.com/nexus_muj/reel/DfMgdg2TAy8/",
    },
    sherlock,
  ],
  [
    "Among Us: Coded Chaos",
    {
      starts_at: "2026-10-09T12:00+05:30",
      ends_at: "2026-10-09T18:00+05:30",
      venue: "AB1 lobby",
      summary:
        "Deceive, discuss, decipher, survive. An afternoon of social deduction with code at its core. Part of TechIdeate ’26 × Nexus, with a ₹15,000 prize pool.",
      ...recap("among-us"),
      recap_url: "https://www.instagram.com/nexus_muj/reel/DfcXy4aAdQO/",
    },
    amongUs,
  ],
  [
    "Into the Upside Down",
    {
      starts_at: "2026-08-08T12:00+05:30",
      venue: "AB1, ground floor",
      summary:
        "Our Stranger Things-inspired treasure hunt. Teams of one to four raced to crack codes and escape before the gate closed, for a ₹10,000 prize pool.",
      ...recap("upside-down"),
      recap_url: "https://www.instagram.com/nexus_muj/reel/DgrykFDAree/",
    },
    upsideDown,
  ],
  [
    "Design-A-Thon",
    {
      starts_at: "2026-02-07",
      summary:
        "A design contest by Nexus and LearnIT, powered by Unstop, with a ₹1 lakh prize pool.",
    },
    designAThon,
  ],
];

const collection = (entries) => ({
  items: entries.map(([text]) => text),
  details: entries.map(([, detail]) => detail),
  images: entries.map(([, , image]) => image ?? null),
});

/**
 * Copy shown until an editor publishes a page, and whenever the API cannot be
 * reached. The editor starts from it too, so nothing is typed twice.
 */
export const fallbackContent = {
  home: {
    title: "Nexus · Satellite & Space-Tech Club",
    description:
      "Nexus is the satellite and space-tech chapter of Manipal University Jaipur: a student crew exploring how things reach orbit, how they talk to the ground and what they see from up there.",
    items: [
      "Escape Room · Clues, locks and one way out. Coming in March",
      "TechIdeate ’26 × Nexus · Among Us: Coded Chaos & Sherlock Holmes: A Tech Mystery",
      "Into the Upside Down · our Stranger Things treasure hunt in AB1",
      "Meet our team heads · one team, one vision",
      "Follow @nexus_muj for event drops and recaps",
    ],
  },
  about: {
    title: "About Nexus",
    description:
      "At Manipal University Jaipur, we bring students together to learn how satellites reach orbit, send signals home and observe Earth.",
    ...collection([
      [
        "We explore how a satellite fits its power, radio and control systems into a small frame.",
        {},
      ],
      [
        "We study how ground stations receive signals from orbit and how to read satellite images.",
        {},
      ],
      [
        "We design coding challenges and puzzle hunts that get teams working together across campus.",
        {},
      ],
      [
        "Into the Upside Down",
        {
          kind: "achievement",
          summary:
            "On 8 August 2026, teams raced through AB1 to crack codes and find the clues we hid for our campus treasure hunt.",
        },
      ],
      [
        "TechIdeate ’26",
        {
          kind: "achievement",
          summary:
            "We hosted Coded Chaos on 9 October and Sherlock Holmes the next day. Teams used code and deduction to solve both challenges.",
        },
      ],
      [
        "Learn by building",
        {
          kind: "goal",
          summary:
            "Help students connect what they learn in class to the code and circuits that power a satellite.",
        },
      ],
      [
        "Track a satellite together",
        {
          kind: "goal",
          summary:
            "Work in teams to predict when a satellite will pass overhead and learn how a ground station receives its signal.",
        },
      ],
    ]),
  },
  projects: {
    title: "Built to leave the ground",
    description:
      "What Nexus members design, code and test, from a first sketch to a finished build.",
    items: [],
  },
  events: {
    title: "Nexus events",
    description:
      "Treasure hunts, tech mysteries, talks and workshops. See what is coming up and what you missed.",
    ...collection(events),
  },
  team: {
    title: "Meet the Team",
    description:
      "The students who plan the events, run the committees and keep Nexus in orbit.",
    ...collection(roster),
  },
  contact: {
    title: "Contact us",
    description:
      "Have a question, an idea, or want to build something together? We’d love to hear from you.",
    items: [],
  },
};

/** Descriptions seeded by the first migration, before anyone edits a page.
 * Keep these. A page can have a later revision and still be empty, as Events
 * and Projects are in the live database. Without them it loses its built-in copy.
 * About uses revision 1 alone. An editor can archive every entry and keep
 * the original description, leaving an intentionally empty public page.
 */
const seeds = {
  home: "Welcome to Nexus, the space-tech community at Manipal University Jaipur.",
  projects: "Explore the projects and missions our members are working on.",
  events: "Find workshops, talks, and upcoming club events.",
  team: "Meet the people building and supporting the Nexus community.",
  contact: "Get in touch with the Nexus Space-Tech Club.",
};

/** Replace untouched database seeds with the club's own starting copy. */
export function withStarter(page, content) {
  const untouched =
    content.version === 1 ||
    (!content.items.length && content.description === seeds[page]);
  const base = { images: [], details: [], ...content };
  return untouched ? { ...base, ...fallbackContent[page] } : base;
}

/** One object per entry: its name, photo and typed details. */
export function entriesOf({ items, images = [], details = [] }) {
  return items.map((title, index) => ({
    ...details[index],
    title,
    image: imageUrl(images[index] ?? null),
    video: mediaUrl(details[index]?.video),
    photos: (details[index]?.photos ?? []).map(mediaUrl),
    key: index,
  }));
}

/** The same event with a lighter copy of a large built-in poster. */
export const forPhone = (event) =>
  event.image === escapeRoom ? { ...event, image: escapeRoomPhone } : event;

const saved = (page) => "nexus-page-" + page;

/** What the API answered on the last visit, so the page can open with it. */
export function rememberedContent(page) {
  try {
    const content = JSON.parse(localStorage.getItem(saved(page)));
    return Array.isArray(content?.items) ? withStarter(page, content) : null;
  } catch {
    return null; // Storage is blocked or holds something else.
  }
}

export async function getPageContent(page) {
  if (!fallbackContent[page]) throw new Error(`Unknown page: ${page}`);

  try {
    const response = await fetchPage(page);
    if (!response?.ok) return null;
    const content = await response.json();
    if (!Array.isArray(content.items)) return null;
    try {
      // The answer itself: built-in images change address with each release.
      localStorage.setItem(saved(page), JSON.stringify(content));
    } catch {
      // Storage is full or blocked. The page only opens slower next time.
    }
    return withStarter(page, content);
  } catch {
    return null;
  }
}
