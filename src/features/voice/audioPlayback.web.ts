export async function playVoice(
  base64: string,
  rate: number,
  signal: AbortSignal,
): Promise<void> {
  if (signal.aborted) return;
  const audio = new Audio(`data:audio/mpeg;base64,${base64}`);
  audio.playbackRate = rate;
  await new Promise<void>((resolve, reject) => {
    let settled = false;
    const finish = (error?: Error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      signal.removeEventListener("abort", cancel);
      audio.onended = null;
      audio.onerror = null;
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      error ? reject(error) : resolve();
    };
    const cancel = () => finish();
    const timer = setTimeout(
      () => finish(Error("A reprodução demorou demais.")),
      300_000,
    );
    signal.addEventListener("abort", cancel, { once: true });
    audio.onended = () => finish();
    audio.onerror = () => finish(Error("Áudio indisponível neste aparelho."));
    audio.play().catch((e) => finish(e));
  });
}
