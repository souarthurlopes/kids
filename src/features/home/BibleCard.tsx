import React from "react";
import { Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { Txt, brand } from "../../components/UI";
import { useApp } from "../../context/AppContext";

/** Original orbital composition echoes the rocket in the Power Kids logo. */
export function BibleCard() {
  const { settings } = useApp();
  const { width } = useWindowDimensions();
  const art =
    !settings.quiet && !settings.large && !settings.contrast && width >= 350;
  const ink = settings.contrast ? brand.ink : "white";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Abrir Bíblia"
      onPress={() => router.push("/bible")}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: settings.contrast ? "white" : "#49305D",
          borderWidth: settings.contrast ? 2 : 0,
          opacity: pressed ? 0.82 : 1,
        },
      ]}
    >
      <View style={{ flex: 1, minWidth: 0, gap: 7 }}>
        <Txt
          style={{
            fontSize: 10,
            lineHeight: 16,
            fontWeight: "800",
            letterSpacing: 1.8,
            color: settings.contrast ? ink : "#F8CD79",
          }}
        >
          TEMPO COM DEUS
        </Txt>
        <Txt
          accessibilityRole="header"
          style={{
            fontSize: 29,
            lineHeight: 35,
            fontWeight: "800",
            letterSpacing: -0.8,
            color: ink,
          }}
        >
          Minha Bíblia
        </Txt>
        <Txt
          style={{
            fontSize: 13,
            lineHeight: 19,
            color: settings.contrast ? ink : "#F0E7F6",
          }}
        >
          Leia ou ouça, no seu ritmo.
        </Txt>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            marginTop: 5,
          }}
        >
          <Txt style={{ fontSize: 13, fontWeight: "800", color: ink }}>
            Abrir Bíblia
          </Txt>
          <Ionicons
            name="arrow-forward"
            size={17}
            color={ink}
            accessible={false}
            aria-hidden
          />
        </View>
      </View>
      {art && (
        <View
          pointerEvents="none"
          accessible={false}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          aria-hidden
          style={styles.art}
        >
          <View style={styles.orbit} />
          <View style={styles.book}>
            <Ionicons name="book-outline" size={45} color="#49305D" />
          </View>
          <View style={styles.star}>
            <Ionicons name="sparkles" size={20} color={brand.yellow} />
          </View>
          <View style={styles.dot} />
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 172,
    padding: 20,
    borderRadius: 26,
    borderTopRightRadius: 48,
    borderColor: "black",
  },
  art: {
    width: 94,
    height: 120,
    alignItems: "center",
    justifyContent: "center",
  },
  orbit: {
    position: "absolute",
    width: 108,
    height: 76,
    borderRadius: 60,
    borderWidth: 1,
    borderColor: "#94759E",
    transform: [{ rotate: "-35deg" }],
  },
  book: {
    width: 76,
    height: 86,
    backgroundColor: "#FFE5A5",
    borderRadius: 22,
    borderTopRightRadius: 34,
    justifyContent: "center",
    alignItems: "center",
    transform: [{ rotate: "-10deg" }],
  },
  star: { position: "absolute", right: 0, top: 2 },
  dot: {
    position: "absolute",
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: brand.turquoise,
    left: 1,
    bottom: 10,
  },
});
