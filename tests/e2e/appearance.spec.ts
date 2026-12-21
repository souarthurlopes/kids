import { expect, test, Page } from "@playwright/test";
import { selectProfile } from "./helpers";

async function differentChildPreferences(page: Page) {
  await page.addInitScript(() => {
    if (!localStorage.getItem("powerkids-demo-v1")) {
      localStorage.setItem(
        "powerkids-demo-v1",
        JSON.stringify({
          preferences: {
            "demo-lia": { contrast: false, quiet: false, large: false },
            "demo-noah": { contrast: true, quiet: true, large: true },
          },
        }),
      );
    }
  });
}

async function homeAppearance(page: Page) {
  const result = [];
  for (const name of [
    "Abrir Bíblia",
    "Enviar e ver boletins escolares",
    "Escrever sobre comportamento",
  ]) {
    result.push(
      await page.getByRole("button", { name, exact: true }).evaluate((el) => {
        const style = getComputedStyle(el);
        const rect = el.getBoundingClientRect();
        const heading = el.querySelector('[role="heading"]');
        return {
          background: style.backgroundColor,
          border: style.borderWidth,
          radius: style.borderRadius,
          titleSize: heading ? getComputedStyle(heading).fontSize : "",
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        };
      }),
    );
  }
  return result;
}

test("trocar de criança preserva o visual da Lia no acompanhamento e os ajustes próprios no Kids", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await differentChildPreferences(page);
  await page.goto("/");
  await expect(
    page.getByRole("button", { name: "Selecionar Lia", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  const reference = await homeAppearance(page);
  await page
    .getByRole("button", { name: "Selecionar Noah", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Selecionar Noah", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  expect(await homeAppearance(page)).toEqual(reference);
  await expect(
    page.getByText("0 lições concluídas de Noah", { exact: true }),
  ).toBeVisible();
  await page.reload();
  await page
    .getByRole("button", { name: "Selecionar Noah", exact: true })
    .click();
  expect(await homeAppearance(page)).toEqual(reference);
  await selectProfile(page, "Modo Kids");
  await expect(
    page.getByRole("heading", { name: "Olá, Noah! ☀️", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Abrir Bíblia", exact: true }),
  ).toHaveCSS("background-color", "rgb(255, 255, 255)");
  const saved = await page.evaluate(
    () => JSON.parse(localStorage.getItem("powerkids-demo-v1")!).preferences,
  );
  expect(saved["demo-noah"]).toMatchObject({
    contrast: true,
    quiet: true,
    large: true,
  });
  expect(saved["demo-lia"]).toMatchObject({
    contrast: false,
    quiet: false,
    large: false,
  });
});

test("ajustes do adulto persistem entre crianças sem sobrescrever acessibilidade ao mudar a voz", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await differentChildPreferences(page);
  await page.goto("/");
  await page
    .getByRole("button", { name: "Selecionar Noah", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Abrir comunicação CAA", exact: true })
    .click();
  await page.getByRole("button", { name: "Normal", exact: true }).click();
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          JSON.parse(localStorage.getItem("powerkids-demo-v1")!).preferences[
            "demo-noah"
          ].rate,
      ),
    )
    .toBe(1);
  const saved = await page.evaluate(
    () =>
      JSON.parse(localStorage.getItem("powerkids-demo-v1")!).preferences[
        "demo-noah"
      ],
  );
  expect(saved).toMatchObject({
    contrast: true,
    quiet: true,
    large: true,
    rate: 1,
  });
  await page.getByRole("button", { name: "← Voltar", exact: true }).click();
  await page.getByRole("button", { name: "Mais", exact: true }).click();
  await page
    .getByRole("switch", { name: "Texto ampliado", exact: true })
    .click();
  await page.getByRole("button", { name: "Início", exact: true }).click();
  const enlarged = await homeAppearance(page);
  await page
    .getByRole("button", { name: "Selecionar Lia", exact: true })
    .click();
  expect(await homeAppearance(page)).toEqual(enlarged);
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          JSON.parse(localStorage.getItem("powerkids.adult-appearance.v1")!)
            .large,
      ),
    )
    .toBe(true);
  await page.reload();
  expect(await homeAppearance(page)).toEqual(enlarged);
});
