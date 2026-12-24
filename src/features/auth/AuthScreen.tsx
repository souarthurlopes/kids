import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Linking from "expo-linking";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { useApp } from "../../context/AppContext";
import { supabase } from "../../services/supabase";
import { AuthHero } from "./AuthHero";
import { AuthBackdrop } from "./AuthBackdrop";
import { AuthBrand } from "./AuthBrand";
import { AuthTransition, useAuthMotion } from "./AuthTransition";
import { AuthProviderButton, MailIcon } from "./AuthProviderButton";
import { AuthLegalFooter } from "./AuthLegalFooter";
import { AuthEmailFlow } from "./AuthEmailFlow";
import { AuthMethod, isAuthMethod, lastMethodKey } from "./authModel";
import { authTheme, AuthTheme } from "./theme";
type Props = {
  theme?: AuthTheme;
  providerHandlers?: Partial<Record<AuthMethod, () => Promise<boolean>>>;
  providerIcons?: Partial<Record<AuthMethod, React.ReactNode>>;
};
export function AuthScreen({
  theme: baseTheme = authTheme,
  providerHandlers = {},
  providerIcons = {},
}: Props) {
  const a = useApp();
  const theme = useMemo<AuthTheme>(
    () => ({
      ...baseTheme,
      colors: a.settings.contrast
        ? {
            ...baseTheme.colors,
            ink: "#18151E",
            muted: "#29243A",
            primary: "#492457",
            line: "#62596C",
          }
        : baseTheme.colors,
      typography: a.settings.large
        ? {
            ...baseTheme.typography,
            body: Math.ceil(baseTheme.typography.body * 1.25),
            caption: Math.ceil(baseTheme.typography.caption * 1.25),
            heading: Math.ceil(baseTheme.typography.heading * 1.25),
          }
        : baseTheme.typography,
    }),
    [baseTheme, a.settings.contrast, a.settings.large],
  );
  const { height, width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const motion = useAuthMotion(a.settings.quiet);
  const [emailFlow, setEmailFlow] = useState(false),
    [last, setLast] = useState<AuthMethod>(),
    [checking, setChecking] = useState(!!supabase),
    [notice, setNotice] = useState(""),
    [providerBusy, setProviderBusy] = useState<AuthMethod>();
  const accountLoader = useRef(a.loadAccount);
  accountLoader.current = a.loadAccount;
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(lastMethodKey)
      .then((value) => {
        if (active && isAuthMethod(value)) setLast(value);
      })
      .catch(() => {});
    async function restore() {
      if (!supabase) return;
      try {
        const initialUrl = await Linking.getInitialURL();
        if (!active) return;
        const callback = initialUrl ? new URL(initialUrl) : null;
        const code = callback?.searchParams.get("code");
        const authCallback =
          callback &&
          (callback.pathname.endsWith("/auth") || callback.hostname === "auth");
        if (authCallback && callback.searchParams.get("error")) {
          setNotice(
            "O link de confirmação expirou ou não é válido. Tente entrar novamente.",
          );
        }
        if (authCallback && code) {
          const exchanged = await supabase.auth.exchangeCodeForSession(code);
          if (Platform.OS === "web")
            window.history.replaceState(null, "", window.location.pathname);
          if (exchanged.error) {
            setNotice(
              "O link de confirmação expirou ou não é válido. Tente entrar novamente.",
            );
            return;
          }
        }
        const { data, error } = await supabase.auth.getSession();
        if (error) throw error;
        if (data.session && active) {
          await accountLoader.current();
          if (active) router.replace("/");
        }
      } catch {
        if (active)
          setNotice(
            "Não foi possível restaurar sua conta. Tente entrar novamente.",
          );
      } finally {
        if (active) setChecking(false);
      }
    }
    restore();
    return () => {
      active = false;
    };
  }, []);
  async function finish(method: AuthMethod) {
    try {
      await accountLoader.current();
      setLast(method);
      try {
        await AsyncStorage.setItem(lastMethodKey, method);
      } catch {}
      router.replace("/");
      return true;
    } catch {
      setNotice(
        "Não foi possível carregar sua conta. Tente novamente ou fale com a administração.",
      );
      return false;
    }
  }
  const fullscreen = !!theme.hero.fullscreen && !!theme.hero.image;
  const heroHeight =
    emailFlow || fullscreen
      ? insets.top + 94
      : Math.max(
          220,
          Math.min(height * (height < 700 ? 0.46 : theme.hero.ratio), 540),
        );
  const providers = theme.providers.filter(
    (p) =>
      p.enabled &&
      (p.id === "email" || (!!providerHandlers[p.id] && !!providerIcons[p.id])),
  );
  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: theme.colors.paper }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      {fullscreen && (
        <AuthBackdrop
          theme={theme}
          width={width}
          height={height}
          form={emailFlow}
          contrast={a.settings.contrast}
          quiet={a.settings.quiet}
        />
      )}
      {fullscreen && !emailFlow && (
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            left: Math.max(0, (width - 600) / 2) + 24,
            top: insets.top + 8,
            mixBlendMode: "multiply",
          }}
        >
          <AuthTransition
            theme={theme}
            motion={motion}
            delay={theme.animation.stagger}
          >
            <AuthBrand theme={theme} overlay />
          </AuthTransition>
        </View>
      )}
      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        contentInsetAdjustmentBehavior="never"
        style={{
          flex: 1,
          backgroundColor: fullscreen ? "transparent" : theme.colors.paper,
        }}
        contentContainerStyle={{
          minHeight: height,
          width: "100%",
          maxWidth: 600,
          alignSelf: "center",
        }}
      >
        <AuthHero
          theme={theme}
          width={Math.min(width, 600)}
          height={heroHeight}
          top={insets.top}
          motion={motion}
          compact={emailFlow}
          overlay={fullscreen}
          hideBrand={fullscreen && !emailFlow}
          onExit={
            checking
              ? undefined
              : () => (router.canGoBack() ? router.back() : router.replace("/"))
          }
        />
        <View
          style={{
            flex: 1,
            paddingHorizontal: width < 360 ? 20 : 28,
            paddingTop: emailFlow ? 0 : fullscreen ? 0 : 8,
            paddingBottom: Math.max(insets.bottom, 12),
            justifyContent:
              fullscreen && !emailFlow ? "flex-end" : "space-between",
            gap: 16,
          }}
        >
          {emailFlow ? (
            <AuthTransition key="email" theme={theme} motion={motion}>
              <AuthEmailFlow
                theme={theme}
                motion={motion}
                onBack={() => {
                  setEmailFlow(false);
                  setNotice("");
                }}
                onAuthenticated={() => finish("email")}
              />
            </AuthTransition>
          ) : (
            <AuthTransition
              key="providers"
              theme={theme}
              motion={motion}
              delay={theme.animation.stagger * 2}
              style={{ gap: 14 }}
            >
              <Text
                style={{
                  fontFamily: theme.typography.family,
                  fontSize: Math.round(theme.typography.body * 0.6875),
                  lineHeight: Math.ceil(theme.typography.body * 1.125),
                  fontWeight: "700",
                  letterSpacing: 1.4,
                  color: theme.colors.muted,
                  ...(fullscreen
                    ? {
                        alignSelf: "flex-start",
                        backgroundColor: "#F8F5EFF2",
                        paddingHorizontal: 10,
                        paddingVertical: 4,
                        borderRadius: 8,
                      }
                    : {}),
                }}
              >
                PAIS E PROFESSORES
              </Text>
              {providers.map((provider) => (
                <AuthProviderButton
                  key={provider.id}
                  theme={theme}
                  label={provider.label}
                  icon={
                    provider.id === "email" ? (
                      <MailIcon />
                    ) : (
                      providerIcons[provider.id]
                    )
                  }
                  last={provider.id === last}
                  loading={providerBusy === provider.id}
                  disabled={checking || !!providerBusy}
                  onPress={async () => {
                    if (provider.id === "email") {
                      setEmailFlow(true);
                      setNotice("");
                      return;
                    }
                    const handler = providerHandlers[provider.id];
                    if (!handler) return;
                    setProviderBusy(provider.id);
                    try {
                      if (await handler()) await finish(provider.id);
                    } catch {
                      setNotice(
                        "Não foi possível concluir o acesso. Tente novamente.",
                      );
                    } finally {
                      setProviderBusy(undefined);
                    }
                  }}
                />
              ))}
              {checking && (
                <View
                  accessibilityLiveRegion="polite"
                  style={{
                    flexDirection: "row",
                    justifyContent: "center",
                    alignItems: "center",
                    gap: 8,
                  }}
                >
                  <ActivityIndicator color={theme.colors.primary} />
                  <Text
                    style={{
                      fontFamily: theme.typography.family,
                      color: theme.colors.muted,
                      fontSize: Math.round(theme.typography.body * 0.8125),
                    }}
                  >
                    Verificando acesso…
                  </Text>
                </View>
              )}
              {!supabase && (
                <Text
                  style={{
                    fontFamily: theme.typography.family,
                    fontSize: Math.round(theme.typography.body * 0.8125),
                    lineHeight: Math.ceil(theme.typography.body * 1.25),
                    color: theme.colors.muted,
                    textAlign: "center",
                  }}
                >
                  Contas ainda não habilitadas neste ambiente.
                </Text>
              )}
              <View
                style={{ flexDirection: "row", gap: 8, alignItems: "center" }}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Sou criança"
                  disabled={checking || !!providerBusy}
                  onPress={() => router.push("/child-login")}
                  style={({ pressed }) => ({
                    flex: 1,
                    minHeight: 48,
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: 16,
                    backgroundColor: fullscreen
                      ? "#F8F5EFF2"
                      : theme.colors.paper,
                    opacity: pressed ? 0.65 : 1,
                  })}
                >
                  <Text
                    style={{
                      color: theme.colors.primary,
                      fontSize: 16,
                      fontWeight: "700",
                      textAlign: "center",
                      maxWidth: "100%",
                    }}
                  >
                    Sou criança
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Explorar demonstração"
                  disabled={checking || !!providerBusy}
                  onPress={() => {
                    a.enterDemo();
                    router.replace("/");
                  }}
                  style={({ pressed }) => ({
                    flex: 1,
                    minHeight: 48,
                    justifyContent: "center",
                    alignItems: "center",
                    borderRadius: 16,
                    backgroundColor: fullscreen ? "#F8F5EFF2" : "transparent",
                    opacity: pressed ? 0.65 : 1,
                  })}
                >
                  <Text
                    style={{
                      fontFamily: theme.typography.family,
                      color: theme.colors.primary,
                      fontSize: Math.round(theme.typography.body * 0.9375),
                      lineHeight: Math.ceil(theme.typography.body * 1.375),
                      fontWeight: "600",
                      textAlign: "center",
                      maxWidth: "100%",
                    }}
                  >
                    Explorar demonstração
                  </Text>
                </Pressable>
              </View>
            </AuthTransition>
          )}
          {!!notice && (
            <Text
              accessibilityRole="alert"
              style={{
                fontFamily: theme.typography.family,
                color: theme.colors.error,
                fontSize: Math.round(theme.typography.body * 0.8125),
                lineHeight: Math.ceil(theme.typography.body * 1.25),
                ...(fullscreen
                  ? {
                      backgroundColor: "#F8F5EFF2",
                      padding: 10,
                      borderRadius: 12,
                    }
                  : {}),
              }}
            >
              {notice}
            </Text>
          )}
          <AuthLegalFooter theme={theme} onError={setNotice} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
