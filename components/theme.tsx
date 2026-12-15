"use client";

import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useState,
} from "react";
import { usePathname } from "next/navigation";
import { Moon, Sun } from "lucide-react";
import { useCmssyLocale } from "./cmssy-locale";
import { THEME_STORAGE_KEY } from "@/lib/theme-script";

export type Theme = "light" | "dark";

function storedTheme(): Theme {
  try {
    const value = localStorage.getItem(THEME_STORAGE_KEY);
    if (value === "dark" || value === "light") return value;
  } catch {
    // storage unavailable (private mode) - fall back to the system preference
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

const ThemeContext = createContext<{
  theme: Theme | null;
  toggle: () => void;
} | null>(null);

/**
 * The single owner of the theme.
 *
 * `data-theme` lives on `<html>`, which React 19 treats as a singleton: when
 * the root layout remounts it re-acquires the element and drops every
 * attribute that is not one of its props. The document layout sits on the
 * `[locale]` segment, so a language switch remounts it and the theme would
 * be wiped. Re-asserting it in a layout effect - which runs after the commit
 * but before the browser paints - puts it back in the same frame, so the reset
 * is never visible.
 */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme | null>(null);
  const pathname = usePathname();

  useLayoutEffect(() => {
    const current = storedTheme();
    document.documentElement.dataset.theme = current;
    setTheme(current);
  }, [pathname]);

  const toggle = useCallback(() => {
    setTheme((current) => {
      const next: Theme = current === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // storage unavailable - the choice still holds for this page view
      }
      return next;
    });
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, toggle }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used inside ThemeProvider");
  }
  return context;
}

const themeLabels: Record<string, [string,string]> = {
  en: ["Switch to light theme", "Switch to dark theme"],
  pl: ["Włącz jasny motyw", "Włącz ciemny motyw"],
  de: ["Helles Design aktivieren", "Dunkles Design aktivieren"],
  fr: ["Activer le thème clair", "Activer le thème sombre"],
  es: ["Activar tema claro", "Activar tema oscuro"],
};

export function ThemeToggle({ className = "" }: { className?: string }) {
  const { theme, toggle } = useTheme();
  const labels = themeLabels[useCmssyLocale()?.current ?? "en"] ?? themeLabels.en;

  // Until the first layout effect runs the icon would be a guess, and a wrong
  // one flashes on every load. An empty button of the right size does not.
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={
        labels[theme === "dark" ? 0 : 1]
      }
      className={`inline-flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground ${className}`}
    >
      {theme === "dark" ? (
        <Sun className="h-4 w-4" />
      ) : theme === "light" ? (
        <Moon className="h-4 w-4" />
      ) : null}
    </button>
  );
}
