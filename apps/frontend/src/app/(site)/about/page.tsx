import type { Metadata } from "next";
import Link from "next/link";
import { PageHero, PageNoScript, WAVE_BY_PAGE, lazyPhoto } from "@/components/site/PageUI";
import { TestimonialCarousel } from "@/components/site/motion/ProfileCarousel";
import { FeatureSection } from "@/components/ui/feature-section";
import { StoryPhoto } from "@/components/site/StoryPhoto";
import { about as c } from "@/site/content/about";
import { known } from "@/site/placeholder";

export const metadata: Metadata = {
  title: "About Much Hope",
  description:
    "Meet the team behind Much Hope and see how our volunteers serve San Jose's unhoused neighbors with dignity and care.",
};

/** A photo slot, or a plain grey panel while the photo is still missing. */
const slot = (src: string) =>
  src
    ? { className: "photo settle ph-square", ...lazyPhoto(src) }
    : { className: "photo settle pimg-empty" };

/** About Us: wavy hero, editorial splits, quiet ending. */
export default function AboutPage() {
  /* A grey box with bracketed words looks unfinished, so the block waits for real content. */
  const showOrganizer = Boolean(c.organizer.image && known(c.organizer.title) && known(c.organizer.bio));
  return (
    <div className="mh-inner about-cine">
      <PageNoScript />

      <PageHero
        image={c.hero.image}
        video={c.hero.video}
        focus="center 25%"
        wave={WAVE_BY_PAGE.about}
        title={c.hero.title}
        intro={c.hero.lead}
      />

      <section id="mission" className="about-story">
        <div className="wrap">
          <div className="split rev">
            <div {...slot(c.mission.image)} aria-hidden="true" />
            <div className="flow settle">
              <h2>{c.mission.heading}</h2>
              {c.mission.paragraphs.map((paragraph) => (
                <p key={paragraph} className="soft">
                  {paragraph}
                </p>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="story">
        <div className="wrap">
          <div className="flow settle intro-head">
            <h2>{c.story.heading}</h2>
            <p className="lead">{c.story.lead}</p>
          </div>
          <FeatureSection
            className="settle"
            label="Our story, year by year"
            features={c.story.items.map((item) => ({
              id: item.year,
              kicker: item.year,
              title: item.title,
              description: item.body,
              // A real photo for each year, filling the panel (Elia: no icons).
              visual: <StoryPhoto src={item.image} year={item.year} />,
            }))}
          />
        </div>
      </section>

      <section id="programs" style={{ background: "var(--paper-deep)" }}>
        <div className="wrap">
          <div className="pc-head flow settle">
            <h2>{c.programs.heading}</h2>
            <p className="lead">{c.programs.lead}</p>
          </div>
          <div className="settle">
            <TestimonialCarousel
              items={c.programs.items.map((item) => ({ ...item, imageUrl: item.image }))}
              label={c.programs.heading}
            />
          </div>
        </div>
      </section>

      {showOrganizer ? (
        <section id="organizer">
          <div className="wrap">
            <div className="split">
              <div {...slot(c.organizer.image)} role="img" aria-label={c.organizer.imageAlt} />
              <div className="flow settle">
                <h2>{c.organizer.heading}</h2>
                <p className="lead">
                  {c.organizer.name}, {c.organizer.title}
                </p>
                <p className="soft">{c.organizer.bio}</p>
                <p>
                  <Link className="btn btn-gold" href={c.organizer.cta.href}>
                    {c.organizer.cta.label}
                  </Link>
                </p>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      <section id="foundation">
        <div className="wrap">
          <div className="split rev">
            {/* Still photo: no reveal, zoom or un-blur (owner request). */}
            <div className="photo ph-square photo-still" {...lazyPhoto(c.parent.image)} aria-hidden="true" />
            <div className="flow settle">
              <h2>{c.parent.heading}</h2>
              <p className="soft">{c.parent.body}</p>
              <p>
                <a className="quietlink" href={c.parent.link.href} target="_blank" rel="noopener noreferrer">
                  {c.parent.link.label}
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
