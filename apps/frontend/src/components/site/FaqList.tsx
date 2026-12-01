"use client";

import { useState } from "react";
import { BouncyAccordion, type BouncyAccordionItem } from "@/components/site/motion/BouncyAccordion";

/**
 * The questions list: the most asked ones first, and one button to show the
 * rest, so the section stays short on a phone.
 */
export default function FaqList({ items, visible }: { items: BouncyAccordionItem[]; visible: number }) {
  const [all, setAll] = useState(false);
  const hidden = Math.max(0, items.length - visible);
  return (
    <>
      <BouncyAccordion items={all ? items : items.slice(0, visible)} />
      {hidden > 0 ? (
        <p className="p-trust-more">
          <button type="button" className="p-btn p-btn-outline" aria-expanded={all} onClick={() => setAll((v) => !v)}>
            {all ? "Show Fewer Questions" : `Show All ${items.length} Questions`}
          </button>
        </p>
      ) : null}
    </>
  );
}
