import React from "react";
import { View } from "react-native";
import type { ArtworkProps } from "./theme";
/** Composição original em formas nativas: páginas, caminho e três pessoas.
 * Não usa fotos de banco, emojis ou recursos externos. */
export function PowerKidsArtwork({ width, height, colors: c }: ArtworkProps) {
  const scale = Math.min(width / 390, height / 300);
  return (
    <View
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width,
        height,
        overflow: "hidden",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <View
        style={{
          width: 390,
          height: 300,
          transform: [{ scale }],
          position: "absolute",
          left: (width - 390) / 2,
          top: (height - 300) / 2,
        }}
      >
        <View
          style={{
            position: "absolute",
            width: 340,
            height: 240,
            borderRadius: 180,
            backgroundColor: c.sky,
            left: 28,
            top: 12,
            transform: [{ rotate: "-9deg" }],
          }}
        />
        <View
          style={{
            position: "absolute",
            width: 78,
            height: 78,
            borderRadius: 40,
            backgroundColor: "#F9DA89",
            right: 34,
            top: 14,
          }}
        />
        <View
          style={{
            position: "absolute",
            width: 50,
            height: 50,
            borderRadius: 25,
            backgroundColor: c.yellow,
            right: 48,
            top: 28,
          }}
        />
        {[
          { left: 48, top: 46, width: 82 },
          { left: 244, top: 85, width: 66 },
        ].map((cloud, i) => (
          <View
            key={i}
            style={{
              position: "absolute",
              ...cloud,
              height: 17,
              borderRadius: 20,
              backgroundColor: "#F5F6EE",
              opacity: 0.85,
            }}
          />
        ))}
        <View
          style={{
            position: "absolute",
            width: 390,
            height: 152,
            borderRadius: 190,
            backgroundColor: "#CBDCCC",
            left: -58,
            top: 209,
            transform: [{ rotate: "12deg" }],
          }}
        />
        <View
          style={{
            position: "absolute",
            width: 340,
            height: 158,
            borderRadius: 180,
            backgroundColor: "#D8E3D2",
            left: 132,
            top: 203,
            transform: [{ rotate: "-16deg" }],
          }}
        />
        <View
          style={{
            position: "absolute",
            width: 90,
            height: 167,
            borderRadius: 100,
            backgroundColor: "#E7D4AE",
            left: 160,
            top: 213,
            transform: [{ rotate: "22deg" }],
          }}
        />
        <View
          style={{
            position: "absolute",
            width: 208,
            height: 109,
            borderRadius: 24,
            backgroundColor: "#C7C5B7",
            left: 91,
            top: 122,
            transform: [{ rotate: "-7deg" }],
          }}
        />
        <View
          style={{
            position: "absolute",
            width: 102,
            height: 119,
            borderTopLeftRadius: 16,
            borderBottomLeftRadius: 22,
            borderTopRightRadius: 5,
            backgroundColor: "#F9F1DD",
            left: 96,
            top: 100,
            transform: [{ rotate: "-7deg" }],
          }}
        />
        <View
          style={{
            position: "absolute",
            width: 102,
            height: 119,
            borderTopRightRadius: 16,
            borderBottomRightRadius: 22,
            borderTopLeftRadius: 5,
            backgroundColor: "#FFF8E8",
            left: 195,
            top: 101,
            transform: [{ rotate: "7deg" }],
          }}
        />
        <View
          style={{
            position: "absolute",
            width: 3,
            height: 108,
            borderRadius: 2,
            backgroundColor: "#C8BFA9",
            left: 193,
            top: 109,
          }}
        />
        <View
          style={{
            position: "absolute",
            width: 8,
            height: 40,
            borderRadius: 2,
            backgroundColor: c.purple,
            left: 144,
            top: 121,
            transform: [{ rotate: "-7deg" }],
          }}
        />
        <View
          style={{
            position: "absolute",
            width: 27,
            height: 8,
            borderRadius: 2,
            backgroundColor: c.purple,
            left: 135,
            top: 133,
            transform: [{ rotate: "-7deg" }],
          }}
        />
        {[0, 1, 2, 3].map((i) => (
          <View
            key={i}
            style={{
              position: "absolute",
              width: i === 3 ? 41 : 56,
              height: 3,
              borderRadius: 2,
              backgroundColor: "#C6BAA1",
              left: 219,
              top: 128 + i * 15,
              transform: [{ rotate: "7deg" }],
            }}
          />
        ))}
        {[
          { x: 126, y: 236, size: 24, skin: "#754B39", shirt: c.teal },
          { x: 174, y: 242, size: 20, skin: "#B9794D", shirt: c.red },
          { x: 211, y: 235, size: 25, skin: "#DAA173", shirt: c.purple },
        ].map((p, i) => (
          <View
            key={i}
            style={{
              position: "absolute",
              left: p.x,
              top: p.y,
              width: p.size + 8,
              height: 65,
            }}
          >
            <View
              style={{
                width: p.size,
                height: p.size,
                borderRadius: p.size / 2,
                backgroundColor: p.skin,
                alignSelf: "center",
              }}
            />
            <View
              style={{
                marginTop: 3,
                width: p.size + 8,
                height: 40,
                borderTopLeftRadius: 20,
                borderTopRightRadius: 20,
                borderBottomLeftRadius: 8,
                borderBottomRightRadius: 8,
                backgroundColor: p.shirt,
                transform: [
                  { rotate: i === 0 ? "-7deg" : i === 2 ? "7deg" : "0deg" },
                ],
              }}
            />
          </View>
        ))}
        {[
          { x: 32, y: 208, color: c.teal },
          { x: 326, y: 224, color: c.purple },
          { x: 72, y: 266, color: c.teal },
        ].map((p, i) => (
          <View key={i} style={{ position: "absolute", left: p.x, top: p.y }}>
            <View
              style={{
                width: 3,
                height: 40,
                backgroundColor: "#648D72",
                left: 15,
              }}
            />
            <View
              style={{
                position: "absolute",
                width: 25,
                height: 12,
                borderRadius: 18,
                backgroundColor: p.color,
                top: 6,
                left: -2,
                transform: [{ rotate: "35deg" }],
              }}
            />
            <View
              style={{
                position: "absolute",
                width: 25,
                height: 12,
                borderRadius: 18,
                backgroundColor: p.color,
                top: 18,
                left: 13,
                transform: [{ rotate: "-35deg" }],
              }}
            />
          </View>
        ))}
        <View
          style={{
            position: "absolute",
            width: 8,
            height: 8,
            backgroundColor: c.yellow,
            transform: [{ rotate: "45deg" }],
            left: 78,
            top: 90,
          }}
        />
      </View>
    </View>
  );
}
