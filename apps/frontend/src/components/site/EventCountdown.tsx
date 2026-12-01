"use client";

import { Clock } from "lucide-react";
import { useEffect, useState } from "react";

/**
 * Days, hours and minutes until an event, as three tiles (from the event
 * countdown card Elia picked). There is no seconds tile: a number changing
 * every second pulls the eye, so the card only changes once a minute and
 * stays calm for older visitors (design audit 12/1). The
 * time is read on the visitor's device only, so the server and the browser
 * never disagree. Screen readers get one plain sentence instead of the tiles.
 */
export default function EventCountdown({
  at,
  label,
  endsAt,
}: {
  at: Date;
  /** The line above the tiles, e.g. "Starts in". */
  label: string;
  /** End of the last day: between `at` and this, the event is on now. */
  endsAt?: Date;
}) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    // Checking every 15 seconds keeps the minute tile at most 15 seconds late.
    const timer = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(timer);
  }, []);

  const left = now === null ? null : Math.max(0, Math.floor((at.getTime() - now) / 1000));

  if (left === 0) {
    const over = endsAt ? now! > endsAt.getTime() : true;
    if (over) return null;
    return (
      <p className="cd-now">
        <span className="cd-dot" aria-hidden="true" />
        Happening Now
      </p>
    );
  }

  const units =
    left === null
      ? null
      : [
          { n: Math.floor(left / 86400), label: "Days" },
          { n: Math.floor((left % 86400) / 3600), label: "Hours" },
          { n: Math.floor((left % 3600) / 60), label: "Min" },
        ];

  return (
    <div className="cd">
      <p className="cd-label">
        <Clock size={20} strokeWidth={1.8} aria-hidden="true" />
        {label}
      </p>
      <div className="cd-tiles" aria-hidden="true">
        {(units ?? ["Days", "Hours", "Min"].map((l) => ({ n: null, label: l }))).map((unit) => (
          <div className="cd-tile" key={unit.label}>
            <b>{unit.n === null ? "--" : String(unit.n).padStart(2, "0")}</b>
            <span>{unit.label}</span>
          </div>
        ))}
      </div>
      {units ? (
        <p className="sr-only">
          {units[0].n} days and {units[1].n} hours to go.
        </p>
      ) : null}
    </div>
  );
}
