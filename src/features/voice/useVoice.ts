import { useCallback, useEffect, useState } from "react";
import { AppState } from "react-native";
import { useFocusEffect } from "expo-router";
import { useApp } from "../../context/AppContext";
import { VoicePurpose, VoiceState } from "./controller";
import { onlineVoiceConfigured, voiceController } from "./runtime";

export function useVoice(purpose: VoicePurpose) {
  const a = useApp();
  const [state, setState] = useState<VoiceState>("idle");
  const [notice, setNotice] = useState("");
  const online =
    onlineVoiceConfigured && !a.demo && a.settings.voiceEngine === "elevenlabs";
  const stop = useCallback(() => {
    voiceController.stop();
    setState("idle");
  }, []);
  useFocusEffect(
    useCallback(() => {
      setState("idle");
      return () => voiceController.clear();
    }, []),
  );
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state !== "active") stop();
    });
    return () => subscription.remove();
  }, [stop]);
  useEffect(() => {
    voiceController.clear();
    setState("idle");
  }, [a.selected, a.settings.voiceEngine]);
  const speak = (text: string) => {
    setNotice("");
    void voiceController
      .speak(text, {
        online,
        purpose,
        rate: a.settings.rate,
        voice: a.settings.voice,
        onState: setState,
        onFallback: () =>
          setNotice("A voz online não respondeu. Usando a voz do aparelho."),
      })
      .catch(() =>
        setNotice(
          "Não foi possível falar. Confira o som e as vozes do aparelho.",
        ),
      );
  };
  return { state, notice, speak, stop, online };
}
