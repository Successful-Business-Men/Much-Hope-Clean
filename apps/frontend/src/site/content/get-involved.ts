import { routes, site } from "@/site/config";

/**
 * Get Involved words. One section per way to help, each said once:
 * volunteer, bring supplies, give money. The four sign-up steps live on Home
 * only, so this page does not repeat them.
 *
 * Facts come from the Much Hope Website Copy Deck and Much Hope's own posts.
 * [BRACKETS] mark facts the team still has to supply; the page hides any line
 * that still holds one. Photos come only from Elia's enhanced set, each used
 * once on the site; an empty path shows a grey block.
 */
export const getInvolved = {
  hero: {
    title: "Get Involved",
    lead: "Every hour, blanket, and gift reaches a neighbor in need.",
    // Jump links to the three sections below.
    jumps: [
      { label: "Volunteer", href: "#volunteer" },
      { label: "Bring Supplies", href: "#supplies" },
      { label: "Donate", href: "#give" },
    ],
    image: "",
    video: "/site/video/hero-sunset.mp4",
  },

  volunteer: {
    heading: "Volunteer at an Outreach",
    lead: "No experience needed. Pick a shift on the Events page, and we will show you what to do.",
    cta: { label: "See Upcoming Events", href: routes.events },
    rolesHeading: "Ways to Volunteer",
    roles: [
      {
        image: "/site/photos/kitchen-chopping.webp",
        title: "Hands-On Outreach",
        body: "Cook and serve hot meals, hand out supplies, and sit and talk with the people we meet.",
      },
      {
        image: "/site/photos/packing-team-smiles.webp",
        title: "Make and Pack",
        body: "Bake treats, make scarves, and pack meals and hygiene kits.",
      },
      {
        image: "/site/photos/gift-wrapping.webp",
        title: "Run a Drive or Shop",
        body: "Run a coat drive at your school or church, or buy and wrap a child's Christmas gift.",
      },
      {
        image: "/site/photos/shelter-painting.webp",
        title: "Groups and Schools",
        body: "Churches, schools, and companies have painted a shelter and filled backpacks with us. We would love to welcome yours.",
        link: { label: "Plan a Group Day", href: routes.contact },
      },
    ],
  },

  supplies: {
    heading: "Bring Supplies",
    lead: "Bring any of these to an outreach, and a volunteer will gladly take them from you.",
    // One sentence that says where and when, linking to the dates.
    where: { text: "Dates and places are on the", link: { label: "Events page", href: routes.events } },
    needed: ["Blankets", "Tarps", "Coats", "Beanies", "New Socks", "Toiletries"],
    cta: { label: "Tell Us What You Are Bringing", href: routes.logDonation },
  },

  give: {
    heading: "Donate",
    lead: "Thank you for thinking of us. Our volunteers buy supplies with their own money, so every gift brings food, clothing, and hygiene supplies to more neighbors.",
    card: {
      title: "By Card",
      body: "Donate safely through the Altos Christian Foundation website.",
      cta: { label: "Donate Online", href: site.giveUrl },
    },
    check: {
      title: "By Check",
      body: "Please make it out to Much Hope and mail it to:",
      address: ["Much Hope", "625 Magdalena Avenue", "Los Altos, CA 94024"],
    },
    // Left empty until the team confirms whether gifts are tax deductible.
    taxNote: "",
  },

  questions: {
    title: "Have a Question? We Are Happy to Help",
    cta: { label: "Send Us a Note", href: routes.contact },
  },
};
