import Link from "next/link";
import Image from "next/image";
import { site } from "@/site/config";
import { known } from "@/site/placeholder";
import { RidgelineDither } from "@/components/ui/ridgeline-dither";

/**
 * The footer panel: a white
 * rounded panel that matches the header. Kept to what is useful at the end of
 * a page: who we are, how to reach us, and where to follow us. The header
 * already carries the page links, so they are not repeated here.
 */
export default function SiteFooter() {
  const year = new Date().getFullYear();
  const email = known(site.email);

  return (
    <footer className="site-footer">
      <div className="container-page">
        <div className="site-footer-panel">
          <div className="relative z-[1] grid gap-10 lg:grid-cols-[1.2fr_2fr]">
            <div>
              <Link href="/" aria-label={`${site.name}, home`} className="inline-block rounded-xl">
                <Image
                  src={site.logo.color}
                  alt=""
                  width={site.logo.width}
                  height={site.logo.height}
                  className={`${site.logo.className} w-auto`}
                />
              </Link>
              <p className="mt-3 text-[length:var(--fs-small)] leading-snug text-ink-soft">{site.tagline}</p>
            </div>

            <div className="grid gap-8 sm:grid-cols-2">
              <div>
                <h2 className="font-body text-[length:var(--fs-small)] font-semibold text-deep-gold">Contact</h2>
                <ul className="mt-3 space-y-1 text-[length:var(--fs-small)]">
                  <li className="flex min-h-11 items-center">
                    <a href={site.phoneHref}>
                      <span className="sr-only">Call </span>
                      {site.phone}
                    </a>
                  </li>
                  {email ? (
                    <li className="flex min-h-11 items-center break-words">
                      <a href={`mailto:${email}`}>{email}</a>
                    </li>
                  ) : null}
                  <li>
                    <address className="not-italic leading-relaxed">
                      {site.mailingAddress.map((line) => (
                        <span key={line} className="block">
                          {line}
                        </span>
                      ))}
                    </address>
                  </li>
                </ul>
              </div>

              <div>
                <h2 className="font-body text-[length:var(--fs-small)] font-semibold text-deep-gold">Follow</h2>
                <ul className="mt-3 space-y-1 text-[length:var(--fs-small)]">
                  <li>
                    <a
                      href={site.facebookUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center"
                    >
                      Facebook
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* A purple range printed in dither along the foot of the panel,
              with the copyright line centered in gold on its darkest part. */}
          <div className="site-footer-foot">
            <RidgelineDither className="site-footer-range" />
            <p className="site-footer-copy">
              © {year} {site.parent}. All rights reserved.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
