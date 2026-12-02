// Synthetic SDK fixtures: no real Supabase project, account or credentials.
import { test, expect, Page } from "@playwright/test";
const host = "https://child-auth-fixture.invalid",
  parent = "10000000-0000-4000-8000-000000000001",
  kid = "10000000-0000-4000-8000-000000000011",
  lia = {
    id: "20000000-0000-4000-8000-000000000001",
    name: "Lia",
    age: 7,
    avatar: "🌻",
  },
  noah = {
    id: "20000000-0000-4000-8000-000000000002",
    name: "Noah",
    age: 5,
    avatar: "🦁",
  };
function session(child: boolean) {
  const id = child ? kid : parent,
    exp = Math.floor(Date.now() / 1000) + 3600;
  const encode = (v: unknown) =>
    Buffer.from(JSON.stringify(v)).toString("base64url");
  return {
    access_token: `${encode({ alg: "HS256", typ: "JWT" })}.${encode({ sub: id, role: "authenticated", aud: "authenticated", exp, session_id: "70000000-0000-4000-8000-000000000001" })}.fixture`,
    refresh_token: "fixture-refresh",
    token_type: "bearer",
    expires_in: 3600,
    expires_at: exp,
    user: {
      id,
      aud: "authenticated",
      role: "authenticated",
      email: child ? "opaque@accounts.example.test" : "parent@example.test",
      email_confirmed_at: "2026-01-01",
      created_at: "2026-01-01",
      app_metadata: {
        provider: "email",
        providers: ["email"],
        ...(child ? { powerkids_child: true } : {}),
      },
      user_metadata: { name: child ? "Lia" : "Responsável" },
    },
  };
}
async function fixture(page: Page) {
  const state = {
    active: true,
    denied: false,
    failList: false,
    account: null as any,
    calls: [] as { action: string; body: any; auth: string | undefined }[],
  };
  await page.route(host + "/**", async (route) => {
    const r = route.request(),
      url = new URL(r.url()),
      auth = r.headers().authorization || "";
    let id = "";
    try {
      id = JSON.parse(
        Buffer.from(auth.split(".")[1] || "", "base64url").toString(),
      ).sub;
    } catch {}
    const child = id === kid;
    let data: any = [];
    let status = 200;
    if (url.pathname === "/functions/v1/child-access") {
      const b = r.postDataJSON();
      state.calls.push({
        action: b.action,
        body: b,
        auth: r.headers().authorization,
      });
      if (b.action === "login") {
        if (state.denied) {
          status = 401;
          data = { error: "Confira o usuário e a senha com seu responsável." };
        } else {
          state.active = true;
          data = { session: session(true) };
        }
      } else if (b.action === "list") {
        if (state.failList) {
          status = 503;
          data = { error: "Não foi possível consultar o acesso." };
        } else data = { account: state.account };
      } else if (b.action === "create") {
        state.account = {
          username: b.username,
          state: "active",
          created_at: "2026-01-01",
        };
        data = { ok: true };
      } else {
        if (b.action === "block") {
          state.account.state = "blocked";
          state.active = false;
        }
        if (b.action === "enable") state.account.state = "active";
        if (b.action === "reset" || b.action === "disconnect")
          state.active = false;
        data = { ok: true };
      }
    } else if (url.pathname === "/auth/v1/user") data = session(child).user;
    else if (url.pathname === "/auth/v1/logout") {
      status = 204;
      data = null;
    } else if (url.pathname === "/rest/v1/profiles")
      data = child
        ? state.active
          ? { id: kid, name: "Lia", role: "child", institution_id: null }
          : null
        : {
            id: parent,
            name: "Responsável",
            role: "parent",
            institution_id: null,
          };
    else if (url.pathname === "/rest/v1/rpc/current_child_id")
      data = state.active ? lia.id : null;
    else if (url.pathname === "/rest/v1/children")
      data = child ? (state.active ? [lia] : []) : [lia, noah];
    else if (url.pathname === "/rest/v1/enrollments")
      data = [
        { child_id: lia.id, class_id: "40000000-0000-4000-8000-000000000001" },
      ];
    await route.fulfill({
      status,
      contentType: "application/json",
      ...(status === 204 ? {} : { body: JSON.stringify(data) }),
      headers: { "access-control-allow-origin": "*" },
    });
  });
  return state;
}
async function seed(page: Page, child: boolean) {
  await page.addInitScript(
    (value) =>
      localStorage.setItem(
        "sb-child-auth-fixture-auth-token",
        JSON.stringify(value),
      ),
    session(child),
  );
}
test("criança entra com usuário e senha, restaura a própria sessão e não encontra acesso adulto ou irmãos", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 320, height: 844 });
  const state = await fixture(page);
  await page.goto("/auth");
  await page.getByRole("button", { name: "Sou criança", exact: true }).click();
  await expect(
    page.getByLabel("Usuário da criança", { exact: true }),
  ).toBeVisible();
  await expect(page.getByLabel("E-mail", { exact: true })).toHaveCount(0);
  await page.screenshot({ path: info.outputPath("child-login-320.png") });
  await page
    .getByLabel("Usuário da criança", { exact: true })
    .fill("LIA.TESTE");
  await page
    .getByLabel("Senha da criança", { exact: true })
    .fill("fixture-password-child");
  await page
    .getByRole("button", { name: "Entrar no meu espaço", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Olá, Lia! ☀️", exact: true }),
  ).toBeVisible();
  expect(state.calls[0].body).toEqual({
    action: "login",
    username: "lia.teste",
    password: "fixture-password-child",
  });
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain(
    "fixture-password-child",
  );
  for (const path of [
    "/",
    "/parent-gate",
    "/history",
    "/report?childId=" + noah.id,
    "/auth",
  ]) {
    await page.goto(path);
    await expect(
      page.getByRole("heading", { name: "Olá, Lia! ☀️", exact: true }),
    ).toBeVisible();
    for (const name of [
      "Espaço dos adultos",
      "Trocar perfil",
      "Selecionar Noah",
      "Enviar e ver boletins escolares",
    ])
      await expect(page.getByRole("button", { name, exact: true })).toHaveCount(
        0,
      );
  }
  await page
    .getByRole("button", { name: "Sair do acesso infantil", exact: true })
    .click();
  await expect(page).toHaveURL("http://127.0.0.1:3002/child-login");
  await expect(
    page.getByLabel("Senha da criança", { exact: true }),
  ).toHaveValue("");
});
test("erro de credenciais mantém a tela infantil, limpa senha e não cria sessão", async ({
  page,
}) => {
  const state = await fixture(page);
  state.denied = true;
  await page.goto("/child-login");
  await page
    .getByRole("button", { name: "Entrar no meu espaço", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText("Preencha seu usuário");
  await page
    .getByLabel("Usuário da criança", { exact: true })
    .fill("lia.teste");
  await page
    .getByLabel("Senha da criança", { exact: true })
    .fill("fixture-wrong-password");
  await page
    .getByRole("button", { name: "Entrar no meu espaço", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText(
    "Confira o usuário e a senha",
  );
  await expect(
    page.getByLabel("Senha da criança", { exact: true }),
  ).toHaveValue("");
  expect(
    await page.evaluate(() =>
      localStorage.getItem("sb-child-auth-fixture-auth-token"),
    ),
  ).toBeNull();
});
test("responsável cria, redefine, bloqueia e desconecta acesso sem exibir a senha salva", async ({
  page,
}) => {
  const state = await fixture(page);
  await seed(page, false);
  await page.goto("/");
  await page
    .getByRole("button", { name: "Trocar perfil", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Modo Kids", exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole("button", { name: "Fechar perfis", exact: true })
    .click();
  await page.getByRole("button", { name: "Família", exact: true }).click();
  await page
    .getByLabel("Usuário para a criança", { exact: true })
    .fill("LIA.TESTE");
  await page
    .getByLabel("Criar senha da criança", { exact: true })
    .fill("fixture-password-child");
  await page
    .getByLabel("Confirmar senha da criança", { exact: true })
    .fill("fixture-password-child");
  await page
    .getByRole("button", { name: "Criar acesso da criança", exact: true })
    .click();
  await expect(
    page.getByText("Usuário: lia.teste", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByLabel("Nova senha da criança", { exact: true }),
  ).toHaveValue("");
  await page
    .getByLabel("Nova senha da criança", { exact: true })
    .fill("fixture-new-password");
  await page
    .getByLabel("Confirmar senha da criança", { exact: true })
    .fill("fixture-new-password");
  await page
    .getByRole("button", { name: "Redefinir senha da criança", exact: true })
    .click();
  await expect(
    page.getByText("Acesso atualizado.", { exact: true }),
  ).toBeVisible();
  page.on("dialog", (d) => d.accept());
  await page
    .getByRole("button", { name: "Bloquear acesso", exact: true })
    .click();
  await expect(
    page.getByText("Acesso bloqueado", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Liberar acesso", exact: true })
    .click();
  await expect(page.getByText("Acesso ativo", { exact: true })).toBeVisible();
  await page
    .getByRole("button", { name: "Desconectar aparelhos", exact: true })
    .click();
  await expect
    .poll(() => state.calls.some((c) => c.action === "disconnect"))
    .toBe(true);
  expect(
    state.calls
      .filter((c) => c.action !== "login")
      .every((c) => c.auth?.startsWith("Bearer ")),
  ).toBe(true);
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain(
    "fixture-new-password",
  );
});
test("sessão desconectada perde telas infantis de conta na próxima validação", async ({
  page,
}) => {
  await page.clock.install();
  const state = await fixture(page);
  await seed(page, true);
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Olá, Lia! ☀️", exact: true }),
  ).toBeVisible();
  state.active = false;
  await page.clock.fastForward(31_000);
  await expect(
    page.getByRole("heading", { name: "Acesso encerrado", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Contar como foi meu dia", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Trocar perfil", exact: true }),
  ).toHaveCount(0);
});

test("falha de consulta não apresenta ausência de conta como se estivesse confirmada", async ({
  page,
}) => {
  const state = await fixture(page);
  state.failList = true;
  await seed(page, false);
  await page.goto("/");
  await page.getByRole("button", { name: "Família", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText(
    "Não foi possível consultar o acesso.",
  );
  await expect(
    page.getByRole("button", { name: "Criar acesso da criança", exact: true }),
  ).toHaveCount(0);
  state.failList = false;
  await page
    .getByRole("button", { name: "Consultar acesso", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Criar acesso da criança", exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
});
