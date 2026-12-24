import React from "react";
import { Image, StyleSheet, View } from "react-native";
import type { AuthTheme } from "./theme";

/** Fixed artwork; the real controls scroll above it without a separate panel. */
export function AuthBackdrop({
  theme,
  width,
  height,
  form,
  contrast,
  quiet,
}: {
  theme: AuthTheme;
  width: number;
  height: number;
  form: boolean;
  contrast: boolean;
  quiet: boolean;
}) {
  const source =
    width < height
      ? theme.hero.portraitImage || theme.hero.image
      : theme.hero.image;
  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { backgroundColor: theme.colors.paper }]}
    >
      <Image
        testID="auth-backdrop"
        source={source}
        resizeMode="cover"
        accessible={!form && !contrast && !!theme.hero.imageDescription}
        accessibilityLabel={
          !form && !contrast ? theme.hero.imageDescription : undefined
        }
        style={{
          position: "absolute",
          width: "100%",
          height: "100%",
          top: 0,
          left: 0,
        }}
      />
      <View
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: theme.colors.paper,
            opacity: contrast ? 1 : form ? 0.94 : quiet ? 0.68 : 0,
          },
        ]}
      />
      <Image
        accessible={false}
        source={require("../../../assets/brand/auth-fade.png")}
        resizeMode="stretch"
        style={{
          position: "absolute",
          top: 0,
          width: "100%",
          height: Math.min(220, height * 0.26),
          tintColor: theme.colors.paper,
          opacity: 0.9,
          transform: [{ rotate: "180deg" }],
        }}
      />
      <Image
        accessible={false}
        source={require("../../../assets/brand/auth-fade.png")}
        resizeMode="stretch"
        style={{
          position: "absolute",
          bottom: 0,
          width: "100%",
          height: Math.min(height, Math.max(340, height * 0.52)),
          tintColor: theme.colors.paper,
          opacity: 0.96,
        }}
      />
    </View>
  );
}
