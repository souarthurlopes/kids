import { publishDemoLesson } from "./helpers";
import { test, expect } from "@playwright/test";
const fixture = (book: string, chapter: number) => ({
  translation: { identifier: "bpm", name: "Bíblia Portuguesa Mundial" },
  verses: Array.from({ length: 40 }, (_, i) => ({
    book_id: book,
    book: book === "GEN" ? "Gênesis" : "Lucas",
    chapter,
    verse: i + 1,
    text: `Texto de teste ${book} ${chapter}:${i + 1}.`,
  })),
});
test("lição abre passagem original, permite ouvir e ler o capítulo completo", async ({
  page,
}) => {
  const requests: string[] = [];
  await page.addInitScript(() => {
    (window as any).__spoken = [];
    speechSynthesis.speak = (u) => {
      (window as any).__spoken.push(u.text);
    };
  });
  await page.route("https://bible-api.com/**", async (route) => {
    requests.push(route.request().url());
    const parts = new URL(route.request().url()).pathname.split("/");
    await route.fulfill({ json: fixture(parts[3], Number(parts[4])) });
  });
  await publishDemoLesson(page, {
    title: "Lição de teste da API",
    reference: "Lucas 10:25-37",
  });
  await page
    .getByRole("button", {
      name: "Abrir lição Lição de teste da API",
      exact: true,
    })
    .click();
  await page
    .getByRole("button", { name: "Ler passagem na Bíblia", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Lucas 10:25-37", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Texto de teste LUK 10:25.", { exact: false }),
  ).toBeVisible();
  await expect(
    page.getByText("Texto de teste LUK 10:24.", { exact: false }),
  ).toHaveCount(0);
  await page
    .getByRole("button", { name: "Ouvir passagem", exact: true })
    .click();
  expect(await page.evaluate(() => (window as any).__spoken[0])).toContain(
    "Texto de teste LUK 10:25.",
  );
  await page
    .getByRole("button", { name: "Ler capítulo completo", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Lucas 10", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Texto de teste LUK 10:1.", { exact: false }),
  ).toBeVisible();
  expect(requests.length).toBe(1);
});
test("falha sem cache permite tentar novamente; cache antigo funciona offline", async ({
  page,
}) => {
  let fail = true;
  await page.route("https://bible-api.com/**", async (route) => {
    if (fail) {
      await route.fulfill({ status: 503, json: { error: "indisponível" } });
      return;
    }
    await route.fulfill({ json: fixture("GEN", 1) });
  });
  await page.goto("/bible");
  await expect(page.getByRole("alert")).toContainText(
    "Não foi possível buscar",
  );
  fail = false;
  await page
    .getByRole("button", { name: "Tentar novamente", exact: true })
    .click();
  await expect(
    page.getByText("Texto de teste GEN 1:1.", { exact: false }),
  ).toBeVisible();
  await page.evaluate(() => {
    const key = "powerkids-bible-bpm-v1";
    const value = JSON.parse(localStorage.getItem(key) || "[]");
    for (const [, entry] of value) entry.savedAt = Date.now() - 86400001;
    localStorage.setItem(key, JSON.stringify(value));
  });
  fail = true;
  await page.reload();
  await expect(page.getByRole("alert")).toContainText("cópia salva");
  await expect(
    page.getByText("Texto de teste GEN 1:1.", { exact: false }),
  ).toBeVisible();
});
test("seleção de livro é acessível em tela pequena", async ({ page }) => {
  await page.route("https://bible-api.com/**", async (route) => {
    const parts = new URL(route.request().url()).pathname.split("/");
    await route.fulfill({ json: fixture(parts[3], Number(parts[4])) });
  });
  await page.goto("/bible");
  await page
    .getByRole("button", { name: "Escolher livro da Bíblia", exact: true })
    .click();
  await page.getByLabel("Buscar livro").fill("lucas");
  await page.getByRole("button", { name: "Lucas", exact: true }).click();
  await expect(page.getByLabel("Buscar livro")).not.toBeVisible();
  await expect(
    page
      .getByRole("button", { name: "Escolher livro da Bíblia", exact: true })
      .getByText("Lucas", { exact: true }),
  ).toBeVisible();
  await page.getByLabel("Capítulo", { exact: true }).fill("10");
  await expect(page.getByLabel("Capítulo", { exact: true })).toHaveValue("10");
  await page
    .getByRole("button", { name: "Abrir capítulo", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Lucas 10", exact: true }),
  ).toBeVisible();
});
