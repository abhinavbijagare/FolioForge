import { expect, test } from "@playwright/test";

/**
 * Full user journey: register → template → edit → design → README → preview → ZIP download.
 * (GitHub import and resume upload need network access / fixture files, see README "Testing".)
 */
test("register, build, customise and export a portfolio", async ({ page }) => {
  const email = `e2e-${Date.now()}@example.com`;

  await page.goto("/register");
  await page.getByLabel("Full name").fill("Casey Tester");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("correct-horse-battery");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/dashboard\/new/);

  await page.goto("/dashboard/templates");
  await page.getByRole("button", { name: "Use this template" }).first().click();
  await expect(page).toHaveURL(/\/editor\//);

  await page.getByRole("button", { name: /Hero/ }).click();
  await page.getByLabel("Headline").fill("Hello from the E2E test");
  await expect(page.getByText("Hello from the E2E test").first()).toBeVisible();
  await expect(page.getByText("Saved")).toBeVisible({ timeout: 10_000 });

  await page.getByRole("tab", { name: "template" }).click();
  await page.getByRole("button", { name: /Minimal/ }).click();

  await page.goto("/dashboard/readme");
  await page.getByRole("button", { name: /Generate README/ }).click();
  await expect(page.getByLabel("README markdown")).toContainText("Casey Tester");

  const download = page.waitForEvent("download");
  await page.goto("/dashboard");
  await page.getByRole("button", { name: /Download .* as ZIP/ }).first().click();
  expect((await download).suggestedFilename()).toMatch(/portfolio\.zip$/);
});
