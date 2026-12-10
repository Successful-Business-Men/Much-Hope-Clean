"use client";
// Adapted from karaui.kamisama-v0.my.id/components/blocks/feature-section

import { AnimatePresence, motion, useInView, useMotionValue, useReducedMotion } from "framer-motion";
import { AutoPlayToggle } from "@/components/site/AutoPlayToggle";
import { type KeyboardEvent, type ReactNode, useCallback, useEffect, useId, useRef, useState } from "react";
import { EASE_OUT } from "@/components/ui/feature-section-utils/ease";

export interface FeatureSectionItem {
  id: string;
  title: string;
  description: ReactNode;
  /** A short line above the title, such as a year. */
  kicker?: ReactNode;
  icon?: ReactNode;
  /** What the visual panel shows while this feature is active. */
  visual: ReactNode;
}

export interface FeatureSectionProps {
  features: FeatureSectionItem[];
  /** Names the tab list for screen readers. */
  label?: string;
  /** Controlled active feature id. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** Advance through features on a timer. Default true. */
  autoplay?: boolean;
  /** Milliseconds per feature. Default 6000, long enough to read each one. */
  interval?: number;
  /** Visual panel side at wide sizes. Default "right". */
  visualPosition?: "left" | "right";
  className?: string;
}

/**
 * A vertical tab list beside a visual panel that cross-fades and slides (in
 * the direction of travel) to each item's visual. With `autoplay`, the active
 * row fills a gold progress rail and moves on when it completes; hovering or
 * focusing the block pauses it, and it only runs while on screen.
 *
 * Much Hope changes to the original: styled by .fs-* classes in pages.css on
 * the site's type scale (16px and up, Playfair Display titles), a slower
 * default pace for older readers, no Pause button (Elia: hover or focus pauses it), an optional kicker
 * line (the year on About), and no autoplay for visitors who ask for reduced
 * motion.
 */
export function FeatureSection({
  features,
  label = "Features",
  value: valueProp,
  defaultValue,
  onValueChange,
  autoplay = true,
  interval = 6000,
  visualPosition = "right",
  className,
}: FeatureSectionProps) {
  const reduce = useReducedMotion();
  const baseId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const inView = useInView(rootRef, { amount: 0.3 });
  const [internal, setInternal] = useState(defaultValue ?? features[0]?.id ?? "");
  const controlled = valueProp !== undefined;
  const active = controlled ? valueProp : internal;
  const [dir, setDir] = useState<1 | -1>(1);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  // Stopped for good once someone picks a year or presses Pause, so a story
  // they chose never slides away from them (until Play or a reload).
  const [stopped, setStopped] = useState(false);
  const progress = useMotionValue(0);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const activeIndex = Math.max(
    0,
    features.findIndex((f) => f.id === active),
  );

  const select = useCallback(
    (index: number) => {
      const target = features[(index + features.length) % features.length];
      if (!target) return;
      setDir(index >= activeIndex ? 1 : -1);
      progress.set(0);
      if (!controlled) setInternal(target.id);
      onValueChange?.(target.id);
    },
    [features, activeIndex, controlled, onValueChange, progress],
  );

  const plays = autoplay && !reduce && features.length > 1;
  const running = plays && !stopped && !hovered && !focused && inView;

  // A frame loop owns the progress value so pausing holds the exact position.
  const selectRef = useRef(select);
  useEffect(() => {
    selectRef.current = select;
  }, [select]);
  useEffect(() => {
    if (!running) return;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const next = progress.get() + (now - last) / interval;
      last = now;
      if (next >= 1) {
        selectRef.current(activeIndex + 1);
      } else progress.set(next);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running, interval, progress, activeIndex]);

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const map: Record<string, number> = {
      ArrowDown: index + 1,
      ArrowRight: index + 1,
      ArrowUp: index - 1,
      ArrowLeft: index - 1,
      Home: 0,
      End: features.length - 1,
    };
    if (!(event.key in map)) return;
    event.preventDefault();
    const next = (map[event.key] + features.length) % features.length;
    select(next);
    tabRefs.current[next]?.focus();
  };

  const current = features[activeIndex];
  const panelId = `${baseId}-panel`;
  const slide = {
    enter: (d: number) => (reduce ? { opacity: 0 } : { opacity: 0, y: d * 28, scale: 0.98 }),
    center: { opacity: 1, y: 0, scale: 1 },
    exit: (d: number) =>
      reduce
        ? { opacity: 0 }
        : { opacity: 0, y: d * -28, scale: 0.98, transition: { duration: 0.2, ease: EASE_OUT } },
  };

  return (
    <div
      ref={rootRef}
      // Only a mouse resting on it, or keyboard focus, holds it still. A tap on
      // a phone leaves focus behind on the button it touched, which used to
      // stop the timer for good; now a tap just restarts the countdown, so
      // the story keeps moving on its own (Elia 12/10).
      onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => document.documentElement.dataset.input === "keyboard" && setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
      }}
      className={`fs${visualPosition === "left" ? " fs-left" : ""}${className ? ` ${className}` : ""}`}
    >
      <div className="fs-side">
        <div role="tablist" aria-orientation="vertical" aria-label={label} className="fs-tabs">
          {features.map((feature, i) => {
            const isActive = i === activeIndex;
            return (
              <button
                key={feature.id}
                ref={(node) => {
                  tabRefs.current[i] = node;
                }}
                type="button"
                role="tab"
                id={`${baseId}-tab-${feature.id}`}
                aria-selected={isActive}
                aria-controls={panelId}
                tabIndex={isActive ? 0 : -1}
                onClick={() => {
                  setStopped(true);
                  select(i);
                }}
                onKeyDown={(e) => {
                  if (e.key in { ArrowDown: 1, ArrowUp: 1, ArrowLeft: 1, ArrowRight: 1, Home: 1, End: 1 }) setStopped(true);
                  onKeyDown(e, i);
                }}
                className={`fs-tab${isActive ? " is-on" : ""}`}
              >
                {/* Progress rail: a track with a fill scaled from the top. */}
                <span aria-hidden="true" className="fs-rail">
                  {isActive ? (
                    <motion.span style={{ scaleY: plays && !stopped ? progress : 1 }} className="fs-rail-fill" />
                  ) : null}
                </span>
                <span className="fs-tab-head">
                  {feature.icon ? <span className="fs-icon">{feature.icon}</span> : null}
                  <span>
                    {feature.kicker ? <span className="fs-kicker">{feature.kicker}</span> : null}
                    <span className="fs-title">{feature.title}</span>
                  </span>
                </span>
                <AnimatePresence initial={false}>
                  {isActive ? (
                    // Height animated on purpose: the open row has to push the
                    // rows below it down, which a transform can't do.
                    <motion.span
                      key="desc"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={reduce ? { duration: 0 } : { duration: 0.28, ease: EASE_OUT }}
                      className="fs-desc-wrap"
                    >
                      <span className="fs-desc">{feature.description}</span>
                    </motion.span>
                  ) : null}
                </AnimatePresence>
              </button>
            );
          })}
        </div>
        {plays ? (
          <AutoPlayToggle
            className="fs-toggle"
            paused={stopped}
            onToggle={() => setStopped((v) => !v)}
            what={`moving through ${label}`}
          />
        ) : null}
      </div>

      <div
        id={panelId}
        role="tabpanel"
        aria-labelledby={current ? `${baseId}-tab-${current.id}` : undefined}
        className="fs-panel"
      >
        <AnimatePresence initial={false} mode="popLayout" custom={dir}>
          {current ? (
            <motion.div
              key={current.id}
              custom={dir}
              variants={slide}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.35, ease: EASE_OUT }}
              className="fs-visual"
            >
              {current.visual}
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default FeatureSection;
