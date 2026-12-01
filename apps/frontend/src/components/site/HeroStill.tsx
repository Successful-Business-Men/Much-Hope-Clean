"use client";

/**
 * A hero photo as a real image tag, not a CSS background, so the browser finds
 * it in the first bytes of the page and fetches it ahead of the photos below.
 * Cropped like a cover background; `focus` is its object-position.
 *
 * It is a client component on purpose. Server-rendered images are announced in
 * the data the site prefetches for every linked page, which made each visit
 * also download the hero photo of every page in the menu. As a client
 * component it is only fetched for the page actually being viewed.
 */
export function HeroStill({ src, focus }: { src: string; focus?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className="hero-still"
      src={src}
      alt=""
      fetchPriority="high"
      decoding="async"
      style={focus ? { objectPosition: focus } : undefined}
    />
  );
}
