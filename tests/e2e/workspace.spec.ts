import { expect, test } from "@playwright/test";

test("create a project, see it in a tab, toggle panels, and reopen it", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "New project" }).click();
  await page.getByLabel("Name").fill("Team Jersey");
  await page.getByRole("button", { name: "Create project" }).click();

  await expect(page).toHaveURL(/\/editor\//);
  await expect(page.getByRole("tab", { name: "Team Jersey" })).toBeVisible();
  await expect(page.getByRole("complementary", { name: "Side panels" })).toBeVisible();

  await page.keyboard.press("Alt+p");
  await expect(page.getByRole("complementary", { name: "Side panels" })).toBeHidden();
  await page.getByRole("button", { name: "Show side panels" }).click();
  await expect(page.getByRole("complementary", { name: "Side panels" })).toBeVisible();

  await page.getByRole("button", { name: "Close Team Jersey" }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByText("Team Jersey")).toBeVisible();   // persisted in IndexedDB
  await page.reload();
  await expect(page.getByText("Team Jersey")).toBeVisible();
});

test("shows validation errors instead of creating an invalid project", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "New project" }).click();
  await page.getByLabel("Name").fill("   ");
  await page.getByRole("button", { name: "Create project" }).click();
  await expect(page.getByText("Enter a name of 1 to 100 characters.")).toBeVisible();
});
