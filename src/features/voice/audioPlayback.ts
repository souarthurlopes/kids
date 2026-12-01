import { createAudioPlayer, setAudioModeAsync } from "expo-audio";
import * as FileSystem from "expo-file-system/legacy";

export async function playVoice(
  base64: string,
  rate: number,
  signal: AbortSignal,
): Promise<void> {
  if (signal.aborted) return;
  if (!FileSystem.cacheDirectory) throw Error("Cache de áudio indisponível.");
  const uri = `${FileSystem.cacheDirectory}power-kids-voice-${Date.now()}-${Math.random().toString(36).slice(2)}.mp3`;
  let player: ReturnType<typeof createAudioPlayer> | undefined;
  try {
    await FileSystem.writeAsStringAsync(uri, base64, {
      encoding: FileSystem.EncodingType.Base64,
    });
    if (signal.aborted) return;
    await setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: false,
    });
    if (signal.aborted) return;
    const current = createAudioPlayer({ uri });
    player = current;
    current.setPlaybackRate(rate);
    await new Promise<void>((resolve, reject) => {
      let settled = false;
      let subscription: { remove(): void } | undefined;
      const finish = (error?: Error) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        clearTimeout(loadTimer);
        subscription?.remove();
        signal.removeEventListener("abort", cancel);
        error ? reject(error) : resolve();
      };
      const cancel = () => {
        current.pause();
        finish();
      };
      const loadTimer = setTimeout(
        () => finish(Error("Não foi possível carregar o áudio.")),
        15_000,
      );
      const timer = setTimeout(
        () => finish(Error("A reprodução demorou demais.")),
        300_000,
      );
      subscription = current.addListener("playbackStatusUpdate", (status) => {
        if (status.isLoaded) clearTimeout(loadTimer);
        if (status.playbackState === "error")
          finish(Error("Não foi possível carregar o áudio."));
        else if (status.didJustFinish) finish();
      });
      signal.addEventListener("abort", cancel, { once: true });
      try {
        current.play();
      } catch (e) {
        finish(
          e instanceof Error ? e : Error("Não foi possível tocar o áudio."),
        );
      }
    });
  } finally {
    player?.remove();
    await FileSystem.deleteAsync(uri, { idempotent: true }).catch(() => {});
  }
}
