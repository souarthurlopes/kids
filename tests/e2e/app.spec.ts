import { publishDemoLesson } from "./helpers";
import { test, expect } from "@playwright/test";
test("logo original carrega e saudação cabe em telas pequenas", async ({
  page,
}, info) => {
  for (const width of info.project.name === "mobile"
    ? [320, 360, 390, 430]
    : [1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const logo = page.getByRole("img", { name: "Power Kids", exact: true });
    await expect(logo).toBeVisible();
    expect(
      await logo.evaluate((el) => {
        const image =
          el instanceof HTMLImageElement ? el : el.querySelector("img");
        return !!image && image.complete && image.naturalWidth === 1280;
      }),
    ).toBe(true);
    await page
      .getByRole("button", { name: "Professores", exact: true })
      .click();
    const greeting = page.getByText(
      "Que bom ter você aqui. Vamos crescer em amor hoje?",
      { exact: true },
    );
    const box = await greeting.boundingBox();
    expect(box!.x + box!.width).toBeLessThanOrEqual(width);
    await page.screenshot({
      path: `test-results/brand-${width}.png`,
      fullPage: true,
    });
  }
});
test("lição salva progresso individual e persiste na demonstração", async ({
  page,
}) => {
  await publishDemoLesson(page, { title: "Cuidar com amor" });
  await page
    .getByRole("button", { name: "Abrir lição Cuidar com amor", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Concluir lição", exact: true })
    .click();
  await expect(
    page.getByText("Lição concluída! Cada descoberta importa."),
  ).toBeVisible();
  await page.getByRole("button", { name: "← Voltar", exact: true }).click();
  await page.reload();
  await expect(page.getByText("1 lições concluídas de Lia")).toBeVisible();
  await page
    .getByRole("button", { name: "Selecionar Noah", exact: true })
    .click();
  await expect(page.getByText("0 lições concluídas de Noah")).toBeVisible();
});
test("CAA: duas colunas, fala, frases e cartão persistente", async ({
  page,
}) => {
  await page.addInitScript(() => {
    (window as any).__spoken = [];
    speechSynthesis.speak = (u) => {
      (window as any).__spoken.push(u.text);
    };
  });
  await page.goto("/caa");
  await expect(page.getByRole("button", { name: /^Falar: / })).toHaveCount(21);
  await page
    .getByRole("button", { name: "Falar: Quero água", exact: true })
    .click();
  await page.getByRole("button", { name: "Falar frase", exact: true }).click();
  expect(await page.evaluate(() => (window as any).__spoken)).toEqual([
    "Quero água",
    "Quero água",
  ]);
  await page
    .getByLabel("Texto do cartão personalizado")
    .fill("Quero companhia");
  await page
    .getByRole("button", { name: "Adicionar cartão", exact: true })
    .click();
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Falar: Quero companhia", exact: true }),
  ).toBeVisible();
});
test("Kids tem atividade, rotina e confirmação para sair", async ({ page }) => {
  await page.goto("/kids-activities");
  await page
    .getByRole("button", { name: "Convidar para brincar", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Próxima descoberta", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Uma planta precisa de cuidado" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Minha rotina", exact: true }).click();
  const check = page.getByRole("checkbox", {
    name: "Chegar e ser acolhido",
    exact: true,
  });
  await check.click();
  await expect(check).toBeChecked();
  await page.getByRole("button", { name: "← Voltar", exact: true }).click();
  await page.getByRole("button", { name: "Modo Kids", exact: true }).click();
  await expect(
    page.getByText("Vamos espalhar amor pelo mundo?", { exact: true }),
  ).toHaveCount(0);
  for (const name of [
    "Brincar com bondade",
    "Quero me comunicar",
    "Ver minha rotina visual",
  ]) {
    await expect(page.getByRole("button", { name, exact: true })).toHaveCount(
      0,
    );
  }
  await expect(
    page.getByRole("heading", { name: "Lições da turma", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Espaço dos adultos", exact: true })
    .click();
  await page.getByLabel("Resposta").fill("12");
  await page
    .getByRole("button", { name: "Acessar espaço adulto", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Professores", exact: true }),
  ).toBeVisible();
});
test("presença e observação chegam ao histórico do responsável", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Professores", exact: true }).click();
  await page
    .getByRole("button", { name: "Acompanhamento de turma", exact: true })
    .click();
  await page
    .getByRole("button", {
      name: "Registrar acompanhamento de Lia",
      exact: true,
    })
    .click();
  await page
    .getByLabel("Observação pedagógica")
    .fill("Participou com carinho.");
  await page
    .getByRole("button", { name: "Registrar observação", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Registrar participação", exact: true })
    .click();
  await expect(page.getByText(/• Participou/)).toBeVisible();
  await page.getByRole("button", { name: "← Voltar", exact: true }).click();
  await page.getByRole("button", { name: "← Voltar", exact: true }).click();
  await page.getByRole("button", { name: "Pais", exact: true }).click();
  await page
    .getByRole("button", { name: "Histórico e participação", exact: true })
    .click();
  await expect(
    page.getByText("Participou com carinho.", { exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByText("Participou com carinho.", { exact: true }),
  ).toBeVisible();
});
