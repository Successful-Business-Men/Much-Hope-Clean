"use client";

import { useEffect, useLayoutEffect, useState, type ReactNode } from "react";
import { Reveal } from "@/components/site/motion/Reveal";

/*
 * Page transition. A template re-mounts on
 * every navigation, so each newly opened page fades in and opens at the top,
 * and the scroll reveals (Reveal) are wired up again for the new page. The
 * first load renders with no fade, to keep the first paint fast.
 */
let navigated = false;

export default function Template({ children }: { children: ReactNode }) {
  const [animate] = useState(() => navigated);

  useLayoutEffect(() => {
    if (!navigated) return;
    if (window.location.hash) return;
    const html = document.documentElement;
    const prev = html.style.scrollBehavior;
    html.style.scrollBehavior = "auto";
    window.scrollTo(0, 0);
    html.scrollTop = 0;
    document.body.scrollTop = 0;
    html.style.scrollBehavior = prev;
  }, []);

  useEffect(() => {
    navigated = true;
  }, []);

  return (
    <div className={animate ? "page-enter" : undefined}>
      {children}
      <Reveal />
    </div>
  );
}
