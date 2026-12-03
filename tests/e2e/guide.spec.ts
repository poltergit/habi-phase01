import { expect, test } from "@playwright/test";

test("provides beginner and advanced guidance and remembers the selected level", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Guide", exact: true }).click();

  const guide = page.getByRole("region", { name: "HABI workspace guide" });
  await expect(guide.getByRole("heading", { name: "Getting started" })).toBeVisible();
  await expect(guide.getByRole("heading", { name: "Design a garment" })).toBeVisible();
  await expect(guide.getByRole("button", { name: "Beginner" })).toHaveAttribute("aria-pressed", "true");

  await guide.getByRole("button", { name: "Advanced" }).click();
  await expect(guide.getByRole("heading", { name: "Production readiness" })).toBeVisible();
  await expect(guide.getByRole("button", { name: "Advanced" })).toHaveAttribute("aria-pressed", "true");

  await page.reload();
  await page.getByRole("button", { name: "Guide", exact: true }).click();
  const restoredGuide = page.getByRole("region", { name: "HABI workspace guide" });
  await expect(restoredGuide.getByRole("button", { name: "Advanced" })).toHaveAttribute("aria-pressed", "true");
  await expect(restoredGuide.getByRole("heading", { name: "Production readiness" })).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(restoredGuide).toBeHidden();
});

test("shows editor-specific guidance while working on a garment layout", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "New project" }).click();
  await page.getByLabel("Name").fill("Guided Workspace");
  await page.getByRole("button", { name: "Create project" }).click();
  await expect(page).toHaveURL(/editor/);

  await page.getByRole("button", { name: "Guide", exact: true }).click();
  const guide = page.getByRole("region", { name: "HABI workspace guide" });
  await expect(guide.getByRole("heading", { name: "Your design workspace" })).toBeVisible();
  await expect(guide.getByRole("heading", { name: "Choose a tool" })).toBeVisible();
  await guide.getByRole("button", { name: "Advanced" }).click();
  await expect(guide.getByRole("heading", { name: "Apparel production tools" })).toBeVisible();
});
