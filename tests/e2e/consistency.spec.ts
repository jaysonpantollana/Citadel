// @purpose: Regression guard for the Home/Listing/Maps consistency pass —
//   no horizontal overflow at any viewport, and the canonical back button is
//   fully visible (not occluded by the sticky header) and ≥44px everywhere.
import { test, expect } from "@playwright/test";

const WIDTHS = [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1440, height: 900 },
];

async function expectNoHorizontalOverflow(
  page: import("@playwright/test").Page,
) {
  const { scrollW, innerW } = await page.evaluate(() => ({
    scrollW: document.documentElement.scrollWidth,
    innerW: window.innerWidth,
  }));
  expect(
    scrollW,
    `horizontal overflow: ${scrollW} > ${innerW}`,
  ).toBeLessThanOrEqual(innerW + 1);
}

async function expectBackButtonUsable(
  page: import("@playwright/test").Page,
  labels: string[],
) {
  // Both responsive twins (pill + floating icon) exist in the DOM; pick the
  // one actually rendered at this viewport. Poll: page data (e.g. listing
  // details) may still be loading when the fixed sleeps expire under load.
  const getBox = () =>
    page.evaluate((wanted) => {
      const candidates = [...document.querySelectorAll("button")].filter(
        (b) =>
          b.textContent.trim() === "Back" ||
          wanted.includes(b.getAttribute("aria-label") ?? ""),
      );
      for (const b of candidates) {
        const r = b.getBoundingClientRect();
        const cs = getComputedStyle(b);
        if (
          cs.display !== "none" &&
          cs.visibility !== "hidden" &&
          r.width > 0 &&
          r.height > 0
        ) {
          return { x: r.x, y: r.y, width: r.width, height: r.height };
        }
      }
      return null;
    }, labels);
  await expect.poll(getBox, { timeout: 15000 }).not.toBeNull();
  const box = await getBox();
  expect(box, "no visible back button found").not.toBeNull();
  expect(box!.height).toBeGreaterThanOrEqual(44);
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.y).toBeGreaterThanOrEqual(0);
  // Occlusion guard: the button's centre must hit-test to a button itself
  // (catches the Maps mobile back hiding behind the sticky header).
  const hit = await page.evaluate(
    ({ x, y }) => {
      const el = document.elementFromPoint(x, y);
      return el?.closest("button")?.getAttribute("aria-label") ?? null;
    },
    { x: box!.x + box!.width / 2, y: box!.y + box!.height / 2 },
  );
  expect(labels).toContain(hit);
}

for (const viewport of WIDTHS) {
  test(`home: no overflow, fits ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(2500);
    await expectNoHorizontalOverflow(page);
  });

  test(`category: canonical back pill usable at ${viewport.width}px`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto("/category/recommended", {
      waitUntil: "domcontentloaded",
    });
    await page.waitForTimeout(2500);
    await expectNoHorizontalOverflow(page);
    await expectBackButtonUsable(page, ["Go back"]);
  });

  test(`maps: back button visible and unoccluded at ${viewport.width}px`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto("/maps", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(3000);
    await expectNoHorizontalOverflow(page);
    await expectBackButtonUsable(page, ["Go back"]);
  });
}

test("listing detail: floating/header back button usable (mobile + desktop)", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(3000);
  const card = page.getByRole("button", { name: /View details for/ }).first();
  test.skip((await card.count()) === 0, "no listing card to open");
  await card.click();
  await page.waitForTimeout(2500);
  await expectNoHorizontalOverflow(page);
  await expectBackButtonUsable(page, ["Back to home"]);

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(800);
  await expectNoHorizontalOverflow(page);
  await expectBackButtonUsable(page, ["Back to home"]);
});
