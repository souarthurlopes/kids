import React, { useState, useEffect } from "react";
import { router, useLocalSearchParams } from "expo-router";
import * as Speech from "expo-speech";
import { useApp } from "../src/context/AppContext";
import { lessons, completionKey } from "../src/data/content";
import { Page, Card, Title, Txt, Button } from "../src/components/UI";
export default function Lesson() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const l = lessons.find((l) => l.id === id);
  const a = useApp();
  const [answer, setAnswer] = useState<number>(),
    [notice, setNotice] = useState("");
  useEffect(
    () => () => {
      Speech.stop();
    },
    [],
  );
  if (!l)
    return (
      <Page>
        <Txt>Lição não encontrada.</Txt>
      </Page>
    );
  return (
    <Page>
      <Card style={{ backgroundColor: l.color }}>
        {!a.settings.quiet && (
          <Txt style={{ fontSize: 58, lineHeight: 75 }}>{l.emoji}</Txt>
        )}
        <Title>{l.title}</Title>
        <Txt>{l.reference} • Reconto infantil</Txt>
        <Button
          label="Ler passagem na Bíblia"
          secondary
          onPress={() =>
            router.push({
              pathname: "/bible",
              params: {
                book: l.scripture.bookId,
                chapter: String(l.scripture.chapter),
                from:
                  "verseStart" in l.scripture
                    ? String(l.scripture.verseStart)
                    : undefined,
                to:
                  "verseEnd" in l.scripture
                    ? String(l.scripture.verseEnd)
                    : undefined,
              },
            })
          }
        />
      </Card>
      <Card>
        <Txt style={{ fontSize: 20, lineHeight: 32 }}>{l.story}</Txt>
        <Button
          label="Ouvir a história"
          secondary
          onPress={() => {
            Speech.stop();
            Speech.speak(l.story, {
              language: "pt-BR",
              rate: a.settings.rate,
              voice: a.settings.voice,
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
      </Card>
      <Card>
        <Title>Vamos pensar juntos?</Title>
        <Txt>{l.question}</Txt>
        {l.options.map((v, i) => (
          <Button
            key={v}
            label={v}
            secondary={answer !== i}
            onPress={() => {
              setAnswer(i);
              setNotice(
                i === l.answer
                  ? "Isso mesmo! Que boa descoberta. 💛"
                  : "Você pode reler a história e tentar de novo.",
              );
            }}
          />
        ))}
      </Card>
      <Card>
        <Title>Leve o amor para casa</Title>
        <Txt>{l.activity}</Txt>
        <Button
          label={
            a.done.includes(completionKey(a.selected, l.id))
              ? "✓ Lição concluída"
              : "Concluir minha descoberta"
          }
          onPress={() => {
            if (answer !== l.answer) {
              setNotice("Explore a pergunta antes de concluir. Sem pressa!");
              return;
            }
            a.complete(l.id)
              .then(() => setNotice("Descoberta registrada! 🌟"))
              .catch((e) => setNotice(e.message));
          }}
        />
        <Txt accessibilityLiveRegion="polite">{notice}</Txt>
      </Card>
    </Page>
  );
}
