"use client";

import { useEffect } from "react";
import { THEME_STORAGE_KEY } from "@/lib/theme";

/**
 * The customer page is always light (it is the shop's receipt, not the seller's app).
 * Forces light while mounted without touching the seller's saved preference, and restores
 * that preference if the visitor navigates back into the app client-side.
 */
export function ForceLightTheme() {
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = "light";
    return () => {
      let stored: string | null = null;
      try {
        stored = localStorage.getItem(THEME_STORAGE_KEY);
      } catch {
        // storage unavailable; fall back to light
      }
      root.dataset.theme = stored === "dark" ? "dark" : "light";
    };
  }, []);
  return null;
}
