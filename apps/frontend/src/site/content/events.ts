import { site } from "@/site/config";
import { known } from "@/site/placeholder";

/**
 * Events page words, from the Much Hope Website Copy Deck ("Events").
 * [BRACKETS] mark facts the team still has to supply.
 */
export const events = {
  hero: {
    title: "Upcoming Events",
    lead: "Pick an outreach, choose a shift, and come serve with us. First\u2011timers are welcome.",
    image: "",
    video: "/site/video/hero-purple-flowers.mp4",
  },
  tabs: { upcoming: "Upcoming", past: "Past Events" },
  views: { cards: "Show List", calendar: "Show Calendar" },
  past: {
    heading: "Past Events",
    lead: "A look back at what our volunteers made possible.",
  },
  card: {
    signUp: "Sign Up",
    more: "More Details",
    less: "Show Less",
    about: "About This Event",
    whenWhere: "When and Where",
    ways: "Ways to Help",
    contact: "Contact",
    // Until a public email is confirmed, point to the Contact page instead.
    contactLine: known(site.email)
      ? `Questions? Email ${site.email}.`
      : "Questions? Send us a note on the Contact page.",
    chooseShift: "Choose a Shift",
    gallery: "Photo Gallery",
    // The tag at the top of a card with no list of ways to help.
    upcoming: "Upcoming",
    past: "Past Event",
  },
  calendar: {
    previous: "Previous Month",
    today: "Today",
    next: "Next Month",
    emptyMonth: "Nothing scheduled this month. Check the next month or follow us on Facebook.",
    timeTbd: "Time to be announced",
    details: "See Full Details",
  },
  shift: {
    title: "Choose Your Shift",
    confirm: "Confirm My Shift",
    saving: "Saving...",
    cancel: "Cancel",
    close: "Close",
    success: "You're signed up!",
    seeYou: "See you on",
    failed: "We could not save your shift. Please try again.",
    accountsOff: "Volunteer sign-up is switched off on this preview site, because it is not connected to accounts.",
  },
  states: {
    emptyUpcoming: "We are planning our next outreach. Follow us on Facebook to hear first.",
    emptyPast: "No past events to show yet.",
    loading: "Loading events...",
    error: "We could not load events right now. Please refresh the page.",
  },
};
