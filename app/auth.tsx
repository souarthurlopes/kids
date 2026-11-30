import React, { useState } from "react";
import { TextInput } from "react-native";
import * as Linking from "expo-linking";
import { router } from "expo-router";
import { useApp } from "../src/context/AppContext";
import { supabase } from "../src/services/supabase";
import { Page, Card, Txt, Button, s } from "../src/components/UI";
export default function Auth() {
  const a = useApp();
  const [mode, setMode] = useState("login"),
    [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [name, setName] = useState(""),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false);
  async function submit() {
    if (!supabase) {
      setNotice("Configure o Supabase para habilitar contas reais.");
      return;
    }
    if (!email.includes("@") || (mode !== "reset" && password.length < 8)) {
      setNotice("Informe e-mail válido e senha com pelo menos 8 caracteres.");
      return;
    }
    setBusy(true);
    try {
      if (mode === "reset") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: Linking.createURL("/reset-password"),
        });
        if (error) throw error;
        setNotice("Se houver uma conta, você receberá instruções no e-mail.");
      } else if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { name } },
        });
        if (error) throw error;
        setNotice("Cadastro enviado. Confirme seu e-mail antes de entrar.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
        await a.loadAccount();
        router.replace("/");
      }
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Não foi possível acessar.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Page title="Bem-vindo à família Power Kids">
      <Card>
        <Txt>
          {mode === "login"
            ? "Entre para acompanhar suas descobertas"
            : mode === "reset"
              ? "Recuperar senha"
              : "Cadastro de responsável"}
        </Txt>
        {mode === "signup" && (
          <TextInput
            accessibilityLabel="Seu nome"
            placeholder="Seu nome"
            value={name}
            onChangeText={setName}
            style={s.input}
          />
        )}
        <TextInput
          accessibilityLabel="E-mail"
          placeholder="E-mail"
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
          style={s.input}
        />
        {mode !== "reset" && (
          <TextInput
            accessibilityLabel="Senha"
            placeholder="Senha"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
            style={s.input}
          />
        )}
        <Button
          label={
            mode === "login"
              ? "Entrar"
              : mode === "reset"
                ? "Enviar recuperação"
                : "Criar conta"
          }
          disabled={busy}
          onPress={submit}
        />
        <Txt accessibilityLiveRegion="polite">{notice}</Txt>
        <Button
          label="Criar conta de responsável"
          secondary
          onPress={() => setMode("signup")}
        />
        <Button
          label="Já tenho conta"
          secondary
          onPress={() => setMode("login")}
        />
        <Button
          label="Esqueci minha senha"
          secondary
          onPress={() => setMode("reset")}
        />
        <Button
          label="Explorar demonstração"
          secondary
          onPress={() => {
            a.enterDemo();
            router.replace("/");
          }}
        />
        <Txt>
          Professores são vinculados pela administração da instituição. Crianças
          usam a conta do responsável.
        </Txt>
      </Card>
    </Page>
  );
}
