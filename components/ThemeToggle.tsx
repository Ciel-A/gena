"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "./ThemeProvider";

export function ThemeToggle({ className = "" }: { className?: string }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
      title={isDark ? "Modo Claro · Atelier" : "Modo Oscuro · Haute Noir"}
      className={`w-8 h-8 flex items-center justify-center border border-outline-variant/60 text-on-surface hover:bg-primary hover:text-on-primary hover:border-primary transition-colors cursor-pointer ${className}`}
    >
      {isDark ? (
        <Sun className="w-3.5 h-3.5" strokeWidth={1.6} />
      ) : (
        <Moon className="w-3.5 h-3.5" strokeWidth={1.6} />
      )}
    </button>
  );
}
