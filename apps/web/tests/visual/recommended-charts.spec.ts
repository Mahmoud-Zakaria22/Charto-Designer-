import { expect, test } from "@playwright/test";

async function removeFrameworkIndicator(page: import("@playwright/test").Page) {
  await page.addStyleTag({
    content: "nextjs-portal { display: none !important; }",
  });
}

test("recommended charts matches the approved desktop composition", async ({
  page,
}) => {
  await page.setViewportSize({ height: 1100, width: 1440 });
  await page.goto("/recommended-charts");
  await removeFrameworkIndicator(page);
  await expect(
    page.getByRole("heading", { name: "Strong options. Clear reasons." }),
  ).toBeVisible();
  await expect(
    page.getByRole("img", { name: /recommendation preview/i }),
  ).toHaveCount(2);
  await page.waitForTimeout(700);
  await expect(page).toHaveScreenshot("recommended-charts-desktop.png", {
    fullPage: true,
  });
});

test("recommended charts remains usable on mobile", async ({ page }) => {
  await page.setViewportSize({ height: 844, width: 390 });
  await page.goto("/recommended-charts");
  await removeFrameworkIndicator(page);
  await expect(page.getByText("Top match")).toBeVisible();
  await page.waitForTimeout(700);
  await expect(page).toHaveScreenshot("recommended-charts-mobile.png", {
    fullPage: true,
  });
});

test("selection, rejection, and save-ready draft controls work", async ({
  page,
}) => {
  await page.setViewportSize({ height: 1000, width: 1280 });
  await page.goto("/recommended-charts");

  const useButtons = page.getByRole("button", { name: "Use This Chart" });
  await useButtons.nth(2).click();
  await expect(page.getByText(/Combo chart selected/u)).toBeVisible();

  await page.getByRole("button", { name: "Reject 100% stacked bars" }).click();
  await expect(
    page.getByRole("heading", { name: "100% stacked bars" }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Restore 1 rejected" }).click();

  const saveButtons = page.getByRole("button", { name: "Save Chart Draft" });
  await saveButtons.nth(2).click();
  await expect(page.getByText("Draft Ready ✓")).toBeVisible();
});
