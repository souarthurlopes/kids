import { test } from "node:test";
import assert from "node:assert/strict";
import {
  EmailAuthClient,
  submitEmailAuth,
  validateEmailFields,
  authErrorMessage,
  legalHttpsUrl,
  isAuthMethod,
} from "../src/features/auth/authModel";
test("e-mail, nome, confirmação e força de senha são validados sem bloquear senhas antigas no login", () => {
  assert.ok(validateEmailFields("reset", { email: "invalido" }).email);
  assert.deepEqual(
    validateEmailFields("signin", {
      email: "a@example.test",
      password: "antiga",
    }),
    {},
  );
  const errors = validateEmailFields("signup", {
    email: "a@example.test",
    name: "A",
    password: "curta",
    confirmation: "outra",
  });
  assert.ok(errors.name && errors.password && errors.confirmation);
});
test("cadastro e recuperação não autenticam uma conta sem sessão", async () => {
  let registered: any;
  let recovered: any;
  const client: EmailAuthClient = {
    auth: {
      signInWithPassword: async () => ({
        data: { session: { fixture: true } },
        error: null,
      }),
      signUp: async (body) => {
        registered = body;
        return { data: { session: null }, error: null };
      },
      resetPasswordForEmail: async (email, options) => {
        recovered = { email, ...options };
        return { error: null };
      },
    },
  };
  const signup = await submitEmailAuth(
    client,
    "signup",
    {
      name: " Responsável ",
      email: " PESSOA@example.test ",
      password: "senha-de-teste",
      confirmation: "senha-de-teste",
    },
    "https://app.example.test/reset-password",
  );
  assert.equal(signup.authenticated, false);
  assert.equal(registered.email, "pessoa@example.test");
  assert.deepEqual(registered.options.data, { name: "Responsável" });
  const reset = await submitEmailAuth(
    client,
    "reset",
    { email: "pessoa@example.test" },
    "https://app.example.test/reset-password",
  );
  assert.equal(reset.authenticated, false);
  assert.equal(recovered.redirectTo, "https://app.example.test/reset-password");
});
test("apenas uma sessão retornada autoriza a etapa de carregar a conta; serviço ausente não é simulado", async () => {
  await assert.rejects(
    submitEmailAuth(
      null,
      "signin",
      { email: "a@example.test", password: "teste" },
      "",
    ),
    /não está habilitado/,
  );
  const client: EmailAuthClient = {
    auth: {
      signInWithPassword: async () => ({
        data: { session: { fixture: true } },
        error: null,
      }),
      signUp: async () => ({ data: { session: null }, error: null }),
      resetPasswordForEmail: async () => ({ error: null }),
    },
  };
  assert.equal(
    (
      await submitEmailAuth(
        client,
        "signin",
        { email: "a@example.test", password: "teste" },
        "",
      )
    ).authenticated,
    true,
  );
  client.auth.signInWithPassword = async () => ({
    data: { session: null },
    error: null,
  });
  await assert.rejects(
    submitEmailAuth(
      client,
      "signin",
      { email: "a@example.test", password: "teste" },
      "",
    ),
    /Sessão/,
  );
});
test("erros não expõem detalhes técnicos, método local é limitado e links legais exigem HTTPS", () => {
  assert.equal(
    authErrorMessage({ code: "invalid_credentials" }),
    "E-mail ou senha incorretos.",
  );
  assert.equal(
    authErrorMessage({ message: "SQL ou segredo interno" }),
    "Não foi possível concluir o acesso. Tente novamente.",
  );
  assert.ok(isAuthMethod("email"));
  assert.equal(isAuthMethod("senha-secreta"), false);
  assert.equal(legalHttpsUrl("javascript:alert(1)"), undefined);
  assert.equal(legalHttpsUrl("https://user:password@example.test"), undefined);
  assert.equal(
    legalHttpsUrl("https://example.test/privacy"),
    "https://example.test/privacy",
  );
});
