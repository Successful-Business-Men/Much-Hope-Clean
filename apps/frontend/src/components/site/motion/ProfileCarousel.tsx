"use client";

import { type PointerEvent as ReactPointerEvent, useCallback, useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { AutoPlayToggle } from "@/components/site/AutoPlayToggle";
import { cn } from "./cn";

/**
 * The profile-card carousel: a square photograph with a
 * card overlapping its right edge, and prev / thumbnails / next beneath.
 * It advances every three seconds, holds while hovered, focused, off screen
 * or in a background tab, and never starts under prefers-reduced-motion.
 */

export interface CarouselProfile {
  /** The card's heading. */
  name: string;
  /** The line under it: a role, a region, a category. */
  title?: string;
  description: string;
  /** A path under /public. Served from this origin only. */
  imageUrl: string;
  /** Where this card sits in the run, shown above the heading. */
  eyebrow?: string;
}

export interface TestimonialCarouselProps {
  items: readonly CarouselProfile[];
  /** Names the carousel for assistive technology. */
  label: string;
  className?: string;
}

export function TestimonialCarousel({ items, label, className }: TestimonialCarouselProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const reduce = useReducedMotion();
  const baseId = useId();
  const stageRef = useRef<HTMLDivElement>(null);

  /**
   * A thumbnail switches the item on click, never on hover (owner request),
   * which is how the home page's question rows already behave. The pointer can
   * cross the rail on its way to an arrow without the stage changing under it.
   */

  /**
   * The run advances on its own every few seconds and keeps doing so: a
   * deliberate move restarts the countdown rather than ending it (owner
   * request), so the item you just chose gets a full turn before the rail
   * moves on, and the rail never goes permanently still.
   *
   * Bumping `timerEpoch` is what restarts it. It is a dependency of the
   * interval effect below, so a change tears the running interval down and
   * builds a fresh one instead of leaving the visitor whatever was left of the
   * tick that was already in flight.
   */
  const [timerEpoch, setTimerEpoch] = useState(0);
  const restartTimer = useCallback(() => setTimerEpoch((n) => n + 1), []);
  /**
   * Accessibility pass (12/10): a tap, swipe or arrow now stops the run for
   * good instead of restarting it, so the item someone chose stays put
   * (Baymard, WCAG 2.2.2). The visible Pause / Play pill starts it again.
   */
  const [stopped, setStopped] = useState(false);
  const stopAuto = useCallback(() => setStopped(true), []);
  /** Momentary holds: pointer over it, focus inside it, scrolled away, tab hidden. */
  const [pointerOver, setPointerOver] = useState(false);
  const [focusWithin, setFocusWithin] = useState(false);
  const [onScreen, setOnScreen] = useState(false);
  const [tabVisible, setTabVisible] = useState(true);

  const count = items.length;
  const advancing = !stopped && onScreen && tabVisible && !pointerOver && !focusWithin && !reduce && count > 1;

  const handleNext = useCallback(() => setCurrentIndex((index) => (index + 1) % count), [count]);
  const handlePrevious = useCallback(() => setCurrentIndex((index) => (index - 1 + count) % count), [count]);

  /**
   * Touch swipe on the phone layout: drag left for the next item, right for
   * the previous. Restricted to touch and pen so a desktop mouse keeps its
   * click, hover-preview, and text selection untouched. The surface sets
   * `touch-action: pan-y` (globals.css), so a vertical drag still scrolls the
   * page and only a clearly horizontal gesture is read as a swipe. Like the
   * arrows, a deliberate swipe restarts the countdown rather than ending it.
   */
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  const swipeDone = useRef(false);

  const onSwipeStart = (event: ReactPointerEvent) => {
    if (event.pointerType === "mouse") return;
    swipeStart.current = { x: event.clientX, y: event.clientY };
    swipeDone.current = false;
  };
  const onSwipeMove = (event: ReactPointerEvent) => {
    const start = swipeStart.current;
    if (!start || swipeDone.current) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    // A real horizontal swipe, not the sideways drift of a vertical scroll.
    if (Math.abs(dx) < 40 || Math.abs(dx) <= Math.abs(dy)) return;
    swipeDone.current = true;
    swipeStart.current = null;
    stopAuto();
    if (dx < 0) handleNext();
    else handlePrevious();
  };
  const onSwipeEnd = () => {
    swipeStart.current = null;
  };

  /**
   * The advance itself. `currentIndex` is deliberately not a dependency: the
   * functional update means the interval keeps its own cadence instead of being
   * torn down and restarted on every step.
   */
  useEffect(() => {
    if (!advancing) return;
    const id = setInterval(() => setCurrentIndex((index) => (index + 1) % count), 6000);
    return () => clearInterval(id);
  }, [advancing, count, timerEpoch]);

  /** Nothing advances while it is off screen. */
  useEffect(() => {
    const node = stageRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setOnScreen(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting), { threshold: 0.25 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  /** Nor while the tab is in the background, so it does not jump on return. */
  useEffect(() => {
    const sync = () => setTabVisible(document.visibilityState === "visible");
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, []);

  /** Left and right move through the run once the carousel has focus. */
  useEffect(() => {
    const node = stageRef.current;
    if (!node) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") {
        event.preventDefault();
        stopAuto();
        handleNext();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        stopAuto();
        handlePrevious();
      }
    };
    node.addEventListener("keydown", onKey);
    return () => node.removeEventListener("keydown", onKey);
  }, [handleNext, handlePrevious]);

  if (count === 0) return null;

  const current = items[currentIndex];
  const fade = reduce ? { duration: 0 } : { duration: 0.45, ease: [0.16, 1, 0.3, 1] as const };
  /* The card's copy swaps rather than blends, so it has to clear the frame
     before the next arrives. Kept short: with `mode="wait"` the viewer waits
     out the exit and the entrance back to back. */
  const swap = reduce ? { duration: 0 } : { duration: 0.22, ease: [0.16, 1, 0.3, 1] as const };

  const body = (
    <>
      {current.eyebrow ? <span className="pc-n">{current.eyebrow}</span> : null}
      <h3 className="pc-name">{current.name}</h3>
      {current.title ? <p className="pc-title">{current.title}</p> : null}
      <p className="pc-body">{current.description}</p>
    </>
  );

  return (
    <div
      ref={stageRef}
      id={`${baseId}-stage`}
      className={cn("pc-carousel", className)}
      role="group"
      aria-roledescription="carousel"
      aria-label={label}
      tabIndex={-1}
      // A resting mouse or keyboard focus holds it; a tap on a phone does not,
      // so the run keeps moving after someone taps a dot (Elia 12/10).
      onPointerEnter={(event) => event.pointerType === "mouse" && setPointerOver(true)}
      onPointerLeave={() => setPointerOver(false)}
      onFocusCapture={() => document.documentElement.dataset.input === "keyboard" && setFocusWithin(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setFocusWithin(false);
        }
      }}
    >
      {/* Desktop: the card overlaps the photograph's right edge. */}
      <div className="pc-desktop">
        <div className="pc-photo">
          <AnimatePresence>
            <motion.div
              key={current.imageUrl}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={fade}
              className="pc-photo-inner"
            >
              <Image
                src={current.imageUrl}
                alt=""
                width={680}
                height={680}
                sizes="(max-width: 768px) 90vw, 680px"
                className="pc-img"
                draggable={false}
              />
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="pc-card">
          <AnimatePresence mode="wait">
            <motion.div
              key={current.name}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={swap}
            >
              {body}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Mobile: the photograph stacks over the copy, and a left/right swipe
          moves through the run (see onSwipe* above). */}
      <div
        className="pc-mobile"
        onPointerDown={onSwipeStart}
        onPointerMove={onSwipeMove}
        onPointerUp={onSwipeEnd}
        onPointerCancel={onSwipeEnd}
      >
        <div className="pc-photo">
          <AnimatePresence>
            <motion.div
              key={current.imageUrl}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={fade}
              className="pc-photo-inner"
            >
              <Image src={current.imageUrl} alt="" width={480} height={480} className="pc-img" draggable={false} />
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="pc-card">
          <AnimatePresence mode="wait">
            <motion.div
              key={current.name}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={swap}
            >
              {body}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Announces the change for anyone who cannot see the cross-fade, but
          only once it has stopped advancing on its own. A live region firing
          every three seconds unprompted is noise, not help. */}
      <p className="sr-only" aria-live={advancing ? "off" : "polite"}>
        {current.name}, {currentIndex + 1} of {count}
      </p>

      <div className="pc-nav">
        <button
          type="button"
          onClick={() => {
            stopAuto();
            handlePrevious();
          }}
          aria-label={`Previous, ${label}`}
          className="pc-arrow"
        >
          <ChevronLeft className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
        </button>

        {/* Thumbnails, not dots. Seven identical dots tell you there are seven
            of something and nothing else; these say which one you are on and
            let you go straight to the one you want. */}
        <div className="pc-thumbs">
          {items.map((item, index) => (
            <button
              key={item.name}
              type="button"
              onClick={() => {
                stopAuto();
                setCurrentIndex(index);
              }}
              onFocus={() => setCurrentIndex(index)}
              className={cn("pc-thumb", index === currentIndex && "pc-thumb-on")}
              aria-label={item.name}
              aria-current={index === currentIndex || undefined}
              aria-controls={`${baseId}-stage`}
            >
              <span className="pc-thumb-img">
                <Image src={item.imageUrl} alt="" width={160} height={160} draggable={false} />
              </span>
              <span className="pc-thumb-label" aria-hidden="true">
                {item.name}
              </span>
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            stopAuto();
            handleNext();
          }}
          aria-label={`Next, ${label}`}
          className="pc-arrow"
        >
          <ChevronRight className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
        </button>
      </div>
      {!reduce && count > 1 ? (
        <AutoPlayToggle
          className="pc-toggle"
          paused={stopped}
          onToggle={() => {
            setStopped((v) => !v);
            restartTimer();
          }}
          what={`moving through ${label}`}
        />
      ) : null}
    </div>
  );
}

export default TestimonialCarousel;
