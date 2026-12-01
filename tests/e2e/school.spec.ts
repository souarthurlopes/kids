import { selectProfile } from "./helpers";
import { test, expect, Page } from "@playwright/test";
import fs from "node:fs/promises";

// Binary fixtures only; production never creates or invents a school report.
const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAE0lEQVR4nGModWgHIgbVFVuACAAjPwV73E/bKAAAAABJRU5ErkJggg==",
  "base64",
);
function pdfFixture() {
  const stream = "BT /F1 14 Tf 40 720 Td (School report - TEST FIXTURE) Tj ET";
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let content = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((object, i) => {
    offsets.push(content.length);
    content += `${i + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xref = content.length;
  content += `xref\n0 6\n0000000000 65535 f \n${offsets
    .slice(1)
    .map((n) => String(n).padStart(10, "0") + " 00000 n ")
    .join(
      "\n",
    )}\ntrailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(content);
}
async function pick(
  page: Page,
  name: string,
  mimeType: string,
  buffer: Buffer,
) {
  const chooser = page.waitForEvent("filechooser");
  await page
    .getByRole("button", {
      name: /Selecionar PDF ou foto|Trocar arquivo/,
      exact: true,
    })
    .click();
  await (await chooser).setFiles({ name, mimeType, buffer });
}
test("pais enviam foto escolar, baixam o original e o professor da turma consulta", async ({
  page,
}, info) => {
  await page.goto("/");
  await expect(page.getByText(/potinho|gratidão/i)).toHaveCount(0);
  await page
    .getByRole("button", {
      name: "Enviar e ver boletins escolares",
      exact: true,
    })
    .click();
  await page
    .getByLabel("Nome da escola", { exact: true })
    .fill("Escola de teste");
  await page
    .getByLabel("Período escolar", { exact: true })
    .fill("1º bimestre de teste");
  await pick(page, "boletim-escola.png", "image/png", png);
  await page
    .getByRole("button", { name: "Enviar boletim", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "1º bimestre de teste", exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "1º bimestre de teste", exact: true }),
  ).toBeVisible();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page
      .getByRole("button", {
        name: "Baixar boletim 1º bimestre de teste",
        exact: true,
      })
      .click(),
  ]);
  expect(download.suggestedFilename()).toBe("boletim-escola.png");
  expect(await fs.readFile((await download.path())!)).toEqual(png);
  await page.getByRole("button", { name: "← Voltar", exact: true }).click();
  await page
    .getByRole("button", { name: "Selecionar Noah", exact: true })
    .click();
  await page
    .getByRole("button", {
      name: "Enviar e ver boletins escolares",
      exact: true,
    })
    .click();
  await expect(
    page.getByText("Nenhum boletim escolar enviado para esta criança.", {
      exact: true,
    }),
  ).toBeVisible();
  await page.getByRole("button", { name: "← Voltar", exact: true }).click();
  await selectProfile(page, "Professores");
  await expect(page.getByRole("button", { name: /^Selecionar / })).toHaveCount(
    0,
  );
  await page
    .getByRole("button", { name: "Acompanhamento de turma", exact: true })
    .click();
  await expect(
    page.getByText("2 alunos cadastrados nesta turma", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Ver boletim escolar de Lia", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "1º bimestre de teste", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Enviar boletim", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: /^Remover boletim/ }),
  ).toHaveCount(0);
  await page
    .getByRole("button", {
      name: "Ver boletim 1º bimestre de teste",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("img", {
      name: "Boletim escolar: 1º bimestre de teste",
      exact: true,
    }),
  ).toBeVisible();
  const image = page.getByRole("img", {
    name: "Boletim escolar: 1º bimestre de teste",
    exact: true,
  });
  expect(
    await image.evaluate((el) => {
      const img = el instanceof HTMLImageElement ? el : el.querySelector("img");
      return !!img && img.complete && img.naturalWidth === 2;
    }),
  ).toBe(true);
  await page.screenshot({
    path: info.outputPath("professor-boletim-escolar.png"),
    fullPage: true,
  });
});
test("PDF escolar é preservado e pode ser removido pelo responsável", async ({
  page,
}) => {
  await page.goto("/report?childId=demo-lia");
  await page
    .getByLabel("Período escolar", { exact: true })
    .fill("2º bimestre de teste");
  const original = pdfFixture();
  await pick(page, "escola.pdf", "application/pdf", original);
  await page
    .getByRole("button", { name: "Enviar boletim", exact: true })
    .click();
  await page
    .getByRole("button", {
      name: "Ver boletim 2º bimestre de teste",
      exact: true,
    })
    .click();
  await expect(
    page.locator('iframe[title="Boletim escolar: 2º bimestre de teste"]'),
  ).toBeVisible();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page
      .getByRole("button", {
        name: "Baixar boletim 2º bimestre de teste",
        exact: true,
      })
      .click(),
  ]);
  expect(await fs.readFile((await download.path())!)).toEqual(original);
  await page
    .getByRole("button", {
      name: "Remover boletim 2º bimestre de teste",
      exact: true,
    })
    .click();
  await page
    .getByRole("button", { name: "Confirmar remoção", exact: true })
    .click();
  await expect(
    page.getByText("Nenhum boletim escolar enviado para esta criança.", {
      exact: true,
    }),
  ).toBeVisible();
});
test("arquivo renomeado e criança indisponível não geram boletim fictício", async ({
  page,
}) => {
  await page.goto("/report?childId=demo-lia");
  await pick(
    page,
    "falso.pdf",
    "application/pdf",
    Buffer.from("<html>fixture invalida</html>"),
  );
  await expect(page.getByRole("alert")).toContainText(
    "Formato não reconhecido.",
  );
  await expect(
    page.getByRole("button", { name: "Enviar boletim", exact: true }),
  ).toBeDisabled();
  await page.goto("/report?childId=outro-responsavel");
  await expect(
    page.getByText(
      "Esta criança não está disponível para o seu perfil ou turma.",
      { exact: true },
    ),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Enviar boletim", exact: true }),
  ).toHaveCount(0);
});
