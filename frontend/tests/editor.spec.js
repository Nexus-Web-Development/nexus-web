import { test, expect } from "@playwright/test";

test("six public pages and legacy redirect", async ({ page }) => {
  for (const slug of ["", "about", "projects", "team", "events", "contact"]) {
    await page.goto("/" + slug);
    await expect(page.locator("h1")).toBeVisible();
  }
  await page.goto("/missions");
  await expect(page).toHaveURL(/\/projects$/);
});

for (const section of ["Team", "Events", "Projects"]) {
  test("publish, replace and remove photos on " + section, async ({ page }) => {
    test.skip(!process.env.ADMIN_TOKEN, "Use a disposable migrated database");
    const slug = section.toLowerCase();
    await page.goto("/admin");
    await page.getByRole("button", { name: section }).click();
    await expect(page.locator("legend")).toContainText(section);
    const add = page.getByText("+ Add entry");
    await add.click();
    const row = page.locator(".entry").last();
    await row.locator("input[type=file]").setInputFiles({
      name: "test.png",
      mimeType: "image/png",
      buffer: await add.screenshot(),
    });
    await expect(row.locator("img")).toBeVisible();
    await row.getByLabel("Name or caption").fill("Test entry");
    await page.getByLabel("Editor token").fill(process.env.ADMIN_TOKEN);
    const visitor = await page.context().newPage();
    async function publish() {
      await page.getByText("Publish changes").click();
      await expect(page.getByRole("status")).toHaveText(
        "Published to " + section + ".",
      );
      await visitor.goto("/" + slug);
      await expect(visitor.locator("h1")).toBeVisible();
    }
    await publish();
    const image = visitor
      .locator("li")
      .filter({ hasText: "Test entry" })
      .locator("img");
    await expect(image).toHaveJSProperty("complete", true);
    await expect
      .poll(() => image.evaluate((el) => el.naturalWidth))
      .toBeGreaterThan(0);
    const before = await image.getAttribute("src");
    await row.locator("input[type=file]").setInputFiles({
      name: "second.png",
      mimeType: "image/png",
      buffer: await page.locator("legend").screenshot(),
    });
    await expect(row.locator("img")).toHaveAttribute("src", /^data:/);
    await publish();
    await expect(image).toHaveAttribute("src", /api\/images/);
    expect(await image.getAttribute("src")).not.toEqual(before);
    await row.getByText("Remove image").click();
    await publish();
    await expect(visitor.getByText("Test entry")).toBeVisible();
    await expect(image).toHaveCount(0);
    await row.getByText("Delete entry").click();
    await publish();
    await expect(visitor.getByText("Test entry")).toHaveCount(0);
  });
}
