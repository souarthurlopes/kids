import { test, expect } from "@playwright/test";
test("entrada autoral: cabe na tela, e-mail como entrada única e provedores não configurados ocultos", async ({
  page,
}, info) => {
  for (const [width, height] of info.project.name === "mobile"
    ? [
        [320, 568],
        [390, 844],
        [430, 932],
      ]
    : [
        [768, 1024],
        [1440, 1000],
      ]) {
    await page.setViewportSize({ width, height });
    await page.goto("/auth");
    await expect(
      page.getByRole("button", { name: "Continuar com e-mail", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Continuar com Apple", exact: true }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Continuar com Google", exact: true }),
    ).toHaveCount(0);
    const background = await page.getByTestId("auth-backdrop").boundingBox();
    expect(background!.x).toBe(0);
    expect(background!.y).toBe(0);
    expect(background!.width).toBe(width);
    expect(background!.height).toBe(height);
    const enter = await page
      .getByRole("button", { name: "Continuar com e-mail", exact: true })
      .boundingBox();
    expect(enter!.y).toBeGreaterThan(background!.y);
    expect(enter!.y + enter!.height).toBeLessThanOrEqual(background!.height);
    const link = await page
      .getByRole("link", {
        name: "Privacidade — ainda não publicados",
        exact: true,
      })
      .boundingBox();
    expect(link!.y + link!.height).toBeLessThanOrEqual(height + 1);
    const overflow = await page
      .locator("body")
      .evaluate(() => document.documentElement.scrollWidth > innerWidth);
    expect(overflow).toBe(false);
    await page.waitForTimeout(450);
    await page.screenshot({
      path: `test-results/auth-${width}-${height}.png`,
      fullPage: true,
    });
  }
});
test("etapa de e-mail valida campos, oferece cadastro e recuperação sem autenticação fictícia", async ({
  page,
}) => {
  await page.goto("/auth");
  await page
    .getByRole("button", { name: "Continuar com e-mail", exact: true })
    .click();
  await page.getByLabel("E-mail", { exact: true }).fill("incorreto");
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText(
    "Informe um e-mail válido.",
  );
  await page
    .getByLabel("E-mail", { exact: true })
    .fill("responsavel@example.test");
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Sua senha", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Entrar", exact: true }),
  ).toBeDisabled();
  await page
    .getByRole("button", { name: "Criar conta com este e-mail", exact: true })
    .click();
  await expect(
    page.getByRole("heading", {
      name: "Criar conta de responsável",
      exact: true,
    }),
  ).toBeVisible();
  await page.getByLabel("Senha", { exact: true }).fill("curta");
  await page.getByLabel("Confirmar senha", { exact: true }).fill("outra");
  await page.getByLabel("Seu nome", { exact: true }).click();
  await expect(
    page.getByText("Use pelo menos 8 caracteres.", { exact: true }),
  ).toHaveCount(1);
  await page
    .getByRole("button", { name: "Já tenho conta", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Esqueci minha senha", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Recuperar senha", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Enviar recuperação", exact: true }),
  ).toBeDisabled();
});
test("último método é somente uma indicação local e redução de movimento é respeitada", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() =>
    localStorage.setItem("powerkids.auth.last-method.v1", "email"),
  );
  await page.goto("/auth");
  await expect(page.getByText("Último acesso", { exact: true })).toBeVisible();
  await page
    .getByRole("button", { name: "Continuar com e-mail", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Seu e-mail", exact: true }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("heading", { name: "Seu e-mail", exact: true })
      .locator("../.."),
  ).toHaveCSS("opacity", "1");
  const stored = await page.evaluate(() =>
    localStorage.getItem("powerkids.auth.last-method.v1"),
  );
  expect(stored).toBe("email");
});

test("formulário continua acessível com viewport reduzido e texto ampliado", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.addInitScript(() => {
    localStorage.setItem(
      "powerkids-demo-v1",
      JSON.stringify({
        preferences: {
          "demo-lia": { large: true, quiet: true, contrast: true },
        },
      }),
    );
  });
  await page.goto("/auth");
  await page
    .getByRole("button", { name: "Continuar com e-mail", exact: true })
    .click();
  await page.getByLabel("E-mail", { exact: true }).fill("adult@example.test");
  await page.setViewportSize({ width: 320, height: 350 });
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await page
    .getByRole("button", { name: "Criar conta com este e-mail", exact: true })
    .click();
  const confirmation = page.getByLabel("Confirmar senha", { exact: true });
  await confirmation.fill("temporary-test-text");
  await expect(confirmation).toHaveValue("temporary-test-text");
  await page
    .getByRole("button", { name: "Já tenho conta", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Sua senha", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    ),
  ).toBe(false);
});

test("entrada infantil não exige e-mail e não simula contas no ambiente sem configuração", async ({
  page,
}) => {
  await page.goto("/auth");
  await page.getByRole("button", { name: "Sou criança", exact: true }).click();
  await expect(
    page.getByLabel("Usuário da criança", { exact: true }),
  ).toBeVisible();
  await expect(page.getByLabel("E-mail", { exact: true })).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Entrar no meu espaço", exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByText(
      "O login infantil ainda não está disponível. A demonstração continua acessível pela tela inicial.",
      { exact: true },
    ),
  ).toBeVisible();
  await page.goto("/");
  await page.getByRole("button", { name: "Família", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Criar acesso da criança", exact: true }),
  ).toHaveCount(0);
});
