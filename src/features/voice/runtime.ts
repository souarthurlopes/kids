import * as Speech from "expo-speech";
import { supabase } from "../../services/supabase";
import { VoiceController, VoiceOptions, VoicePurpose } from "./controller";
import { playVoice } from "./audioPlayback";

export const onlineVoiceConfigured =
  process.env.EXPO_PUBLIC_ELEVENLABS_ENABLED === "true" && !!supabase;

async function synthesize(
  text: string,
  purpose: VoicePurpose,
  signal: AbortSignal,
): Promise<string> {
  if (!supabase || !onlineVoiceConfigured)
    throw Error("Voz online não configurada.");
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (signal.aborted) throw Error("Cancelado.");
  if (!session) throw Error("Entre na conta para usar a voz online.");
  const abort = new AbortController();
  const cancel = () => abort.abort();
  signal.addEventListener("abort", cancel, { once: true });
  const timeout = setTimeout(cancel, 25_000);
  try {
    const response = await fetch(
      `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/power-kids-voice`,
      {
        method: "POST",
        signal: abort.signal,
        headers: {
          "Content-Type": "application/json",
          apikey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!,
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ text, purpose }),
      },
    );
    if (!response.ok) throw Error("Voz online indisponível.");
    const data = await response.json();
    if (
      data.mime !== "audio/mpeg" ||
      typeof data.audio !== "string" ||
      !data.audio.length ||
      data.audio.length > 2_000_000 ||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(data.audio)
    )
      throw Error("Áudio inválido.");
    return data.audio;
  } finally {
    clearTimeout(timeout);
    signal.removeEventListener("abort", cancel);
  }
}
function speakDevice(
  text: string,
  options: VoiceOptions,
  signal: AbortSignal,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const done = () => {
      signal.removeEventListener("abort", done);
      resolve();
    };
    signal.addEventListener("abort", done, { once: true });
    Speech.speak(text, {
      language: "pt-BR",
      rate: options.rate,
      voice: options.voice,
      onDone: done,
      onStopped: done,
      onError: () => {
        signal.removeEventListener("abort", done);
        reject(Error("Confira o som e as vozes instaladas no aparelho."));
      },
    });
  });
}
export const voiceController = new VoiceController({
  synthesize,
  play: playVoice,
  speakDevice,
  stopDevice: () => {
    void Speech.stop();
  },
});
