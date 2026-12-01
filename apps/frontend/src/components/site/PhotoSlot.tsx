import { lazyPhoto } from "@/components/site/PageUI";

/**
 * A photo slot painted as a background. With no photo yet it shows a plain
 * grey panel, so a missing picture is obvious rather than borrowed.
 * Pass `alt` for a meaningful photo; leave it out for decoration.
 */
export default function PhotoSlot({ className, src, alt }: { className: string; src: string; alt?: string }) {
  const a11y = alt ? { role: "img" as const, "aria-label": alt } : { "aria-hidden": true as const };
  return src ? (
    <div className={`${className} pimg`} {...lazyPhoto(src)} {...a11y} />
  ) : (
    <div className={`${className} pimg pimg-empty`} {...a11y} />
  );
}
