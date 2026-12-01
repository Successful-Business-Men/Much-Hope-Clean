"use client";
import React, { useEffect, useRef, useState, useMemo, useCallback } from "react";
import { AnimatePresence, motion } from "framer-motion";

interface Testimonial {
  quote: string;
  name: string;
  /** A role or context under the name. Omit it and the line is not rendered at
   *  all: a testimonial from a coaching client does not need "Client" written
   *  under it, and a label that only ever says the obvious is one more thing
   *  between the reader and the quote. */
  designation?: string;
}
interface Colors {
  name?: string;
  designation?: string;
  testimony?: string;
  arrowBackground?: string;
  arrowForeground?: string;
  arrowHoverBackground?: string;
}
interface FontSizes {
  name?: string;
  designation?: string;
  quote?: string;
}
interface CircularTestimonialsProps {
  testimonials: Testimonial[];
  autoplay?: boolean;
  /** How long each testimonial holds before the next one, in milliseconds.
   *  @default 3500 */
  autoplayMs?: number;
  colors?: Colors;
  fontSizes?: FontSizes;
}

/** The two arrows, drawn inline. Upstream pulls them from react-icons, which
 *  this project does not carry and which is a lot of package for two glyphs. */
function ArrowLeftIcon({ color }: { color: string }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M15 5l-7 7 7 7" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function ArrowRightIcon({ color }: { color: string }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M9 5l7 7-7 7" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export const CircularTestimonials = ({
  testimonials,
  autoplay = true,
  autoplayMs = 3500,
  colors = {},
  fontSizes = {},
}: CircularTestimonialsProps) => {
  // Color & font config
  const colorName = colors.name ?? "#000";
  const colorDesignation = colors.designation ?? "#6b7280";
  const colorTestimony = colors.testimony ?? "#4b5563";
  const colorArrowBg = colors.arrowBackground ?? "#141414";
  const colorArrowFg = colors.arrowForeground ?? "#f1f1f7";
  const colorArrowHoverBg = colors.arrowHoverBackground ?? "#00a6fb";
  // An attribution, not a heading, so the default is the site's small step.
  const fontSizeName = fontSizes.name ?? "var(--fs-small, 0.9375rem)";
  const fontSizeDesignation = fontSizes.designation ?? "0.925rem";
  const fontSizeQuote = fontSizes.quote ?? "1.125rem";

  // State
  const [activeIndex, setActiveIndex] = useState(0);
  const [hoverPrev, setHoverPrev] = useState(false);
  const [hoverNext, setHoverNext] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  // Whether the band is on screen. Autoplay only runs while it is: an
  // off-screen quote that keeps changing would resize the band and, since the
  // page uses momentum scrolling (Lenis) that clamps to the document height,
  // that shifting height fought a visitor trying to scroll up from the footer.
  const [inView, setInView] = useState(true);

  const rootRef = useRef<HTMLDivElement>(null);
  /** Bumped by every manual move. The autoplay effect watches it, so a swipe
   *  or an arrow restarts the countdown rather than being followed a moment
   *  later by an advance the visitor did not ask for. Upstream cleared the
   *  interval instead, which killed autoplay for good on the first tap. */
  const [interactionTick, setInteractionTick] = useState(0);
  /** Where a press started, so a release can tell a swipe from a tap. */
  const swipeRef = useRef<{ x: number; y: number; id: number } | null>(null);

  const testimonialsLength = useMemo(() => testimonials.length, [testimonials]);
  const active = testimonials[activeIndex];

  // The site turns off animation for anyone who has asked for less of it, so
  // the word-by-word reveal and the autoplay both stand down here too.
  useEffect(() => {
    const query = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!query) return;
    setReduceMotion(query.matches);
    const onChange = () => setReduceMotion(query.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  // Navigation handlers
  const handleNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % testimonialsLength);
    setInteractionTick((t) => t + 1);
  }, [testimonialsLength]);
  const handlePrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + testimonialsLength) % testimonialsLength);
    setInteractionTick((t) => t + 1);
  }, [testimonialsLength]);

  // Pause autoplay when the band scrolls out of view, so its height stops
  // changing once the visitor has moved past it.
  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Autoplay. A plain interval again: with the quote arriving whole there is
  // nothing to wait for before the countdown can start.
  useEffect(() => {
    if (!autoplay || reduceMotion || testimonialsLength < 2 || !inView) return;
    const id = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % testimonialsLength);
    }, autoplayMs);
    return () => clearInterval(id);
    // interactionTick is a dependency on purpose: it tears the timer down and
    // builds a fresh one, which is what restarts the countdown after a move.
  }, [autoplay, autoplayMs, reduceMotion, testimonialsLength, interactionTick, inView]);

  // Keyboard navigation.
  //
  // Bound to the component rather than the window. Upstream listens on the
  // window, which takes the arrow keys away from the whole page: on a long
  // marketing page they are how a keyboard scrolls, and a testimonial two
  // screens away should not be eating them.
  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      handlePrev();
    }
    if (e.key === "ArrowRight") {
      e.preventDefault();
      handleNext();
    }
  };

  /**
   * Swipe, on anything in the band.
   *
   * Pointer events rather than touch events, so a trackpad drag and a finger
   * are the same code path. A press is only read as a swipe if it travelled
   * far enough AND travelled further sideways than down, which is what keeps a
   * tap on an arrow a tap, and a vertical scroll a scroll. `touch-action:
   * pan-y` on the container backs that up at the browser level: the page still
   * scrolls under a vertical drag, and only the sideways axis reaches here.
   */
  const SWIPE_MIN_PX = 40;

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    swipeRef.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = swipeRef.current;
    if (!start || start.id !== e.pointerId) return;
    swipeRef.current = null;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) < SWIPE_MIN_PX || Math.abs(dx) <= Math.abs(dy)) return;
    // Dragging left pulls the next one in, the direction the cards travel.
    if (dx < 0) handleNext();
    else handlePrev();
  };

  const onPointerCancel = () => {
    swipeRef.current = null;
  };

  // One quote's inner markup: the opening mark, the words, and the attribution.
  // Rendered both by the on-screen quote and by every quote in the hidden sizer
  // (which measures the tallest so the box never resizes), so the two can never
  // drift apart.
  //
  // Every style here is inline, NOT in the styled-jsx block: styled-jsx only
  // scopes JSX written directly in the component's returned tree, so elements
  // returned from this helper never get its scoping class and no `.quote-mark` /
  // `.attribution` rule there would reach them. (That is exactly what dropped
  // the gold quotation mark to a tiny ink tick once this markup moved into a
  // helper.)
  const renderQuote = (t: Testimonial) => (
    <>
      {/* The opening quotation mark, in the brass the rest of the site
          decorates with. The 400 gold step was too pale against cream to read
          as anything but a smudge at this size, so it uses the 600 step. */}
      <span
        className="quote-mark"
        aria-hidden="true"
        style={{
          display: "block",
          fontFamily: "var(--p-serif, Georgia, serif)",
          fontSize: "var(--fs-h2)",
          lineHeight: 0.7,
          color: "var(--color-gold-600, #8f6520)",
          marginBottom: "0.2rem",
        }}
      >
        &ldquo;
      </span>
      <p
        className="quote"
        style={{
          color: colorTestimony,
          fontSize: fontSizeQuote,
          fontFamily: "var(--p-serif, Georgia, serif)",
          lineHeight: 1.5,
          margin: 0,
          // Balance the centred lines so the quote does not end on a lone word.
          textWrap: "balance",
        }}
      >
        {t.quote}
      </p>
      {/* The name sits with its quote, so it never drifts away from it. The
          lead-in hyphen (not an em dash, which the site keeps out of copy) marks
          the line as an attribution; it is decorative, so it is hidden from
          screen readers. */}
      <span
        className="attribution"
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "baseline",
          justifyContent: "center",
          gap: "0.15rem 0.45rem",
          marginTop: "1.1rem",
        }}
      >
        <span
          className="attrib-dash"
          aria-hidden="true"
          style={{ color: colorName, fontSize: fontSizeName, fontWeight: 600 }}
        >
          -
        </span>
        <span
          className="attrib-name"
          style={{ color: colorName, fontSize: fontSizeName, fontWeight: 600, letterSpacing: "0.01em" }}
        >
          {t.name}
        </span>
        {t.designation ? (
          <span className="attrib-role" style={{ color: colorDesignation, fontSize: fontSizeDesignation }}>
            {t.designation}
          </span>
        ) : null}
      </span>
    </>
  );

  return (
    <div
      className="testimonial-container"
      ref={rootRef}
      role="group"
      aria-roledescription="carousel"
      aria-label="Stories from volunteers"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
    >
      {/* A centred pull-quote. The decorative landscapes that used to sit
          beside each quote were dropped: set next to a first-person quote and a
          name they read as the speaker's portrait when they were nothing of the
          kind. The words carry the section now; the mark opens them and the
          name closes them.

          The box holds ONE fixed height and never changes as the quote changes:
          a hidden sizer renders every quote overlapped in a single grid cell, so
          the wrapper is always exactly as tall as the current longest quote and
          each quote is centred vertically inside it. The height is measured from
          the quotes themselves, so if an admin edits, adds, or removes quotes
          later the box simply re-fits to whatever the new longest one is: no
          hard-coded height to keep in sync, and every quote stays centred. It is
          also computed at the current width, so it stays right as the column
          narrows on small screens. The quote on show is overlaid absolutely and
          crossfades in place on top. `position: relative` (inline, since
          styled-jsx does not scope framer motion.* elements) makes the wrapper
          the containing block for that overlay. Only the sizer is ever laid out
          from the full set, and it is visibility: hidden, so the page never
          flashes all the quotes at once on load. */}
      <div className="quote-area" style={{ position: "relative" }}>
        {/* Sizer: every quote, overlapped in one grid cell and hidden. It holds
            the box open to the tallest quote's height and never changes as the
            shown quote changes. Hidden from assistive tech; the live quote below
            carries the readable content. */}
        <div className="quote-sizer" aria-hidden="true">
          {testimonials.map((t, i) => (
            <div className="quote-block" key={i}>
              {renderQuote(t)}
            </div>
          ))}
        </div>
        <AnimatePresence initial={false}>
          <motion.blockquote
            key={activeIndex}
            className="quote-block quote-live"
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.35, ease: "easeInOut" }}
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              width: "100%",
              margin: 0,
            }}
          >
            {renderQuote(active)}
          </motion.blockquote>
        </AnimatePresence>
      </div>
      <div className="controls">
        <div className="arrow-buttons">
          <button
            className="arrow-button prev-button"
            onClick={handlePrev}
            style={{ backgroundColor: hoverPrev ? colorArrowHoverBg : colorArrowBg }}
            onMouseEnter={() => setHoverPrev(true)}
            onMouseLeave={() => setHoverPrev(false)}
            aria-label="Previous testimonial"
          >
            <ArrowLeftIcon color={colorArrowFg} />
          </button>
          <button
            className="arrow-button next-button"
            onClick={handleNext}
            style={{ backgroundColor: hoverNext ? colorArrowHoverBg : colorArrowBg }}
            onMouseEnter={() => setHoverNext(true)}
            onMouseLeave={() => setHoverNext(false)}
            aria-label="Next testimonial"
          >
            <ArrowRightIcon color={colorArrowFg} />
          </button>
        </div>
      </div>
      <style jsx>{`
        /* A centred column, capped to a comfortable reading measure. The band
           around it supplies the vertical padding, so this keeps almost none of
           its own. */
        .testimonial-container {
          width: 100%;
          max-width: 44rem;
          margin-inline: auto;
          text-align: center;
          padding: 0.5rem 0;
          /* Only the sideways axis is ours; a vertical drag still scrolls the
             page rather than being swallowed by the carousel. */
          touch-action: pan-y;
        }
        .testimonial-container:focus-visible {
          outline: 2px solid var(--color-gold-600);
          outline-offset: 4px;
          /* The media radius, not a fourth value invented for this ring. */
          border-radius: var(--radius-xl);
        }
        /* The wrapper is position: relative (set inline in the render, since
           styled-jsx does not scope the framer motion.* live quote and this must
           be its containing block). The live quote is absolutely overlaid on the
           sizer below, so the wrapper's height comes from the sizer alone and
           never changes with the shown quote. */

        /* Sizer: every quote stacked in one grid cell so its height is the
           tallest quote's, not the sum. Hidden, but it still takes up space, so
           it holds the box open to a fixed height that never changes when the
           shown quote changes, and re-fits automatically if the set of quotes is
           edited. */
        .quote-sizer {
          display: grid;
          grid-template-columns: minmax(0, 1fr);
        }
        .quote-sizer > * {
          grid-column: 1;
          grid-row: 1;
          visibility: hidden;
        }
        /* The quote mark, the quote, and the attribution are rendered by the
           renderQuote helper, whose elements styled-jsx does not scope, so their
           styling is set inline there, not here. Rules for .quote-mark / .quote /
           .attribution / .attrib-* in this block would silently never apply. */

        /* No backticks in comments in here: the block is a template literal,
           and a stray pair closes it. */
        .controls {
          display: flex;
          justify-content: center;
          padding-top: 1.25rem;
        }
        .arrow-buttons {
          display: flex;
          gap: 0.75rem;
        }
        .arrow-button {
          width: 3rem;
          height: 3rem;
          border-radius: 999px;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: background-color 0.3s;
          border: none;
          flex: none;
        }
        @media (prefers-reduced-motion: reduce) {
          .arrow-button {
            transition: none;
          }
        }
      `}</style>
    </div>
  );
};

export default CircularTestimonials;
