"use client";

import { useId, useState } from "react";
import PhotoSlot from "@/components/site/PhotoSlot";
import { events as copy } from "@/site/content/events";
import { CalendarDays, Clock, MapPin } from "lucide-react";
import { firstSentence, longDate, parseDay, type SiteEvent } from "@/site/events-data";
import { known } from "@/site/placeholder";
import { LinkedText } from "@/components/site/LinkedText";

const c = copy.card;

/**
 * One event, laid out like the article card Elia picked: a tag and a small
 * calendar chip on top, the title, when, one line, the buttons, then the photo
 * across the bottom with the place written on it. "More details" opens the
 * rest in place. `onSignUp` is left out for past events.
 */
export default function EventCard({ event, onSignUp }: { event: SiteEvent; onSignUp?: () => void }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const day = parseDay(event.date);
  const lastDay = event.endDate ? parseDay(event.endDate) : null;
  const dayName = (d: Date) => d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
  const when = day ? (lastDay ? `${dayName(day)} to ${dayName(lastDay)}` : longDate(day)) : event.date;
  // A time or place still waiting on the team ("[TIME]") is left out.
  const time = known(event.time);
  const place = known(event.location);
  const ways = (event.subEvents ?? []).filter((sub) => sub.title);
  const gallery = event.galleryImages ?? [];

  const tag = onSignUp ? (ways.length > 0 ? `${ways.length} ways to help` : c.upcoming) : c.past;

  return (
    <article className="e-card" id={`event-${event.id}`} aria-labelledby={`${id}-title`}>
      <div className="e-card-body">
        <div className="e-card-head">
          <span className="e-tag">{tag}</span>
          {day ? (
            <span className="e-chip" aria-hidden="true">
              <span>{day.toLocaleDateString("en-US", { month: "short" })}</span>
              <b>{lastDay ? `${day.getDate()} to ${lastDay.getDate()}` : day.getDate()}</b>
            </span>
          ) : null}
        </div>
        <h3 id={`${id}-title`}>{event.title}</h3>
        <ul className="e-meta">
          <li>
            <CalendarDays size={20} strokeWidth={1.8} aria-hidden="true" />
            <span>{when}</span>
          </li>
          {time ? (
            <li>
              <Clock size={20} strokeWidth={1.8} aria-hidden="true" />
              <span>{time}</span>
            </li>
          ) : null}
        </ul>
        {event.description ? (
          <p className="e-teaser">{open ? event.description : firstSentence(event.description)}</p>
        ) : null}
        <div className="i-actions">
          {onSignUp ? (
            <button type="button" className="p-btn p-btn-primary" onClick={onSignUp}>
              {c.signUp}
              <span className="sr-only"> for {event.title}</span>
            </button>
          ) : null}
          <button
            type="button"
            className="p-btn p-btn-outline"
            aria-expanded={open}
            aria-controls={`${id}-more`}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? c.less : c.more}
            <span className="sr-only"> about {event.title}</span>
          </button>
        </div>

        {open ? (
          <div className="e-more" id={`${id}-more`}>
            {ways.length > 0 ? (
              <div>
                <h4>{c.ways}</h4>
                <ul>
                  {ways.map((sub, i) => (
                    <li key={`${sub.title}-${i}`}>{sub.title}</li>
                  ))}
                </ul>
              </div>
            ) : null}
            <div>
              <h4>{c.contact}</h4>
              <p>
                <LinkedText text={c.contactLine} />
              </p>
            </div>
            {gallery.length > 0 ? (
              <div>
                <h4>{c.gallery}</h4>
                <div className="e-gallery">
                  {gallery.map((src, i) => (
                    <img key={src} src={src} alt={`${event.title}, photo ${i + 1}`} loading="lazy" />
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="e-card-photo">
        <PhotoSlot className="e-card-img" src={event.imageUrl ?? ""} />
        {place ? (
          <p className="e-place">
            <MapPin size={20} strokeWidth={1.8} aria-hidden="true" />
            <span>{place}</span>
          </p>
        ) : null}
      </div>
    </article>
  );
}
