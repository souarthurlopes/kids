import React, { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TextInput,
  View,
} from "react-native";
import { router } from "expo-router";
import { BrandLogo } from "../src/components/BrandLogo";
import { Button, Card, Title, Txt, s, brand } from "../src/components/UI";
import { useApp } from "../src/context/AppContext";
import { supabase } from "../src/services/supabase";
import {
  childAuthConfigured,
  loginChild,
  normalizeUsername,
  usernamePattern,
} from "../src/features/childAuth/service";
export default function ChildLogin() {
  const a = useApp();
  const [username, setUsername] = useState(""),
    [password, setPassword] = useState(""),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState("");
  async function submit() {
    setNotice("");
    if (!usernamePattern.test(normalizeUsername(username)) || !password) {
      setNotice(
        "Preencha seu usuário e sua senha. Peça ajuda ao responsável se precisar.",
      );
      return;
    }
    setBusy(true);
    let attached = false;
    try {
      await loginChild(normalizeUsername(username), password);
      attached = true;
      await a.loadAccount();
      setPassword("");
      router.replace("/");
    } catch (error) {
      setPassword("");
      if (attached && supabase) {
        await supabase.rpc("logout_child_session").then(
          () => {},
          () => {},
        );
        await supabase.auth.signOut({ scope: "local" }).catch(() => {});
      }
      setNotice(
        error instanceof Error ? error.message : "Não foi possível entrar.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={{ flex: 1, backgroundColor: brand.background }}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: "center",
          padding: 20,
          gap: 16,
          width: "100%",
          maxWidth: 460,
          alignSelf: "center",
        }}
      >
        <BrandLogo />
        <View style={{ gap: 6 }}>
          <Title>Meu espaço Kids</Title>
          <Txt>
            Use o usuário e a senha que seu responsável criou para você.
          </Txt>
        </View>
        <Card>
          <Txt style={{ fontWeight: "700" }}>Usuário</Txt>
          <TextInput
            accessibilityLabel="Usuário da criança"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="username"
            textContentType="username"
            maxLength={24}
            editable={!busy}
            value={username}
            onChangeText={setUsername}
            style={s.input}
            returnKeyType="next"
          />
          <Txt style={{ fontWeight: "700" }}>Senha</Txt>
          <TextInput
            accessibilityLabel="Senha da criança"
            secureTextEntry
            autoComplete="current-password"
            textContentType="password"
            maxLength={128}
            editable={!busy}
            value={password}
            onChangeText={setPassword}
            style={s.input}
            returnKeyType="go"
            onSubmitEditing={() => {
              if (!busy && childAuthConfigured) void submit();
            }}
          />
          <Button
            label={busy ? "Entrando…" : "Entrar no meu espaço"}
            disabled={busy || !childAuthConfigured}
            onPress={() => void submit()}
          />
          {!!notice && <Txt accessibilityRole="alert">{notice}</Txt>}
          <Txt style={s.muted}>
            Esqueceu a senha? Peça ao seu responsável para criar uma nova.
          </Txt>
          {!childAuthConfigured && (
            <Txt style={s.muted}>
              O login infantil ainda não está disponível. A demonstração
              continua acessível pela tela inicial.
            </Txt>
          )}
        </Card>
        {a.role !== "child" && (
          <Button
            label="Voltar"
            secondary
            onPress={() =>
              router.canGoBack() ? router.back() : router.replace("/auth")
            }
          />
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
