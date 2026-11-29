"use client";

import React, { useCallback, useSyncExternalStore } from "react";

export type ThemeMode = "light" | "dark";

const STORAGE_KEY = "atelier-editorial-theme";
const listeners = new Set<() => void>();

function emitChange() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      applyThemeClass(getClientSnapshot());
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function getClientSnapshot(): ThemeMode {
  if (typeof window === "undefined") return "light";
  const root = document.documentElement;
  const defaultMode = root.getAttribute("data-default-mode") || "light";
  const allowToggle = root.getAttribute("data-allow-theme-toggle") !== "false";
  const isAdmin = window.location.pathname.startsWith("/admin");
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;

  if (!allowToggle && !isAdmin) {
    return defaultMode === "dark" || (defaultMode === "system" && prefersDark)
      ? "dark"
      : "light";
  }

  const saved = window.localStorage.getItem(STORAGE_KEY);
  if (saved === "dark" || saved === "light") return saved;
  if (root.classList.contains("dark")) return "dark";
  if (defaultMode === "dark") return "dark";
  if (defaultMode === "light") return "light";
  return prefersDark ? "dark" : "light";
}

function getServerSnapshot(): ThemeMode {
  return "light";
}

function applyThemeClass(mode: ThemeMode) {
  if (typeof document === "undefined") return;
  if (mode === "dark") {
    document.documentElement.classList.add("dark");
  } else {
    document.documentElement.classList.remove("dark");
  }
}

export function useTheme() {
  const theme = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot
  );

  const setTheme = useCallback((next: ThemeMode) => {
    window.localStorage.setItem(STORAGE_KEY, next);
    applyThemeClass(next);
    emitChange();
  }, []);

  const toggleTheme = useCallback(() => {
    const current = getClientSnapshot();
    const next: ThemeMode = current === "dark" ? "light" : "dark";
    window.localStorage.setItem(STORAGE_KEY, next);
    applyThemeClass(next);
    emitChange();
  }, []);

  return { theme, setTheme, toggleTheme };
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
