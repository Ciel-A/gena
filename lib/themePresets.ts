export type PresetId =
  | "editorial_paris"
  | "modern_agency"
  | "brutalist_archive"
  | "analog_film"
  | "aero_glass";

export type FontPairId =
  | "editorial_serif"
  | "modern_sans"
  | "tech_mono"
  | "luxury_classic";

export type PaletteId =
  | "pure_monochrome"
  | "warm_paper"
  | "cool_gallery"
  | "aero_crystal";

export type DefaultThemeMode = "dark" | "light" | "system";

export type AccentColorId =
  | "monochrome"
  | "vermilion"
  | "champagne"
  | "cobalt"
  | "olive";

export type HeroLayoutId = "split" | "centered" | "cinematic";

export type GridStyleId =
  | "editorial_asymmetric"
  | "three_col"
  | "full_bleed"
  | "masonry";

export type CardRatioId = "3:4" | "4:5" | "1:1" | "original";

export type DensityId = "museum" | "compact";

export type RadiusId = "sharp" | "subtle" | "soft";

export type HoverEffectId = "slow_zoom" | "bw_to_color" | "minimal_border";

export interface SiteAppearance {
  presetId: PresetId;
  fontPair: FontPairId;
  palette: PaletteId;
  defaultMode: DefaultThemeMode;
  allowThemeToggle: boolean;
  accentColor: AccentColorId;
  heroLayout: HeroLayoutId;
  gridStyle: GridStyleId;
  cardRatio: CardRatioId;
  density: DensityId;
  radius: RadiusId;
  hoverEffect: HoverEffectId;
  showCardMeta: boolean;
  filmGrain: boolean;
  glassSurfaces: boolean;
  ambilightGlow: boolean;
  lockAppearanceForClients: boolean;
}

export type AppearanceVisualRecipe = Omit<
  SiteAppearance,
  "lockAppearanceForClients"
>;

export interface ThemePresetDefinition {
  id: PresetId;
  name: string;
  subtitle: string;
  summary: string;
  swatches: [string, string, string];
  recipe: AppearanceVisualRecipe;
}

export const THEME_PRESETS: Record<PresetId, ThemePresetDefinition> = {
  editorial_paris: {
    id: "editorial_paris",
    name: "Editorial París",
    subtitle: "Cormorant & Inter · Asimétrico",
    summary: "Serif editorial clásica, blanco puro y ritmo asimétrico de revista.",
    swatches: ["#FFFFFF", "#080808", "#5E5E5E"],
    recipe: {
      presetId: "editorial_paris",
      fontPair: "editorial_serif",
      palette: "pure_monochrome",
      defaultMode: "light",
      allowThemeToggle: true,
      accentColor: "monochrome",
      heroLayout: "split",
      gridStyle: "editorial_asymmetric",
      cardRatio: "3:4",
      density: "museum",
      radius: "sharp",
      hoverEffect: "slow_zoom",
      showCardMeta: true,
      filmGrain: false,
      glassSurfaces: false,
      ambilightGlow: false,
    },
  },
  modern_agency: {
    id: "modern_agency",
    name: "Agencia Moderna",
    subtitle: "Outfit & Jakarta · 3 Columnas",
    summary: "Sans geométrica nítida, galería fría y lectura ágil para bookers.",
    swatches: ["#F4F4F5", "#09090B", "#1E40AF"],
    recipe: {
      presetId: "modern_agency",
      fontPair: "modern_sans",
      palette: "cool_gallery",
      defaultMode: "light",
      allowThemeToggle: true,
      accentColor: "monochrome",
      heroLayout: "split",
      gridStyle: "three_col",
      cardRatio: "4:5",
      density: "compact",
      radius: "subtle",
      hoverEffect: "minimal_border",
      showCardMeta: true,
      filmGrain: false,
      glassSurfaces: false,
      ambilightGlow: false,
    },
  },
  brutalist_archive: {
    id: "brutalist_archive",
    name: "Archivo Brutalista",
    subtitle: "Space Grotesk & Mono · 1:1",
    summary: "Estética de catálogo técnico, bordes rectos y cuadrícula cruda.",
    swatches: ["#080808", "#FFFFFF", "#B92B19"],
    recipe: {
      presetId: "brutalist_archive",
      fontPair: "tech_mono",
      palette: "pure_monochrome",
      defaultMode: "dark",
      allowThemeToggle: true,
      accentColor: "monochrome",
      heroLayout: "centered",
      gridStyle: "three_col",
      cardRatio: "1:1",
      density: "compact",
      radius: "sharp",
      hoverEffect: "minimal_border",
      showCardMeta: true,
      filmGrain: false,
      glassSurfaces: false,
      ambilightGlow: false,
    },
  },
  analog_film: {
    id: "analog_film",
    name: "Analógico / Film",
    subtitle: "Playfair & DM Sans · Masonry",
    summary: "Papel cálido, grano analógico sutil, proporciones libres y B&N a color.",
    swatches: ["#F5F2EB", "#121110", "#8C734B"],
    recipe: {
      presetId: "analog_film",
      fontPair: "luxury_classic",
      palette: "warm_paper",
      defaultMode: "light",
      allowThemeToggle: true,
      accentColor: "champagne",
      heroLayout: "centered",
      gridStyle: "masonry",
      cardRatio: "original",
      density: "museum",
      radius: "subtle",
      hoverEffect: "bw_to_color",
      showCardMeta: true,
      filmGrain: true,
      glassSurfaces: false,
      ambilightGlow: false,
    },
  },
  aero_glass: {
    id: "aero_glass",
    name: "Aero Glass",
    subtitle: "Outfit & Jakarta · Cristal + Ambilight",
    summary: "Superficies de cristal translúcido, hielo perlado y halo de luz con el color de cada foto.",
    swatches: ["#EEF4F9", "#060A10", "#1E40AF"],
    recipe: {
      presetId: "aero_glass",
      fontPair: "modern_sans",
      palette: "aero_crystal",
      defaultMode: "light",
      allowThemeToggle: true,
      accentColor: "cobalt",
      heroLayout: "split",
      gridStyle: "three_col",
      cardRatio: "4:5",
      density: "museum",
      radius: "soft",
      hoverEffect: "slow_zoom",
      showCardMeta: true,
      filmGrain: false,
      glassSurfaces: true,
      ambilightGlow: true,
    },
  },
};

export const PRESET_LIST: ThemePresetDefinition[] = [
  THEME_PRESETS.editorial_paris,
  THEME_PRESETS.modern_agency,
  THEME_PRESETS.brutalist_archive,
  THEME_PRESETS.analog_film,
  THEME_PRESETS.aero_glass,
];

export const DEFAULT_APPEARANCE: SiteAppearance = {
  ...THEME_PRESETS.editorial_paris.recipe,
  lockAppearanceForClients: false,
};

export function buildAppearanceFromPreset(
  presetId: PresetId,
  lockAppearanceForClients = false
): SiteAppearance {
  const def = THEME_PRESETS[presetId] || THEME_PRESETS.editorial_paris;
  return {
    ...def.recipe,
    lockAppearanceForClients,
  };
}

const RECIPE_COMPARE_KEYS: (keyof AppearanceVisualRecipe)[] = [
  "fontPair",
  "palette",
  "defaultMode",
  "allowThemeToggle",
  "accentColor",
  "heroLayout",
  "gridStyle",
  "cardRatio",
  "density",
  "radius",
  "hoverEffect",
  "showCardMeta",
  "filmGrain",
  "glassSurfaces",
  "ambilightGlow",
];

/**
 * Compares the active visual properties against the original recipe of `appearance.presetId`.
 * Ignores `lockAppearanceForClients` so developer lock toggles don't mark a preset as customized.
 */
export function isPresetCustomized(appearance: SiteAppearance): boolean {
  const base = THEME_PRESETS[appearance.presetId]?.recipe;
  if (!base) return true;
  return RECIPE_COMPARE_KEYS.some((key) => appearance[key] !== base[key]);
}

function pickValid<T extends string>(
  value: unknown,
  allowed: readonly T[],
  fallback: T
): T {
  return typeof value === "string" && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}

export function normalizeAppearance(
  raw?: Partial<SiteAppearance> | null
): SiteAppearance {
  if (!raw) return DEFAULT_APPEARANCE;

  const presetId = pickValid<PresetId>(
    raw.presetId,
    [
      "editorial_paris",
      "modern_agency",
      "brutalist_archive",
      "analog_film",
      "aero_glass",
    ],
    DEFAULT_APPEARANCE.presetId
  );
  const presetDefaults = THEME_PRESETS[presetId].recipe;

  return {
    presetId,
    fontPair: pickValid<FontPairId>(
      raw.fontPair,
      ["editorial_serif", "modern_sans", "tech_mono", "luxury_classic"],
      presetDefaults.fontPair
    ),
    palette: pickValid<PaletteId>(
      raw.palette,
      ["pure_monochrome", "warm_paper", "cool_gallery", "aero_crystal"],
      presetDefaults.palette
    ),
    defaultMode: pickValid<DefaultThemeMode>(
      raw.defaultMode,
      ["dark", "light", "system"],
      presetDefaults.defaultMode
    ),
    allowThemeToggle:
      typeof raw.allowThemeToggle === "boolean"
        ? raw.allowThemeToggle
        : presetDefaults.allowThemeToggle,
    accentColor: pickValid<AccentColorId>(
      raw.accentColor,
      ["monochrome", "vermilion", "champagne", "cobalt", "olive"],
      presetDefaults.accentColor
    ),
    heroLayout: pickValid<HeroLayoutId>(
      raw.heroLayout,
      ["split", "centered", "cinematic"],
      presetDefaults.heroLayout
    ),
    gridStyle: pickValid<GridStyleId>(
      raw.gridStyle,
      ["editorial_asymmetric", "three_col", "full_bleed", "masonry"],
      presetDefaults.gridStyle
    ),
    cardRatio: pickValid<CardRatioId>(
      raw.cardRatio,
      ["3:4", "4:5", "1:1", "original"],
      presetDefaults.cardRatio
    ),
    density: pickValid<DensityId>(
      raw.density,
      ["museum", "compact"],
      presetDefaults.density
    ),
    radius: pickValid<RadiusId>(
      raw.radius,
      ["sharp", "subtle", "soft"],
      presetDefaults.radius
    ),
    hoverEffect: pickValid<HoverEffectId>(
      raw.hoverEffect,
      ["slow_zoom", "bw_to_color", "minimal_border"],
      presetDefaults.hoverEffect
    ),
    showCardMeta:
      typeof raw.showCardMeta === "boolean"
        ? raw.showCardMeta
        : presetDefaults.showCardMeta,
    filmGrain:
      typeof raw.filmGrain === "boolean"
        ? raw.filmGrain
        : presetDefaults.filmGrain,
    glassSurfaces:
      typeof raw.glassSurfaces === "boolean"
        ? raw.glassSurfaces
        : presetDefaults.glassSurfaces,
    ambilightGlow:
      typeof raw.ambilightGlow === "boolean"
        ? raw.ambilightGlow
        : presetDefaults.ambilightGlow,
    lockAppearanceForClients: Boolean(raw.lockAppearanceForClients),
  };
}

export const PALETTE_TOKENS: Record<
  PaletteId,
  {
    name: string;
    light: { bg: string; card: string; low: string; ink: string; muted: string; border: string };
    dark: { bg: string; card: string; low: string; ink: string; muted: string; border: string };
  }
> = {
  pure_monochrome: {
    name: "Monocromo Puro",
    light: {
      bg: "#FFFFFF",
      card: "#FAFAFA",
      low: "#F3F3F3",
      ink: "#0A0A0A",
      muted: "#525252",
      border: "#D4D4D4",
    },
    dark: {
      bg: "#080808",
      card: "#111111",
      low: "#161616",
      ink: "#F5F5F5",
      muted: "#A3A3A3",
      border: "#262626",
    },
  },
  warm_paper: {
    name: "Papel Cálido",
    light: {
      bg: "#F5F2EB",
      card: "#FCFBF7",
      low: "#ECE7DC",
      ink: "#181614",
      muted: "#5C574F",
      border: "#D5CEC0",
    },
    dark: {
      bg: "#121110",
      card: "#1A1816",
      low: "#211F1C",
      ink: "#F3EFE6",
      muted: "#A8A095",
      border: "#2E2B27",
    },
  },
  cool_gallery: {
    name: "Galería Fría",
    light: {
      bg: "#F4F4F5",
      card: "#FFFFFF",
      low: "#EAEAEE",
      ink: "#09090B",
      muted: "#52525B",
      border: "#D4D4D8",
    },
    dark: {
      bg: "#09090B",
      card: "#121216",
      low: "#18181D",
      ink: "#FAFAFA",
      muted: "#A1A1AA",
      border: "#27272A",
    },
  },
  aero_crystal: {
    name: "Cristal Aero",
    light: {
      bg: "#EEF4F9",
      card: "#F8FBFD",
      low: "#E3ECF4",
      ink: "#0B1220",
      muted: "#475467",
      border: "#C9D6E3",
    },
    dark: {
      bg: "#060A10",
      card: "#0C121B",
      low: "#111A26",
      ink: "#EEF3F9",
      muted: "#9AA8BA",
      border: "#1E2A3A",
    },
  },
};

export const ACCENT_TOKENS: Record<
  AccentColorId,
  {
    name: string;
    swatch: string;
    light: { accent: string; onAccent: string };
    dark: { accent: string; onAccent: string };
  }
> = {
  monochrome: {
    name: "Monocromo",
    swatch: "#171717",
    light: { accent: "#0A0A0A", onAccent: "#FFFFFF" },
    dark: { accent: "#F5F5F5", onAccent: "#0A0A0A" },
  },
  vermilion: {
    name: "Bermellón",
    swatch: "#C8321E",
    light: { accent: "#B92B19", onAccent: "#FFFFFF" },
    dark: { accent: "#E04833", onAccent: "#FFFFFF" },
  },
  champagne: {
    name: "Champagne",
    swatch: "#A88B5C",
    light: { accent: "#7A623B", onAccent: "#FFFFFF" },
    dark: { accent: "#D4BC94", onAccent: "#121110" },
  },
  cobalt: {
    name: "Cobalto",
    swatch: "#1D4ED8",
    light: { accent: "#1E40AF", onAccent: "#FFFFFF" },
    dark: { accent: "#608AFD", onAccent: "#09090B" },
  },
  olive: {
    name: "Oliva",
    swatch: "#556841",
    light: { accent: "#465635", onAccent: "#FFFFFF" },
    dark: { accent: "#A3B58B", onAccent: "#11130E" },
  },
};

export const FONT_PAIR_TOKENS: Record<
  FontPairId,
  {
    name: string;
    subtitle: string;
    displayCss: string;
    bodyCss: string;
  }
> = {
  editorial_serif: {
    name: "Editorial Serif",
    subtitle: "Cormorant Garamond + Inter",
    displayCss: "var(--font-cormorant), Georgia, serif",
    bodyCss: "var(--font-inter), sans-serif",
  },
  modern_sans: {
    name: "Modern Sans",
    subtitle: "Outfit + Plus Jakarta Sans",
    displayCss: "var(--font-outfit), sans-serif",
    bodyCss: "var(--font-jakarta), sans-serif",
  },
  tech_mono: {
    name: "Tech & Archivo",
    subtitle: "Space Grotesk + JetBrains Mono",
    displayCss: "var(--font-space-grotesk), sans-serif",
    bodyCss: "var(--font-jetbrains-mono), monospace",
  },
  luxury_classic: {
    name: "Clásico de Lujo",
    subtitle: "Playfair Display + DM Sans",
    displayCss: "var(--font-playfair), Georgia, serif",
    bodyCss: "var(--font-dm-sans), sans-serif",
  },
};

export const RADIUS_VALUES: Record<RadiusId, string> = {
  sharp: "0px",
  subtle: "6px",
  soft: "14px",
};
