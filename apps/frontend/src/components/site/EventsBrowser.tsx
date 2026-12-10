"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import EventCalendar from "@/components/site/EventCalendar";
import EventCard from "@/components/site/EventCard";
import ShiftDialog from "@/components/site/ShiftDialog";
import { routes } from "@/site/config";
import { events as copy } from "@/site/content/events";
import { loadEvents, type SiteEvent } from "@/site/events-data";
import { LinkedText } from "@/components/site/LinkedText";

type Tab = "upcoming" | "past";
type Loaded = { events: SiteEvent[]; failed: boolean } | null;

/**
 * The Events page body: Upcoming and Past tabs. Upcoming shows the event
 * cards first, then the month calendar underneath, always open, so nobody has
 * to find a switch to see the dates (Elia 12/10). Choosing a day in the
 * calendar jumps back up to that event's card.
 */
export default function EventsBrowser({
  useSamples,
  accountsEnabled,
}: {
  useSamples: boolean;
  accountsEnabled: boolean;
}) {
  const router = useRouter();
  const { isSignedIn } = useAuth();
  const [tab, setTab] = useState<Tab>("upcoming");
  const [upcoming, setUpcoming] = useState<Loaded>(null);
  const [past, setPast] = useState<Loaded>(null);
  const [signingUp, setSigningUp] = useState<SiteEvent | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadEvents("upcoming", useSamples).then((result) => !cancelled && setUpcoming(result));
    loadEvents("past", useSamples).then((result) => !cancelled && setPast(result));
    return () => {
      cancelled = true;
    };
  }, [useSamples]);

  // "Sign up" on the Home page links here as #signup-<event id>: open that
  // event's sign-up once the list has loaded, so nobody has to find it again.
  useEffect(() => {
    if (!upcoming || upcoming.failed) return;
    const match = /^#signup-(.+)$/.exec(window.location.hash);
    if (!match) return;
    const target = upcoming.events.find((event) => event.id === decodeURIComponent(match[1]));
    if (!target) return;
    document.getElementById(`event-${target.id}`)?.scrollIntoView({ block: "center" });
    history.replaceState(null, "", window.location.pathname);
    signUp(target);
    // signUp only reads values that are current on this render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [upcoming]);

  function signUp(event: SiteEvent) {
    // Signing up needs an account; visitors who are not logged in go to log in.
    if (accountsEnabled && !isSignedIn) {
      router.push(routes.login);
      return;
    }
    setSigningUp(event);
  }

  const current = tab === "upcoming" ? upcoming : past;
  const renderCard = (event: SiteEvent) => (
    <EventCard key={event.id} event={event} onSignUp={tab === "upcoming" ? () => signUp(event) : undefined} />
  );

  return (
    <section className="i-sec" aria-label="Events">
      <div className="p-wrap">
        <div className="e-bar">
          <div className="e-seg" role="group" aria-label="Which events to show">
            {(["upcoming", "past"] as const).map((value) => (
              <button key={value} type="button" aria-pressed={tab === value} onClick={() => setTab(value)}>
                {copy.tabs[value]}
              </button>
            ))}
          </div>
        </div>

        {tab === "past" ? (
          <div style={{ marginTop: "2rem" }}>
            <h2>{copy.past.heading}</h2>
            <p className="i-lead">{copy.past.lead}</p>
          </div>
        ) : (
          /* Screen readers go page title, list heading, event titles: no
             jump from h1 straight to the h3 card titles (design audit 12/1). */
          <h2 className="sr-only">{copy.tabs.upcoming} Events</h2>
        )}

        {current === null ? (
          <p className="e-status e-status-loading" role="status">
            {copy.states.loading}
          </p>
        ) : current.failed ? (
          <p className="e-status" role="alert">
            {copy.states.error}
          </p>
        ) : current.events.length === 0 ? (
          <p className="e-status">
            <LinkedText text={tab === "upcoming" ? copy.states.emptyUpcoming : copy.states.emptyPast} />
          </p>
        ) : (
          <>
            <div className="e-list">{current.events.map(renderCard)}</div>
            {tab === "upcoming" ? (
              <div className="e-cal-below">
                <h2 className="e-cal-heading">{copy.calendar.heading}</h2>
                <EventCalendar events={current.events} />
              </div>
            ) : null}
          </>
        )}
      </div>

      {signingUp ? (
        <ShiftDialog event={signingUp} accountsEnabled={accountsEnabled} onClose={() => setSigningUp(null)} />
      ) : null}
    </section>
  );
}
