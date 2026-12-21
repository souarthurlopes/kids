import { expect, test, Page } from "@playwright/test";
import { selectProfile } from "./helpers";

async function expectComfortableControls(page: Page) {
  const boxes = await page.getByRole("button").evaluateAll((controls) =>
    controls.map((control) => {
      const { x, width, height } = control.getBoundingClientRect();
      let parent = control.parentElement;
      let horizontalStrip = false;
      while (parent) {
        if (
          ["auto", "scroll"].includes(getComputedStyle(parent).overflowX) &&
          parent.scrollWidth > parent.clientWidth + 1
        ) {
          horizontalStrip = true;
          break;
        }
        parent = parent.parentElement;
      }
      return {
        x,
        width,
        height,
        horizontalStrip,
        label:
          control.getAttribute("aria-label") || control.textContent || "Botão",
      };
    }),
  );
  for (const box of boxes) {
    if (box.width === 0 || box.height === 0) continue;
    // Category strips scroll horizontally inside their own viewport.
    if (!box.horizontalStrip) {
      expect(box.x, box.label).toBeGreaterThanOrEqual(-1);
      expect(box.x + box.width, box.label).toBeLessThanOrEqual(
        page.viewportSize()!.width + 1,
      );
    }
    expect(box.height, box.label).toBeGreaterThanOrEqual(48);
  }
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    ),
  ).toBe(false);
}

test("inícios cabem em celular pequeno e paisagem, sem esconder navegação", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "mobile", "Matriz de tamanhos mobile");
  test.slow(); // Three viewports, each covering all profiles and the classroom.
  for (const viewport of [
    { width: 320, height: 568 },
    { width: 430, height: 932 },
    { width: 844, height: 390 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/");
    await expect(
      page.getByRole("button", { name: "Abrir Bíblia", exact: true }),
    ).toBeVisible();
    await expectComfortableControls(page);
    const bibleBox = await page
      .getByRole("button", { name: "Abrir Bíblia", exact: true })
      .boundingBox();
    const nextSection = await page
      .getByRole("heading", { name: "Para acompanhar", exact: true })
      .boundingBox();
    expect(nextSection!.y).toBeGreaterThanOrEqual(
      bibleBox!.y + bibleBox!.height,
    );
    await expect(
      page.getByRole("button", { name: "Família", exact: true }),
    ).toBeInViewport();
    await selectProfile(page, "Professores");
    await expect(page.getByText("Publicações", { exact: true })).toBeVisible();
    await expectComfortableControls(page);
    await page
      .getByRole("button", { name: "Acompanhamento de turma", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: "Lia", exact: true }),
    ).toBeVisible();
    await expectComfortableControls(page);
    await page.getByRole("button", { name: "← Voltar", exact: true }).click();
    await selectProfile(page, "Modo Kids");
    await expect(
      page.getByRole("button", { name: "Abrir comunicação CAA", exact: true }),
    ).toBeVisible();
    await expectComfortableControls(page);
    await page.screenshot({
      path: `test-results/kids-mobile-${viewport.width}.png`,
    });
    // Leave via the existing demo gate before the next viewport iteration.
    await page
      .getByRole("button", { name: "Espaço dos adultos", exact: true })
      .click();
    await page.getByLabel("Resposta", { exact: true }).fill("12");
    await page
      .getByRole("button", { name: "Acessar espaço adulto", exact: true })
      .click();
  }
});

test("atalhos Kids abrem CAA, atividade e rotina e retornam ao ambiente infantil", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "mobile", "Navegação infantil mobile");
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/");
  await selectProfile(page, "Modo Kids");
  for (const [name, destination] of [
    ["Abrir comunicação CAA", "/caa"],
    ["Abrir jardim da bondade", "/kids-activities"],
    ["Abrir minha rotina", "/kids-activities?tab=routine"],
  ]) {
    await page.getByRole("button", { name, exact: true }).click();
    await expect(page).toHaveURL(
      new RegExp(destination.replace("?", "\\?") + "$"),
    );
    if (name === "Abrir minha rotina")
      await expect(
        page.getByRole("checkbox", {
          name: "Chegar e ser acolhido",
          exact: true,
        }),
      ).toBeVisible();
    await expectComfortableControls(page);
    await page.getByRole("button", { name: "← Voltar", exact: true }).click();
    await expect(
      page.getByRole("button", {
        name: "Contar como foi meu dia",
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Trocar perfil", exact: true }),
    ).toHaveCount(0);
  }
});

test("identidade permanece legível com alto contraste, texto ampliado e poucos estímulos", async ({
  page,
}, info) => {
  test.skip(
    info.project.name !== "mobile",
    "Preferências de acessibilidade mobile",
  );
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/");
  await page.getByRole("button", { name: "Mais", exact: true }).click();
  for (const label of ["Alto contraste", "Texto ampliado", "Reduzir estímulos"])
    await page.getByRole("switch", { name: label, exact: true }).click();
  await page.getByRole("button", { name: "Início", exact: true }).click();
  await expectComfortableControls(page);
  await selectProfile(page, "Modo Kids");
  await expectComfortableControls(page);
  const voice = page.getByRole("button", {
    name: "Abrir comunicação CAA",
    exact: true,
  });
  const day = page.getByRole("button", {
    name: "Contar como foi meu dia",
    exact: true,
  });
  const v = await voice.boundingBox(),
    d = await day.boundingBox();
  expect(v!.y).toBeGreaterThanOrEqual(d!.y + d!.height);
  await page.screenshot({
    path: "test-results/kids-mobile-accessible.png",
    fullPage: true,
  });
});
