import { editingEnabled, pageUrl } from "./api.js";
export const fallbackContent = {
  home: {
    title: "Explore beyond the ordinary",
    description:
      "Welcome to Nexus, the space-tech community at Manipal University Jaipur.",
    items: ["Discover our club", "Explore projects", "Meet the team"],
  },
  about: {
    title: "About Nexus",
    description:
      "Learn about our club, community, and work in space technology.",
    items: [],
  },
  projects: {
    title: "Projects",
    description:
      "Explore the projects and missions our members are working on.",
    items: [],
  },
  events: {
    title: "Events",
    description: "Find workshops, talks, and upcoming club events.",
    items: [],
  },
  team: {
    title: "Team",
    description: "Meet the people building and supporting the Nexus community.",
    items: [],
  },
  contact: {
    title: "Contact",
    description: "Get in touch with the Nexus Space-Tech Club.",
    items: [],
  },
};

export async function getPageContent(page) {
  const fallback = fallbackContent[page];
  if (!fallback) throw new Error(`Unknown page: ${page}`);
  if (!editingEnabled) return fallback;

  try {
    const response = await fetch(pageUrl(page), { cache: "no-store" });
    if (!response.ok) return null;

    const content = await response.json();
    return {
      title: content.title ?? fallback.title,
      description: content.description ?? fallback.description,
      images: content.images ?? [],
      items: Array.isArray(content.items) ? content.items : fallback.items,
    };
  } catch {
    return null;
  }
}
