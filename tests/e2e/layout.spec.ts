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
    await page
      .getByRole("button", { name: "Professores", exact: true })
      .click();
    const greeting = await page
      .getByRole("heading", { name: "Olá, Mariana! ☀️", exact: true })
      .boundingBox();
    expect(greeting!.y).toBeLessThan(180);
    const history = await page
      .getByRole("button", { name: "Histórico e participação", exact: true })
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
