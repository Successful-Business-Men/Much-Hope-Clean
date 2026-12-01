"use client";

import { useEffect } from "react";

/**
 * Keeps the pinned "What we do" heading and its stacked cards moving as one.
 * The heading is shorter than a card, so CSS alone would keep it pinned a
 * little longer than the cards; at the end of the section the cards then
 * slid up underneath it. This lifts the heading by exactly as far as the
 * cards have left their pinned spot, so they leave together and never overlap.
 */
export default function SignsHeadSync() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".p-signs");
    const head = root?.querySelector<HTMLElement>(".p-signs-head");
    const cards = root ? Array.from(root.querySelectorAll<HTMLElement>(".p-sign")) : [];
    if (!root || !head || cards.length === 0) return;

    let frame = 0;
    let shift = 0;
    const measure = () => {
      frame = 0;
      // With reduced motion nothing is pinned, so there is nothing to sync.
      if (getComputedStyle(head).position !== "sticky") {
        shift = 0;
        head.style.transform = "";
        return;
      }
      // How far any card has risen above its pinned spot (its sticky top).
      let lift = 0;
      for (const card of cards) {
        const pinnedTop = parseFloat(getComputedStyle(card).top) || 0;
        lift = Math.min(lift, card.getBoundingClientRect().top - pinnedTop);
      }
      // Where the heading would be on its own, and where it should be: never
      // lower than the cards allow. Once CSS releases it too, the gap closes.
      const natural = head.getBoundingClientRect().top - shift;
      const headTop = parseFloat(getComputedStyle(head).top) || 0;
      shift = lift < 0 ? Math.min(0, headTop + lift - natural) : 0;
      head.style.transform = shift < -0.5 ? `translateY(${shift}px)` : "";
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
      head.style.transform = "";
    };
  }, []);

  return null;
}
