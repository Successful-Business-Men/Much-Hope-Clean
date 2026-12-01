"use client";

import { useEffect } from "react";

/**
 * Focus rings only for people moving with the keyboard.
 *
 * Browsers count any key press as "keyboard use", so a screenshot shortcut or
 * Cmd+Tab after clicking a menu link made its focus ring appear. This marks
 * the page `data-input="keyboard"` only after Tab or an arrow key, and back
 * to "pointer" on any click or tap; site.css hides rings in pointer mode.
 */
const NAV_KEYS = new Set(["Tab", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Enter", " "]);

export function InputModality() {
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.input = "pointer";
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (NAV_KEYS.has(e.key)) root.dataset.input = "keyboard";
    };
    const onPointer = () => {
      root.dataset.input = "pointer";
    };
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("pointerdown", onPointer, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("pointerdown", onPointer, true);
      delete root.dataset.input;
    };
  }, []);
  return null;
}
