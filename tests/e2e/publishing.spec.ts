import { test, expect } from "@playwright/test";
test("sem lições prontas e Bíblia em destaque na página inicial", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: /^Abrir lição / })).toHaveCount(
    0,
  );
  await expect(
    page.getByText("Nenhuma lição publicada ainda", { exact: true }),
  ).toBeVisible();
  const card = page.getByRole("button", { name: "Abrir Bíblia", exact: true });
  await expect(card).toBeVisible();
  const box = await card.boundingBox();
  expect(box!.y).toBeLessThan(320);
  await page.getByRole("button", { name: "Lições", exact: true }).click();
  await expect(
    page.getByText("Nenhuma lição publicada ainda", { exact: true }),
  ).toBeVisible();
});
test("rascunho não aparece; publicar, editar e retirar publicação refletem na criança", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Professores", exact: true }).click();
  await page
    .getByRole("button", { name: "Planejamento e observações", exact: true })
    .click();
  await page
    .getByLabel("Título da lição", { exact: true })
    .fill("Minha nova lição");
  await page
    .getByLabel("Texto da lição", { exact: true })
    .fill("Texto de teste criado pelo professor.");
  await page
    .getByRole("button", { name: "Salvar rascunho", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Minha nova lição", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "← Voltar", exact: true }).click();
  await page.getByRole("button", { name: "Pais", exact: true }).click();
  await expect(
    page.getByRole("button", {
      name: "Abrir lição Minha nova lição",
      exact: true,
    }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Professores", exact: true }).click();
  await page
    .getByRole("button", { name: "Planejamento e observações", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Publicar Minha nova lição", exact: true })
    .click();
  await expect(page.getByText("PUBLICADA", { exact: true })).toBeVisible();
  await page
    .getByRole("button", { name: "Editar lição Minha nova lição", exact: true })
    .click();
  await page
    .getByLabel("Título da lição", { exact: true })
    .fill("Minha lição revisada");
  await page
    .getByRole("button", { name: "Publicar lição", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Minha lição revisada", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "← Voltar", exact: true }).click();
  await page.getByRole("button", { name: "Modo Kids", exact: true }).click();
  await page
    .getByRole("button", {
      name: "Abrir lição Minha lição revisada",
      exact: true,
    })
    .click();
  await expect(
    page.getByText("Texto de teste criado pelo professor.", { exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByText("Texto de teste criado pelo professor.", { exact: true }),
  ).toBeVisible();
  await page.goto("/");
  await page.getByRole("button", { name: "Professores", exact: true }).click();
  await page
    .getByRole("button", { name: "Planejamento e observações", exact: true })
    .click();
  await page
    .getByRole("button", {
      name: "Retirar publicação de Minha lição revisada",
      exact: true,
    })
    .click();
  await expect(page.getByText("RASCUNHO", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "← Voltar", exact: true }).click();
  await page.getByRole("button", { name: "Pais", exact: true }).click();
  await expect(
    page.getByRole("button", {
      name: "Abrir lição Minha lição revisada",
      exact: true,
    }),
  ).toHaveCount(0);
});
