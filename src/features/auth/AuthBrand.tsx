import React from "react";
import { Image, View } from "react-native";
import type { AuthTheme } from "./theme";
export function AuthBrand({
  theme,
  compact = false,
  overlay = false,
}: {
  theme: AuthTheme;
  compact?: boolean;
  overlay?: boolean;
}) {
  const width = compact ? 128 : 160;
  return (
    <View
      style={{
        alignSelf: "flex-start",
        backgroundColor: overlay ? "transparent" : theme.colors.paper,
      }}
    >
      <View
        style={{
          mixBlendMode: "darken",
          filter: "brightness(1.06) contrast(1.08)",
        }}
      >
        <Image
          accessible
          accessibilityLabel={theme.name}
          source={theme.logo}
          resizeMode="contain"
          style={{ width, height: (width * 9) / 16 }}
        />
      </View>
    </View>
  );
}
