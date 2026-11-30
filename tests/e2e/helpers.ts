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
  await page.getByRole("button", { name: "Professores", exact: true }).click();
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
  await page.getByRole("button", { name: "Pais", exact: true }).click();
}
