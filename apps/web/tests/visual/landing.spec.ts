import { expect, test } from "@playwright/test";

async function removeFrameworkIndicator(page: import("@playwright/test").Page) {
  await page.addStyleTag({
    content: "nextjs-portal { display: none !important; }",
  });
}

test("landing hero matches the approved desktop composition", async ({
  page,
}) => {
  await page.setViewportSize({ height: 1000, width: 1440 });
  await page.goto("/");
  await removeFrameworkIndicator(page);
  await expect(
    page.getByRole("heading", { name: /design less.*impress more/i }),
  ).toBeVisible();
  await expect(page).toHaveScreenshot("landing-desktop.png", {
    fullPage: true,
  });
});

test("landing and chart showcase remain responsive on mobile", async ({
  page,
}) => {
  await page.setViewportSize({ height: 844, width: 390 });
  await page.goto("/");
  await removeFrameworkIndicator(page);
  await expect(
    page.getByRole("main").getByRole("link", { name: "Start creating" }),
  ).toBeVisible();
  await expect(page).toHaveScreenshot("landing-mobile.png", {
    fullPage: true,
  });
});

test("login preserves the Charto identity", async ({ page }) => {
  await page.setViewportSize({ height: 1000, width: 1440 });
  await page.goto("/login");
  await removeFrameworkIndicator(page);
  await expect(
    page.getByRole("heading", { name: "Your charts are waiting." }),
  ).toBeVisible();
  await expect(page.getByLabel("Email address")).toBeVisible();
  await expect(page).toHaveScreenshot("login-desktop.png", {
    fullPage: true,
  });
});

test("reduced motion disables hero animation and protected routes reject access", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");

  const animationNames = await page
    .getByRole("img", { name: /animated circular chart/i })
    .locator("*")
    .evaluateAll((elements) =>
      elements.map((element) => getComputedStyle(element).animationName),
    );
  expect(animationNames.every((name) => name === "none")).toBe(true);

  await page.goto("/workspace");
  await expect(page).toHaveURL(
    /\/login\?next=%2Fworkspace&reason=configuration$/,
  );

  await page.goto("/projects/00000000-0000-4000-8000-000000000001");
  await expect(page).toHaveURL(
    /\/login\?next=%2Fprojects%2F00000000-0000-4000-8000-000000000001&reason=configuration$/,
  );

  await page.goto("/projects/00000000-0000-4000-8000-000000000001/brand");
  await expect(page).toHaveURL(
    /\/login\?next=%2Fprojects%2F00000000-0000-4000-8000-000000000001%2Fbrand&reason=configuration$/,
  );

  await page.goto("/projects/00000000-0000-4000-8000-000000000001/data");
  await expect(page).toHaveURL(
    /\/login\?next=%2Fprojects%2F00000000-0000-4000-8000-000000000001%2Fdata&reason=configuration$/,
  );
});
