import React from "react";
import { Text } from "react-native";
import type { AuthTheme } from "./theme";
export function LastLoginIndicator({ theme }: { theme: AuthTheme }) {
  return (
    <Text
      style={{
        fontFamily: theme.typography.family,
        fontSize: Math.round(theme.typography.body * 0.6875),
        lineHeight: Math.ceil(theme.typography.body * 1.0),
        fontWeight: "600",
        color: theme.colors.muted,
      }}
    >
      Último acesso
    </Text>
  );
}
