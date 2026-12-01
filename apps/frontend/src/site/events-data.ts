/**
 * Loading and shaping event data for the redesigned public pages. Events come
 * from the existing /api/events route (the team's events database).
 */
export type SubEvent = {
  title: string;
  date?: string;
  startTime?: string;
  endTime?: string;
  location?: string;
  description?: string;
};

export type SiteEvent = {
  id: string;
  title: string;
  date: string;
  /** Last day of a multi-day event, YYYY-MM-DD. */
  endDate?: string;
  time?: string;
  location?: string;
  description?: string;
  imageUrl?: string;
  galleryImages?: string[];
  subEvents?: SubEvent[];
};

/** Event dates are stored as YYYY-MM-DD; read them as local calendar days. */
export function parseDay(value: string | undefined): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value ?? "");
  if (match) return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  const parsed = new Date(value ?? "");
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * When an event starts. The time is read from the event's time text ("9:00 AM",
 * "10am to 2pm"); while the time is still unknown it is the start of the first
 * day, and `timeKnown` is false so the page can say so.
 */
export function startsAt(event: SiteEvent): { at: Date; timeKnown: boolean } | null {
  const day = parseDay(event.date);
  if (!day) return null;
  const match = /(\d{1,2})(?::(\d{2}))?\s*([ap])\.?\s*m/i.exec(event.time && !event.time.includes("[") ? event.time : "");
  if (!match) return { at: day, timeKnown: false };
  const hour = (Number(match[1]) % 12) + (match[3].toLowerCase() === "p" ? 12 : 0);
  const at = new Date(day);
  at.setHours(hour, Number(match[2] ?? 0), 0, 0);
  return { at, timeKnown: true };
}

export const dayKey = (day: Date) => `${day.getFullYear()}-${day.getMonth()}-${day.getDate()}`;

export const longDate = (day: Date) =>
  day.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });

/** The first full sentence, so a summary never stops mid-sentence. */
export function firstSentence(text: string | undefined): string {
  const clean = (text ?? "").trim();
  return (clean.match(/^.*?[.!?](\s|$)/)?.[0] ?? clean).trim();
}

/** A short teaser cut at a word boundary. */
export function teaser(text: string | undefined, max = 110): string {
  const clean = (text ?? "").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(" "))}...`;
}

/*
 * Shown only on a deployment with no events service configured (no
 * NEXT_PUBLIC_API_URL), such as a design preview. The upcoming one is the
 * real Christmas Outreach from the copy deck; its time and place are still placeholders.
 */
const sampleUpcoming: SiteEvent[] = [
  {
    id: "sample-christmas-outreach",
    title: "Much Hope Christmas Outreach",
    date: "2026-12-18",
    endDate: "2026-12-20",
    time: "[TIME]",
    location: "[LOCATION]",
    imageUrl: "/site/photos/christmas-flyer.webp",
    description:
      "Celebrate the season with our San Jose neighbors. Over three days we will make scarves, assemble gift bags, serve at the shelter, collect food and supplies, and buy Christmas gifts for kids.",
    subEvents: [
      { title: "Make scarves" },
      { title: "Assemble gift bags" },
      { title: "Serve at the shelter" },
      { title: "Donate food and supplies" },
      { title: "Buy a child's gift" },
    ],
  },
];

const samplePast: SiteEvent[] = [
  {
    id: "sample-past-thanksgiving",
    title: "Thanksgiving Outreach",
    // Posted on Facebook November 20, 2026; the exact day is not stated.
    date: "2026-11-20",
    location: "Casitas Shelter",
    description:
      "Volunteers cooked, donated, and served Thanksgiving dinner together. We stayed dry and served side by side.",
  },
];

export type EventsResult = { events: SiteEvent[]; failed: boolean };

export async function loadEvents(timeframe: "upcoming" | "past", useSamples: boolean): Promise<EventsResult> {
  if (useSamples) return { events: timeframe === "upcoming" ? sampleUpcoming : samplePast, failed: false };
  try {
    const res = await fetch(`/api/events?timeframe=${timeframe}`, { cache: "no-store" });
    const data: unknown = await res.json();
    if (!res.ok || !Array.isArray(data)) return { events: [], failed: true };
    const sorted = (data as SiteEvent[])
      .filter((event) => parseDay(event.date))
      .sort((a, b) => {
        const diff = parseDay(a.date)!.getTime() - parseDay(b.date)!.getTime();
        return timeframe === "past" ? -diff : diff;
      });
    return { events: sorted, failed: false };
  } catch {
    return { events: [], failed: true };
  }
}
