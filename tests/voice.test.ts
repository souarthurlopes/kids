import { test } from "node:test";
import assert from "node:assert/strict";
import {
  VoiceController,
  splitSpeech,
  VoiceOptions,
  VoiceDependencies,
} from "../src/features/voice/controller";
import {
  createVoiceHandler,
  VoiceServerConfig,
} from "../supabase/functions/power-kids-voice/handler";

const opts = (extra: Partial<VoiceOptions> = {}): VoiceOptions => ({
  online: true,
  purpose: "caa",
  rate: 0.85,
  onState() {},
  onFallback() {},
  ...extra,
});
const deps = (extra: Partial<VoiceDependencies> = {}): VoiceDependencies => ({
  synthesize: async () => "aWQz",
  play: async () => {},
  speakDevice: async () => {},
  stopDevice() {},
  ...extra,
});

test("voz: divide passagens longas sem perder palavras nem cortar pares Unicode", () => {
  const text =
    "No princípio, Deus criou o céu e a terra. Amor e cuidado. ".repeat(90);
  const chunks = splitSpeech(text);
  assert.ok(chunks.length > 1);
  assert.ok(chunks.every((x) => x.length <= 1800));
  assert.equal(chunks.join(" "), text.trim());
  const emoji = splitSpeech("a".repeat(1799) + "🌻" + "b".repeat(1800));
  assert.ok(
    emoji.every((c) => !/[\uD800-\uDBFF]$/.test(c) && c.length <= 1800),
  );
});
test("voz: CAA usa cache em memória; velocidade não exige gerar outro áudio; limpar remove cache", async () => {
  const calls: string[] = [],
    rates: number[] = [];
  const c = new VoiceController(
    deps({
      synthesize: async (text, purpose) => {
        calls.push(purpose + text);
        return "aWQz";
      },
      play: async (_, rate) => {
        rates.push(rate);
      },
    }),
  );
  await c.speak("Quero água", opts());
  await c.speak("Quero água", opts({ rate: 1 }));
  assert.deepEqual(calls, ["caaQuero água"]);
  assert.deepEqual(rates, [0.85, 1]);
  c.clear();
  await c.speak("Quero água", opts());
  assert.equal(calls.length, 2);
});
test("voz: parar durante geração descarta resposta tardia sem tocar nem usar fallback", async () => {
  let done!: (s: string) => void,
    played = 0,
    fallback = 0;
  const c = new VoiceController(
    deps({
      synthesize: () =>
        new Promise((r) => {
          done = r;
        }),
      play: async () => {
        played++;
      },
    }),
  );
  const pending = c.speak(
    "Quero ajuda",
    opts({
      onFallback() {
        fallback++;
      },
    }),
  );
  c.stop();
  done("aWQz");
  await pending;
  assert.equal(played, 0);
  assert.equal(fallback, 0);
});
test("voz: cancelamento impede o próximo trecho e erro de rede usa o aparelho", async () => {
  const spoken: string[] = [],
    loaded: string[] = [];
  const c = new VoiceController(
    deps({
      synthesize: async (s) => {
        loaded.push(s);
        throw Error("offline");
      },
      speakDevice: async (s) => {
        spoken.push(s);
      },
    }),
  );
  let fallbacks = 0;
  await c.speak(
    "Quero uma pausa",
    opts({
      onFallback() {
        fallbacks++;
      },
    }),
  );
  assert.equal(fallbacks, 1);
  assert.deepEqual(spoken, ["Quero uma pausa"]);
  const d = new VoiceController(
    deps({
      play: async () => {
        d.stop();
      },
      synthesize: async (s) => {
        loaded.push(s);
        return "aWQz";
      },
    }),
  );
  const before = loaded.length;
  await d.speak("Palavra de cuidado. ".repeat(300), opts());
  assert.equal(loaded.length - before, 1);
});

// Explicit contract fixtures: no provider key, paid request or remote database is used.
const config: VoiceServerConfig = {
  supabaseUrl: "https://supabase.test",
  anonKey: "test-anon",
  serviceKey: "test-service",
  elevenKey: "test-eleven",
  caaVoice: "test-caa-voice",
  bibleVoice: "test-bible-voice",
  allowedOrigins: ["https://app.test"],
};
const user = "10000000-0000-4000-8000-000000000001";
const request = (
  body: unknown = { text: "Quero água", purpose: "caa" },
  auth = true,
  origin = "https://app.test",
) =>
  new Request("https://supabase.test/functions/v1/power-kids-voice", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: origin,
      ...(auth ? { Authorization: "Bearer test-session" } : {}),
    },
    body: JSON.stringify(body),
  });

test("servidor de voz: sessão inválida, origem e texto bloqueiam chamadas pagas", async () => {
  let calls = 0;
  const api = createVoiceHandler(config, async () => {
    calls++;
    return new Response("{}", { status: 401 });
  });
  assert.equal((await api(request(undefined, false))).status, 401);
  assert.equal(
    (await api(request(undefined, true, "https://evil.test"))).status,
    403,
  );
  assert.equal(
    (await api(request({ text: "a".repeat(1801), purpose: "caa" }))).status,
    400,
  );
  assert.equal(
    (await api(request({ text: "Olá", purpose: "private-report" }))).status,
    400,
  );
  assert.equal(calls, 0);
  assert.equal((await api(request())).status, 401);
  assert.equal(calls, 1);
});
test("servidor de voz: configuração e cotas falham fechadas; usuários anônimos não geram áudio", async () => {
  let paid = 0;
  const fake: typeof fetch = async (url) => {
    if (String(url).includes("/auth/")) return Response.json({ id: user });
    if (String(url).includes("/rpc/")) return Response.json(false);
    paid++;
    return new Response();
  };
  assert.equal(
    (await createVoiceHandler({ ...config, elevenKey: "" }, fake)(request()))
      .status,
    503,
  );
  assert.equal((await createVoiceHandler(config, fake)(request())).status, 429);
  assert.equal(paid, 0);
  assert.equal(
    (
      await createVoiceHandler(config, async () =>
        Response.json({ id: user, is_anonymous: true }),
      )(request())
    ).status,
    401,
  );
});
test("servidor de voz: modelos e vozes são fixados no servidor; áudio e chave não vazam nos erros", async () => {
  const models: string[] = [],
    voiceUrls: string[] = [];
  const fake: typeof fetch = async (url, init) => {
    if (String(url).includes("/auth/")) return Response.json({ id: user });
    if (String(url).includes("/rpc/")) return Response.json(true);
    voiceUrls.push(String(url));
    const body = JSON.parse(String(init?.body));
    models.push(body.model_id);
    assert.equal(new Headers(init?.headers).get("xi-api-key"), "test-eleven");
    return new Response(new Uint8Array([73, 68, 51, 0]), {
      headers: { "Content-Type": "audio/mpeg" },
    });
  };
  const api = createVoiceHandler(config, fake);
  const caa = await api(
    request({
      text: "Quero água",
      purpose: "caa",
      voice_id: "injected",
      model_id: "injected",
    }),
  );
  assert.equal(caa.status, 200);
  assert.equal(caa.headers.get("cache-control"), "no-store");
  assert.deepEqual(await caa.json(), { mime: "audio/mpeg", audio: "SUQzAA==" });
  assert.equal(
    (await api(request({ text: "No princípio", purpose: "bible" }))).status,
    200,
  );
  assert.deepEqual(models, ["eleven_flash_v2_5", "eleven_multilingual_v2"]);
  assert.ok(voiceUrls[0].includes("test-caa-voice"));
  assert.ok(voiceUrls[1].includes("test-bible-voice"));
  const failure = createVoiceHandler(config, async (url, init) =>
    String(url).includes("elevenlabs")
      ? new Response("test-eleven secret provider body", { status: 401 })
      : fake(url, init),
  );
  const result = await failure(request());
  assert.equal(result.status, 502);
  assert.ok(!(await result.text()).includes("test-eleven"));
});

test("servidor de voz: criança precisa de sessão ativa e consentimento de voz gravado pelo responsável", async () => {
  let paid = 0;
  const kid = "10000000-0000-4000-8000-000000000011";
  let current: string | null = null,
    allowed = false;
  const api = createVoiceHandler(config, async (url) => {
    if (String(url).includes("/auth/"))
      return Response.json({
        id: kid,
        app_metadata: { powerkids_child: true },
      });
    if (String(url).includes("/current_child_id"))
      return Response.json(current);
    if (String(url).includes("/child_preferences"))
      return Response.json([
        { settings: { voiceEngine: allowed ? "elevenlabs" : "device" } },
      ]);
    if (String(url).includes("/consume_voice_quota"))
      return Response.json(true);
    paid++;
    return new Response(new Uint8Array([73, 68, 51, 0]), {
      headers: { "Content-Type": "audio/mpeg" },
    });
  });
  assert.equal((await api(request())).status, 403);
  current = "20000000-0000-4000-8000-000000000001";
  assert.equal((await api(request())).status, 403);
  assert.equal(paid, 0);
  allowed = true;
  assert.equal((await api(request())).status, 200);
  assert.equal(paid, 1);
});
