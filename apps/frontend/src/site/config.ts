/**
 * Site-wide facts and navigation for the public Much Hope site.
 *
 * Copy comes from the Much Hope Website Copy Deck. Anything in [BRACKETS] is a
 * placeholder the team still has to confirm. Never ship a bracket to
 * production.
 */
export const site = {
  name: "Much Hope",
  tagline: "Serving local communities in need.",
  blurb:
    "A volunteer ministry of the Altos Christian Foundation, bringing food, clothing, and care to people experiencing homelessness in San Jose.",
  parent: "Altos Christian Foundation",
  email: "sujana@much-hope.org",
  // Shown as typed; `phoneHref` is the tap-to-call link.
  phone: "971-533-5744",
  phoneHref: "tel:+19715335744",
  locality: "Los Altos, CA",
  mailingAddress: ["Much Hope", "625 Magdalena Avenue", "Los Altos, CA 94024"],
  facebookUrl: "https://www.facebook.com/MuchHopeSanJose/",
  facebookName: "MUCH Hope",
  serviceArea: "San Jose and Los Altos, California",
  parentUrl: "https://altosfoundation.org/ministries/much-hope/",
  giveUrl: "https://altosfoundation.org/ministries/much-hope/",
  logo: { color: "/color-logo-tight.png", white: "/white-logo-tight.png", width: 155, height: 88, className: "h-11" },
};

export type NavItem = { label: string; href: string };

/*
 * The donation log form still lives on last year's /Donate page. Admins still
 * create and edit events on last year's /Events/Upcoming page.
 */
export const routes = {
  home: "/",
  events: "/events",
  about: "/about",
  getInvolved: "/get-involved",
  contact: "/contact",
  give: "/get-involved#give",
  logDonation: "/Donate",
  signup: "/auth/signup",
  login: "/auth/login",
  profile: "/Profile",
  admin: "/admin",
};

// No "Home" item: the Much Hope logo goes home.
export const nav: NavItem[] = [
  { label: "Events", href: routes.events },
  { label: "About Us", href: routes.about },
  { label: "Get Involved", href: routes.getInvolved },
  { label: "Contact", href: routes.contact },
];
