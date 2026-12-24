import { Platform, ImageSourcePropType } from "react-native";
import type { ComponentType } from "react";
import { brand } from "../../theme/brand";
import { legalHttpsUrl, AuthMethod } from "./authModel";
import { PowerKidsArtwork } from "./PowerKidsArtwork";
export type AuthColors = {
  paper: string;
  ink: string;
  muted: string;
  primary: string;
  sky: string;
  teal: string;
  yellow: string;
  red: string;
  purple: string;
  line: string;
  error: string;
};
export type ArtworkProps = {
  width: number;
  height: number;
  colors: AuthColors;
};
export type AuthTheme = {
  name: string;
  logo: ImageSourcePropType;
  colors: AuthColors;
  typography: {
    family: string;
    body: number;
    caption: number;
    heading: number;
  };
  hero: {
    Artwork: ComponentType<ArtworkProps>;
    image?: ImageSourcePropType;
    portraitImage?: ImageSourcePropType;
    fullscreen?: boolean;
    imageDescription?: string;
    ratio: number;
  };
  providers: ReadonlyArray<{ id: AuthMethod; label: string; enabled: boolean }>;
  animation: { duration: number; distance: number; stagger: number };
  legal: { terms?: string; privacy?: string };
};
export const authTheme: AuthTheme = {
  name: "Power Kids",
  logo: require("../../../assets/brand/power-kids-original.jpeg"),
  colors: {
    paper: brand.background,
    ink: brand.ink,
    muted: brand.muted,
    primary: brand.primary,
    sky: "#D3E9EB",
    teal: brand.turquoise,
    yellow: brand.yellow,
    red: brand.red,
    purple: brand.purple,
    line: "#B9B0C1",
    error: "#9A203E",
  },
  typography: {
    family: Platform.select({
      ios: "System",
      android: "sans-serif",
      default: "system-ui",
    })!,
    body: 16,
    caption: 12,
    heading: 28,
  },
  hero: {
    Artwork: PowerKidsArtwork,
    image: require("../../../assets/brand/power-kids-cover-3d.png"),
    portraitImage: require("../../../assets/brand/power-kids-cover-portrait-3d.png"),
    fullscreen: true,
    imageDescription:
      "Três crianças em 3D compartilham uma Bíblia em um jardim acolhedor.",
    ratio: 0.54,
  },
  providers: [
    { id: "apple", label: "Continuar com Apple", enabled: false },
    { id: "google", label: "Continuar com Google", enabled: false },
    { id: "email", label: "Continuar com e-mail", enabled: true },
  ],
  animation: { duration: 320, distance: 8, stagger: 45 },
  legal: {
    terms: legalHttpsUrl(process.env.EXPO_PUBLIC_TERMS_URL),
    privacy: legalHttpsUrl(process.env.EXPO_PUBLIC_PRIVACY_URL),
  },
};
