import React, { useState } from "react";
import { TextInput } from "react-native";
import { router } from "expo-router";
import { useApp } from "../src/context/AppContext";
import { Page, Card, Txt, Button, s } from "../src/components/UI";
export default function Gate() {
  const a = useApp();
  const [value, setValue] = useState(""),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <Page title="Espaço dos adultos">
      <Card>
        <Txt>
          {a.demo
            ? "Demonstração: peça a um adulto para responder. Quanto é 7 + 5?"
            : "Responsável, confirme sua senha."}
        </Txt>
        <TextInput
          accessibilityLabel={a.demo ? "Resposta" : "Senha do responsável"}
          secureTextEntry={!a.demo}
          value={value}
          onChangeText={setValue}
          style={s.input}
        />
        <Button
          label="Acessar espaço adulto"
          disabled={busy}
          onPress={async () => {
            setBusy(true);
            try {
              await a.unlockAdult(value);
              router.dismissTo("/");
            } catch (e) {
              setNotice(
                e instanceof Error ? e.message : "Não foi possível confirmar.",
              );
            } finally {
              setBusy(false);
            }
          }}
        />
        <Txt accessibilityLiveRegion="polite">{notice}</Txt>
      </Card>
    </Page>
  );
}
