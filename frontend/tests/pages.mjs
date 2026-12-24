import { chromium, expect } from "@playwright/test";
import { checkShell } from "./shell.mjs";

const browser = await chromium.launch({
  channel: process.env.CI ? undefined : "chrome",
});
try {
  const page = await browser.newPage();
  const root = process.env.SITE_URL ?? "http://127.0.0.1:4173/";
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  for (const slug of ["", "about", "team", "events", "projects", "contact"]) {
    await page.goto(root + slug);
    await page.reload();
    await expect(page.locator("nav a.active")).toHaveAttribute(
      "href",
      "/" + slug,
    );
    await expect(page.locator("h1")).toBeVisible();
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.screenshot({
        path: `test-results/pages/${slug || "home"}-${width}.png`,
        fullPage: true,
      });
    }
  }
  await page.goto(root + "contact");
  for (const [name, href] of [
    [/^\+91 78980 40053/, "tel:+917898040053"],
    [/^\+91 86270 83330/, "tel:+918627083330"],
    [/^Instagram @/, "https://www.instagram.com/nexus_muj/"],
    [
      /^LinkedIn Nexus/,
      "https://www.linkedin.com/company/nexus-manipal-jaipur/home/",
    ],
    [/^University email/, "mailto:nexus@muj.manipal.edu"],
    [/^Club Gmail/, "mailto:manipalnexus@gmail.com"],
  ])
    await expect(
      page.locator("main").getByRole("link", { name }),
    ).toHaveAttribute("href", href);
  const question = page.locator("summary", { hasText: "What kinds of events" });
  await question.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("details[open]")).toHaveCount(1);
  await expect(page.locator("details[open] p")).toBeVisible();
  await page.getByLabel("Full name").focus();
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("Email")).toBeFocused();
  await page.locator(".contact-form [type=submit]").click();
  await expect(page.locator(".contact-status")).toHaveCount(0);

  // In-page links must not change the address.
  for (const slug of ["", "contact", "events", "projects", "team"]) {
    await page.goto(root + slug);
    await page.reload();
    await expect(page.locator("h1")).toBeVisible();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await expect(page.locator("main")).toBeFocused();
    await expect(page).toHaveURL(root + slug);
  }
  await page.getByRole("link", { name: "Explore committees" }).click();
  await expect(page).toHaveURL(root + "team");
  await expect(
    page.getByRole("heading", { name: "Committees" }),
  ).toBeInViewport();

  for (const slug of ["", "about", "team", "events", "projects", "contact"])
    for (const width of [375, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(root + slug);
      await expect(page.locator("h1")).toBeVisible();
      expect(
        await page.evaluate(
          "document.documentElement.scrollWidth <= window.innerWidth",
        ),
        slug + " overflows at " + width,
      ).toBe(true);
    }
  await checkShell(page, root, ["about", "team", "events", "projects"]);

  // Phones get pictures. A clip loads only when the visitor chooses it.
  const pocket = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const phone = await pocket.newPage();
  const clips = [];
  phone.on("request", (request) => {
    if (request.resourceType() === "media") clips.push(request.url());
  });
  await phone.goto(root + "events");
  await expect(phone.locator(".nx-ev-wall img")).toHaveCount(3);
  await phone.locator("#moments").scrollIntoViewIfNeeded();
  await phone.locator("#path").scrollIntoViewIfNeeded();
  await expect(phone.locator("video")).toHaveCount(0);
  const padlock = await phone.locator(".nx-padlock-icon").boundingBox();
  expect([padlock.width, padlock.height]).toEqual([32, 36]);
  await phone.goto(root + "events?event=among-us-coded-chaos");
  const strip = phone.locator(".nx-brief-strip");
  await expect(strip).toBeVisible();
  await expect(phone.locator("dialog video")).toHaveCount(0);
  expect(clips).toEqual([]);
  await strip.getByRole("button", { name: /^Clip/ }).click();
  await expect(phone.locator("dialog video")).toHaveCount(1);
  await expect.poll(() => clips.length).toBeGreaterThan(0);
  await pocket.close();

  // Without a graphics card, Home keeps its still images and never freezes.
  const slow = await chromium.launch({
    channel: process.env.CI ? undefined : "chrome",
    args: [
      "--disable-gpu",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
    ],
  });
  try {
    const plain = await slow.newPage({
      viewport: { width: 1440, height: 900 },
    });
    await plain.goto(root);
    await expect(plain.locator(".nx-earth-fallback")).toBeVisible();
    await plain.goto(root + "about");
    await expect(plain.locator("h1")).toBeVisible();
  } finally {
    await slow.close();
  }

  // Empty database rows, at any revision, still show the built-in copy.
  for (const [slug, title, description, entry] of [
    [
      "events",
      "Events",
      "Find workshops, talks, and upcoming club events.",
      "Sherlock Holmes",
    ],
    [
      "projects",
      "Projects",
      "Explore the projects and missions our members are working on.",
      "Built to leave the ground",
    ],
  ]) {
    const api = "**/api/pages/" + slug;
    await page.route(api, (route) =>
      route.fulfill({
        json: {
          title,
          description,
          items: [],
          images: [],
          details: [],
          version: 3,
        },
      }),
    );
    const answered = page.waitForResponse(api);
    await page.goto(root + slug);
    await answered;
    // Give the answer time to replace the starting copy before looking.
    await page.waitForTimeout(500);
    await expect(page.locator("main")).toContainText(entry);
    await page.unroute(api);
  }

  await page.goto(root + "missions");
  await expect(page).toHaveURL(root + "projects");
  await page.goto(root + "no-such-page");
  await expect(page).toHaveURL(root);
  expect(errors).toEqual([]);
} finally {
  await browser.close();
}
