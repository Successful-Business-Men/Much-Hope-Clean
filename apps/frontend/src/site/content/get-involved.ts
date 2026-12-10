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
    // Two jump links at most (Elia 12/1): volunteering and donating.
    jumps: [
      { label: "Volunteer", href: "#volunteer" },
      { label: "Donate", href: "#give" },
    ],
    image: "",
    video: "/site/video/hero-sunset.mp4",
  },

  volunteer: {
    heading: "Volunteer at an Outreach",
    rolesHeading: "Ways to Volunteer",
    roles: [
      {
        image: "/site/photos/kitchen-turkey-carving.webp",
        title: "Hands-On Outreach",
        body: "Cook and serve meals, hand out supplies, and talk with guests.",
      },
      {
        image: "/site/photos/meal-boxes-spaghetti.webp",
        title: "Make and Pack",
        body: "Bake, make scarves, and pack meals and care kits.",
      },
      {
        image: "/site/photos/coat-rack-shopping.webp",
        title: "Run a Drive or Shop",
        body: "Collect coats at school or church, or wrap a child's gift.",
      },
      {
        image: "/site/photos/wall-painting-group.webp",
        title: "Groups and Schools",
        body: "Bring your church, school, or company for a day of service.",
        link: { label: "Plan a Group Day", href: routes.contact },
      },
    ],
  },

  supplies: {
    heading: "Bring Supplies",
    lead: "Bring any of these to an outreach. A volunteer will take them from you.",
    // One sentence that says where and when, linking to the dates.
    where: { text: "Dates and places are on the", link: { label: "Events page", href: routes.events } },
    needed: ["Blankets", "Tarps", "Coats", "Beanies", "New Socks", "Toiletries"],
    cta: { label: "Tell Us What You Are Bringing", href: routes.logDonation },
  },

  give: {
    heading: "Donate",
    lead: "Thank you. Our volunteers buy supplies with their own money, so every gift reaches more neighbors.",
    card: {
      title: "By Card",
      body: "Donate safely through the Altos Christian Foundation website.",
      cta: { label: "Donate Online", href: site.giveUrl },
    },
    check: {
      title: "By Check",
      body: "Make it out to Much Hope and mail it to:",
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
