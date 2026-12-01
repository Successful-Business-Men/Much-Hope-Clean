import type { ReactNode } from "react";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import { SmoothScroll } from "@/components/site/motion/SmoothScroll";
import { InputModality } from "@/components/site/InputModality";
import { LazyPhotos } from "@/components/site/LazyPhotos";
import "@/styles/site.css";
import "@/styles/pages.css";

/**
 * Shell for the redesigned public pages: floating header, page, footer.
 * The `.mh` class scopes the whole design system (src/styles/site.css), so
 * pages outside this route group keep their existing styles.
 */
export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mh flex min-h-screen flex-col">
      <SmoothScroll />
      <InputModality />
      <LazyPhotos />
      {/* With JavaScript off, show everything the scroll reveals would hide. */}
      <noscript>
        <style>{`.mh [data-reveal],.mh [data-bounce-in]{opacity:1!important;filter:none!important;transform:none!important}.mh [data-reveal]>*{transform:none!important}`}</style>
      </noscript>
      <a href="#main" className="sr-only-focusable p-btn p-btn-primary fixed left-4 top-4 z-[100]">
        Skip to Content
      </a>
      <SiteHeader />
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
