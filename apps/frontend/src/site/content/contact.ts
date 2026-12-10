import { site } from "@/site/config";
import { known, withoutPlaceholders } from "@/site/placeholder";

/**
 * Contact page words, from the Much Hope Website Copy Deck ("Contact page").
 * [BRACKETS] mark facts the team still has to supply.
 */
export const contact = {
  hero: {
    title: "Get in Touch",
    // The reply time is still to be confirmed; until then the sentence ends at "reply".
    lead: withoutPlaceholders(
      "Questions about an event, a group visit, or a donation? Send us a note and our team will reply [TIMEFRAME, e.g. within a few days].",
    ),
    image: "/site/photos/turkey-carving.webp",
    video: "/site/video/hero-bee.mp4",
  },
  details: {
    heading: "Contact Details",
    email: known(site.email),
    phone: site.phone,
    phoneHref: site.phoneHref,
    address: site.mailingAddress,
    facebook: { label: "Much Hope on Facebook", href: site.facebookUrl },
    // Elia: show the church so people know what the place looks like.
    photo: "/site/photos/church-exterior.webp",
    photoAlt: "The church at this address: a tall peaked roof with a white cross on a stone front",
  },
  form: {
    heading: "Send Us a Message",
    fields: {
      name: "Name",
      email: "Email",
      subject: "Subject",
      message: "Message",
    },
    subjects: ["Volunteering", "Group or School Visit", "Donations", "Something Else"],
    messagePlaceholder: "Write your message here...",
    submit: "Send Message",
    sending: "Sending...",
    success: "Thank you for your message! We'll get back to you soon.",
    errors: {
      required: "Please fill in all fields.",
      email: "Please enter a valid email address.",
      failed: "Failed to send message. Please try again later.",
    },
  },
};
