"use client";

import { motion, useReducedMotion, type Transition } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * BeUI Bouncy Accordion, retoned for Much Hope.
 *
 * Two deliberate departures from the source component:
 *
 * 1. It animates with `framer-motion`, the animation library this site already
 *    ships (the source imports the same library under its newer `motion/react`
 *    name). Installing both would put two copies of the same engine in the
 *    bundle for no gain.
 * 2. Every colour and size names a site token rather than a shadcn theme
 *    variable — `--fs-*` / `--lh-*` for type, the plum/cream/gold ramp for
 *    colour — so the rows read as part of the page instead of a widget dropped
 *    onto it. Per CLAUDE.md, no raw font-size values appear here.
 *
 * The behaviour the owner asked for is `openOnHover`: resting the pointer on a
 * row opens it, so nobody has to click to read. A click still pins a row open
 * (and clicking the pinned row closes it), and leaving the list returns to
 * whatever is pinned. Hover opening is switched off automatically on touch
 * devices, where there is no pointer to rest.
 */

/** `useLayoutEffect` warns during SSR; on the server there is nothing to measure. */
const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

export type BouncyAccordionItem = {
  id: string;
  title: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  disabled?: boolean;
};

export type BouncyAccordionClassNames = {
  root?: string;
  item?: string;
  trigger?: string;
  icon?: string;
  title?: string;
  chevron?: string;
  content?: string;
  description?: string;
};

export interface BouncyAccordionProps {
  items: BouncyAccordionItem[];
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
  collapsible?: boolean;
  /**
   * Open a row when the pointer rests on it, so reading costs nothing. Ignored
   * on devices without a fine pointer, which have no hover to give.
   */
  openOnHover?: boolean;
  /** Grace period before a hovered row opens, so sweeping across does not flicker. */
  hoverOpenDelay?: number;
  /** Grace period before the list falls back to the pinned row on leave. */
  hoverCloseDelay?: number;
  className?: string;
  classNames?: BouncyAccordionClassNames;
}

const ROW_TRANSITION: Transition = {
  type: "spring",
  duration: 0.55,
  bounce: 0.38,
};

const CONTENT_OPEN_TRANSITION: Transition = {
  type: "spring",
  duration: 0.58,
  bounce: 0.32,
};

const CONTENT_CLOSE_TRANSITION: Transition = {
  type: "spring",
  duration: 0.46,
  bounce: 0.26,
};

const DESCRIPTION_TRANSITION: Transition = {
  duration: 0.18,
  ease: [0.16, 1, 0.3, 1],
};

const CHEVRON_TRANSITION: Transition = {
  type: "spring",
  duration: 0.42,
  bounce: 0.28,
};

const INSTANT: Transition = { duration: 0 };

/** Cards on this site carry a 28px corner (see `.soft-card`). */
const CARD_RADIUS = 28;

function useControllableAccordionValue({
  value,
  defaultValue,
  onValueChange,
}: {
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
}) {
  const [internalValue, setInternalValue] = useState(defaultValue ?? null);
  const isControlled = value !== undefined;
  const currentValue = value ?? internalValue;

  const setValue = useCallback(
    (next: string | null) => {
      if (!isControlled) {
        setInternalValue(next);
      }

      onValueChange?.(next);
    },
    [isControlled, onValueChange],
  );

  return [currentValue, setValue] as const;
}

function BouncyAccordionRow({
  item,
  open,
  startsGroup,
  endsGroup,
  offsetTop,
  contentId,
  triggerId,
  reduce,
  classNames,
  onToggle,
  onPreview,
}: {
  item: BouncyAccordionItem;
  open: boolean;
  startsGroup: boolean;
  endsGroup: boolean;
  /** 12 when the row has floated free, -1 to collapse a shared hairline, 0 first. */
  offsetTop: number;
  contentId: string;
  triggerId: string;
  reduce: boolean | null;
  classNames?: BouncyAccordionClassNames;
  onToggle: () => void;
  onPreview: () => void;
}) {
  const contentRef = useRef<HTMLDivElement>(null);
  const [contentHeight, setContentHeight] = useState(0);
  /**
   * True once a measured height has actually been painted. The first
   * measurement lands one commit after mount, and springing 0 → full height
   * there would make an initially-open row flap open on load; that first change
   * is applied instantly instead.
   */
  const painted = useRef(false);
  const heightIsSettled = painted.current;
  if (contentHeight > 0) painted.current = true;

  useIsomorphicLayoutEffect(() => {
    const node = contentRef.current;
    if (!node) return;

    const updateHeight = () => {
      setContentHeight(node.offsetHeight);
    };

    updateHeight();

    const observer = new ResizeObserver(updateHeight);
    observer.observe(node);

    return () => {
      observer.disconnect();
    };
  }, []);

  const heightTransition =
    reduce || !heightIsSettled ? INSTANT : open ? CONTENT_OPEN_TRANSITION : CONTENT_CLOSE_TRANSITION;

  return (
    <motion.div initial={false} animate={{ marginTop: offsetTop }} transition={reduce ? INSTANT : ROW_TRANSITION}>
      <motion.div
        data-state={open ? "open" : "closed"}
        initial={false}
        animate={{
          borderTopLeftRadius: startsGroup ? CARD_RADIUS : 0,
          borderTopRightRadius: startsGroup ? CARD_RADIUS : 0,
          borderBottomLeftRadius: endsGroup ? CARD_RADIUS : 0,
          borderBottomRightRadius: endsGroup ? CARD_RADIUS : 0,
        }}
        transition={reduce ? INSTANT : ROW_TRANSITION}
        className={cn(
          "acc-item overflow-hidden border border-cream-300 bg-white transition-shadow duration-500",
          // Shadow is reserved on this site for things that genuinely float,
          // which is exactly what an open row does once it lifts clear of the
          // stack. Closed rows rest on the page with only their hairline.
          "data-[state=open]:shadow-lift",
          item.disabled && "opacity-50",
          classNames?.item,
        )}
      >
        <button
          id={triggerId}
          type="button"
          disabled={item.disabled}
          aria-expanded={open}
          aria-controls={contentId}
          onClick={onToggle}
          // `pointermove`, not `pointerenter`. Opening a row moves the rows
          // under it, and a browser fires enter/leave when the element beneath
          // a *stationary* cursor changes — so on enter the row that slid under
          // the pointer would open, sliding the first one back, and the two
          // would trade places forever. Movement events only fire when the
          // pointer itself actually moves, which is the thing being asked about.
          onPointerMove={onPreview}
          onFocus={onPreview}
          className={cn(
            // No fill on focus or open: the open row is told apart by its lift
            // and its turned chevron. Keyboard focus rings the whole card (see
            // `.acc-item` in site.css) so the ring is never clipped.
            "acc-trigger flex w-full items-start gap-4 px-6 py-5 text-left",
            "disabled:pointer-events-none",
            classNames?.trigger,
          )}
        >
          {item.icon ? (
            <span className={cn("grid h-7 w-7 shrink-0 place-items-center text-deep-gold", classNames?.icon)}>
              {item.icon}
            </span>
          ) : null}

          <span
            className={cn(
              // Row titles are set the way this site sets every other row
              // title: the display serif, one scale step, no exceptions. The
              // FAQ accordion on the home page (`.p-faq-trigger`) is the
              // precedent; matching it is what keeps two accordions on one
              // site from reading as two different components.
              "min-w-0 flex-1 [font-family:var(--font-display)]",
              "text-[length:var(--fs-h4)] leading-[var(--lh-title)] font-semibold tracking-[-0.02em] text-plum-900",
              classNames?.title,
            )}
          >
            {item.title}
          </span>

          <motion.span
            aria-hidden
            animate={{ rotate: open ? 180 : 0 }}
            transition={reduce ? INSTANT : CHEVRON_TRANSITION}
            className={cn("grid h-7 w-7 shrink-0 place-items-center text-deep-gold", classNames?.chevron)}
          >
            <ChevronDown className="h-5 w-5" strokeWidth={2} />
          </motion.span>
        </button>

        <motion.div
          id={contentId}
          role="region"
          aria-labelledby={triggerId}
          aria-hidden={!open}
          initial={false}
          animate={{ height: open && item.description ? contentHeight : 0 }}
          transition={heightTransition}
          className={cn("overflow-hidden", classNames?.content)}
        >
          <motion.div
            ref={contentRef}
            animate={{ opacity: open ? 1 : 0 }}
            transition={reduce ? INSTANT : DESCRIPTION_TRANSITION}
            className="px-6 pb-6"
          >
            <div
              className={cn(
                // Same reading size as the FAQ accordion's panel, and the same
                // size as the body copy this list sits beside.
                "text-[length:var(--fs-body)] leading-[var(--lh-body)] text-ink-soft",
                classNames?.description,
              )}
            >
              {item.description}
            </div>
          </motion.div>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

export function BouncyAccordion({
  items,
  value,
  defaultValue = null,
  onValueChange,
  collapsible = true,
  openOnHover = false,
  hoverOpenDelay = 90,
  hoverCloseDelay = 200,
  className,
  classNames,
}: BouncyAccordionProps) {
  const reduce = useReducedMotion();
  const baseId = useId();

  const [activeValue, setActiveValue] = useControllableAccordionValue({
    value,
    defaultValue,
    onValueChange,
  });

  /**
   * The row a click chose. Hovering only ever previews, so when the pointer
   * leaves the list the accordion returns here rather than to whatever happened
   * to be under the cursor last.
   */
  const pinned = useRef<string | null>(value !== undefined ? value : (defaultValue ?? null));
  if (value !== undefined) pinned.current = value;

  const openTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** The row the pointer is already on, so moving *within* a row is a no-op
   *  rather than a timer that keeps restarting and never fires. */
  const previewing = useRef<string | null>(null);
  /** Hover opening is meaningless without a pointer that can rest somewhere. */
  const pointerCanHover = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const query = window.matchMedia("(hover: hover) and (pointer: fine)");
    const sync = () => {
      pointerCanHover.current = query.matches;
    };
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  const clearTimers = useCallback(() => {
    if (openTimer.current) clearTimeout(openTimer.current);
    if (closeTimer.current) clearTimeout(closeTimer.current);
    openTimer.current = null;
    closeTimer.current = null;
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const activeIndex = items.findIndex((item) => item.id === activeValue);

  /** A click pins a row; clicking the pinned row closes it. */
  const toggleItem = useCallback(
    (id: string) => {
      clearTimers();

      previewing.current = id;

      if (pinned.current === id) {
        if (collapsible) {
          pinned.current = null;
          setActiveValue(null);
        }

        return;
      }

      pinned.current = id;
      setActiveValue(id);
    },
    [clearTimers, collapsible, setActiveValue],
  );

  /** Hover and keyboard focus preview a row without pinning it. */
  const previewItem = useCallback(
    (id: string, disabled?: boolean) => {
      if (!openOnHover || disabled || !pointerCanHover.current) return;
      if (closeTimer.current) {
        clearTimeout(closeTimer.current);
        closeTimer.current = null;
      }
      if (previewing.current === id) return;
      previewing.current = id;
      if (openTimer.current) clearTimeout(openTimer.current);
      openTimer.current = setTimeout(() => setActiveValue(id), hoverOpenDelay);
    },
    [openOnHover, hoverOpenDelay, setActiveValue],
  );

  const releasePreview = useCallback(() => {
    if (!openOnHover || !pointerCanHover.current) return;
    previewing.current = null;
    if (openTimer.current) {
      clearTimeout(openTimer.current);
      openTimer.current = null;
    }
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setActiveValue(pinned.current), hoverCloseDelay);
  }, [openOnHover, hoverCloseDelay, setActiveValue]);

  return (
    <div
      className={cn("w-full", className, classNames?.root)}
      onPointerLeave={releasePreview}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          releasePreview();
        }
      }}
    >
      {items.map((item, index) => {
        const open = activeValue === item.id;
        const previousIsOpen = activeIndex === index - 1;
        const nextIsOpen = activeIndex === index + 1;
        const startsGroup = open || index === 0 || previousIsOpen;
        const endsGroup = open || index === items.length - 1 || nextIsOpen;
        const separatedFromPrevious = index > 0 && (open || previousIsOpen);
        // Butted rows overlap by a pixel so the two hairlines they meet on read
        // as one rule; a row that has floated free takes a 12px gap instead.
        const offsetTop = index === 0 ? 0 : separatedFromPrevious ? 12 : -1;
        const contentId = `${baseId}-${item.id}-content`;
        const triggerId = `${baseId}-${item.id}-trigger`;

        return (
          <BouncyAccordionRow
            key={item.id}
            item={item}
            open={open}
            startsGroup={startsGroup}
            endsGroup={endsGroup}
            offsetTop={offsetTop}
            contentId={contentId}
            triggerId={triggerId}
            reduce={reduce}
            classNames={classNames}
            onToggle={() => toggleItem(item.id)}
            onPreview={() => previewItem(item.id, item.disabled)}
          />
        );
      })}
    </div>
  );
}
