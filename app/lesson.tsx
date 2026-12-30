import React, { useEffect, useState, useCallback } from "react";
import { router, useLocalSearchParams, useFocusEffect } from "expo-router";
import * as Speech from "expo-speech";
import { useApp } from "../src/context/AppContext";
import { completionKey } from "../src/data/content";
import { formatLessonReference } from "../src/types/lessons";
import { Page, Card, Title, Txt, Button, brand } from "../src/components/UI";
export default function Lesson() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const a = useApp();
  const l = (a.role === "teacher" ? a.lessonPlans : a.publishedLessons).find(
    (p) => p.id === id,
  );
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const completed = !!l && a.done.includes(completionKey(a.selected, l.id));
  useFocusEffect(
    useCallback(() => {
      let active = true;
      a.refreshLessons().catch((e) => {
        if (active) setNotice(e.message);
      });
      return () => {
        active = false;
      };
    }, [a.refreshLessons]),
  );
  useEffect(
    () => () => {
      Speech.stop();
    },
    [id],
  );
  if (!a.ready)
    return (
      <Page>
        <Txt>Carregando lição…</Txt>
      </Page>
    );
  if (!l)
    return (
      <Page>
        <Title>Lição indisponível</Title>
        <Txt>Esta lição não está publicada para a turma selecionada.</Txt>
      </Page>
    );
  return (
    <Page>
      <Card style={{ backgroundColor: brand.tints.blue }}>
        <Title>{l.title}</Title>
        <Txt>
          {l.published_at
            ? "Lição publicada para a turma"
            : "Rascunho • prévia do professor"}
        </Txt>
        {l.scripture && (
          <>
            <Txt>{formatLessonReference(l.scripture)}</Txt>
            <Button
              label="Ler passagem na Bíblia"
              secondary
              onPress={() =>
                router.push({
                  pathname: "/bible",
                  params: {
                    book: l.scripture!.bookId,
                    chapter: String(l.scripture!.chapter),
                    from: l.scripture!.verseStart
                      ? String(l.scripture!.verseStart)
                      : undefined,
                    to: l.scripture!.verseEnd
                      ? String(l.scripture!.verseEnd)
                      : undefined,
                  },
                })
              }
            />
          </>
        )}
      </Card>
      <Card>
        <Txt style={{ fontSize: 20, lineHeight: 32 }}>{l.body}</Txt>
        <Button
          label="Ouvir a lição"
          secondary
          onPress={() => {
            Speech.stop();
            Speech.speak(l.body, {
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
      {!!l.activity && (
        <Card>
          <Title>Vamos praticar?</Title>
          <Txt>{l.activity}</Txt>
        </Card>
      )}
      {a.role !== "teacher" && (
        <Button
          label={
            saving
              ? "Salvando descoberta…"
              : completed
                ? "Lição concluída"
                : "Concluir lição"
          }
          icon={completed ? "checkmark-circle-outline" : "checkmark-outline"}
          loading={saving}
          disabled={completed || !a.selected}
          onPress={async () => {
            if (saving || completed) return;
            setSaving(true);
            try {
              await a.complete(l.id);
              setNotice("Lição concluída! Cada descoberta importa.");
            } catch (e) {
              setNotice(
                e instanceof Error
                  ? e.message
                  : "Não foi possível salvar. Tente novamente.",
              );
            } finally {
              setSaving(false);
            }
          }}
        />
      )}
      <Txt accessibilityLiveRegion="polite">{notice}</Txt>
    </Page>
  );
}
