"use client";

import React, { createContext, useContext } from "react";
import { DEFAULT_APPEARANCE, type SiteAppearance } from "@/lib/themePresets";

const AppearanceContext = createContext<SiteAppearance>(DEFAULT_APPEARANCE);

export function AppearanceProvider({
  appearance,
  children,
}: {
  appearance: SiteAppearance;
  children: React.ReactNode;
}) {
  return (
    <AppearanceContext.Provider value={appearance}>
      {children}
    </AppearanceContext.Provider>
  );
}

export function useAppearance(): SiteAppearance {
  return useContext(AppearanceContext);
}
