import React from "react";
import { Image, View, Pressable, Text } from "react-native";
import { AuthBrand } from "./AuthBrand";
import { AuthTransition, MotionState } from "./AuthTransition";
import type { AuthTheme } from "./theme";
export function AuthHero({
  theme,
  width,
  height,
  top,
  motion,
  compact = false,
  overlay = false,
  hideBrand = false,
  onExit,
}: {
  theme: AuthTheme;
  width: number;
  height: number;
  top: number;
  motion: MotionState;
  compact?: boolean;
  overlay?: boolean;
  hideBrand?: boolean;
  onExit?: () => void;
}) {
  const Artwork = theme.hero.Artwork;
  return (
    <View
      testID="auth-hero"
      style={{
        height,
        width: "100%",
        backgroundColor: overlay ? "transparent" : theme.colors.paper,
        overflow: "hidden",
      }}
    >
      <AuthTransition
        theme={theme}
        motion={motion}
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: compact ? 0 : 88 + top,
          bottom: 0,
        }}
      >
        {!compact &&
          !overlay &&
          (theme.hero.image ? (
            <Image
              source={theme.hero.image}
              accessible={!!theme.hero.imageDescription}
              accessibilityLabel={theme.hero.imageDescription}
              resizeMode="contain"
              style={{ width, height: height - 88 - top }}
            />
          ) : (
            <Artwork
              width={width}
              height={height - 88 - top}
              colors={theme.colors}
            />
          ))}
      </AuthTransition>
      {!overlay && (
        <Image
          accessible={false}
          source={require("../../../assets/brand/auth-fade.png")}
          resizeMode="stretch"
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            width: "100%",
            height: Math.min(48, Math.max(18, (height - 88 - top) * 0.12)),
            tintColor: theme.colors.paper,
          }}
        />
      )}
      {!hideBrand && (
        <View
          style={{
            position: "absolute",
            left: 24,
            top: top + 8,
            backgroundColor: overlay ? "transparent" : theme.colors.paper,
          }}
        >
          <AuthTransition
            theme={theme}
            motion={motion}
            delay={theme.animation.stagger}
          >
            <AuthBrand
              theme={theme}
              compact={compact}
              overlay={overlay && !compact}
            />
          </AuthTransition>
        </View>
      )}
      {onExit && !compact && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Voltar ao aplicativo"
          onPress={onExit}
          style={({ pressed }) => ({
            position: "absolute",
            right: 20,
            top: top + 18,
            width: 48,
            height: 48,
            alignItems: "center",
            justifyContent: "center",
            borderRadius: 24,
            backgroundColor: overlay ? "#F8F5EFEB" : "transparent",
            opacity: pressed ? 0.5 : 1,
          })}
        >
          <Text
            style={{
              color: theme.colors.ink,
              fontSize: 28,
              lineHeight: Math.ceil(theme.typography.body * 2.0),
            }}
          >
            ×
          </Text>
        </Pressable>
      )}
    </View>
  );
}
