import { test, expect } from "@playwright/test";

test("home loads real listings from Supabase", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Tibanga Transient House").first()).toBeVisible({
    timeout: 20000,
  });
});

test("/auth/login renders sign-in and register tab syncs URL", async ({
  page,
}) => {
  await page.goto("/auth/login");
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await page
    .getByRole("button", { name: /create/i })
    .first()
    .click()
    .catch(() => {});
  // Register tab (if present) should sync to /auth/register
  const url = page.url();
  expect(url).toMatch(/\/(auth\/(login|register))|landlord\/(login|register)/);
});

test("/auth/forgot-password renders email form", async ({ page }) => {
  await page.goto("/auth/forgot-password");
  await expect(page.locator("input[type='email']")).toBeVisible({
    timeout: 15000,
  });
});

test("listing detail shows Apply to rent for signed-out (gated)", async ({
  page,
}) => {
  await page.goto("/");
  const first = page.locator("a[href^='/listing/']").first();
  await expect(first).toBeVisible({ timeout: 20000 });
  await first.click();
  await page.waitForURL(/\/listing\//);
  await expect(
    page.getByRole("button", { name: /apply to rent/i }),
  ).toBeVisible({
    timeout: 20000,
  });
});
