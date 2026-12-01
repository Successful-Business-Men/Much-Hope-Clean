"use client";

import Image from "next/image";
import Link from "next/link";
import { CalendarDays, MapPin } from "lucide-react";
import { useEffect, useState } from "react";
import { routes, site } from "@/site/config";
import EventCountdown from "@/components/site/EventCountdown";
import { loadEvents, parseDay, startsAt, type SiteEvent } from "@/site/events-data";
import { known } from "@/site/placeholder";

type Copy = {
  label: string;
  cta: string;
  more: string;
  doHeading: string;
  pending: string;
  fallbackImage: string;
  empty: string;
  loading: string;
  startsIn: string;
  firstDayIn: string;
};

/**
 * "Coming up": the soonest upcoming event, from the same /api/events route the
 * Events page uses, as a countdown card (Elia's pick): photo, title, when and
 * where, a live countdown and the sign-up button. The full description and
 * the ways to help are on the Events page. Shows the copy deck's empty state
 * when there is none or the events service cannot be reached.
 */
export default function NextEvent({ copy, useSamples }: { copy: Copy; useSamples: boolean }) {
  const [state, setState] = useState<"loading" | "ready">("loading");
  const [event, setEvent] = useState<SiteEvent | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const { events } = await loadEvents("upcoming", useSamples);
      if (cancelled) return;
      setEvent(events[0] ?? null);
      setState("ready");
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [useSamples]);

  const day = event ? parseDay(event.date) : null;
  const lastDay = event?.endDate ? parseDay(event.endDate) : null;
  const short = (d: Date) => d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  const when = day ? (lastDay ? `${short(day)} to ${short(lastDay)}` : short(day)) : "";
  const place = event ? known(event.location) : "";
  const start = event ? startsAt(event) : null;
  const end = lastDay ?? day;
  const endsAt = end ? new Date(end.getFullYear(), end.getMonth(), end.getDate(), 23, 59, 59) : undefined;
  /* With no event photo and no approved stand-in, the slot stays a plain block. */
  const photo = event?.imageUrl || copy.fallbackImage;

  return (
    <section className="p-next" aria-labelledby="p-next-title">
      <div className="p-wrap">
        <div className={`p-next-card${event && day ? " p-next-full" : ""}`} aria-busy={state === "loading"}>
          {state === "loading" ? (
            <p className="p-next-empty" id="p-next-title" role="status">
              {copy.loading}
            </p>
          ) : event && day ? (
            <>
              <div className={`p-next-photo${photo ? "" : " pimg-empty"}`}>
                {photo ? (
                  <Image
                    src={photo}
                    alt=""
                    fill
                    sizes="(max-width: 860px) 100vw, 560px"
                    unoptimized={!photo.startsWith("/")}
                  />
                ) : null}
                <div className={`p-next-date${lastDay ? " is-range" : ""}`} aria-hidden="true">
                  <span>{day.toLocaleDateString("en-US", { month: "short" })}</span>
                  <b>{lastDay ? `${day.getDate()} to ${lastDay.getDate()}` : day.getDate()}</b>
                </div>
              </div>
              <div className="p-next-body">
                <p className="p-next-label">{copy.label}</p>
                <h2 id="p-next-title">{event.title}</h2>
                <ul className="p-next-meta">
                  <li>
                    <CalendarDays size={20} strokeWidth={1.8} aria-hidden="true" />
                    <span className="p-next-when">
                      {when}
                      {known(event.time) ? `, ${event.time}` : ""}
                    </span>
                  </li>
                  {place ? (
                    <li>
                      <MapPin size={20} strokeWidth={1.8} aria-hidden="true" />
                      <span>{place}</span>
                    </li>
                  ) : null}
                </ul>
                {start ? (
                  <EventCountdown
                    at={start.at}
                    endsAt={endsAt}
                    label={start.timeKnown ? copy.startsIn : copy.firstDayIn}
                  />
                ) : null}
                <div className="p-next-actions">
                  <Link className="p-btn p-btn-primary" href={`${routes.events}#signup-${event.id}`}>
                    {copy.cta}
                  </Link>
                  <Link className="p-btn p-btn-outline" href={routes.events}>
                    {copy.more}
                  </Link>
                </div>
              </div>
            </>
          ) : (
            <p className="p-next-empty" id="p-next-title">
              {copy.empty.replace(" follow us on Facebook for the next date.", "")}{" "}
              <a className="p-link" href={site.facebookUrl} target="_blank" rel="noopener noreferrer">
                follow us on Facebook
              </a>{" "}
              for the next date.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
