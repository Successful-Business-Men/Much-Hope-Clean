"use client";

/*
  Much Hope dashboard: the signed-in home for staff and volunteers.

  Built in the public site's look (cream grounds, brand purple and gold,
  Playfair Display headings, Inter text) and for older volunteers with low
  vision and little computer experience:

  - Body text is 18px and nothing is smaller than 16px. Settings > Text size
    enlarges everything by 20% or 40%, and the choice is remembered.
  - Every control is at least 48px tall, and buttons are labelled in words.
  - Colors pass WCAG AA. Gold carries text only in its darkest shade.
  - Status is shown with words and icons, never color alone.
  - Motion is short and turns off when "Reduce motion" is on.

  Everything shown is sample data until the dashboard is connected to the
  database. Dates are worked out from today, so the sample stays current.
*/

import "@/styles/dashboard-tailwind.css";
import Link from "next/link";
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { AnimatePresence, MotionConfig, motion, useReducedMotion, type Variants } from "framer-motion";
import {
  ArrowRight,
  Bell,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Clock,
  Globe,
  HandHeart,
  HeartHandshake,
  House,
  ListChecks,
  LogOut,
  MapPin,
  Menu,
  Navigation,
  Package,
  Plus,
  Settings,
  Type,
  UserRound,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";

/* ------------------------------------------------------------------ types */

export type DashboardRole = "admin" | "volunteer";
type View = "home" | "todo" | "calendar" | "settings";
type TextSize = 1 | 2 | 3;
type Kind = "outreach" | "packing" | "shelter" | "meeting" | "deadline";

interface CalEvent {
  id: string;
  d: number; // days from today
  days?: number; // how many days it runs (default 1)
  from: string;
  to: string;
  title: string;
  kind: Kind;
  place: string;
  address?: string;
  filled: number;
  needed: number;
  bring: string[];
}

interface Task {
  id: string;
  title: string;
  due: number;
  who: string;
  done: boolean;
}

interface Signup {
  id: string;
  name: string;
  eventId: string;
  ago: string;
}

interface Pledge {
  id: string;
  what: string;
  qty: number;
  dropped: boolean;
}

interface Supply {
  id: string;
  item: string;
  have: number;
  goal: number;
}

interface Donation {
  id: string;
  when: string;
  from: string;
  what: string;
  qty: number;
}

interface Notice {
  id: string;
  text: string;
  ago: string;
  unread: boolean;
  view: View;
}

export interface MuchHopeDashboardProps {
  /** Name of the signed-in person, shown in the greeting. */
  userName?: string;
  userEmail?: string;
  /** "admin" (staff) sees the planning tools; "volunteer" sees their own shifts. */
  role?: DashboardRole;
  /** Called by the Sign Out buttons. */
  onSignOut?: () => void;
  /** Shows the "sample information" line. Turn off once real data is wired in. */
  sampleData?: boolean;
  className?: string;
}

/* ------------------------------------------------------------------- data */

const LOS_ALTOS = { place: "Los Altos, 625 Magdalena Ave", address: "625 Magdalena Ave, Los Altos, CA 94024" };
const ST_JAMES = { place: "St. James Park, San Jose", address: "St. James Park, San Jose, CA" };
const SHELTER = { place: "Family shelter, San Jose" };

/** Sample volunteers. Fictional, and shown as first name and last initial. */
const NAMES = [
  "Karen T.",
  "Miguel R.",
  "Grace L.",
  "David K.",
  "Priya S.",
  "Tom H.",
  "Esther W.",
  "Daniel P.",
  "Mary A.",
  "Joseph N.",
  "Ruth C.",
  "Ben O.",
  "Linda F.",
  "Sam Y.",
  "Anna B.",
  "Luis G.",
];

/** Days from `today` until the next given weekday (0 = Sunday). 0 when today is that day. */
const untilDow = (today: Date, dow: number) => (dow - today.getDay() + 7) % 7;

/**
 * The season's big event. In late fall it is the Christmas Outreach on
 * December 18 to 20, as announced on Facebook; the rest of the year it is a
 * winter-style warmth outreach two Saturdays out.
 */
function bigEvent(today: Date) {
  const xmas = new Date(today.getFullYear(), 11, 18, 12);
  const dx = daysBetween(today, xmas);
  if (dx >= 0 && dx <= 60) return { title: "Christmas Outreach", short: "Christmas", d: dx, days: 3 };
  return { title: "Warmth Outreach", short: "Warmth", d: untilDow(today, 6) + 14, days: 1 };
}

function buildEvents(today: Date): CalEvent[] {
  const sat = untilDow(today, 6);
  const big = bigEvent(today);
  // The Sunday before the big event, at least three days ahead of it.
  let pack = big.d - 3;
  pack -= dayOffset(today, pack).getDay();
  const meal = (id: string, d: number, filled: number): CalEvent => ({
    id,
    d,
    from: "09:00",
    to: "12:00",
    title: "Hot Meal at St. James Park",
    kind: "outreach",
    ...ST_JAMES,
    filled,
    needed: 16,
    bring: ["Closed-toe shoes", "A water bottle", "A warm layer for the morning"],
  });
  const list: CalEvent[] = [
    {
      id: "kits",
      d: untilDow(today, 4),
      from: "18:30",
      to: "20:30",
      title: "Hygiene Kit Packing",
      kind: "packing",
      ...LOS_ALTOS,
      filled: 9,
      needed: 12,
      bring: ["Nothing. All the supplies are there."],
    },
    {
      id: "lunch",
      d: untilDow(today, 5),
      from: "18:30",
      to: "20:00",
      title: "Sandwich and Lunch Bag Prep",
      kind: "packing",
      ...LOS_ALTOS,
      filled: 6,
      needed: 10,
      bring: ["An apron, if you have one"],
    },
    meal("meal1", sat, 11),
    {
      id: "dinner",
      d: untilDow(today, 2) + 7,
      from: "17:00",
      to: "19:30",
      title: "Shelter Dinner",
      kind: "shelter",
      ...SHELTER,
      filled: 5,
      needed: 8,
      bring: ["Closed-toe shoes", "Long hair tied back"],
    },
    {
      id: "call",
      d: untilDow(today, 3) + 7,
      from: "19:00",
      to: "19:45",
      title: `${big.short} Planning Call`,
      kind: "meeting",
      place: "Zoom (the link comes by email)",
      filled: 0,
      needed: 0,
      bring: [],
    },
    meal("meal2", sat + 7, 4),
    {
      id: "dropoff",
      d: pack - 1,
      from: "17:00",
      to: "17:00",
      title: "Last Day to Drop Off Supplies",
      kind: "deadline",
      ...LOS_ALTOS,
      filled: 0,
      needed: 0,
      bring: [],
    },
    {
      id: "bags",
      d: pack,
      from: "14:00",
      to: "17:00",
      title: `${big.short} Gift Bag Packing`,
      kind: "packing",
      ...LOS_ALTOS,
      filled: 8,
      needed: 20,
      bring: ["Scissors and tape, if you have them"],
    },
    {
      id: "big",
      d: big.d,
      days: big.days,
      from: "16:00",
      to: "19:00",
      title: big.title,
      kind: "outreach",
      ...SHELTER,
      filled: 22,
      needed: 40,
      bring: ["Closed-toe shoes", "A warm coat", "A Santa hat, if you like"],
    },
    meal("past1", sat - 7, 15),
    {
      id: "past2",
      d: big.d - 28,
      from: "11:00",
      to: "14:00",
      title: "Thanksgiving Outreach",
      kind: "outreach",
      place: "Casitas Shelter",
      filled: 24,
      needed: 24,
      bring: [],
    },
  ];
  return list.sort((a, b) => a.d - b.d || a.from.localeCompare(b.from));
}

/** The volunteer's own shifts at the start. */
const MY_SHIFTS = ["kits", "meal1", "big"];

function buildTasks(today: Date): Task[] {
  const sat = untilDow(today, 6);
  const big = bigEvent(today);
  return [
    { id: "t1", title: `Post the ${big.title} sign-up on Instagram and Facebook`, due: 1, who: "You", done: false },
    { id: "t2", title: "Confirm the dinner headcount with the shelter", due: 2, who: "You", done: false },
    {
      id: "t3",
      title: "Buy rice, chili and bread for 120 people",
      due: Math.max(0, sat - 1),
      who: "Miguel R.",
      done: false,
    },
    {
      id: "t4",
      title: "Print volunteer sign-in sheets for Saturday",
      due: Math.max(0, sat - 1),
      who: "You",
      done: false,
    },
    { id: "t5", title: "Get the children's gift wish list from the shelter", due: 3, who: "Priya S.", done: false },
    { id: "t6", title: "Pick up hand-knit scarves from the knitting group", due: 6, who: "Esther W.", done: false },
    { id: "t7", title: "Buy 200 gift bags and tissue paper", due: 8, who: "Grace L.", done: false },
    { id: "t8", title: "Send thank-you notes to Thanksgiving donors", due: -4, who: "You", done: true },
    { id: "t9", title: "Return the folding tables to the church", due: -8, who: "Tom H.", done: true },
  ];
}

const SEED_SIGNUPS: Signup[] = [
  { id: "s1", name: "Karen T.", eventId: "meal1", ago: "20 minutes ago" },
  { id: "s2", name: "Luis G.", eventId: "big", ago: "1 hour ago" },
  { id: "s3", name: "Anna B.", eventId: "bags", ago: "3 hours ago" },
  { id: "s4", name: "Ben O.", eventId: "kits", ago: "Yesterday" },
  { id: "s5", name: "Ruth C.", eventId: "dinner", ago: "Yesterday" },
];

const SEED_SUPPLIES: Supply[] = [
  { id: "socks", item: "Pairs of socks", have: 310, goal: 400 },
  { id: "bags", item: "Gift bags", have: 140, goal: 200 },
  { id: "scarves", item: "Hand-knit scarves", have: 62, goal: 150 },
  { id: "blankets", item: "Blankets", have: 48, goal: 100 },
  { id: "gifts", item: "Children's gifts", have: 35, goal: 60 },
];

const SEED_DONATIONS: Donation[] = [
  { id: "d1", when: "Today", from: "Knitting group", what: "Hand-knit scarves", qty: 24 },
  { id: "d2", when: "Yesterday", from: "Grace L.", what: "Pairs of socks", qty: 40 },
  { id: "d3", when: "Yesterday", from: "Church small group", what: "Blankets", qty: 30 },
  { id: "d4", when: "2 days ago", from: "Esther W.", what: "Children's gifts", qty: 6 },
];

const NOTICES: Record<DashboardRole, Notice[]> = {
  admin: [
    {
      id: "n1",
      text: "Karen T. signed up for Hot Meal at St. James Park.",
      ago: "20 minutes ago",
      unread: true,
      view: "home",
    },
    { id: "n2", text: "The knitting group dropped off 24 scarves.", ago: "2 hours ago", unread: true, view: "home" },
    { id: "n3", text: "Hygiene Kit Packing has 3 spots left.", ago: "Yesterday", unread: false, view: "calendar" },
  ],
  volunteer: [
    {
      id: "n1",
      text: "Reminder: Hygiene Kit Packing is coming up this week.",
      ago: "1 hour ago",
      unread: true,
      view: "home",
    },
    { id: "n2", text: "Thank you! Your 10 scarves were checked in.", ago: "Yesterday", unread: true, view: "home" },
    { id: "n3", text: "A new event was added: Gift Bag Packing.", ago: "2 days ago", unread: false, view: "calendar" },
  ],
};

const KINDS: Record<Kind, string> = {
  outreach: "Outreach",
  packing: "Packing",
  shelter: "Shelter Dinner",
  meeting: "Meeting",
  deadline: "Deadline",
};

const SIZE_KEY = "muchhope-dashboard-text-size";

/* ----------------------------------------------------------------- helpers */

const E_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

function noon() {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  return d;
}
function dayOffset(base: Date, n: number) {
  const d = new Date(base);
  d.setDate(d.getDate() + n);
  return d;
}
function daysBetween(a: Date, b: Date) {
  return Math.round((b.getTime() - a.getTime()) / 86400000);
}
const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const parseIso = (k: string) => new Date(`${k}T12:00:00`);
const fmtMonth = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" });
const fmtDow = new Intl.DateTimeFormat("en-US", { weekday: "long" });
const fmtDowShort = new Intl.DateTimeFormat("en-US", { weekday: "short" });
const fmtDayLong = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric" });
const fmtDayShort = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
const fmtFull = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
const fmtMon = new Intl.DateTimeFormat("en-US", { month: "short" });
const fmtToday = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric" });

const initials = (name: string) =>
  name
    .replace(/\./g, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");

const time12 = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};

const timeText = (e: CalEvent) =>
  e.kind === "deadline" ? `By ${time12(e.from)}` : `${time12(e.from)} to ${time12(e.to)}`;

/** "Today", "Tomorrow", "Thursday" (this week) or "Thursday, December 10". */
function whenLabel(d: number, date: Date) {
  if (d === 0) return "Today";
  if (d === 1) return "Tomorrow";
  if (d > 1 && d < 7) return fmtDow.format(date);
  return `${fmtDow.format(date)}, ${fmtDayLong.format(date)}`;
}

/** "today", "tomorrow", "Thursday" (this week) or "Dec 18". */
function shortWhen(d: number, date: Date) {
  if (d === 0) return "today";
  if (d === 1) return "tomorrow";
  return d < 7 ? fmtDow.format(date) : fmtDayShort.format(date);
}

/** Full date line, including multi-day events ("Friday, December 18 to Sunday, December 20"). */
function dateLine(e: CalEvent, today: Date) {
  const a = dayOffset(today, e.d);
  const label = e.d === 0 ? "Today" : e.d === 1 ? "Tomorrow" : fmtDow.format(a);
  if ((e.days ?? 1) > 1) {
    const b = dayOffset(today, e.d + (e.days ?? 1) - 1);
    return `${fmtDow.format(a)}, ${fmtDayLong.format(a)} to ${fmtDow.format(b)}, ${fmtDayLong.format(b)}`;
  }
  return `${label}, ${fmtDayLong.format(a)}`;
}

function dueLabel(t: Task) {
  if (t.done) return { text: "Done", late: false };
  if (t.due < 0) return { text: `${-t.due} ${-t.due === 1 ? "day" : "days"} late`, late: true };
  if (t.due === 0) return { text: "Due today", late: true };
  if (t.due === 1) return { text: "Due tomorrow", late: false };
  return { text: `Due in ${t.due} days`, late: false };
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good Morning" : h < 17 ? "Good Afternoon" : "Good Evening";
}

const mapsUrl = (address: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;

/* ------------------------------------------------------------------ styles */

const STYLE = `
.mh-root{
  --s:1;
  --mh-purple:#402479; --mh-purple-deep:#24134a; --mh-band:#2b1858; --mh-purple-soft:#eeeaf7; --mh-purple-line:#dbd2ee;
  --mh-gold:#e3af64; --mh-gold-text:#8f6520; --mh-cream:#ffe9ac;
  --background:#faf7f0; --side:#fdfbf6; --muted:#f4efe4; --card:#ffffff; --foreground:#1f1a2b; --heading:#24134a; --muted-foreground:#4a4552; --border:#e6dfd0;
  --mh-accent:#402479; --mh-on-accent:#ffffff; --mh-accent-soft:#eeeaf7;
  --mh-green:#1d6b3a; --mh-green-bg:#e2f2e7; --mh-red:#a3242a; --mh-red-bg:#fbe8e8; --mh-amber:#6b4d1c; --mh-amber-bg:#f8eeda;
  --mh-shadow:0 1px 2px rgb(36 19 74/.04),0 6px 20px -14px rgb(36 19 74/.18);
  --mh-pop:0 0 0 1px var(--border),0 28px 64px -20px rgb(36 19 74/.4);
  --mh-focus:#402479;
  font-family:var(--font-text),ui-sans-serif,system-ui,sans-serif;
  font-size:calc(18px*var(--s));line-height:1.5;color:var(--foreground);background:var(--background);
  -webkit-font-smoothing:antialiased;font-variant-numeric:tabular-nums;color-scheme:light;
}
.mh-root[data-size="2"]{--s:1.2}
.mh-root[data-size="3"]{--s:1.4}
.mh-root *,.mh-root *::before,.mh-root *::after{box-sizing:border-box}
@layer base{
  .mh-root :is(h1,h2,h3,p,ul,ol){margin:0}
  .mh-root :is(ul,ol){padding:0;list-style:none}
  .mh-root button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer}
  .mh-root a{color:inherit;text-decoration:none}
  .mh-root img{display:block}
}
.mh-root :is(button,a,input,select,textarea,[tabindex]):focus-visible{outline:3px solid var(--mh-focus);outline-offset:3px}
.mh-root .mh-on-purple :is(button,a):focus-visible{outline-color:#e3af64}

.t-display,.t-title,.t-head{font-family:var(--font-heading),Georgia,serif;color:var(--heading);font-weight:600}
.t-display{font-size:calc(36px*var(--s));line-height:1.15;letter-spacing:-.01em}
.t-title{font-size:calc(28px*var(--s));line-height:1.2;letter-spacing:-.01em}
.t-head{font-size:calc(23px*var(--s));line-height:1.25}
.mh-on-purple :is(.t-title,.t-head){color:#fff}
.t-body{font-size:calc(18px*var(--s));line-height:1.5}
.t-label{font-size:calc(18px*var(--s));line-height:1.35;font-weight:600}
.t-small{font-size:calc(16px*var(--s));line-height:1.45}
.t-stat{font-size:calc(44px*var(--s));line-height:1;font-weight:600;letter-spacing:-.02em;color:var(--heading)}
.t-sec{color:var(--muted-foreground)}

.mh-card{background:var(--card);border-radius:20px;box-shadow:0 0 0 1px var(--border),var(--mh-shadow);padding:22px}
@media (min-width:640px){.mh-card{padding:26px}}

.mh-btn{display:inline-flex;align-items:center;justify-content:center;gap:10px;min-height:52px;padding:10px 22px;border-radius:999px;font-weight:500;font-size:calc(17px*var(--s));line-height:1.25;text-align:center;transition:background-color .15s,box-shadow .15s,transform .1s}
.mh-btn:active{transform:scale(.98)}
.mh-btn svg{flex:none;width:calc(21px*var(--s));height:calc(21px*var(--s))}
.mh-btn-primary{background:var(--mh-accent);color:var(--mh-on-accent)}
.mh-btn-primary:hover{background:var(--mh-purple-deep)}
.mh-btn-secondary{background:var(--card);color:var(--heading);box-shadow:inset 0 0 0 2px var(--mh-purple-line)}
.mh-btn-secondary:hover{background:var(--mh-accent-soft)}
.mh-btn-gold{background:var(--mh-gold);color:#1f1a2b}
.mh-btn-gold:hover{background:#efc283}
.mh-btn-quiet{background:var(--mh-accent-soft);color:var(--heading)}
.mh-btn-quiet:hover{box-shadow:inset 0 0 0 2px var(--mh-purple-line)}
.mh-btn-ghost{color:#fff;box-shadow:inset 0 0 0 2px rgb(255 255 255/.5)}
.mh-btn-ghost:hover{background:rgb(255 255 255/.12)}

.mh-input{width:100%;min-height:56px;border-radius:14px;border:2px solid var(--border);background:var(--side);color:var(--foreground);padding:12px 16px;font:inherit;font-size:calc(18px*var(--s))}
.mh-input:focus-visible{border-color:var(--mh-focus);outline:none;box-shadow:0 0 0 3px color-mix(in srgb,var(--mh-focus) 25%,transparent)}
.mh-input[aria-invalid=true]{border-color:var(--mh-red)}

.mh-pill{display:inline-flex;align-items:center;gap:6px;border-radius:999px;padding:4px 12px;font-weight:600;font-size:calc(16px*var(--s));line-height:1.3;white-space:nowrap}
.mh-pill svg{width:calc(18px*var(--s));height:calc(18px*var(--s));flex:none}
.mh-ok{color:var(--mh-green);background:var(--mh-green-bg)}
.mh-warn{color:var(--mh-amber);background:var(--mh-amber-bg)}
.mh-info{color:var(--heading);background:var(--mh-accent-soft)}

.mh-k-outreach{--c:#402479}.mh-k-packing{--c:#8a5a12}.mh-k-shelter{--c:#1d6b3a}.mh-k-meeting{--c:#1f4fa8}.mh-k-deadline{--c:#a3242a}

.mh-meter{height:10px;border-radius:999px;background:var(--mh-accent-soft);overflow:hidden}
.mh-meter>span{display:block;height:100%;border-radius:999px;background:var(--mh-accent);transform-origin:left}

.mh-stats{display:grid;gap:12px;grid-template-columns:minmax(0,1fr)}
@media (min-width:640px){.mh-stats{gap:16px;grid-template-columns:repeat(3,minmax(0,1fr))}}
.mh-grid{display:grid;gap:16px;grid-template-columns:minmax(0,1fr);align-items:start}
@media (min-width:1180px){
  .mh-root:not([data-size="3"]) .mh-grid{gap:20px;grid-template-columns:repeat(12,minmax(0,1fr))}
  .mh-root:not([data-size="3"]) .mh-grid>.c7{grid-column:span 7}
  .mh-root:not([data-size="3"]) .mh-grid>.c5{grid-column:span 5}
  .mh-root:not([data-size="3"]) .mh-grid>.c6{grid-column:span 6}
  .mh-root:not([data-size="3"]) .mh-grid>.c12{grid-column:span 12}
}
.mh-cal{display:grid;gap:16px;grid-template-columns:minmax(0,1fr)}
@media (min-width:1180px){.mh-root:not([data-size="3"]) .mh-cal{gap:20px;grid-template-columns:minmax(0,1.7fr) minmax(320px,1fr);align-items:start}}
.mh-set{display:grid;gap:16px;grid-template-columns:minmax(0,1fr);align-items:start;max-width:1040px}
@media (min-width:900px){.mh-set{gap:20px;grid-template-columns:260px minmax(0,1fr)}}

.mh-scroll{scrollbar-width:thin;scrollbar-color:color-mix(in srgb,var(--muted-foreground) 45%,transparent) transparent}
@media (prefers-reduced-motion:reduce){.mh-root *,.mh-root *::before,.mh-root *::after{transition-duration:.01ms!important;animation:none!important}}
@media (prefers-contrast:more){.mh-root{--border:#6d6577;--muted-foreground:#2f2a36}}
`;

/* ---------------------------------------------------------------- variants */

const viewV: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.05, delayChildren: 0.05 } },
  exit: { opacity: 0, transition: { duration: 0.15 } },
};
const cardV: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: E_OUT } },
};

/* ------------------------------------------------------------------ atoms */

function Avatar({ name, size = 48 }: { name: string; size?: number }) {
  return (
    <span
      aria-hidden="true"
      className="grid flex-none place-items-center rounded-full bg-[var(--mh-accent-soft)] font-semibold text-[var(--heading)]"
      style={{
        width: `calc(${size}px * var(--s))`,
        height: `calc(${size}px * var(--s))`,
        fontSize: `calc(${Math.round(size * 0.36)}px * var(--s))`,
      }}
    >
      {initials(name)}
    </span>
  );
}

function Card({
  children,
  className = "",
  id,
  label,
  labelledBy,
}: {
  children: ReactNode;
  className?: string;
  id?: string;
  label?: string;
  labelledBy?: string;
}) {
  return (
    <motion.section
      variants={cardV}
      id={id}
      aria-label={label}
      aria-labelledby={labelledBy}
      className={`mh-card relative min-w-0 scroll-mt-6 ${className}`}
    >
      {children}
    </motion.section>
  );
}

function Meter({ value, max, label }: { value: number; max: number; label?: string }) {
  const pct = max ? Math.min(1, value / max) : 0;
  return (
    <div
      className="mh-meter"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <motion.span
        initial={{ scaleX: 0 }}
        animate={{ scaleX: pct }}
        transition={{ duration: 0.7, ease: E_OUT, delay: 0.15 }}
      />
    </div>
  );
}

function ViewHead({ title, sub, id, children }: { title: string; sub: string; id: string; children?: ReactNode }) {
  return (
    <motion.div variants={cardV} className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        <h1 id={id} className="t-display">
          {title}
        </h1>
        <p className="t-body t-sec mt-2">{sub}</p>
      </div>
      {children ? (
        <div className="flex w-full flex-wrap gap-3 sm:w-auto [&>*]:flex-1 sm:[&>*]:flex-none">{children}</div>
      ) : null}
    </motion.div>
  );
}

function SampleNote() {
  return (
    <p className="t-small t-sec mt-10 text-center">
      Sample information for this preview. Real events and sign-ups will show here once the dashboard is connected.
    </p>
  );
}

/** Small white calendar chip, as on the public site. */
function DateChip({ date, big = false }: { date: Date; big?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`grid flex-none place-items-center rounded-[14px] bg-white text-center leading-none text-[var(--heading)] shadow-[0_0_0_1px_var(--border)] ${big ? "w-[calc(88px*var(--s))] py-3" : "w-[calc(64px*var(--s))] py-2"}`}
    >
      <span className="t-small font-semibold uppercase tracking-[0.06em] text-[var(--mh-gold-text)]">
        {fmtMon.format(date)}
      </span>
      <span
        className={`font-semibold ${big ? "mt-1 text-[calc(38px*var(--s))]" : "mt-0.5 text-[calc(26px*var(--s))]"}`}
      >
        {date.getDate()}
      </span>
      {big ? <span className="t-small mt-1 font-medium">{fmtDowShort.format(date)}</span> : null}
    </span>
  );
}

/* ----------------------------------------------------------- home view */

function StatCard({
  title,
  value,
  note,
  tone = "plain",
  onClick,
}: {
  title: string;
  value: string;
  note: string;
  tone?: "plain" | "attention";
  onClick?: () => void;
}) {
  const body = (
    <>
      <span className="min-w-0">
        <span className="t-label block">{title}</span>
        <span className={`t-small mt-1 block ${tone === "attention" ? "text-[#4a3a17]" : "t-sec"}`}>{note}</span>
      </span>
      <span className="flex items-center gap-2 sm:mt-auto sm:pt-5">
        <span className="t-stat">{value}</span>
        {onClick ? (
          <ChevronRight className="h-6 w-6 flex-none text-[var(--muted-foreground)] sm:hidden" aria-hidden="true" />
        ) : null}
      </span>
    </>
  );
  const cls = `mh-card flex min-h-[96px] w-full items-center justify-between gap-4 text-left sm:min-h-[180px] sm:flex-col sm:items-start sm:justify-start ${
    tone === "attention" ? "!bg-[var(--mh-cream)] !shadow-none" : ""
  }`;
  return (
    <motion.div variants={cardV} className="min-w-0">
      {onClick ? (
        <button
          type="button"
          onClick={onClick}
          className={`${cls} transition-shadow hover:shadow-[0_0_0_2px_var(--mh-purple-line)]`}
        >
          {body}
        </button>
      ) : (
        <div className={cls}>{body}</div>
      )}
    </motion.div>
  );
}

function NextEventCard({
  ev,
  today,
  role,
  onOpen,
  onCancel,
}: {
  ev: CalEvent | undefined;
  today: Date;
  role: DashboardRole;
  onOpen: (k: string) => void;
  onCancel: (ev: CalEvent) => void;
}) {
  const [panel, setPanel] = useState<"none" | "bring" | "who">("none");
  if (!ev) {
    return (
      <Card className="c7" label="Next shift">
        <h2 className="t-head">No Shifts Yet</h2>
        <p className="t-body t-sec mt-2">Pick a shift below or on the Events page, and it will show here.</p>
      </Card>
    );
  }
  const date = dayOffset(today, ev.d);
  const open = Math.max(0, ev.needed - ev.filled);
  const toggle = (p: "bring" | "who") => setPanel((cur) => (cur === p ? "none" : p));
  return (
    <motion.section
      variants={cardV}
      aria-labelledby="mh-next-h"
      className="mh-on-purple c7 relative min-w-0 overflow-hidden rounded-[20px] bg-[linear-gradient(150deg,#402479_0%,#2b1858_100%)] p-[22px] text-white shadow-[var(--mh-shadow)] sm:p-[26px]"
    >
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
        <DateChip date={date} big />
        <div className="min-w-0 flex-1">
          <p className="t-label text-[var(--mh-cream)]">{role === "admin" ? "Next Outreach" : "Your Next Shift"}</p>
          <h2 id="mh-next-h" className="t-title mt-1">
            {ev.title}
          </h2>
          <ul className="t-body mt-4 grid gap-2 text-white/90">
            <li className="flex items-start gap-3">
              <CalendarDays className="mt-[0.2em] h-[1.1em] w-[1.1em] flex-none" aria-hidden="true" />
              <span>{dateLine(ev, today)}</span>
            </li>
            <li className="flex items-start gap-3">
              <Clock className="mt-[0.2em] h-[1.1em] w-[1.1em] flex-none" aria-hidden="true" />
              <span>{timeText(ev)}</span>
            </li>
            <li className="flex items-start gap-3">
              <MapPin className="mt-[0.2em] h-[1.1em] w-[1.1em] flex-none" aria-hidden="true" />
              <span>{ev.place}</span>
            </li>
          </ul>
        </div>
      </div>
      {ev.needed > 0 ? (
        <div className="mt-6">
          <div className="t-label flex flex-wrap justify-between gap-2">
            <span>
              {ev.filled} of {ev.needed} volunteers signed up
            </span>
            <span className="text-[var(--mh-cream)]">{open === 0 ? "Fully staffed" : `${open} more needed`}</span>
          </div>
          <div className="mt-2 h-3 overflow-hidden rounded-full bg-white/20" aria-hidden="true">
            <motion.div
              className="h-full origin-left rounded-full bg-[var(--mh-gold)]"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: ev.filled / ev.needed }}
              transition={{ duration: 0.8, ease: E_OUT, delay: 0.2 }}
            />
          </div>
        </div>
      ) : null}
      <div className="mt-6 flex flex-wrap gap-3">
        {role === "volunteer" ? (
          <>
            {ev.address ? (
              <a href={mapsUrl(ev.address)} target="_blank" rel="noopener noreferrer" className="mh-btn mh-btn-gold">
                <Navigation aria-hidden="true" />
                Get Directions
                <span className="sr-only"> (opens Google Maps)</span>
              </a>
            ) : null}
            <button
              type="button"
              className="mh-btn mh-btn-ghost"
              aria-expanded={panel === "bring"}
              onClick={() => toggle("bring")}
            >
              <Package aria-hidden="true" />
              What to Bring
            </button>
            <button type="button" className="mh-btn mh-btn-ghost" onClick={() => onCancel(ev)}>
              <X aria-hidden="true" />
              Can&rsquo;t Make It
            </button>
          </>
        ) : (
          <>
            <button type="button" className="mh-btn mh-btn-gold" onClick={() => onOpen(iso(date))}>
              See in Calendar
              <ArrowRight aria-hidden="true" />
            </button>
            <button
              type="button"
              className="mh-btn mh-btn-ghost"
              aria-expanded={panel === "who"}
              onClick={() => toggle("who")}
            >
              <Users aria-hidden="true" />
              See Who&rsquo;s Coming
            </button>
          </>
        )}
      </div>
      <AnimatePresence initial={false}>
        {panel !== "none" ? (
          <motion.div
            key={panel}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: E_OUT }}
            className="overflow-hidden"
          >
            <div className="mt-5 rounded-2xl bg-white/10 p-4">
              {panel === "bring" ? (
                <>
                  <p className="t-label text-[var(--mh-cream)]">What to Bring</p>
                  <ul className="t-body mt-2 grid gap-1.5">
                    {ev.bring.map((b) => (
                      <li key={b} className="flex items-start gap-3">
                        <Check
                          className="mt-[0.2em] h-[1.1em] w-[1.1em] flex-none text-[var(--mh-gold)]"
                          aria-hidden="true"
                        />
                        {b}
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <>
                  <p className="t-label text-[var(--mh-cream)]">Signed Up ({ev.filled})</p>
                  <ul className="t-body mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-3">
                    {Array.from({ length: ev.filled }, (_, i) => (
                      <li key={i}>{NAMES[i % NAMES.length]}</li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.section>
  );
}

function ShiftRow({ e, today, action }: { e: CalEvent; today: Date; action: ReactNode }) {
  const d = dayOffset(today, e.d);
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-3 py-4 first:pt-1 last:pb-1">
      <DateChip date={d} />
      <span className="min-w-0 flex-1 basis-[200px]">
        <span className="t-label block">{e.title}</span>
        <span className="t-small t-sec block">
          {e.d === 0 ? "Today" : e.d === 1 ? "Tomorrow" : fmtDow.format(d)} · {timeText(e)}
        </span>
        <span className="t-small t-sec block">{e.place}</span>
      </span>
      {action}
    </li>
  );
}

function MyShifts({ events, today, onOpen }: { events: CalEvent[]; today: Date; onOpen: (k: string) => void }) {
  return (
    <Card className="c6" labelledBy="mh-mine-h">
      <h2 id="mh-mine-h" className="t-head">
        Your Other Shifts
      </h2>
      {events.length ? (
        <ul className="mt-4 divide-y divide-[var(--border)]">
          {events.map((e) => (
            <ShiftRow key={e.id} e={e} today={today} action={null} />
          ))}
        </ul>
      ) : (
        <p className="t-body t-sec mt-3">Nothing else yet. Choose a shift from Where Help Is Needed.</p>
      )}
      <button
        type="button"
        onClick={() => onOpen(iso(today))}
        className="t-label mt-3 inline-flex min-h-[48px] items-center gap-2 text-[var(--mh-accent)] underline-offset-4 hover:underline"
      >
        See Them on the Calendar
        <ArrowRight className="h-5 w-5" aria-hidden="true" />
      </button>
    </Card>
  );
}

function HelpNeeded({ events, today, onSignUp }: { events: CalEvent[]; today: Date; onSignUp: (e: CalEvent) => void }) {
  return (
    <Card className="c6" labelledBy="mh-help-h">
      <h2 id="mh-help-h" className="t-head">
        Where Help Is Needed
      </h2>
      <p className="t-body t-sec mt-1">Shifts in the next few weeks that still need people.</p>
      {events.length ? (
        <ul className="mt-4 divide-y divide-[var(--border)]">
          {events.map((e) => (
            <ShiftRow
              key={e.id}
              e={e}
              today={today}
              action={
                <span className="flex w-full items-center justify-between gap-3 sm:w-auto sm:flex-col sm:items-end">
                  <span className="t-small font-semibold text-[var(--mh-amber)]">
                    {e.needed - e.filled} more needed
                  </span>
                  <button
                    type="button"
                    className="mh-btn mh-btn-primary !min-h-[48px] !px-5"
                    onClick={() => onSignUp(e)}
                  >
                    Sign Up
                    <span className="sr-only"> for {e.title}</span>
                  </button>
                </span>
              }
            />
          ))}
        </ul>
      ) : (
        <p className="t-body t-sec mt-3">Every shift is full right now. Thank you! New events are added every week.</p>
      )}
      <Link
        href="/events"
        className="t-label mt-3 inline-flex min-h-[48px] items-center gap-2 text-[var(--mh-accent)] underline-offset-4 hover:underline"
      >
        See All Events
        <ArrowRight className="h-5 w-5" aria-hidden="true" />
      </Link>
    </Card>
  );
}

function Pledges({ pledges, bigTitle, dropBy }: { pledges: Pledge[]; bigTitle: string; dropBy: string }) {
  return (
    <Card className="c5" id="mh-pledges" labelledBy="mh-pl-h">
      <h2 id="mh-pl-h" className="t-head">
        Supplies You Pledged
      </h2>
      <p className="t-body t-sec mt-1">
        For the {bigTitle}. Please drop them off in Los Altos by {dropBy}.
      </p>
      <ul className="mt-4 divide-y divide-[var(--border)]">
        {pledges.map((p) => (
          <li
            key={p.id}
            className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3.5 first:pt-1 last:pb-1"
          >
            <span className="t-label min-w-0">
              {p.qty} {p.what}
            </span>
            {p.dropped ? (
              <span className="mh-pill mh-ok">
                <CircleCheck aria-hidden="true" />
                Dropped Off
              </span>
            ) : (
              <span className="mh-pill mh-warn">
                <Clock aria-hidden="true" />
                Not Yet
              </span>
            )}
          </li>
        ))}
      </ul>
      <Link href="/get-involved#supplies" className="mh-btn mh-btn-secondary mt-5 w-full sm:w-auto">
        <HandHeart aria-hidden="true" />
        Pledge More Supplies
      </Link>
    </Card>
  );
}

function ShortShifts({ events, today, onOpen }: { events: CalEvent[]; today: Date; onOpen: (k: string) => void }) {
  return (
    <Card className="c5" id="mh-short" labelledBy="mh-sh-h">
      <h2 id="mh-sh-h" className="t-head">
        Shifts That Need People
      </h2>
      <p className="t-body t-sec mt-1">Most people missing first.</p>
      <ul className="mt-3 grid gap-1">
        {events.map((e) => {
          const d = dayOffset(today, e.d);
          return (
            <li key={e.id}>
              <button
                type="button"
                onClick={() => onOpen(iso(d))}
                className="w-full rounded-2xl p-3 text-left transition-colors hover:bg-[var(--muted)]"
              >
                <span className="flex items-baseline justify-between gap-3">
                  <span className="t-label min-w-0">{e.title}</span>
                  <span className="t-small flex-none font-semibold text-[var(--mh-amber)]">
                    {e.needed - e.filled} needed
                  </span>
                </span>
                <span className="t-small t-sec mt-0.5 block">
                  {fmtDow.format(d)}, {fmtDayShort.format(d)} · {e.filled} of {e.needed} signed up
                </span>
                <span className="mt-2 block">
                  <Meter value={e.filled} max={e.needed} />
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

function SupplyGoals({ supplies, bigTitle, onLog }: { supplies: Supply[]; bigTitle: string; onLog: () => void }) {
  return (
    <Card className="c6" id="mh-supplies" labelledBy="mh-su-h">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="mh-su-h" className="t-head">
            Supplies for the {bigTitle}
          </h2>
          <p className="t-body t-sec mt-1">Collected so far, out of our goal.</p>
        </div>
        <button type="button" className="mh-btn mh-btn-quiet" onClick={onLog}>
          <Plus aria-hidden="true" />
          Log a Donation
        </button>
      </div>
      <ul className="mt-4 grid gap-4">
        {supplies.map((s) => {
          const left = Math.max(0, s.goal - s.have);
          return (
            <li key={s.id}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <span className="t-label">{s.item}</span>
                <span className="t-small">
                  <b className="font-semibold">{s.have}</b> of {s.goal}
                  <span className="t-sec">{left ? ` · ${left} to go` : " · Goal reached"}</span>
                </span>
              </div>
              <div className="mt-2">
                <Meter value={s.have} max={s.goal} label={`${s.item}: ${s.have} of ${s.goal}`} />
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

function RecentSignups({ signups, events }: { signups: Signup[]; events: CalEvent[] }) {
  return (
    <Card className="c6" labelledBy="mh-rs-h">
      <h2 id="mh-rs-h" className="t-head">
        Recent Sign-Ups
      </h2>
      <ul className="mt-4 divide-y divide-[var(--border)]">
        {signups.map((s) => {
          const ev = events.find((e) => e.id === s.eventId);
          return (
            <li key={s.id} className="flex items-center gap-4 py-3.5 first:pt-1 last:pb-1">
              <Avatar name={s.name} />
              <span className="min-w-0 flex-1">
                <span className="t-label block">{s.name}</span>
                <span className="t-small t-sec block">{ev ? ev.title : "An upcoming event"}</span>
              </span>
              <span className="t-small t-sec flex-none text-right">{s.ago}</span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

function DonationLog({ donations }: { donations: Donation[] }) {
  return (
    <Card className="c12" labelledBy="mh-dl-h">
      <h2 id="mh-dl-h" className="t-head">
        Donations Logged
      </h2>
      <ul className="mt-4 divide-y divide-[var(--border)]">
        {donations.map((d) => (
          <li
            key={d.id}
            className="grid gap-x-6 gap-y-0.5 py-3.5 first:pt-1 last:pb-1 sm:grid-cols-[140px_minmax(0,1fr)_minmax(0,1.4fr)]"
          >
            <span className="t-small t-sec">{d.when}</span>
            <span className="t-label">{d.from}</span>
            <span className="t-body">
              {d.qty} {d.what.toLowerCase()}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

interface HomeProps {
  role: DashboardRole;
  firstName: string;
  today: Date;
  events: CalEvent[];
  mine: string[];
  signups: Signup[];
  tasks: Task[];
  supplies: Supply[];
  donations: Donation[];
  pledges: Pledge[];
  sampleData: boolean;
  onDialog: (k: DialogKind) => void;
  onOpenDate: (k: string) => void;
  onGo: (v: View) => void;
  onSignUp: (e: CalEvent) => void;
  onCancel: (e: CalEvent) => void;
}

function HomeView(p: HomeProps) {
  const { role, today, events, mine } = p;
  const upcoming = events.filter((e) => e.d >= 0);
  const big = bigEvent(today);
  const dropoff = events.find((e) => e.id === "dropoff");
  const dropBy = dropoff
    ? `${fmtDow.format(dayOffset(today, dropoff.d))}, ${fmtDayLong.format(dayOffset(today, dropoff.d))}`
    : "the day before";
  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  const soon = upcoming.filter((e) => e.d <= 21 && e.needed > 0);

  if (role === "volunteer") {
    const myEvents = upcoming.filter((e) => mine.includes(e.id));
    const help = upcoming.filter((e) => !mine.includes(e.id) && e.needed > e.filled && e.d <= 21).slice(0, 4);
    const pledged = p.pledges.reduce((a, x) => a + x.qty, 0);
    const notYet = p.pledges.filter((x) => !x.dropped).length;
    return (
      <>
        <ViewHead title={`${greeting()}, ${p.firstName}`} sub="Thank you for serving with Much Hope." id="mh-h-home">
          <Link href="/events" className="mh-btn mh-btn-primary">
            <CalendarDays aria-hidden="true" />
            Find a Shift
          </Link>
        </ViewHead>
        <div className="mh-stats mb-4 sm:mb-5">
          <StatCard
            title="Your Shifts"
            value={String(myEvents.length)}
            note={myEvents[0] ? `Next one ${shortWhen(myEvents[0].d, dayOffset(today, myEvents[0].d))}` : "None yet"}
            onClick={() => p.onOpenDate(iso(dayOffset(today, myEvents[0]?.d ?? 0)))}
          />
          <StatCard title="Hours This Year" value="26" note="Over 9 shifts. Thank you!" />
          <StatCard
            title="Supplies Pledged"
            value={String(pledged)}
            note={notYet ? `${notYet} still to drop off` : "All dropped off"}
            onClick={() => scrollTo("mh-pledges")}
          />
        </div>
        <div className="mh-grid">
          <NextEventCard ev={myEvents[0]} today={today} role={role} onOpen={p.onOpenDate} onCancel={p.onCancel} />
          <Pledges pledges={p.pledges} bigTitle={big.title} dropBy={dropBy} />
          <MyShifts events={myEvents.slice(1)} today={today} onOpen={p.onOpenDate} />
          <HelpNeeded events={help} today={today} onSignUp={p.onSignUp} />
        </div>
        {p.sampleData ? <SampleNote /> : null}
      </>
    );
  }

  const next = upcoming.find((e) => e.kind === "outreach");
  const filled = soon.reduce((a, e) => a + e.filled, 0);
  const open = soon.reduce((a, e) => a + Math.max(0, e.needed - e.filled), 0);
  const short = soon
    .filter((e) => e.needed > e.filled && e.id !== next?.id)
    .sort((a, b) => b.needed - b.filled - (a.needed - a.filled) || a.d - b.d)
    .slice(0, 5);
  const collected = p.supplies.reduce((a, s) => a + s.have, 0);
  const openTasks = p.tasks.filter((t) => !t.done).length;
  return (
    <>
      <ViewHead
        title={`${greeting()}, ${p.firstName}`}
        sub={`${openTasks} jobs on your to-do list. Here is the next three weeks.`}
        id="mh-h-home"
      >
        <button type="button" className="mh-btn mh-btn-primary" onClick={() => p.onDialog("event")}>
          <Plus aria-hidden="true" />
          Add Event
        </button>
        <button type="button" className="mh-btn mh-btn-secondary" onClick={() => p.onDialog("donation")}>
          <HandHeart aria-hidden="true" />
          Log a Donation
        </button>
      </ViewHead>
      <div className="mh-stats mb-4 sm:mb-5">
        <StatCard
          title="Volunteers Signed Up"
          value={String(filled)}
          note="For the next three weeks"
          onClick={() => p.onGo("calendar")}
        />
        <StatCard
          title="Spots Still Open"
          value={String(open)}
          note={open > 0 ? "See which shifts need people" : "Every shift is covered"}
          tone={open > 0 ? "attention" : "plain"}
          onClick={() => scrollTo("mh-short")}
        />
        <StatCard
          title="Supplies Collected"
          value={collected.toLocaleString("en-US")}
          note={`For the ${big.title}`}
          onClick={() => scrollTo("mh-supplies")}
        />
      </div>
      <div className="mh-grid">
        <NextEventCard ev={next} today={today} role={role} onOpen={p.onOpenDate} onCancel={p.onCancel} />
        <ShortShifts events={short} today={today} onOpen={p.onOpenDate} />
        <SupplyGoals supplies={p.supplies} bigTitle={big.title} onLog={() => p.onDialog("donation")} />
        <RecentSignups signups={p.signups} events={events} />
        <DonationLog donations={p.donations} />
      </div>
      {p.sampleData ? <SampleNote /> : null}
    </>
  );
}

/* ---------------------------------------------------------------- to-do view */

function TaskRow({ t, onToggle }: { t: Task; onToggle: () => void }) {
  const due = dueLabel(t);
  return (
    <motion.li layout transition={{ layout: { type: "spring", bounce: 0, duration: 0.4 } }} className="py-1">
      <button
        type="button"
        role="checkbox"
        aria-checked={t.done}
        onClick={onToggle}
        className="flex min-h-[72px] w-full items-start gap-4 rounded-2xl px-3 py-3 text-left transition-colors hover:bg-[var(--muted)]"
      >
        <span
          aria-hidden="true"
          className={`mt-0.5 grid h-[calc(32px*var(--s))] w-[calc(32px*var(--s))] flex-none place-items-center rounded-full transition-colors ${
            t.done ? "bg-[var(--mh-accent)] text-white" : "shadow-[inset_0_0_0_2.5px_var(--mh-purple-line)]"
          }`}
        >
          {t.done ? <Check className="h-[60%] w-[60%]" strokeWidth={3} /> : null}
        </span>
        <span className="min-w-0 flex-1">
          <span className={`t-label block ${t.done ? "t-sec line-through decoration-2" : ""}`}>{t.title}</span>
          <span className="t-small mt-1 flex flex-wrap gap-x-4 gap-y-1">
            <span
              className={`inline-flex items-center gap-1.5 ${due.late ? "font-semibold text-[var(--mh-red)]" : "t-sec"}`}
            >
              <Clock className="h-[1.05em] w-[1.05em] flex-none" aria-hidden="true" />
              {due.text}
            </span>
            <span className="t-sec inline-flex items-center gap-1.5">
              <UserRound className="h-[1.05em] w-[1.05em] flex-none" aria-hidden="true" />
              {t.who}
            </span>
          </span>
        </span>
      </button>
    </motion.li>
  );
}

function TodoView({
  tasks,
  onToggle,
  onDialog,
}: {
  tasks: Task[];
  onToggle: (id: string) => void;
  onDialog: (k: DialogKind) => void;
}) {
  const [showDone, setShowDone] = useState(false);
  const open = tasks.filter((t) => !t.done).sort((a, b) => a.due - b.due);
  const week = open.filter((t) => t.due <= 6);
  const later = open.filter((t) => t.due > 6);
  const done = tasks.filter((t) => t.done);
  const group = (title: string, list: Task[]) =>
    list.length ? (
      <Card labelledBy={`mh-g-${title}`}>
        <h2 id={`mh-g-${title}`} className="t-head px-3">
          {title}
        </h2>
        <ul className="mt-2 divide-y divide-[var(--border)]">
          <AnimatePresence initial={false}>
            {list.map((t) => (
              <TaskRow key={t.id} t={t} onToggle={() => onToggle(t.id)} />
            ))}
          </AnimatePresence>
        </ul>
      </Card>
    ) : null;
  return (
    <>
      <ViewHead
        title="To-Do List"
        sub="Jobs to finish before our next outreaches. Tap a job when it is done."
        id="mh-h-todo"
      >
        <button type="button" className="mh-btn mh-btn-primary" onClick={() => onDialog("task")}>
          <Plus aria-hidden="true" />
          Add a Job
        </button>
      </ViewHead>
      <div className="grid max-w-[880px] gap-4 sm:gap-5">
        {open.length === 0 ? (
          <Card>
            <p className="t-body">Everything is done. Add a job when something new comes up.</p>
          </Card>
        ) : null}
        {group("This Week", week)}
        {group("Later", later)}
        {done.length ? (
          <Card labelledBy="mh-g-done">
            <button
              type="button"
              aria-expanded={showDone}
              onClick={() => setShowDone((s) => !s)}
              className="flex min-h-[48px] w-full items-center justify-between gap-3 px-3 text-left"
            >
              <h2 id="mh-g-done" className="t-head">
                Done ({done.length})
              </h2>
              <ChevronDown
                className={`h-6 w-6 flex-none transition-transform ${showDone ? "rotate-180" : ""}`}
                aria-hidden="true"
              />
            </button>
            {showDone ? (
              <ul className="mt-2 divide-y divide-[var(--border)]">
                {done.map((t) => (
                  <TaskRow key={t.id} t={t} onToggle={() => onToggle(t.id)} />
                ))}
              </ul>
            ) : null}
          </Card>
        ) : null}
      </div>
    </>
  );
}

/* ------------------------------------------------------------- calendar view */

function CalendarView({
  today,
  events,
  mine,
  selected,
  setSelected,
  role,
  onSignUp,
}: {
  today: Date;
  events: CalEvent[];
  mine: string[];
  selected: string;
  setSelected: (k: string) => void;
  role: DashboardRole;
  onSignUp: (e: CalEvent) => void;
}) {
  const todayIso = iso(today);
  const sel = selected;
  const selDate = parseIso(sel);
  const [month, setMonth] = useState(() => new Date(selDate.getFullYear(), selDate.getMonth(), 1, 12));
  const [focusSel, setFocusSel] = useState(false);
  const gridRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const d = parseIso(sel);
    const m = new Date(d.getFullYear(), d.getMonth(), 1, 12);
    setMonth((cur) => (cur.getTime() === m.getTime() ? cur : m));
  }, [sel]);

  const byDay = useMemo(() => {
    const m: Record<string, CalEvent[]> = {};
    events.forEach((e) => {
      for (let i = 0; i < (e.days ?? 1); i++) {
        const k = iso(dayOffset(today, e.d + i));
        (m[k] = m[k] || []).push(e);
      }
    });
    Object.keys(m).forEach((k) => m[k].sort((a, b) => a.from.localeCompare(b.from)));
    return m;
  }, [events, today]);

  const lead = month.getDay();
  const dim = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const total = Math.ceil((lead + dim) / 7) * 7;
  const cells = Array.from(
    { length: total },
    (_, i) => new Date(month.getFullYear(), month.getMonth(), 1 - lead + i, 12),
  );

  const step = (n: number) => {
    const m = new Date(month.getFullYear(), month.getMonth() + n, 1, 12);
    const day = Math.min(selDate.getDate(), new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate());
    setSelected(iso(new Date(m.getFullYear(), m.getMonth(), day, 12)));
  };

  useEffect(() => {
    if (!focusSel) return;
    gridRef.current?.querySelector<HTMLButtonElement>(`[data-date="${sel}"]`)?.focus();
    setFocusSel(false);
  }, [focusSel, sel, month]);

  const onKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const moves: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    const n = moves[e.key];
    if (n === undefined) return;
    e.preventDefault();
    setSelected(iso(dayOffset(selDate, n)));
    setFocusSel(true);
  };

  const agenda = byDay[sel] || [];
  const upcoming = events.filter((e) => e.d >= 0).slice(0, 5);
  const dow = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const selPast = daysBetween(today, selDate) < 0;

  return (
    <>
      <ViewHead
        title="Calendar"
        sub="Outreaches, packing nights, shelter dinners and deadlines. Choose a day to see what is happening."
        id="mh-h-calendar"
      >
        <button type="button" className="mh-btn mh-btn-secondary" onClick={() => setSelected(todayIso)}>
          <CalendarDays aria-hidden="true" />
          Go to Today
        </button>
      </ViewHead>
      <div className="mh-cal">
        <Card labelledBy="mh-month-h" className="min-w-0">
          <div className="flex items-center justify-between gap-3">
            <h2 id="mh-month-h" aria-live="polite" className="t-title">
              {fmtMonth.format(month)}
            </h2>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => step(-1)}
                className="mh-btn mh-btn-quiet !px-4"
                aria-label="Previous month"
              >
                <ChevronLeft aria-hidden="true" />
                <span className="hidden sm:inline">Previous</span>
              </button>
              <button
                type="button"
                onClick={() => step(1)}
                className="mh-btn mh-btn-quiet !px-4"
                aria-label="Next month"
              >
                <span className="hidden sm:inline">Next</span>
                <ChevronRight aria-hidden="true" />
              </button>
            </div>
          </div>
          <div aria-hidden="true" className="mb-2 mt-5 grid grid-cols-7 gap-1.5">
            {dow.map((d) => (
              <span key={d} className="t-small t-sec text-center font-semibold">
                {d}
              </span>
            ))}
          </div>
          <div ref={gridRef} onKeyDown={onKey} className="grid grid-cols-7 gap-1.5">
            {cells.map((d) => {
              const k = iso(d);
              const evts = byDay[k] || [];
              const out = d.getMonth() !== month.getMonth();
              const isToday = k === todayIso;
              const on = k === sel;
              return (
                <button
                  key={k}
                  type="button"
                  data-date={k}
                  aria-pressed={on}
                  tabIndex={on ? 0 : -1}
                  aria-label={`${fmtFull.format(d)}${isToday ? ", today" : ""}, ${evts.length ? `${evts.length} event${evts.length > 1 ? "s" : ""}` : "no events"}`}
                  onClick={() => setSelected(k)}
                  className={`flex min-h-[calc(60px*var(--s))] min-w-0 flex-col items-center gap-1 rounded-[14px] p-1.5 transition-colors md:min-h-[calc(96px*var(--s))] md:items-start md:p-2 ${
                    on
                      ? "bg-[var(--mh-accent-soft)] shadow-[inset_0_0_0_3px_var(--mh-accent)]"
                      : out
                        ? "opacity-50 hover:bg-[var(--mh-accent-soft)]"
                        : "bg-[var(--side)] shadow-[inset_0_0_0_1px_var(--border)] hover:bg-[var(--mh-accent-soft)]"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`t-label grid h-[calc(34px*var(--s))] w-[calc(34px*var(--s))] place-items-center rounded-full ${isToday ? "bg-[var(--mh-accent)] text-[var(--mh-on-accent)]" : ""}`}
                  >
                    {d.getDate()}
                  </span>
                  {evts.length ? (
                    <span aria-hidden="true" className="flex flex-wrap items-center gap-1 md:px-1">
                      {evts.slice(0, 3).map((e) => (
                        <span key={e.id} className={`h-3 w-3 rounded-full bg-[var(--c)] mh-k-${e.kind}`} />
                      ))}
                      <span className="t-small t-sec hidden font-semibold md:inline">
                        {evts.length} {evts.length === 1 ? "event" : "events"}
                      </span>
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
          <ul className="t-small mt-5 flex flex-wrap gap-x-5 gap-y-2" aria-label="Color key">
            {(Object.keys(KINDS) as Kind[]).map((k) => (
              <li key={k} className="inline-flex items-center gap-2">
                <span aria-hidden="true" className={`h-3.5 w-3.5 rounded-full bg-[var(--c)] mh-k-${k}`} />
                {KINDS[k]}
              </li>
            ))}
          </ul>
        </Card>

        <div className="grid min-w-0 gap-4 lg:gap-5">
          <Card labelledBy="mh-agenda-h">
            <p className="t-label text-[var(--mh-accent)]">
              {fmtDow.format(selDate)}
              {sel === todayIso ? " · Today" : ""}
            </p>
            <h2 id="mh-agenda-h" className="t-title mt-1">
              {fmtDayLong.format(selDate)}
            </h2>
            {agenda.length ? (
              <ol className="mt-4 grid gap-3">
                {agenda.map((e) => {
                  const isMine = mine.includes(e.id);
                  return (
                    <li
                      key={e.id}
                      className={`rounded-2xl bg-[var(--side)] p-4 pl-5 shadow-[inset_6px_0_0_var(--c),inset_0_0_0_1px_var(--border)] mh-k-${e.kind}`}
                    >
                      <p className="t-small font-semibold text-[var(--c)]">{KINDS[e.kind]}</p>
                      <p className="t-label mt-0.5">{e.title}</p>
                      <p className="t-small t-sec mt-2 flex items-start gap-2">
                        <Clock className="mt-[0.15em] h-[1.1em] w-[1.1em] flex-none" aria-hidden="true" />
                        {timeText(e)}
                      </p>
                      <p className="t-small t-sec mt-1 flex items-start gap-2">
                        <MapPin className="mt-[0.15em] h-[1.1em] w-[1.1em] flex-none" aria-hidden="true" />
                        {e.place}
                      </p>
                      {e.needed > 0 ? (
                        <p className="t-small mt-2 font-semibold">
                          {e.filled} of {e.needed} volunteers signed up
                        </p>
                      ) : null}
                      {role === "volunteer" && isMine ? (
                        <p className="mt-3">
                          <span className="mh-pill mh-ok">
                            <CircleCheck aria-hidden="true" />
                            You Are Signed Up
                          </span>
                        </p>
                      ) : role === "volunteer" && e.needed > e.filled && !selPast ? (
                        <button type="button" className="mh-btn mh-btn-primary mt-3 w-full" onClick={() => onSignUp(e)}>
                          Sign Up for This Shift
                        </button>
                      ) : null}
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="t-body t-sec mt-4">Nothing is planned for this day.</p>
            )}
          </Card>

          <Card labelledBy="mh-next-list-h">
            <h2 id="mh-next-list-h" className="t-head">
              Next Five Events
            </h2>
            <ol className="mt-3 grid gap-1">
              {upcoming.map((e) => {
                const d = dayOffset(today, e.d);
                const k = iso(d);
                return (
                  <li key={e.id}>
                    <button
                      type="button"
                      onClick={() => setSelected(k)}
                      aria-pressed={k === sel}
                      className={`flex min-h-[60px] w-full items-center gap-3 rounded-2xl p-2 text-left transition-colors hover:bg-[var(--mh-accent-soft)] ${k === sel ? "bg-[var(--mh-accent-soft)]" : ""}`}
                    >
                      <span className="t-label w-[calc(92px*var(--s))] flex-none">
                        {e.d <= 1 ? whenLabel(e.d, d) : fmtDayShort.format(d)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="t-label block">{e.title}</span>
                        <span className="t-small t-sec block">{timeText(e)}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </Card>
        </div>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ dialog */

type DialogKind = "event" | "donation" | "task";

interface Field {
  name: string;
  label: string;
  type: "text" | "date" | "time" | "number" | "select";
  value: string;
  options?: string[];
  hint?: string;
  required?: boolean;
  min?: string;
}

function Dialog({
  title,
  fields,
  submit,
  onClose,
  onSubmit,
}: {
  title: string;
  fields: Field[];
  submit: string;
  onClose: () => void;
  onSubmit: (v: Record<string, string>) => void;
}) {
  const [vals, setVals] = useState<Record<string, string>>(() => {
    const o: Record<string, string> = {};
    fields.forEach((f) => (o[f.name] = f.value));
    return o;
  });
  const [errs, setErrs] = useState<Record<string, string>>({});
  const boxRef = useRef<HTMLFormElement | null>(null);
  const id = useId();

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    boxRef.current?.querySelector<HTMLElement>("input,select")?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab" && boxRef.current) {
        const els = Array.from(boxRef.current.querySelectorAll<HTMLElement>("input,select,button"));
        const first = els[0];
        const last = els[els.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("keydown", key);
      prev?.focus?.();
    };
  }, [onClose]);

  const send = (e: FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    fields.forEach((f) => {
      if (f.required && !vals[f.name]?.trim()) next[f.name] = `Please fill in “${f.label}.”`;
      else if (f.type === "number" && f.required && !(Number(vals[f.name]) > 0))
        next[f.name] = "Please enter a number above 0.";
    });
    setErrs(next);
    const bad = fields.find((f) => next[f.name]);
    if (bad) {
      boxRef.current?.querySelector<HTMLElement>(`[name="${bad.name}"]`)?.focus();
      return;
    }
    onSubmit(vals);
  };

  return (
    <motion.div
      className="fixed inset-0 z-[60] grid place-items-center overflow-y-auto p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <button
        type="button"
        tabIndex={-1}
        aria-label="Close"
        className="fixed inset-0 cursor-default bg-[rgb(29_18_51/0.5)]"
        onClick={onClose}
      />
      <motion.form
        ref={boxRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-t`}
        noValidate
        onSubmit={send}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 10, transition: { duration: 0.15 } }}
        transition={{ duration: 0.3, ease: E_OUT }}
        className="relative my-6 grid w-full max-w-[520px] gap-5 rounded-[24px] bg-[var(--card)] p-6 text-[var(--foreground)] shadow-[var(--mh-pop)] sm:p-8"
      >
        <div className="flex items-start justify-between gap-4">
          <h2 id={`${id}-t`} className="t-title">
            {title}
          </h2>
          <button type="button" onClick={onClose} className="mh-btn mh-btn-quiet !min-h-[48px] !px-4">
            <X aria-hidden="true" />
            Close
          </button>
        </div>
        {fields.map((f) => (
          <label key={f.name} className="grid gap-2">
            <span className="t-label">
              {f.label}
              {f.required ? null : <span className="t-sec font-normal"> (optional)</span>}
            </span>
            {f.type === "select" ? (
              <select
                name={f.name}
                value={vals[f.name]}
                onChange={(e) => setVals((v) => ({ ...v, [f.name]: e.target.value }))}
                className="mh-input"
              >
                {f.options?.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            ) : (
              <input
                name={f.name}
                type={f.type}
                min={f.min}
                inputMode={f.type === "number" ? "numeric" : undefined}
                maxLength={80}
                value={vals[f.name]}
                aria-invalid={!!errs[f.name]}
                aria-describedby={errs[f.name] ? `${id}-${f.name}-e` : f.hint ? `${id}-${f.name}-h` : undefined}
                onChange={(e) => {
                  const v = e.target.value;
                  setVals((o) => ({ ...o, [f.name]: v }));
                  if (errs[f.name]) setErrs((o) => ({ ...o, [f.name]: "" }));
                }}
                className="mh-input"
              />
            )}
            {errs[f.name] ? (
              <span id={`${id}-${f.name}-e`} className="t-small font-semibold text-[var(--mh-red)]">
                {errs[f.name]}
              </span>
            ) : f.hint ? (
              <span id={`${id}-${f.name}-h`} className="t-small t-sec">
                {f.hint}
              </span>
            ) : null}
          </label>
        ))}
        <div className="mt-1 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="mh-btn mh-btn-secondary">
            Cancel
          </button>
          <button type="submit" className="mh-btn mh-btn-primary">
            <Check aria-hidden="true" />
            {submit}
          </button>
        </div>
      </motion.form>
    </motion.div>
  );
}

/* ---------------------------------------------------------------- settings */

function Switch({ on, label, desc, onToggle }: { on: boolean; label: string; desc: string; onToggle: () => void }) {
  const id = useId();
  return (
    <li className="flex items-center justify-between gap-5 py-5 first:pt-1 last:pb-1">
      <div className="min-w-0">
        <p id={`${id}-t`} className="t-label">
          {label}
        </p>
        <p id={`${id}-d`} className="t-small t-sec mt-1">
          {desc}
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-labelledby={`${id}-t`}
        aria-describedby={`${id}-d`}
        onClick={onToggle}
        className={`relative flex h-[40px] w-[96px] flex-none items-center rounded-full px-1 transition-colors ${on ? "bg-[var(--mh-accent)]" : "bg-[var(--border)] shadow-[inset_0_0_0_2px_var(--muted-foreground)]"}`}
      >
        <span
          className={`t-small absolute font-semibold ${on ? "left-3 text-[var(--mh-on-accent)]" : "right-3 text-[var(--foreground)]"}`}
          aria-hidden="true"
        >
          {on ? "On" : "Off"}
        </span>
        <motion.span
          aria-hidden="true"
          className="relative h-8 w-8 rounded-full bg-white shadow-[0_1px_3px_rgb(0_0_0/0.3)]"
          initial={false}
          animate={{ x: on ? 56 : 0 }}
          transition={{ duration: 0.25, ease: E_OUT }}
        />
      </button>
    </li>
  );
}

type SetTab = "display" | "notify" | "account";

function SettingsView({
  role,
  size,
  onSize,
  userName,
  userEmail,
  onSignOut,
  onToast,
}: {
  role: DashboardRole;
  size: TextSize;
  onSize: (s: TextSize) => void;
  userName: string;
  userEmail?: string;
  onSignOut?: () => void;
  onToast: (m: string) => void;
}) {
  const [tab, setTab] = useState<SetTab>("display");
  const switches =
    role === "admin"
      ? [
          { t: "A Volunteer Signs Up", d: "An email when someone signs up for a shift." },
          { t: "A Donation Is Logged", d: "An email when supplies are checked in." },
          { t: "Shifts Need People", d: "A reminder three days before an event that is short of volunteers." },
          { t: "Weekly Summary", d: "A short email every Monday morning." },
        ]
      : [
          { t: "Shift Reminders", d: "An email the day before each of your shifts." },
          { t: "New Events", d: "Hear about new outreaches when they are added." },
          { t: "Weekly Summary", d: "A short email every Monday morning." },
        ];
  const [sw, setSw] = useState<boolean[]>(() => switches.map((_, i) => i < 2));
  const tabs: { id: SetTab; label: string; icon: LucideIcon }[] = [
    { id: "display", label: "Text Size", icon: Type },
    { id: "notify", label: "Emails", icon: Bell },
    { id: "account", label: "My Account", icon: UserRound },
  ];
  const sizes: { id: TextSize; label: string }[] = [
    { id: 1, label: "Standard" },
    { id: 2, label: "Large" },
    { id: 3, label: "Largest" },
  ];

  return (
    <>
      <ViewHead
        title="Settings"
        sub="Make the dashboard easier to read, and choose which emails you get."
        id="mh-h-settings"
      />
      <div className="mh-set">
        <Card className="!p-2.5 md:self-start" label="Settings sections">
          <div role="tablist" aria-label="Settings sections" className="grid gap-1">
            {tabs.map((t) => {
              const on = t.id === tab;
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  aria-controls={`mh-pane-${t.id}`}
                  id={`mh-tab-${t.id}`}
                  onClick={() => setTab(t.id)}
                  className={`t-label relative flex min-h-[56px] items-center gap-3 rounded-2xl px-4 text-left transition-colors ${on ? "text-[var(--heading)]" : "font-medium hover:bg-[var(--muted)]"}`}
                >
                  {on ? (
                    <motion.span
                      layoutId="mh-set-pill"
                      className="absolute inset-0 rounded-2xl bg-[var(--mh-accent-soft)]"
                      transition={{ type: "spring", bounce: 0, duration: 0.35 }}
                    />
                  ) : null}
                  <Icon className="relative h-[1.2em] w-[1.2em] flex-none" strokeWidth={1.75} aria-hidden="true" />
                  <span className="relative">{t.label}</span>
                </button>
              );
            })}
          </div>
        </Card>

        <Card className="min-h-[360px]" label="Settings">
          <div role="tabpanel" id={`mh-pane-${tab}`} aria-labelledby={`mh-tab-${tab}`}>
            {tab === "display" ? (
              <div>
                <h2 className="t-title">Text Size</h2>
                <p className="t-body t-sec mt-1">
                  Choose the size that is most comfortable to read. The whole dashboard changes right away.
                </p>
                <div role="radiogroup" aria-label="Text size" className="mt-6 grid gap-3 sm:grid-cols-3">
                  {sizes.map((o) => {
                    const on = o.id === size;
                    return (
                      <button
                        key={o.id}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        onClick={() => onSize(o.id)}
                        className={`flex min-h-[120px] flex-col items-start justify-between rounded-[18px] p-4 text-left transition-colors ${
                          on
                            ? "bg-[var(--mh-accent-soft)] shadow-[inset_0_0_0_3px_var(--mh-accent)]"
                            : "bg-[var(--side)] shadow-[inset_0_0_0_2px_var(--border)] hover:bg-[var(--mh-accent-soft)]"
                        }`}
                      >
                        <span
                          className="font-semibold leading-none text-[var(--heading)]"
                          style={{ fontSize: o.id === 1 ? 26 : o.id === 2 ? 32 : 38 }}
                          aria-hidden="true"
                        >
                          Aa
                        </span>
                        <span className="t-label mt-3 flex w-full items-center justify-between gap-2">
                          {o.label}
                          {on ? (
                            <CircleCheck className="h-[1.2em] w-[1.2em] text-[var(--mh-accent)]" aria-hidden="true" />
                          ) : null}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <p className="t-small t-sec mt-6">
                  Tip: you can also press <b>Ctrl</b> and <b>+</b> (or <b>⌘</b> and <b>+</b> on a Mac) to zoom in.
                </p>
              </div>
            ) : tab === "notify" ? (
              <div>
                <h2 className="t-title">Emails</h2>
                <p className="t-body t-sec mt-1">Choose which emails Much Hope sends you.</p>
                <ul className="mt-4 divide-y divide-[var(--border)]">
                  {switches.map((s, i) => (
                    <Switch
                      key={s.t}
                      on={sw[i]}
                      label={s.t}
                      desc={s.d}
                      onToggle={() => {
                        setSw((a) => a.map((v, j) => (j === i ? !v : v)));
                        onToast(`“${s.t}” emails are now ${sw[i] ? "off" : "on"}.`);
                      }}
                    />
                  ))}
                </ul>
              </div>
            ) : (
              <div>
                <h2 className="t-title">My Account</h2>
                <div className="mt-5 flex items-center gap-4">
                  <Avatar name={userName} size={64} />
                  <div className="min-w-0">
                    <p className="t-head">{userName}</p>
                    {userEmail ? <p className="t-body t-sec break-all">{userEmail}</p> : null}
                    <p className="t-small t-sec">{role === "admin" ? "Much Hope Staff" : "Volunteer"}</p>
                  </div>
                </div>
                {onSignOut ? (
                  <button type="button" onClick={onSignOut} className="mh-btn mh-btn-secondary mt-6">
                    <LogOut aria-hidden="true" />
                    Sign Out
                  </button>
                ) : null}
              </div>
            )}
          </div>
        </Card>
      </div>
    </>
  );
}

/* -------------------------------------------------------------------- shell */

interface NavLink {
  label: string;
  icon: LucideIcon;
  view?: View;
  href?: string;
}

function navFor(role: DashboardRole): NavLink[] {
  return role === "admin"
    ? [
        { label: "Home", icon: House, view: "home" },
        { label: "To-Do List", icon: ListChecks, view: "todo" },
        { label: "Calendar", icon: CalendarDays, view: "calendar" },
        { label: "Settings", icon: Settings, view: "settings" },
        { label: "Public Website", icon: Globe, href: "/" },
      ]
    : [
        { label: "Home", icon: House, view: "home" },
        { label: "Calendar", icon: CalendarDays, view: "calendar" },
        { label: "Find a Shift", icon: HeartHandshake, href: "/events" },
        { label: "Donate", icon: HandHeart, href: "/get-involved#give" },
        { label: "Settings", icon: Settings, view: "settings" },
        { label: "Public Website", icon: Globe, href: "/" },
      ];
}

function NavItem({ n, view, onGo, onDone }: { n: NavLink; view: View; onGo: (v: View) => void; onDone?: () => void }) {
  const on = !!n.view && n.view === view;
  const Icon = n.icon;
  const cls = `relative flex min-h-[56px] w-full items-center gap-4 rounded-2xl px-4 text-left text-[calc(18px*var(--s))] leading-tight transition-colors ${
    on
      ? "bg-[var(--mh-accent-soft)] font-semibold text-[var(--heading)]"
      : "font-medium text-[var(--foreground)] hover:bg-[var(--muted)]"
  }`;
  const inner = (
    <>
      <Icon className="h-[1.3em] w-[1.3em] flex-none" strokeWidth={1.75} aria-hidden="true" />
      <span className="min-w-0 flex-1">{n.label}</span>
    </>
  );
  if (n.href)
    return (
      <Link href={n.href} className={cls} onClick={onDone}>
        {inner}
      </Link>
    );
  return (
    <button
      type="button"
      aria-current={on ? "page" : undefined}
      className={cls}
      onClick={() => {
        if (n.view) onGo(n.view);
        onDone?.();
      }}
    >
      {inner}
    </button>
  );
}

function Sidebar({
  role,
  view,
  onGo,
  onSignOut,
}: {
  role: DashboardRole;
  view: View;
  onGo: (v: View) => void;
  onSignOut?: () => void;
}) {
  return (
    <aside
      aria-label="Main menu"
      className="mh-scroll sticky top-0 hidden h-[100dvh] w-[calc(280px+((var(--s)-1)*120px))] flex-none flex-col overflow-y-auto border-r border-[var(--border)] bg-[var(--side)] lg:flex"
    >
      <div className="border-b border-[var(--border)] px-6 pb-5 pt-6">
        <img src="/color-logo.png" alt="Much Hope" className="h-[52px] w-auto" />
        <p className="mt-2 text-[calc(14px*var(--s))] font-medium uppercase tracking-[0.14em] text-[var(--mh-gold-text)]">
          {role === "admin" ? "Staff Dashboard" : "Volunteer Dashboard"}
        </p>
      </div>
      <nav aria-label="Dashboard" className="px-3 pt-5">
        <ul className="grid gap-1.5">
          {navFor(role).map((n) => (
            <li key={n.label}>
              <NavItem n={n} view={view} onGo={onGo} />
            </li>
          ))}
        </ul>
      </nav>
      {onSignOut ? (
        <div className="mt-auto px-3 pb-5 pt-6">
          <button
            type="button"
            onClick={onSignOut}
            className="flex min-h-[56px] w-full items-center gap-4 rounded-2xl px-4 text-left text-[calc(18px*var(--s))] font-medium transition-colors hover:bg-[var(--muted)]"
          >
            <LogOut className="h-[1.3em] w-[1.3em]" strokeWidth={1.75} aria-hidden="true" />
            Sign Out
          </button>
        </div>
      ) : null}
    </aside>
  );
}

function TabBar({
  role,
  view,
  onGo,
  onSignOut,
}: {
  role: DashboardRole;
  view: View;
  onGo: (v: View) => void;
  onSignOut?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const moreRef = useRef<HTMLButtonElement | null>(null);
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const all = navFor(role);
  const main = all.filter((n) => n.view && n.view !== "settings");
  const rest = all.filter((n) => !main.includes(n));
  const moreOn = view === "settings";

  useEffect(() => {
    if (!open) return;
    sheetRef.current?.querySelector<HTMLElement>("a,button")?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        moreRef.current?.focus();
      }
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [open]);

  const cell = (on: boolean) =>
    `relative flex min-h-[64px] w-full flex-col items-center justify-center gap-1 rounded-[20px] text-[calc(15px*var(--s))] leading-none transition-colors ${on ? "font-semibold text-[var(--heading)]" : "font-medium hover:bg-[var(--muted)]"}`;
  const pill = (
    <motion.span
      layoutId="mh-tab-pill"
      className="absolute inset-0 rounded-[20px] bg-[var(--mh-accent-soft)]"
      transition={{ type: "spring", bounce: 0, duration: 0.35 }}
    />
  );

  return (
    <div className="lg:hidden">
      <AnimatePresence>
        {open ? (
          <>
            <motion.button
              key="scrim"
              type="button"
              tabIndex={-1}
              aria-label="Close menu"
              onClick={() => setOpen(false)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[39] cursor-default bg-[rgb(29_18_51/0.45)]"
            />
            <motion.div
              key="sheet"
              ref={sheetRef}
              role="dialog"
              aria-modal="true"
              aria-label="Menu"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12, transition: { duration: 0.15 } }}
              transition={{ type: "spring", bounce: 0, duration: 0.35 }}
              className="mh-scroll fixed inset-x-3 bottom-[calc(96px+env(safe-area-inset-bottom))] z-[41] mx-auto max-h-[70vh] max-w-[440px] overflow-y-auto rounded-[24px] bg-[var(--side)] p-3 shadow-[var(--mh-pop)]"
            >
              <div className="flex items-center justify-between px-2 pb-2">
                <p className="t-head">Menu</p>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="mh-btn mh-btn-quiet !min-h-[48px] !px-4"
                >
                  <X aria-hidden="true" />
                  Close
                </button>
              </div>
              <ul className="grid gap-1">
                {rest.map((n) => (
                  <li key={n.label}>
                    <NavItem n={n} view={view} onGo={onGo} onDone={() => setOpen(false)} />
                  </li>
                ))}
                {onSignOut ? (
                  <li>
                    <button
                      type="button"
                      onClick={onSignOut}
                      className="flex min-h-[56px] w-full items-center gap-4 rounded-2xl px-4 text-left text-[calc(18px*var(--s))] font-medium hover:bg-[var(--muted)]"
                    >
                      <LogOut className="h-[1.3em] w-[1.3em]" strokeWidth={1.75} aria-hidden="true" />
                      Sign Out
                    </button>
                  </li>
                ) : null}
              </ul>
            </motion.div>
          </>
        ) : null}
      </AnimatePresence>
      <nav
        aria-label="Main menu"
        className="fixed inset-x-0 bottom-3 z-40 flex justify-center px-3 pb-[env(safe-area-inset-bottom)]"
      >
        <ul
          className="grid w-full max-w-[520px] gap-1 rounded-[26px] bg-[var(--side)] p-1.5 shadow-[0_0_0_1px_var(--border),0_18px_40px_-14px_rgb(36_19_74/0.35)]"
          style={{ gridTemplateColumns: `repeat(${main.length + 1},minmax(0,1fr))` }}
        >
          {main.map((n) => {
            const on = n.view === view;
            const Icon = n.icon;
            return (
              <li key={n.label}>
                <button
                  type="button"
                  aria-current={on ? "page" : undefined}
                  onClick={() => n.view && onGo(n.view)}
                  className={cell(on)}
                >
                  {on ? pill : null}
                  <Icon className="relative h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
                  <span className="relative">{n.label === "To-Do List" ? "To-Do" : n.label}</span>
                </button>
              </li>
            );
          })}
          <li>
            <button
              ref={moreRef}
              type="button"
              aria-haspopup="dialog"
              aria-expanded={open}
              onClick={() => setOpen((o) => !o)}
              className={cell(moreOn)}
            >
              {moreOn ? pill : null}
              <Menu className="relative h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
              <span className="relative">Menu</span>
            </button>
          </li>
        </ul>
      </nav>
    </div>
  );
}

function UpdatesTray({
  notes,
  onRead,
  onOpen,
  onClose,
  anchorRef,
}: {
  notes: Notice[];
  onRead: () => void;
  onOpen: (n: Notice) => void;
  onClose: () => void;
  anchorRef: RefObject<HTMLButtonElement | null>;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>("button")?.focus();
    const away = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node) && !anchorRef.current?.contains(e.target as Node)) onClose();
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        anchorRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", key);
    };
  }, [onClose, anchorRef]);
  return (
    <motion.div
      ref={ref}
      role="dialog"
      aria-label="Updates"
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4, transition: { duration: 0.12 } }}
      transition={{ duration: 0.25, ease: E_OUT }}
      className="fixed inset-x-3 top-[88px] z-50 rounded-[22px] bg-[var(--card)] p-4 shadow-[var(--mh-pop)] sm:absolute sm:inset-x-auto sm:right-0 sm:top-[calc(100%+12px)] sm:w-[420px]"
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-1">
        <p className="t-head">Updates</p>
        <button
          type="button"
          onClick={onRead}
          className="t-label min-h-[44px] rounded-xl px-2 underline underline-offset-4"
        >
          Mark All as Read
        </button>
      </div>
      <ul className="grid gap-1">
        {notes.map((n) => (
          <li key={n.id}>
            <button
              type="button"
              onClick={() => onOpen(n)}
              className={`flex w-full items-start gap-3 rounded-2xl p-3 text-left transition-colors hover:bg-[var(--muted)] ${n.unread ? "bg-[var(--mh-accent-soft)]" : ""}`}
            >
              <span
                aria-hidden="true"
                className={`mt-[0.45em] h-3 w-3 flex-none rounded-full ${n.unread ? "bg-[var(--mh-accent)]" : "bg-transparent"}`}
              />
              <span>
                <span className="t-body block">{n.text}</span>
                <span className="t-small t-sec block">
                  {n.ago}
                  {n.unread ? " · New" : ""}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </motion.div>
  );
}

/* --------------------------------------------------------------- component */

export default function MuchHopeDashboard({
  userName = "Friend",
  userEmail,
  role = "volunteer",
  onSignOut,
  sampleData = true,
  className = "",
}: MuchHopeDashboardProps) {
  const [today] = useState(noon);
  const [view, setView] = useState<View>("home");
  const [size, setSize] = useState<TextSize>(1);
  const [events, setEvents] = useState<CalEvent[]>(() => buildEvents(today));
  const [mine, setMine] = useState<string[]>(MY_SHIFTS);
  const [tasks, setTasks] = useState<Task[]>(() => buildTasks(today));
  const [signups] = useState<Signup[]>(SEED_SIGNUPS);
  const [supplies, setSupplies] = useState<Supply[]>(SEED_SUPPLIES);
  const [donations, setDonations] = useState<Donation[]>(SEED_DONATIONS);
  const [pledges] = useState<Pledge[]>(() => [
    { id: "p1", what: "pairs of men's socks", qty: 20, dropped: false },
    { id: "p2", what: "hand-knit scarves", qty: 10, dropped: true },
    { id: "p3", what: "gift for a child (girl, age 7)", qty: 1, dropped: false },
  ]);
  const [selected, setSelected] = useState(() => iso(today));
  const [dialog, setDialog] = useState<DialogKind | null>(null);
  const [toast, setToast] = useState<{ id: number; msg: string } | null>(null);
  const [notes, setNotes] = useState<Notice[]>(NOTICES[role]);
  const [tray, setTray] = useState(false);
  const bellRef = useRef<HTMLButtonElement | null>(null);
  const reduce = useReducedMotion();

  const firstName = userName.trim().split(/\s+/)[0] || "Friend";
  const unread = notes.filter((n) => n.unread).length;

  useEffect(() => {
    try {
      const v = Number(window.localStorage.getItem(SIZE_KEY));
      if (v === 1 || v === 2 || v === 3) setSize(v);
    } catch {
      /* storage unavailable: keep the default size */
    }
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 8000);
    return () => window.clearTimeout(t);
  }, [toast]);

  const say = (msg: string) => setToast({ id: Date.now(), msg });

  const go = (v: View) => {
    setTray(false);
    setView(v);
    window.scrollTo({ top: 0 });
  };

  const openDate = (k: string) => {
    setSelected(k);
    go("calendar");
  };

  const changeSize = (s: TextSize) => {
    setSize(s);
    try {
      window.localStorage.setItem(SIZE_KEY, String(s));
    } catch {
      /* not saved; still applies for this visit */
    }
    say(`Text size set to ${s === 1 ? "Standard" : s === 2 ? "Large" : "Largest"}.`);
  };

  const signUp = (e: CalEvent) => {
    if (mine.includes(e.id)) return;
    setMine((m) => [...m, e.id]);
    setEvents((es) => es.map((x) => (x.id === e.id ? { ...x, filled: x.filled + 1 } : x)));
    say(`You are signed up for ${e.title} on ${fmtDow.format(dayOffset(today, e.d))}. Thank you!`);
  };

  const cancel = (e: CalEvent) => {
    setMine((m) => m.filter((id) => id !== e.id));
    setEvents((es) => es.map((x) => (x.id === e.id ? { ...x, filled: Math.max(0, x.filled - 1) } : x)));
    say(`Thanks for telling us. Your spot at ${e.title} is open for someone else.`);
  };

  const toggleTask = (id: string) => {
    const t = tasks.find((x) => x.id === id);
    setTasks((ts) => ts.map((x) => (x.id === id ? { ...x, done: !x.done } : x)));
    if (t) say(t.done ? `“${t.title}” is back on the list.` : `Well done! “${t.title}” is finished.`);
  };

  const dialogs: Record<DialogKind, { title: string; submit: string; fields: Field[] }> = {
    event: {
      title: "Add an Event",
      submit: "Add Event",
      fields: [
        {
          name: "title",
          label: "Event name",
          type: "text",
          value: "",
          required: true,
          hint: "For example: Hot Meal at St. James Park",
        },
        {
          name: "date",
          label: "Date",
          type: "date",
          value: iso(dayOffset(today, untilDow(today, 6) + 14)),
          min: iso(today),
          required: true,
        },
        { name: "from", label: "Start time", type: "time", value: "09:00", required: true },
        { name: "place", label: "Location", type: "text", value: ST_JAMES.place, required: true },
        { name: "needed", label: "Volunteers needed", type: "number", value: "16", min: "1", required: true },
      ],
    },
    donation: {
      title: "Log a Donation",
      submit: "Log Donation",
      fields: [
        {
          name: "from",
          label: "Who gave it?",
          type: "text",
          value: "",
          required: true,
          hint: "A first name and last initial, or a group name",
        },
        {
          name: "what",
          label: "What was given?",
          type: "select",
          value: supplies[0].item,
          options: supplies.map((s) => s.item),
        },
        { name: "qty", label: "How many?", type: "number", value: "", min: "1", required: true },
      ],
    },
    task: {
      title: "Add a Job",
      submit: "Add Job",
      fields: [
        {
          name: "title",
          label: "What needs doing?",
          type: "text",
          value: "",
          required: true,
          hint: "For example: Buy paper plates for Saturday",
        },
        { name: "who", label: "Who will do it?", type: "select", value: "You", options: ["You", ...NAMES.slice(0, 8)] },
        {
          name: "due",
          label: "When is it due?",
          type: "select",
          value: "This week",
          options: ["Tomorrow", "This week", "Next week"],
        },
      ],
    },
  };

  const submit = (kind: DialogKind, v: Record<string, string>) => {
    setDialog(null);
    if (kind === "event") {
      const title = v.title.trim().slice(0, 80);
      const d = Math.max(0, daysBetween(today, parseIso(v.date || iso(today))));
      const [h, m] = (v.from || "09:00").split(":").map(Number);
      const to = `${String(Math.min(23, h + 3)).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
      const needed = Math.max(1, Math.min(200, Math.round(Number(v.needed) || 16)));
      setEvents((es) =>
        [
          ...es,
          {
            id: `e${Date.now()}`,
            d,
            from: v.from || "09:00",
            to,
            title,
            kind: "outreach" as Kind,
            place: v.place.trim() || "To be decided",
            filled: 0,
            needed,
            bring: ["Closed-toe shoes"],
          },
        ].sort((a, b) => a.d - b.d || a.from.localeCompare(b.from)),
      );
      say(`“${title}” was added to the calendar.`);
    } else if (kind === "donation") {
      const from = v.from.trim().slice(0, 60);
      const qty = Math.max(1, Math.min(10000, Math.round(Number(v.qty) || 1)));
      setDonations((ds) => [{ id: `d${Date.now()}`, when: "Just now", from, what: v.what, qty }, ...ds].slice(0, 6));
      setSupplies((ss) => ss.map((s) => (s.item === v.what ? { ...s, have: s.have + qty } : s)));
      say(`Logged ${qty} ${v.what.toLowerCase()} from ${from.replace(/\.$/, "")}. Thank you!`);
    } else {
      const title = v.title.trim().slice(0, 80);
      const due = v.due === "Tomorrow" ? 1 : v.due === "Next week" ? 9 : 5;
      setTasks((ts) => [{ id: `t${Date.now()}`, title, due, who: v.who || "You", done: false }, ...ts]);
      say(`“${title}” was added to the to-do list.`);
      if (view !== "todo") go("todo");
    }
  };

  // The volunteer view has no to-do list.
  const shown: View = role === "volunteer" && view === "todo" ? "home" : view;

  return (
    <MotionConfig reducedMotion="user">
      <div className={`mh-root w-full ${className}`} data-size={size}>
        <style>{STYLE}</style>
        <a
          href="#mh-main"
          className="t-label sr-only z-[80] rounded-xl bg-[var(--card)] px-4 py-3 focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          Skip to main content
        </a>
        <div className="flex min-h-[100dvh] w-full">
          <Sidebar role={role} view={shown} onGo={go} onSignOut={onSignOut} />

          <div className="flex min-w-0 flex-1 flex-col">
            <header className="relative z-30 mx-auto flex w-full max-w-[1320px] items-center gap-3 px-4 pt-4 sm:px-6 lg:px-10 lg:pt-6">
              <img src="/color-logo.png" alt="Much Hope" className="h-11 w-auto lg:hidden" />
              <p className="t-body t-sec hidden lg:block">{fmtToday.format(today)}</p>
              <div className="ml-auto flex items-center gap-2">
                <div className="sm:relative">
                  <button
                    ref={bellRef}
                    type="button"
                    onClick={() => setTray((o) => !o)}
                    aria-expanded={tray}
                    aria-haspopup="dialog"
                    className="mh-btn mh-btn-secondary relative !px-4"
                  >
                    <Bell aria-hidden="true" />
                    <span>Updates</span>
                    {unread ? (
                      <span className="grid min-w-[1.6em] place-items-center rounded-full bg-[var(--mh-gold)] px-1.5 text-[calc(15px*var(--s))] font-semibold leading-[1.6em] text-[#1f1a2b]">
                        {unread}
                        <span className="sr-only"> new</span>
                      </span>
                    ) : null}
                  </button>
                  <AnimatePresence>
                    {tray ? (
                      <UpdatesTray
                        notes={notes}
                        anchorRef={bellRef}
                        onClose={() => setTray(false)}
                        onRead={() => setNotes((ns) => ns.map((n) => ({ ...n, unread: false })))}
                        onOpen={(n) => {
                          setNotes((ns) => ns.map((x) => (x.id === n.id ? { ...x, unread: false } : x)));
                          go(n.view);
                        }}
                      />
                    ) : null}
                  </AnimatePresence>
                </div>
                <button
                  type="button"
                  onClick={() => go("settings")}
                  className="hidden items-center gap-3 rounded-full py-1 pl-1 pr-3 hover:bg-[var(--mh-accent-soft)] sm:flex"
                  aria-label={`Settings for ${userName}`}
                >
                  <Avatar name={userName} size={46} />
                  <span className="t-label hidden max-w-[180px] truncate md:block">{firstName}</span>
                </button>
              </div>
            </header>

            <main
              id="mh-main"
              tabIndex={-1}
              aria-labelledby={`mh-h-${shown}`}
              className="mx-auto w-full min-w-0 max-w-[1320px] flex-1 px-4 pb-32 pt-6 outline-none sm:px-6 lg:px-10 lg:pb-12 lg:pt-8"
            >
              <AnimatePresence mode="wait" initial={!reduce}>
                <motion.div key={shown} variants={viewV} initial="hidden" animate="show" exit="exit">
                  {shown === "home" ? (
                    <HomeView
                      role={role}
                      firstName={firstName}
                      today={today}
                      events={events}
                      mine={mine}
                      signups={signups}
                      tasks={tasks}
                      supplies={supplies}
                      donations={donations}
                      pledges={pledges}
                      sampleData={sampleData}
                      onDialog={setDialog}
                      onOpenDate={openDate}
                      onGo={go}
                      onSignUp={signUp}
                      onCancel={cancel}
                    />
                  ) : shown === "todo" ? (
                    <TodoView tasks={tasks} onToggle={toggleTask} onDialog={setDialog} />
                  ) : shown === "calendar" ? (
                    <CalendarView
                      today={today}
                      events={events}
                      mine={role === "volunteer" ? mine : []}
                      selected={selected}
                      setSelected={setSelected}
                      role={role}
                      onSignUp={signUp}
                    />
                  ) : (
                    <SettingsView
                      role={role}
                      size={size}
                      onSize={changeSize}
                      userName={userName}
                      userEmail={userEmail}
                      onSignOut={onSignOut}
                      onToast={say}
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            </main>
          </div>
        </div>

        <TabBar role={role} view={shown} onGo={go} onSignOut={onSignOut} />

        <AnimatePresence>
          {dialog ? (
            <Dialog
              key={dialog}
              title={dialogs[dialog].title}
              submit={dialogs[dialog].submit}
              fields={dialogs[dialog].fields}
              onClose={() => setDialog(null)}
              onSubmit={(v) => submit(dialog, v)}
            />
          ) : null}
        </AnimatePresence>

        <div
          aria-live="polite"
          className="pointer-events-none fixed inset-x-0 bottom-[100px] z-[70] flex justify-center px-4 lg:bottom-8"
        >
          <AnimatePresence>
            {toast ? (
              <motion.div
                key={toast.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8, transition: { duration: 0.2 } }}
                transition={{ type: "spring", bounce: 0, duration: 0.35 }}
                className="mh-on-purple pointer-events-auto flex max-w-[640px] items-center gap-3 rounded-[20px] bg-[#24134a] py-2 pl-5 pr-2 text-white shadow-[0_18px_44px_-14px_rgb(29_18_51/0.7)]"
              >
                <CircleCheck className="h-6 w-6 flex-none text-[var(--mh-gold)]" aria-hidden="true" />
                <p className="t-body flex-1 py-2">{toast.msg}</p>
                <button
                  type="button"
                  onClick={() => setToast(null)}
                  className="t-label min-h-[48px] flex-none rounded-2xl px-4 hover:bg-white/10"
                >
                  OK
                </button>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </div>
    </MotionConfig>
  );
}
