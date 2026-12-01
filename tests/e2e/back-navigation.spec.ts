import { selectProfile } from "./helpers";
import { test, expect, Page } from "@playwright/test";

async function scrollPageToEnd(page: Page) {
  const offset = await page
    .getByTestId("brand-header")
    .filter({ visible: true })
    .evaluate((header) => {
      let node = header.parentElement;
      while (
        node &&
        !(
          node.scrollHeight > node.clientHeight + 1 &&
          /auto|scroll/.test(getComputedStyle(node).overflowY)
        )
      )
        node = node.parentElement;
      if (!node) return 0;
      node.scrollTop = node.scrollHeight;
      return node.scrollTop;
    });
  expect(offset).toBeGreaterThan(0);
  const back = page.getByRole("button", { name: "← Voltar", exact: true });
  await expect(back).toBeInViewport({ ratio: 1 });
  const box = await back.boundingBox();
  expect(box!.height).toBeGreaterThanOrEqual(48);
  expect(box!.y).toBeGreaterThanOrEqual(0);
  await back.click();
}
test("Bíblia mantém Voltar no cabeçalho após rolar o capítulo e retorna ao perfil dos pais", async ({
  page,
}, info) => {
  if (info.project.name === "mobile")
    await page.setViewportSize({ width: 320, height: 700 });
  await page.route("https://bible-api.com/**", (route) =>
    route.fulfill({
      json: {
        translation: { identifier: "bpm", name: "Bíblia Portuguesa Mundial" },
        verses: Array.from({ length: 31 }, (_, i) => ({
          book_id: "GEN",
          book: "Gênesis",
          chapter: 1,
          verse: i + 1,
          text: `Texto explicitamente fictício de teste de rolagem, versículo ${i + 1}. `.repeat(
            4,
          ),
        })),
      },
    }),
  );
  await page.goto("/");
  await page.getByRole("button", { name: "Abrir Bíblia", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Gênesis 1", exact: true }),
  ).toBeVisible();
  await scrollPageToEnd(page);
  await expect(
    page.getByRole("button", {
      name: "Enviar e ver boletins escolares",
      exact: true,
    }),
  ).toBeVisible();
});
test("Comportamento, boletim e CAA têm volta visível mesmo depois de rolar", async ({
  page,
}, info) => {
  if (info.project.name === "mobile")
    await page.setViewportSize({ width: 320, height: 700 });
  await page.addInitScript(() => {
    localStorage.setItem(
      "powerkids-demo-family-updates-v1",
      JSON.stringify(
        Array.from({ length: 20 }, (_, i) => ({
          kind: "family",
          id: `back-${i}`,
          child_id: "demo-lia",
          school_body: "Registro de teste. ".repeat(25),
          home_body: "Informação de teste. ".repeat(25),
          created_at: "2026-01-01T12:00:00Z",
        })),
      ),
    );
  });
  await page.goto("/");
  await page
    .getByRole("button", { name: "Escrever sobre comportamento", exact: true })
    .click();
  await expect(
    page.getByLabel("Comportamento em casa", { exact: true }),
  ).toBeVisible();
  await scrollPageToEnd(page);
  await expect(
    page.getByRole("button", { name: "Abrir Bíblia", exact: true }),
  ).toBeInViewport({ ratio: 1 });
  await expect(
    page.getByRole("button", {
      name: "Escrever sobre comportamento",
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole("button", {
      name: "Enviar e ver boletins escolares",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("heading", { name: "Boletins escolares", exact: true }),
  ).toBeVisible();
  // A short empty report can fit on desktop; the Back button must still work.
  const back = page.getByRole("button", { name: "← Voltar", exact: true });
  await expect(back).toBeInViewport({ ratio: 1 });
  await back.click();
  await page
    .getByRole("button", { name: "Abrir comunicação CAA", exact: true })
    .click();
  await scrollPageToEnd(page);
  await expect(
    page.getByRole("button", { name: "Trocar perfil", exact: true }),
  ).toBeVisible();
});
test("Voltar funciona em entrada direta e preserva o Modo Kids", async ({
  page,
}) => {
  await page.goto("/history");
  await page.getByRole("button", { name: "← Voltar", exact: true }).click();
  await expect(page).toHaveURL("http://127.0.0.1:3000/");
  await selectProfile(page, "Modo Kids");
  await page
    .getByRole("button", { name: "Contar como foi meu dia", exact: true })
    .click();
  await page.getByRole("button", { name: "← Voltar", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Espaço dos adultos", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Pais", exact: true }),
  ).toHaveCount(0);
});
