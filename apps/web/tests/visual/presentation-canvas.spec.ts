import { expect, test } from "@playwright/test";

async function hideDevelopmentPortal(page: import("@playwright/test").Page) {
  await page.addStyleTag({
    content: "nextjs-portal { display: none !important; }",
  });
}

test("template catalog matches the desktop workspace", async ({ page }) => {
  await page.setViewportSize({ height: 1000, width: 1440 });
  await page.goto("/presentation-canvas");
  await hideDevelopmentPortal(page);
  await expect(page.getByText("Presentation templates")).toBeVisible();
  await expect(page).toHaveScreenshot("presentation-catalog-desktop.png", {
    fullPage: true,
  });
});

test("slide canvas remains usable on mobile", async ({ page }) => {
  await page.setViewportSize({ height: 844, width: 390 });
  await page.goto("/presentation-canvas");
  await hideDevelopmentPortal(page);
  await page.getByRole("button", { name: "Create presentation" }).click();
  await expect(page.getByLabel(/Slide canvas/u)).toBeVisible();
  await expect(page).toHaveScreenshot("presentation-canvas-mobile.png", {
    fullPage: true,
  });
});

test("saved chart insertion, movement, resize, undo, and autosave work", async ({
  page,
}) => {
  await page.setViewportSize({ height: 1000, width: 1440 });
  await page.goto("/presentation-canvas");
  await hideDevelopmentPortal(page);
  await page.getByRole("button", { name: "Create presentation" }).click();
  await page.getByRole("button", { name: /Growth trajectory/u }).click();
  await page.getByRole("button", { name: "Move right" }).click();
  await page.getByRole("button", { exact: true, name: "Grow" }).click();
  await page.getByLabel("Apply brand color #CC2F67").click();
  await page.getByLabel("Undo").click();
  await expect(page.getByText(/Saved revision/u)).toBeVisible();
  await expect(
    page.getByLabel("Growth trajectory", { exact: true }),
  ).toBeVisible();
});
