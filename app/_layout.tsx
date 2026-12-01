import React from "react";
import { brand } from "../src/theme/brand";
import { Stack, usePathname } from "expo-router";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { authTheme } from "../src/features/auth/theme";
import { AppProvider, useApp } from "../src/context/AppContext";
function Routes() {
  const { role } = useApp();
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="lesson" />
      <Stack.Screen name="bible" />
      <Stack.Screen name="caa" />
      <Stack.Screen name="kids-activities" />
      <Stack.Screen name="parent-gate" />
      <Stack.Protected guard={role === "child"}>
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
