"use client";

import Link from "next/link";
import { useLanguage } from "@/components/LanguageProvider";

export default function NotFound() {
  const { t } = useLanguage();

  return (
    <section className="w-full min-h-[70vh] px-margin-mobile md:px-margin flex flex-col items-center justify-center text-center gap-space-md">
      <span className="font-label-caps uppercase tracking-[0.28em] text-secondary">
        {t("notFoundKicker")}
      </span>
      <h1 className="font-display-editorial uppercase text-on-surface">
        {t("notFoundTitle")}
      </h1>
      <p className="font-body-lg text-on-surface-variant max-w-md">
        {t("notFoundBody")}
      </p>
      <Link
        href="/"
        className="mt-2 bg-primary text-on-primary hover:bg-secondary hover:text-on-secondary transition-colors px-space-md py-4 font-label-caps uppercase tracking-widest"
      >
        {t("backToPortfolio")}
      </Link>
    </section>
  );
}
