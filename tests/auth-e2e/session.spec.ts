import { test, expect, Page } from "@playwright/test";

// Contract fixtures are intercepted in the browser; no real service or account.
const user = {
  id: "00000000-0000-4000-8000-000000000001",
  aud: "authenticated",
  role: "authenticated",
  email: "adult@example.test",
  email_confirmed_at: "2026-01-01T00:00:00Z",
  app_metadata: { provider: "email", providers: ["email"] },
  user_metadata: { name: "Responsável de teste" },
  created_at: "2026-01-01T00:00:00Z",
};
function session() {
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const encode = (value: unknown) =>
    Buffer.from(JSON.stringify(value)).toString("base64url");
  return {
    access_token: `${encode({ alg: "HS256", typ: "JWT" })}.${encode({ sub: user.id, aud: user.aud, role: user.role, exp })}.fixture`,
    refresh_token: "test-refresh-token",
    token_type: "bearer",
    expires_in: 3600,
    expires_at: exp,
    user,
  };
}
async function api(page: Page, failLogin = false, denyUser = false) {
  const calls: { path: string; body: any; url: string }[] = [];
  await page.route("https://auth-fixture.invalid/**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const body = request.postDataJSON();
    calls.push({ path: url.pathname, body, url: url.href });
    let data: unknown = [];
    let status = 200;
    if (url.pathname === "/auth/v1/token") {
      data = failLogin
        ? { code: "invalid_credentials", msg: "Invalid login credentials" }
        : session();
      status = failLogin ? 400 : 200;
    } else if (url.pathname === "/auth/v1/user") {
      data = denyUser ? { code: "bad_jwt", msg: "Invalid token" } : user;
      status = denyUser ? 401 : 200;
    } else if (url.pathname === "/auth/v1/signup")
      data = { user, session: null };
    else if (url.pathname === "/auth/v1/recover") data = {};
    else if (url.pathname === "/rest/v1/profiles")
      data = {
        id: user.id,
        role: "parent",
        name: "Responsável de teste",
        institution_id: null,
      };
    await route.fulfill({
      status,
      contentType: "application/json",
      body: JSON.stringify(data),
      headers: {
        "access-control-allow-origin": "*",
        "access-control-expose-headers": "x-supabase-api-version",
        "x-supabase-api-version": "2024-01-01",
      },
    });
  });
  return calls;
}
async function email(page: Page) {
  await page.goto("/auth");
  await page
    .getByRole("button", { name: "Continuar com e-mail", exact: true })
    .click();
  await page.getByLabel("E-mail", { exact: true }).fill(user.email);
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
}
test("login carrega perfil autorizado, mantém sessão do SDK e grava somente o método na preferência", async ({
  page,
}) => {
  const calls = await api(page);
  await email(page);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("Informe sua senha.");
  await page
    .getByLabel("Senha", { exact: true })
    .fill("password-for-contract-test");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page).toHaveURL("http://127.0.0.1:3001/");
  await expect(
    page.getByRole("button", { name: "Minha conta", exact: true }),
  ).toBeVisible();
  expect(calls.some((c) => c.path === "/auth/v1/user")).toBe(true);
  expect(calls.some((c) => c.path === "/rest/v1/profiles")).toBe(true);
  expect(
    await page.evaluate(() =>
      localStorage.getItem("powerkids.auth.last-method.v1"),
    ),
  ).toBe("email");
  // SDK session persistence already existed; the new preference never stores a password.
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain(
    "password-for-contract-test",
  );
});
test("credenciais rejeitadas mostram erro e não registram último acesso", async ({
  page,
}) => {
  await api(page, true);
  await email(page);
  await page.getByLabel("Senha", { exact: true }).fill("invalid-test-password");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText(
    "E-mail ou senha incorretos.",
  );
  expect(
    await page.evaluate(() =>
      localStorage.getItem("powerkids.auth.last-method.v1"),
    ),
  ).toBeNull();
});
test("cadastro aguarda confirmação, sem escolher função; recuperação envia o destino correto", async ({
  page,
}) => {
  const calls = await api(page);
  await email(page);
  await page
    .getByRole("button", { name: "Criar conta com este e-mail", exact: true })
    .click();
  await page
    .getByLabel("Seu nome", { exact: true })
    .fill("Responsável de teste");
  await page
    .getByLabel("Senha", { exact: true })
    .fill("password-for-contract-test");
  await page
    .getByLabel("Confirmar senha", { exact: true })
    .fill("password-for-contract-test");
  await page.getByRole("button", { name: "Criar conta", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("Confira seu e-mail");
  const signup = calls.find((c) => c.path === "/auth/v1/signup")!;
  expect(signup.body.data).toEqual({ name: "Responsável de teste" });
  expect(
    await page.evaluate(() =>
      localStorage.getItem("powerkids.auth.last-method.v1"),
    ),
  ).toBeNull();
  await page
    .getByRole("button", { name: "Já tenho conta", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Sua senha", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Esqueci minha senha", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Enviar recuperação", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText("Se houver uma conta");
  const recovery = calls.find((c) => c.path === "/auth/v1/recover")!;
  expect(new URL(recovery.url).searchParams.get("redirect_to")).toBe(
    "http://127.0.0.1:3001/reset-password",
  );
});
test("sessão persistida é verificada pelo servidor antes de redirecionar", async ({
  page,
}) => {
  const calls = await api(page);
  await page.addInitScript((value) => {
    localStorage.setItem("sb-auth-fixture-auth-token", JSON.stringify(value));
  }, session());
  await page.goto("/auth");
  await expect(page).toHaveURL("http://127.0.0.1:3001/");
  await expect(
    page.getByRole("button", { name: "Minha conta", exact: true }),
  ).toBeVisible();
  expect(calls.some((c) => c.path === "/auth/v1/user")).toBe(true);
  expect(calls.some((c) => c.path === "/rest/v1/profiles")).toBe(true);
});

test("sessão local rejeitada pelo servidor não abre uma conta", async ({
  page,
}) => {
  const calls = await api(page, false, true);
  await page.addInitScript((value) => {
    localStorage.setItem("sb-auth-fixture-auth-token", JSON.stringify(value));
  }, session());
  await page.goto("/auth");
  await expect(page.getByRole("alert")).toContainText(
    "Não foi possível restaurar sua conta.",
  );
  await expect(page).toHaveURL("http://127.0.0.1:3001/auth");
  expect(calls.some((c) => c.path === "/rest/v1/profiles")).toBe(false);
});

for (const outcome of ["ready", "upload-error", "finish-error"] as const) {
  test(`SDK de boletim escolar: ${outcome} com resposta de contrato`, async ({
    page,
  }) => {
    await api(page);
    const child = {
      id: "00000000-0000-4000-8000-000000000002",
      name: "Criança de teste",
      age: 7,
      avatar: "🌻",
    };
    const binary = Buffer.from("%PDF-1.4\nContract fixture only\n%%EOF");
    const records: Record<string, unknown>[] = [];
    let uploaded: Buffer | null = null;
    let signedFor = 0;
    await page.route(
      "https://auth-fixture.invalid/rest/v1/children*",
      (route) =>
        route.fulfill({
          contentType: "application/json",
          body: JSON.stringify([child]),
        }),
    );
    await page.route(
      "https://auth-fixture.invalid/rest/v1/school_reports*",
      async (route) => {
        const method = route.request().method();
        let body: unknown = records;
        let status = 200;
        if (method === "POST") {
          const input = route.request().postDataJSON();
          expect(input.guardian_id).toBe(user.id);
          expect(input.child_id).toBe(child.id);
          const id = "00000000-0000-4000-8000-000000000003";
          const row = {
            ...input,
            id,
            object_path: `${user.id}/${child.id}/${id}.pdf`,
            status: "pending",
            created_at: new Date().toISOString(),
          };
          records.push(row);
          body = row;
        } else if (method === "PATCH") {
          if (outcome === "finish-error") {
            status = 500;
            body = { message: "fixture finalization failure" };
          } else {
            records[0].status = "ready";
            body = { id: records[0].id };
          }
        } else if (method === "DELETE") {
          records.length = 0;
          body = [];
        }
        await route.fulfill({
          status,
          contentType: "application/json",
          body: JSON.stringify(body),
        });
      },
    );
    await page.route(
      "https://auth-fixture.invalid/storage/v1/**",
      async (route) => {
        const request = route.request();
        const url = new URL(request.url());
        if (
          request.method() === "POST" &&
          url.pathname.includes("/object/sign/")
        ) {
          signedFor = request.postDataJSON().expiresIn;
          await route.fulfill({
            contentType: "application/json",
            body: JSON.stringify({
              signedURL:
                url.pathname.replace("/storage/v1", "") + "?token=fixture-only",
            }),
          });
        } else if (request.method() === "POST") {
          uploaded = request.postDataBuffer();
          await route.fulfill({
            status: outcome === "upload-error" ? 400 : 200,
            contentType: "application/json",
            body: JSON.stringify(
              outcome === "upload-error"
                ? {
                    message: "fixture upload failure",
                    error: "Bad Request",
                    statusCode: "400",
                  }
                : { Key: "school-reports/fixture" },
            ),
          });
        } else if (request.method() === "GET")
          await route.fulfill({ contentType: "application/pdf", body: binary });
        else
          await route.fulfill({ contentType: "application/json", body: "[]" });
      },
    );
    await page.addInitScript(
      (value) =>
        localStorage.setItem(
          "sb-auth-fixture-auth-token",
          JSON.stringify(value),
        ),
      session(),
    );
    await page.goto("/auth");
    await expect(
      page.getByRole("button", { name: "Minha conta", exact: true }),
    ).toBeVisible();
    await page
      .getByRole("button", {
        name: "Enviar e ver boletins escolares",
        exact: true,
      })
      .click();
    await page
      .getByLabel("Período escolar", { exact: true })
      .fill("Contrato escolar");
    const chooser = page.waitForEvent("filechooser");
    await page
      .getByRole("button", { name: "Selecionar PDF ou foto", exact: true })
      .click();
    await (
      await chooser
    ).setFiles({
      name: "original.pdf",
      mimeType: "application/pdf",
      buffer: binary,
    });
    await page
      .getByRole("button", { name: "Enviar boletim", exact: true })
      .click();
    if (outcome === "ready") {
      await expect(
        page.getByText("Boletim enviado para os professores autorizados.", {
          exact: true,
        }),
      ).toBeVisible();
      expect(records[0].status).toBe("ready");
      const [download] = await Promise.all([
        page.waitForEvent("download"),
        page
          .getByRole("button", {
            name: "Baixar boletim Contrato escolar",
            exact: true,
          })
          .click(),
      ]);
      expect(download.suggestedFilename()).toBe("original.pdf");
      expect(signedFor).toBe(60);
    } else if (outcome === "upload-error") {
      await expect(page.getByRole("alert")).toContainText(
        "Não foi possível acessar os boletins.",
      );
      await expect(
        page.getByText("Nenhum boletim escolar enviado para esta criança.", {
          exact: true,
        }),
      ).toBeVisible();
      expect(records).toHaveLength(0);
    } else {
      await expect(
        page.getByText(
          "Envio pendente. Remova este registro e tente enviar o arquivo novamente.",
          { exact: true },
        ),
      ).toBeVisible();
      await expect(
        page.getByRole("button", {
          name: "Ver boletim Contrato escolar",
          exact: true,
        }),
      ).toBeDisabled();
      expect(records[0].status).toBe("pending");
    }
    expect(uploaded).toEqual(binary);
  });
}
