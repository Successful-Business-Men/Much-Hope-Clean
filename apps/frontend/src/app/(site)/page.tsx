import type { Metadata } from "next";
import Link from "next/link";
import { HeroVideo } from "@/components/site/motion/HeroVideo";
import { BounceIn } from "@/components/site/motion/BounceIn";
import { FeatureSteps } from "@/components/site/motion/FeatureSteps";
import { WaveCap, lazyPhoto } from "@/components/site/PageUI";
import { HeroStill } from "@/components/site/HeroStill";
import NextEvent from "@/components/site/NextEvent";
import SignsHeadSync from "@/components/site/SignsHeadSync";
import PolaroidLineCarousel from "@/components/ui/polaroid-line-carousel";
import FaqList from "@/components/site/FaqList";
import { withoutPlaceholders } from "@/site/placeholder";
import { home as c } from "@/site/content/home";
import { LinkedText } from "@/components/site/LinkedText";

export const metadata: Metadata = {
  title: "Much Hope · Serving San Jose's Homeless Community",
  description:
    "Volunteer with Much Hope, a ministry of the Altos Christian Foundation bringing food, clothing, and hygiene supplies to people experiencing homelessness in San Jose.",
};

/** Paint a photo slot, or a plain grey panel while a photo is still missing. */
const slot = (base: string, url: string) =>
  url
    ? { className: `${base} pimg`, ...lazyPhoto(url) }
    : { className: `${base} pimg pimg-empty` };

/**
 * Home page. The layout: the looping hero video, the sticky stacking cards, the stepped photo
 * showcase and the staggered row. Every word and photo comes from
 * src/site/content/home.ts.
 */
export default function HomePage() {
  return (
    <>
      {/* ============ HERO ============ */}
      <section className="p-hero on-dark">
        <div className="p-hero-bg" aria-hidden="true">
          {/* Weighted to the faces: the people are the point of the photo. */}
          {c.hero.image ? <HeroStill src={c.hero.image} focus="center 30%" /> : null}
        </div>
        {c.hero.video ? <HeroVideo src={c.hero.video} className="p-hero-video" /> : null}
        <div className="p-hero-veil" aria-hidden="true" />
        <div className="p-hero-inner">
          <h1>{c.hero.title}</h1>
          <p className="p-sub">{c.hero.lead}</p>
          <div className="p-cta">
            <Link className="p-btn p-btn-light" href={c.hero.ctaPrimary.href}>
              {c.hero.ctaPrimary.label}
            </Link>
            <Link className="p-btn p-btn-ghost" href={c.hero.ctaSecondary.href}>
              {c.hero.ctaSecondary.label}
            </Link>
          </div>
        </div>
        {/* A soft wave into the cream section below (Elia: "a bit wavy"). */}
        <WaveCap wave="classic" />
      </section>

      {/* ============ NEXT EVENT ============ */}
      <NextEvent copy={c.nextEvent} useSamples={!process.env.NEXT_PUBLIC_API_URL} />

      {/* ============ WHAT WE DO: sticky stacking cards ============ */}
      <div className="p-signs">
        <SignsHeadSync />
        <div className="p-wrap p-signs-head">
          <h2 className="p-center-title">{c.whatWeDo.heading}</h2>
        </div>
        {c.whatWeDo.items.map((item) => (
          <section key={item.title} className="p-sign">
            <div className="p-wrap">
              <div className="p-sign-card">
                <div className="p-sign-text">
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                </div>
                <div {...slot("p-sign-img", item.image)} aria-hidden="true" />
              </div>
            </div>
          </section>
        ))}
      </div>

      {/* ============ HOW IT WORKS: steps beside a changing photo ============ */}
      <section className="p-approach" aria-labelledby="p-how-title">
        <div className="p-wrap">
          <h2 className="p-center-title" id="p-how-title">
            {c.howItWorks.heading}
          </h2>
          {/* Moves to the next step every 6 seconds while on screen, so nobody
              has to tap (Elia 12/10). A tap picks a step and restarts the count. */}
          <FeatureSteps
            className="mt-10"
            autoPlayInterval={6000}
            features={c.howItWorks.items.map((step, i) => ({
              step: String(i + 1),
              title: step.title,
              content: step.body,
              image: step.image || null,
            }))}
          />
        </div>
      </section>

      {/* ============ WAYS TO HELP: staggered row ============ */}
      <section className="p-ways" aria-labelledby="p-ways-title">
        <div className="p-wrap">
          <h2 className="p-center-title" id="p-ways-title">
            {c.waysToHelp.heading}
          </h2>
          <ul className="p-ways-grid">
            {c.waysToHelp.items.map((item, i) => (
              <li key={item.title} className="p-way" data-bounce-in="" data-bounce-group="ways">
                <div {...slot("p-way-img", item.image)} aria-hidden="true" />
                <div className="p-way-body">
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                  {/* One filled button in the row: volunteering leads. */}
                  <Link className={`p-btn ${i === 0 ? "p-btn-primary" : "p-btn-outline"}`} href={item.cta.href}>
                    {item.cta.label}
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ============ MOMENTS: hanging polaroids (only once it has photos) ============ */}
      {c.moments.slides.length > 0 ? (
        <section className="p-moments" aria-labelledby="p-moments-title">
          <div className="p-wrap">
            <h2 className="p-center-title title-gold" id="p-moments-title">
              {c.moments.heading}
            </h2>
            {c.moments.lead ? <p className="p-center-sub">{c.moments.lead}</p> : null}
          </div>
          <PolaroidLineCarousel
            slides={c.moments.slides}
            height="clamp(540px, 72vh, 640px)"
            cardWidth={330}
            sag={40}
            background="var(--color-cream-100)"
            ink="var(--color-plum-900)"
            string="#8c8070"
            ariaLabel="Photos of Much Hope volunteers and friends"
            startIndex={Math.floor(c.moments.slides.length / 2)}
            autoplay={6000}
          />
        </section>
      ) : null}

      {/* ============ MEET MUCH HOPE ============ */}
      <section className="p-meet">
        <div className="p-wrap p-meet-grid">
          <div
            {...slot("p-meet-photo", c.meet.image)}
            {...(c.meet.image ? { role: "img", "aria-label": c.meet.imageAlt } : { "aria-hidden": true })}
          />
          <div className="p-meet-info">
            <h2 className="p-meet-hi">{c.meet.heading}</h2>
            <p className="p-meet-belief">{c.meet.belief}</p>
            <p>{c.meet.body}</p>
            <Link className="p-btn p-btn-primary" href={c.meet.cta.href}>
              {c.meet.cta.label}
            </Link>
          </div>
        </div>
      </section>

      {/* ============ QUESTIONS PEOPLE ASK ============ */}
      <section className="p-trust">
        <div className="p-wrap p-trust-inner">
          <h2>{c.faq.heading}</h2>
          <div className="p-trust-rows">
            {/* The four most asked show first; the rest open with one button.
                Anything the team still has to confirm is left out of the answers. */}
            <FaqList
              items={c.faq.items.map((item, i) => ({
                id: `q${i}`,
                title: item.question,
                description: <LinkedText text={withoutPlaceholders(item.answer)} />,
              }))}
              visible={4}
            />
          </div>
        </div>
      </section>

      <BounceIn />
    </>
  );
}
