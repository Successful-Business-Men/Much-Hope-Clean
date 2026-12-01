"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { CircleUserRound } from "lucide-react";
import { nav, routes, site } from "@/site/config";

/**
 * The floating pill header bar.
 *
 * Built for older visitors: every link is a plain word at 18px with a 48px
 * target, the links stay visible from tablet width up (a second row on
 * tablets, one row on desktops), and the phone menu button says "Menu"
 * instead of showing an icon alone. Phones turned sideways (short screens)
 * get the Menu button too, so the header stays one slim row.
 */
type Account = { label: string; href: string };

// Empty on deployments without Clerk keys (see next.config.js): accounts are
// switched off there, so Sign In goes to the demo sign-in instead.
const accountsEnabled = Boolean(process.env.NEXT_PUBLIC_ACCOUNTS_ENABLED);

export default function SiteHeader() {
  const { isLoaded, isSignedIn, sessionClaims } = useAuth();
  const role = sessionClaims?.metadata?.role as string | undefined;
  const isAdmin = role === "admin" || role === "mainadmin";
  // Without real accounts, Sign In opens the demo sign-in and sample dashboard.
  const account: Account | null = !accountsEnabled
    ? { label: "Sign In", href: "/demo" }
    : isLoaded && isSignedIn
      ? { label: "My Account", href: isAdmin ? routes.admin : routes.profile }
      : { label: "Log In", href: routes.login };
  return <HeaderBar account={account} />;
}

function HeaderBar({ account }: { account: Account | null }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // Close the phone menu when the page changes or Escape is pressed.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname === href);

  // In the phone menu, a link to a section of a page (Donate) is never "current".
  const isCurrent = (href: string) => !href.includes("#") && isActive(href);
  const linkClass = (href: string) =>
    [
      "inline-flex min-h-11 items-center whitespace-nowrap px-2 font-medium text-[length:var(--fs-small)] transition-colors",
      isActive(href) ? "text-plum-900" : "text-ink-soft hover:text-plum-800",
    ].join(" ");

  return (
    <header className="site-header fixed inset-x-0 top-0 z-50">
      <div className="site-header-wrap pt-3">
        <div className="flex flex-wrap items-center justify-between gap-x-3 rounded-2xl border border-cream-300 bg-cream-50 px-3 py-2.5 shadow-lift sm:px-4 sm:py-3">
          <Link
            href={routes.home}
            className="site-logo ml-2 flex shrink-0 items-center rounded-xl sm:ml-5"
            aria-label={`${site.name}, home`}
          >
            <Image
              src={site.logo.color}
              alt=""
              width={site.logo.width}
              height={site.logo.height}
              priority
              className={`${site.logo.className} w-auto`}
            />
          </Link>

          <nav
            aria-label="Primary"
            className="order-3 mt-1 hidden w-full border-t border-cream-300 pt-1 md:block min-[1100px]:order-none min-[1100px]:mt-0 min-[1100px]:w-auto min-[1100px]:flex-1 min-[1100px]:border-t-0 min-[1100px]:pt-0 [@media(max-height:500px)]:hidden!"
          >
            <ul className="flex items-center justify-evenly">
              {nav.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    aria-current={isActive(item.href) ? "page" : undefined}
                    className={linkClass(item.href)}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex items-center gap-2">
            <Link href={routes.events} className="p-btn p-btn-primary hidden min-[480px]:inline-flex">
              Volunteer with Us
            </Link>
            {account ? (
              <Link
                href={account.href}
                aria-label={account.label}
                title={account.label}
                className="site-account hidden sm:block"
              >
                <Image src="/site/photos/poinsettias.webp" alt="" width={112} height={112} />
              </Link>
            ) : null}
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls="site-mobile-nav"
              className="p-btn p-btn-outline md:hidden [@media(max-height:500px)]:inline-flex!"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                {open ? (
                  <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                ) : (
                  <path
                    d="M3.5 7h17M3.5 12h17M3.5 17h17"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                )}
              </svg>
              {open ? "Close" : "Menu"}
            </button>
          </div>
        </div>

        {open ? (
          // Dims the page behind the open menu, so nothing peeks out under
          // the panel. Tapping it closes the menu.
          <div
            aria-hidden="true"
            onClick={() => setOpen(false)}
            className="fixed inset-0 -z-10 bg-plum-950/35 backdrop-blur-[2px] md:hidden [@media(max-height:500px)]:block!"
          />
        ) : null}
        {open ? (
          <nav
            id="site-mobile-nav"
            aria-label="Menu"
            className="mt-2 max-h-[calc(100vh-7rem)] overflow-y-auto rounded-[28px] border border-cream-300 bg-cream-50 p-4 shadow-lift md:hidden [@media(max-height:500px)]:block!"
          >
            <ul>
              {[...nav, { label: "Donate", href: routes.give }].map((item) => (
                <li key={item.label} className="border-b border-cream-300 last:border-b-0">
                  <Link
                    href={item.href}
                    aria-current={isCurrent(item.href) ? "page" : undefined}
                    className={`flex min-h-14 items-center justify-between rounded-xl px-3 text-[length:var(--fs-lead)] font-semibold text-plum-900 ${
                      isCurrent(item.href) ? "bg-plum-100" : ""
                    }`}
                  >
                    {/* The page you are on gets one marker only: the soft wash. */}
                    <span>{item.label}</span>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <path
                        d="M9 6l6 6-6 6"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </Link>
                </li>
              ))}
            </ul>
            {/* The two actions, side by side: signing in, and the main action
                the desktop header always shows. */}
            <div className={`mt-3 grid gap-2 ${account ? "grid-cols-2" : ""}`}>
              {account ? (
                <Link href={account.href} className="p-btn p-btn-outline w-full whitespace-nowrap">
                  <CircleUserRound className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
                  {account.label}
                </Link>
              ) : null}
              {/* Short label so both buttons stay one slim line on phones. */}
              <Link href={routes.events} className="p-btn p-btn-primary w-full whitespace-nowrap">
                Volunteer
              </Link>
            </div>
          </nav>
        ) : null}
      </div>
    </header>
  );
}
