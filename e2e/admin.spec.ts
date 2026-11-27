import { expect, test } from "@playwright/test";

test("l'atelier modifie un objet, valide, et active le brouillon dans le jeu", async ({ page }) => {
  await page.goto("/#atelier");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.getByTestId("admin-status")).toContainText("Contenu valide");
  await page.getByTestId("admin-tab-items").click();
  // Premier objet : Épée en bois. On change son prix.
  await page.getByTestId("field-price").fill("1");
  await expect(page.getByTestId("admin-status")).toContainText("1 modification");
  // Un identifiant invalide est signalé.
  await page.getByTestId("field-id").fill("Épée!");
  await expect(page.getByTestId("admin-entry-issues")).toBeVisible();
  await expect(page.getByTestId("admin-save")).toBeDisabled();
  await page.getByTestId("field-id").fill("wooden_sword");
  await page.getByTestId("admin-save").click();
  await expect(page.locator(".topnav .draft-pill")).toBeVisible();
  // Le brouillon persiste après rechargement.
  await page.reload();
  await expect(page.locator(".topnav .draft-pill")).toBeVisible();
});
