import { expect, test } from "@playwright/test";

test("public shell has secure headers, landmarks, focus, and mobile containment", async ({
  page,
}) => {
  const response = await page.goto("/");
  expect(response?.headers()["x-content-type-options"]).toBe("nosniff");
  expect(response?.headers()["x-frame-options"]).toBe("DENY");
  const contentSecurityPolicy =
    response?.headers()["content-security-policy"] ?? "";
  expect(contentSecurityPolicy).toContain("frame-ancestors 'none'");
  expect(contentSecurityPolicy).not.toContain("'unsafe-eval'");
  await expect(page.getByRole("main")).toBeVisible();
  await expect(page.getByRole("navigation")).toBeVisible();

  const iconHref = await page.locator('link[rel="icon"]').getAttribute("href");
  expect(iconHref).toBeTruthy();
  const iconResponse = await page.request.get(iconHref!);
  expect(iconResponse.ok()).toBe(true);

  await page.keyboard.press("Tab");
  const focused = page.locator(":focus");
  await expect(focused).toBeVisible();

  await page.setViewportSize({ height: 844, width: 390 });
  await page.reload();
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("protected recovery routes fail closed without authentication", async ({
  page,
}) => {
  await page.goto(
    "/projects/00000000-0000-4000-8000-000000000001?from=release-check",
  );
  await expect(page).toHaveURL(/\/login\?/);
  await expect(page.getByLabel("Email address")).toBeVisible();
});
