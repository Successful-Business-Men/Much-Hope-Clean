"use client";

import { useEffect } from "react";

/**
 * Scroll-reveal for the public pages (home and interior).
 *
 * Elements marked `.settle` start slightly lowered and faded (see globals.css)
 * and ease into place as they enter the viewport — the composition "settling"
 * as you scroll, which is the thesis of the whole visual language. Renders
 * nothing; it only wires up the observer after hydration.
 *
 * Progressive enhancement: the initial hidden state is applied by CSS, so a
 * <noscript> block in the page reveals everything when JavaScript is off. With
 * JS on, anything already in view (a hero) reveals on the first tick.
 */
export function Reveal() {
  useEffect(() => {
    const cleanups: Array<() => void> = [];

    // The hero's scroll cue fades and shrinks away as soon as you scroll, so it
    // never floats statically in the hero's breathing room below the content.
    const cue = document.querySelector<HTMLElement>(".scrollcue");
    if (cue) {
      const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      const onScroll = () => {
        const t = Math.min(1, window.scrollY / 240);
        cue.style.opacity = String(1 - t);
        // Fade only under reduced-motion; the shrink is motion.
        cue.style.transform = reduceMotion ? "translateX(-50%)" : `translateX(-50%) scale(${1 - t * 0.4})`;
        cue.style.pointerEvents = t > 0.85 ? "none" : "";
      };
      onScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
      cleanups.push(() => window.removeEventListener("scroll", onScroll));

      // Scroll down without navigating to the anchor: an ordinary #what click
      // writes the hash into the URL, and a later refresh then restores the
      // page at that section instead of the top. Intercept, glide there, and
      // keep the address bar clean; the plain href still works without JS.
      const onCueClick = (event: Event) => {
        const selector = cue.getAttribute("href");
        const target = selector?.startsWith("#") ? document.querySelector<HTMLElement>(selector) : null;
        if (!target) return;
        event.preventDefault();
        if (document.documentElement.classList.contains("lenis")) {
          window.dispatchEvent(new CustomEvent("smoothscroll:scrollto", { detail: { selector } }));
        } else {
          target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
        }
        // Belt and braces: if anything still wrote a hash, scrub it so a
        // refresh reopens at the top.
        setTimeout(() => {
          if (window.location.hash) {
            history.replaceState(null, "", window.location.pathname + window.location.search);
          }
        }, 0);
      };
      cue.addEventListener("click", onCueClick);
      cleanups.push(() => cue.removeEventListener("click", onCueClick));
    }

    // Two selectors, one animation: `.settle` inside the interior pages and
    // `[data-reveal]` on everything built from the Editorial primitives.
    const items = Array.from(document.querySelectorAll<HTMLElement>(".mh-inner .settle, .mh [data-reveal]"));
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (reduce || !("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("in"));
      return () => cleanups.forEach((fn) => fn());
    }

    // Anything still waiting to be revealed. An IntersectionObserver only
    // fires on a threshold *crossing*, so content that is skipped over in a
    // single frame — an anchor jump like /about#story, an End
    // key, a fast flick — goes straight from "below the viewport" to "above
    // it" without ever intersecting, and would stay invisible for good. The
    // scroll sweep below is the safety net for exactly that.
    const pending = new Set<HTMLElement>();
    const reveal = (el: HTMLElement) => {
      el.classList.add("in");
      io.unobserve(el);
      pending.delete(el);
    };

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            reveal(entry.target as HTMLElement);
          }
        });
      },
      // Reveal only once an element has scrolled a fair way up from the bottom
      // edge, so a section merely peeking into a tall viewport on load stays in
      // its settled-out state and fades in when you actually scroll to it.
      { rootMargin: "0px 0px -25% 0px", threshold: 0.12 },
    );

    // Anything already well within the first screen settles in immediately,
    // with no entrance animation, so a compact page does not play several
    // reveals at once before you have scrolled. Only content lower down
    // animates as you reach it. A section merely peeking at the very bottom is
    // left to the observer, so it still fades in on scroll rather than popping
    // in on load.
    const fold = window.innerHeight * 0.85;
    items.forEach((el) => {
      // The hero plays a proper entrance on load — it fades and cascades into
      // place rather than appearing all at once. Everything else already on the
      // first screen still settles instantly, so compact pages never animate
      // several sections at once before you have scrolled.
      if (el.closest(".phero, .i-hero, .p-hero")) {
        el.classList.add("in");
      } else if (el.getBoundingClientRect().top < fold) {
        el.classList.add("in", "instant");
      } else {
        pending.add(el);
        io.observe(el);
      }
    });

    // Sweep on scroll: reveal anything now at or above the fold line that the
    // observer never saw cross it. rAF-throttled, and the listener detaches
    // itself once nothing is left pending, so it costs nothing on a page the
    // visitor has already read through.
    let ticking = false;
    const sweep = () => {
      ticking = false;
      if (!pending.size) {
        window.removeEventListener("scroll", onScroll);
        return;
      }
      const line = window.innerHeight * 0.85;
      Array.from(pending).forEach((el) => {
        if (el.getBoundingClientRect().top < line) reveal(el);
      });
    };
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(sweep);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    cleanups.push(() => window.removeEventListener("scroll", onScroll));

    // An anchored load (/about#section) restores its scroll position
    // asynchronously — sometimes before this effect runs, sometimes several
    // frames after, and without always firing a scroll event we would catch.
    // A few bounded sweeps settle it whenever the jump lands; each one is a
    // cheap loop over what is still pending, and they stop mattering as soon
    // as the set empties.
    requestAnimationFrame(sweep);
    const settleTimers = [150, 400, 900].map((delay) => window.setTimeout(sweep, delay));
    cleanups.push(() => settleTimers.forEach(clearTimeout));

    cleanups.push(() => io.disconnect());
    return () => cleanups.forEach((fn) => fn());
  }, []);

  return null;
}
