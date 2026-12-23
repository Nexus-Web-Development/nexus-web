/* global document, getComputedStyle */
import { expect } from "@playwright/test";

/*
 * Every page shares one header and one footer. This compares their content
 * and look on each page with those on the Contact page, so a page cannot
 * replace them or restyle them by accident.
 */

const LOOK = [
  "display",
  "position",
  "color",
  "background-color",
  "border-top",
  "border-bottom",
  "font-family",
  "font-size",
  "font-weight",
  "letter-spacing",
  "line-height",
  "text-transform",
  "padding",
  "margin",
  "gap",
  "width",
  "height",
  "z-index",
  "visibility",
];

/** One line for each element in the header and footer. */
async function read(page) {
  return page.evaluate((look) => {
    const parts = [];
    for (const shell of ["header", "footer"]) {
      const top = document.querySelector(`.nx-home > .nx-${shell}`);
      if (!top) return [`no ${shell}`];
      for (const el of [top, ...top.querySelectorAll("*")]) {
        // The link of the current page looks different, and the clock ticks.
        const own = [...el.childNodes]
          .filter((n) => n.nodeType === 3)
          .map((n) => n.data.trim())
          .join("");
        const now = el.closest("a.active") !== null;
        const clock = /\d\d:\d\d/.test(own);
        const css = getComputedStyle(el);
        parts.push({
          name: `${shell} ${el.tagName} ${own.slice(0, 30)}`,
          now,
          text: clock ? "" : own,
          href: el.getAttribute("href") ?? "",
          look: clock ? "" : look.map((k) => css.getPropertyValue(k)).join("|"),
        });
      }
    }
    return parts;
  }, LOOK);
}

export async function checkShell(page, root, slugs) {
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const open = async (slug) => {
      await page.goto(root + slug);
      await page.reload();
      await expect(page.locator("h1")).toBeAttached();
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(700);
      return read(page);
    };
    const model = await open("contact");
    expect(model.length).toBeGreaterThan(40);
    for (const slug of slugs) {
      const found = await open(slug);
      const where = `${slug} at ${width}px`;
      await expect(page.locator("header.nx-header"), where).toHaveCount(1);
      await expect(page.locator("footer.nx-footer"), where).toHaveCount(1);
      expect(found.length, `header or footer of ${where}`).toBe(model.length);
      found.forEach((part, i) => {
        const same = model[i];
        expect(part.text, `${same.name}, ${where}`).toBe(same.text);
        expect(part.href, `${same.name}, ${where}`).toBe(same.href);
        if (!part.now && !same.now)
          expect(part.look, `${same.name}, ${where}`).toBe(same.look);
      });
    }
  }
}
