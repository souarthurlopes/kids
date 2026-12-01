import React from "react";
import { Image, View } from "react-native";
import type { AuthTheme } from "./theme";
export function AuthBrand({
  theme,
  compact = false,
}: {
  theme: AuthTheme;
  compact?: boolean;
}) {
  const width = compact ? 128 : 160;
  return (
    <View
      style={{ alignSelf: "flex-start", backgroundColor: theme.colors.paper }}
    >
      <View style={{ mixBlendMode: "darken" }}>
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
