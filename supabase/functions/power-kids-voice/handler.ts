export type VoiceServerConfig = {
  supabaseUrl: string;
  anonKey: string;
  serviceKey: string;
  elevenKey: string;
  caaVoice: string;
  bibleVoice: string;
  allowedOrigins: string[];
  schema?: string;
};
const MAX_TEXT = 1800;
const MAX_AUDIO = 1_500_000;
const UUID = /^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i;

/** All provider secrets and voice/model selection remain on the server. */
export function createVoiceHandler(
  config: VoiceServerConfig,
  requestFetch: typeof fetch = fetch,
) {
  return async (request: Request): Promise<Response> => {
    const origin = request.headers.get("origin");
    const permitted = !origin || config.allowedOrigins.includes(origin);
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      Vary: "Origin",
      "Access-Control-Allow-Headers":
        "authorization, apikey, content-type, x-client-info",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
    };
    if (origin && permitted) headers["Access-Control-Allow-Origin"] = origin;
    const reply = (status: number, error: string) =>
      new Response(JSON.stringify({ error }), { status, headers });
    if (!permitted) return reply(403, "Origem não permitida.");
    if (request.method === "OPTIONS")
      return new Response(null, { status: 204, headers });
    if (request.method !== "POST") return reply(405, "Método não permitido.");
    if (
      !config.supabaseUrl ||
      !config.anonKey ||
      !config.serviceKey ||
      !config.elevenKey ||
      !config.caaVoice ||
      !config.bibleVoice
    )
      return reply(503, "Voz online não configurada.");
    const token = request.headers.get("authorization");
    if (!token?.startsWith("Bearer ") || token.length > 8192)
      return reply(401, "Entre na conta.");
    // Bound the actual streamed body, not only a caller-controlled Content-Length.
    const reader = request.body?.getReader();
    let body = "";
    if (!reader) return reply(400, "Informe o texto.");
    try {
      let bytes = 0;
      const decoder = new TextDecoder();
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        bytes += value.byteLength;
        if (bytes > 10_000) {
          await reader.cancel();
          return reply(413, "Texto muito longo.");
        }
        body += decoder.decode(value, { stream: true });
      }
      body += decoder.decode();
    } catch {
      return reply(400, "Pedido inválido.");
    }
    let input: { text?: unknown; purpose?: unknown };
    try {
      input = JSON.parse(body);
    } catch {
      return reply(400, "Pedido inválido.");
    }
    if (
      !input ||
      typeof input.text !== "string" ||
      !input.text.trim() ||
      input.text.length > MAX_TEXT ||
      /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(input.text) ||
      !["caa", "bible"].includes(String(input.purpose))
    )
      return reply(400, "Texto ou finalidade inválidos.");
    try {
      const auth = await requestFetch(`${config.supabaseUrl}/auth/v1/user`, {
        headers: { apikey: config.anonKey, Authorization: token },
        signal: AbortSignal.timeout(5000),
      });
      if (!auth.ok) return reply(401, "Sessão inválida.");
      const user = await auth.json();
      if (!user || !UUID.test(user.id) || user.is_anonymous)
        return reply(401, "Entre na conta.");
      if (user.app_metadata?.powerkids_child === true) {
        const child = await requestFetch(
          `${config.supabaseUrl}/rest/v1/rpc/current_child_id`,
          {
            method: "POST",
            body: "{}",
            headers: {
              apikey: config.anonKey,
              Authorization: token,
              "Content-Type": "application/json",
              "Accept-Profile": config.schema || "public",
              "Content-Profile": config.schema || "public",
            },
            signal: AbortSignal.timeout(5000),
          },
        );
        const childId = child.ok ? await child.json() : null;
        if (!UUID.test(childId || ""))
          return reply(403, "Acesso infantil encerrado.");
        const prefs = await requestFetch(
          `${config.supabaseUrl}/rest/v1/child_preferences?child_id=eq.${childId}&select=settings`,
          {
            headers: {
              apikey: config.anonKey,
              Authorization: token,
              "Accept-Profile": config.schema || "public",
            },
            signal: AbortSignal.timeout(5000),
          },
        );
        const rows = prefs.ok ? await prefs.json() : [];
        if (rows?.[0]?.settings?.voiceEngine !== "elevenlabs")
          return reply(403, "Voz online não autorizada pelo responsável.");
      }
      const quota = await requestFetch(
        `${config.supabaseUrl}/rest/v1/rpc/consume_voice_quota`,
        {
          method: "POST",
          headers: {
            apikey: config.serviceKey,
            Authorization: `Bearer ${config.serviceKey}`,
            "Content-Type": "application/json",
            "Accept-Profile": config.schema || "public",
            "Content-Profile": config.schema || "public",
          },
          body: JSON.stringify({
            p_user: user.id,
            p_characters: input.text.length,
          }),
          signal: AbortSignal.timeout(5000),
        },
      );
      if (!quota.ok) return reply(503, "Controle de uso indisponível.");
      if ((await quota.json()) !== true)
        return reply(429, "Limite de voz online atingido.");
      const voice =
        input.purpose === "caa" ? config.caaVoice : config.bibleVoice;
      if (!/^[A-Za-z0-9_-]{1,100}$/.test(voice))
        return reply(503, "Voz não configurada.");
      const upstream = await requestFetch(
        `https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_128`,
        {
          method: "POST",
          headers: {
            "xi-api-key": config.elevenKey,
            "Content-Type": "application/json",
            Accept: "audio/mpeg",
          },
          body: JSON.stringify({
            text: input.text,
            model_id:
              input.purpose === "caa"
                ? "eleven_flash_v2_5"
                : "eleven_multilingual_v2",
            ...(input.purpose === "caa" ? { language_code: "pt" } : {}),
          }),
          signal: AbortSignal.timeout(20_000),
        },
      );
      if (!upstream.ok) return reply(502, "Provedor de voz indisponível.");
      if (!upstream.headers.get("content-type")?.includes("audio/mpeg"))
        return reply(502, "Áudio inválido.");
      const audioReader = upstream.body?.getReader();
      if (!audioReader) return reply(502, "Áudio vazio.");
      let length = 0;
      const parts: Uint8Array[] = [];
      while (true) {
        const { value, done } = await audioReader.read();
        if (done) break;
        length += value.byteLength;
        if (length > MAX_AUDIO) {
          await audioReader.cancel();
          return reply(502, "Áudio muito longo.");
        }
        parts.push(value);
      }
      if (!length) return reply(502, "Áudio vazio.");
      let binary = "";
      for (const part of parts)
        for (let i = 0; i < part.length; i += 8192)
          binary += String.fromCharCode(...part.subarray(i, i + 8192));
      return new Response(
        JSON.stringify({ mime: "audio/mpeg", audio: btoa(binary) }),
        { status: 200, headers },
      );
    } catch {
      return reply(503, "Voz online indisponível.");
    }
  };
}
