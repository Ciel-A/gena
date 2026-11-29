"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, Lock } from "lucide-react";
import { useLanguage } from "./LanguageProvider";
import { translateCategory } from "@/lib/i18n";
import { formatCategoryLabel } from "@/lib/siteConfig";

interface AlbumPasswordGateProps {
  slug: string;
  title: string;
  category: string;
  year?: string;
}

export function AlbumPasswordGate({
  slug,
  title,
  category,
  year,
}: AlbumPasswordGateProps) {
  const router = useRouter();
  const { t, lang } = useLanguage();
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  const categoryText = translateCategory(category, lang, formatCategoryLabel);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim() || loading) return;
    setLoading(true);
    setError(false);

    try {
      const res = await fetch("/api/album/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, password }),
      });

      if (!res.ok) {
        setError(true);
        setLoading(false);
        return;
      }

      router.refresh();
    } catch {
      setError(true);
      setLoading(false);
    }
  };

  return (
    <section className="w-full min-h-[calc(100vh-8rem)] px-margin-mobile md:px-margin py-space-xl flex items-center justify-center bg-surface">
      <div className="w-full max-w-md border border-outline-variant/40 bg-surface-container-lowest p-space-md sm:p-space-lg flex flex-col gap-space-md editorial-card-radius">
        <div className="flex items-center justify-between">
          <div className="w-10 h-10 bg-surface-container flex items-center justify-center text-on-surface editorial-card-radius">
            <Lock className="w-4 h-4" strokeWidth={1.7} />
          </div>
          <span className="font-label-sm uppercase tracking-widest text-on-surface-variant">
            {categoryText}
            {year ? ` · ${year}` : ""}
          </span>
        </div>

        <div>
          <span className="font-label-caps uppercase tracking-[0.24em] text-secondary block mb-1">
            {t("privateAccessKicker")}
          </span>
          <h1 className="font-headline-lg uppercase text-on-surface leading-tight">
            {t("privateAccessTitle")}
          </h1>
          <p className="font-label-sm uppercase tracking-widest text-on-surface mt-1">
            {title}
          </p>
          <p className="font-body-md text-on-surface-variant mt-2 leading-relaxed">
            {t("privateAccessBody")}
          </p>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
          <input
            type="password"
            autoFocus
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (error) setError(false);
            }}
            placeholder={t("privateAccessPlaceholder")}
            className="w-full bg-surface-container-low border border-outline-variant/50 focus:border-primary px-3.5 py-3 font-body-md text-on-surface outline-none editorial-card-radius"
          />

          {error && (
            <p className="text-xs text-error font-medium">
              {t("privateAccessError")}
            </p>
          )}

          <button
            type="submit"
            disabled={!password.trim() || loading}
            className="w-full py-3.5 px-space-md bg-primary text-on-primary hover:bg-secondary hover:text-on-secondary transition-colors font-label-caps uppercase tracking-widest inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 editorial-card-radius"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>
              {loading ? t("privateAccessUnlocking") : t("privateAccessUnlock")}
            </span>
          </button>
        </form>

        <div className="pt-2 border-t border-outline-variant/25">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 font-label-sm uppercase tracking-widest text-on-surface-variant hover:text-on-surface transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.6} />
            <span>{t("backToAlbums")}</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
