"use client";

import { useEffect } from "react";

/**
 * Bounce-in on scroll for elements marked `[data-bounce-in]`.
 *
 * Each marked element starts hidden and slightly scaled (see globals.css) and
 * plays a gentle scale-pop with a soft overshoot the first time it enters the
 * viewport. Renders nothing; it only wires up the observer after hydration.
 *
 * Grouping: elements that share the same `[data-bounce-group]` value reveal
 * together the moment ANY one of them enters view, rather than each waiting on
 * its own geometry. A staggered row (e.g. the offering cards, where the third
 * sits lower than the first) would otherwise strand its lowest member below the
 * trigger line and never reveal it — the group makes the whole row settle as a
 * unit, and the CSS transition-delays still play the stagger.
 *
 * Progressive enhancement: the hidden state lives in CSS, so a <noscript> block
 * on the page reveals the elements without JavaScript. Reduced-motion skips the
 * animation and shows everything immediately.
 */
export function BounceIn() {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>("[data-bounce-in]"));
    if (!els.length) return;

    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("in"));
      return;
    }

    // Members sharing a `data-bounce-group` value reveal as one unit.
    const groups = new Map<string, HTMLElement[]>();
    for (const el of els) {
      const key = el.dataset.bounceGroup;
      if (!key) continue;
      const members = groups.get(key);
      if (members) members.push(el);
      else groups.set(key, [el]);
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target as HTMLElement;
          const key = el.dataset.bounceGroup;
          // Reveal the whole group (or just this element when ungrouped), and
          // stop observing every element we just revealed.
          const revealed = key ? (groups.get(key) ?? [el]) : [el];
          revealed.forEach((member) => {
            member.classList.add("in");
            io.unobserve(member);
          });
        });
      },
      // Trigger a little after the card's top clears the bottom edge, so the
      // pop plays as you arrive at the row rather than while it is a sliver.
      { rootMargin: "0px 0px -12% 0px", threshold: 0.2 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return null;
}
