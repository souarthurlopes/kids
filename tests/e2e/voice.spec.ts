import { test, expect } from "@playwright/test";
test("voz online fica indisponível no demo e preferências antigas não fazem chamadas pagas", async ({
  page,
}) => {
  let requests = 0;
  await page.route("**/functions/v1/power-kids-voice", (route) => {
    requests++;
    return route.abort();
  });
  await page.addInitScript(() => {
    (window as any).__spoken = [];
    speechSynthesis.speak = (u) => {
      (window as any).__spoken.push(u.text);
    };
    localStorage.setItem(
      "powerkids-demo-v1",
      JSON.stringify({
        preferences: { "demo-lia": { voiceEngine: "elevenlabs" } },
      }),
    );
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Mais", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Voz natural • ElevenLabs", exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByText("Na demonstração, usamos a voz do aparelho.", {
      exact: true,
    }),
  ).toBeVisible();
  await page.getByRole("button", { name: "CAA", exact: true }).click();
  await page
    .getByRole("button", { name: "Falar: Preciso de ajuda", exact: true })
    .click();
  expect(await page.evaluate(() => (window as any).__spoken)).toEqual([
    "Preciso de ajuda",
  ]);
  await page.getByRole("button", { name: "Parar voz", exact: true }).click();
  expect(requests).toBe(0);
});
