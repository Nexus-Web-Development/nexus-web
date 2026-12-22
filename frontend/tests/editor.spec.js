import { test, expect } from "@playwright/test";

test("six public pages and legacy redirect", async ({ page }) => {
  for (const slug of ["", "about", "projects", "team", "events", "contact"]) {
    await page.goto("/" + slug);
    await expect(page.locator("h1")).toBeVisible();
  }
  await page.goto("/missions");
  await expect(page).toHaveURL(/\/projects$/);
});

async function openEditor(page, section) {
  await page.goto("/admin");
  await page.getByLabel("Editor token").fill(process.env.ADMIN_TOKEN);
  await page.getByRole("button", { name: "Open editor" }).click();
  await page.getByRole("button", { name: section, exact: true }).click();
  await expect(page.locator("legend").first()).toContainText(section);
}

async function publish(page, section) {
  await page.getByRole("button", { name: "Publish changes" }).click();
  // The first Team publish also uploads every built-in portrait.
  await expect(page.getByRole("status")).toHaveText(
    "Published to " + section + ".",
    { timeout: 20_000 },
  );
}

const forms = {
  Team: {
    add: "+ Add member",
    name: "Full name",
    async fill(row) {
      await row.getByLabel("Role or team").fill("Radio");
      await row.getByLabel("Section").selectOption("head");
    },
    shown: ["Radio"],
  },
  Projects: {
    add: "+ Add project",
    name: "Project name",
    async fill(row) {
      await row.getByLabel("Status").selectOption("Testing");
      await row.getByLabel("Area").fill("Test area");
      await row.getByLabel("Summary").fill("Test summary");
      await row.getByRole("button", { name: "+ Add link" }).click();
      await row.getByLabel("Label 1").fill("Test code");
      await row.getByLabel("Address 1").fill("https://example.org/code");
    },
    shown: ["Testing", "Test area", "Test summary", "Test code"],
  },
};

for (const [section, form] of Object.entries(forms)) {
  test("publish typed records and photos on " + section, async ({ page }) => {
    test.skip(!process.env.ADMIN_TOKEN, "Use a disposable migrated database");
    await openEditor(page, section);
    await page.getByRole("button", { name: form.add }).click();
    const row = page.locator(".entry").last();
    await expect(row.getByLabel(form.name)).toBeFocused();
    await row.getByLabel(form.name).fill("Test entry");
    await form.fill(row);
    const file = row.locator("input[type=file]");
    await file.setInputFiles({
      name: "test.png",
      mimeType: "image/png",
      buffer: await page.locator("h1").screenshot(),
    });
    await expect(row.locator("img")).toBeVisible();
    await publish(page, section);

    const visitor = await page.context().newPage();
    const open = async () => {
      await visitor.goto("/" + section.toLowerCase());
      await expect(visitor.locator("h1")).toBeVisible();
    };
    await open();
    const entry = visitor
      .locator("main :is(li, article, .nx-crew-row)")
      .filter({ hasText: "Test entry" })
      .first();
    for (const text of form.shown) await expect(entry).toContainText(text);
    // A project shows its photo in the details dialog.
    const dialog = visitor.getByRole("dialog", { name: "Test entry" });
    const image = (section === "Projects" ? dialog : entry)
      .locator("img")
      .last();
    const showPhoto = async () => {
      if (section !== "Projects") return entry.scrollIntoViewIfNeeded();
      await entry.getByRole("button", { name: "Test entry" }).click();
      await expect(dialog).toContainText("Test summary");
    };
    await showPhoto();
    await expect(image).toHaveAttribute("src", /api\/images/);
    await expect
      .poll(() => image.evaluate((el) => el.naturalWidth))
      .toBeGreaterThan(0);
    const before = await image.getAttribute("src");

    // Replace, then remove the photo.
    await file.setInputFiles({
      name: "second.png",
      mimeType: "image/png",
      buffer: await page.locator("legend").first().screenshot(),
    });
    await expect(row.locator("img")).toHaveAttribute("src", /^data:/);
    await publish(page, section);
    await open();
    await showPhoto();
    await expect(image).toHaveAttribute("src", /api\/images/);
    expect(await image.getAttribute("src")).not.toEqual(before);
    await row.getByRole("button", { name: "Remove photo" }).click();
    await publish(page, section);
    await open();
    await expect(entry).toBeVisible();
    await expect(entry.locator("img")).toHaveCount(0);

    // Archive hides the entry and keeps its details.
    await row.getByRole("button", { name: "Archive" }).click();
    await publish(page, section);
    await open();
    await expect(visitor.getByText("Test entry")).toHaveCount(0);
    await openEditor(page, section);
    await expect(row).toContainText("Archived");
    await row.locator(".entry-toggle").click();
    await expect(row.getByLabel(form.name)).toHaveValue("Test entry");
    await row.getByRole("button", { name: "Restore to page" }).click();
    await publish(page, section);
    await open();
    for (const text of form.shown) await expect(entry).toContainText(text);

    page.once("dialog", (dialog) => dialog.accept());
    await row.getByRole("button", { name: "Delete entry" }).click();
    await publish(page, section);
    await open();
    await expect(visitor.getByText("Test entry")).toHaveCount(0);
  });
}

test("an empty published About page keeps its sections hidden", async ({
  page,
}) => {
  await page.route("**/api/pages/about", (route) =>
    route.fulfill({
      json: {
        title: "Published introduction",
        description:
          "Learn about our club, community, and work in space technology.",
        version: 2,
        items: [],
        images: [],
        details: [],
      },
    }),
  );
  await page.goto("/about");
  await expect(page.locator("h1")).toContainText("Published introduction");
  await expect(page.locator(".about-contact")).toBeVisible();
  await expect(
    page.locator(".about-activities, .about-achievements, .about-goals"),
  ).toHaveCount(0);
});

test("manage achievements and goals separately on About Us", async ({
  page,
}) => {
  test.skip(!process.env.ADMIN_TOKEN, "Use a disposable migrated database");
  const section = "About Us";
  await openEditor(page, section);
  const achievements = page.getByRole("region", { name: "Achievements" });
  const goals = page.getByRole("region", { name: "Our goals" });
  const achievement = achievements.locator(".entry").last();
  const goal = goals.locator(".entry").last();
  await achievements.getByRole("button", { name: "+ Add achievement" }).click();
  await achievement.getByLabel("Achievement title").fill("Test milestone");
  await achievement.getByLabel("Summary").fill("A completed activity");
  await goals.getByRole("button", { name: "+ Add goal" }).click();
  await goal.getByLabel("Goal title").fill("Test goal");
  await goal.getByLabel("Summary").fill("A future activity");
  await publish(page, section);

  const visitor = await page.context().newPage();
  await visitor.goto("/about");
  const past = visitor.getByRole("region", { name: "Achievements" });
  const future = visitor.getByRole("region", { name: "Our goals" });
  await expect(past).toContainText("A completed activity");
  await expect(future).toContainText("A future activity");
  await expect(past).not.toContainText("Test goal");
  for (const width of [375, 835, 1440]) {
    await visitor.setViewportSize({ width, height: 800 });
    const first = await past.boundingBox();
    const second = await future.boundingBox();
    expect(second.y).toBeGreaterThanOrEqual(first.y + first.height - 1);
    expect(await visitor.locator("html").evaluate((el) => el.scrollWidth)).toBe(
      width,
    );
  }

  await openEditor(page, section);
  await achievement.locator(".entry-toggle").click();
  await expect(achievement.getByLabel("Summary")).toHaveValue(
    "A completed activity",
  );
  await achievement.getByRole("button", { name: "Archive" }).click();
  await goal.locator(".entry-toggle").click();
  await goal.getByLabel("Goal title").fill("Updated goal");
  await publish(page, section);
  await visitor.reload();
  await expect(future).toContainText("Updated goal");
  await expect(visitor.getByText("Test milestone")).toHaveCount(0);
  await visitor
    .getByRole("region", { name: "Contact us" })
    .getByRole("link", { name: "Contact us" })
    .click();
  await expect(visitor).toHaveURL(/\/contact$/);
  await expect(visitor.locator(".nx-page-hero-contact")).toBeVisible();

  for (const row of [achievement, goal]) {
    page.once("dialog", (dialog) => dialog.accept());
    await row.getByRole("button", { name: "Delete entry" }).click();
  }
  await publish(page, section);
});

test("publish, archive and delete a typed event", async ({ page }) => {
  test.skip(!process.env.ADMIN_TOKEN, "Use a disposable migrated database");
  // The Events page is not built yet (#5), so check what visitors can read.
  const published = async () => {
    const content = await (await page.request.get("/api/pages/events")).json();
    const index = content.items.indexOf("Test entry");
    return index < 0
      ? null
      : { ...content.details[index], photo: Boolean(content.images[index]) };
  };
  await openEditor(page, "Events");
  await page.getByRole("button", { name: "+ Add event" }).click();
  const row = page.locator(".entry").last();
  await row.getByLabel("Event name").fill("Test entry");
  const starts = row.getByRole("group", { name: "Starts" });
  await starts.getByLabel("Date").fill("2099-01-10");
  await starts.getByLabel("Time in Jaipur").fill("14:00");
  await row.getByLabel("Venue").fill("Test lobby");
  await row
    .getByLabel("Registration link")
    .fill("https://example.org/register");
  await row.locator("input[type=file]").setInputFiles({
    name: "test.png",
    mimeType: "image/png",
    buffer: await page.locator("h1").screenshot(),
  });
  await expect(row.locator("img")).toBeVisible();
  await publish(page, "Events");
  expect(await published()).toEqual({
    starts_at: "2099-01-10T14:00+05:30",
    venue: "Test lobby",
    registration_url: "https://example.org/register",
    photo: true,
  });
  await row.getByRole("button", { name: "Archive" }).click();
  await publish(page, "Events");
  expect(await published()).toBeNull();
  await row.getByRole("button", { name: "Restore to page" }).click();
  await publish(page, "Events");
  expect(await published()).toMatchObject({ venue: "Test lobby" });
  page.once("dialog", (dialog) => dialog.accept());
  await row.getByRole("button", { name: "Delete entry" }).click();
  await publish(page, "Events");
  expect(await published()).toBeNull();
});

test("reorder entries and keep keyboard focus", async ({ page }) => {
  test.skip(!process.env.ADMIN_TOKEN, "Use a disposable migrated database");
  await openEditor(page, "Projects");
  for (const name of ["First", "Second"]) {
    await page.getByRole("button", { name: "+ Add project" }).click();
    await page.locator(".entry").last().getByLabel("Project name").fill(name);
  }
  const up = page.getByRole("button", { name: "Move Second up" });
  await up.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(".entry strong")).toHaveText(["Second", "First"]);
  await expect(
    page.getByRole("button", { name: "Move Second down" }),
  ).toBeFocused();
  await publish(page, "Projects");
  await page.goto("/projects");
  await expect(page.locator("main h3").first()).toHaveText("Second");
  await openEditor(page, "Projects");
  for (let i = 0; i < 2; i++) {
    await page.locator(".entry-toggle").first().click();
    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: "Delete entry" }).click();
  }
  await publish(page, "Projects");
});

test("invalid entries are not published and are pointed out", async ({
  page,
}) => {
  test.skip(!process.env.ADMIN_TOKEN, "Use a disposable migrated database");
  await openEditor(page, "Events");
  await page.getByRole("button", { name: "+ Add event" }).click();
  const row = page.locator(".entry").last();
  const save = page.getByRole("button", { name: "Publish changes" });

  // The browser opens a closed entry to show what is missing.
  await row.locator(".entry-toggle").click();
  await expect(row.getByLabel("Event name")).toBeHidden();
  await save.click();
  await expect(row.getByLabel("Event name")).toBeFocused();

  // The API checks what the browser cannot.
  await row.getByLabel("Event name").fill("Backwards");
  await row
    .getByRole("group", { name: "Starts" })
    .getByLabel("Date")
    .fill("2099-01-10");
  await row
    .getByRole("group", { name: "Ends" })
    .getByLabel("Date")
    .fill("2099-01-09");
  await save.click();
  await expect(page.getByRole("status")).toContainText("Not published");
  await expect(row.getByRole("alert")).toBeVisible();

  // Leaving asks first.
  page.once("dialog", (dialog) => dialog.dismiss());
  await page.getByRole("button", { name: "Team", exact: true }).click();
  await expect(row.getByLabel("Event name")).toHaveValue("Backwards");
});

test("a listed member gets a new name, role, section and photo", async ({
  page,
}) => {
  test.skip(!process.env.ADMIN_TOKEN, "Use a disposable migrated database");
  await openEditor(page, "Team");
  const row = page.locator(".entry").first();
  await row.locator(".entry-toggle").click();
  await expect(row).toContainText("This is a stock photo");
  await row.getByLabel("Full name").fill("Renamed Member");
  await row.getByLabel("Role or team").fill("Website lead");
  await row.getByLabel("Section").selectOption("web");
  await row.locator("input[type=file]").setInputFiles({
    name: "own.png",
    mimeType: "image/png",
    buffer: await page.locator("h1").screenshot(),
  });
  await expect(row).not.toContainText("This is a stock photo");
  await publish(page, "Team");

  await page.goto("/team");
  const card = page.locator("#makers li").filter({ hasText: "Renamed Member" });
  await expect(card).toContainText("Website lead");
  // Only a real photo is described as the person.
  await expect(card.getByRole("img", { name: "Renamed Member" })).toHaveCount(
    1,
  );
  // Everyone else kept their built-in portrait.
  const portraits = page.locator("main li figure .nx-portrait");
  await expect(portraits).toHaveCount(18);
  await expect(portraits.first().locator("img").first()).toHaveAttribute(
    "src",
    /api\/images/,
  );
  // The number and its shade must not block the colour reveal.
  await card.locator("figure").hover({ position: { x: 24, y: 20 } });
  await expect(card.locator(".nx-portrait:hover")).toHaveCount(1);
  await expect(page.getByText("stock photos from Pexels")).toBeVisible();
});

test("a wrong editor token is refused", async ({ page }) => {
  test.skip(!process.env.ADMIN_TOKEN, "Use a disposable migrated database");
  await page.goto("/admin");
  await page.getByLabel("Editor token").fill("wrong");
  await page.getByRole("button", { name: "Open editor" }).click();
  await expect(page.getByRole("alert")).toHaveText("Check your editor token.");
  await expect(page.getByText("Publish changes")).toHaveCount(0);
});

test("paused editor explains why editing is unavailable", async ({ page }) => {
  await page.route("**/api/admin/config", (route) =>
    route.fulfill({ json: { local: false, client_id: null, read_only: true } }),
  );
  await page.goto("/admin");
  await expect(page.getByRole("alert")).toContainText(
    "Editing is temporarily paused",
  );
  await expect(page.getByLabel("Editor token")).toHaveCount(0);
  await expect(page.getByText("Publish changes")).toHaveCount(0);
});

test("Google owner manages access and signs out", async ({ page }) => {
  let members = [];
  await page.route("https://accounts.google.com/gsi/client", (route) =>
    route.fulfill({
      contentType: "application/javascript",
      body: `
 window.google={accounts:{id:{
 initialize(options){this.callback=options.callback},
 renderButton(el){el.innerHTML='<button>Sign in with Google</button>';el.firstChild.onclick=()=>this.callback({credential:'test'})},
 disableAutoSelect(){}
 }}};
 `,
    }),
  );
  await page.route("**/api/admin/*", async (route) => {
    const req = route.request();
    const path = req.url().split("/").pop();
    if (path === "config")
      return route.fulfill({ json: { client_id: "test" } });
    if (path === "login")
      return route.fulfill({
        json: {
          token: "session",
          email: "owner@gmail.com",
          role: "super_admin",
        },
      });
    expect(req.headers().authorization).toBe("Bearer session");
    if (path === "activity")
      return route.fulfill({
        json: [
          {
            id: 1,
            actor: "owner@gmail.com",
            action: "Signed in",
            target: "Google",
            at: new Date().toISOString(),
          },
        ],
      });
    if (req.method() === "PUT") {
      const member = req.postDataJSON();
      members = member.role === "remove" ? [] : [member];
    }
    return route.fulfill({ json: members });
  });
  await page.goto("/admin");
  await page.route(
    "**/api/admin/login",
    (route) => route.fulfill({ status: 429, headers: { "Retry-After": "17" } }),
    { times: 1 },
  );
  await page.getByText("Sign in with Google").click();
  await expect(page.getByRole("alert")).toContainText(
    "Try again in 17 seconds",
  );
  await page.getByText("Sign in with Google").click();
  await page.getByText("Access & logs").click();
  await page.getByLabel("Google email").fill("team@gmail.com");
  await page.getByRole("combobox").selectOption("editor");
  await page.getByRole("checkbox", { name: "Events" }).check();
  await page.getByText("Save access").click();
  await expect(page.locator("article").first()).toContainText("editor events");
  await page.getByText("Edit role").click();
  await page.getByRole("combobox").selectOption("viewer");
  await page.getByText("Save access").click();
  await expect(page.locator("article").first()).toContainText("viewer");
  page.once("dialog", (d) => d.accept());
  await page.getByText("Remove", { exact: true }).click();
  await expect(page.locator("article")).toHaveCount(1);
  await expect(page.locator("article")).toContainText("Signed in");
  await page.getByText("Sign out", { exact: true }).click();
  await expect(page.getByText("Sign in with Google")).toBeVisible();
});
