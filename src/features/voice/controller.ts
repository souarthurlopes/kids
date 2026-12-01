export type VoicePurpose = "caa" | "bible";
export type VoiceState = "idle" | "loading" | "playing";
export type VoiceOptions = {
  online: boolean;
  purpose: VoicePurpose;
  rate: number;
  voice?: string;
  onState: (state: VoiceState) => void;
  onFallback: () => void;
};
export type VoiceDependencies = {
  synthesize: (
    text: string,
    purpose: VoicePurpose,
    signal: AbortSignal,
  ) => Promise<string>;
  play: (base64: string, rate: number, signal: AbortSignal) => Promise<void>;
  speakDevice: (
    text: string,
    options: VoiceOptions,
    signal: AbortSignal,
  ) => Promise<void>;
  stopDevice: () => void;
};
export function splitSpeech(text: string, max = 1800): string[] {
  if (max < 2) throw Error("Limite de fala inválido.");
  let rest = text.trim();
  const chunks: string[] = [];
  while (rest.length > max) {
    const head = rest.slice(0, max);
    const sentence = Math.max(
      head.lastIndexOf(". "),
      head.lastIndexOf("? "),
      head.lastIndexOf("! "),
    );
    let end = sentence > max / 2 ? sentence + 1 : head.lastIndexOf(" ");
    if (end < max / 2) end = max;
    // Do not split a UTF-16 surrogate pair.
    if (/[\uD800-\uDBFF]/.test(rest[end - 1])) end--;
    chunks.push(rest.slice(0, end));
    rest = rest.slice(end).trimStart();
  }
  if (rest) chunks.push(rest);
  return chunks;
}

/** One speech stream across the app. Cache is bounded, memory-only and cleared on blur. */
export class VoiceController {
  private active?: AbortController;
  private cache = new Map<string, string>();
  private bytes = 0;
  constructor(private deps: VoiceDependencies) {}
  stop() {
    this.active?.abort();
    this.active = undefined;
    this.deps.stopDevice();
  }
  clear() {
    this.stop();
    this.cache.clear();
    this.bytes = 0;
  }
  async speak(text: string, options: VoiceOptions) {
    this.stop();
    const run = new AbortController();
    this.active = run;
    const { signal } = run;
    const chunks = splitSpeech(text);
    let online = options.online;
    try {
      for (const chunk of chunks) {
        if (signal.aborted) return;
        if (online) {
          try {
            options.onState("loading");
            const key = `${options.purpose}:${chunk}`;
            let audio = this.cache.get(key);
            if (!audio) {
              audio = await this.deps.synthesize(
                chunk,
                options.purpose,
                signal,
              );
              if (signal.aborted) return;
              if (audio.length <= 4_000_000) {
                while (
                  this.cache.size >= 20 ||
                  this.bytes + audio.length > 4_000_000
                ) {
                  const oldest = this.cache.keys().next().value!;
                  this.bytes -= this.cache.get(oldest)!.length;
                  this.cache.delete(oldest);
                }
                this.cache.set(key, audio);
                this.bytes += audio.length;
              }
            }
            if (signal.aborted) return;
            options.onState("playing");
            await this.deps.play(audio, options.rate, signal);
            continue;
          } catch (e) {
            if (signal.aborted) return;
            online = false;
            options.onFallback();
          }
        }
        if (signal.aborted) return;
        options.onState("playing");
        await this.deps.speakDevice(chunk, options, signal);
      }
    } catch (error) {
      if (!signal.aborted) throw error;
    } finally {
      if (this.active === run) {
        this.active = undefined;
        options.onState("idle");
      }
    }
  }
}
