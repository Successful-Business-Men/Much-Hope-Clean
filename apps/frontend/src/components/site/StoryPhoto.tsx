/**
 * The picture for one year of "Our story": a real Much Hope photo that fills
 * the panel edge to edge, with the year in a small white chip. Decorative
 * only: the tab beside it already says the year and what happened.
 */
export function StoryPhoto({ src, year, focus }: { src: string; year: string; focus?: string }) {
  return (
    <div className="story-photo" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" loading="lazy" style={focus ? { objectPosition: focus } : undefined} />
      <span className="story-art-year">{year}</span>
    </div>
  );
}
