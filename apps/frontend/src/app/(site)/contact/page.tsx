import type { Metadata } from "next";
import { Globe, Mail, MapPin, Phone } from "lucide-react";
import { PageHero, PageNoScript, WAVE_BY_PAGE } from "@/components/site/PageUI";
import ContactForm from "@/components/site/ContactForm";
import { contact as c } from "@/site/content/contact";

export const metadata: Metadata = {
  title: "Contact Much Hope",
  description: "Questions about volunteering, group visits, or donations? Get in touch with the Much Hope team.",
};

/** Contact: wavy hero, the form card, and detail cards beside it. */
export default function ContactPage() {
  return (
    <div className="mh-inner">
      <PageNoScript />

      <PageHero
        image={c.hero.image}
        video={c.hero.video}
        focus="center 0%"
        wave={WAVE_BY_PAGE.contact}
        title={c.hero.title}
        intro={c.hero.lead}
      />

      <section id="reach">
        <div className="wrap">
          <div className="contact-grid">
            <div className="contact-card settle">
              <h2 className="title-gold">{c.form.heading}</h2>
              <ContactForm />
            </div>

            {/* One card: where we are, Facebook, and the church itself. On wide
                screens it is as tall as the form, and the photo takes the extra room. */}
            <aside className="contact-card contact-details settle">
              <h3>{c.details.heading}</h3>
              <ul className="contact-rows">
                <li>
                  <MapPin className="contact-row-icon" strokeWidth={1.6} aria-hidden="true" />
                  <address className="contact-address">
                    {c.details.address.map((line) => (
                      <span key={line}>{line}</span>
                    ))}
                  </address>
                </li>
                <li>
                  <Phone className="contact-row-icon" strokeWidth={1.6} aria-hidden="true" />
                  <a href={c.details.phoneHref} className="quietlink">
                    <span className="sr-only">Call </span>
                    {c.details.phone}
                  </a>
                </li>
                {c.details.email ? (
                  <li>
                    <Mail className="contact-row-icon" strokeWidth={1.6} aria-hidden="true" />
                    <a href={`mailto:${c.details.email}`} className="quietlink">
                      {c.details.email}
                    </a>
                  </li>
                ) : null}
                <li>
                  <Globe className="contact-row-icon" strokeWidth={1.6} aria-hidden="true" />
                  <a href={c.details.facebook.href} className="quietlink" target="_blank" rel="noopener noreferrer">
                    {c.details.facebook.label}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </li>
              </ul>
              <figure className="contact-photo">
                <img src={c.details.photo} alt={c.details.photoAlt} width={1360} height={1020} loading="lazy" />
              </figure>
            </aside>
          </div>
        </div>
      </section>
    </div>
  );
}
