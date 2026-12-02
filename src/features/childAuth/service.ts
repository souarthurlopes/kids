import { supabase } from "../../services/supabase";
import type { ChildAccessInfo } from "../../../supabase/functions/_shared/childAccess";
export {
  normalizeUsername,
  usernamePattern,
  validChildPassword,
} from "../../../supabase/functions/_shared/childAccess";
export type { ChildAccessInfo };
export const childAuthConfigured =
  !!supabase && process.env.EXPO_PUBLIC_CHILD_LOGIN_ENABLED === "true";
export async function childAccess(
  action: string,
  fields: Record<string, unknown> = {},
) {
  if (!childAuthConfigured || !supabase)
    throw Error("O acesso infantil ainda não está disponível neste ambiente.");
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (action !== "login" && !session)
    throw Error("Entre na conta do responsável.");
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 20_000);
  let response: Response;
  try {
    response = await fetch(
      `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/child-access`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!,
          ...(session
            ? { Authorization: `Bearer ${session.access_token}` }
            : {}),
        },
        body: JSON.stringify({ action, ...fields }),
        signal: abort.signal,
      },
    );
  } catch {
    throw Error(
      "Não foi possível conectar. Confira a internet e tente novamente.",
    );
  } finally {
    clearTimeout(timer);
  }
  const data = await response.json().catch(() => {
    throw Error("Serviço indisponível. Tente novamente.");
  });
  if (!response.ok)
    throw Error(
      typeof data?.error === "string"
        ? data.error
        : "Não foi possível concluir. Tente novamente.",
    );
  return data;
}
export async function loginChild(username: string, password: string) {
  if (!supabase) throw Error("Acesso infantil indisponível.");
  const data = await childAccess("login", { username, password });
  if (
    typeof data?.session?.access_token !== "string" ||
    typeof data?.session?.refresh_token !== "string"
  )
    throw Error("Não foi possível receber o acesso.");
  const { error } = await supabase.auth.setSession(data.session);
  if (error) throw Error("Não foi possível confirmar o acesso.");
}
