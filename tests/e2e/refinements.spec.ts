import { test, expect } from "@playwright/test";

test("lições filtram progresso de cada criança, buscam títulos e não reenviam uma conclusão", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    localStorage.setItem(
      "powerkids-demo-v1",
      JSON.stringify({
        lessonPlans: ["Bondade", "Oração", "Cuidado", "Família"].map(
          (title, i) => ({
            id: `fixture-${i}`,
            class_id: "demo-class",
            title,
            body: "Texto de teste, criado apenas para verificar a navegação.",
            activity: "",
            scripture: null,
            published_at: `2026-01-0${i + 1}T12:00:00Z`,
          }),
        ),
        done: ["demo-lia:fixture-0"],
      }),
    );
  });
  await page.goto("/");
  const progress = page.getByRole("progressbar", {
    name: "Aprendizado de Lia",
    exact: true,
  });
  await expect(progress).toHaveAttribute("aria-valuenow", "1");
  await expect(progress).toHaveAttribute("aria-valuemax", "4");
  await page
    .getByRole("button", { name: "Ver todas as lições", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Concluídas (1)", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Abrir lição Bondade", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Abrir lição Oração", exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole("button", { name: "Pendentes (3)", exact: true })
    .click();
  await page.getByLabel("Buscar lições", { exact: true }).fill("oracao");
  await expect(
    page.getByRole("button", { name: "Abrir lição Oração", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Abrir lição Cuidado", exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole("button", { name: "Abrir lição Oração", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Concluir lição", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Lição concluída", exact: true }),
  ).toBeDisabled();
  await page.getByRole("button", { name: "← Voltar", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Concluídas (2)", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "← Voltar", exact: true }).click();
  await page
    .getByRole("button", { name: "Selecionar Noah", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Ver todas as lições", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Concluídas (0)", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Pendentes (4)", exact: true }),
  ).toBeVisible();
});

test("frase e voz da CAA continuam acessíveis após rolar a prancha", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    (window as any).__spoken = [];
    speechSynthesis.speak = (u) => {
      (window as any).__spoken.push(u.text);
    };
  });
  await page.goto("/caa");
  await expect(
    page.getByRole("button", { name: "Falar frase", exact: true }),
  ).toBeDisabled();
  await page
    .getByRole("button", { name: "Falar: Quero água", exact: true })
    .click();
  const last = page.getByRole("button", { name: "Falar: Orar", exact: true });
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeInViewport();
  await expect(
    page.getByRole("button", { name: "← Voltar", exact: true }),
  ).toBeInViewport();
  await expect(
    page.getByRole("button", { name: "Falar frase", exact: true }),
  ).toBeInViewport();
  await expect(
    page.getByRole("button", { name: "Parar voz", exact: true }),
  ).toBeInViewport();
  await page.getByRole("button", { name: "Falar frase", exact: true }).click();
  expect(await page.evaluate(() => (window as any).__spoken)).toEqual([
    "Quero água",
    "Quero água",
  ]);
  await page.getByRole("button", { name: "Limpar", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Falar frase", exact: true }),
  ).toBeDisabled();
});
