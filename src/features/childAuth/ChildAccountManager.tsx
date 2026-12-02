import React, { useCallback, useState } from "react";
import { Alert, Platform, TextInput, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { Button, Card, Title, Txt, s } from "../../components/UI";
import { useApp } from "../../context/AppContext";
import {
  ChildAccessInfo,
  childAccess,
  childAuthConfigured,
  normalizeUsername,
  usernamePattern,
  validChildPassword,
} from "./service";
const labels = {
  pending: "Criação pendente",
  active: "Acesso ativo",
  blocked: "Acesso bloqueado",
  resetting: "Redefinição pendente",
};
export function ChildAccountManager({ childId }: { childId: string }) {
  const a = useApp();
  const [loaded, setLoaded] = useState(false);
  const [account, setAccount] = useState<ChildAccessInfo | null>(null),
    [loading, setLoading] = useState(true),
    [busy, setBusy] = useState(false),
    [username, setUsername] = useState(""),
    [password, setPassword] = useState(""),
    [confirmation, setConfirmation] = useState(""),
    [notice, setNotice] = useState("");
  const available =
    childAuthConfigured && !a.demo && a.role === "parent" && !!childId;
  const refresh = useCallback(
    async (clearNotice = true) => {
      if (!available) {
        setLoading(false);
        return false;
      }
      if (clearNotice) setNotice("");
      setLoading(true);
      try {
        const data = await childAccess("list", { childId });
        setAccount(data.account);
        setLoaded(true);
        return true;
      } catch (e) {
        setLoaded(false);
        setNotice(
          e instanceof Error ? e.message : "Não foi possível consultar.",
        );
      } finally {
        setLoading(false);
      }
    },
    [available, childId],
  );
  useFocusEffect(
    useCallback(() => {
      void refresh();
      return () => {
        setPassword("");
        setConfirmation("");
      };
    }, [refresh]),
  );
  if (a.role !== "parent") return null;
  async function run(action: string) {
    setNotice("");
    if (
      (action === "create" || action === "reset") &&
      (!validChildPassword(password) || password !== confirmation)
    ) {
      setNotice("Use de 8 a 128 caracteres e confirme a mesma senha.");
      return;
    }
    if (
      action === "create" &&
      !usernamePattern.test(normalizeUsername(username))
    ) {
      setNotice(
        "O usuário precisa ter de 3 a 24 letras minúsculas, números, ponto ou sublinhado.",
      );
      return;
    }
    setBusy(true);
    try {
      await childAccess(action, {
        childId,
        ...(action === "create"
          ? { username: normalizeUsername(username) }
          : {}),
        ...(["create", "reset"].includes(action) ? { password } : {}),
      });
      setPassword("");
      setConfirmation("");
      const updated = await refresh(false);
      setNotice(
        !updated
          ? "Acesso alterado. Atualize para consultar o resultado."
          : action === "create"
            ? "Acesso criado. Compartilhe o usuário e a senha com sua criança."
            : "Acesso atualizado.",
      );
    } catch (e) {
      setPassword("");
      setConfirmation("");
      setNotice(e instanceof Error ? e.message : "Não foi possível atualizar.");
      await refresh(false);
    } finally {
      setBusy(false);
    }
  }
  function confirm(action: string) {
    const message =
      action === "block"
        ? "Bloquear o login e encerrar os acessos atuais desta criança?"
        : "Desconectar os acessos atuais? A criança precisará entrar novamente.";
    if (Platform.OS === "web") {
      if (globalThis.confirm(message)) void run(action);
    } else
      Alert.alert("Acesso da criança", message, [
        { text: "Cancelar", style: "cancel" },
        { text: "Confirmar", onPress: () => void run(action) },
      ]);
  }
  return (
    <Card>
      <Title>Acesso da criança</Title>
      <Txt>Usuário e senha próprios, sem exigir um e-mail da criança.</Txt>
      {!available ? (
        <Txt style={s.muted}>
          {a.demo
            ? "Na demonstração, não criamos contas nem guardamos senhas. O cadastro de acesso infantil será feito na conta real do responsável."
            : !childId
              ? "Cadastre e selecione uma criança primeiro."
              : "O cadastro de acesso infantil ainda não está habilitado neste ambiente."}
        </Txt>
      ) : loading ? (
        <Txt accessibilityLiveRegion="polite">Consultando acesso…</Txt>
      ) : !loaded ? (
        <Button
          label="Consultar acesso"
          secondary
          onPress={() => void refresh()}
        />
      ) : (
        <>
          {account ? (
            <>
              <Txt style={{ fontWeight: "800" }}>
                Usuário: {account.username}
              </Txt>
              <Txt>{labels[account.state]}</Txt>
            </>
          ) : (
            <>
              <Txt style={{ fontWeight: "700" }}>Nome de usuário</Txt>
              <TextInput
                accessibilityLabel="Usuário para a criança"
                autoCapitalize="none"
                autoCorrect={false}
                maxLength={24}
                editable={!busy}
                value={username}
                onChangeText={setUsername}
                style={s.input}
              />
              <Txt style={s.muted}>
                Prefira um apelido, sem o nome completo. O usuário deve ser
                único no Power Kids.
              </Txt>
            </>
          )}
          {account?.state !== "pending" && (
            <>
              <TextInput
                accessibilityLabel={
                  account ? "Nova senha da criança" : "Criar senha da criança"
                }
                placeholder={account ? "Nova senha" : "Senha"}
                autoComplete="new-password"
                secureTextEntry
                maxLength={128}
                editable={!busy}
                value={password}
                onChangeText={setPassword}
                style={s.input}
              />
              <TextInput
                accessibilityLabel="Confirmar senha da criança"
                placeholder="Confirmar senha"
                secureTextEntry
                autoComplete="new-password"
                maxLength={128}
                editable={!busy}
                value={confirmation}
                onChangeText={setConfirmation}
                style={s.input}
              />
              <Button
                label={
                  busy
                    ? "Salvando…"
                    : account
                      ? "Redefinir senha da criança"
                      : "Criar acesso da criança"
                }
                disabled={busy || loading}
                onPress={() => void run(account ? "reset" : "create")}
              />
            </>
          )}
          {!!account && account.state !== "pending" && (
            <View style={s.row}>
              <Button
                label={
                  account.state === "active"
                    ? "Bloquear acesso"
                    : "Liberar acesso"
                }
                secondary
                disabled={busy || account.state === "resetting"}
                onPress={() =>
                  account.state === "active"
                    ? confirm("block")
                    : void run("enable")
                }
              />
              <Button
                label="Desconectar aparelhos"
                secondary
                disabled={busy}
                onPress={() => confirm("disconnect")}
              />
            </View>
          )}
          <Button
            label="Atualizar acesso"
            secondary
            disabled={busy || loading}
            onPress={() => void refresh()}
          />
          <Txt style={s.muted}>
            Redefinir a senha ou bloquear o acesso encerra as permissões das
            sessões anteriores. A senha atual nunca é exibida.
          </Txt>
        </>
      )}
      {!!notice && <Txt accessibilityRole="alert">{notice}</Txt>}
    </Card>
  );
}
