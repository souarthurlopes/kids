import React from "react";
import { View } from "react-native";
import { useApp } from "../../context/AppContext";
import { Button, Txt, s } from "../../components/UI";
import { onlineVoiceConfigured, voiceController } from "./runtime";

/** Only the adult area can opt into sending CAA text to the external provider. */
export function VoiceSettings() {
  const a = useApp();
  const selected =
    onlineVoiceConfigured && !a.demo && a.settings.voiceEngine === "elevenlabs";
  if (a.role === "child") return null;
  return (
    <>
      <View style={s.row}>
        <Button
          label="Voz do aparelho"
          secondary={selected}
          onPress={() => {
            voiceController.stop();
            a.updateSettings({ voiceEngine: "device" });
          }}
        />
        <Button
          label="Voz natural • ElevenLabs"
          secondary={!selected}
          disabled={!onlineVoiceConfigured || a.demo}
          onPress={() => {
            voiceController.stop();
            a.updateSettings({ voiceEngine: "elevenlabs" });
          }}
        />
      </View>
      <Txt style={s.muted}>
        {a.demo
          ? "Na demonstração, usamos a voz do aparelho."
          : !onlineVoiceConfigured
            ? "A voz natural ainda não está disponível. Você pode usar a voz do aparelho."
            : "Ao escolher a voz online, os textos dos cartões e das frases da CAA e as passagens bíblicas são enviados à ElevenLabs para gerar áudio. Não inclua dados pessoais nas frases."}
      </Txt>
    </>
  );
}
