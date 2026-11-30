import React from "react";
import { brand } from "../src/theme/brand";
import { Stack } from "expo-router";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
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
      <Stack.Protected guard={role !== "child"}>
        <Stack.Screen name="history" />
        <Stack.Screen name="auth" />
        <Stack.Screen name="teacher" />
        <Stack.Screen name="reset-password" />
      </Stack.Protected>
    </Stack>
  );
}
export default function Layout() {
  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: brand.background }}>
        <AppProvider>
          <Routes />
        </AppProvider>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
