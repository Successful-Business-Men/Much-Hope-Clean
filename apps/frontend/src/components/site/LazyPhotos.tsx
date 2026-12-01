"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Loads background photos only as they come near the screen.
 *
 * Photo slots are painted as CSS backgrounds (so they always fill their box),
 * and a browser fetches every background on the page at once, even the ones
 * far below. On Home that was about 20 photos, roughly 3 MB, all fighting the
 * hero photo for a slow phone's bandwidth. A slot made with `lazyPhoto()`
 * carries its address in `data-img` instead, and this sets the `--img` the
 * stylesheet reads once the slot is within about one screen of view. Until
 * then the slot shows its usual soft grey panel.
 */
export function LazyPhotos() {
  const pathname = usePathname();

  useEffect(() => {
    const paint = (el: HTMLElement) => {
      const url = el.dataset.img;
      if (!url) return;
      el.style.setProperty("--img", `url("${url}")`);
      delete el.dataset.img;
    };

    if (typeof IntersectionObserver === "undefined") {
      document.querySelectorAll<HTMLElement>("[data-img]").forEach(paint);
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            paint(e.target as HTMLElement);
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: "600px" },
    );

    const watch = () => document.querySelectorAll<HTMLElement>("[data-img]").forEach((el) => io.observe(el));
    watch();
    // Slots that appear later (tabs, filters, event lists that load) are picked up too.
    const mo = new MutationObserver(watch);
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, [pathname]);

  return null;
}
