import Link from "next/link";
import type { ReactNode } from "react";
import { HeroVideo } from "@/components/site/motion/HeroVideo";
import { HeroStill } from "@/components/site/HeroStill";

/*
 * Shared pieces of the interior pages, : the wavy hero edge, the hero band, the round bullet and the quiet
 * closing card. Styles live in src/styles/pages.css.
 */

/**
 * Props for a photo slot below the hero: the address waits in `data-img` and
 * LazyPhotos paints it as the slot nears the screen, so far-down photos do not
 * slow the first view.
 */
export function lazyPhoto(url: string): { "data-img": string } {
  return { "data-img": url };
}

/** The shorelines carved at the foot of each hero, all drawn in a 1440x160 box. */
export const WAVES = {
  classic: "M0 160 L0 74 C240 152 480 4 720 40 C960 76 1200 158 1440 82 L1440 160 Z",
  swell: "M0 160 L0 108 C300 8 620 6 900 56 C1130 97 1310 136 1440 116 L1440 160 Z",
  ripple: "M0 160 L0 78 C180 148 300 18 480 42 C660 66 780 152 960 126 C1140 100 1280 10 1440 52 L1440 160 Z",
  dune: "M0 160 L0 18 C360 106 720 156 1080 112 C1250 92 1370 70 1440 62 L1440 160 Z",
  meander: "M0 160 L0 70 C160 136 320 20 520 54 C720 88 820 156 1020 120 C1220 84 1320 14 1440 46 L1440 160 Z",
} as const;

export type WaveName = keyof typeof WAVES;

/** Which shoreline belongs to which page, so no two pages share a curve. */
export const WAVE_BY_PAGE = {
  about: "swell",
  getInvolved: "ripple",
  events: "dune",
  contact: "meander",
} as const satisfies Record<string, WaveName>;

/** Wavy bottom edge for a dark or photographic section. */
export function WaveCap({ tone = "paper", wave = "classic" }: { tone?: "paper" | "deep"; wave?: WaveName }) {
  return (
    <svg className="wave-cap" viewBox="0 0 1440 160" preserveAspectRatio="none" aria-hidden="true">
      <path d={WAVES[wave]} fill={tone === "deep" ? "#f2ebdc" : "#faf7f0"} />
    </svg>
  );
}

/** Organic divider between a paper section and the dark band below it. */
export function Wave({ wave = "classic" }: { wave?: WaveName }) {
  return (
    <svg className="wave" viewBox="0 0 1440 160" preserveAspectRatio="none" aria-hidden="true">
      <path d={WAVES[wave]} fill="#2b1858" />
    </svg>
  );
}

/** Interior page hero: title and lead over a photo (and optional looping clip), ending in a wave. */
export function PageHero({
  title,
  intro,
  image,
  video,
  focus,
  wave = "classic",
  className,
  children,
}: {
  title: ReactNode;
  intro?: ReactNode;
  image?: string | null;
  video?: string | null;
  focus?: string;
  wave?: WaveName;
  /** Extra classes, e.g. "phero-tight" for a shorter band. */
  className?: string;
  children?: ReactNode;
}) {
  // A clip with no photo gets its own first frame (saved beside it as
  // "<name>-still.webp"), so the band is painted at once instead of staying
  // dark until the clip arrives.
  const still = image || (video ? video.replace(/\.mp4$/, "-still.webp") : null);
  return (
    <section className={[image || video ? "phero phero-shot" : "phero", className].filter(Boolean).join(" ")}>
      {image || video ? (
        <>
          {still ? (
            // A real image tag, not a CSS background, so the browser finds it in
            // the first bytes of the page and fetches it ahead of everything else.
            <div className="phero-photo" aria-hidden="true">
              <HeroStill src={still} focus={focus} />
            </div>
          ) : null}
          {video ? <HeroVideo src={video} poster={still || undefined} focus={focus} /> : null}
          <div className="phero-veil" aria-hidden="true" />
        </>
      ) : null}
      <div className="wrap settle">
        <h1>{title}</h1>
        {intro ? <p className="lead">{intro}</p> : null}
        {children ? <div className="cta-row">{children}</div> : null}
      </div>
      <WaveCap wave={wave} />
    </section>
  );
}

/** The quiet page ending: one invitation on a soft card. */
export function Invite({
  title,
  copy,
  cta,
}: {
  title: ReactNode;
  copy?: ReactNode;
  cta: { label: string; href: string };
}) {
  return (
    <section className="quiz-invite-band">
      <div className="wrap">
        <div className="quiz-invite settle">
          <h2>{title}</h2>
          {copy ? <p className="qi-copy">{copy}</p> : null}
          <p className="qi-action">
            <Link className="btn btn-gold" href={cta.href}>
              {cta.label}
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}

/** Opens each item in a `.signs` list with a small round gold marker. */
export function LeafBullet() {
  return <span className="lf" aria-hidden="true" />;
}

/** With JavaScript off, show everything the scroll reveals would hide. */
export function PageNoScript() {
  return (
    <noscript>
      <style>{`.mh-inner .settle{opacity:1!important;filter:none!important;clip-path:none!important}.mh-inner .settle>*{transform:none!important}`}</style>
    </noscript>
  );
}
