import { expect, test } from "@playwright/test";

async function removeFrameworkIndicator(page: import("@playwright/test").Page) {
  await page.addStyleTag({
    content: "nextjs-portal { display: none !important; }",
  });
}

test("Tier 1 chart migration matches the approved desktop composition", async ({
  page,
}) => {
  await page.setViewportSize({ height: 1100, width: 1440 });
  await page.goto("/chart-migration");
  await removeFrameworkIndicator(page);
  await expect(
    page.getByRole("heading", { name: "Existing behavior, now typed." }),
  ).toBeVisible();
  await expect(
    page.getByRole("img", { name: /comparison chart/i }),
  ).toHaveCount(13);
  await page.waitForTimeout(700);
  await expect(page).toHaveScreenshot("chart-migration-desktop.png", {
    fullPage: true,
  });
});

test("Tier 1 chart migration remains usable on mobile", async ({ page }) => {
  await page.setViewportSize({ height: 844, width: 390 });
  await page.goto("/chart-migration");
  await removeFrameworkIndicator(page);
  await expect(page.getByLabel("Chart type")).toBeVisible();
  await page.waitForTimeout(700);
  await expect(page).toHaveScreenshot("chart-migration-mobile.png", {
    fullPage: true,
  });
});

test("chart controls, help, and history remain interactive", async ({
  page,
}) => {
  await page.setViewportSize({ height: 1000, width: 1280 });
  await page.goto("/chart-migration");

  await page.getByLabel("Chart type").selectOption("line");
  await page.getByRole("button", { name: /explain chart/i }).click();
  await expect(page.getByRole("heading", { name: "Line chart" })).toBeVisible();
  await page.getByRole("button", { name: "Return to chart" }).click();

  await page.getByLabel("Data labels").uncheck();
  await page.getByRole("button", { name: /undo/i }).click();
  await expect(page.getByLabel("Data labels")).toBeChecked();

  await page.getByRole("button", { name: /elements/i }).click();
  await page.getByRole("button", { name: /^title$/i }).click();
  await expect(
    page.getByRole("heading", { name: "Revenue momentum" }),
  ).toHaveCount(0);
});
