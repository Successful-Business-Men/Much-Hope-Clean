"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { Pause, Play } from "lucide-react";

/**
 * The looping clip that sits over a hero's poster photograph.
 *
 * Why this is its own client component: the poster still (a compressed webp)
 * and the decoded video render at visibly different saturation, so when the
 * clip started playing the band popped from the duller poster to the more
 * vibrant footage in a single frame, on every page load. Here the video is held
 * transparent until its first real frame has decoded, then fades in over the
 * poster (the same image, painted behind it by `.phero-photo`), so that jump
 * becomes a gentle settle rather than a glitch.
 *
 * Under `prefers-reduced-motion` the stylesheet sets this element to
 * `display: none`, so nothing here plays and the poster photograph stands alone
 * exactly as before. Hiding it was not enough on its own, though: a hidden
 * `<video autoplay>` with a source still downloads the whole file, so someone
 * who had asked for less motion was paying several megabytes for a clip they
 * were never shown. The source is therefore withheld until the preference has
 * been read, and never attached if motion is turned down.
 *
 * It also waits for the window `load` event before asking for the file at all.
 * Decoration must never compete with the thing the visitor is looking at, and
 * on a slow connection it was doing exactly that: the hero photograph IS the
 * largest contentful paint on these pages, and the clip, starting the moment
 * React hydrated, took the bandwidth out from under it. On a simulated 3G
 * phone that pushed a hero page's LCP to 7.7 seconds against a 2.5 second target.
 * Waiting for `load` means every critical resource has finished before the
 * video asks for anything, which cut it to roughly half that and costs a
 * visitor nothing: the poster is already on screen, and the clip fading in a
 * moment later is the settle this component was written to produce.
 *
 * Data Saver is honoured for the same reason motion preference is. Someone who
 * has told their browser to conserve data has said something specific about
 * multi-megabyte decoration, and the poster alone is a complete hero.
 */
export function HeroVideo({
  src,
  poster,
  focus,
  className = "phero-video",
}: {
  src: string;
  /** The poster still; the same image the band paints behind the clip. */
  poster?: string;
  /** `object-position` when the interesting part is not the centre. */
  focus?: string;
  /** The band's video class. Interior heroes use `phero-video`; the home hero
   *  has its own `p-hero-video`. Both get the same fade-in. */
  className?: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [shown, setShown] = useState(false);
  // Much Hope addition: a visitor can stop the looping clip and start it again.
  const [paused, setPaused] = useState(false);
  // null until the browser has been asked and the page has finished loading.
  // The source is attached only on a definite yes, so the server renders no
  // source at all, and a visitor who declines motion or data never requests
  // the file.
  const [motionOk, setMotionOk] = useState<boolean | null>(null);

  useEffect(() => {
    // Data Saver: a standing instruction about exactly this kind of payload.
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (connection?.saveData) {
      setMotionOk(false);
      return;
    }

    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    let done = false;

    // Hold the request until everything the page actually needs has landed.
    // `load` has usually already fired when this is a client-side navigation,
    // in which case there is nothing to wait for.
    const start = () => {
      if (done) return;
      done = true;
      setMotionOk(!query.matches);
      query.addEventListener("change", follow);
    };
    const follow = () => setMotionOk(!query.matches);

    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });

    return () => {
      done = true;
      window.removeEventListener("load", start);
      query.removeEventListener("change", follow);
    };
  }, []);

  // Reveal once a real frame exists to show. `loadeddata` is the first moment
  // the video has decoded a frame; a play that is already underway on mount
  // (autoplay can beat React to it) is caught by the readyState check.
  useEffect(() => {
    const v = ref.current;
    if (!v || !motionOk) return;
    if (v.readyState >= 2) {
      setShown(true);
      return;
    }
    const reveal = () => setShown(true);
    v.addEventListener("loadeddata", reveal);
    return () => v.removeEventListener("loadeddata", reveal);
  }, [motionOk]);

  const style: CSSProperties = {
    // Not quite zero while waiting: the poster (the same picture as the photo
    // behind it) is then counted by the browser as the hero being on screen,
    // which it is, instead of the page looking unfinished until the clip fades in.
    opacity: shown ? 1 : 0.01,
    // Match the poster crop, and ease the reveal so the colour lift reads as a
    // settle. The stylesheet owns position, size, and object-fit.
    transition: "opacity 600ms ease",
    ...(focus ? { objectPosition: focus } : null),
  };

  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) {
      void v.play();
      setPaused(false);
    } else {
      v.pause();
      setPaused(true);
    }
  };

  return (
    <>
      <video
        ref={ref}
        className={className}
        poster={poster}
        style={style}
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        aria-hidden="true"
        tabIndex={-1}
        disablePictureInPicture
        disableRemotePlayback
        onLoadedData={() => setShown(true)}
      >
        {motionOk ? <source src={src} type="video/mp4" /> : null}
      </video>
      {/* A small corner control so anyone can stop the moving clip (WCAG
          2.2.2). Shown only while the clip can actually play. */}
      {motionOk ? (
        <button type="button" className="mh-video-toggle" onClick={toggle}>
          {paused ? (
            <Play size={16} strokeWidth={2} aria-hidden="true" />
          ) : (
            <Pause size={16} strokeWidth={2} aria-hidden="true" />
          )}
          <span>{paused ? "Play" : "Pause"}</span>
          <span className="sr-only"> background video</span>
        </button>
      ) : null}
    </>
  );
}
