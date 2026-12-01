import React from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import type { AuthTheme } from "./theme";
import { LastLoginIndicator } from "./LastLoginIndicator";
export function AuthProviderButton({
  theme,
  label,
  icon,
  onPress,
  last = false,
  loading = false,
  disabled = false,
}: {
  theme: AuthTheme;
  label: string;
  icon?: React.ReactNode;
  onPress: () => void;
  last?: boolean;
  loading?: boolean;
  disabled?: boolean;
}) {
  return (
    <View style={{ gap: 4 }}>
      {last && (
        <View style={{ alignSelf: "flex-end", paddingRight: 2 }}>
          <LastLoginIndicator theme={theme} />
        </View>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: disabled || loading, busy: loading }}
        disabled={disabled || loading}
        onPress={onPress}
        style={({ pressed }) => ({
          minHeight: 56,
          borderRadius: 16,
          backgroundColor: theme.colors.primary,
          paddingHorizontal: 20,
          paddingVertical: 14,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 12,
          opacity: disabled ? 0.5 : pressed ? 0.88 : 1,
          transform: [{ scale: pressed ? 0.985 : 1 }],
        })}
      >
        {loading ? <ActivityIndicator color="white" /> : icon}
        <Text
          style={{
            color: "white",
            fontFamily: theme.typography.family,
            fontSize: theme.typography.body,
            lineHeight: Math.ceil(theme.typography.body * 1.5),
            fontWeight: "700",
            flexShrink: 1,
            textAlign: "center",
          }}
        >
          {label}
        </Text>
      </Pressable>
    </View>
  );
}
export function MailIcon() {
  return (
    <View
      accessible={false}
      style={{
        width: 21,
        height: 16,
        borderWidth: 1.5,
        borderColor: "white",
        borderRadius: 3,
      }}
    >
      <View
        style={{
          position: "absolute",
          left: 4,
          top: -4,
          width: 10,
          height: 10,
          borderBottomWidth: 1.5,
          borderRightWidth: 1.5,
          borderColor: "white",
          transform: [{ rotate: "45deg" }],
        }}
      />
    </View>
  );
}
