import { expect, test } from "@playwright/test";

test("le labo simule un build contre un ennemi et contre tous", async ({ page }) => {
  await page.goto("/#labo");
  await page.getByTestId("lab-item-iron_sword").click();
  await page.getByTestId("lab-backpack").getByTestId("cell-0-0").click();
  await expect(page.getByTestId("lab-backpack").getByTestId("cell-0-0")).toHaveAttribute("aria-label", /Épée en fer/);
  await page.getByTestId("lab-simulate").click();
  await expect(page.getByTestId("lab-winrate")).toHaveText(/\d+ %/);
  await page.getByTestId("lab-matrix").click();
  await expect(page.getByTestId("lab-matrix-table").locator("tbody tr")).toHaveCount(9);
  await page.getByTestId("lab-replay").click();
  await expect(page.getByTestId("combat-replay")).toBeVisible();
});
