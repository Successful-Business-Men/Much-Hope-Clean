import type { Metadata } from "next";
import Link from "next/link";
import { Check, CreditCard, Mail } from "lucide-react";
import { PageHero, PageNoScript, WAVE_BY_PAGE, lazyPhoto } from "@/components/site/PageUI";
import SignsHeadSync from "@/components/site/SignsHeadSync";
import { getInvolved as c } from "@/site/content/get-involved";
import { known, withoutPlaceholders } from "@/site/placeholder";
import "@/styles/get-involved.css";
import { LinkedText } from "@/components/site/LinkedText";

export const metadata: Metadata = {
  title: "Get Involved · Much Hope",
  description:
    "Volunteer at an outreach, bring supplies, or give money. Every bit reaches a neighbor in need in San Jose.",
};

/** Paint a photo slot, or a plain grey panel while a photo is still missing. */
const slot = (base: string, url: string) =>
  url
    ? { className: `${base} pimg`, ...lazyPhoto(url) }
    : { className: `${base} pimg pimg-empty` };

/**
 * Get Involved, built from the site's existing pieces so it matches the
 * other pages:
 *   - hero: PageHero, the same band as About, Events and Contact;
 *   - Ways to volunteer: Home's "What we do" stacking cards (p-signs);
 *   - Bring supplies: Home's large "What we do" card (p-sign-card);
 *   - Give money: Home's dark closing band (p-final) with two cream cards.
 * Each way to help is said once, with one button.
 */
export default function GetInvolvedPage() {
  const taxNote = known(c.give.taxNote);
  return (
    <div className="mh-inner gi">
      <PageNoScript />

      <PageHero
        image={c.hero.image}
        video={c.hero.video}
        focus="center 30%"
        wave={WAVE_BY_PAGE.getInvolved}
        title={c.hero.title}
        intro={c.hero.lead}
      >
        <nav className="gi-jumps" aria-label="Ways to help">
          {c.hero.jumps.map((jump) => (
            <a key={jump.href} className="p-btn p-btn-ghost gi-jump" href={jump.href}>
              {jump.label}
            </a>
          ))}
        </nav>
      </PageHero>

      {/* ============ VOLUNTEER: Home's "What we do" stacking cards ============ */}
      <div id="volunteer" className="p-signs gi-volunteer">
        <SignsHeadSync />
        <div className="p-wrap p-signs-head">
          <h2 className="p-center-title">{c.volunteer.rolesHeading}</h2>
        </div>
        {c.volunteer.roles.map((role) => (
          // A div, not a section: the page-wide `.mh-inner section` band rule
          // would un-pin the card and push it down over the text below.
          <div key={role.title} className="p-sign">
            <div className="p-wrap">
              <div className="p-sign-card">
                <div className="p-sign-text">
                  <h3>{role.title}</h3>
                  <p>{role.body}</p>
                  {"link" in role && role.link ? (
                    <Link className="p-link gi-role-link" href={role.link.href}>
                      {role.link.label}
                    </Link>
                  ) : null}
                </div>
                <div {...slot("p-sign-img", role.image)} aria-hidden="true" />
              </div>
            </div>
          </div>
        ))}
      </div>
      {/* Outside the stack, so the last pinned card never slides over it. */}
      <div className="gi-volunteer-after">
        <div className="p-wrap gi-volunteer-foot">
          <p className="gi-volunteer-lead">
            <LinkedText text={c.volunteer.lead} />
          </p>
          <Link className="p-btn p-btn-primary" href={c.volunteer.cta.href}>
            {c.volunteer.cta.label}
          </Link>
        </div>
      </div>

      {/* ============ BRING SUPPLIES: Home's large card ============ */}
      <section id="supplies" className="gi-supplies" aria-labelledby="gi-sup-h">
        <div className="p-wrap">
          <div className="p-sign-card gi-supplies-card">
            <div className="p-sign-text gi-supplies-text">
              <h2 id="gi-sup-h">{c.supplies.heading}</h2>
              <p>
                {c.supplies.lead} {c.supplies.where.text}{" "}
                <Link className="p-link" href={c.supplies.where.link.href}>
                  {c.supplies.where.link.label}
                </Link>
                .
              </p>
              <Link className="p-btn p-btn-primary" href={c.supplies.cta.href}>
                {c.supplies.cta.label}
              </Link>
            </div>

            <div className="gi-supplies-list">
              <ul className="gi-needs" aria-label="Most needed">
                {c.supplies.needed.map((thing) => (
                  <li key={thing} className="gi-need">
                    <span className="gi-tick" aria-hidden="true">
                      <Check size={22} strokeWidth={2.5} />
                    </span>
                    {thing}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ============ GIVE MONEY: one cream card on the dark band ============ */}
      <section id="give" className="p-final gi-give" aria-labelledby="gi-give-h">
        <div className="p-wrap">
          <div className="gi-give-card">
            <div className="gi-give-intro">
              <h2 id="gi-give-h">{c.give.heading}</h2>
              <p>{withoutPlaceholders(c.give.lead)}</p>
            </div>

            <div className="gi-give-ways">
              <div className="gi-give-way">
                <h3>
                  <CreditCard size={20} strokeWidth={1.75} aria-hidden="true" />
                  {c.give.card.title}
                </h3>
                <p>{c.give.card.body}</p>
                <a
                  className="p-btn p-btn-primary"
                  href={c.give.card.cta.href}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {c.give.card.cta.label}
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </div>

              <div className="gi-give-way">
                <h3>
                  <Mail size={20} strokeWidth={1.75} aria-hidden="true" />
                  {c.give.check.title}
                </h3>
                <p>{c.give.check.body}</p>
                <address className="gi-address">
                  {c.give.check.address.map((line) => (
                    <span key={line}>{line}</span>
                  ))}
                </address>
              </div>
            </div>
          </div>
          {taxNote ? <p className="gi-note">{taxNote}</p> : null}

          <p className="gi-ask">
            {c.questions.title}{" "}
            <Link className="gi-ask-link" href={c.questions.cta.href}>
              {c.questions.cta.label}
            </Link>
          </p>
        </div>
      </section>
    </div>
  );
}
