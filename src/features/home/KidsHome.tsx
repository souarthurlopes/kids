import React from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { useApp } from "../../context/AppContext";
import {
  ActionCard,
  ActionGrid,
} from "../../components/navigation/DashboardNavigation";
import { Txt, brand } from "../../components/UI";
import { BibleCard } from "./BibleCard";

export function KidsHome() {
  const { children, selected } = useApp();
  const child = children.find((c) => c.id === selected);
  return (
    <View style={{ gap: 12 }}>
      <BibleCard />
      <Txt
        accessibilityRole="header"
        style={{
          fontSize: 19,
          lineHeight: 27,
          fontWeight: "800",
          marginTop: 4,
        }}
      >
        O que vamos descobrir?
      </Txt>
      <ActionGrid>
        <ActionCard
          title="Meu dia"
          description="Como você está?"
          icon="happy-outline"
          tint={brand.tints.yellow}
          accessibilityLabel="Contar como foi meu dia"
          disabled={!child}
          onPress={() => router.push("/my-day")}
        />
        <ActionCard
          title="Minha voz"
          description="Um jeito de me expressar"
          icon="chatbubbles-outline"
          tint={brand.tints.turquoise}
          accessibilityLabel="Abrir comunicação CAA"
          onPress={() => router.push("/caa")}
        />
        <ActionCard
          title="Vamos brincar"
          description="Descobrir a bondade"
          icon="flower-outline"
          tint={brand.tints.red}
          accessibilityLabel="Abrir jardim da bondade"
          onPress={() => router.push("/kids-activities")}
        />
        <ActionCard
          title="Minha rotina"
          description="Uma coisa de cada vez"
          icon="sunny-outline"
          tint={brand.tints.blue}
          accessibilityLabel="Abrir minha rotina"
          onPress={() =>
            router.push({
              pathname: "/kids-activities",
              params: { tab: "routine" },
            })
          }
        />
      </ActionGrid>
    </View>
  );
}
