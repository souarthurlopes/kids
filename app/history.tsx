import { useWindowDimensions } from "react-native";
import React from "react";
import { ScrollView, View } from "react-native";
import { router, Redirect } from "expo-router";
import { useApp } from "../src/context/AppContext";
import { ChildHistory } from "../src/components/ChildHistory";
import { Button, Title, Txt, s, palette } from "../src/components/UI";
export default function History() {
  const { width } = useWindowDimensions();
  const a = useApp();
  if (a.role === "teacher") return <Redirect href="/classroom" />;
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      style={{ backgroundColor: palette.cream }}
      contentContainerStyle={{
        padding: width < 600 ? 16 : 24,
        gap: width < 600 ? 16 : 20,
        maxWidth: 900,
        width: "100%",
        alignSelf: "center",
      }}
    >
      <Button
        label="← Voltar ao meu espaço"
        secondary
        onPress={() => router.back()}
      />
      <Title>Crescer com cuidado 🌱</Title>
      {a.demo && (
        <Txt>Demonstração • Registros fictícios salvos neste dispositivo.</Txt>
      )}
      <View style={s.row}>
        {a.children.map((child) => (
          <Button
            key={child.id}
            label={child.name}
            secondary={child.id !== a.selected}
            onPress={() => a.setSelected(child.id)}
          />
        ))}
      </View>
      <ChildHistory />
    </ScrollView>
  );
}
