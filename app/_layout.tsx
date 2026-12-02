import React from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { brand } from "../src/theme/brand";
import { Stack, usePathname } from "expo-router";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { authTheme } from "../src/features/auth/theme";
import { AppProvider, useApp } from "../src/context/AppContext";
function Routes() {
  const { role, demo, ready, childSessionEnded } = useApp();
  if (!ready)
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          gap: 12,
        }}
      >
        <ActivityIndicator color={brand.primary} />
        <Text accessibilityLiveRegion="polite" style={{ color: brand.ink }}>
          Abrindo seu espaço…
        </Text>
      </View>
    );
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="child-login" />
      <Stack.Protected guard={!childSessionEnded}>
        <Stack.Screen name="lesson" />
        <Stack.Screen name="bible" />
        <Stack.Screen name="caa" />
        <Stack.Screen name="kids-activities" />
      </Stack.Protected>
      <Stack.Protected guard={demo && role === "child"}>
        <Stack.Screen name="parent-gate" />
      </Stack.Protected>
      <Stack.Protected guard={role === "child" && !childSessionEnded}>
        <Stack.Screen name="my-day" />
      </Stack.Protected>
      <Stack.Protected guard={role === "teacher"}>
        <Stack.Screen name="student-updates" />
      </Stack.Protected>
      <Stack.Protected guard={role !== "child"}>
        <Stack.Screen name="history" />
        <Stack.Screen name="report" />
        <Stack.Screen name="classroom" />
        <Stack.Screen name="auth" />
        <Stack.Screen name="teacher" />
        <Stack.Screen name="reset-password" />
      </Stack.Protected>
    </Stack>
  );
}
function AppShell() {
  const pathname = usePathname();
  const auth = pathname === "/auth";
  return (
    <SafeAreaView
      edges={auth ? ["left", "right"] : ["top", "bottom", "left", "right"]}
      style={{
        flex: 1,
        backgroundColor: auth ? authTheme.colors.paper : brand.background,
      }}
    >
      <Routes />
    </SafeAreaView>
  );
}
export default function Layout() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <AppShell />
      </AppProvider>
    </SafeAreaProvider>
  );
}
