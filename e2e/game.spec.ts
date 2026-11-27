import { expect, test, type Page } from "@playwright/test";

async function newRun(page: Page, classId = "warrior") {
  await page.goto("/#jeu");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByTestId(`class-${classId}`).click();
  await expect(page.getByTestId("shop")).toBeVisible();
}

async function playCombat(page: Page) {
  await page.getByTestId("start-combat").click();
  await expect(page.getByTestId("combat-replay")).toBeVisible();
  await page.getByTestId("skip-combat").click();
  await expect(page.getByTestId("combat-result")).toBeVisible();
  await page.getByTestId("continue").click();
}

test("acheter un objet puis combattre fait passer à la manche 2", async ({ page }) => {
  await newRun(page);
  await expect(page.getByTestId("round")).toHaveText("1/8");
  const goldBefore = Number(await page.getByTestId("gold").textContent());
  // Achète la première offre abordable.
  const offers = page.locator('[data-testid^="offer-"]');
  const count = await offers.count();
  let bought = false;
  for (let i = 0; i < count && !bought; i++) {
    await offers.nth(i).click();
    const buy = page.getByTestId("buy");
    if (await buy.isEnabled()) {
      await buy.click();
      bought = true;
    }
  }
  expect(bought).toBe(true);
  expect(Number(await page.getByTestId("gold").textContent())).toBeLessThan(goldBefore);
  await playCombat(page);
  await expect(page.getByTestId("round")).toHaveText("2/8");
});

test("déplacer un objet dans le sac et le ranger en réserve", async ({ page }) => {
  await newRun(page);
  // L'épée en bois de départ est en (0,0), verticale.
  await expect(page.getByTestId("cell-0-0")).toHaveAttribute("aria-label", /Épée en bois/);
  await page.getByTestId("cell-0-0").click();
  await page.getByTestId("cell-3-0").click();
  await expect(page.getByTestId("cell-3-0")).toHaveAttribute("aria-label", /Épée en bois/);
  await expect(page.getByTestId("cell-0-0")).toHaveAttribute("aria-label", /Case vide/);
  // Pivoter puis reposer à l'horizontale.
  await page.getByTestId("cell-3-0").click();
  await page.keyboard.press("r");
  await page.getByTestId("cell-0-3").click();
  await expect(page.getByTestId("cell-1-3")).toHaveAttribute("aria-label", /Épée en bois/);
  // Ranger en réserve.
  await page.getByTestId("cell-0-3").click();
  await page.getByTestId("to-stash").click();
  await expect(page.getByTestId("stash-wooden_sword")).toBeVisible();
});

test("la partie est sauvegardée et peut être reprise", async ({ page }) => {
  await newRun(page, "ranger");
  await playCombat(page);
  await page.reload();
  await expect(page.getByTestId("resume")).toBeVisible();
  await page.getByTestId("resume").click();
  await expect(page.getByTestId("round")).toHaveText("2/8");
});

test("une run complète peut être jouée jusqu'à l'écran de fin", async ({ page }) => {
  test.setTimeout(120_000);
  await newRun(page, "alchemist");
  for (let step = 0; step < 40; step++) {
    if (await page.getByTestId("end-screen").isVisible()) break;
    if (await page.getByTestId("event").isVisible()) {
      const choices = page.locator('[data-testid^="choice-"]:enabled');
      await choices.first().click();
      continue;
    }
    if (await page.getByTestId("start-combat").isVisible()) {
      await playCombat(page);
    }
  }
  await expect(page.getByTestId("end-screen")).toBeVisible();
  await page.getByTestId("restart").click();
  await expect(page.getByTestId("class-warrior")).toBeVisible();
});

test("@mobile la page ne défile pas horizontalement sur téléphone", async ({ page }) => {
  await newRun(page);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test("le résultat du combat n'est pas révélé avant la fin de la relecture", async ({ page }) => {
  await newRun(page);
  const gold = await page.getByTestId("gold").textContent();
  const lives = await page.getByTestId("lives").textContent();
  await page.getByTestId("start-combat").click();
  await expect(page.getByTestId("combat-replay")).toBeVisible();
  await expect(page.getByTestId("gold")).toHaveText(gold!);
  await expect(page.getByTestId("lives")).toHaveText(lives!);
});
