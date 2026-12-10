"use client";

import { Pause, Play } from "lucide-react";

/**
 * The small Pause / Play pill beside anything that moves on its own
 * (WCAG 2.2.2). It shows a word as well as an icon, so nobody has to guess
 * what the symbol means. `what` names the thing it controls for screen readers.
 */
export function AutoPlayToggle({
  paused,
  onToggle,
  what,
  className,
}: {
  paused: boolean;
  onToggle: () => void;
  what: string;
  className?: string;
}) {
  return (
    <button type="button" className={`mh-auto-toggle${className ? ` ${className}` : ""}`} onClick={onToggle}>
      {paused ? (
        <Play size={16} strokeWidth={2} aria-hidden="true" />
      ) : (
        <Pause size={16} strokeWidth={2} aria-hidden="true" />
      )}
      <span>{paused ? "Play" : "Pause"}</span>
      <span className="sr-only"> {what}</span>
    </button>
  );
}
