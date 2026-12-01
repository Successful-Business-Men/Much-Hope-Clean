import Link from "next/link";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import { InputModality } from "@/components/site/InputModality";
import { PageHero, PageNoScript } from "@/components/site/PageUI";
import { Reveal } from "@/components/site/motion/Reveal";
import { routes } from "@/site/config";
import "@/styles/site.css";
import "@/styles/pages.css";

/**
 * 404, in the same shell as the public pages: the floating header, the purple
 * hero band, one card with the ways forward, and the footer.
 */
export default function NotFound() {
  return (
    <div className="mh flex min-h-screen flex-col">
      <InputModality />
      <Reveal />
      <SiteHeader />
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        <div className="mh-inner">
          <PageNoScript />
          <PageHero
            title="Page Not Found"
            intro="The page you are looking for has moved or does not exist."
            className="phero-tight"
          />
        </div>
        <section className="p-notfound" aria-labelledby="p-notfound-title">
          <div className="p-wrap">
            <div className="p-notfound-card">
              <h2 id="p-notfound-title">Where to Next?</h2>
              <p>Most people are looking for an outreach to join or a way to give.</p>
              <div className="p-notfound-actions">
                <Link className="p-btn p-btn-primary" href={routes.home}>
                  Go Home
                </Link>
                <Link className="p-btn p-btn-outline" href={routes.events}>
                  Find an Event
                </Link>
                <Link className="p-btn p-btn-outline" href={routes.contact}>
                  Contact Us
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
