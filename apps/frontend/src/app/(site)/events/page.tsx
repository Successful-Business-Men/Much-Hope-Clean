import type { Metadata } from "next";
import { PageHero, PageNoScript, WAVE_BY_PAGE } from "@/components/site/PageUI";
import EventsBrowser from "@/components/site/EventsBrowser";
import { events as c } from "@/site/content/events";

export const metadata: Metadata = {
  title: "Volunteer Events · Much Hope",
  description: "See upcoming Much Hope outreaches in San Jose, pick a shift, and sign up to serve.",
};

export default function EventsPage() {
  // With no events service configured (a design preview), show labeled samples.
  const useSamples = !process.env.NEXT_PUBLIC_API_URL;
  const accountsEnabled = Boolean(process.env.NEXT_PUBLIC_ACCOUNTS_ENABLED);
  return (
    <>
      <div className="mh-inner">
        <PageNoScript />
        {/* A shorter band, so the first event shows on the first screen. */}
        <PageHero
          image={c.hero.image}
          video={c.hero.video}
          wave={WAVE_BY_PAGE.events}
          title={c.hero.title}
          intro={c.hero.lead}
          className="phero-tight"
        />
      </div>
      <EventsBrowser useSamples={useSamples} accountsEnabled={accountsEnabled} />
    </>
  );
}
