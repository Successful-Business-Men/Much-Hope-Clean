import { routes, site } from "@/site/config";

/**
 * About Us words and photo slots, from the Much Hope Website Copy Deck
 * ("About Us"). [BRACKETS] mark facts the team still has to supply.
 * Photos come only from Elia's enhanced set in /public/site/photos, each used
 * once on the whole site. An empty path shows a grey panel.
 */
export const about = {
  hero: {
    title: "About Much Hope",
    lead: "Neighbors helping neighbors in San Jose, with warmth, food, and friendship.",
    image: "/site/photos/thanksgiving-volunteers.webp",
    video: "/site/video/hero-butterfly.mp4",
  },
  mission: {
    heading: "Why We Do It",
    paragraphs: [
      "Every winter, people sleep outside in the rain and cold around San Jose. Staying warm and dry can be the difference between life and death.",
      "So we show up with tarps, sleeping bags, hot meals, and time to talk. When someone welcomes it, we pray together.",
      "Our small team buys supplies with its own money. Every volunteer and every gift helps us reach more people.",
    ],
    image: "/site/photos/poinsettias.webp",
  },
  programs: {
    heading: "Our Programs",
    lead: "What our volunteers do through the year.",
    items: [
      {
        name: "Winter Warmth",
        title: "St. James Park, downtown San Jose",
        description: "Tarps, sleeping bags, coats, beanies, and socks for cold nights outside.",
        image: "/site/photos/coats-table.webp",
      },
      {
        name: "Hot Meals",
        title: "Shelters in Sunnyvale, Palo Alto, and San Jose",
        description: "Volunteers cook dinner and serve it together, with time to sit and talk.",
        image: "/site/photos/potato-trays.webp",
      },
      {
        name: "Back to School",
        title: "For kids living in shelters",
        description: "Backpacks filled with school supplies. In 2019, 300 kids got a new one.",
        image: "/site/photos/school-supplies.webp",
      },
      {
        name: "Thanksgiving and Christmas",
        title: "At local shelters",
        description: "Hygiene kits, a special dinner, carols by candlelight, and gifts for kids.",
        image: "/site/photos/gift-bags.webp",
      },
      {
        name: "Mother's Day",
        title: "For moms at the shelter",
        description: "A BBQ, crafts, games, singing, and a time to honor hardworking moms.",
        image: "/site/photos/park-condiments-table.webp",
      },
      {
        name: "Disaster Relief",
        title: "Santa Rosa, Oroville, and Paradise",
        description: "Meals and supplies for families who lost their homes in the 2017 and 2018 wildfires.",
        image: "/site/photos/paper-towels.webp",
      },
    ],
  },
  story: {
    heading: "Our Story",
    lead: "Ten years of showing up.",
    items: [
      {
        year: "2016",
        image: "/site/photos/supply-hall.webp",
        title: "Tarps for the Rain",
        body: "A drive for tarps and sleeping bags for people sleeping outside in San Jose.",
      },
      {
        year: "2017",
        image: "/site/photos/vegetable-trays.webp",
        title: "Meals After the Fires",
        body: "Thanksgiving dinner for 300 people who lost their homes in Santa Rosa.",
      },
      {
        year: "2018",
        image: "/site/photos/serving-line.webp",
        title: "A Shelter to Serve",
        body: "Regular dinners and celebrations begin at the Sunnyvale Homeless Shelter.",
      },
      {
        year: "2019",
        image: "/site/photos/detergent-trunk.webp",
        title: "Backpacks and Relief",
        body: "300 backpacks for kids, and supplies driven to Camp Fire families.",
      },
      {
        year: "Today",
        image: "/site/photos/christmas-keyboard.webp",
        title: "Holidays at the Shelter",
        body: "Thanksgiving at Casitas Shelter and a three-day Christmas Outreach.",
      },
    ],
  },
  // Hidden on the page until the photo, title and bio are all filled in.
  organizer: {
    heading: "Meet Our Organizer",
    name: "Sujana Panthulu",
    title: "[TITLE, e.g. Founder and Coordinator]",
    bio: "[2 to 3 sentences from Sujana: how she started Much Hope, why she keeps doing it, and what she wants volunteers to know.]",
    image: "",
    imageAlt: "Sujana Panthulu",
    cta: { label: "Get in Touch", href: routes.contact },
  },
  stories: {
    heading: "In Their Words",
    intro: "Stories from the volunteers, students, and neighbors who make Much Hope what it is.",
    regionLabel: "Volunteer Testimonials",
    empty: "Stories are on the way. Be the first to share yours.",
    cta: { label: "Share Your Much Hope Story", href: routes.contact },
    // Replace with real quotes, each with written permission. Leave the list
    // empty to show the "Stories are on the way" message instead.
    items: [
      { quote: "[REAL VOLUNTEER QUOTE]", by: "[NAME] · Volunteer · [EVENT, YEAR]" },
      { quote: "[REAL STUDENT OR SCHOOL GROUP QUOTE]", by: "[NAME] · Student volunteer · [EVENT, YEAR]" },
      { quote: "[REAL PARTNER QUOTE]", by: "[NAME] · Partner · [EVENT, YEAR]" },
    ],
  },
  parent: {
    heading: "Part of the Altos Christian Foundation",
    body: "Much Hope is a ministry of the Altos Christian Foundation in Los Altos, California.",
    link: { label: "Learn About the Altos Christian Foundation", href: site.parentUrl },
    image: "/site/photos/park-table-volunteers.webp",
  },
};
