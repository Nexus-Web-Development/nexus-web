import { chromium, expect } from "@playwright/test";
const browser = await chromium.launch({
  channel: process.env.CI ? undefined : "chrome",
});
try {
  const root = process.env.SITE_URL ?? "http://127.0.0.1:4173/";
  const admin = await browser.newPage();
  const visitor = await browser.newPage();
  await admin.goto(root + "admin");
  await admin.getByLabel("Editor token").fill(process.env.ADMIN_TOKEN);
  await admin.getByRole("button", { name: "Open editor" }).click();
  await admin.getByRole("button", { name: "Events" }).click();
  await expect(admin.locator("legend").first()).toContainText("Events");
  await expect(admin.getByRole("link")).toHaveAttribute("href", "/events");
  const input = admin.getByLabel("Title", { exact: true });
  const original = await input.inputValue();
  await visitor.goto(root + "events");
  await expect(visitor.locator("h1")).toContainText(original);
  async function publish(title) {
    await input.fill(title);
    await admin.getByText("Publish changes").click();
    // The first publish also uploads every built-in clip and photo.
    await expect(admin.getByRole("status")).toHaveText("Published to Events.", {
      timeout: 30000,
    });
  }
  try {
    await publish("Live preview test");
    await expect(visitor.locator("h1")).toContainText("Live preview test", {
      timeout: 40000,
    });
  } finally {
    await publish(original);
  }
} finally {
  await browser.close();
}
