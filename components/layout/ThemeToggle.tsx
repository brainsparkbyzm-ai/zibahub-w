"use client";

import { useEffect } from "react";

/**
 * ZibaHub now follows one consistent light visual system.
 * Kept as a null component for any legacy import so no old toggle can
 * re-enable a dark palette or render a second appearance control.
 */
export function ThemeToggle() {
  useEffect(() => {
    document.documentElement.dataset.theme = "light";
  }, []);

  return null;
}
