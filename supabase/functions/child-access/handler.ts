import {
  normalizeUsername,
  usernamePattern,
  validChildPassword,
  validId,
} from "../_shared/childAccess.ts";
export type ChildAccessConfig = {
  url: string;
  anon: string;
  service: string;
  emailDomain: string;
  rateSalt: string;
  origins: string[];
  schema?: string;
};
class Failure extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
async function digest(value: string) {
  return Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)),
    ),
  )
    .map((v) => v.toString(16).padStart(2, "0"))
    .join("");
}
type Account = {
  id: string;
  child_id: string;
  guardian_id: string;
  username: string;
  auth_email: string;
  auth_user_id: string | null;
  state: string;
  version: number;
};
export function createChildAccessHandler(
  config: ChildAccessConfig,
  call: typeof fetch = fetch,
) {
  return async (request: Request): Promise<Response> => {
    const origin = request.headers.get("origin");
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      Vary: "Origin",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers":
        "authorization, apikey, content-type, x-client-info",
    };
    if (origin && config.origins.includes(origin))
      headers["Access-Control-Allow-Origin"] = origin;
    const reply = (status: number, body: unknown) =>
      new Response(JSON.stringify(body), { status, headers });
    if (origin && !config.origins.includes(origin))
      return reply(403, { error: "Origem não permitida." });
    if (request.method === "OPTIONS")
      return new Response(null, { status: 204, headers });
    if (request.method !== "POST")
      return reply(405, { error: "Método não permitido." });
    if (
      !config.url ||
      !config.anon ||
      !config.service ||
      config.rateSalt.length < 32
    )
      return reply(503, { error: "Acesso infantil ainda não configurado." });
    const fetchJson = async (
      path: string,
      method: string,
      body: unknown,
      key: string,
      bearer = key,
    ) => {
      const result = await call(`${config.url}${path}`, {
        method,
        headers: {
          apikey: key,
          Authorization: `Bearer ${bearer}`,
          "Content-Type": "application/json",
          Prefer: "return=representation",
          ...(path.startsWith("/rest/v1/")
            ? {
                "Accept-Profile": config.schema || "public",
                "Content-Profile": config.schema || "public",
              }
            : {}),
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        signal: AbortSignal.timeout(10_000),
      });
      const text = await result.text();
      let data: any;
      try {
        data = text ? JSON.parse(text) : null;
      } catch {
        throw new Failure(503, "Serviço indisponível. Tente novamente.");
      }
      return { ok: result.ok, status: result.status, data };
    };
    const admin = (path: string, method = "GET", body?: unknown) =>
      fetchJson(path, method, body, config.service);
    const rpc = async (name: string, body: unknown) => {
      const r = await admin(`/rest/v1/rpc/${name}`, "POST", body);
      if (!r.ok)
        throw new Failure(503, "Não foi possível concluir. Tente novamente.");
      return r.data;
    };
    let isLogin = false;
    const started = Date.now();
    try {
      const reader = request.body?.getReader();
      if (!reader) throw new Failure(400, "Pedido inválido.");
      const decoder = new TextDecoder();
      let raw = "",
        size = 0;
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > 6000) {
          await reader.cancel();
          throw new Failure(413, "Pedido muito longo.");
        }
        raw += decoder.decode(value, { stream: true });
      }
      raw += decoder.decode();
      let input: any;
      try {
        input = JSON.parse(raw);
      } catch {
        throw new Failure(400, "Pedido inválido.");
      }
      if (!input || typeof input !== "object")
        throw new Failure(400, "Pedido inválido.");
      isLogin = input.action === "login";
      if (isLogin) {
        const name =
          typeof input.username === "string"
            ? normalizeUsername(input.username)
            : "";
        if (
          !usernamePattern.test(name) ||
          typeof input.password !== "string" ||
          !input.password ||
          input.password.length > 128
        )
          throw new Failure(400, "Confira o usuário e a senha.");
        // IP is only an additional signal. Per-name and global limits cannot be bypassed by spoofing an IP header.
        const ip = (
          request.headers.get("cf-connecting-ip") ||
          request.headers.get("x-forwarded-for")?.split(",")[0] ||
          "unknown"
        ).slice(0, 128);
        const allowed = await rpc("consume_child_login_quota", {
          p_name_hash: await digest(config.rateSalt + ":name:" + name),
          p_ip_hash: await digest(config.rateSalt + ":ip:" + ip),
        });
        if (allowed !== true)
          throw new Failure(429, "Aguarde um pouco antes de tentar novamente.");
        const found = await admin(
          `/rest/v1/child_accounts?username=eq.${encodeURIComponent(name)}&select=*`,
        );
        if (!found.ok) throw new Failure(503, "Serviço indisponível.");
        const account: Account | undefined = found.data?.[0];
        const denied = () =>
          new Failure(401, "Confira o usuário e a senha com seu responsável.");
        if (!account || account.state !== "active" || !account.auth_user_id)
          throw denied();
        const auth = await fetchJson(
          "/auth/v1/token?grant_type=password",
          "POST",
          { email: account.auth_email, password: input.password },
          config.anon,
        );
        if (
          !auth.ok ||
          auth.data?.user?.id !== account.auth_user_id ||
          auth.data?.user?.app_metadata?.powerkids_child !== true
        )
          throw denied();
        const session = auth.data;
        let claims: any;
        try {
          claims = JSON.parse(
            atob(
              session.access_token
                .split(".")[1]
                .replace(/-/g, "+")
                .replace(/_/g, "/"),
            ),
          );
        } catch {
          throw denied();
        }
        if (
          claims.sub !== account.auth_user_id ||
          !validId(claims.session_id) ||
          !session.refresh_token
        )
          throw denied();
        if (
          (await rpc("register_child_session", {
            p_account: account.id,
            p_session: claims.session_id,
            p_version: account.version,
          })) !== true
        )
          throw denied();
        return reply(200, {
          session: {
            access_token: session.access_token,
            refresh_token: session.refresh_token,
          },
        });
      }
      if (
        !["list", "create", "reset", "block", "enable", "disconnect"].includes(
          input.action,
        ) ||
        !validId(input.childId)
      )
        throw new Failure(400, "Operação inválida.");
      const bearer = request.headers
        .get("authorization")
        ?.replace(/^Bearer /, "");
      if (!bearer || bearer.length > 8192)
        throw new Failure(401, "Entre na conta do responsável.");
      const auth = await fetchJson(
        "/auth/v1/user",
        "GET",
        undefined,
        config.anon,
        bearer,
      );
      const parentUser = auth.data?.user || auth.data;
      if (!auth.ok || !validId(parentUser?.id) || parentUser.is_anonymous)
        throw new Failure(401, "Entre na conta do responsável.");
      const parent = parentUser.id;
      const profile = await fetchJson(
        `/rest/v1/profiles?id=eq.${parent}&select=role`,
        "GET",
        undefined,
        config.anon,
        bearer,
      );
      const own = await fetchJson(
        `/rest/v1/children?id=eq.${input.childId}&select=id,guardian_id,name`,
        "GET",
        undefined,
        config.anon,
        bearer,
      );
      if (
        !profile.ok ||
        profile.data?.[0]?.role !== "parent" ||
        !own.ok ||
        own.data?.[0]?.guardian_id !== parent
      )
        throw new Failure(
          403,
          "Somente o responsável pode gerenciar este acesso.",
        );
      if (input.action === "list") {
        const info = await fetchJson(
          "/rest/v1/rpc/child_access_info",
          "POST",
          { p_child: input.childId },
          config.anon,
          bearer,
        );
        if (!info.ok)
          throw new Failure(503, "Não foi possível consultar o acesso.");
        return reply(200, { account: info.data });
      }
      if (
        ["create", "reset"].includes(input.action) &&
        !validChildPassword(input.password)
      )
        throw new Failure(400, "Use uma senha de 8 a 128 caracteres.");
      if (input.action === "create") {
        const username =
          typeof input.username === "string"
            ? normalizeUsername(input.username)
            : "";
        if (!usernamePattern.test(username))
          throw new Failure(
            400,
            "Use 3 a 24 letras minúsculas, números, ponto ou sublinhado.",
          );
        if (
          !/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(
            config.emailDomain,
          )
        )
          throw new Failure(503, "Acesso infantil ainda não configurado.");
        const id = crypto.randomUUID();
        const created = await admin("/rest/v1/child_accounts", "POST", {
          id,
          child_id: input.childId,
          guardian_id: parent,
          username,
          auth_email: `child-${id}@${config.emailDomain}`,
          state: "pending",
        });
        if (!created.ok)
          throw new Failure(
            created.status === 409 ? 409 : 503,
            "Não foi possível criar. Confira se a criança já tem acesso ou escolha outro usuário.",
          );
        let childAuth: string | undefined;
        try {
          const result = await admin("/auth/v1/admin/users", "POST", {
            email: `child-${id}@${config.emailDomain}`,
            password: input.password,
            email_confirm: true,
            app_metadata: { powerkids_child: true },
            user_metadata: { name: own.data[0].name },
          });
          childAuth = result.data?.user?.id || result.data?.id;
          if (
            !result.ok ||
            !validId(childAuth) ||
            (await rpc("activate_child_account", {
              p_account: id,
              p_auth_user: childAuth,
            })) !== true
          )
            throw new Failure(
              503,
              "Não foi possível criar o acesso. Tente novamente.",
            );
        } catch (error) {
          if (childAuth)
            await admin(`/auth/v1/admin/users/${childAuth}`, "DELETE").catch(
              () => {},
            );
          await admin(
            `/rest/v1/child_accounts?id=eq.${id}&state=eq.pending`,
            "DELETE",
          ).catch(() => {});
          throw error;
        }
      } else {
        const result = await rpc("change_child_access", {
          p_guardian: parent,
          p_child: input.childId,
          p_action: input.action,
        });
        if (input.action === "reset") {
          if (!validId(result?.auth_user_id))
            throw new Failure(503, "Acesso indisponível.");
          if (
            !/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(
              config.emailDomain,
            )
          )
            throw new Failure(503, "Acesso infantil ainda não configurado.");
          const email = `child-${crypto.randomUUID()}@${config.emailDomain}`;
          const created = await admin("/auth/v1/admin/users", "POST", {
            email,
            password: input.password,
            email_confirm: true,
            app_metadata: { powerkids_child: true },
            user_metadata: { name: own.data[0].name },
          });
          const createdId = created.data?.user?.id || created.data?.id;
          if (!created.ok || !validId(createdId))
            throw new Failure(
              503,
              "A redefinição não foi concluída. O acesso permanece bloqueado; tente novamente.",
            );
          const newId = createdId;
          try {
            await rpc("change_child_access", {
              p_guardian: parent,
              p_child: input.childId,
              p_action: "finish_reset",
              p_version: result.version,
              p_target: result.previous === "active" ? "active" : "blocked",
              p_auth_user: newId,
              p_email: email,
            });
          } catch (error) {
            // Do not delete an identity if a timed-out finalization may already have bound it.
            const check = await admin(
              `/rest/v1/child_accounts?child_id=eq.${input.childId}&select=auth_user_id`,
            ).catch(() => null);
            if (check?.ok && check.data?.[0]?.auth_user_id !== newId)
              await admin(`/auth/v1/admin/users/${newId}`, "DELETE").catch(
                () => {},
              );
            throw error;
          }
          await admin(
            `/auth/v1/admin/users/${result.auth_user_id}`,
            "DELETE",
          ).catch(() => {});
        }
      }
      return reply(200, { ok: true });
    } catch (error) {
      if (isLogin && error instanceof Failure && error.status === 401)
        await new Promise((r) =>
          setTimeout(r, Math.max(0, 500 - (Date.now() - started))),
        );
      return reply(error instanceof Failure ? error.status : 503, {
        error:
          error instanceof Failure
            ? error.message
            : "Não foi possível conectar. Tente novamente.",
      });
    }
  };
}
