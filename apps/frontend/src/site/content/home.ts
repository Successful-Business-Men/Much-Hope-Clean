import { routes } from "@/site/config";
import { volunteerSteps } from "@/site/content/steps";

/**
 * Home page words and photo slots, from the Much Hope Website Copy Deck
 * (Home, sections 1 to 4 and 7), trimmed to one heading and one or two short
 * sentences per block so the page stays easy to read.
 *
 * Photos: only Elia's enhanced Much Hope photos (public/site/photos), each
 * used once on the whole site. A path set to "" shows a plain grey panel
 * until a photo is chosen for it.
 */
export const home = {
  hero: {
    title: "Warm, Fed, and Seen.",
    lead: "Hot meals, warm gear, and friendship for neighbors in San Jose.",
    ctaPrimary: { label: "Find an Event", href: routes.events },
    ctaSecondary: { label: "Donate", href: routes.give },
    image: "/site/photos/kitchen-crew-smiles.webp",
    video: "",
  },
  nextEvent: {
    label: "Coming Up",
    cta: "Sign Up",
    more: "Find an Event",
    doHeading: "Ways to Take Part",
    pending: "Time and place coming soon",
    fallbackImage: "",
    empty: "No events on the calendar right now. Check back soon, or follow us on Facebook for the next date.",
    loading: "Loading events...",
    // Above the countdown. The second is used while the start time is not set.
    startsIn: "Starts in",
    firstDayIn: "Counting down to the first day",
  },
  whatWeDo: {
    heading: "What We Do",
    items: [
      {
        title: "Keep People Warm and Dry",
        body: "Tarps, sleeping bags, coats, and socks.",
        image: "/site/photos/sleeping-bags-park.webp",
      },
      {
        title: "Share a Hot Meal",
        body: "Hot dinners at shelters in Sunnyvale, Palo Alto, and San Jose.",
        image: "/site/photos/serving-line.webp",
      },
      {
        title: "Show Up All Year",
        body: "Back to school, Mother's Day, Thanksgiving, and Christmas.",
        image: "/site/photos/shelter-garden-planting.webp",
      },
    ],
  },
  howItWorks: {
    heading: "How Volunteering Works",
    // The same four steps as Get Involved (site/content/steps.ts), each with
    // its own photo here.
    items: volunteerSteps.map((step, i) => ({
      ...step,
      image: [
        "/site/photos/volunteers-backpacks-cheer.webp",
        "/site/photos/hygiene-kit-sorting.webp",
        "/site/photos/buffet-serving-line.webp",
        "/site/photos/vegetable-trays.webp",
      ][i],
    })),
  },
  waysToHelp: {
    heading: "Ways to Help",
    items: [
      {
        title: "Volunteer",
        body: "Cook, pack, serve, or sing. Everyone is welcome.",
        cta: { label: "Find an Event", href: routes.events },
        image: "/site/photos/sandwich-making.webp",
      },
      {
        title: "Donate Supplies",
        body: "Blankets, coats, socks, or toiletries.",
        cta: { label: "Tell Us What You Are Bringing", href: routes.logDonation },
        image: "/site/photos/detergent-trunk.webp",
      },
      {
        title: "Donate",
        body: "Online or by check. Every gift helps.",
        cta: { label: "See Ways to Donate", href: routes.give },
        image: "/site/photos/shelter-delivery-cart.webp",
      },
    ],
  },
  /* Hanging polaroid gallery. Hidden while it has no slides. */
  moments: {
    heading: "Moments Together",
    lead: "",
    // Each photo appears once on the whole site; these are used only here.
    slides: [
      {
        image: "/site/photos/blanket-volunteers.webp",
        title: "Warm Blankets",
        caption: "Volunteers ready a table full of soft new blankets.",
        alt: "Smiling volunteers beside boxes of folded fleece blankets",
      },
      {
        image: "/site/photos/donation-center-selfie.webp",
        title: "Sorting Donations",
        caption: "Friends take a quick break at the donation center.",
        alt: "Four volunteers smiling together in a donation center",
      },
      {
        image: "/site/photos/hygiene-table-setup.webp",
        title: "Setting Up",
        caption: "Lotion, soap, and toothpaste laid out for care kits.",
        alt: "A long table covered with lotion, toothpaste, and soap",
      },
      {
        image: "/site/photos/park-volunteer-group.webp",
        title: "Ready to Serve",
        caption: "Our volunteers gather in the park before an outreach.",
        alt: "A large group of volunteers standing together on the grass",
      },
      {
        image: "/site/photos/pan-dulce-trays.webp",
        title: "Something Sweet",
        caption: "Trays of fresh pan dulce to share with our neighbors.",
        alt: "Two trays filled with colorful Mexican sweet bread",
      },
      {
        image: "/site/photos/toothpaste-table.webp",
        title: "Care Kits",
        caption: "A table of toothpaste and toothbrushes ready to hand out.",
        alt: "A volunteer standing beside a table of toothpaste and toothbrushes",
      },
      {
        image: "/site/photos/warehouse-donations.webp",
        title: "Picking Up Supplies",
        caption: "Boxes of donated goods loaded and ready to go.",
        alt: "A volunteer standing beside stacked boxes outside a warehouse",
      },
    ] as { image: string; title: string; caption: string; alt: string }[],
  },
  meet: {
    heading: "How It Started",
    body: "Much Hope began when our founder saw hungry, cold, and lonely people living on the streets of San Jose and felt a calling to serve. She started with her son and husband, and soon friends and many others joined in. What began as a small family effort has grown into a community of caring volunteers. Today, we provide meals, tarps, tents, sleeping bags, toiletries, and clothing to those living in encampments. We also partner with shelters and serve students, families, and other low-income communities through meals, filled backpacks, and holiday celebrations, helping children stay in school and families feel supported and cared for.",
    image: "/site/photos/park-early-outreach.webp",
    imageAlt: "Volunteers handing out clothing and supplies in a San Jose park",
    belief: '"Staying dry and warm is the deciding factor between life and death."',
    cta: { label: "About Much Hope", href: routes.about },
  },
  faq: {
    heading: "Questions People Ask",
    // Answers use only facts from Much Hope's own posts and site. [BRACKETS]
    // mark what the team still has to confirm.
    items: [
      {
        question: "Who Does Much Hope Help?",
        answer:
          "People living outside in San Jose, and families, moms, and kids at local shelters. After big wildfires, we have also helped families who lost their homes.",
      },
      {
        question: "Do I Need Any Experience?",
        answer: "No. We will show you what to do on the day.",
      },
      {
        question: "Can Kids and Teens Help?",
        answer:
          "Yes. Teens and youth groups have cooked dinners, baked, and packed hygiene kits with us. [AGE RULE: Does someone under 18 need a parent with them?]",
      },
      {
        question: "Can My Church, School, or Company Come as a Group?",
        answer:
          "Yes. Use the Contact page to plan a group day.",
      },
      {
        question: "Where and When Do You Serve?",
        answer:
          "At local shelters and in St. James Park in downtown San Jose, all year round. The Events page lists the next dates.",
      },
      {
        question: "What Items Are Most Needed?",
        answer:
          "Blankets, tarps, coats, beanies, new socks, and toiletries. Bring them to any outreach and hand them to a volunteer.",
      },
      {
        question: "Can I Donate Food?",
        answer:
          "Yes. Food donations and home-cooked dishes help at our shelter dinners and holiday meals. [HOW TO ARRANGE A FOOD DONATION, AND ANY FOOD SAFETY RULES]",
      },
      {
        question: "How Do I Donate?",
        answer:
          "Donate by card on the Altos Christian Foundation website, or mail a check made out to Much Hope to 625 Magdalena Avenue, Los Altos, CA 94024.",
      },
      {
        question: "Is Much Hope a Church Group?",
        answer:
          "Much Hope is a Christian ministry of the Altos Christian Foundation. We pray with people only when they welcome it.",
      },
    ],
  },
};

export type HomeContent = typeof home;
