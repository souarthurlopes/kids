import React from "react";
import Ionicons from "@expo/vector-icons/Ionicons";
import {
  ScrollView,
  View,
  Text,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  TextStyle,
  ViewStyle,
} from "react-native";
import { router } from "expo-router";
import { useApp } from "../context/AppContext";
import { palette, brand, layout } from "../theme/brand";
import { BrandLogo } from "./BrandLogo";
export { palette, brand };
export function Txt({
  style,
  children,
  ...props
}: React.ComponentProps<typeof Text>) {
  const { settings } = useApp();
  const flat = StyleSheet.flatten(style) || {};
  const size = flat.fontSize || 15;
  return (
    <Text
      {...props}
      style={[
        { color: palette.ink, fontSize: 15, lineHeight: 23, flexShrink: 1 },
        style,
        settings.large
          ? {
              fontSize: Math.ceil(size * 1.25),
              lineHeight: Math.ceil((flat.lineHeight || size * 1.5) * 1.25),
            }
          : undefined,
      ]}
    >
      {children}
    </Text>
  );
}
export function Title({ children }: { children: React.ReactNode }) {
  return (
    <Txt
      accessibilityRole="header"
      style={{
        fontSize: 26,
        lineHeight: 34,
        fontWeight: "800",
        letterSpacing: -0.5,
      }}
    >
      {children}
    </Txt>
  );
}
export function Card({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
}) {
  const { settings } = useApp();
  return (
    <View
      style={[
        s.card,
        style,
        settings.contrast
          ? { backgroundColor: "white", borderColor: "black", borderWidth: 2 }
          : undefined,
      ]}
    >
      {children}
    </View>
  );
}
export function Button({
  label,
  accessibilityLabel,
  onPress,
  secondary = false,
  disabled = false,
  style,
  icon,
}: {
  label: string;
  icon?: React.ComponentProps<typeof Ionicons>["name"];
  accessibilityLabel?: string;
  onPress: () => void;
  secondary?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
      disabled={disabled}
      accessibilityState={{ disabled }}
      onPress={onPress}
      style={({ pressed }) => [
        {
          minHeight: 50,
          minWidth: 0,
          maxWidth: "100%",
          borderRadius: 16,
          paddingVertical: 12,
          paddingHorizontal: 16,
          justifyContent: "center",
          alignItems: "center",
          flexDirection: "row",
          gap: 8,
          backgroundColor: secondary ? brand.tints.purple : brand.primary,
          opacity: disabled ? 0.5 : pressed ? 0.75 : 1,
        },
        style,
      ]}
    >
      {icon && (
        <Ionicons
          name={icon}
          size={19}
          color={secondary ? brand.primary : "white"}
          accessible={false}
          aria-hidden={true}
        />
      )}
      <Txt
        style={{
          flexShrink: 1,
          fontWeight: "700",
          textAlign: "center",
          color: secondary ? brand.primary : "white",
        }}
      >
        {label}
      </Txt>
    </Pressable>
  );
}
export function Page({
  children,
  title,
  back = true,
  headerRight,
  onBack,
}: {
  children: React.ReactNode;
  title?: string;
  back?: boolean;
  headerRight?: React.ReactNode;
  onBack?: () => void;
}) {
  const { width } = useWindowDimensions();
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      automaticallyAdjustKeyboardInsets
      stickyHeaderIndices={[0]}
      style={{ flex: 1, backgroundColor: brand.background }}
      contentContainerStyle={{
        width: "100%",
        maxWidth: 1100,
        alignSelf: "center",
        padding: width < 600 ? layout.pageInset : 24,
        paddingTop: width < 600 ? 4 : 12,
        gap: layout.gap,
        paddingBottom: 24,
      }}
    >
      <View
        testID="brand-header"
        style={[
          s.row,
          {
            justifyContent: "space-between",
            flexWrap: "wrap",
            backgroundColor: brand.background,
            paddingVertical: 4,
          },
        ]}
      >
        <BrandLogo compact />
        {headerRight}
        {back && (
          <Button
            label="← Voltar"
            secondary
            onPress={
              onBack ||
              (() => (router.canGoBack() ? router.back() : router.replace("/")))
            }
          />
        )}
      </View>
      {title && <Title>{title}</Title>}
      {children}
    </ScrollView>
  );
}
export const s = StyleSheet.create({
  card: {
    padding: 16,
    gap: 8,
    borderRadius: layout.radius,
    backgroundColor: "white",
    borderWidth: 0,
    minWidth: 0,
    maxWidth: "100%",
  },
  row: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    flexWrap: "wrap",
  },
  input: {
    fontSize: 16,
    color: brand.ink,
    borderWidth: 1,
    borderColor: "#BCACC7",
    borderRadius: 12,
    padding: 14,
    minHeight: 50,
    backgroundColor: "white",
  },
  label: {
    fontSize: 11,
    lineHeight: 18,
    fontWeight: "800",
    letterSpacing: 1.3,
    color: brand.muted,
  },
  muted: { color: brand.muted },
});
