import { selectProfile } from "./helpers";
import { test, expect } from "@playwright/test";
test("cabeçalho integrado e controles compactos sem cortar textos", async ({
  page,
}, info) => {
  for (const width of info.project.name === "mobile"
    ? [320, 390, 430]
    : [1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const logo = page.getByRole("img", { name: "Power Kids", exact: true });
    const enter = page.getByRole("button", { name: "Entrar", exact: true });
    const l = await logo.boundingBox(),
      e = await enter.boundingBox();
    expect(Math.abs(l!.y + l!.height / 2 - e!.y - e!.height / 2)).toBeLessThan(
      4,
    );
    await selectProfile(page, "Professores");
    const greeting = await page
      .getByRole("heading", { name: "Olá, Mariana! ☀️", exact: true })
      .boundingBox();
    expect(greeting!.y).toBeLessThan(180);
    const history = await page
      .getByRole("button", { name: "Acompanhamento de turma", exact: true })
      .boundingBox();
    const plan = await page
      .getByRole("button", { name: "Planejamento e observações", exact: true })
      .boundingBox();
    expect(history!.y).toBe(plan!.y);
    expect(history!.height).toBeGreaterThanOrEqual(48);
    expect(plan!.x + plan!.width).toBeLessThanOrEqual(width);
    const desc = await page
      .getByText("Que bom ter você aqui. Vamos crescer em amor hoje?", {
        exact: true,
      })
      .boundingBox();
    expect(desc!.x + desc!.width).toBeLessThanOrEqual(width);
    await page.screenshot({
      path: `test-results/integrated-${width}.png`,
      fullPage: true,
    });
  }
});

test("atalhos e navegação mantêm alvos confortáveis com texto ampliado", async ({
  page,
}, info) => {
  await page.setViewportSize({
    width: info.project.name === "mobile" ? 320 : 1440,
    height: 844,
  });
  await page.goto("/");
  const report = page.getByRole("button", {
    name: "Enviar e ver boletins escolares",
    exact: true,
  });
  const behavior = page.getByRole("button", {
    name: "Escrever sobre comportamento",
    exact: true,
  });
  await expect(report).toBeVisible();
  await page.screenshot({
    path: `test-results/buttons-home-${info.project.name}.png`,
  });
  const reportBox = await report.boundingBox(),
    behaviorBox = await behavior.boundingBox();
  expect(reportBox!.y).toBe(behaviorBox!.y);
  expect(reportBox!.x + reportBox!.width).toBeLessThan(behaviorBox!.x);
  await page.getByRole("button", { name: "Mais", exact: true }).click();
  await page
    .getByRole("switch", { name: "Texto ampliado", exact: true })
    .click();
  await page.getByRole("button", { name: "Início", exact: true }).click();
  const largeReport = await report.boundingBox(),
    largeBehavior = await behavior.boundingBox();
  expect(largeBehavior!.y).toBeGreaterThanOrEqual(
    largeReport!.y + largeReport!.height,
  );
  for (const button of [
    report,
    behavior,
    page.getByRole("button", { name: "Família", exact: true }),
  ]) {
    const box = await button.boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(48);
    expect(box!.width).toBeGreaterThanOrEqual(48);
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  }
  await behavior.click();
  await expect(
    page.getByLabel("Comportamento em casa", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "← Voltar", exact: true }).click();
  await page.screenshot({
    path: `test-results/buttons-large-${info.project.name}.png`,
  });
});

test("perfis ficam no cabeçalho, o menu fecha por teclado e a criança selecionada tem contexto próprio", async ({
  page,
}, info) => {
  await page.setViewportSize({
    width: info.project.name === "mobile" ? 320 : 1440,
    height: 844,
  });
  await page.goto("/");
  const trigger = page.getByRole("button", {
    name: "Trocar perfil",
    exact: true,
  });
  await expect(trigger).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Professores", exact: true }),
  ).toHaveCount(0);
  await trigger.click();
  await expect(
    page.getByRole("heading", { name: "Seu espaço", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Pais", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.screenshot({
    path: `test-results/profile-menu-${info.project.name}.png`,
  });
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("heading", { name: "Seu espaço", exact: true }),
  ).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await page
    .getByRole("button", { name: "Selecionar Noah", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Selecionar Noah", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByText("0 lições concluídas de Noah", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Abrir Bíblia", exact: true }),
  ).toBeInViewport();
  await expect(
    page.getByRole("button", { name: "Início", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({
    path: `test-results/parent-modern-${info.project.name}.png`,
  });
});
