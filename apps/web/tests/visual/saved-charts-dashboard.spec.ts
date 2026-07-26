import { expect, test } from "@playwright/test";

async function prepare(page: import("@playwright/test").Page) {
  await page.setViewportSize({ height: 1050, width: 1440 });
  await page.goto("/saved-charts-dashboard");
  await page.addStyleTag({
    content: "nextjs-portal { display: none !important; }",
  });
  await expect(
    page.getByRole("img", { name: "Revenue momentum dashboard chart" }),
  ).toBeVisible();
  await page.waitForTimeout(650);
}

test("saved charts and dashboard match the desktop workspace", async ({
  page,
}) => {
  await prepare(page);
  await expect(page).toHaveScreenshot("saved-charts-dashboard-desktop.png", {
    fullPage: true,
  });
});

test("saved charts and dashboard remain usable on mobile", async ({ page }) => {
  await page.setViewportSize({ height: 844, width: 390 });
  await page.goto("/saved-charts-dashboard");
  await page.addStyleTag({
    content: "nextjs-portal { display: none !important; }",
  });
  await expect(page.getByLabel("Dashboard layout")).toBeVisible();
  await page.waitForTimeout(650);
  await expect(page).toHaveScreenshot("saved-charts-dashboard-mobile.png", {
    fullPage: true,
  });
});

test("saved chart lifecycle and dashboard controls work", async ({ page }) => {
  await prepare(page);
  await page.getByLabel("Selected chart name").fill("Board revenue");
  await page.getByRole("button", { name: "Rename" }).click();
  await expect(page.getByText("Chart renamed to Board revenue.")).toBeVisible();
  await page.getByRole("button", { name: "Save dashboard" }).click();
  await expect(
    page.getByText("Dashboard state saved and reopenable."),
  ).toBeVisible();
  await page.getByRole("button", { name: "Export all charts" }).click();
  await expect(page.getByText(/3 exact chart versions/u)).toBeVisible();
});
