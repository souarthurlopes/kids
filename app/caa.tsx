import React, { useEffect, useState } from "react";
import {
  View,
  ScrollView,
  Pressable,
  TextInput,
  useWindowDimensions,
} from "react-native";
import * as Speech from "expo-speech";
import { cards, categories } from "../src/data/content";
import { useApp } from "../src/context/AppContext";
import { Page, Card, Title, Txt, Button, s, brand } from "../src/components/UI";
export default function CAA() {
  const a = useApp();
  const { width } = useWindowDimensions();
  const [category, setCategory] = useState("Todos"),
    [phrase, setPhrase] = useState<string[]>([]),
    [custom, setCustom] = useState(""),
    [customCategory, setCustomCategory] = useState(""),
    [notice, setNotice] = useState(""),
    [voices, setVoices] = useState<Speech.Voice[]>([]);
  useEffect(() => {
    Speech.getAvailableVoicesAsync()
      .then((v) => setVoices(v.filter((x) => x.language.startsWith("pt"))))
      .catch(() => {});
    return () => {
      Speech.stop();
    };
  }, []);
  function speak(text: string) {
    Speech.stop();
    Speech.speak(text, {
      language: "pt-BR",
      rate: a.settings.rate,
      voice: a.settings.voice,
      onError: () =>
        setNotice("Confira o som e as vozes instaladas no dispositivo."),
    });
  }
  const mobile = width < 600;
  const cardWidth = (Math.min(width, 1100) - (mobile ? 32 : 64) - 12) / 2;
  return (
    <Page title="Minha voz, do meu jeito 💬">
      <Txt>
        Toque em um cartão para falar. Junte cartões para formar uma frase.
      </Txt>
      <Card>
        <Txt
          accessibilityLiveRegion="polite"
          style={{ fontSize: 22, lineHeight: 32 }}
        >
          {phrase.join(" • ") || "O que você quer dizer?"}
        </Txt>
        <View style={s.row}>
          {[
            ["Falar frase", () => speak(phrase.join(". "))],
            ["Desfazer", () => setPhrase((v) => v.slice(0, -1))],
            ["Limpar", () => setPhrase([])],
            ["Parar voz", () => Speech.stop()],
          ].map(([label, fn]) => (
            <Button
              key={String(label)}
              label={String(label)}
              secondary={label !== "Falar frase"}
              style={{ flexBasis: "46%", flexGrow: 1, paddingHorizontal: 8 }}
              onPress={fn as () => void}
            />
          ))}
        </View>
      </Card>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={s.row}
      >
        {[...categories, ...a.settings.categories].map((c) => (
          <Button
            key={c}
            label={c}
            secondary={category !== c}
            onPress={() => setCategory(c)}
          />
        ))}
      </ScrollView>
      <View style={[s.row, { alignItems: "stretch" }]}>
        {[...cards, ...a.settings.cards]
          .filter((c) => category === "Todos" || c.category === category)
          .map((c) => (
            <Pressable
              key={c.id}
              accessibilityRole="button"
              accessibilityLabel={`Falar: ${c.label}`}
              onPress={() => {
                setPhrase((v) => [...v, c.label]);
                speak(c.label);
              }}
              style={{
                width: mobile ? cardWidth : 180,
                minHeight: 144,
                padding: 12,
                borderRadius: 22,
                backgroundColor: a.settings.contrast
                  ? "white"
                  : c.category === "Necessidades"
                    ? brand.tints.turquoise
                    : c.category === "Emoções"
                      ? brand.tints.yellow
                      : brand.tints.purple,
                borderWidth: a.settings.contrast ? 2 : 1,
                borderColor: a.settings.contrast ? "black" : brand.border,
                alignItems: "center",
                justifyContent: "center",
                gap: 10,
              }}
            >
              <Txt style={{ fontSize: 40, lineHeight: 54 }}>
                {a.settings.quiet ? "●" : c.emoji}
              </Txt>
              <Txt style={{ textAlign: "center", fontWeight: "800" }}>
                {c.label}
              </Txt>
            </Pressable>
          ))}
      </View>
      <Card>
        <Title>Ajustes de voz</Title>
        <View style={s.row}>
          {[0.65, 0.85, 1].map((rate) => (
            <Button
              key={rate}
              label={
                rate === 0.65
                  ? "Devagar"
                  : rate === 0.85
                    ? "Tranquila"
                    : "Normal"
              }
              secondary={a.settings.rate !== rate}
              onPress={() => a.updateSettings({ rate })}
            />
          ))}
        </View>
        <View style={s.row}>
          {voices.map((v) => (
            <Button
              key={v.identifier}
              label={v.name}
              secondary={v.identifier !== a.settings.voice}
              onPress={() => a.updateSettings({ voice: v.identifier })}
            />
          ))}
        </View>
        <Txt>Cartão personalizado</Txt>
        <TextInput
          accessibilityLabel="Texto do cartão personalizado"
          value={custom}
          onChangeText={setCustom}
          maxLength={80}
          style={s.input}
        />
        <Button
          label="Adicionar cartão"
          secondary
          onPress={() => {
            if (custom.trim()) {
              a.updateSettings({
                cards: [
                  ...a.settings.cards,
                  {
                    id: `custom-${Date.now()}`,
                    emoji: "💬",
                    label: custom.trim(),
                    category: category === "Todos" ? "Necessidades" : category,
                  },
                ],
              });
              setCustom("");
            }
          }}
        />
        <TextInput
          accessibilityLabel="Nome da nova categoria"
          placeholder="Nova categoria"
          value={customCategory}
          onChangeText={setCustomCategory}
          maxLength={35}
          style={s.input}
        />
        <Button
          label="Criar categoria"
          secondary
          onPress={() => {
            const v = customCategory.trim();
            if (v && ![...categories, ...a.settings.categories].includes(v)) {
              a.updateSettings({ categories: [...a.settings.categories, v] });
              setCategory(v);
              setCustomCategory("");
            }
          }}
        />
        <Txt style={s.muted}>
          As vozes dependem do dispositivo. Os cartões personalizados ficam
          salvos para esta criança.
        </Txt>
      </Card>
      {!!notice && <Txt accessibilityRole="alert">{notice}</Txt>}
    </Page>
  );
}
