export type AuthMethod = "email" | "apple" | "google";
export type EmailMode = "signin" | "signup" | "reset";
export type EmailFields = {
  email: string;
  password?: string;
  name?: string;
  confirmation?: string;
};
export type FieldErrors = Partial<Record<keyof EmailFields, string>>;
export const lastMethodKey = "powerkids.auth.last-method.v1";
export function validateEmailFields(
  mode: EmailMode,
  fields: EmailFields,
): FieldErrors {
  const errors: FieldErrors = {};
  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email.trim()) ||
    fields.email.trim().length > 254
  )
    errors.email = "Informe um e-mail válido.";
  if (mode !== "reset" && !fields.password)
    errors.password = "Informe sua senha.";
  if (mode === "signup") {
    if (
      !fields.name?.trim() ||
      fields.name.trim().length < 2 ||
      fields.name.trim().length > 80
    )
      errors.name = "Informe seu nome (2 a 80 caracteres).";
    if ((fields.password?.length || 0) < 8)
      errors.password = "Use pelo menos 8 caracteres.";
    if (fields.password !== fields.confirmation)
      errors.confirmation = "As senhas precisam ser iguais.";
  }
  return errors;
}
export function authErrorMessage(error: unknown) {
  const code = (error as { code?: string })?.code;
  if (code === "invalid_credentials" || code === "invalid_login_credentials")
    return "E-mail ou senha incorretos.";
  if (code === "email_not_confirmed")
    return "Confirme seu e-mail antes de entrar.";
  if (code?.includes("rate_limit") || code === "over_request_rate_limit")
    return "Aguarde um momento antes de tentar novamente.";
  if (error instanceof TypeError)
    return "Não foi possível conectar. Confira sua internet.";
  return "Não foi possível concluir o acesso. Tente novamente.";
}
type AuthResult = {
  data?: { session?: unknown };
  error: { message?: string; code?: string } | null;
};
export type EmailAuthClient = {
  auth: {
    signInWithPassword: (fields: {
      email: string;
      password: string;
    }) => Promise<AuthResult>;
    signUp: (fields: {
      email: string;
      password: string;
      options: { data: { name: string }; emailRedirectTo?: string };
    }) => Promise<AuthResult>;
    resetPasswordForEmail: (
      email: string,
      options: { redirectTo: string },
    ) => Promise<{ error: AuthResult["error"] }>;
  };
};
export async function submitEmailAuth(
  client: EmailAuthClient | null,
  mode: EmailMode,
  fields: EmailFields,
  redirectTo: string,
  confirmationRedirectTo?: string,
) {
  const errors = validateEmailFields(mode, fields);
  if (Object.keys(errors).length) throw Error(Object.values(errors)[0]);
  if (!client)
    throw Error("O acesso por conta ainda não está habilitado neste ambiente.");
  const email = fields.email.trim().toLowerCase();
  if (mode === "reset") {
    const result = await client.auth.resetPasswordForEmail(email, {
      redirectTo,
    });
    if (result.error) throw result.error;
    return {
      authenticated: false,
      message:
        "Se houver uma conta para este e-mail, você receberá as instruções de recuperação.",
    };
  }
  const result =
    mode === "signup"
      ? await client.auth.signUp({
          email,
          password: fields.password!,
          options: {
            data: { name: fields.name!.trim() },
            ...(confirmationRedirectTo
              ? { emailRedirectTo: confirmationRedirectTo }
              : {}),
          },
        })
      : await client.auth.signInWithPassword({
          email,
          password: fields.password!,
        });
  if (result.error) throw result.error;
  if (mode === "signin" && !result.data?.session)
    throw Error("Sessão não recebida.");
  return {
    authenticated: !!result.data?.session,
    message:
      mode === "signup"
        ? "Confira seu e-mail para continuar. Se já tiver uma conta, use a opção de entrar."
        : "",
  };
}
export function legalHttpsUrl(value: string | undefined) {
  try {
    const url = new URL(value || "");
    return url.protocol === "https:" && !url.username && !url.password
      ? url.href
      : undefined;
  } catch {
    return undefined;
  }
}
export function isAuthMethod(value: unknown): value is AuthMethod {
  return value === "email" || value === "apple" || value === "google";
}
