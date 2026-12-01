import React from "react";
import { View } from "react-native";
import { Redirect } from "expo-router";
import { useApp } from "../src/context/AppContext";
import { ChildHistory } from "../src/components/ChildHistory";
import { Button, Page, Txt, s } from "../src/components/UI";
export default function History() {
  const a = useApp();
  if (a.role === "teacher") return <Redirect href="/classroom" />;
  return (
    <Page title="Crescer com cuidado 🌱">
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
    </Page>
  );
}
