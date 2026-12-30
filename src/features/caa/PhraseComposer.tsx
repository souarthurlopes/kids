import React from "react";
import { ScrollView, View } from "react-native";
import { Button, Card, Txt, brand, s } from "../../components/UI";

export function PhraseComposer({
  phrase,
  onSpeak,
  onStop,
  onUndo,
  onClear,
  compact = false,
}: {
  phrase: string[];
  onSpeak: () => void;
  onStop: () => void;
  onUndo: () => void;
  onClear: () => void;
  compact?: boolean;
}) {
  return (
    <Card style={{ padding: compact ? 12 : 16, gap: 8 }}>
      {!compact && <Txt style={s.label}>MINHA FRASE</Txt>}
      <ScrollView
        nestedScrollEnabled
        style={{ maxHeight: compact ? 56 : 96 }}
        keyboardShouldPersistTaps="handled"
      >
        <Txt
          accessibilityLiveRegion="polite"
          style={{
            fontSize: compact ? 17 : 21,
            lineHeight: compact ? 25 : 31,
            color: phrase.length ? brand.ink : brand.muted,
          }}
        >
          {phrase.join(" • ") || "O que você quer dizer?"}
        </Txt>
      </ScrollView>
      <View style={s.row}>
        {[
          {
            label: "Falar frase",
            icon: "volume-high-outline" as const,
            action: onSpeak,
            disabled: !phrase.length,
          },
          {
            label: "Desfazer",
            icon: "arrow-undo-outline" as const,
            action: onUndo,
            disabled: !phrase.length,
          },
          {
            label: "Limpar",
            icon: "close-circle-outline" as const,
            action: onClear,
            disabled: !phrase.length,
          },
          {
            label: "Parar voz",
            icon: "stop-outline" as const,
            action: onStop,
            disabled: false,
          },
        ].map(({ label, icon, action, disabled }) => (
          <Button
            key={label}
            label={label}
            icon={icon}
            onPress={action}
            disabled={disabled}
            secondary={label !== "Falar frase"}
            style={{ flexBasis: "46%", flexGrow: 1, paddingHorizontal: 8 }}
          />
        ))}
      </View>
    </Card>
  );
}
