"use client";

import React, { useEffect, useRef, useState } from "react";
import { cn } from "./cn";

export interface RingGalleryItem {
  /** The short line the card exists to carry. */
  title: string;
  /** Image URL — a /public path or a remote photograph. Null shows the plain panel. */
  image: string | null;
  alt: string;
}

interface CircularGalleryProps extends React.HTMLAttributes<HTMLDivElement> {
  items: readonly RingGalleryItem[];
  /** Degrees added per frame while the ring is drifting on its own. */
  autoRotateSpeed?: number;
  /** Degrees of turn per pixel of horizontal drag. */
  dragSensitivity?: number;
}

/**
 * A 3D ring of photo cards that drifts on its own and can be dragged.
 *
 * Adapted from the shadcn "circular-gallery" pattern, with its motion model
 * replaced. The source pins rotation to absolute page-scroll progress, which
 * on a long content page turns the ring while you are trying to read the
 * section beside it. Here the inputs are:
 *
 * - a slow idle drift, so the ring reads as alive;
 * - grab and drag, which takes the drift over completely and hands it back
 *   with whatever flick the release carried;
 * - one gentle left-to-right swipe the first time the ring scrolls into
 *   view. There are no arrow controls, so that opening burst is what tells a
 *   visitor the ring is draggable: it is a real flick fed through the same
 *   physics as a hand release, and it decays back to the drift on its own.
 *
 * Hover deliberately does nothing. A control that turns the ring the moment
 * the pointer merely arrives moves the thing you are looking at and offers no
 * way to stop it.
 *
 * The radius follows the measured container width so the ring fits phones
 * without a second layout. Reduced-motion visitors get a still ring they can
 * still drag, and no opening swipe. A photograph that fails to load drops
 * that card to the plain plum panel with the caption kept, the same
 * contract as the site's pimg-empty slots.
 */
export function CircularGallery({
  items,
  className,
  autoRotateSpeed = 0.02,
  dragSensitivity = 0.22,
  ...props
}: CircularGalleryProps) {
  const [radius, setRadius] = useState(420);
  const [broken, setBroken] = useState<Record<number, boolean>>({});
  const [dragging, setDragging] = useState(false);
  const stageRef = useRef<HTMLDivElement | null>(null);
  // The turntable and the cards are written to directly by the animation loop.
  // Driving them through React state re-rendered every card on every frame,
  // which dropped the ring to a few frames a second; the loop only touches
  // two style properties now and React never re-renders while it turns.
  const turntableRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const rotationRef = useRef(0);
  const frameRef = useRef<number | null>(null);
  const reduceRef = useRef(false);
  // Degrees per frame. Owned by the loop, but a drag release writes its flick
  // straight into it so the ring keeps the speed your hand left it with.
  const velocityRef = useRef(autoRotateSpeed);
  const dragRef = useRef({ active: false, lastX: 0, flick: 0, moved: 0 });

  // A short list leaves the ring sparse — five cards sit 72° apart and the
  // neighbours are almost edge-on. Doubling the list fills the circle (each
  // card and its twin sit opposite each other, never in view together); the
  // duplicates are aria-hidden so nothing is announced twice.
  const ring = items.length < 8 ? [...items, ...items] : [...items];
  const anglePerItem = 360 / ring.length;

  // The cards were a fixed 320x427 at every width. That is tuned for the
  // desktop radius (~400); when the radius floors at 200 on a phone the ring
  // shrinks but the cards do not, so all of them crowd the same small circle
  // and overlap into an unreadable jumble. Scaling the card geometry with the
  // radius keeps the exact proportions the ring was tuned with at any width:
  // at full radius the cards are the original size (desktop unchanged), and
  // they shrink in step with a tighter phone ring so neighbours never collide.
  const BASE_CARD_W = 320;
  const BASE_CARD_H = 427;
  const scale = Math.min(1, radius / 400);
  const cardW = BASE_CARD_W * scale;
  const cardH = BASE_CARD_H * scale;

  // Size the ring from the container: wide enough to breathe on desktop,
  // and floored high enough that a narrow phone still gives one large
  // centre card with only its two neighbours peeking in from the edges.
  // A small radius bunches every card into the middle; a bigger one both
  // grows the front card (its size tracks the radius) and swings the
  // neighbours out to the stage edges, pushing the rest off-screen.
  //
  // The floor is 340, settled by eye on a phone over several passes: 320 was
  // too small to read (card 229px, caption 16px), 400 was too big (300px and
  // 27px, the full desktop card), 360 was still a shade big. 340 lands at
  // about 246px and 22px. It is a narrow band — every 10 of radius is roughly
  // 9px of card — so change it in small steps and look at a real phone.
  //
  // Do not push past 400 if this is ever revisited. Card size tracks the
  // radius but stops growing there (`scale` clamps at 1), so a larger radius
  // only swings the cards further sideways and buys nothing. Going the other
  // way, note the trade: a bigger card spends more of its turn overlapping
  // the stage edge, so the neighbours either side get clipped rather than
  // merely small. The centre card stays whole throughout.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const measure = () => {
      const w = stage.clientWidth;
      setRadius(Math.max(340, Math.min(430, w * 0.38)));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(stage);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    reduceRef.current = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    // Reduced motion gets no loop: the ring sits still, drag paints directly,
    // and the arrows jump.
    if (reduceRef.current) {
      paint(rotationRef.current);
      return;
    }

    const tick = () => {
      if (dragRef.current.active) {
        // The pointer owns the angle; the loop only keeps painting.
      } else {
        // Idle, or coasting out of a flick: ease back to the drift speed.
        velocityRef.current += (autoRotateSpeed - velocityRef.current) * 0.045;
        rotationRef.current += velocityRef.current;
      }
      paint(rotationRef.current);
      frameRef.current = requestAnimationFrame(tick);
    };
    frameRef.current = requestAnimationFrame(tick);
    return () => {
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoRotateSpeed]);

  // The opening swipe: the first time the ring is properly in view, feed one
  // gentle left-to-right flick into the velocity the loop is already easing
  // back to drift. It moves exactly the way a hand release does, which is the
  // point: with no arrows on the stage, this burst is what says "drag me".
  // Fired from an IntersectionObserver rather than on mount because the ring
  // sits well down the page; a swipe that ran before the visitor scrolled to
  // it would play to nobody. Reduced-motion visitors get no burst (and no
  // loop to run one).
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || reduceRef.current) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        // If a hand already owns the ring, the visitor has found the drag on
        // their own; the hint has nothing left to teach.
        if (!dragRef.current.active) velocityRef.current = 3;
      },
      { threshold: 0.45 },
    );
    io.observe(stage);
    return () => io.disconnect();
  }, []);

  // Repaint when the ring is re-measured; under reduced motion nothing else
  // is running to do it.
  useEffect(() => {
    paint(rotationRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [radius, anglePerItem]);

  /** Write the turn straight to the DOM: the ring's angle, and each card's
   *  distance-faded opacity. */
  function paint(deg: number) {
    const turntable = turntableRef.current;
    if (turntable) turntable.style.transform = `rotateY(${deg}deg)`;
    const step = anglePerItem;
    cardRefs.current.forEach((el, i) => {
      if (!el) return;
      const relative = (((i * step + deg) % 360) + 360) % 360;
      const normalized = relative > 180 ? 360 - relative : relative;
      el.style.opacity = String(Math.max(0.35, 1 - normalized / 180));
    });
  }

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    dragRef.current = { active: true, lastX: e.clientX, flick: 0, moved: 0 };
    velocityRef.current = 0;
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag.active) return;
    const delta = (e.clientX - drag.lastX) * dragSensitivity;
    drag.lastX = e.clientX;
    drag.flick = delta;
    drag.moved += Math.abs(delta);
    rotationRef.current += delta;
    // Paint immediately rather than waiting for the loop, so the ring tracks
    // the pointer exactly even under reduced motion where no loop is running.
    paint(rotationRef.current);
  }

  function onPointerUp(e: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag.active) return;
    drag.active = false;
    setDragging(false);
    // Hand the release's speed to the loop, capped so a fast flick spins for a
    // moment rather than for half a minute. The loop eases it back to drift.
    velocityRef.current = Math.max(-6, Math.min(6, drag.flick));
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  }

  return (
    <div
      ref={stageRef}
      role="region"
      aria-label="Rotating photo gallery"
      className={cn(
        "relative flex h-full w-full select-none items-center justify-center overflow-hidden",
        dragging ? "cursor-grabbing" : "cursor-grab",
        className,
      )}
      // pan-y keeps a vertical swipe scrolling the page; only horizontal
      // movement is taken as a turn of the ring.
      style={{ perspective: "2000px", touchAction: "pan-y" }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      {...props}
    >
      <div
        ref={turntableRef}
        className="relative h-full w-full"
        style={{ transformStyle: "preserve-3d", willChange: "transform" }}
      >
        {ring.map((item, i) => {
          const itemAngle = i * anglePerItem;
          const relativeAngle = ((itemAngle % 360) + 360) % 360;
          const normalized = relativeAngle > 180 ? 360 - relativeAngle : relativeAngle;
          const isDuplicate = i >= items.length;

          return (
            <div
              key={`${item.title}-${i}`}
              ref={(el) => {
                cardRefs.current[i] = el;
              }}
              role={isDuplicate ? undefined : "group"}
              aria-label={isDuplicate ? undefined : item.title}
              aria-hidden={isDuplicate || undefined}
              // Laid out at 4/3 the display size and scaled DOWN by 0.75 in
              // the transform: the perspective magnifies the front card about
              // 1.27x, and a card rasterized at its display size gets
              // UPSCALED by that much, which is what read as pixelated edges
              // and soft text. Rasterizing large and sampling down keeps the
              // same on-screen geometry with a crisp texture. The size follows
              // the radius (see `scale`) so the ring holds its proportions on
              // phones instead of overlapping.
              className="absolute left-1/2 top-1/2"
              style={{
                width: `${cardW}px`,
                height: `${cardH}px`,
                marginLeft: `${-cardW / 2}px`,
                marginTop: `${-cardH / 2}px`,
                transform: `rotateY(${itemAngle}deg) translateZ(${radius}px) scale(0.75)`,
                // Starting opacity only; the loop owns it from the first frame.
                opacity: Math.max(0.35, 1 - normalized / 180),
                // A card travelling the back of the ring would otherwise show
                // its caption mirrored through the card; hide backfaces so
                // rear cards simply hand the stage to the front ones.
                backfaceVisibility: "hidden",
                // Keep each card on a persistent compositor layer: without
                // this the browser re-rasterizes cards as the per-frame
                // transform and opacity writes land, which is the stutter.
                willChange: "transform, opacity",
              }}
            >
              <div
                className="relative h-full w-full overflow-hidden"
                style={{
                  borderRadius: `${29 * scale}px`,
                  background: "linear-gradient(160deg, #34493c, #16211a)",
                  // Its own layer, so the rounded-corner clip is antialiased
                  // on the compositor instead of jagged against the 3D edge.
                  transform: "translateZ(0)",
                }}
              >
                {item.image && !broken[i] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.image}
                    alt={item.alt}
                    loading="lazy"
                    // Without this the browser's own image drag starts and
                    // steals the pointer mid-turn.
                    draggable={false}
                    className="absolute inset-0 h-full w-full object-cover"
                    onError={() => setBroken((b) => ({ ...b, [i]: true }))}
                  />
                ) : null}
                {/* Sizes are 4/3 of the visual target, countering the 0.75
                    card scale so the caption reads exactly as designed. Type
                    and padding follow the card scale so a smaller phone card
                    keeps the same caption proportions instead of overflowing. */}
                <div
                  className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-plum-950/90 via-plum-950/55 to-transparent"
                  style={{
                    padding: `${1.35 * scale}rem`,
                    paddingTop: `${3.35 * scale}rem`,
                  }}
                >
                  {/* Back down from 1.8, which read as display type on a
                      desktop card (owner request). 1.45 lands the rendered
                      caption near the body step once the 0.75 card scale
                      applies, so the ring's type belongs to the same scale
                      as the rest of the page. */}
                  <p className="font-display leading-snug text-cream-50" style={{ fontSize: `${1.45 * scale}rem` }}>
                    {item.title}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
