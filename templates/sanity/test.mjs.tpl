import { chromium } from "playwright";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";

const base = process.env.BASE_URL || "http://127.0.0.1:8799";
const browser = await chromium.launch({
  channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
});
try {
  const source = await readFile(
    new URL("../studio/renderProject.js", import.meta.url),
    "utf8",
  );
  for (const width of [390, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    await page.goto(base + "/studio/static/lumos-preview.html");
    await page
      .locator("[data-preview-end]")
      .waitFor({ state: "attached", timeout: 5000 });
    assert.equal(await page.locator("script").count(), 0);
    const render = async (title) =>
      page.evaluate(
        async ({ source, title }) => {
          const url = URL.createObjectURL(
            new Blob([source], { type: "text/javascript" }),
          );
          try {
            const { renderProject } = await import(url);
            renderProject(
              document,
              {
                title,
                summary: "Private draft summary",
                sections: [
                  {
                    _type: "block",
                    style: "normal",
                    children: [{ text: "A <script> value", marks: ["strong"] }],
                  },
                ],
              },
              "Alex Reed",
              () => null,
            );
          } finally {
            URL.revokeObjectURL(url);
          }
        },
        { source, title },
      );
    await render("First title");
    await render("Revised project");
    assert.equal(
      await page.locator("[data-preview-title]").textContent(),
      "Revised project",
    );
    assert.equal(
      await page.locator("[data-preview-block] strong").textContent(),
      "A <script> value",
    );
    assert.equal(await page.locator("script").count(), 0);
    await page.evaluate(() => document.fonts.ready);
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await page.screenshot({
      path: "output/playwright/draft-" + width + ".png",
      fullPage: true,
    });
    await page.reload();
    assert.ok(
      !(await page.locator("body").innerText()).includes(
        "Private draft summary",
      ),
    );
    await page.close();
  }
  console.log("Preview rendering, escaping, updates and isolation passed");
} finally {
  await browser.close();
}
