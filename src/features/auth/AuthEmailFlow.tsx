import React, { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import * as Linking from "expo-linking";
import { supabase } from "../../services/supabase";
import { AuthProviderButton } from "./AuthProviderButton";
import {
  authErrorMessage,
  EmailFields,
  EmailMode,
  FieldErrors,
  submitEmailAuth,
  validateEmailFields,
} from "./authModel";
import { AuthTransition, MotionState } from "./AuthTransition";
import type { AuthTheme } from "./theme";
export function AuthEmailFlow({
  theme,
  onBack,
  onAuthenticated,
  motion,
}: {
  theme: AuthTheme;
  motion: MotionState;
  onBack: () => void;
  onAuthenticated: () => Promise<boolean>;
}) {
  const [stage, setStage] = useState<"email" | EmailMode>("email"),
    [fields, setFields] = useState<EmailFields>({
      email: "",
      password: "",
      name: "",
      confirmation: "",
    }),
    [errors, setErrors] = useState<FieldErrors>({}),
    [note, setNote] = useState(""),
    [busy, setBusy] = useState(false),
    [shown, setShown] = useState(false);
  const text = {
    fontFamily: theme.typography.family,
    color: theme.colors.ink,
    fontSize: theme.typography.body,
    lineHeight: Math.ceil(theme.typography.body * 1.5),
  };
  function change(key: keyof EmailFields, value: string) {
    setFields((v) => ({ ...v, [key]: value }));
    setErrors((v) => ({ ...v, [key]: undefined }));
    setNote("");
  }
  function navigate(next: typeof stage) {
    setStage(next);
    setFields((v) => ({ ...v, password: "", confirmation: "" }));
    setErrors({});
    setNote("");
    setShown(false);
  }
  function emailStep(next: "signin" | "signup") {
    const result = validateEmailFields("reset", fields);
    setErrors(result);
    if (!Object.keys(result).length) navigate(next);
  }
  async function submit() {
    if (busy) return;
    const mode = stage === "email" ? "signin" : stage;
    const result = validateEmailFields(mode, fields);
    setErrors(result);
    if (Object.keys(result).length) return;
    setBusy(true);
    setNote("");
    try {
      const result = await submitEmailAuth(
        supabase,
        mode,
        fields,
        Linking.createURL("/reset-password"),
        Linking.createURL("/auth"),
      );
      if (result.authenticated) {
        const finished = await onAuthenticated();
        if (!finished)
          setNote(
            "Sua conta foi autenticada, mas não foi possível carregá-la. Tente novamente.",
          );
      } else {
        setNote(result.message);
        if (mode === "signup")
          setFields((v) => ({ ...v, password: "", confirmation: "" }));
      }
    } catch (error) {
      setNote(authErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }
  function field(key: keyof EmailFields, label: string, secure = false) {
    return (
      <View style={{ gap: 5 }}>
        <Text
          style={[
            text,
            {
              fontSize: Math.round(theme.typography.body * 0.8125),
              lineHeight: Math.ceil(theme.typography.body * 1.1875),
              fontWeight: "600",
            },
          ]}
        >
          {label}
        </Text>
        <TextInput
          accessibilityLabel={label}
          accessibilityHint={errors[key]}
          editable={!busy}
          value={fields[key]}
          onChangeText={(value) => change(key, value)}
          autoCapitalize={
            key === "email" ? "none" : key === "name" ? "words" : "none"
          }
          autoCorrect={key === "name"}
          keyboardType={key === "email" ? "email-address" : "default"}
          secureTextEntry={secure && !shown}
          autoComplete={
            key === "email"
              ? "email"
              : key === "name"
                ? "name"
                : stage === "signup"
                  ? "new-password"
                  : "current-password"
          }
          textContentType={
            key === "email"
              ? "emailAddress"
              : key === "name"
                ? "name"
                : stage === "signup"
                  ? "newPassword"
                  : "password"
          }
          maxLength={key === "email" ? 254 : key === "name" ? 80 : 256}
          style={{
            fontFamily: theme.typography.family,
            fontSize: theme.typography.body,
            lineHeight: Math.ceil(theme.typography.body * 1.4375),
            minHeight: 54,
            color: theme.colors.ink,
            paddingHorizontal: 14,
            paddingVertical: 13,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: errors[key] ? theme.colors.error : theme.colors.line,
            backgroundColor: "transparent",
          }}
        />
        {!!errors[key] && (
          <Text
            accessibilityRole="alert"
            style={[
              text,
              {
                fontSize: Math.round(theme.typography.body * 0.8125),
                lineHeight: Math.ceil(theme.typography.body * 1.1875),
                color: theme.colors.error,
              },
            ]}
          >
            {errors[key]}
          </Text>
        )}
      </View>
    );
  }
  function link(label: string, onPress: () => void) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        disabled={busy}
        onPress={onPress}
        style={({ pressed }) => ({
          minHeight: 44,
          justifyContent: "center",
          alignSelf: "flex-start",
          opacity: pressed ? 0.65 : 1,
        })}
      >
        <Text
          style={[
            text,
            {
              fontSize: Math.round(theme.typography.body * 0.875),
              fontWeight: "600",
              color: theme.colors.primary,
            },
          ]}
        >
          {label}
        </Text>
      </Pressable>
    );
  }
  return (
    <AuthTransition key={stage} theme={theme} motion={motion}>
      <View style={{ gap: 14 }}>
        {link("← Voltar", () =>
          stage === "email"
            ? onBack()
            : navigate(stage === "reset" ? "signin" : "email"),
        )}
        <Text
          accessibilityRole="header"
          style={[
            text,
            {
              fontSize: theme.typography.heading,
              lineHeight: Math.ceil(theme.typography.body * 2.25),
              fontWeight: "700",
              letterSpacing: -0.5,
            },
          ]}
        >
          {stage === "email"
            ? "Seu e-mail"
            : stage === "signin"
              ? "Sua senha"
              : stage === "signup"
                ? "Criar conta de responsável"
                : "Recuperar senha"}
        </Text>
        {stage === "email" || stage === "reset" ? (
          field("email", "E-mail")
        ) : (
          <View style={{ gap: 0 }}>
            <Text
              style={[
                text,
                {
                  fontSize: Math.round(theme.typography.body * 0.875),
                  color: theme.colors.muted,
                },
              ]}
            >
              {fields.email.trim()}
            </Text>
            {link("Alterar e-mail", () => navigate("email"))}
          </View>
        )}
        {stage === "signup" && field("name", "Seu nome")}
        {(stage === "signin" || stage === "signup") && (
          <>
            {field("password", "Senha", true)}
            {stage === "signup" && (
              <>
                <Text
                  style={[
                    text,
                    {
                      fontSize: theme.typography.caption,
                      lineHeight: Math.ceil(theme.typography.body * 1.125),
                      color: theme.colors.muted,
                    },
                  ]}
                >
                  Use pelo menos 8 caracteres.
                </Text>
                {field("confirmation", "Confirmar senha", true)}
              </>
            )}
            {link(shown ? "Ocultar senha" : "Mostrar senha", () =>
              setShown((v) => !v),
            )}
          </>
        )}
        {stage !== "email" && !supabase && (
          <Text
            style={[
              text,
              {
                fontSize: Math.round(theme.typography.body * 0.8125),
                lineHeight: Math.ceil(theme.typography.body * 1.25),
                color: theme.colors.muted,
              },
            ]}
          >
            O acesso por conta ainda não está habilitado neste ambiente.
          </Text>
        )}
        <AuthProviderButton
          theme={theme}
          label={
            stage === "email"
              ? "Continuar"
              : stage === "signin"
                ? "Entrar"
                : stage === "signup"
                  ? "Criar conta"
                  : "Enviar recuperação"
          }
          loading={busy}
          disabled={stage !== "email" && !supabase}
          onPress={() => (stage === "email" ? emailStep("signin") : submit())}
        />
        {!!note && (
          <Text
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            style={[
              text,
              {
                fontSize: Math.round(theme.typography.body * 0.875),
                lineHeight: Math.ceil(theme.typography.body * 1.375),
              },
            ]}
          >
            {note}
          </Text>
        )}
        {stage === "email" &&
          link("Criar conta com este e-mail", () => emailStep("signup"))}
        {stage === "signin" && (
          <View style={{ gap: 0 }}>
            {link("Esqueci minha senha", () => navigate("reset"))}
            {link("Criar conta com este e-mail", () => navigate("signup"))}
          </View>
        )}
        {stage === "signup" && link("Já tenho conta", () => navigate("signin"))}
        {stage === "reset" &&
          link("Voltar para entrar", () => navigate("signin"))}
      </View>
    </AuthTransition>
  );
}
