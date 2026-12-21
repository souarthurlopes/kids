/** Paleta inicial extraída visualmente da logo enviada.
 * Tons de ação e texto são mais escuros para garantir legibilidade.
 */
export const brand = {
  yellow: "#F7AB16",
  blue: "#22A8D5",
  red: "#FF1D48",
  purple: "#754087",
  turquoise: "#25A8B4",
  primary: "#633575",
  ink: "#29243A",
  muted: "#62596C",
  background: "#F8F5EF",
  surface: "#FFFFFF",
  border: "#E7DEEC",
  tints: {
    yellow: "#FFF5D9",
    blue: "#E8F7FD",
    red: "#FFF0F3",
    purple: "#F3EAF7",
    turquoise: "#E7F7F6",
  },
} as const;

/** Shared mobile rhythm: compact spacing, generous touch targets. */
export const layout = {
  pageInset: 16,
  gap: 12,
  radius: 22,
  touch: 48,
  contentWidth: 1100,
} as const;

/** Compatibilidade com os componentes da primeira versão. */
export const palette = {
  ink: brand.ink,
  muted: brand.muted,
  primary: brand.primary,
  green: brand.primary,
  cream: brand.background,
  border: brand.border,
  yellow: brand.yellow,
} as const;

export const sectionColors = {
  lessons: { background: brand.tints.blue, accent: brand.blue },
  activities: { background: brand.tints.yellow, accent: brand.yellow },
  communication: { background: brand.tints.turquoise, accent: brand.turquoise },
  family: { background: brand.tints.purple, accent: brand.purple },
  celebrations: { background: brand.tints.red, accent: brand.red },
} as const;
