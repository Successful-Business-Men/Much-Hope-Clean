import Link from "next/link";
import type { ReactNode } from "react";
import { routes, site } from "@/site/config";

/**
 * Turns every mention of a page in a sentence into a real link, so "the
 * Contact page" or "follow us on Facebook" is always one tap away.
 * Use it wherever site copy is shown as plain text.
 */
const TARGETS: { match: string; href: string; external?: boolean }[] = [
  { match: "Contact page", href: routes.contact },
  { match: "Events page", href: routes.events },
  { match: "Get Involved page", href: routes.getInvolved },
  { match: "Facebook", href: site.facebookUrl, external: true },
];

const PATTERN = new RegExp(`(${TARGETS.map((t) => t.match).join("|")})`, "g");

export function LinkedText({ text }: { text: string }): ReactNode {
  const parts = text.split(PATTERN);
  if (parts.length === 1) return text;
  return parts.map((part, i) => {
    const target = TARGETS.find((t) => t.match === part);
    if (!target) return part;
    return target.external ? (
      <a key={i} className="p-link" href={target.href} target="_blank" rel="noopener noreferrer">
        {part}
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    ) : (
      <Link key={i} className="p-link" href={target.href}>
        {part}
      </Link>
    );
  });
}
