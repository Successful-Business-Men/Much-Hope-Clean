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
    lead: "Much Hope volunteers bring tarps, hot meals, and friendship to neighbors living on the streets and in shelters around San Jose.",
    ctaPrimary: { label: "Find an Event", href: routes.events },
    ctaSecondary: { label: "Donate", href: routes.give },
    image: "/site/photos/kitchen-team.webp",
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
        body: "Tarps, sleeping bags, coats, and socks for nights outside.",
        image: "/site/photos/supply-hall.webp",
      },
      {
        title: "Share a Hot Meal",
        body: "Volunteers cook dinner and serve it at shelters in Sunnyvale, Palo Alto, and San Jose.",
        image: "/site/photos/serving-line.webp",
      },
      {
        title: "Show Up All Year",
        body: "Back to school, Mother's Day, Thanksgiving, and Christmas, so our neighbors see familiar faces.",
        image: "/site/photos/shelter-village-group.webp",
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
        "/site/photos/volunteer-pies.webp",
        "/site/photos/kitchen-pair-tray.webp",
        "/site/photos/kitchen-cooking.webp",
        "/site/photos/vegetable-trays.webp",
      ][i],
    })),
  },
  waysToHelp: {
    heading: "Ways to Help",
    items: [
      {
        title: "Volunteer",
        body: "Cook, pack, serve, or sing. Everyone is welcome, so pick a shift that fits your week.",
        cta: { label: "Find an Event", href: routes.events },
        image: "/site/photos/sandwich-making.webp",
      },
      {
        title: "Donate Supplies",
        body: "Bring blankets, coats, socks, or toiletries to any outreach.",
        cta: { label: "Tell Us What You Are Bringing", href: routes.logDonation },
        image: "/site/photos/detergent-trunk.webp",
      },
      {
        title: "Donate",
        body: "Donate online or by check. Every gift, big or small, helps us reach more neighbors.",
        cta: { label: "See Ways to Donate", href: routes.give },
        image: "/site/photos/shelter-delivery-cart.webp",
      },
    ],
  },
  /* Hanging polaroid gallery. Hidden while it has no slides. */
  moments: {
    heading: "Moments Together",
    lead: "Snapshots of the people who make Much Hope happen.",
    // Each photo appears once on the whole site; these are used only here.
    slides: [
      {
        image: "/site/photos/beach-worship.webp",
        title: "Songs by the Sea",
        caption: "Friends sing and play guitar together on the beach.",
        alt: "Friends singing with a guitar on the beach",
      },
      {
        image: "/site/photos/table-laughter.webp",
        title: "Good Company",
        caption: "Friends share stories and laughs around the table.",
        alt: "Friends laughing together around a table",
      },
      {
        image: "/site/photos/choir-orchestra.webp",
        title: "Making Music",
        caption: "A choir and orchestra fill the room with music.",
        alt: "A choir and small orchestra performing on stage",
      },
      {
        image: "/site/photos/banquet-hall.webp",
        title: "Gathering Together",
        caption: "A full hall of friends gathered at round tables.",
        alt: "A full hall of people seated at round tables",
      },
      {
        image: "/site/photos/church-worship.webp",
        title: "Worship Together",
        caption: "A packed church stands together to sing.",
        alt: "A church congregation standing to sing",
      },
    ] as { image: string; title: string; caption: string; alt: string }[],
  },
  meet: {
    heading: "How It Started",
    body: "Every winter, our founder saw that the biggest need on San Jose's streets was not food. It was tarps and sleeping bags. Friends chipped in, and in one winter we gave out about 500 tarps. Today we also cook dinners, fill backpacks, and celebrate holidays at local shelters.",
    image: "/site/photos/thanksgiving-serving.webp",
    imageAlt: "Three volunteers smiling as they serve a Thanksgiving meal",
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
        answer: "No special skills are needed. Volunteers cook, pack, sort, serve, sing, and simply talk with people.",
      },
      {
        question: "Can Kids and Teens Help?",
        answer:
          "Yes. Teens and youth groups have cooked dinners, baked, and packed hygiene kits with us. [AGE RULE: Does someone under 18 need a parent with them?]",
      },
      {
        question: "Can My Church, School, or Company Come as a Group?",
        answer:
          "Yes. Church groups have cooked dinners and painted a shelter. A local company filled backpacks for kids. Use the Contact page to plan a group day.",
      },
      {
        question: "Where and When Do You Serve?",
        answer:
          "At local shelters and in St. James Park in downtown San Jose. We serve all year, with special outreaches at Thanksgiving, Christmas, Mother's Day, and back to school. The Events page lists the next dates.",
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
        question: "Where Does My Gift Go?",
        answer:
          "Our small team buys supplies with its own money. Your gift helps buy food, clothing, and hygiene supplies, so we can reach more people.",
      },
      {
        question: "Is Much Hope a Church Group?",
        answer:
          "Much Hope is a Christian ministry of the Altos Christian Foundation. We pray with people only when they welcome it.",
      },
      {
        question: "How Do I Reach You?",
        answer: "Send us a note on the Contact page, or message us on Facebook at MUCH Hope.",
      },
    ],
  },
};

export type HomeContent = typeof home;
