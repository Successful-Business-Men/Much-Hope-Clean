"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";

/**
 * Momentum smooth-scrolling (Lenis) for an eased, high-end scroll feel.
 *
 * Left off entirely under `prefers-reduced-motion`, where native scrolling and
 * the CSS `scroll-behavior: smooth` fallback take over. Lenis smooths the wheel
 * only, so touch scrolling on phones stays native and the mobile menu's
 * scroll-lock keeps working. Renders nothing.
 */
export function SmoothScroll() {
  const lenisRef = useRef<Lenis | null>(null);
  const pathname = usePathname();
  const firstRender = useRef(true);

  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    const lenis = new Lenis({
      /*
       * Interpolation, not a fixed-duration glide.
       *
       * This was `duration: 1.2` with a sharp exponential ease-out, and it made
       * the page impossible to stop on a chosen spot. Measured, same five-notch
       * burst either way:
       *
       *                       one notch settles   still travelling after
       *                       to within 2px       the last notch
       *   duration: 1.2       ~800ms              160px
       *   lerp: 0.2           ~300ms              77px
       *
       * Both cover the same ground in the end. The old one just had more than a
       * whole wheel notch of it left to go after the wheel had stopped, so you
       * would settle on the middle of a section and watch it slide away.
       *
       * `lerp` eases toward wherever the wheel has put the target rather than
       * animating to a fixed destination over a fixed time, so it tracks the
       * input instead of outliving it. Lenis takes one mode or the other, so
       * `duration` and `easing` are gone rather than merely retuned.
       */
      lerp: 0.2,
      smoothWheel: true,
      // Let Lenis glide to in-page #anchors (skip link, section links) instead
      // of the browser jumping there.
      anchors: true,
    });
    lenisRef.current = lenis;

    let raf = 0;
    const loop = (time: number) => {
      lenis.raf(time);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    // The mobile menu (a full-screen overlay) asks us to pause while it's open,
    // so Lenis can't scroll the page behind it. lenis.stop() also locks the
    // scroll via the .lenis-stopped class.
    const onToggle = (e: Event) => {
      const enabled = (e as CustomEvent<{ enabled: boolean }>).detail?.enabled;
      if (enabled) lenis.start();
      else lenis.stop();
    };
    window.addEventListener("smoothscroll:toggle", onToggle);

    // Glide to an in-page element on request (the hero's scroll cue uses
    // this) without going through an anchor navigation, so the URL never
    // picks up a #hash and a refresh still opens at the top. The offset
    // mirrors scroll-padding-top so the sticky header clears the heading.
    const onScrollTo = (e: Event) => {
      const selector = (e as CustomEvent<{ selector?: string }>).detail?.selector;
      const target = selector ? document.querySelector<HTMLElement>(selector) : null;
      if (target) lenis.scrollTo(target, { offset: -96 });
    };
    window.addEventListener("smoothscroll:scrollto", onScrollTo);

    return () => {
      window.removeEventListener("smoothscroll:toggle", onToggle);
      window.removeEventListener("smoothscroll:scrollto", onScrollTo);
      cancelAnimationFrame(raf);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // On navigation to a new page, open at the top so it starts at its hero and
  // the reveal animations play as you scroll down — Lenis otherwise holds the
  // previous page's scroll position. Skip the first render (initial load) and
  // any URL that deliberately targets an in-page #anchor.
  //
  // Belt and braces, learned the hard way on iOS Safari:
  // - `force: true`, because navigating from the mobile menu stops Lenis
  //   (the drawer's scroll-lock), and a stopped Lenis silently IGNORES
  //   scrollTo without it — the one code path where the reset did nothing.
  // - the direct scrollTop writes cover Safari's disagreement over whether
  //   the html or body element owns the page scroll.
  // - useLayoutEffect, so the reset lands before the new page paints and
  //   there is no one-frame flash of the old scroll position.
  useLayoutEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (window.location.hash) return;
    const html = document.documentElement;
    const reset = () => {
      const lenis = lenisRef.current;
      if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
      const prev = html.style.scrollBehavior;
      html.style.scrollBehavior = "auto";
      window.scrollTo(0, 0);
      html.scrollTop = 0;
      document.body.scrollTop = 0;
      html.style.scrollBehavior = prev;
    };
    reset();
    // Second and third waves: anything that writes the scroll after the first
    // paint — a late Lenis frame with stale internal state, Safari finishing a
    // cancelled programmatic glide — gets overruled. By 400ms the page is
    // settled and the visitor has not plausibly begun reading mid-scroll, so
    // the extra writes are unobservable when everything already worked.
    const raf = requestAnimationFrame(reset);
    const later = setTimeout(reset, 150);
    const last = setTimeout(reset, 400);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(later);
      clearTimeout(last);
    };
  }, [pathname]);

  return null;
}
