import React, { useEffect, useState } from "react";
import { View, Pressable, TextInput } from "react-native";
import * as Speech from "expo-speech";
import { router } from "expo-router";
import { useApp } from "../src/context/AppContext";
import { Button, Card, Page, Title, Txt, s, brand } from "../src/components/UI";
import {
  Feeling,
  feelings,
  updateError,
} from "../src/features/updates/updateModel";
import { sendDay } from "../src/features/updates/updateService";
export default function MyDay() {
  const a = useApp();
  const child = a.children.find((c) => c.id === a.selected);
  const hasClass = a.enrollments.some((e) => e.child_id === a.selected);
  const [mood, setMood] = useState<Feeling | null>(null),
    [body, setBody] = useState(""),
    [busy, setBusy] = useState(false),
    [sent, setSent] = useState(false),
    [notice, setNotice] = useState("");
  useEffect(
    () => () => {
      Speech.stop();
    },
    [],
  );
  if (a.role !== "child")
    return (
      <Page>
        <Txt>Este espaço é do Modo Kids.</Txt>
      </Page>
    );
  return (
    <Page title="Como foi seu dia?">
      {!a.ready ? (
        <Txt>Carregando…</Txt>
      ) : !child || !hasClass ? (
        <Card>
          <Txt>
            Quando você estiver em uma turma, poderá enviar seu relato aos
            professores. Peça ajuda a um adulto.
          </Txt>
        </Card>
      ) : sent ? (
        <Card style={{ backgroundColor: brand.tints.turquoise }}>
          <Title>Seu relato foi enviado</Title>
          <Txt>
            {a.demo
              ? "O relato ficou guardado neste aparelho para a tela dos professores."
              : "Os professores autorizados da sua turma poderão ler o que você contou."}
          </Txt>
          <Button
            label="Voltar ao meu espaço"
            onPress={() =>
              router.canGoBack() ? router.back() : router.replace("/")
            }
          />
        </Card>
      ) : (
        <>
          <Txt>
            Você pode escolher como se sente e escrever o que quiser contar aos
            professores.
          </Txt>
          <Txt style={{ fontWeight: "700", color: brand.primary }}>
            Depois de enviar, seu relato aparece apenas na área dos professores.
          </Txt>
          {a.demo && (
            <Txt style={s.muted}>
              Na demonstração, o relato fica neste aparelho e um adulto pode
              trocar entre os perfis de exemplo.
            </Txt>
          )}
          <Button
            label="Ouvir a pergunta"
            secondary
            onPress={() => {
              Speech.stop();
              Speech.speak(
                "Como foi seu dia? Você pode escolher como se sente e escrever o que quiser contar aos professores.",
                {
                  language: "pt-BR",
                  rate: a.settings.rate,
                  onError: () =>
                    setNotice(
                      "Não foi possível ouvir a pergunta neste aparelho.",
                    ),
                },
              );
            }}
          />
          <View style={s.row}>
            {feelings.map((f) => (
              <Pressable
                key={f.id}
                accessibilityRole="button"
                accessibilityLabel={`Me senti ${f.label.toLocaleLowerCase("pt-BR")}${mood === f.id ? ", selecionado" : ""}`}
                accessibilityState={{ selected: mood === f.id, disabled: busy }}
                disabled={busy}
                onPress={() => setMood(mood === f.id ? null : f.id)}
                style={({ pressed }) => ({
                  flexBasis: "45%",
                  flexGrow: 1,
                  padding: 12,
                  minHeight: 88,
                  borderRadius: 18,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: mood === f.id ? brand.tints.blue : "white",
                  borderWidth: 2,
                  borderColor: mood === f.id ? brand.primary : "transparent",
                  opacity: pressed ? 0.75 : 1,
                })}
              >
                {!a.settings.quiet && (
                  <Txt style={{ fontSize: 30, lineHeight: 38 }}>{f.icon}</Txt>
                )}
                <Txt style={{ fontWeight: "700" }}>{f.label}</Txt>
              </Pressable>
            ))}
          </View>
          <TextInput
            accessibilityLabel="Conte como foi seu dia"
            placeholder="Hoje eu…"
            autoCapitalize="sentences"
            multiline
            textAlignVertical="top"
            maxLength={1000}
            value={body}
            onChangeText={setBody}
            editable={!busy}
            style={[s.input, { minHeight: 140 }]}
          />
          <Txt style={s.muted}>
            Você pode enviar só o sentimento, só o texto ou os dois.{" "}
            {body.length}/1.000
          </Txt>
          <Button
            label={busy ? "Enviando…" : "Enviar para os professores"}
            disabled={busy}
            onPress={async () => {
              setBusy(true);
              setNotice("");
              Speech.stop();
              try {
                await sendDay(child.id, a.role, a.demo, mood, body);
                setBody("");
                setMood(null);
                setSent(true);
              } catch (e) {
                setNotice(updateError(e));
              } finally {
                setBusy(false);
              }
            }}
          />
          {!!notice && <Txt accessibilityRole="alert">{notice}</Txt>}
        </>
      )}
    </Page>
  );
}
