import React, { useEffect, useRef, useState } from "react";
import {
  View,
  TextInput,
  Modal,
  FlatList,
  ActivityIndicator,
  Linking,
} from "react-native";
import { useLocalSearchParams } from "expo-router";
import * as Speech from "expo-speech";
import { useApp } from "../src/context/AppContext";
import { Page, Card, Title, Txt, Button, s, brand } from "../src/components/UI";
import { bibleBooks, BibleBookId } from "../src/data/bibleBooks";
import { bibleClient } from "../src/services/bible";
import {
  bibleEdition,
  BiblePassage,
  BibleReference,
  validateReference,
} from "../src/services/bibleClient";
export default function Bible() {
  const params = useLocalSearchParams<{
    book?: string;
    chapter?: string;
    from?: string;
    to?: string;
  }>();
  const a = useApp();
  const [bookId, setBookId] = useState<BibleBookId>(
    bibleBooks.find((b) => b.id === params.book)?.id || "GEN",
  );
  const [chapter, setChapter] = useState(params.chapter || "1");
  const [selection, setSelection] = useState<BibleReference>({
    bookId,
    chapter: Number(params.chapter || 1),
    verseStart: params.from ? Number(params.from) : undefined,
    verseEnd: params.to ? Number(params.to) : undefined,
  });
  const [passage, setPassage] = useState<BiblePassage>(),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [booksOpen, setBooksOpen] = useState(false),
    [query, setQuery] = useState(""),
    [retry, setRetry] = useState(0);
  const alive = useRef(0),
    speechRun = useRef(0);
  const selectedBook = bibleBooks.find((b) => b.id === bookId)!;
  useEffect(() => {
    const run = ++alive.current;
    setBusy(true);
    setPassage(undefined);
    setError("");
    speechRun.current++;
    Speech.stop();
    bibleClient
      .getPassage(selection, { refresh: retry > 0 })
      .then((result) => {
        if (run === alive.current) setPassage(result);
      })
      .catch((e) => {
        if (run === alive.current)
          setError(e instanceof Error ? e.message : "Passagem indisponível.");
      })
      .finally(() => {
        if (run === alive.current) setBusy(false);
      });
    return () => {
      alive.current++;
      speechRun.current++;
      Speech.stop();
    };
  }, [selection, retry]);
  function openChapter() {
    try {
      const ref = { bookId, chapter: Number(chapter) };
      validateReference(ref);
      setRetry(0);
      setSelection(ref);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Capítulo inválido.");
    }
  }
  function stop() {
    speechRun.current++;
    Speech.stop();
  }
  function speak() {
    if (!passage) return;
    stop();
    const run = speechRun.current;
    const chunks: string[] = [];
    for (const v of passage.verses) {
      const last = chunks.length - 1;
      if (last >= 0 && chunks[last].length + v.text.length < 2500)
        chunks[last] += " " + v.text;
      else chunks.push(v.text);
    }
    const next = (i: number) => {
      if (run !== speechRun.current || i >= chunks.length) return;
      Speech.speak(chunks[i], {
        language: "pt-BR",
        rate: a.settings.rate,
        voice: a.settings.voice,
        onDone: () => next(i + 1),
        onError: () =>
          setError("Não foi possível ouvir o texto neste dispositivo."),
      });
    };
    next(0);
  }
  return (
    <Page title="Bíblia">
      <Txt style={s.muted}>
        {bibleEdition.name} • {bibleEdition.language}
      </Txt>
      <Card>
        <View style={[s.row, { alignItems: "flex-end" }]}>
          <View style={{ flex: 1, minWidth: 120, gap: 6 }}>
            <Txt style={s.label}>LIVRO</Txt>
            <Button
              label={selectedBook.name}
              accessibilityLabel="Escolher livro da Bíblia"
              secondary
              icon="chevron-down"
              onPress={() => {
                setQuery("");
                setBooksOpen(true);
              }}
            />
          </View>
          <View style={{ width: 86, gap: 6 }}>
            <Txt style={s.label}>CAPÍTULO</Txt>
            <TextInput
              accessibilityLabel="Capítulo"
              keyboardType="number-pad"
              value={chapter}
              onChangeText={setChapter}
              maxLength={3}
              style={[s.input, { textAlign: "center", height: 50 }]}
            />
          </View>
        </View>
        <Button
          label="Abrir capítulo"
          icon="arrow-forward"
          disabled={busy}
          onPress={openChapter}
        />
        <Txt style={s.muted}>
          Escolha um livro e um capítulo. O texto bíblico mantém a redação da
          tradução indicada.
        </Txt>
      </Card>
      {busy && (
        <View accessibilityLiveRegion="polite" style={s.row}>
          <ActivityIndicator color={brand.primary} />
          <Txt>Buscando passagem…</Txt>
        </View>
      )}
      {!!error && (
        <Card>
          <Txt accessibilityRole="alert">{error}</Txt>
          <Button
            label="Tentar novamente"
            secondary
            disabled={busy}
            onPress={() => setRetry((v) => v + 1)}
          />
        </Card>
      )}
      {passage && (
        <>
          <Card>
            <Title>{passage.reference}</Title>
            {passage.cached && (
              <Txt accessibilityRole="alert">
                Sem atualização da API. Exibindo uma cópia salva neste
                dispositivo em{" "}
                {new Date(passage.savedAt).toLocaleString("pt-BR")}.
              </Txt>
            )}
            <View style={s.row}>
              <Button
                label="Ouvir"
                accessibilityLabel="Ouvir passagem"
                icon="volume-high-outline"
                secondary
                style={{ flex: 1 }}
                onPress={speak}
              />
              <Button
                label="Parar"
                accessibilityLabel="Parar leitura"
                icon="stop-outline"
                secondary
                style={{ flex: 1 }}
                onPress={stop}
              />
              {selection.verseStart !== undefined && (
                <Button
                  label="Ler capítulo completo"
                  secondary
                  onPress={() => {
                    setBookId(selection.bookId);
                    setChapter(String(selection.chapter));
                    setRetry(0);
                    setSelection({
                      bookId: selection.bookId,
                      chapter: selection.chapter,
                    });
                  }}
                />
              )}
            </View>
            {passage.verses.map((v) => (
              <Txt key={v.verse} style={{ fontSize: 19, lineHeight: 31 }}>
                <Txt
                  style={{
                    fontSize: 13,
                    fontWeight: "800",
                    color: brand.primary,
                  }}
                >
                  {v.verse}{" "}
                </Txt>
                {v.text}
              </Txt>
            ))}
          </Card>
          <View style={s.row}>
            <Button
              label="Anterior"
              accessibilityLabel="Capítulo anterior"
              icon="chevron-back"
              style={{ flex: 1 }}
              secondary
              disabled={busy || selection.chapter <= 1}
              onPress={() => {
                stop();
                setBookId(selection.bookId);
                setChapter(String(selection.chapter - 1));
                setRetry(0);
                setSelection({
                  bookId: selection.bookId,
                  chapter: selection.chapter - 1,
                });
              }}
            />
            <Button
              label="Próximo"
              accessibilityLabel="Próximo capítulo"
              icon="chevron-forward"
              style={{ flex: 1 }}
              secondary
              disabled={
                busy ||
                selection.chapter >=
                  bibleBooks.find((b) => b.id === selection.bookId)!.chapters
              }
              onPress={() => {
                stop();
                setBookId(selection.bookId);
                setChapter(String(selection.chapter + 1));
                setRetry(0);
                setSelection({
                  bookId: selection.bookId,
                  chapter: selection.chapter + 1,
                });
              }}
            />
          </View>
        </>
      )}
      <Txt style={s.muted}>
        Fonte: bible-api.com. {bibleEdition.license}. A disponibilidade depende
        do serviço.
      </Txt>
      <Button
        label="Ver fonte da passagem"
        secondary
        onPress={() =>
          Linking.openURL(passage?.sourceUrl || bibleEdition.source).catch(() =>
            setError("Não foi possível abrir a fonte."),
          )
        }
      />
      <Modal
        visible={booksOpen}
        animationType="none"
        onRequestClose={() => setBooksOpen(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: brand.background,
            padding: 20,
            paddingTop: 48,
            gap: 12,
          }}
        >
          <Title>Escolha um livro</Title>
          <TextInput
            accessibilityLabel="Buscar livro"
            placeholder="Buscar livro"
            value={query}
            onChangeText={setQuery}
            style={s.input}
          />
          <Button
            label="Fechar livros"
            secondary
            onPress={() => setBooksOpen(false)}
          />
          <FlatList
            keyboardShouldPersistTaps="handled"
            data={bibleBooks.filter((b) =>
              b.name
                .normalize("NFD")
                .replace(/[\u0300-\u036f]/g, "")
                .toLowerCase()
                .includes(
                  query
                    .normalize("NFD")
                    .replace(/[\u0300-\u036f]/g, "")
                    .toLowerCase(),
                ),
            )}
            keyExtractor={(b) => b.id}
            ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
            renderItem={({ item }) => (
              <Button
                label={item.name}
                secondary
                onPress={() => {
                  setBookId(item.id);
                  if (bookId !== item.id) setChapter("1");
                  setBooksOpen(false);
                }}
              />
            )}
          />
        </View>
      </Modal>
    </Page>
  );
}
