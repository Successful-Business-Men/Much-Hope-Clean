"use client";

import { useCallback, useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { cn } from "./cn";

export interface Feature {
  step: string;
  title?: string;
  content: string;
  /** Public path of the step's photograph, or null for a plain deep-color panel. */
  image?: string | null;
}

interface FeatureStepsProps {
  features: Feature[];
  className?: string;
  /** Optional heading. Omit when the surrounding page supplies its own. */
  title?: string;
  autoPlayInterval?: number;
  /** false: the steps change only when someone picks one (no timer). */
  autoPlay?: boolean;
}

/**
 * A stepped feature showcase. Pointing at a step (hover), tabbing to it, or
 * tapping it makes it the active step, and the photo beside the list always
 * shows that step's photo: the highlight and the photo come from the same
 * index, so they can never disagree. With autoPlay on, the steps also advance
 * on a timer, and any hover, focus or tap takes over from it.
 *
 * Styled in the site's palette (plum / gold / cream, display serif) rather
 * than shadcn's primary/muted tokens, so it reads as part of this site.
 */
export function FeatureSteps({
  features,
  className,
  title,
  autoPlayInterval = 4500,
  autoPlay = true,
}: FeatureStepsProps) {
  const reduce = useReducedMotion();
  const [current, setCurrent] = useState(0);
  // Progress is tracked only to time the auto-advance; it is no longer shown.
  const [, setProgress] = useState(0);

  // With autoPlay on, the steps advance on their own unless reduced motion is
  // set. Home turns it off so a step never changes while someone is reading.
  useEffect(() => {
    if (reduce || !autoPlay) return;
    const id = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          setCurrent((c) => (c + 1) % features.length);
          return 0;
        }
        return p + 100 / (autoPlayInterval / 100);
      });
    }, 100);
    return () => clearInterval(id);
  }, [reduce, autoPlay, features.length, autoPlayInterval]);

  // Hover, focus or a tap makes a step active and restarts its countdown.
  const select = useCallback((i: number) => {
    setCurrent(i);
    setProgress(0);
  }, []);

  return (
    <div className={cn("w-full", className)}>
      {title ? (
        <h2 className="mb-10 text-center font-display text-[length:var(--fs-h2)] text-plum-900">{title}</h2>
      ) : null}

      <div className="grid items-center gap-8 md:grid-cols-2 md:gap-12">
        {/* Steps: hover, focus or tap to select. */}
        <ol className="order-2 space-y-2 md:order-1">
          {features.map((f, i) => {
            const on = i === current;
            return (
              <li key={f.step}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => select(i)}
                  onFocus={() => select(i)}
                  // Mouse only: on touch screens a tap already selects.
                  onPointerEnter={(e) => {
                    if (e.pointerType === "mouse") select(i);
                  }}
                  className={cn(
                    "flex w-full cursor-pointer items-start gap-4 rounded-2xl border px-5 py-4 text-left transition-colors duration-300",
                    on ? "border-cream-300 bg-cream-50 shadow-soft" : "border-transparent hover:bg-cream-50/70",
                  )}
                >
                  <span
                    className={cn(
                      "mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border text-base font-semibold transition-colors duration-300",
                      on ? "border-plum-800 bg-plum-800 text-cream-50" : "border-plum-800/40 bg-cream-50 text-plum-800",
                    )}
                  >
                    {f.step}
                  </span>
                  <span className="block">
                    <span className="block font-display text-[length:var(--fs-h3)] font-semibold leading-[var(--lh-heading)] text-plum-900">
                      {f.title ?? f.step}
                    </span>
                    <span className="mt-1.5 block text-[length:var(--fs-body)] leading-relaxed text-ink-soft">
                      {f.content}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>

        {/* Photo stage: every step's photo is stacked here and only the
            active step's photo is visible, so the photo always matches the
            highlighted step. Each one fills the frame edge to edge. */}
        <div className="relative order-1 h-[340px] w-full overflow-hidden rounded-2xl border border-cream-300 bg-plum-900 shadow-soft md:order-2 md:h-[440px]">
          {features.map((f, i) =>
            f.image ? (
              <div
                key={f.step}
                aria-hidden="true"
                className={cn(
                  "absolute inset-0 bg-cover bg-center",
                  reduce ? "" : "transition-opacity duration-500 ease-out",
                  i === current ? "opacity-100" : "opacity-0",
                )}
                // Loaded by LazyPhotos as the stage nears the screen.
                data-img={f.image}
                style={{ backgroundImage: "var(--img, none)" }}
              />
            ) : null,
          )}
        </div>
      </div>
    </div>
  );
}
