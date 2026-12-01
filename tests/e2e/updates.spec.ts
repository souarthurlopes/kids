import { test, expect, Page } from "@playwright/test";
async function adult(page: Page) {
  await page
    .getByRole("button", { name: "Espaço dos adultos", exact: true })
    .click();
  await page.getByLabel("Resposta").fill("12");
  await page
    .getByRole("button", { name: "Acessar espaço adulto", exact: true })
    .click();
}
async function teacherUpdates(page: Page, name = "Lia") {
  await page.getByRole("button", { name: "Professores", exact: true }).click();
  await page
    .getByRole("button", { name: "Acompanhamento de turma", exact: true })
    .click();
  await page
    .getByRole("button", {
      name: `Ver relatos e família de ${name}`,
      exact: true,
    })
    .click();
}
test("relato do Kids é enviado sem histórico infantil, fica ausente dos pais e aparece para o professor da criança", async ({
  page,
}, info) => {
  if (info.project.name === "mobile")
    await page.setViewportSize({ width: 320, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Modo Kids", exact: true }).click();
  await page
    .getByRole("button", { name: "Contar como foi meu dia", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Me senti feliz", exact: true })
    .click();
  await page
    .getByLabel("Conte como foi seu dia", { exact: true })
    .fill("Hoje contei uma coisa importante ao professor.");
  await page
    .getByRole("button", { name: "Enviar para os professores", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Seu relato foi enviado", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Hoje contei uma coisa importante ao professor.", {
      exact: true,
    }),
  ).toHaveCount(0);
  await page
    .getByRole("button", { name: "Voltar ao meu espaço", exact: true })
    .click();
  await adult(page);
  await page
    .getByRole("button", { name: "Escrever sobre comportamento", exact: true })
    .click();
  await expect(
    page.getByRole("tab", { name: "Comportamento", exact: true }),
  ).toHaveAttribute("aria-selected", "true");
  await expect(
    page.getByText("Hoje contei uma coisa importante ao professor.", {
      exact: true,
    }),
  ).toHaveCount(0);
  await expect(
    page.getByText("Nenhum registro enviado ainda.", { exact: true }),
  ).toBeVisible();
  await page.goto("/student-updates?childId=demo-lia&classId=demo-class");
  await expect(
    page.getByRole("heading", { name: "Escuta e acompanhamento", exact: true }),
  ).toHaveCount(0);
  await teacherUpdates(page);
  await expect(
    page.getByText("Hoje contei uma coisa importante ao professor.", {
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Feliz", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    ),
  ).toBe(false);
  await page.screenshot({
    path: info.outputPath("relato-apenas-professor.png"),
    fullPage: true,
  });
  await page.getByRole("button", { name: "← Voltar", exact: true }).click();
  await page
    .getByRole("button", { name: "Ver relatos e família de Noah", exact: true })
    .click();
  await expect(
    page.getByText("Hoje contei uma coisa importante ao professor.", {
      exact: true,
    }),
  ).toHaveCount(0);
  await expect(
    page.getByText("Nenhum registro enviado ainda.", { exact: true }),
  ).toBeVisible();
});
test("pais registram escola e casa na aba Comportamento e compartilham somente o filho escolhido", async ({
  page,
}, info) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Família", exact: true }).click();
  await page.getByRole("tab", { name: "Comportamento", exact: true }).click();
  await page
    .getByLabel("Comportamento na escola", { exact: true })
    .fill("Na escola, fez uma nova amizade.");
  await page
    .getByLabel("Comportamento em casa", { exact: true })
    .fill("Em casa, conversou sobre seus sentimentos.");
  await page
    .getByRole("button", { name: "Compartilhar acompanhamento", exact: true })
    .click();
  await expect(
    page.getByText("Na escola, fez uma nova amizade.", { exact: true }),
  ).toBeVisible();
  await page.reload();
  await page
    .getByRole("button", { name: "Escrever sobre comportamento", exact: true })
    .click();
  await expect(
    page.getByText("Em casa, conversou sobre seus sentimentos.", {
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Selecionar Noah", exact: true })
    .click();
  await expect(
    page.getByText("Na escola, fez uma nova amizade.", { exact: true }),
  ).toHaveCount(0);
  await teacherUpdates(page);
  await page
    .getByRole("button", { name: "Casa e escola", exact: true })
    .click();
  await expect(
    page.getByText("Na escola, fez uma nova amizade.", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Em casa, conversou sobre seus sentimentos.", {
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Remover meu registro", exact: true }),
  ).toHaveCount(0);
  await page.screenshot({
    path: info.outputPath("familia-compartilhada.png"),
    fullPage: true,
  });
});
test("sentimento sem texto funciona; vazio é validado e o responsável pode remover seu registro familiar", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Modo Kids", exact: true }).click();
  await page
    .getByRole("button", { name: "Contar como foi meu dia", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Enviar para os professores", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText("Escolha como se sente");
  await page
    .getByRole("button", { name: "Me senti cansado", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Enviar para os professores", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Seu relato foi enviado", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Voltar ao meu espaço", exact: true })
    .click();
  await adult(page);
  await page
    .getByRole("button", { name: "Escrever sobre comportamento", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Compartilhar acompanhamento", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText("Escreva sobre a escola");
  await page
    .getByLabel("Comportamento em casa", { exact: true })
    .fill("Registro familiar temporário.");
  await page
    .getByRole("button", { name: "Compartilhar acompanhamento", exact: true })
    .click();
  await expect(
    page.getByText("Registro familiar temporário.", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Remover meu registro", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Confirmar remoção do registro", exact: true })
    .click();
  await expect(
    page.getByText("Nenhum registro enviado ainda.", { exact: true }),
  ).toBeVisible();
});
