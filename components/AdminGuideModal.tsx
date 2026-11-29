"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Compass,
  HelpCircle,
  Images,
  Link2,
  Palette,
  ShieldCheck,
  UserCheck,
  X,
} from "lucide-react";

interface AdminGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  appearanceLocked: boolean;
  onNavigateTab?: (tab: "albums" | "profile" | "appearance") => void;
}

interface GuideSection {
  id: string;
  title: string;
  kicker: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  targetTab: "albums" | "profile" | "appearance";
  ctaLabel: string;
  steps: React.ReactNode[];
}

export function AdminGuideModal({
  isOpen,
  onClose,
  appearanceLocked,
  onNavigateTab,
}: AdminGuideModalProps) {
  const [activeId, setActiveId] = useState<string>("primeros-pasos");

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, onClose]);

  const sections = useMemo<GuideSection[]>(() => {
    const list: GuideSection[] = [
      {
        id: "primeros-pasos",
        title: "Primeros pasos",
        kicker: "01 · Tu perfil",
        icon: UserCheck,
        targetTab: "profile",
        ctaLabel: "Ir a Mi Perfil y Medidas",
        steps: [
          <>
            Entrá en <strong>Mi Perfil y Medidas</strong>, subí tus retratos con{" "}
            <strong>Cambiar Foto Hero</strong> y <strong>Cambiar Polaroid</strong>, y cargá tus medidas.
          </>,
          <>
            Sumá tu video opcional en{" "}
            <strong>Subir clip corto (.MP4 / .WebM · máx 4MB)</strong> y completá tu{" "}
            <strong>Email de Booking</strong> y <strong>WhatsApp</strong>.
          </>,
          <>
            Elegí las 4 fotos de tu <strong>Comp Card / Sed Card PDF</strong> y tocá{" "}
            <strong>Guardar Perfil y Medidas</strong> arriba a la derecha.
          </>,
        ],
      },
      {
        id: "albumes-fotos",
        title: "Álbumes y Fotos",
        kicker: "02 · Tus series",
        icon: Images,
        targetTab: "albums",
        ctaLabel: "Ir a Mis Álbumes",
        steps: [
          <>
            En <strong>Mis Álbumes</strong>, tocá <strong>Nuevo Álbum</strong>, completá el título y pasá a la pestaña{" "}
            <strong>Fotos &amp; Media</strong>.
          </>,
          <>
            Subí tus fotos o clips, arrastralos para ordenar y marcá la imagen principal con{" "}
            <strong>★ Portada</strong>.
          </>,
          <>
            Tocá <strong>⌖ Punto Focal</strong> haciendo clic en el rostro para que no se corte, usá{" "}
            <strong>✎</strong> para notas y tocá <strong>Guardar Cambios</strong>.
          </>,
        ],
      },
      {
        id: "privacidad-agencias",
        title: "Privacidad y Agencias",
        kicker: "03 · Visibilidad",
        icon: ShieldCheck,
        targetTab: "albums",
        ctaLabel: "Ver mis álbumes",
        steps: [
          <>
            Elegí <strong>Público</strong> (inicio), <strong>No listado</strong>{" "}
            (solo con link) o <strong>Privado</strong>, y sumá{" "}
            <strong>Contraseña de acceso (opcional)</strong> si requiere clave.
          </>,
          <>
            Tocá <strong>Copiar link directo</strong> en cualquier tarjeta para mandar un casting por WhatsApp o mail.
          </>,
          <>
            En <strong>Datos del Álbum</strong>, activá{" "}
            <strong>Permitir descarga a agencias (.ZIP)</strong> o{" "}
            <strong>Proteger fotos (marca de agua y bloqueo de clic derecho)</strong>.
          </>,
        ],
      },
    ];

    if (!appearanceLocked) {
      list.push({
        id: "diseno-estilo",
        title: "Diseño y Link-in-Bio",
        kicker: "04 · Estética y redes",
        icon: Palette,
        targetTab: "appearance",
        ctaLabel: "Abrir Apariencia",
        steps: [
          <>
            Abrí <strong>Apariencia</strong>, elegí uno de los 5{" "}
            <strong>Presets Maestros</strong> (incluido <strong>Aero Glass</strong>) y probalo en la{" "}
            <strong>Vista Previa en Vivo</strong>.
          </>,
          <>
            Activá <strong>Superficies de Cristal (Aero Glass)</strong> o{" "}
            <strong>Luz Ambilight</strong> y tocá{" "}
            <strong>Guardar apariencia</strong>.
          </>,
          <>
            En <strong>Mi Perfil y Medidas</strong>, tocá{" "}
            <strong>Copiar Link-in-Bio (/links)</strong> para pegarlo en Instagram o TikTok.
          </>,
        ],
      });
    } else {
      list.push({
        id: "diseno-estilo",
        title: "Link-in-Bio",
        kicker: "04 · Redes sociales",
        icon: Link2,
        targetTab: "profile",
        ctaLabel: "Ir a Mi Perfil y Medidas",
        steps: [
          <>
            En <strong>Mi Perfil y Medidas</strong> tenés tu tarjeta{" "}
            <strong>Link-in-Bio nativo (/links)</strong> lista para Instagram y TikTok.
          </>,
          <>
            Si querés sumar prensa o redes adicionales, tocá{" "}
            <strong>+ Agregar link extra</strong> (hasta 3 botones).
          </>,
          <>
            Tocá <strong>Copiar Link-in-Bio (/links)</strong> y pegá ese enlace directo en tu biografía.
          </>,
        ],
      });
    }

    list.push({
      id: "viajes-metricas",
      title: "Reservas y Seguridad",
      kicker: "05 · Agenda y respaldo",
      icon: Compass,
      targetTab: "profile",
      ctaLabel: "Ir a Mi Perfil y Medidas",
      steps: [
        <>
          En <strong>Radar de Disponibilidad &amp; Viajes</strong> actualizá tu{" "}
          <strong>Ciudad Actual</strong>, y marcá días ocupados en el{" "}
          <strong>Calendario de disponibilidad</strong>.
        </>,
        <>
          Revisá arriba tus visitas y descargas reales, y mirá tu barra de 100 GB disponibles en{" "}
          <strong>Mi Perfil y Medidas</strong>.
        </>,
        <>
          En <strong>Copia de seguridad</strong>, usá{" "}
          <strong>Exportar respaldo (.JSON)</strong> o{" "}
          <strong>Importar respaldo (.JSON)</strong> para resguardar tus datos en 1 clic.
        </>,
      ],
    });

    return list;
  }, [appearanceLocked]);

  const currentSection =
    sections.find((s) => s.id === activeId) || sections[0];

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Guía rápida de uso"
      onClick={onClose}
      className="fixed inset-0 z-[70] bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[90vh] bg-surface-container-lowest border border-outline-variant/50 shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 bg-surface-container-low border-b border-outline-variant/30 flex items-start justify-between gap-4 shrink-0">
          <div>
            <span className="font-label-caps uppercase tracking-[0.22em] text-secondary flex items-center gap-1.5">
              <HelpCircle className="w-3.5 h-3.5" strokeWidth={1.8} />
              <span>Guía Rápida · Lectura en 2 minutos</span>
            </span>
            <h2 className="font-headline-md text-on-surface mt-0.5">
              Cómo actualizar tu portfolio paso a paso
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar guía"
            className="p-1.5 text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" strokeWidth={1.6} />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 flex-1 min-h-0">
          {/* Quick Tabs Selector */}
          <div
            className={`grid grid-cols-2 ${
              sections.length === 5 ? "sm:grid-cols-5" : "sm:grid-cols-4"
            } gap-1.5`}
          >
            {sections.map((sec) => {
              const Icon = sec.icon;
              const isSelected = currentSection.id === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setActiveId(sec.id)}
                  className={`p-2.5 border text-left transition-colors cursor-pointer flex flex-col justify-between gap-2 ${
                    isSelected
                      ? "bg-primary text-on-primary border-primary"
                      : "bg-surface-container-low/70 text-on-surface-variant hover:text-on-surface border-outline-variant/35"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" strokeWidth={1.7} />
                  <span className="font-label-sm uppercase tracking-wider leading-tight block">
                    {sec.title}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active Card: Max 3 Single-Line Steps */}
          <div className="border border-outline-variant/35 bg-surface p-4 sm:p-5 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-outline-variant/25">
              <div>
                <span className="font-label-sm uppercase tracking-widest text-secondary block">
                  {currentSection.kicker}
                </span>
                <h3 className="font-headline-md text-on-surface">
                  {currentSection.title}
                </h3>
              </div>

              {onNavigateTab && (
                <button
                  type="button"
                  onClick={() => {
                    onNavigateTab(currentSection.targetTab);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-surface-container-low hover:bg-surface-container border border-outline-variant/40 font-label-sm uppercase tracking-wider text-on-surface cursor-pointer transition-colors"
                >
                  <span>{currentSection.ctaLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.7} />
                </button>
              )}
            </div>

            <ol className="space-y-2.5">
              {currentSection.steps.map((stepNode, idx) => (
                <li
                  key={`${currentSection.id}-step-${idx}`}
                  className="flex items-start gap-3 font-body-md text-on-surface leading-snug"
                >
                  <span className="w-5 h-5 bg-surface-container-high text-on-surface font-label-sm flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <span>{stepNode}</span>
                </li>
              ))}
            </ol>
          </div>

          {/* 3 Frequent Questions (1-Line Answers) */}
          <div className="bg-surface-container-low/70 border border-outline-variant/30 p-4 space-y-2.5">
            <span className="font-label-caps uppercase tracking-widest text-secondary block">
              3 dudas frecuentes
            </span>

            <div className="space-y-2 text-xs sm:text-sm">
              <div className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-2">
                <strong className="text-on-surface shrink-0">
                  ¿Cuánto pueden pesar las fotos?
                </strong>
                <span className="text-on-surface-variant">
                  → Subilas en alta calidad (hasta 25 MB); el sistema las optimiza solas.
                </span>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-2">
                <strong className="text-on-surface shrink-0">
                  ¿Cómo subo un video largo?
                </strong>
                <span className="text-on-surface-variant">
                  → Clips cortos (&lt;4 MB) van directo; para reels largos pegá el link de Vimeo o YouTube.
                </span>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-2">
                <strong className="text-on-surface shrink-0">
                  ¿Cuánto espacio tengo?
                </strong>
                <span className="text-on-surface-variant">
                  → 100 GB incluidos (miles de fotos); ves tu barra de uso real en Mi Perfil y Medidas.
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Discreet Support Footer */}
        <div className="px-4 sm:px-6 py-3 bg-surface-container-low border-t border-outline-variant/30 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <p className="text-xs text-on-surface-variant">
            ¿Necesitás ayuda técnica? Escribile a{" "}
            <a
              href="https://www.instagram.com/maxi_ciel/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-on-surface hover:text-secondary underline underline-offset-4 transition-colors font-medium"
            >
              Maximiliano Montenegro
            </a>
          </p>

          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 bg-primary text-on-primary font-label-sm uppercase tracking-widest cursor-pointer"
          >
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
}
