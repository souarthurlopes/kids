import React from "react";
import { Linking, Pressable, Text, View } from "react-native";
import type { AuthTheme } from "./theme";
export function AuthLegalFooter({
  theme,
  onError,
}: {
  theme: AuthTheme;
  onError: (message: string) => void;
}) {
  return (
    <View style={{ alignItems: "center", gap: 2 }}>
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          justifyContent: "center",
        }}
      >
        {[
          { label: "Termos de uso", url: theme.legal.terms },
          { label: "Privacidade", url: theme.legal.privacy },
        ].map((item) => (
          <Pressable
            key={item.label}
            accessibilityRole="link"
            accessibilityLabel={
              item.url ? item.label : `${item.label} — ainda não publicados`
            }
            accessibilityState={{ disabled: !item.url }}
            disabled={!item.url}
            onPress={() => {
              if (item.url)
                Linking.openURL(item.url).catch(() =>
                  onError("Não foi possível abrir o documento."),
                );
            }}
            style={{
              minHeight: 44,
              paddingHorizontal: 12,
              justifyContent: "center",
            }}
          >
            <Text
              style={{
                fontFamily: theme.typography.family,
                color: theme.colors.muted,
                fontSize: theme.typography.caption,
                lineHeight: Math.ceil(theme.typography.body * 1.125),
                textDecorationLine: item.url ? "underline" : "none",
              }}
            >
              {item.label}
            </Text>
          </Pressable>
        ))}
      </View>
      {(!theme.legal.terms || !theme.legal.privacy) && (
        <Text
          style={{
            fontFamily: theme.typography.family,
            fontSize: Math.round(theme.typography.body * 0.6875),
            lineHeight: Math.ceil(theme.typography.body * 1.0),
            color: theme.colors.muted,
            textAlign: "center",
          }}
        >
          Documentos legais aguardando publicação.
        </Text>
      )}
    </View>
  );
}
