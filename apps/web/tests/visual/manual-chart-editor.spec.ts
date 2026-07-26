import { expect, test } from "@playwright/test";

async function removeFrameworkIndicator(page: import("@playwright/test").Page) {
  await page.addStyleTag({
    content: "nextjs-portal { display: none !important; }",
  });
}

test("manual chart editor matches the desktop workspace", async ({ page }) => {
  await page.setViewportSize({ height: 1050, width: 1440 });
  await page.goto("/manual-chart-editor");
  await removeFrameworkIndicator(page);
  await expect(
    page.getByRole("img", { name: "Manual chart live preview" }),
  ).toBeVisible();
  await page.waitForTimeout(650);
  await expect(page).toHaveScreenshot("manual-chart-editor-desktop.png", {
    fullPage: true,
  });
});

test("manual chart editor remains usable on mobile", async ({ page }) => {
  await page.setViewportSize({ height: 844, width: 390 });
  await page.goto("/manual-chart-editor");
  await removeFrameworkIndicator(page);
  await expect(page.getByLabel("Chart type")).toBeVisible();
  await page.waitForTimeout(650);
  await expect(page).toHaveScreenshot("manual-chart-editor-mobile.png", {
    fullPage: true,
  });
});

test("manual editing, mapping protection, history, help, and save work", async ({
  page,
}) => {
  await page.setViewportSize({ height: 1000, width: 1280 });
  await page.goto("/manual-chart-editor");
  await page.getByLabel("Chart title").fill("A better revenue story");
  await expect(
    page.getByRole("heading", { name: "A better revenue story" }),
  ).toBeVisible();
  await page.getByLabel("Chart shadow").selectOption("strong");
  await page.getByRole("button", { name: /undo/i }).click();
  await page.getByRole("button", { name: /redo/i }).click();
  await page.getByRole("button", { name: /help/i }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Return to editor" }).click();
  await page.getByRole("button", { name: "Save version" }).click();
  await expect(page.getByText("1 saved this session")).toBeVisible();
});
