"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  ChevronDown,
  Loader2,
  Lock,
  Monitor,
  Moon,
  RotateCcw,
  Smartphone,
  Sparkles,
  Sun,
} from "lucide-react";
import {
  ACCENT_TOKENS,
  buildAppearanceFromPreset,
  FONT_PAIR_TOKENS,
  isPresetCustomized,
  PALETTE_TOKENS,
  PRESET_LIST,
  RADIUS_VALUES,
  THEME_PRESETS,
  type AccentColorId,
  type CardRatioId,
  type DefaultThemeMode,
  type DensityId,
  type FontPairId,
  type GridStyleId,
  type HeroLayoutId,
  type HoverEffectId,
  type PaletteId,
  type RadiusId,
  type SiteAppearance,
} from "@/lib/themePresets";
import { siteConfig } from "@/lib/siteConfig";
import type { AlbumData, ProfileData } from "@/lib/types";

interface AdminAppearanceTabProps {
  appearance: SiteAppearance;
  profile: ProfileData;
  albums: AlbumData[];
  isDeveloper: boolean;
  onSaved: (next: SiteAppearance) => void;
  onNotify: (message: string, isError?: boolean) => void;
}

type AccordionSection = "typography" | "palette" | "layout" | "details";

function applyLiveDocumentAttributes(next: SiteAppearance) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.setAttribute("data-font", next.fontPair);
  root.setAttribute("data-palette", next.palette);
  root.setAttribute("data-accent", next.accentColor);
  root.setAttribute("data-radius", next.radius);
  root.setAttribute("data-grain", next.filmGrain ? "true" : "false");
  root.setAttribute("data-glass", next.glassSurfaces ? "true" : "false");
  root.setAttribute("data-ambilight", next.ambilightGlow ? "true" : "false");
  root.setAttribute("data-default-mode", next.defaultMode);
  root.setAttribute(
    "data-allow-theme-toggle",
    next.allowThemeToggle ? "true" : "false"
  );
}

export function AdminAppearanceTab({
  appearance,
  profile,
  albums,
  isDeveloper,
  onSaved,
  onNotify,
}: AdminAppearanceTabProps) {
  const router = useRouter();
  const [draft, setDraft] = useState<SiteAppearance>(appearance);
  const [openSections, setOpenSections] = useState<
    Record<AccordionSection, boolean>
  >({
    typography: true,
    palette: false,
    layout: false,
    details: false,
  });
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">(
    "desktop"
  );
  const [previewColorMode, setPreviewColorMode] = useState<"light" | "dark">(
    appearance.defaultMode === "dark" ? "dark" : "light"
  );
  const [saving, setSaving] = useState(false);

  const customized = isPresetCustomized(draft);
  const activePresetMeta =
    THEME_PRESETS[draft.presetId] || THEME_PRESETS.editorial_paris;

  const hasUnsavedChanges = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(appearance),
    [draft, appearance]
  );

  const toggleSection = (id: AccordionSection) => {
    setOpenSections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleSelectPreset = (presetId: SiteAppearance["presetId"]) => {
    const next = buildAppearanceFromPreset(
      presetId,
      draft.lockAppearanceForClients
    );
    setDraft(next);
    setPreviewColorMode(next.defaultMode === "dark" ? "dark" : "light");
  };

  const handleRestorePreset = () => {
    const restored = buildAppearanceFromPreset(
      draft.presetId,
      draft.lockAppearanceForClients
    );
    setDraft(restored);
    setPreviewColorMode(restored.defaultMode === "dark" ? "dark" : "light");
  };

  const handleDiscard = () => {
    setDraft(appearance);
    setPreviewColorMode(appearance.defaultMode === "dark" ? "dark" : "light");
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/appearance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ appearance: draft }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        appearance?: SiteAppearance;
        error?: string;
      };
      if (!res.ok || !data.appearance) {
        throw new Error(data.error || "No se pudo guardar la apariencia.");
      }
      applyLiveDocumentAttributes(data.appearance);
      onSaved(data.appearance);
      setDraft(data.appearance);
      onNotify("Apariencia guardada y publicada en vivo");
      router.refresh();
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : "Error al guardar apariencia.",
        true
      );
    } finally {
      setSaving(false);
    }
  };

  // Resolve real portfolio media for the Live Preview (or refined placeholders)
  const previewBrand = profile.name.trim() || "ALEX VERA";
  const previewKicker = profile.tagline.trim() || siteConfig.heroKicker;
  const previewHeroUrl = profile.heroImageUrl.trim() || profile.polaroidImageUrl.trim();
  const previewHeroFx = profile.heroFocalX ?? 50;
  const previewHeroFy = profile.heroFocalY ?? 50;

  const previewCards = useMemo(() => {
    if (albums.length > 0) {
      return albums.slice(0, 3).map((alb, i) => ({
        id: alb._id,
        title: alb.title || `Serie 0${i + 1}`,
        category: (alb.category || "EDITORIAL").toUpperCase(),
        year: alb.year || "2026",
        coverUrl: alb.coverImageUrl,
      }));
    }
    return [
      {
        id: "ph-1",
        title: "Siluetas de Otoño",
        category: "EDITORIAL",
        year: "2026",
        coverUrl: "",
      },
      {
        id: "ph-2",
        title: "Pasarela Milán",
        category: "PASARELA",
        year: "2026",
        coverUrl: "",
      },
      {
        id: "ph-3",
        title: "Estudio Luz Natural",
        category: "DIGITALS",
        year: "2026",
        coverUrl: "",
      },
    ];
  }, [albums]);

  // Live Preview Computed Tokens
  const pal = PALETTE_TOKENS[draft.palette][previewColorMode];
  const acc = ACCENT_TOKENS[draft.accentColor][previewColorMode];
  const fonts = FONT_PAIR_TOKENS[draft.fontPair];
  const radiusPx = RADIUS_VALUES[draft.radius];

  const previewCardAspect =
    draft.cardRatio === "4:5"
      ? "aspect-[4/5]"
      : draft.cardRatio === "1:1"
        ? "aspect-square"
        : draft.cardRatio === "original"
          ? "aspect-[3/4]"
          : "aspect-[3/4]";

  const previewHoverImgClass =
    draft.hoverEffect === "bw_to_color"
      ? "grayscale group-hover:grayscale-0 transition-all duration-500"
      : draft.hoverEffect === "slow_zoom"
        ? "group-hover:scale-105 transition-transform duration-500"
        : "transition-opacity duration-300";

  return (
    <div className="w-full px-margin-mobile md:px-margin py-space-lg">
      {/* Editorial Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-space-md pb-space-md border-b border-outline-variant/25">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-on-surface-variant">
            <span className="font-label-caps uppercase tracking-widest text-secondary">
              ATELIER CMS / IDENTIDAD VISUAL
            </span>
            <span className="text-xs text-outline-variant">/</span>
            <span className="font-label-caps uppercase tracking-widest text-on-surface">
              PRESET BASE + AJUSTE FINO
            </span>
            {isDeveloper && draft.lockAppearanceForClients && (
              <span className="inline-flex items-center gap-1 bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/40 px-2 py-0.5 font-label-sm uppercase">
                <Lock className="w-3 h-3" />
                <span>Bloqueada para clientes</span>
              </span>
            )}
          </div>
          <h1 className="font-headline-lg text-on-surface tracking-tight">
            Apariencia &amp; Dirección de Arte
          </h1>
          <p className="font-body-md text-on-surface-variant">
            Elegí un preset curado arriba o desplegá cada sección para personalizar tipografía, atmósfera, Hero y grilla con vista previa instantánea.
          </p>
        </div>
      </div>

      {/* 2-Column Workspace: Controls Left (6/12) + Sticky Live Preview Right (6/12) */}
      <div className="mt-space-md grid grid-cols-1 lg:grid-cols-12 gap-space-lg items-start">
        {/* ================================================================
            LEFT COLUMN: PRESETS (BLOCK A) + 4-SECTION ACCORDION (B–E)
           ================================================================ */}
        <div className="lg:col-span-6 flex flex-col gap-space-md">
          {/* BLOCK A: 4 Master Presets (Always Visible) */}
          <div className="bg-surface-container-lowest border border-outline-variant/35 p-space-md space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-label-caps uppercase tracking-widest text-secondary flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>A · Presets Maestros</span>
              </span>

              {customized && (
                <div className="flex items-center gap-2">
                  <span className="font-label-sm uppercase px-2 py-0.5 bg-surface-container border border-outline-variant/40 text-on-surface">
                    {activePresetMeta.name} · Personalizado
                  </span>
                  <button
                    type="button"
                    onClick={handleRestorePreset}
                    className="inline-flex items-center gap-1 font-label-sm uppercase text-secondary hover:text-on-surface underline underline-offset-4 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Restaurar original</span>
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {PRESET_LIST.map((preset) => {
                const isSelected = draft.presetId === preset.id;
                const presetFont = FONT_PAIR_TOKENS[preset.recipe.fontPair];
                const isAeroPreset = preset.id === "aero_glass";
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset.id)}
                    className={`relative overflow-hidden p-3.5 border text-left transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                      isAeroPreset ? "sm:col-span-2" : ""
                    } ${
                      isSelected
                        ? "border-primary bg-surface-container-low ring-1 ring-primary"
                        : "border-outline-variant/35 bg-surface hover:border-on-surface/60"
                    }`}
                  >
                    {isAeroPreset && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -right-6 -top-6 w-36 h-36 rounded-full bg-gradient-to-br from-blue-500/30 via-sky-400/20 to-indigo-500/25 blur-2xl"
                      />
                    )}

                    <div className="relative z-10 flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          style={{ fontFamily: presetFont.displayCss }}
                          className="text-2xl font-semibold leading-none text-on-surface"
                        >
                          Aa
                        </span>
                        {isAeroPreset && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-label-sm uppercase tracking-wider bg-white/60 dark:bg-white/10 border border-white/75 dark:border-white/20 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_4px_14px_rgba(30,64,175,0.18)] text-on-surface">
                            <span className="w-2 h-2 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.9)]" />
                            <span>Cristal + Ambilight</span>
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        {preset.swatches.map((hex, i) => (
                          <span
                            key={`${preset.id}-sw-${i}`}
                            style={{ backgroundColor: hex }}
                            className="w-3.5 h-3.5 rounded-full border border-neutral-400/50"
                          />
                        ))}
                      </div>
                    </div>

                    <div className="relative z-10">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-label-caps uppercase text-on-surface">
                          {preset.name}
                        </span>
                        {isSelected && (
                          <Check className="w-3.5 h-3.5 text-on-surface shrink-0" />
                        )}
                      </div>
                      <span className="block font-label-sm uppercase text-secondary mt-0.5">
                        {preset.subtitle}
                      </span>
                      <p className="text-xs text-neutral-400 mt-1 leading-snug">
                        {preset.summary}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* ACCORDION B–E */}
          <div className="border border-outline-variant/35 bg-surface-container-lowest divide-y divide-outline-variant/30">
            {/* SECTION B: Tipografía */}
            <div>
              <button
                type="button"
                onClick={() => toggleSection("typography")}
                className="w-full px-space-md py-3.5 flex items-center justify-between text-left hover:bg-surface-container-low/60 transition-colors cursor-pointer"
              >
                <div>
                  <span className="font-label-caps uppercase tracking-widest text-on-surface block">
                    B · Tipografía
                  </span>
                  <span className="text-xs text-neutral-400">
                    {FONT_PAIR_TOKENS[draft.fontPair].name} ({FONT_PAIR_TOKENS[draft.fontPair].subtitle})
                  </span>
                </div>
                <ChevronDown
                  className={`w-4 h-4 text-on-surface-variant transition-transform ${
                    openSections.typography ? "rotate-180" : ""
                  }`}
                />
              </button>

              {openSections.typography && (
                <div className="p-space-md pt-2 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(
                    [
                      "editorial_serif",
                      "modern_sans",
                      "tech_mono",
                      "luxury_classic",
                    ] as FontPairId[]
                  ).map((fid) => {
                    const token = FONT_PAIR_TOKENS[fid];
                    const active = draft.fontPair === fid;
                    return (
                      <button
                        key={fid}
                        type="button"
                        onClick={() => setDraft({ ...draft, fontPair: fid })}
                        className={`p-3 border text-left transition-colors cursor-pointer ${
                          active
                            ? "border-primary bg-surface-container-low"
                            : "border-outline-variant/35 hover:border-on-surface/50"
                        }`}
                      >
                        <div
                          style={{ fontFamily: token.displayCss }}
                          className="text-xl font-semibold text-on-surface leading-tight"
                        >
                          VOGUE ARCHIVE
                        </div>
                        <div
                          style={{ fontFamily: token.bodyCss }}
                          className="text-xs text-on-surface-variant mt-1"
                        >
                          {token.subtitle}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* SECTION C: Paleta, Modo y Acento */}
            <div>
              <button
                type="button"
                onClick={() => toggleSection("palette")}
                className="w-full px-space-md py-3.5 flex items-center justify-between text-left hover:bg-surface-container-low/60 transition-colors cursor-pointer"
              >
                <div>
                  <span className="font-label-caps uppercase tracking-widest text-on-surface block">
                    C · Paleta, Modo y Acento
                  </span>
                  <span className="text-xs text-neutral-400">
                    {PALETTE_TOKENS[draft.palette].name} · Modo {draft.defaultMode.toUpperCase()} · Acento {ACCENT_TOKENS[draft.accentColor].name}
                  </span>
                </div>
                <ChevronDown
                  className={`w-4 h-4 text-on-surface-variant transition-transform ${
                    openSections.palette ? "rotate-180" : ""
                  }`}
                />
              </button>

              {openSections.palette && (
                <div className="p-space-md pt-2 space-y-4">
                  {/* Atmosphere Palette */}
                  <div>
                    <label className="block font-label-sm uppercase text-secondary mb-1.5">
                      Paleta de Atmósfera (Light / Dark)
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {(
                        [
                          "pure_monochrome",
                          "warm_paper",
                          "cool_gallery",
                          "aero_crystal",
                        ] as PaletteId[]
                      ).map((pid) => {
                        const pTok = PALETTE_TOKENS[pid];
                        const active = draft.palette === pid;
                        return (
                          <button
                            key={pid}
                            type="button"
                            onClick={() => setDraft({ ...draft, palette: pid })}
                            className={`p-2.5 border text-left transition-colors cursor-pointer ${
                              active
                                ? "border-primary bg-surface-container-low"
                                : "border-outline-variant/35 hover:border-on-surface/50"
                            }`}
                          >
                            <div className="flex items-center gap-1.5 mb-1.5">
                              <span
                                style={{ backgroundColor: pTok.light.bg }}
                                className="w-5 h-5 rounded-full border border-neutral-400/60"
                                title={`Claro: ${pTok.light.bg}`}
                              />
                              <span
                                style={{ backgroundColor: pTok.dark.bg }}
                                className="w-5 h-5 rounded-full border border-neutral-500/60"
                                title={`Oscuro: ${pTok.dark.bg}`}
                              />
                            </div>
                            <span className="font-label-sm uppercase text-on-surface block">
                              {pTok.name}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Default Theme Mode & Toggle Switch */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-label-sm uppercase text-secondary mb-1.5">
                        Modo Inicial por Defecto
                      </label>
                      <div className="grid grid-cols-3 gap-1">
                        {(
                          [
                            { id: "light", label: "Claro" },
                            { id: "dark", label: "Oscuro" },
                            { id: "system", label: "Sistema" },
                          ] as { id: DefaultThemeMode; label: string }[]
                        ).map((m) => {
                          const active = draft.defaultMode === m.id;
                          return (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => {
                                setDraft({ ...draft, defaultMode: m.id });
                                if (m.id === "dark" || m.id === "light") {
                                  setPreviewColorMode(m.id);
                                }
                              }}
                              className={`py-2 px-2 border font-label-sm uppercase text-center cursor-pointer transition-colors ${
                                active
                                  ? "bg-primary text-on-primary border-primary"
                                  : "border-outline-variant/40 text-on-surface-variant hover:text-on-surface"
                              }`}
                            >
                              {m.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex items-center justify-between bg-surface-container-low/60 border border-outline-variant/35 px-3 py-2">
                      <div>
                        <span className="font-label-sm uppercase text-on-surface block">
                          Botón Claro / Oscuro
                        </span>
                        <span className="text-[11px] text-neutral-400">
                          {draft.allowThemeToggle
                            ? "Visible en Navbar"
                            : "Oculto (fuerza modo elegido)"}
                        </span>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={draft.allowThemeToggle}
                        onClick={() =>
                          setDraft({
                            ...draft,
                            allowThemeToggle: !draft.allowThemeToggle,
                          })
                        }
                        className="cursor-pointer shrink-0"
                      >
                        <span
                          className={`block w-9 h-4.5 rounded-full relative transition-colors ${
                            draft.allowThemeToggle
                              ? "bg-primary"
                              : "bg-surface-container-highest"
                          }`}
                        >
                          <span
                            className={`absolute top-[2px] left-[2px] w-3.5 h-3.5 rounded-full bg-surface-container-lowest transition-transform ${
                              draft.allowThemeToggle
                                ? "translate-x-4"
                                : "translate-x-0"
                            }`}
                          />
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Accent Color Swatches */}
                  <div>
                    <label className="block font-label-sm uppercase text-secondary mb-1.5">
                      Color de Acento Editorial
                    </label>
                    <div className="grid grid-cols-5 gap-1.5">
                      {(
                        [
                          "monochrome",
                          "vermilion",
                          "champagne",
                          "cobalt",
                          "olive",
                        ] as AccentColorId[]
                      ).map((aid) => {
                        const aTok = ACCENT_TOKENS[aid];
                        const active = draft.accentColor === aid;
                        return (
                          <button
                            key={aid}
                            type="button"
                            onClick={() =>
                              setDraft({ ...draft, accentColor: aid })
                            }
                            className={`p-2 border flex flex-col items-center gap-1.5 cursor-pointer transition-colors ${
                              active
                                ? "border-primary bg-surface-container-low"
                                : "border-outline-variant/35 hover:border-on-surface/50"
                            }`}
                          >
                            <span
                              style={{ backgroundColor: aTok.swatch }}
                              className="w-5 h-5 rounded-full border border-white/25 shadow-xs"
                            />
                            <span className="text-[10px] font-label-sm uppercase text-on-surface truncate w-full text-center">
                              {aTok.name}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* SECTION D: Hero y Grilla de Álbumes */}
            <div>
              <button
                type="button"
                onClick={() => toggleSection("layout")}
                className="w-full px-space-md py-3.5 flex items-center justify-between text-left hover:bg-surface-container-low/60 transition-colors cursor-pointer"
              >
                <div>
                  <span className="font-label-caps uppercase tracking-widest text-on-surface block">
                    D · Hero y Grilla de Álbumes
                  </span>
                  <span className="text-xs text-neutral-400">
                    Hero {draft.heroLayout} · Grilla {draft.gridStyle} · {draft.cardRatio}
                  </span>
                </div>
                <ChevronDown
                  className={`w-4 h-4 text-on-surface-variant transition-transform ${
                    openSections.layout ? "rotate-180" : ""
                  }`}
                />
              </button>

              {openSections.layout && (
                <div className="p-space-md pt-2 space-y-4">
                  {/* Hero Layouts with Schematic Icons */}
                  <div>
                    <label className="block font-label-sm uppercase text-secondary mb-1.5">
                      Composición del Hero
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          {
                            id: "split",
                            label: "Split 50/50",
                            desc: "Texto izq · Foto entera",
                          },
                          {
                            id: "centered",
                            label: "Centrado",
                            desc: "Marco al centro",
                          },
                          {
                            id: "cinematic",
                            label: "Cinemático",
                            desc: "Full-bleed + foco",
                          },
                        ] as { id: HeroLayoutId; label: string; desc: string }[]
                      ).map((h) => {
                        const active = draft.heroLayout === h.id;
                        return (
                          <button
                            key={h.id}
                            type="button"
                            onClick={() =>
                              setDraft({ ...draft, heroLayout: h.id })
                            }
                            className={`p-2.5 border text-left cursor-pointer transition-colors flex flex-col gap-2 ${
                              active
                                ? "border-primary bg-surface-container-low"
                                : "border-outline-variant/35 hover:border-on-surface/50"
                            }`}
                          >
                            {/* Schematic Icon */}
                            <div className="w-full h-10 bg-surface-container border border-outline-variant/40 p-1 flex items-center justify-between gap-1">
                              {h.id === "split" && (
                                <>
                                  <div className="w-1/2 flex flex-col gap-1 px-0.5">
                                    <span className="h-1 w-3/4 bg-on-surface/70 block" />
                                    <span className="h-1 w-1/2 bg-on-surface-variant/50 block" />
                                  </div>
                                  <div className="w-1/2 h-full bg-on-surface/20 border border-on-surface/30" />
                                </>
                              )}
                              {h.id === "centered" && (
                                <div className="w-full h-full flex flex-col items-center justify-center gap-0.5">
                                  <span className="h-1 w-8 bg-on-surface/70 block" />
                                  <span className="w-6 h-5 bg-on-surface/20 border border-on-surface/30 block" />
                                </div>
                              )}
                              {h.id === "cinematic" && (
                                <div className="w-full h-full bg-on-surface/25 relative flex items-end p-1">
                                  <span className="h-1.5 w-8 bg-on-surface/80 block" />
                                </div>
                              )}
                            </div>
                            <div>
                              <span className="font-label-sm uppercase text-on-surface block">
                                {h.label}
                              </span>
                              <span className="text-[10px] text-neutral-400 block">
                                {h.desc}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Grid Styles with Schematic Icons */}
                  <div>
                    <label className="block font-label-sm uppercase text-secondary mb-1.5">
                      Estilo de Grilla de Álbumes
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {(
                        [
                          { id: "editorial_asymmetric", label: "Asimétrica" },
                          { id: "three_col", label: "3 Columnas" },
                          { id: "full_bleed", label: "Full Bleed" },
                          { id: "masonry", label: "Masonry" },
                        ] as { id: GridStyleId; label: string }[]
                      ).map((g) => {
                        const active = draft.gridStyle === g.id;
                        return (
                          <button
                            key={g.id}
                            type="button"
                            onClick={() =>
                              setDraft({ ...draft, gridStyle: g.id })
                            }
                            className={`p-2.5 border text-left cursor-pointer transition-colors flex flex-col gap-2 ${
                              active
                                ? "border-primary bg-surface-container-low"
                                : "border-outline-variant/35 hover:border-on-surface/50"
                            }`}
                          >
                            <div className="w-full h-9 bg-surface-container border border-outline-variant/40 p-1">
                              {g.id === "editorial_asymmetric" && (
                                <div className="grid grid-cols-12 gap-1 h-full">
                                  <span className="col-span-7 bg-on-surface/30 h-full block" />
                                  <span className="col-span-5 bg-on-surface/20 h-4/5 mt-auto block" />
                                </div>
                              )}
                              {g.id === "three_col" && (
                                <div className="grid grid-cols-3 gap-1 h-full">
                                  <span className="bg-on-surface/25 h-full block" />
                                  <span className="bg-on-surface/25 h-full block" />
                                  <span className="bg-on-surface/25 h-full block" />
                                </div>
                              )}
                              {g.id === "full_bleed" && (
                                <div className="grid grid-cols-3 gap-0.5 h-full -m-0.5">
                                  <span className="bg-on-surface/35 h-full block" />
                                  <span className="bg-on-surface/25 h-full block" />
                                  <span className="bg-on-surface/35 h-full block" />
                                </div>
                              )}
                              {g.id === "masonry" && (
                                <div className="grid grid-cols-3 gap-1 h-full items-start">
                                  <span className="bg-on-surface/30 h-full block" />
                                  <span className="bg-on-surface/20 h-3/5 block" />
                                  <span className="bg-on-surface/30 h-4/5 block" />
                                </div>
                              )}
                            </div>
                            <span className="font-label-sm uppercase text-on-surface block text-center">
                              {g.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Card Ratio & Density */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-label-sm uppercase text-secondary mb-1.5">
                        Proporción de Portadas
                      </label>
                      <div className="grid grid-cols-4 gap-1">
                        {(
                          ["3:4", "4:5", "1:1", "original"] as CardRatioId[]
                        ).map((ratio) => {
                          const active = draft.cardRatio === ratio;
                          return (
                            <button
                              key={ratio}
                              type="button"
                              onClick={() =>
                                setDraft({ ...draft, cardRatio: ratio })
                              }
                              className={`py-2 px-1.5 border font-label-sm uppercase text-center cursor-pointer transition-colors ${
                                active
                                  ? "bg-primary text-on-primary border-primary"
                                  : "border-outline-variant/40 text-on-surface-variant hover:text-on-surface"
                              }`}
                            >
                              {ratio === "original" ? "Libre" : ratio}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <label className="block font-label-sm uppercase text-secondary mb-1.5">
                        Densidad Espacial
                      </label>
                      <div className="grid grid-cols-2 gap-1">
                        {(
                          [
                            { id: "museum", label: "Museo (Aireada)" },
                            { id: "compact", label: "Compacta" },
                          ] as { id: DensityId; label: string }[]
                        ).map((d) => {
                          const active = draft.density === d.id;
                          return (
                            <button
                              key={d.id}
                              type="button"
                              onClick={() =>
                                setDraft({ ...draft, density: d.id })
                              }
                              className={`py-2 px-2 border font-label-sm uppercase text-center cursor-pointer transition-colors ${
                                active
                                  ? "bg-primary text-on-primary border-primary"
                                  : "border-outline-variant/40 text-on-surface-variant hover:text-on-surface"
                              }`}
                            >
                              {d.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* SECTION E: Esquinas, Hover y Metadatos */}
            <div>
              <button
                type="button"
                onClick={() => toggleSection("details")}
                className="w-full px-space-md py-3.5 flex items-center justify-between text-left hover:bg-surface-container-low/60 transition-colors cursor-pointer"
              >
                <div>
                  <span className="font-label-caps uppercase tracking-widest text-on-surface block">
                    E · Esquinas, Hover y Acabado
                  </span>
                  <span className="text-xs text-neutral-400">
                    Bordes {RADIUS_VALUES[draft.radius]} · Hover {draft.hoverEffect}
                    {draft.glassSurfaces ? " · Cristal Aero" : ""}
                    {draft.ambilightGlow ? " · Ambilight" : ""}
                    {draft.filmGrain ? " · Grano Film" : ""}
                  </span>
                </div>
                <ChevronDown
                  className={`w-4 h-4 text-on-surface-variant transition-transform ${
                    openSections.details ? "rotate-180" : ""
                  }`}
                />
              </button>

              {openSections.details && (
                <div className="p-space-md pt-2 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-label-sm uppercase text-secondary mb-1.5">
                        Bordes / Esquinas
                      </label>
                      <div className="grid grid-cols-3 gap-1">
                        {(
                          [
                            { id: "sharp", label: "Recto 0px" },
                            { id: "subtle", label: "Sutil 6px" },
                            { id: "soft", label: "Suave 14px" },
                          ] as { id: RadiusId; label: string }[]
                        ).map((r) => {
                          const active = draft.radius === r.id;
                          return (
                            <button
                              key={r.id}
                              type="button"
                              onClick={() =>
                                setDraft({ ...draft, radius: r.id })
                              }
                              className={`py-2 px-1.5 border font-label-sm uppercase text-center cursor-pointer transition-colors ${
                                active
                                  ? "bg-primary text-on-primary border-primary"
                                  : "border-outline-variant/40 text-on-surface-variant hover:text-on-surface"
                              }`}
                            >
                              {r.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <label className="block font-label-sm uppercase text-secondary mb-1.5">
                        Efecto Hover en Tarjetas
                      </label>
                      <div className="grid grid-cols-3 gap-1">
                        {(
                          [
                            { id: "slow_zoom", label: "Zoom Lento" },
                            { id: "bw_to_color", label: "B&N → Color" },
                            { id: "minimal_border", label: "Marco Fino" },
                          ] as { id: HoverEffectId; label: string }[]
                        ).map((hv) => {
                          const active = draft.hoverEffect === hv.id;
                          return (
                            <button
                              key={hv.id}
                              type="button"
                              onClick={() =>
                                setDraft({ ...draft, hoverEffect: hv.id })
                              }
                              className={`py-2 px-1.5 border font-label-sm uppercase text-center cursor-pointer transition-colors ${
                                active
                                  ? "bg-primary text-on-primary border-primary"
                                  : "border-outline-variant/40 text-on-surface-variant hover:text-on-surface"
                              }`}
                            >
                              {hv.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="flex items-center justify-between bg-surface-container-low/60 border border-outline-variant/35 px-3 py-2.5">
                      <div>
                        <span className="font-label-sm uppercase text-on-surface block">
                          Metadatos bajo tarjeta
                        </span>
                        <span className="text-[11px] text-neutral-400">
                          {draft.showCardMeta
                            ? "Título y conteo visibles"
                            : "Foto limpia (texto en hover)"}
                        </span>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={draft.showCardMeta}
                        onClick={() =>
                          setDraft({
                            ...draft,
                            showCardMeta: !draft.showCardMeta,
                          })
                        }
                        className="cursor-pointer shrink-0"
                      >
                        <span
                          className={`block w-9 h-4.5 rounded-full relative transition-colors ${
                            draft.showCardMeta
                              ? "bg-primary"
                              : "bg-surface-container-highest"
                          }`}
                        >
                          <span
                            className={`absolute top-[2px] left-[2px] w-3.5 h-3.5 rounded-full bg-surface-container-lowest transition-transform ${
                              draft.showCardMeta
                                ? "translate-x-4"
                                : "translate-x-0"
                            }`}
                          />
                        </span>
                      </button>
                    </div>

                    <div className="flex items-center justify-between bg-surface-container-low/60 border border-outline-variant/35 px-3 py-2.5">
                      <div>
                        <span className="font-label-sm uppercase text-on-surface block">
                          Grano Analógico Sutil
                        </span>
                        <span className="text-[11px] text-neutral-400">
                          Textura editorial tipo 35mm
                        </span>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={draft.filmGrain}
                        onClick={() =>
                          setDraft({ ...draft, filmGrain: !draft.filmGrain })
                        }
                        className="cursor-pointer shrink-0"
                      >
                        <span
                          className={`block w-9 h-4.5 rounded-full relative transition-colors ${
                            draft.filmGrain
                              ? "bg-primary"
                              : "bg-surface-container-highest"
                          }`}
                        >
                          <span
                            className={`absolute top-[2px] left-[2px] w-3.5 h-3.5 rounded-full bg-surface-container-lowest transition-transform ${
                              draft.filmGrain
                                ? "translate-x-4"
                                : "translate-x-0"
                            }`}
                          />
                        </span>
                      </button>
                    </div>

                    <div className="flex items-center justify-between bg-surface-container-low/60 border border-outline-variant/35 px-3 py-2.5">
                      <div>
                        <span className="font-label-sm uppercase text-on-surface block">
                          Superficies de Cristal (Aero Glass)
                        </span>
                        <span className="text-[11px] text-neutral-400">
                          Cristal translúcido y brillo especular
                        </span>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={draft.glassSurfaces}
                        onClick={() =>
                          setDraft({
                            ...draft,
                            glassSurfaces: !draft.glassSurfaces,
                          })
                        }
                        className="cursor-pointer shrink-0"
                      >
                        <span
                          className={`block w-9 h-4.5 rounded-full relative transition-colors ${
                            draft.glassSurfaces
                              ? "bg-primary"
                              : "bg-surface-container-highest"
                          }`}
                        >
                          <span
                            className={`absolute top-[2px] left-[2px] w-3.5 h-3.5 rounded-full bg-surface-container-lowest transition-transform ${
                              draft.glassSurfaces
                                ? "translate-x-4"
                                : "translate-x-0"
                            }`}
                          />
                        </span>
                      </button>
                    </div>

                    <div className="flex items-center justify-between bg-surface-container-low/60 border border-outline-variant/35 px-3 py-2.5">
                      <div>
                        <span className="font-label-sm uppercase text-on-surface block">
                          Luz Ambilight (Halo con color de la foto)
                        </span>
                        <span className="text-[11px] text-neutral-400">
                          Aura cromática real detrás de cada toma
                        </span>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={draft.ambilightGlow}
                        onClick={() =>
                          setDraft({
                            ...draft,
                            ambilightGlow: !draft.ambilightGlow,
                          })
                        }
                        className="cursor-pointer shrink-0"
                      >
                        <span
                          className={`block w-9 h-4.5 rounded-full relative transition-colors ${
                            draft.ambilightGlow
                              ? "bg-primary"
                              : "bg-surface-container-highest"
                          }`}
                        >
                          <span
                            className={`absolute top-[2px] left-[2px] w-3.5 h-3.5 rounded-full bg-surface-container-lowest transition-transform ${
                              draft.ambilightGlow
                                ? "translate-x-4"
                                : "translate-x-0"
                            }`}
                          />
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Sticky Save / Discard Action Bar */}
          <div className="sticky bottom-0 z-20 bg-surface-container-lowest/95 backdrop-blur-md border border-outline-variant/40 p-space-sm sm:p-space-md flex flex-wrap items-center justify-between gap-3 shadow-lg">
            <span className="font-label-sm uppercase tracking-wider text-on-surface-variant">
              {hasUnsavedChanges
                ? "Tenés cambios sin guardar en la vista previa"
                : "Apariencia guardada y activa en tu web"}
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!hasUnsavedChanges || saving}
                onClick={handleDiscard}
                className="px-3.5 py-2.5 bg-surface-container-low text-on-surface font-label-caps uppercase tracking-wider cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Descartar cambios
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSave()}
                className="px-4 py-2.5 bg-primary text-on-primary hover:bg-secondary hover:text-on-secondary transition-colors font-label-caps uppercase tracking-widest inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{saving ? "Guardando..." : "Guardar apariencia"}</span>
              </button>
            </div>
          </div>
        </div>

        {/* ================================================================
            RIGHT COLUMN: REAL-TIME INTERACTIVE LIVE PREVIEW MOCKUP
           ================================================================ */}
        <div className="lg:col-span-6 lg:sticky lg:top-20">
          <div className="border border-outline-variant/40 bg-surface-container-lowest shadow-xl overflow-hidden">
            {/* Browser Mockup Chrome Bar */}
            <div className="px-3.5 py-2.5 bg-surface-container-low border-b border-outline-variant/35 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-outline-variant/70" />
                <span className="w-2.5 h-2.5 rounded-full bg-outline-variant/70" />
                <span className="w-2.5 h-2.5 rounded-full bg-outline-variant/70" />
                <span className="ml-2 font-label-sm uppercase tracking-widest text-on-surface-variant">
                  Vista Previa en Vivo
                </span>
              </div>

              <div className="flex items-center gap-2">
                {/* Desktop / Mobile Switch */}
                <div className="inline-flex border border-outline-variant/40 bg-surface">
                  <button
                    type="button"
                    onClick={() => setPreviewDevice("desktop")}
                    title="Vista Desktop"
                    className={`p-1.5 cursor-pointer ${
                      previewDevice === "desktop"
                        ? "bg-primary text-on-primary"
                        : "text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    <Monitor className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewDevice("mobile")}
                    title="Vista Mobile"
                    className={`p-1.5 cursor-pointer ${
                      previewDevice === "mobile"
                        ? "bg-primary text-on-primary"
                        : "text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Light / Dark Preview Toggle */}
                <button
                  type="button"
                  onClick={() =>
                    setPreviewColorMode((m) =>
                      m === "light" ? "dark" : "light"
                    )
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 border border-outline-variant/40 bg-surface font-label-sm uppercase text-on-surface cursor-pointer"
                >
                  {previewColorMode === "dark" ? (
                    <>
                      <Sun className="w-3 h-3" />
                      <span>Claro</span>
                    </>
                  ) : (
                    <>
                      <Moon className="w-3 h-3" />
                      <span>Oscuro</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Scaled Live Portfolio Canvas */}
            <div className="p-3 sm:p-4 bg-surface-container flex justify-center">
              <div
                style={{
                  backgroundColor: pal.bg,
                  backgroundImage:
                    draft.palette === "aero_crystal"
                      ? previewColorMode === "dark"
                        ? "radial-gradient(28rem 18rem at 12% 0%, rgba(56, 102, 180, 0.25), transparent 65%), radial-gradient(24rem 18rem at 92% 20%, rgba(40, 80, 140, 0.22), transparent 65%)"
                        : "radial-gradient(28rem 18rem at 12% 0%, rgba(125, 175, 230, 0.35), transparent 65%), radial-gradient(24rem 18rem at 92% 20%, rgba(196, 222, 246, 0.65), transparent 65%)"
                      : undefined,
                  color: pal.ink,
                  fontFamily: fonts.bodyCss,
                }}
                className={`relative overflow-hidden border transition-all duration-300 ${
                  previewDevice === "mobile" ? "w-[310px]" : "w-full"
                }`}
              >
                {/* Optional Film Grain Layer in Preview */}
                {draft.filmGrain && (
                  <div
                    aria-hidden="true"
                    style={{
                      backgroundImage:
                        "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
                    }}
                    className="pointer-events-none absolute inset-0 z-20 opacity-[0.06]"
                  />
                )}

                {/* Mini Navbar */}
                <div
                  style={{
                    borderColor: draft.glassSurfaces
                      ? previewColorMode === "dark"
                        ? "rgba(255,255,255,0.16)"
                        : "rgba(255,255,255,0.68)"
                      : pal.border,
                    backgroundColor: draft.glassSurfaces
                      ? previewColorMode === "dark"
                        ? "rgba(255,255,255,0.06)"
                        : "rgba(255,255,255,0.58)"
                      : undefined,
                    boxShadow: draft.glassSurfaces
                      ? previewColorMode === "dark"
                        ? "inset 0 1px 0 rgba(255,255,255,0.14), 0 8px 24px rgba(0,0,0,0.35)"
                        : "inset 0 1px 0 rgba(255,255,255,0.7), 0 8px 24px rgba(15,23,42,0.07)"
                      : undefined,
                  }}
                  className={`relative z-10 px-4 py-2.5 border-b flex items-center justify-between text-[10px] uppercase tracking-[0.16em] ${
                    draft.glassSurfaces ? "backdrop-blur-xl" : ""
                  }`}
                >
                  <span
                    style={{ fontFamily: fonts.displayCss }}
                    className="font-semibold text-xs tracking-[0.18em] truncate max-w-[130px]"
                  >
                    {previewBrand}
                  </span>
                  <div className="flex items-center gap-2">
                    {previewDevice === "desktop" && (
                      <>
                        <span style={{ color: pal.muted }}>Álbumes</span>
                        <span style={{ color: pal.muted }}>Medidas</span>
                      </>
                    )}
                    <span
                      style={{
                        backgroundColor: acc.accent,
                        color: acc.onAccent,
                        borderRadius: draft.glassSurfaces ? "9999px" : radiusPx,
                        boxShadow: draft.glassSurfaces
                          ? "inset 0 1px 0 rgba(255,255,255,0.45)"
                          : undefined,
                      }}
                      className="px-2 py-0.5 text-[9px] font-semibold"
                    >
                      Contacto
                    </span>
                    {draft.allowThemeToggle && (
                      <span
                        style={{ borderColor: pal.border }}
                        className="w-4 h-4 border flex items-center justify-center text-[8px]"
                      >
                        ◐
                      </span>
                    )}
                  </div>
                </div>

                {/* Mini Hero Preview (split | centered | cinematic) */}
                {draft.heroLayout === "cinematic" ? (
                  <div className="relative h-52 w-full bg-neutral-900 overflow-hidden flex items-end p-4">
                    {previewHeroUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={previewHeroUrl}
                        alt={previewBrand}
                        style={{
                          objectPosition: `${previewHeroFx}% ${previewHeroFy}%`,
                        }}
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/15" />
                    <div className="relative z-10 text-white space-y-1">
                      <span className="text-[8px] uppercase tracking-[0.22em] text-white/75 block">
                        {previewKicker}
                      </span>
                      <div
                        style={{ fontFamily: fonts.displayCss }}
                        className="text-2xl font-semibold uppercase leading-none"
                      >
                        {previewBrand}
                      </div>
                      <span
                        style={{ borderRadius: radiusPx }}
                        className="inline-block mt-1 px-2.5 py-1 bg-white text-black text-[8px] uppercase tracking-widest font-semibold"
                      >
                        Explorar Álbumes
                      </span>
                    </div>
                  </div>
                ) : draft.heroLayout === "centered" ? (
                  <div
                    style={{ borderColor: pal.border }}
                    className="px-4 py-5 border-b flex flex-col items-center text-center gap-2.5"
                  >
                    <div>
                      <span
                        style={{ color: acc.accent }}
                        className="text-[8px] uppercase tracking-[0.22em] block"
                      >
                        {previewKicker}
                      </span>
                      <div
                        style={{ fontFamily: fonts.displayCss }}
                        className="text-2xl font-semibold uppercase leading-none mt-0.5"
                      >
                        {previewBrand}
                      </div>
                    </div>

                    <div
                      style={{
                        backgroundColor: pal.card,
                        borderColor: pal.border,
                        borderRadius: radiusPx,
                      }}
                      className="w-28 aspect-[3/4] border p-1 flex items-center justify-center overflow-hidden"
                    >
                      {previewHeroUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={previewHeroUrl}
                          alt={previewBrand}
                          style={{ borderRadius: radiusPx }}
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <span
                          style={{ color: pal.muted }}
                          className="text-[8px] uppercase tracking-widest"
                        >
                          Retrato
                        </span>
                      )}
                    </div>
                  </div>
                ) : (
                  <div
                    style={{ borderColor: pal.border }}
                    className={`px-4 py-4 border-b grid ${
                      previewDevice === "mobile"
                        ? "grid-cols-1 gap-3"
                        : "grid-cols-12 gap-3 items-center"
                    }`}
                  >
                    <div
                      className={
                        previewDevice === "mobile"
                          ? "order-2 space-y-1.5"
                          : "col-span-6 space-y-1.5"
                      }
                    >
                      <span
                        style={{ color: acc.accent }}
                        className="text-[8px] uppercase tracking-[0.22em] block"
                      >
                        {previewKicker}
                      </span>
                      <div
                        style={{ fontFamily: fonts.displayCss }}
                        className="text-xl sm:text-2xl font-semibold uppercase leading-none"
                      >
                        {previewBrand}
                      </div>
                      <p
                        style={{ color: pal.muted }}
                        className="text-[9px] uppercase tracking-widest"
                      >
                        EDITORIAL · PASARELA · CAMPAÑAS
                      </p>
                      <span
                        style={{
                          backgroundColor: acc.accent,
                          color: acc.onAccent,
                          borderRadius: radiusPx,
                        }}
                        className="inline-block px-2.5 py-1 text-[8px] uppercase tracking-widest font-semibold"
                      >
                        Explorar Álbumes
                      </span>
                    </div>

                    <div
                      className={
                        previewDevice === "mobile"
                          ? "order-1 flex justify-center"
                          : "col-span-6 flex justify-center"
                      }
                    >
                      <div className="relative isolate">
                        {draft.ambilightGlow && (
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute -inset-4 -z-10 overflow-visible"
                          >
                            {previewHeroUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={previewHeroUrl}
                                alt=""
                                className={`w-full h-full object-cover blur-2xl saturate-150 scale-110 ${
                                  previewColorMode === "dark"
                                    ? "opacity-60"
                                    : "opacity-45"
                                }`}
                              />
                            ) : (
                              <div
                                style={{ backgroundColor: acc.accent }}
                                className="w-full h-full rounded-full blur-2xl opacity-35"
                              />
                            )}
                          </div>
                        )}
                        <div
                          style={{
                            backgroundColor: draft.glassSurfaces
                              ? previewColorMode === "dark"
                                ? "rgba(255,255,255,0.06)"
                                : "rgba(255,255,255,0.58)"
                              : pal.card,
                            borderColor: draft.glassSurfaces
                              ? previewColorMode === "dark"
                                ? "rgba(255,255,255,0.18)"
                                : "rgba(255,255,255,0.72)"
                              : pal.border,
                            borderRadius: radiusPx,
                            boxShadow: draft.glassSurfaces
                              ? previewColorMode === "dark"
                                ? "inset 0 1px 0 rgba(255,255,255,0.14), 0 10px 26px rgba(0,0,0,0.45)"
                                : "inset 0 1px 0 rgba(255,255,255,0.75), 0 10px 26px rgba(15,23,42,0.1)"
                              : undefined,
                          }}
                          className={`relative z-10 w-28 sm:w-32 aspect-[3/4] border p-1 flex items-center justify-center overflow-hidden ${
                            draft.glassSurfaces ? "backdrop-blur-xl" : ""
                          }`}
                        >
                          {previewHeroUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={previewHeroUrl}
                              alt={previewBrand}
                              style={{ borderRadius: radiusPx }}
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <span
                              style={{ color: pal.muted }}
                              className="text-[8px] uppercase tracking-widest"
                            >
                              Hero 3:4
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Mini Album Grid Preview (3 Real/Placeholder Cards) */}
                <div
                  className={`${
                    draft.gridStyle === "full_bleed"
                      ? "p-1"
                      : draft.density === "compact"
                        ? "p-3"
                        : "p-4 sm:p-5"
                  }`}
                >
                  <div className="text-center mb-3">
                    <span
                      style={{ color: acc.accent }}
                      className="text-[8px] uppercase tracking-[0.22em] block"
                    >
                      COLECCIÓN SELECCIONADA
                    </span>
                    <span
                      style={{ fontFamily: fonts.displayCss }}
                      className="text-sm font-semibold uppercase"
                    >
                      ÁLBUMES &amp; SERIES
                    </span>
                  </div>

                  <div
                    className={
                      previewDevice === "mobile"
                        ? "grid grid-cols-1 gap-2.5"
                        : draft.gridStyle === "editorial_asymmetric"
                          ? `grid grid-cols-12 ${
                              draft.density === "compact" ? "gap-2" : "gap-3"
                            }`
                          : draft.gridStyle === "full_bleed"
                            ? "grid grid-cols-3 gap-1"
                            : `grid grid-cols-3 ${
                                draft.density === "compact"
                                  ? "gap-2"
                                  : "gap-3.5"
                              }`
                    }
                  >
                    {previewCards.map((card, idx) => {
                      const colSpan =
                        previewDevice !== "mobile" &&
                        draft.gridStyle === "editorial_asymmetric"
                          ? idx === 0
                            ? "col-span-5"
                            : idx === 1
                              ? "col-span-4 mt-3"
                              : "col-span-3"
                          : "";
                      const masonryAspect =
                        draft.gridStyle === "masonry" &&
                        draft.cardRatio === "original"
                          ? idx === 1
                            ? "aspect-square"
                            : "aspect-[3/4]"
                          : previewCardAspect;

                      return (
                        <div key={card.id} className={`group relative isolate ${colSpan}`}>
                          {draft.ambilightGlow && (
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute -inset-2 -z-10 overflow-visible transition-all duration-500 group-hover:scale-110"
                            >
                              {card.coverUrl ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={card.coverUrl}
                                  alt=""
                                  className={`w-full h-full object-cover blur-xl saturate-150 scale-110 ${
                                    previewColorMode === "dark"
                                      ? "opacity-55"
                                      : "opacity-40"
                                  }`}
                                />
                              ) : (
                                <div
                                  style={{ backgroundColor: acc.accent }}
                                  className="w-full h-full rounded-full blur-xl opacity-25"
                                />
                              )}
                            </div>
                          )}

                          <div
                            style={{
                              backgroundColor: draft.glassSurfaces
                                ? previewColorMode === "dark"
                                  ? "rgba(255,255,255,0.06)"
                                  : "rgba(255,255,255,0.58)"
                                : pal.low,
                              borderColor:
                                draft.hoverEffect === "minimal_border"
                                  ? acc.accent
                                  : draft.glassSurfaces
                                    ? previewColorMode === "dark"
                                      ? "rgba(255,255,255,0.18)"
                                      : "rgba(255,255,255,0.7)"
                                    : pal.border,
                              borderRadius: radiusPx,
                              boxShadow: draft.glassSurfaces
                                ? previewColorMode === "dark"
                                  ? "inset 0 1px 0 rgba(255,255,255,0.14), 0 8px 24px rgba(0,0,0,0.4)"
                                  : "inset 0 1px 0 rgba(255,255,255,0.72), 0 8px 24px rgba(15,23,42,0.09)"
                                : undefined,
                            }}
                            className={`relative z-10 w-full ${masonryAspect} overflow-hidden border ${
                              draft.glassSurfaces ? "backdrop-blur-xl" : ""
                            }`}
                          >
                            {card.coverUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={card.coverUrl}
                                alt={card.title}
                                className={`w-full h-full object-cover ${previewHoverImgClass}`}
                              />
                            ) : (
                              <div className="w-full h-full flex flex-col items-center justify-center p-2 text-center">
                                <span
                                  style={{ color: pal.muted }}
                                  className="text-[8px] uppercase tracking-widest"
                                >
                                  0{idx + 1}
                                </span>
                              </div>
                            )}

                            {(!draft.showCardMeta ||
                              draft.gridStyle === "full_bleed") && (
                              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-2">
                                <span className="text-[9px] text-white font-semibold uppercase truncate">
                                  {card.title}
                                </span>
                              </div>
                            )}
                          </div>

                          {draft.showCardMeta &&
                            draft.gridStyle !== "full_bleed" && (
                              <div className="pt-1.5 flex items-start justify-between gap-1">
                                <div className="min-w-0">
                                  <div
                                    style={{ fontFamily: fonts.displayCss }}
                                    className="text-[11px] font-semibold uppercase leading-tight truncate"
                                  >
                                    {card.title}
                                  </div>
                                  <div
                                    style={{ color: pal.muted }}
                                    className="text-[8px] uppercase tracking-wider truncate"
                                  >
                                    {card.category} · {card.year}
                                  </div>
                                </div>
                                <span
                                  style={{ color: acc.accent }}
                                  className="text-[8px] font-semibold shrink-0"
                                >
                                  0{idx + 1}
                                </span>
                              </div>
                            )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
