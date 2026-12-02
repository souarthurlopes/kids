import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createChildAccessHandler,
  ChildAccessConfig,
} from "../supabase/functions/child-access/handler";
const parent = "10000000-0000-4000-8000-000000000001",
  child = "20000000-0000-4000-8000-000000000001",
  accountId = "30000000-0000-4000-8000-000000000001",
  authId = "40000000-0000-4000-8000-000000000001",
  sessionId = "50000000-0000-4000-8000-000000000001",
  replacement = "40000000-0000-4000-8000-000000000002";
const config: ChildAccessConfig = {
  url: "https://auth.test",
  anon: "test-anon",
  service: "test-service",
  emailDomain: "accounts.example.test",
  rateSalt: "synthetic-fixture-only-32-characters",
  origins: ["https://app.test"],
};
const row = {
  id: accountId,
  child_id: child,
  guardian_id: parent,
  username: "lia.teste",
  auth_email: "opaque@accounts.example.test",
  auth_user_id: authId,
  state: "active",
  version: 2,
};
const jwt = (sub = authId) =>
  `fixture.${btoa(JSON.stringify({ sub, session_id: sessionId }))}.fixture`;
const req = (body: unknown, auth = true) =>
  new Request("https://auth.test/functions/v1/child-access", {
    method: "POST",
    headers: {
      Origin: "https://app.test",
      "Content-Type": "application/json",
      ...(auth ? { Authorization: "Bearer parent-fixture" } : {}),
    },
    body: JSON.stringify(body),
  });
function fixture(
  overrides: {
    account?: any;
    registration?: boolean;
    quota?: boolean;
    role?: string;
    guardian?: string;
    loginDenied?: boolean;
    sub?: string;
    activate?: boolean;
    resetFails?: boolean;
  } = {},
) {
  const calls: { url: string; method: string; body: any; headers: Headers }[] =
    [];
  const call: typeof fetch = async (url, init) => {
    const path = new URL(String(url)).pathname;
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;
    calls.push({
      url: String(url),
      method: init?.method || "GET",
      body,
      headers: new Headers(init?.headers),
    });
    if (path === "/auth/v1/user") return Response.json({ id: parent });
    if (path === "/rest/v1/profiles")
      return Response.json([{ role: overrides.role || "parent" }]);
    if (path === "/rest/v1/children")
      return Response.json([
        { id: child, guardian_id: overrides.guardian || parent, name: "Lia" },
      ]);
    if (path === "/rest/v1/child_accounts")
      return init?.method === "POST"
        ? Response.json([{ ...row, ...body }], { status: 201 })
        : init?.method === "DELETE"
          ? new Response(null, { status: 204 })
          : Response.json(
              overrides.account === null ? [] : [overrides.account || row],
            );
    if (path.endsWith("/consume_child_login_quota"))
      return Response.json(overrides.quota !== false);
    if (path.endsWith("/register_child_session"))
      return Response.json(overrides.registration !== false);
    if (path.endsWith("/activate_child_account"))
      return Response.json(overrides.activate !== false);
    if (path.endsWith("/child_access_info"))
      return Response.json({
        username: "lia.teste",
        state: "active",
        created_at: "2026-01-01",
      });
    if (path.endsWith("/change_child_access")) {
      if (body.p_action === "finish_reset" && overrides.resetFails)
        return Response.json({ message: "fixture conflict" }, { status: 409 });
      return Response.json({
        auth_user_id: authId,
        version: 3,
        previous: "active",
        state: "resetting",
      });
    }
    if (path === "/auth/v1/token")
      return overrides.loginDenied
        ? Response.json({ error: "fixture invalid password" }, { status: 400 })
        : Response.json({
            access_token: jwt(overrides.sub),
            refresh_token: "fixture-refresh",
            user: { id: authId, app_metadata: { powerkids_child: true } },
          });
    if (path === "/auth/v1/admin/users" && init?.method === "POST")
      return Response.json({ id: replacement });
    if (path.startsWith("/auth/v1/admin/users/") && init?.method === "DELETE")
      return new Response(null, { status: 204 });
    throw Error("Unexpected fixture request " + String(url));
  };
  return { calls, handler: createChildAccessHandler(config, call), call };
}
test("child API: sem configuração, autenticação ou vínculo não administra credenciais", async () => {
  const f = fixture();
  assert.equal(
    (
      await createChildAccessHandler(
        { ...config, service: "" },
        f.call,
      )(
        req({
          action: "login",
          username: "lia.teste",
          password: "password-fixture",
        }),
      )
    ).status,
    503,
  );
  assert.equal(
    (await f.handler(req({ action: "block", childId: child }, false))).status,
    401,
  );
  const foreign = fixture({ guardian: "10000000-0000-4000-8000-000000000099" });
  assert.equal(
    (
      await foreign.handler(
        req({ action: "reset", childId: child, password: "password-fixture" }),
      )
    ).status,
    403,
  );
  const kid = fixture({ role: "child" });
  assert.equal(
    (await kid.handler(req({ action: "block", childId: child }))).status,
    403,
  );
  assert.ok(!kid.calls.some((c) => c.url.includes("/admin/")));
});
test("child API: login desconhecido, bloqueado e senha errada usam a mesma resposta; cota bloqueia Auth", async () => {
  const messages = [];
  for (const settings of [
    { account: null },
    { account: { ...row, state: "blocked" } },
    { loginDenied: true },
  ]) {
    const f = fixture(settings);
    const r = await f.handler(
      req(
        { action: "login", username: "LIA.TESTE", password: "wrong-fixture" },
        false,
      ),
    );
    assert.equal(r.status, 401);
    messages.push(await r.text());
  }
  assert.equal(new Set(messages).size, 1);
  const f = fixture({ quota: false });
  assert.equal(
    (
      await f.handler(
        req(
          {
            action: "login",
            username: "lia.teste",
            password: "password-fixture",
          },
          false,
        ),
      )
    ).status,
    429,
  );
  assert.ok(!f.calls.some((c) => c.url.includes("/auth/")));
});
test("child API: login só retorna tokens autorizados e não inclui cadastro administrativo ou senha", async () => {
  const f = fixture();
  const r = await f.handler(
    req(
      {
        action: "login",
        username: " LIA.TESTE ",
        password: "password-fixture",
      },
      false,
    ),
  );
  assert.equal(r.status, 200);
  assert.equal(r.headers.get("cache-control"), "no-store");
  const body = await r.text();
  assert.ok(!body.includes(row.auth_email));
  assert.ok(!body.includes("password-fixture"));
  assert.ok(
    f.calls.some(
      (c) =>
        c.url.endsWith("/register_child_session") && c.body.p_version === 2,
    ),
  );
  const stale = fixture({ registration: false });
  assert.equal(
    (
      await stale.handler(
        req(
          {
            action: "login",
            username: "lia.teste",
            password: "password-fixture",
          },
          false,
        ),
      )
    ).status,
    401,
  );
  const wrongIdentity = fixture({ sub: parent });
  assert.equal(
    (
      await wrongIdentity.handler(
        req(
          {
            action: "login",
            username: "lia.teste",
            password: "password-fixture",
          },
          false,
        ),
      )
    ).status,
    401,
  );
});
test("child API: cria Auth com metadados confiáveis, nunca salva senha em tabelas e desfaz provisionamento incompleto", async () => {
  const f = fixture();
  assert.equal(
    (
      await f.handler(
        req({
          action: "create",
          childId: child,
          username: "LIA.TESTE",
          password: "password-fixture",
        }),
      )
    ).status,
    200,
  );
  const created = f.calls.find((c) => c.url.endsWith("/auth/v1/admin/users"))!;
  assert.deepEqual(created.body.app_metadata, { powerkids_child: true });
  assert.equal(created.body.email_confirm, true);
  assert.ok(created.body.email.endsWith("@" + config.emailDomain));
  assert.ok(
    f.calls
      .filter((c) => c.url.includes("/rest/"))
      .every(
        (c) => !JSON.stringify(c.body ?? null).includes("password-fixture"),
      ),
  );
  const failure = fixture({ activate: false });
  assert.equal(
    (
      await failure.handler(
        req({
          action: "create",
          childId: child,
          username: "lia.teste",
          password: "password-fixture",
        }),
      )
    ).status,
    503,
  );
  assert.ok(
    failure.calls.some(
      (c) =>
        c.url.endsWith("/auth/v1/admin/users/" + replacement) &&
        c.method === "DELETE",
    ),
  );
});
test("child API: redefinição usa nova identidade, CAS para ativar e só depois exclui a anterior", async () => {
  const f = fixture();
  assert.equal(
    (
      await f.handler(
        req({
          action: "reset",
          childId: child,
          password: "new-password-fixture",
        }),
      )
    ).status,
    200,
  );
  const finish = f.calls.findIndex((c) => c.body?.p_action === "finish_reset");
  assert.ok(finish > 0);
  assert.equal(f.calls[finish].body.p_auth_user, replacement);
  assert.equal(f.calls[finish].body.p_version, 3);
  assert.ok(
    f.calls.findIndex(
      (c) => c.url.endsWith("/admin/users/" + authId) && c.method === "DELETE",
    ) > finish,
  );
  assert.ok(!f.calls.some((c) => c.method === "PUT"));
});
