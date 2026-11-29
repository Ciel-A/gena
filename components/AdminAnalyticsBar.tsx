"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Loader2, RotateCcw } from "lucide-react";

interface AnalyticsData {
  totalVisits: number;
  compCardDownloads: number;
  bookingClicks: number;
  lastUpdated: string | null;
  topAlbum: { _id: string; title: string; views: number } | null;
  configured: boolean;
}

const numberFormatter = new Intl.NumberFormat("es-AR");

async function fetchAnalytics(): Promise<AnalyticsData | null> {
  const res = await fetch("/api/admin/analytics", { cache: "no-store" });
  if (!res.ok) return null;
  return (await res.json()) as AnalyticsData;
}

export function AdminAnalyticsBar({
  onNotify,
}: {
  onNotify?: (message: string, isError?: boolean) => void;
}) {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    let active = true;
    fetchAnalytics()
      .then((d) => {
        if (active && d) setData(d);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleReset = useCallback(async () => {
    setResetting(true);
    try {
      const res = await fetch("/api/admin/analytics", { method: "DELETE" });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error || "No se pudieron reiniciar las métricas.");
      }
      const fresh = await fetchAnalytics();
      if (fresh) setData(fresh);
      onNotify?.("Métricas reiniciadas correctamente.");
    } catch (err) {
      onNotify?.(
        err instanceof Error ? err.message : "Error al reiniciar métricas.",
        true
      );
    } finally {
      setResetting(false);
      setConfirmReset(false);
    }
  }, [onNotify]);

  const fmt = (n: number | undefined) =>
    loading ? "—" : numberFormatter.format(n ?? 0);

  const kpis: { label: string; value: string; detail?: string }[] = [
    { label: "Visitas totales", value: fmt(data?.totalVisits) },
    {
      label: "Álbum más visto",
      value: loading ? "—" : data?.topAlbum?.title || "Sin datos aún",
      detail: data?.topAlbum
        ? `${numberFormatter.format(data.topAlbum.views)} vistas`
        : undefined,
    },
    { label: "Descargas de Comp Card", value: fmt(data?.compCardDownloads) },
    { label: "Clics a Booking / Contacto", value: fmt(data?.bookingClicks) },
  ];

  const lastUpdatedText = data?.lastUpdated
    ? new Date(data.lastUpdated).toLocaleString("es-AR", {
        dateStyle: "short",
        timeStyle: "short",
      })
    : null;

  return (
    <section
      aria-label="Métricas del portfolio"
      className="w-full px-margin-mobile md:px-margin pt-space-md"
    >
      <div className="border border-outline-variant/30 bg-surface-container-lowest">
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-outline-variant/25">
          {kpis.map((kpi) => (
            <div key={kpi.label} className="p-4 md:p-5 flex flex-col gap-1.5 min-w-0">
              <span className="font-label-sm uppercase tracking-[0.18em] text-on-surface-variant">
                {kpi.label}
              </span>
              <span
                className="font-headline-md text-on-surface truncate"
                title={kpi.value}
              >
                {kpi.value}
              </span>
              {kpi.detail && (
                <span className="font-label-sm uppercase tracking-widest text-secondary">
                  {kpi.detail}
                </span>
              )}
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-outline-variant/25 px-4 py-2">
          <span className="text-xs text-neutral-400">
            {data && !data.configured
              ? "Configurá SANITY_API_WRITE_TOKEN para registrar métricas reales."
              : lastUpdatedText
                ? `Última actividad: ${lastUpdatedText} · No incluye visitas a /admin ni recargas de la misma sesión.`
                : "Las métricas se registran automáticamente (1 por sesión, excluye /admin)."}
          </span>

          {confirmReset ? (
            <div className="flex items-center gap-2">
              <span className="font-label-sm uppercase tracking-wider text-on-surface-variant">
                ¿Reiniciar todo a cero?
              </span>
              <button
                type="button"
                onClick={handleReset}
                disabled={resetting}
                className="font-label-sm uppercase tracking-wider px-2.5 py-1 bg-red-600 text-white hover:bg-red-700 transition-colors cursor-pointer disabled:opacity-60 inline-flex items-center gap-1"
              >
                {resetting && <Loader2 className="w-3 h-3 animate-spin" />}
                Sí, reiniciar
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                disabled={resetting}
                className="font-label-sm uppercase tracking-wider px-2.5 py-1 text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              disabled={loading || !data?.configured}
              className="inline-flex items-center gap-1.5 font-label-sm uppercase tracking-wider text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <RotateCcw className="w-3 h-3" strokeWidth={1.8} />
              Reiniciar métricas
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
