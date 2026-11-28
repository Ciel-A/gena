"use client";

import React from "react";
import Link from "next/link";
import { signIn, signOut } from "next-auth/react";
import { ArrowLeft, Lock, ShieldAlert } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import { siteConfig } from "@/lib/siteConfig";

export function AdminSignInView({
  oauthConfigured,
}: {
  oauthConfigured: boolean;
}) {
  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col justify-between">
      <header className="h-16 w-full px-margin-mobile md:px-margin flex items-center justify-between border-b border-outline-variant/30">
        <div className="flex items-center gap-2">
          <Link href="/" className="font-headline-md uppercase tracking-tight">
            {siteConfig.brandName}
          </Link>
          <span className="bg-surface-container text-on-surface-variant font-label-caps px-2 py-0.5 uppercase">
            CMS
          </span>
        </div>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Link
            href="/"
            className="font-label-caps uppercase text-on-surface-variant hover:text-on-surface transition-colors inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.6} />
            <span>Volver al Portfolio</span>
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-margin-mobile py-space-xl">
        <div className="w-full max-w-md bg-surface-container-lowest border border-outline-variant/40 p-space-md md:p-space-lg flex flex-col gap-space-md">
          <div className="w-10 h-10 bg-surface-container flex items-center justify-center text-on-surface">
            <Lock className="w-4 h-4" strokeWidth={1.6} />
          </div>

          <div>
            <span className="font-label-caps uppercase tracking-widest text-secondary block mb-1">
              ATELIER CMS · AUTOGESTIÓN
            </span>
            <h1 className="font-headline-lg uppercase text-on-surface">
              Acceso Editorial
            </h1>
            <p className="font-body-md text-on-surface-variant mt-2">
              Iniciá sesión con tu cuenta de Google autorizada para gestionar
              álbumes, fotografías en alta resolución, medidas y disponibilidad.
            </p>
          </div>

          {!oauthConfigured && (
            <div className="bg-surface-container-low border border-outline-variant/50 p-3 font-body-md text-on-surface-variant">
              Configurá <code className="text-on-surface">GOOGLE_CLIENT_ID</code>
              , <code className="text-on-surface">GOOGLE_CLIENT_SECRET</code> y{" "}
              <code className="text-on-surface">ALLOWED_EMAILS</code> en{" "}
              <code className="text-on-surface">.env.local</code> para habilitar
              el inicio de sesión OAuth.
            </div>
          )}

          <button
            type="button"
            onClick={() => signIn("google", { callbackUrl: "/admin" })}
            className="w-full bg-primary text-on-primary hover:bg-secondary hover:text-on-secondary transition-colors py-4 px-space-md font-label-caps uppercase tracking-widest cursor-pointer"
          >
            Continuar con Google
          </button>
        </div>
      </main>

      <footer className="py-6 px-margin-mobile md:px-margin border-t border-outline-variant/25 text-center font-label-sm uppercase tracking-widest text-on-surface-variant">
        {siteConfig.cmsVersionLabel}
      </footer>
    </div>
  );
}

export function AdminRestrictedView({ email }: { email: string }) {
  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col justify-between">
      <header className="h-16 w-full px-margin-mobile md:px-margin flex items-center justify-between border-b border-outline-variant/30">
        <div className="flex items-center gap-2">
          <Link href="/" className="font-headline-md uppercase tracking-tight">
            {siteConfig.brandName}
          </Link>
          <span className="bg-surface-container text-on-surface-variant font-label-caps px-2 py-0.5 uppercase">
            CMS
          </span>
        </div>
        <ThemeToggle />
      </header>

      <main className="flex-1 flex items-center justify-center px-margin-mobile py-space-xl">
        <div className="w-full max-w-md bg-surface-container-lowest border border-outline-variant/40 p-space-md md:p-space-lg flex flex-col gap-space-md">
          <div className="w-10 h-10 bg-error-container text-on-error-container flex items-center justify-center">
            <ShieldAlert className="w-5 h-5" strokeWidth={1.6} />
          </div>

          <div>
            <span className="font-label-caps uppercase tracking-widest text-error block mb-1">
              SEGURIDAD · WHITELIST
            </span>
            <h1 className="font-headline-lg uppercase text-on-surface">
              Acceso Restringido
            </h1>
            <p className="font-body-md text-on-surface-variant mt-2">
              La cuenta <strong className="text-on-surface">{email}</strong> no
              se encuentra autorizada en la lista{" "}
              <code className="text-on-surface">ALLOWED_EMAILS</code> de este
              portfolio.
            </p>
          </div>

          <div className="flex flex-col gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => signOut({ callbackUrl: "/admin" })}
              className="w-full bg-primary text-on-primary hover:bg-secondary hover:text-on-secondary transition-colors py-3.5 px-space-md font-label-caps uppercase tracking-widest cursor-pointer"
            >
              Cambiar de Cuenta
            </button>
            <Link
              href="/"
              className="w-full border border-outline-variant/60 text-on-surface hover:bg-surface-container transition-colors py-3.5 px-space-md font-label-caps uppercase tracking-widest text-center"
            >
              Volver al Portfolio Público
            </Link>
          </div>
        </div>
      </main>

      <footer className="py-6 px-margin-mobile md:px-margin border-t border-outline-variant/25 text-center font-label-sm uppercase tracking-widest text-on-surface-variant">
        {siteConfig.cmsVersionLabel}
      </footer>
    </div>
  );
}
