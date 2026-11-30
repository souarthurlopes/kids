import React, { useEffect, useState } from "react";
import { View, Pressable } from "react-native";
import { useLocalSearchParams } from "expo-router";
import * as Speech from "expo-speech";
import { useApp } from "../src/context/AppContext";
import { kindnessScenes, routine } from "../src/data/content";
import { Page, Card, Title, Txt, Button, s, brand } from "../src/components/UI";
export default function Activities() {
  const { tab: initialTab } = useLocalSearchParams<{ tab?: string }>();
  const a = useApp();
  const [tab, setTab] = useState(initialTab === "routine" ? "routine" : "game"),
    [step, setStep] = useState(0),
    [answer, setAnswer] = useState<number>(),
    [finished, setFinished] = useState(false),
    [notice, setNotice] = useState(""),
    [checked, setChecked] = useState<string[]>([]);
  const scene = kindnessScenes[step];
  useEffect(
    () => () => {
      Speech.stop();
    },
    [],
  );
  return (
    <Page title="Descobrir no meu tempo 🚀">
      <View style={s.row}>
        <Button
          label="Jardim da bondade"
          secondary={tab !== "game"}
          onPress={() => setTab("game")}
        />
        <Button
          label="Minha rotina"
          secondary={tab !== "routine"}
          onPress={() => setTab("routine")}
        />
      </View>
      <Button
        label="Ouvir instruções"
        secondary
        onPress={() => {
          Speech.stop();
          Speech.speak(tab === "game" ? scene.question : routine.join(". "), {
            language: "pt-BR",
            rate: a.settings.rate,
            onError: () =>
              setNotice("A voz não está disponível neste dispositivo."),
          });
        }}
      />
      <Button
        label="Parar leitura"
        secondary
        onPress={() => {
          Speech.stop();
        }}
      />
      {tab === "game" &&
        (finished ? (
          <Card style={{ backgroundColor: brand.tints.yellow }}>
            <Title>Seu jardim ganhou carinho! 🌻</Title>
            <Txt>
              Você descobriu formas de acolher, cuidar e ajudar. Que tal
              praticar com sua família?
            </Txt>
            <Button
              label="Brincar de novo"
              onPress={() => {
                setStep(0);
                setAnswer(undefined);
                setFinished(false);
                setNotice("");
              }}
            />
          </Card>
        ) : (
          <Card>
            <Txt style={s.label}>UMA ESCOLHA DE CADA VEZ · {step + 1} DE 3</Txt>
            <Title>{scene.title}</Title>
            <Txt>{scene.question}</Txt>
            {scene.options.map((v, i) => (
              <Button
                key={v}
                label={v}
                secondary={answer !== i}
                onPress={() => {
                  setAnswer(i);
                  setNotice(
                    i === scene.answer
                      ? "Uma atitude de amor faz diferença. 💛"
                      : "Vamos pensar em uma escolha que acolha e ajude?",
                  );
                }}
              />
            ))}
            {answer === scene.answer && (
              <Button
                label={
                  step === 2 ? "Guardar minha descoberta" : "Próxima descoberta"
                }
                onPress={() => {
                  if (step < 2) {
                    setStep((v) => v + 1);
                    setAnswer(undefined);
                    setNotice("");
                  } else
                    a.complete("kindness-garden")
                      .then(() => setFinished(true))
                      .catch((e) => setNotice(e.message));
                }}
              />
            )}
          </Card>
        ))}
      {tab === "routine" && (
        <>
          <Txt>
            Esta é uma sugestão de rotina. Tudo bem pedir uma pausa. As
            marcações ficam nesta visita.
          </Txt>
          {routine.map((item) => (
            <Pressable
              key={item}
              accessibilityRole="checkbox"
              accessibilityLabel={item}
              accessibilityState={{ checked: checked.includes(item) }}
              aria-checked={checked.includes(item)}
              onPress={() =>
                setChecked((v) =>
                  v.includes(item) ? v.filter((x) => x !== item) : [...v, item],
                )
              }
            >
              <Card
                style={{
                  backgroundColor: checked.includes(item)
                    ? brand.tints.turquoise
                    : "white",
                }}
              >
                <Txt style={{ fontWeight: "800", fontSize: 19 }}>
                  {checked.includes(item) ? "✓" : "○"} {item}
                </Txt>
              </Card>
            </Pressable>
          ))}
          <Button
            label="Começar uma nova rotina"
            secondary
            onPress={() => setChecked([])}
          />
        </>
      )}
      <Txt accessibilityLiveRegion="polite">{notice}</Txt>
    </Page>
  );
}
