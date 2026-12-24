import { createVoiceHandler } from "./handler.ts";
const env = (key: string) => Deno.env.get(key) || "";
Deno.serve(
  createVoiceHandler({
    supabaseUrl: env("SUPABASE_URL"),
    anonKey: env("SUPABASE_ANON_KEY"),
    serviceKey: env("SUPABASE_SERVICE_ROLE_KEY"),
    schema: env("POWER_KIDS_DB_SCHEMA") || "public",
    elevenKey: env("ELEVENLABS_API_KEY"),
    caaVoice: env("ELEVENLABS_CAA_VOICE_ID"),
    bibleVoice: env("ELEVENLABS_BIBLE_VOICE_ID"),
    allowedOrigins: env("VOICE_ALLOWED_ORIGINS")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  }),
);
