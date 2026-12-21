import React from "react";
import {
  Image,
  ImageSourcePropType,
  View,
  useWindowDimensions,
} from "react-native";

const originalLogo = require("../../assets/brand/power-kids-original.jpeg");

type Props = {
  /** Opcional: por padrão usa a logo original recebida no ZIP. */
  source?: ImageSourcePropType;
  compact?: boolean;
};

/** Exibe a marca completa, sem recorte, distorção ou substituição tipográfica. A fusão escura integra o fundo claro do JPEG à superfície neutra. */
export function BrandLogo({ source = originalLogo, compact = false }: Props) {
  const { width } = useWindowDimensions();
  const logoWidth = Math.min(compact ? 128 : 280, Math.max(120, width - 48));
  return (
    <View
      style={{
        maxWidth: "100%",
        alignSelf: "flex-start",
        mixBlendMode: "darken",
        filter: "brightness(1.06) contrast(1.08)",
      }}
    >
      <Image
        source={source}
        accessibilityLabel="Power Kids"
        accessible
        resizeMode="contain"
        style={{
          width: logoWidth,
          height: (logoWidth * 9) / 16,
          maxWidth: "100%",
        }}
      />
    </View>
  );
}
