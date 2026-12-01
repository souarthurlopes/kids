import { Page, expect } from "@playwright/test";
export async function publishDemoLesson(
  page: Page,
  {
    title = "Lição criada pelo professor",
    body = "Texto de teste de uma lição publicada para a turma.",
    reference = "",
  } = {},
) {
  await page.goto("/");
  await selectProfile(page, "Professores");
  await page
    .getByRole("button", { name: "Planejamento e observações", exact: true })
    .click();
  await page.getByLabel("Título da lição", { exact: true }).fill(title);
  await page.getByLabel("Texto da lição", { exact: true }).fill(body);
  if (reference)
    await page
      .getByLabel("Referência bíblica", { exact: true })
      .fill(reference);
  await page
    .getByRole("button", { name: "Publicar lição", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: title, exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "← Voltar", exact: true }).click();
  await selectProfile(page, "Pais");
}

export async function selectProfile(
  page: Page,
  label: "Pais" | "Professores" | "Modo Kids",
) {
  const trigger = page.getByRole("button", {
    name: "Trocar perfil",
    exact: true,
  });
  const back = page.getByRole("button", { name: "← Voltar", exact: true });
  await expect(trigger.or(back).first()).toBeVisible();
  if (await back.count()) await back.click();
  await trigger.click();
  await page.getByRole("button", { name: label, exact: true }).click();
}
