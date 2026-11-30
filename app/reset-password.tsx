import React, { useEffect, useState } from "react";
import { TextInput } from "react-native";
import * as Linking from "expo-linking";
import { supabase } from "../src/services/supabase";
import { Page, Card, Txt, Button, s } from "../src/components/UI";
export default function Reset() {
  const url = Linking.useURL();
  const [valid, setValid] = useState(false),
    [password, setPassword] = useState(""),
    [notice, setNotice] = useState(
      "Abra o link de recuperação recebido no e-mail.",
    );
  useEffect(() => {
    if (!url || !supabase) return;
    const code = new URL(url).searchParams.get("code");
    if (code)
      supabase.auth.exchangeCodeForSession(code).then(({ error }) => {
        setValid(!error);
        setNotice(
          error ? "O link expirou ou não é válido." : "Informe sua nova senha.",
        );
      });
  }, [url]);
  return (
    <Page title="Uma nova senha">
      <Card>
        <Txt accessibilityLiveRegion="polite">{notice}</Txt>
        <TextInput
          accessibilityLabel="Nova senha"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
          style={s.input}
        />
        <Button
          label="Salvar nova senha"
          onPress={async () => {
            if (!valid || !supabase || password.length < 8) {
              setNotice(
                "Use um link válido e senha com pelo menos 8 caracteres.",
              );
              return;
            }
            const { error } = await supabase.auth.updateUser({ password });
            if (error) {
              setNotice(error.message);
              return;
            }
            await supabase.auth.signOut();
            setValid(false);
            setNotice("Senha alterada. Entre com a nova senha.");
          }}
        />
      </Card>
    </Page>
  );
}
