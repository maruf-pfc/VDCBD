import assert from "node:assert/strict";

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || "playwright");
const browser = await chromium.launch({ headless: true });

try {
  for (const width of [375, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    // No live API, credentials or production data are used in this smoke test.
    await page.route("http://localhost:5240/**", (route) => route.abort());
    const base = "http://localhost:3000";
    const response = await page.goto(base, { waitUntil: "domcontentloaded" });
    assert.equal(response?.status(), 200);
    if (width === 375) {
      const opener = page.getByRole("button", { name: "Toggle navigation menu" });
      const drawer = page.locator("#site-mobile-nav");
      await opener.waitFor();
      assert.equal(await drawer.getAttribute("inert"), "");
      await opener.click();
      await page.getByRole("dialog", { name: "Site navigation" }).waitFor();
      const close = drawer.getByRole("button", { name: "Close navigation menu" });
      await page.waitForFunction(() => document.activeElement?.hasAttribute("data-drawer-close"));
      assert.equal(await close.isVisible(), true);
      await page.keyboard.press("Escape");
      await page.waitForFunction(() => document.querySelector("#site-mobile-nav")?.hasAttribute("inert"));
      await page.waitForFunction(() => document.activeElement?.getAttribute("aria-controls") === "site-mobile-nav");
      assert.equal(await opener.getAttribute("aria-expanded"), "false");
      await opener.click();
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.waitForFunction(() => document.querySelector("#site-mobile-nav")?.hasAttribute("inert"));
      assert.notEqual(await page.evaluate(() => document.body.style.overflow), "hidden");
      await page.setViewportSize({ width, height: 900 });
    }
    await page.goto(base + "/auth/login", { waitUntil: "domcontentloaded" });
    await page.locator('input[name="email"]').waitFor();
    await page.locator('input[name="password"]').waitFor();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true, "Login page has horizontal overflow");
    for (const path of ["/admin", "/dashboard"]) {
      await page.goto(base + path, { waitUntil: "domcontentloaded" });
      await page.waitForURL("**/auth/login");
    }
    console.log(`Browser smoke passed at ${width}px`);
    await page.close();
  }
} finally {
  await browser.close();
}
