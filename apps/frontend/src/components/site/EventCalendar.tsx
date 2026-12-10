"use client";

import { useMemo, useState, type ReactNode } from "react";
import { events as copy } from "@/site/content/events";
import { dayKey, parseDay, type SiteEvent } from "@/site/events-data";
import { known } from "@/site/placeholder";
import { CalendarDays, ChevronLeft, ChevronRight, Clock, MapPin } from "lucide-react";
import { LinkedText } from "@/components/site/LinkedText";

const c = copy.calendar;
const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

type Span = { event: SiteEvent; first: Date; last: Date; days: number };

const sameMonth = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
const monthDay = (d: Date) => d.toLocaleDateString("en-US", { month: "long", day: "numeric" });
const fullDay = (d: Date) => d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });

/** "December 18 to 20" for a run inside one month, else "December 30 to January 2". */
function rangeLabel(first: Date, last: Date) {
  if (first.getTime() === last.getTime()) return monthDay(first);
  return sameMonth(first, last) ? `${monthDay(first)} to ${last.getDate()}` : `${monthDay(first)} to ${monthDay(last)}`;
}

/** "Dec 18 to 20", shown on the bar itself. */
function shortRange(first: Date, last: Date) {
  const short = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  return sameMonth(first, last) ? `${short(first)} to ${last.getDate()}` : `${short(first)} to ${short(last)}`;
}

/**
 * Month calendar. An event is drawn as a bar across every day it covers, so a
 * three day outreach fills all three squares. The full title wraps instead of
 * being cut off. Pointing at a bar, or reaching it with Tab, opens a small card
 * with the event's name, dates, time and a link; choosing it lists that day's
 * events underneath through `renderEvent`.
 */
export default function EventCalendar({
  events,
  renderEvent,
}: {
  events: SiteEvent[];
  /** Lists a chosen day's events under the calendar. Left out when the
   *  cards are already on the page: then choosing an event scrolls to it. */
  renderEvent?: (event: SiteEvent) => ReactNode;
}) {
  const today = useMemo(() => new Date(), []);
  const firstEventDay = events.map((event) => parseDay(event.date)).find(Boolean) ?? today;
  const [month, setMonth] = useState(() => new Date(firstEventDay.getFullYear(), firstEventDay.getMonth(), 1));
  const [selected, setSelected] = useState<string | null>(null);
  // The event under the pointer or keyboard, so its whole run lights up.
  const [hot, setHot] = useState<string | null>(null);

  // Every day an event covers points at that event, first day to last.
  const byDay = useMemo(() => {
    const map = new Map<string, Span[]>();
    for (const event of events) {
      const first = parseDay(event.date);
      if (!first) continue;
      const end = event.endDate ? parseDay(event.endDate) : null;
      const last = end && end > first ? end : first;
      const days = Math.round((last.getTime() - first.getTime()) / 86_400_000) + 1;
      const span = { event, first, last, days };
      for (let i = 0; i < Math.min(days, 62); i++) {
        const key = dayKey(new Date(first.getFullYear(), first.getMonth(), first.getDate() + i));
        map.set(key, [...(map.get(key) ?? []), span]);
      }
    }
    return map;
  }, [events]);

  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells: (Date | null)[] = [
    ...Array<null>(month.getDay()).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1)),
  ];
  const monthHasEvents = cells.some((day) => day && byDay.has(dayKey(day)));
  const selectedEvents = selected ? (byDay.get(selected) ?? []).map((span) => span.event) : [];

  const move = (delta: number) => {
    setMonth((current) => new Date(current.getFullYear(), current.getMonth() + delta, 1));
    setSelected(null);
  };

  const showDetails = (key: string, id: string) => {
    setSelected(key);
    // Wait for the card to render, then bring it into view.
    window.setTimeout(
      () => document.getElementById(`event-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }),
      50,
    );
  };

  return (
    <div>
      <div className="e-cal">
        {/* One row: arrows either side of the month name, and Today as a
            quiet text button, so the controls never wrap into two rows of
            pills on a phone. */}
        <div className="e-cal-head">
          <button type="button" className="e-cal-arrow" onClick={() => move(-1)} aria-label={c.previous}>
            <ChevronLeft size={22} strokeWidth={2} aria-hidden="true" />
          </button>
          <h3 aria-live="polite">{month.toLocaleDateString("en-US", { month: "long", year: "numeric" })}</h3>
          <button type="button" className="e-cal-arrow" onClick={() => move(1)} aria-label={c.next}>
            <ChevronRight size={22} strokeWidth={2} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="e-cal-today-btn"
            onClick={() => {
              setMonth(new Date(today.getFullYear(), today.getMonth(), 1));
              setSelected(null);
            }}
          >
            {c.today}
          </button>
        </div>

        <div className="e-cal-grid">
          {weekdays.map((name) => (
            <div key={name} className="e-cal-dow" aria-hidden="true">
              {name}
            </div>
          ))}
          {cells.map((day, i) => {
            if (!day) return <div key={`blank-${i}`} className="e-cal-day e-cal-day-empty" aria-hidden="true" />;
            const key = dayKey(day);
            const spans = byDay.get(key) ?? [];
            const isToday = key === dayKey(today);
            const weekday = day.getDay();
            const isLastOfMonth = day.getDate() === daysInMonth;
            return (
              <div
                key={key}
                // A tap anywhere in an event's day square counts, not only on
                // the thin bar (the bar stays the keyboard control).
                onClick={
                  spans.length && !renderEvent
                    ? (e) => {
                        if ((e.target as HTMLElement).closest("button, a")) return;
                        showDetails(key, spans[0].event.id);
                      }
                    : undefined
                }
                className={`e-cal-day${isToday ? " e-cal-today" : ""}${spans.length ? " e-cal-has" : ""}${
                  selected === key ? " e-cal-picked" : ""
                }`}
              >
                <span className="e-cal-num">{day.getDate()}</span>
                {spans.map(({ event, first, last, days }) => {
                  const index = Math.round((day.getTime() - first.getTime()) / 86_400_000);
                  const starts = index === 0 || weekday === 0 || day.getDate() === 1;
                  const ends = day.getTime() === last.getTime() || weekday === 6 || isLastOfMonth;
                  const range = rangeLabel(first, last);
                  const time = known(event.time);
                  const place = known(event.location);
                  const popId = `pop-${event.id}-${key}`;
                  const label = `${event.title}, ${range}${days > 1 ? `, day ${index + 1} of ${days}` : ""}`;
                  return (
                    <div
                      key={event.id}
                      className={`e-cal-ev${starts ? " is-start" : ""}${ends ? " is-end" : ""}${
                        weekday >= 4 ? " pop-left" : ""
                      }${hot === event.id ? " is-hot" : ""}`}
                      onMouseEnter={() => setHot(event.id)}
                      onMouseLeave={() => setHot(null)}
                      onFocus={() => setHot(event.id)}
                      onBlur={() => setHot(null)}
                    >
                      <button
                        type="button"
                        className="e-cal-bar"
                        aria-label={label}
                        aria-describedby={popId}
                        aria-pressed={selected === key}
                        onClick={() =>
                          renderEvent ? setSelected(selected === key ? null : key) : showDetails(key, event.id)
                        }
                      >
                        {/* The title shows where the bar starts and at the
                            start of each week; on the other days it keeps its
                            space so the bar lines up across the row. */}
                        <span className={`e-cal-title${starts ? "" : " is-quiet"}`}>
                          {event.title}
                          {days > 1 ? <span className="e-cal-range">{shortRange(first, last)}</span> : null}
                        </span>
                      </button>
                      <div className="e-cal-pop" id={popId} role="tooltip">
                        <p className="e-cal-pop-title">{event.title}</p>
                        <p>
                          <CalendarDays size={18} aria-hidden="true" />
                          <span>{days > 1 ? `${fullDay(first)} to ${fullDay(last)}` : fullDay(first)}</span>
                        </p>
                        <p>
                          <Clock size={18} aria-hidden="true" />
                          <span>{time || c.timeTbd}</span>
                        </p>
                        {place ? (
                          <p>
                            <MapPin size={18} aria-hidden="true" />
                            <span>{place}</span>
                          </p>
                        ) : null}
                        <a
                          href={`#event-${event.id}`}
                          className="e-cal-pop-link"
                          onClick={(e) => {
                            e.preventDefault();
                            showDetails(key, event.id);
                          }}
                        >
                          {c.details}
                          <ChevronRight size={18} aria-hidden="true" />
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      <div aria-live="polite">
        {!monthHasEvents ? (
          <p className="e-status">
            <LinkedText text={c.emptyMonth} />
          </p>
        ) : selectedEvents.length === 0 || !renderEvent ? null : (
          <div className="e-list">{selectedEvents.map((event) => renderEvent(event))}</div>
        )}
      </div>
    </div>
  );
}
