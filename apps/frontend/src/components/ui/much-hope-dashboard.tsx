"use client";

/*
  Much Hope dashboard: the signed-in home for the owner, admins and volunteers.

  Built for Much Hope:
  brand purple and gold, Apple Human Interface Guidelines, and readability for
  older volunteers with low vision and little computer experience:

  - Body text is 18px and nothing is smaller than 16px. Settings > Text size
    enlarges everything by 20% or 40%, and the choice is remembered.
  - Every control is at least 48px tall, and buttons are labelled in words.
  - Colors pass WCAG AA (body text 9:1 or better). Gold is only used as a fill
    behind dark text, or on purple, never as text on white.
  - Status is shown with words and icons, never color alone.
  - Light and dark follow the computer's own setting (no separate switch).
  - Motion is short and turns off when "Reduce motion" is on.

  The numbers are sample data until the dashboard is connected to MongoDB.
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
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Clock,
  Globe,
  HandHeart,
  HeartHandshake,
  House,
  Info,
  ListChecks,
  LogOut,
  MapPin,
  Menu,
  Play,
  Plus,
  RotateCcw,
  Search,
  Settings,
  Type,
  UserPlus,
  UserRound,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";

/* ------------------------------------------------------------------ types */

export type DashboardRole = "admin" | "volunteer";
type View = "home" | "todo" | "calendar" | "settings";
type TextSize = 1 | 2 | 3;
type Kind = "outreach" | "packing" | "training" | "meeting" | "deadline";
type Status = "todo" | "doing" | "done";
type Category = "Food" | "Clothing" | "Hygiene" | "Outreach" | "Office";
type SignupState = "confirmed" | "signed" | "needs";

interface Person {
  id: string;
  name: string;
  tint: string;
}

interface CalEvent {
  id: string;
  d: number; // days from today
  from: string;
  to: string;
  title: string;
  kind: Kind;
  place: string;
  filled: number;
  needed: number;
}

interface Task {
  id: string;
  title: string;
  cat: Category;
  urgent: boolean;
  status: Status;
  due: number;
  who: string[];
}

interface Signup {
  id: string;
  name: string;
  tint: string;
  eventId: string;
  state: SignupState;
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
  /** "admin" sees the management tools; "volunteer" sees their own shifts. */
  role?: DashboardRole;
  /** Called by the Sign Out buttons. */
  onSignOut?: () => void;
  /** Shows the "sample numbers" note. Turn off once real data is wired in. */
  sampleData?: boolean;
  className?: string;
}

/* ------------------------------------------------------------------- data */

const ME = "me";

const PEOPLE: Person[] = [
  { id: ME, name: "You", tint: "#ffe9ac" },
  { id: "ml", name: "Maria Lopez", tint: "#e6dcf5" },
  { id: "jn", name: "James Nguyen", tint: "#fde2c4" },
  { id: "lp", name: "Linda Park", tint: "#d6ecd9" },
  { id: "dc", name: "David Chen", tint: "#d7e3f7" },
  { id: "gk", name: "Grace Kim", tint: "#f8d7dc" },
  { id: "so", name: "Samuel Ortiz", tint: "#f5e6c8" },
  { id: "rp", name: "Ruth Patel", tint: "#dcd3ef" },
];

const SEED_EVENTS: CalEvent[] = [
  { id: "e1", d: 0, from: "10:00", to: "10:45", title: "Volunteer team check-in", kind: "meeting", place: "Phone call", filled: 6, needed: 6 },
  { id: "e2", d: 1, from: "16:00", to: "18:00", title: "Hygiene kit packing night", kind: "packing", place: "Community Center, Room B", filled: 9, needed: 12 },
  { id: "e3", d: 3, from: "09:00", to: "12:00", title: "Saturday Food Outreach", kind: "outreach", place: "St. James Park, San Jose", filled: 18, needed: 24 },
  { id: "e4", d: 6, from: "18:00", to: "19:00", title: "New volunteer orientation", kind: "training", place: "Community Center, Room A", filled: 7, needed: 15 },
  { id: "e5", d: 10, from: "09:00", to: "12:00", title: "Winter clothing drive", kind: "outreach", place: "Guadalupe River Park", filled: 11, needed: 20 },
  { id: "e6", d: 12, from: "17:00", to: "17:30", title: "Donation drop-off deadline", kind: "deadline", place: "Much Hope storage unit", filled: 0, needed: 0 },
  { id: "e7", d: 17, from: "09:00", to: "12:00", title: "Saturday Food Outreach", kind: "outreach", place: "St. James Park, San Jose", filled: 6, needed: 24 },
  { id: "e8", d: 24, from: "11:00", to: "14:00", title: "Holiday meal service", kind: "outreach", place: "St. James Park, San Jose", filled: 4, needed: 30 },
  { id: "e9", d: -4, from: "09:00", to: "12:00", title: "Saturday Food Outreach", kind: "outreach", place: "St. James Park, San Jose", filled: 22, needed: 24 },
  { id: "e10", d: -6, from: "16:00", to: "18:00", title: "Hygiene kit packing night", kind: "packing", place: "Community Center, Room B", filled: 12, needed: 12 },
];

const SEED_TASKS: Task[] = [
  { id: "t1", title: "Confirm the park permit with the city", cat: "Outreach", urgent: true, status: "todo", due: 1, who: [ME] },
  { id: "t2", title: "Buy 200 bottles of water for Saturday", cat: "Food", urgent: true, status: "todo", due: 2, who: ["jn"] },
  { id: "t3", title: "Call new volunteers to welcome them", cat: "Office", urgent: false, status: "todo", due: 5, who: [ME, "rp"] },
  { id: "t4", title: "Post outreach photos to the website", cat: "Office", urgent: false, status: "todo", due: 7, who: ["dc"] },
  { id: "t5", title: "Pack 150 hygiene kits", cat: "Hygiene", urgent: true, status: "doing", due: 1, who: ["lp", "gk"] },
  { id: "t6", title: "Sort donated winter jackets by size", cat: "Clothing", urgent: false, status: "doing", due: 4, who: ["so", ME] },
  { id: "t7", title: "Pick up bread donation from the bakery", cat: "Food", urgent: false, status: "done", due: -1, who: ["ml"] },
  { id: "t8", title: "Print sign-in sheets", cat: "Office", urgent: false, status: "done", due: -2, who: [ME] },
];

const SEED_SIGNUPS: Signup[] = [
  { id: "s1", name: "Maria Lopez", tint: "#e6dcf5", eventId: "e3", state: "confirmed" },
  { id: "s2", name: "James Nguyen", tint: "#fde2c4", eventId: "e3", state: "confirmed" },
  { id: "s3", name: "Linda Park", tint: "#d6ecd9", eventId: "e2", state: "signed" },
  { id: "s4", name: "Samuel Ortiz", tint: "#f5e6c8", eventId: "e4", state: "signed" },
  { id: "s5", name: "Ruth Patel", tint: "#dcd3ef", eventId: "", state: "needs" },
];

const NOTICES: Notice[] = [
  { id: "n1", text: "Maria Lopez signed up for Saturday Food Outreach.", ago: "5 minutes ago", unread: true, view: "calendar" },
  { id: "n2", text: "Linda Park started “Pack 150 hygiene kits.”", ago: "1 hour ago", unread: true, view: "todo" },
  { id: "n3", text: "The holiday meal service still needs 26 volunteers.", ago: "Yesterday", unread: false, view: "calendar" },
];

const WEEK = [
  { day: "Mon", full: "Monday", n: 4 },
  { day: "Tue", full: "Tuesday", n: 9 },
  { day: "Wed", full: "Wednesday", n: 6 },
  { day: "Thu", full: "Thursday", n: 12 },
  { day: "Fri", full: "Friday", n: 7 },
  { day: "Sat", full: "Saturday", n: 22 },
  { day: "Sun", full: "Sunday", n: 3 },
];

const KINDS: Record<Kind, string> = {
  outreach: "Outreach",
  packing: "Packing",
  training: "Training",
  meeting: "Meeting",
  deadline: "Deadline",
};

const STATUSES: { id: Status; label: string; empty: string }[] = [
  { id: "todo", label: "To Do", empty: "Nothing waiting. Nice work." },
  { id: "doing", label: "In Progress", empty: "Nothing in progress right now." },
  { id: "done", label: "Done", empty: "Finished jobs will show up here." },
];

const CATEGORIES: Category[] = ["Food", "Clothing", "Hygiene", "Outreach", "Office"];
const TINTS = ["#e6dcf5", "#fde2c4", "#d6ecd9", "#d7e3f7", "#f8d7dc", "#f5e6c8"];
const SIZE_KEY = "muchhope-dashboard-text-size";

/* ----------------------------------------------------------------- helpers */

const E_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

const noon = () => {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  return d;
};
const dayOffset = (base: Date, n: number) => {
  const d = new Date(base);
  d.setDate(d.getDate() + n);
  return d;
};
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const parseIso = (k: string) => new Date(`${k}T12:00:00`);
const daysBetween = (a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / 86400000);
const fmtMonth = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" });
const fmtDow = new Intl.DateTimeFormat("en-US", { weekday: "long" });
const fmtDowShort = new Intl.DateTimeFormat("en-US", { weekday: "short" });
const fmtDayLong = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric" });
const fmtFull = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
const fmtMon = new Intl.DateTimeFormat("en-US", { month: "short" });
const fmtToday = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric" });

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");

const time12 = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};

const whenLabel = (d: number, date: Date) => (d === 0 ? "Today" : d === 1 ? "Tomorrow" : fmtDow.format(date));

function dueLabel(t: Task) {
  if (t.status === "done") return { text: "Finished", late: false };
  if (t.due < 0) return { text: `${-t.due} ${-t.due === 1 ? "day" : "days"} late`, late: true };
  if (t.due === 0) return { text: "Due today", late: true };
  if (t.due === 1) return { text: "Due tomorrow", late: false };
  return { text: `Due in ${t.due} days`, late: false };
}

function greeting(d: Date) {
  const h = d.getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

/* ------------------------------------------------------------------ styles */

const STYLE = `
.mh-root{
  --s:1;
  --mh-purple:#402479; --mh-purple-deep:#2d1a4e; --mh-purple-soft:#efe9f8; --mh-purple-line:#cbbde4;
  --mh-gold:#e3af64; --mh-cream:#ffe9ac; --mh-cream-soft:#fff7e0;
  --background:#f4f1f6; --muted:#f8f6f7; --card:#ffffff; --foreground:#212121; --muted-foreground:#4a4552; --border:#ddd5e4;
  --mh-accent:#402479; --mh-on-accent:#ffffff; --mh-accent-soft:#efe9f8;
  --mh-green:#1d6b3a; --mh-green-bg:#e2f2e7; --mh-red:#a3242a; --mh-red-bg:#fbe8e8; --mh-amber:#7a4a06; --mh-amber-bg:#fff1d4;
  --mh-shadow:0 1px 2px rgb(45 26 78/.06),0 8px 24px -12px rgb(45 26 78/.16);
  --mh-pop:0 0 0 1px var(--border),0 28px 64px -20px rgb(45 26 78/.4);
  --mh-focus:#402479;
  --mh-side:#402479; --mh-side-deep:#2d1a4e;
  font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text","Helvetica Neue",Helvetica,Arial,sans-serif;
  font-size:calc(18px*var(--s));line-height:1.5;color:var(--foreground);background:var(--background);
  -webkit-font-smoothing:antialiased;font-variant-numeric:tabular-nums;color-scheme:light;
}
.mh-root[data-size="2"]{--s:1.2}
.mh-root[data-size="3"]{--s:1.4}
@media (prefers-color-scheme:dark){
  .mh-root{
    --mh-purple-soft:#2c2340; --mh-purple-line:#4a3d66; --mh-cream-soft:#2e2718;
    --background:#121016; --muted:#19161e; --card:#211c29; --foreground:#f3f0f6; --muted-foreground:#cbc4d4; --border:#3a3346;
    --mh-accent:#6b4bc4; --mh-on-accent:#ffffff; --mh-accent-soft:#2c2340;
    --mh-green:#8fd6a6; --mh-green-bg:rgb(143 214 166/.14); --mh-red:#f4a3a6; --mh-red-bg:rgb(244 163 166/.14); --mh-amber:#f1c27a; --mh-amber-bg:rgb(241 194 122/.14);
    --mh-shadow:0 1px 2px rgb(0 0 0/.4),0 12px 28px -16px rgb(0 0 0/.8);
    --mh-pop:0 0 0 1px var(--border),0 28px 64px -20px rgb(0 0 0/.85);
    --mh-focus:#e3af64; --mh-side:#2a1a4a; --mh-side-deep:#1d1233;
    color-scheme:dark;
  }
}
.mh-root *,.mh-root *::before,.mh-root *::after{box-sizing:border-box}
@layer base{
  .mh-root :is(h1,h2,h3,p,ul,ol){margin:0}
  .mh-root :is(ul,ol){padding:0;list-style:none}
  .mh-root button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer}
  .mh-root a{color:inherit;text-decoration:none}
  .mh-root img{display:block}
}
.mh-root :is(button,a,input,select,textarea,[tabindex]):focus-visible{outline:3px solid var(--mh-focus);outline-offset:3px}
.mh-root .mh-side :is(button,a):focus-visible,.mh-root .mh-on-purple :is(button,a):focus-visible{outline-color:#e3af64}

.t-display{font-size:calc(34px*var(--s));line-height:1.15;font-weight:700;letter-spacing:-.022em}
.t-title{font-size:calc(26px*var(--s));line-height:1.2;font-weight:700;letter-spacing:-.018em}
.t-head{font-size:calc(21px*var(--s));line-height:1.3;font-weight:650;letter-spacing:-.01em}
.t-body{font-size:calc(18px*var(--s));line-height:1.5}
.t-label{font-size:calc(17px*var(--s));line-height:1.35;font-weight:600}
.t-small{font-size:calc(16px*var(--s));line-height:1.45}
.t-stat{font-size:calc(46px*var(--s));line-height:1;font-weight:700;letter-spacing:-.03em}
.t-sec{color:var(--muted-foreground)}

.mh-card{background:var(--card);border-radius:22px;box-shadow:var(--mh-shadow);padding:22px}
@media (min-width:640px){.mh-card{padding:26px}}

.mh-btn{display:inline-flex;align-items:center;justify-content:center;gap:10px;min-height:52px;padding:10px 22px;border-radius:999px;font-weight:600;font-size:calc(17px*var(--s));line-height:1.25;text-align:center;transition:background-color .15s,box-shadow .15s,transform .1s}
.mh-btn:active{transform:scale(.98)}
.mh-btn svg{flex:none;width:calc(22px*var(--s));height:calc(22px*var(--s))}
.mh-btn-primary{background:var(--mh-accent);color:var(--mh-on-accent)}
.mh-btn-primary:hover{background:var(--mh-purple-deep)}
.mh-btn-secondary{background:var(--card);color:var(--foreground);box-shadow:inset 0 0 0 2px var(--mh-purple-line)}
.mh-btn-secondary:hover{background:var(--mh-accent-soft)}
.mh-btn-gold{background:var(--mh-gold);color:#212121}
.mh-btn-gold:hover{background:#efc283}
.mh-btn-quiet{background:var(--mh-accent-soft);color:var(--foreground)}
.mh-btn-quiet:hover{box-shadow:inset 0 0 0 2px var(--mh-purple-line)}
@media (prefers-color-scheme:dark){.mh-btn-primary:hover{background:#7a5bd2}}

.mh-input{width:100%;min-height:56px;border-radius:14px;border:2px solid var(--border);background:var(--muted);color:var(--foreground);padding:12px 16px;font:inherit;font-size:calc(18px*var(--s))}
.mh-input:focus-visible{border-color:var(--mh-focus);outline:none;box-shadow:0 0 0 3px color-mix(in srgb,var(--mh-focus) 25%,transparent)}
.mh-input[aria-invalid=true]{border-color:var(--mh-red)}

.mh-pill{display:inline-flex;align-items:center;gap:6px;border-radius:999px;padding:4px 12px;font-weight:600;font-size:calc(16px*var(--s));line-height:1.3;white-space:nowrap}
.mh-pill svg{width:calc(18px*var(--s));height:calc(18px*var(--s));flex:none}
.mh-ok{color:var(--mh-green);background:var(--mh-green-bg)}
.mh-warn{color:var(--mh-amber);background:var(--mh-amber-bg)}
.mh-bad{color:var(--mh-red);background:var(--mh-red-bg)}
.mh-info{color:var(--foreground);background:var(--mh-accent-soft)}

.mh-k-outreach{--c:#402479}.mh-k-packing{--c:#8a5a12}.mh-k-training{--c:#1d6b3a}.mh-k-meeting{--c:#1f4fa8}.mh-k-deadline{--c:#a3242a}
@media (prefers-color-scheme:dark){.mh-k-outreach{--c:#c3adf2}.mh-k-packing{--c:#f1c27a}.mh-k-training{--c:#8fd6a6}.mh-k-meeting{--c:#9db8f5}.mh-k-deadline{--c:#f4a3a6}}
.mh-evt{color:var(--c);background:color-mix(in srgb,var(--c) 12%,transparent)}
.mh-bar{box-shadow:inset 6px 0 0 var(--c)}

.mh-grid{display:grid;gap:16px;grid-template-columns:minmax(0,1fr);
  grid-template-areas:"nx" "s1" "s2" "s3" "s4" "pp" "ev" "wk" "gg" "dn"}
@media (min-width:520px){.mh-grid{grid-template-columns:repeat(2,minmax(0,1fr));grid-template-areas:"nx nx" "s1 s2" "s3 s4" "pp pp" "ev ev" "wk wk" "gg dn"}}
@media (min-width:900px){.mh-grid{gap:20px;grid-template-areas:"s1 s2" "s3 s4" "nx nx" "pp ev" "wk wk" "gg dn"}}
@media (min-width:1280px){
  .mh-root:not([data-size="3"]) .mh-grid{grid-template-columns:repeat(12,minmax(0,1fr));grid-template-areas:
    "s1 s1 s1 s2 s2 s2 s3 s3 s3 s4 s4 s4"
    "nx nx nx nx nx nx nx wk wk wk wk wk"
    "pp pp pp pp pp pp ev ev ev ev ev ev"
    "gg gg gg gg gg dn dn dn dn dn dn dn"}
}
.mh-board{display:grid;gap:16px;grid-template-columns:minmax(0,1fr);align-items:start}
@media (min-width:1024px){.mh-board{gap:20px;grid-template-columns:repeat(3,minmax(0,1fr))}}
.mh-cal{display:grid;gap:16px;grid-template-columns:minmax(0,1fr)}
@media (min-width:1180px){.mh-root:not([data-size="3"]) .mh-cal{gap:20px;grid-template-columns:minmax(0,1.7fr) minmax(320px,1fr);align-items:start}}
.mh-set{display:grid;gap:16px;grid-template-columns:minmax(0,1fr);align-items:start;max-width:1040px}
@media (min-width:900px){.mh-set{gap:20px;grid-template-columns:260px minmax(0,1fr)}}

.mh-scroll{scrollbar-width:thin;scrollbar-color:color-mix(in srgb,var(--muted-foreground) 45%,transparent) transparent}
@media (prefers-reduced-motion:reduce){.mh-root *,.mh-root *::before,.mh-root *::after{transition-duration:.01ms!important;animation:none!important}}
@media (prefers-contrast:more){.mh-root{--border:#6d6577;--muted-foreground:#2f2a36}.mh-card{box-shadow:0 0 0 2px var(--border)}}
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

function Avatar({ name, tint, size = 48 }: { name: string; tint: string; size?: number }) {
  return (
    <span
      aria-hidden="true"
      className="grid flex-none place-items-center rounded-full font-semibold text-[#2d1a4e]"
      style={{ width: `calc(${size}px * var(--s))`, height: `calc(${size}px * var(--s))`, background: tint, fontSize: `calc(${Math.round(size * 0.36)}px * var(--s))` }}
    >
      {initials(name)}
    </span>
  );
}

function Card({ children, className = "", area, label, labelledBy }: { children: ReactNode; className?: string; area?: string; label?: string; labelledBy?: string }) {
  return (
    <motion.section
      variants={cardV}
      aria-label={label}
      aria-labelledby={labelledBy}
      style={area ? { gridArea: area } : undefined}
      className={`mh-card relative min-w-0 ${className}`}
    >
      {children}
    </motion.section>
  );
}

function Highlight({ text, q }: { text: string; q: string }) {
  if (!q) return <>{text}</>;
  const i = text.toLowerCase().indexOf(q);
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <mark className="rounded-[4px] bg-[var(--mh-cream)] px-0.5 text-[#212121]">{text.slice(i, i + q.length)}</mark>
      {text.slice(i + q.length)}
    </>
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
      {children ? <div className="flex w-full flex-wrap gap-3 sm:w-auto [&>*]:flex-1 sm:[&>*]:flex-none">{children}</div> : null}
    </motion.div>
  );
}

function SampleNote() {
  return (
    <motion.p variants={cardV} className="t-small mb-6 flex items-start gap-3 rounded-2xl bg-[var(--mh-cream-soft)] px-4 py-3 text-[var(--foreground)] shadow-[inset_0_0_0_1.5px_var(--mh-gold)]">
      <Info className="mt-0.5 h-[1.2em] w-[1.2em] flex-none" aria-hidden="true" />
      <span>These are sample numbers for now. They will show Much Hope&rsquo;s real events and volunteers once the dashboard is connected to the database.</span>
    </motion.p>
  );
}

/* ----------------------------------------------------------- home view */

function StatCard({ area, title, value, note, tone = "plain" }: { area: string; title: string; value: string; note: string; tone?: "plain" | "attention" }) {
  return (
    <Card area={area} className={`flex min-h-[170px] flex-col ${tone === "attention" ? "!bg-[var(--mh-cream)] !text-[#212121]" : ""}`}>
      <h2 className="t-label">{title}</h2>
      <p className="t-stat mt-auto pt-4">{value}</p>
      <p className={`t-small mt-2 ${tone === "attention" ? "text-[#3d3420]" : "t-sec"}`}>{note}</p>
    </Card>
  );
}

function NextEventCard({ ev, today, role, onOpen }: { ev: CalEvent | undefined; today: Date; role: DashboardRole; onOpen: (k: string) => void }) {
  if (!ev) {
    return (
      <Card area="nx" label="Next event">
        <h2 className="t-head">No events coming up</h2>
        <p className="t-body t-sec mt-2">When a new outreach day is scheduled, it will appear here.</p>
      </Card>
    );
  }
  const date = dayOffset(today, ev.d);
  const open = Math.max(0, ev.needed - ev.filled);
  return (
    <motion.section
      variants={cardV}
      aria-labelledby="mh-next-h"
      style={{ gridArea: "nx" }}
      className="mh-on-purple relative min-w-0 overflow-hidden rounded-[22px] bg-[linear-gradient(150deg,var(--mh-side)_0%,var(--mh-side-deep)_100%)] p-[22px] text-white shadow-[var(--mh-shadow)] sm:p-[26px]"
    >
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
        <div className="grid w-[calc(96px*var(--s))] flex-none place-items-center rounded-[18px] bg-[var(--mh-gold)] px-3 py-3 text-center leading-none text-[#212121]" aria-hidden="true">
          <span className="t-label uppercase tracking-[0.06em]">{fmtMon.format(date)}</span>
          <span className="mt-1 text-[calc(44px*var(--s))] font-bold">{date.getDate()}</span>
          <span className="t-small mt-1 font-semibold">{fmtDowShort.format(date)}</span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="t-label text-[var(--mh-cream)]">{role === "admin" ? "Next outreach day" : "Your next shift"}</p>
          <h2 id="mh-next-h" className="t-title mt-1">
            {ev.title}
          </h2>
          <ul className="t-body mt-4 grid gap-2 text-white/90">
            <li className="flex items-start gap-3">
              <CalendarDays className="mt-[0.2em] h-[1.1em] w-[1.1em] flex-none" aria-hidden="true" />
              <span>
                {whenLabel(ev.d, date)}, {fmtDayLong.format(date)}
              </span>
            </li>
            <li className="flex items-start gap-3">
              <Clock className="mt-[0.2em] h-[1.1em] w-[1.1em] flex-none" aria-hidden="true" />
              <span>
                {time12(ev.from)} to {time12(ev.to)}
              </span>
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
            <motion.div className="h-full origin-left rounded-full bg-[var(--mh-gold)]" initial={{ scaleX: 0 }} animate={{ scaleX: ev.filled / ev.needed }} transition={{ duration: 0.8, ease: E_OUT, delay: 0.2 }} />
          </div>
        </div>
      ) : null}
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" className="mh-btn mh-btn-gold" onClick={() => onOpen(iso(date))}>
          See Event Details
          <ArrowRight aria-hidden="true" />
        </button>
        {role === "admin" ? (
          <Link href="/admin/manage-users" className="mh-btn bg-white/12 text-white shadow-[inset_0_0_0_2px_rgb(255_255_255/.45)] hover:bg-white/20">
            <Users aria-hidden="true" />
            See Who&rsquo;s Coming
          </Link>
        ) : null}
      </div>
    </motion.section>
  );
}

function WeekChart() {
  const max = Math.max(...WEEK.map((w) => w.n));
  const total = WEEK.reduce((a, w) => a + w.n, 0);
  const busiest = WEEK.reduce((a, w) => (w.n > a.n ? w : a));
  return (
    <Card area="wk" labelledBy="mh-week-h" className="flex flex-col">
      <h2 id="mh-week-h" className="t-head">
        Volunteers This Week
      </h2>
      <p className="t-body t-sec mt-1">
        {total} volunteer shifts in all. {busiest.full} is the busiest day.
      </p>
      <ol className="mt-6 grid min-h-[220px] flex-1 grid-cols-7 items-end gap-2 sm:gap-3" aria-label="Volunteer shifts by day">
        {WEEK.map((w, i) => {
          const top = w === busiest;
          return (
            <li key={w.day} className="grid h-full min-w-0 grid-rows-[auto_1fr_auto] items-end gap-2 text-center">
              <span className="t-label">{w.n}</span>
              <span className="relative flex h-full items-end">
                <motion.span
                  aria-hidden="true"
                  className={`block w-full origin-bottom rounded-t-[10px] rounded-b-[4px] ${top ? "bg-[var(--mh-accent)]" : "bg-[var(--mh-purple-line)]"}`}
                  style={{ height: `${Math.max(8, (w.n / max) * 100)}%` }}
                  initial={{ scaleY: 0 }}
                  animate={{ scaleY: 1 }}
                  transition={{ duration: 0.6, ease: E_OUT, delay: 0.15 + i * 0.04 }}
                />
              </span>
              <span className={`t-small ${top ? "font-bold" : "t-sec"}`}>
                <span aria-hidden="true">{w.day}</span>
                <span className="sr-only">{`${w.full}: ${w.n} volunteers`}</span>
              </span>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}

function ShiftGauge({ filled, needed }: { filled: number; needed: number }) {
  const pct = needed ? Math.round((filled / needed) * 100) : 0;
  const R = 80;
  const C = Math.PI * R;
  return (
    <Card area="gg" labelledBy="mh-gauge-h" className="flex flex-col">
      <h2 id="mh-gauge-h" className="t-head">
        Shifts Filled This Month
      </h2>
      <div className="relative mx-auto mt-4 w-full max-w-[300px]">
        <svg viewBox="0 0 200 112" className="h-auto w-full" aria-hidden="true">
          <path d="M20 100a80 80 0 0 1 160 0" fill="none" strokeWidth={22} strokeLinecap="round" style={{ stroke: "var(--mh-accent-soft)" }} />
          <motion.path
            d="M20 100a80 80 0 0 1 160 0"
            fill="none"
            strokeWidth={22}
            strokeLinecap="round"
            style={{ stroke: "var(--mh-accent)" }}
            strokeDasharray={C}
            initial={{ strokeDashoffset: C }}
            animate={{ strokeDashoffset: C * (1 - pct / 100) }}
            transition={{ duration: 1, ease: E_OUT, delay: 0.2 }}
          />
        </svg>
        <p className="absolute inset-x-0 bottom-0 text-center">
          <span className="t-stat block">{pct}%</span>
        </p>
      </div>
      <p className="t-body mt-4 text-center">
        <b>{filled}</b> of <b>{needed}</b> volunteer spots are filled.
      </p>
      <p className="t-small t-sec mt-1 text-center">{needed - filled} spots still need someone.</p>
    </Card>
  );
}

function EventList({ events, today, q, onOpen }: { events: CalEvent[]; today: Date; q: string; onOpen: (k: string) => void }) {
  return (
    <Card area="ev" labelledBy="mh-ev-h">
      <h2 id="mh-ev-h" className="t-head">
        Coming Up
      </h2>
      <ul className="mt-4 grid gap-2">
        {events.map((e) => {
          const d = dayOffset(today, e.d);
          return (
            <li key={e.id}>
              <button type="button" onClick={() => onOpen(iso(d))} className={`flex min-h-[64px] w-full items-center gap-4 rounded-2xl p-2.5 text-left transition-colors hover:bg-[var(--mh-accent-soft)] mh-k-${e.kind}`}>
                <span className="grid w-[calc(60px*var(--s))] flex-none place-items-center rounded-xl bg-[var(--mh-accent-soft)] py-2 leading-none" aria-hidden="true">
                  <span className="t-small font-semibold uppercase">{fmtMon.format(d)}</span>
                  <span className="mt-0.5 text-[calc(24px*var(--s))] font-bold">{d.getDate()}</span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="t-label block">
                    <Highlight text={e.title} q={q} />
                  </span>
                  <span className="t-small t-sec block">
                    {whenLabel(e.d, d)} at {time12(e.from)}
                  </span>
                </span>
                <ChevronRight className="h-6 w-6 flex-none text-[var(--muted-foreground)]" aria-hidden="true" />
                <span className="sr-only">, open in calendar</span>
              </button>
            </li>
          );
        })}
      </ul>
      {events.length === 0 ? <p className="t-body t-sec mt-3">No events match your search.</p> : null}
    </Card>
  );
}

const SIGNUP: Record<SignupState, { text: string; cls: string; icon: LucideIcon }> = {
  confirmed: { text: "Confirmed", cls: "mh-ok", icon: CircleCheck },
  signed: { text: "Signed up", cls: "mh-info", icon: Check },
  needs: { text: "Needs a shift", cls: "mh-warn", icon: Info },
};

function SignupList({ signups, events, q, onAdd }: { signups: Signup[]; events: CalEvent[]; q: string; onAdd: () => void }) {
  return (
    <Card area="pp" labelledBy="mh-pp-h">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="mh-pp-h" className="t-head">
          Recent Volunteer Sign-Ups
        </h2>
        <button type="button" className="mh-btn mh-btn-quiet" onClick={onAdd}>
          <UserPlus aria-hidden="true" />
          Add Volunteer
        </button>
      </div>
      <ul className="mt-4 divide-y divide-[var(--border)]">
        {signups.map((s) => {
          const ev = events.find((e) => e.id === s.eventId);
          const st = SIGNUP[s.state];
          const Icon = st.icon;
          return (
            <li key={s.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3.5">
              <Avatar name={s.name} tint={s.tint} />
              <span className="min-w-0 flex-1">
                <span className="t-label block">
                  <Highlight text={s.name} q={q} />
                </span>
                <span className="t-small t-sec block">{ev ? ev.title : "Not signed up for an event yet"}</span>
              </span>
              <span className={`mh-pill ${st.cls}`}>
                <Icon aria-hidden="true" />
                {st.text}
              </span>
            </li>
          );
        })}
      </ul>
      {signups.length === 0 ? <p className="t-body t-sec mt-3">No volunteers match your search.</p> : null}
      <Link href="/admin/manage-users" className="t-label mt-3 inline-flex min-h-[48px] items-center gap-2 text-[var(--mh-accent)] underline-offset-4 hover:underline dark:text-inherit">
        See All Volunteers
        <ArrowRight className="h-5 w-5" aria-hidden="true" />
      </Link>
    </Card>
  );
}

function MyShifts({ events, today, onOpen }: { events: CalEvent[]; today: Date; onOpen: (k: string) => void }) {
  return (
    <Card area="pp" labelledBy="mh-mine-h">
      <h2 id="mh-mine-h" className="t-head">
        Your Upcoming Shifts
      </h2>
      <ul className="mt-4 grid gap-3">
        {events.map((e) => {
          const d = dayOffset(today, e.d);
          return (
            <li key={e.id} className={`mh-bar rounded-2xl bg-[var(--muted)] p-4 pl-5 mh-k-${e.kind}`}>
              <p className="t-label">{e.title}</p>
              <p className="t-small t-sec mt-1">
                {whenLabel(e.d, d)}, {fmtDayLong.format(d)} · {time12(e.from)} to {time12(e.to)}
              </p>
              <p className="t-small t-sec">{e.place}</p>
              <button type="button" onClick={() => onOpen(iso(d))} className="t-label mt-2 inline-flex min-h-[44px] items-center gap-2 underline-offset-4 hover:underline">
                See Details
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ul>
      {events.length === 0 ? <p className="t-body t-sec mt-3">You have no shifts yet. Pick one on the Events page.</p> : null}
      <Link href="/Events/Upcoming" className="mh-btn mh-btn-secondary mt-4 w-full sm:w-auto">
        <CalendarDays aria-hidden="true" />
        Find a Shift
      </Link>
    </Card>
  );
}

function GiveBand({ role }: { role: DashboardRole }) {
  return (
    <motion.section variants={cardV} style={{ gridArea: "dn" }} aria-labelledby="mh-give-h" className="mh-card flex min-w-0 flex-col !bg-[var(--mh-cream)] !text-[#212121]">
      <span className="grid h-[calc(52px*var(--s))] w-[calc(52px*var(--s))] place-items-center rounded-full bg-white/70" aria-hidden="true">
        <HandHeart className="h-[60%] w-[60%] text-[#402479]" />
      </span>
      {role === "admin" ? (
        <>
          <h2 id="mh-give-h" className="t-head mt-4">
            Donations
          </h2>
          <p className="t-body mt-1 text-[#3d3420]">
            <span className="t-stat block py-2 text-[#212121]">$2,480</span>
            raised from 36 donations this month.
          </p>
          <Link href="/admin/donations" className="mh-btn mt-5 self-start !bg-[#402479] !text-white hover:!bg-[#2d1a4e]">
            See Donation Records
            <ArrowRight aria-hidden="true" />
          </Link>
        </>
      ) : (
        <>
          <h2 id="mh-give-h" className="t-head mt-4">
            Help Another Way
          </h2>
          <p className="t-body mt-1 text-[#3d3420]">Food, socks, blankets and hygiene items make a real difference every Saturday.</p>
          <Link href="/Donate" className="mh-btn mt-5 self-start !bg-[#402479] !text-white hover:!bg-[#2d1a4e]">
            Make a Donation
            <ArrowRight aria-hidden="true" />
          </Link>
        </>
      )}
    </motion.section>
  );
}

interface HomeProps {
  role: DashboardRole;
  firstName: string;
  q: string;
  today: Date;
  events: CalEvent[];
  signups: Signup[];
  tasks: Task[];
  sampleData: boolean;
  onDialog: (k: DialogKind) => void;
  onOpenDate: (k: string) => void;
}

function HomeView({ role, firstName, q, today, events, signups, tasks, sampleData, onDialog, onOpenDate }: HomeProps) {
  const upcoming = events.filter((e) => e.d >= 0).sort((a, b) => a.d - b.d || a.from.localeCompare(b.from));
  const next = upcoming.find((e) => e.kind === "outreach") ?? upcoming[0];
  const inMonth = upcoming.filter((e) => e.d <= 30 && e.needed > 0);
  const filled = inMonth.reduce((a, e) => a + e.filled, 0);
  const needed = inMonth.reduce((a, e) => a + e.needed, 0);
  const open = needed - filled;
  const listed = upcoming.filter((e) => !q || e.title.toLowerCase().includes(q)).slice(0, 5);
  const people = signups.filter((s) => !q || s.name.toLowerCase().includes(q));
  const mine = upcoming.filter((e) => e.id === "e2" || e.id === "e3");
  const openTasks = tasks.filter((t) => t.status !== "done").length;

  return (
    <>
      <ViewHead
        title={`${greeting(today)}, ${firstName}`}
        sub={role === "admin" ? "Here is what is happening at Much Hope." : "Thank you for serving with Much Hope."}
        id="mh-h-home"
      >
        {role === "admin" ? (
          <>
            <button type="button" className="mh-btn mh-btn-primary" onClick={() => onDialog("event")}>
              <Plus aria-hidden="true" />
              Add Event
            </button>
            <button type="button" className="mh-btn mh-btn-secondary" onClick={() => onDialog("volunteer")}>
              <UserPlus aria-hidden="true" />
              Add Volunteer
            </button>
          </>
        ) : (
          <Link href="/Events/Upcoming" className="mh-btn mh-btn-primary">
            <CalendarDays aria-hidden="true" />
            Find a Shift
          </Link>
        )}
      </ViewHead>

      {sampleData ? <SampleNote /> : null}

      <div className="mh-grid">
        {role === "admin" ? (
          <>
            <StatCard area="s1" title="Events Coming Up" value={String(upcoming.length)} note="In the next four weeks" />
            <StatCard area="s2" title="Volunteers Signed Up" value={String(filled)} note="For events this month" />
            <StatCard area="s3" title="Spots Still Open" value={String(open)} note={open > 0 ? "These shifts need volunteers" : "Every shift is covered"} tone={open > 0 ? "attention" : "plain"} />
            <StatCard area="s4" title="Jobs on the To-Do List" value={String(openTasks)} note="Not finished yet" />
          </>
        ) : (
          <>
            <StatCard area="s1" title="Your Shifts" value={String(mine.length)} note="Coming up soon" />
            <StatCard area="s2" title="Hours You Have Given" value="26" note="This year. Thank you!" />
            <StatCard area="s3" title="Spots Still Open" value={String(open)} note="Shifts that need help" tone={open > 0 ? "attention" : "plain"} />
            <StatCard area="s4" title="Events Coming Up" value={String(upcoming.length)} note="In the next four weeks" />
          </>
        )}

        <NextEventCard ev={role === "admin" ? next : mine[0]} today={today} role={role} onOpen={onOpenDate} />
        <WeekChart />
        {role === "admin" ? <SignupList signups={people} events={events} q={q} onAdd={() => onDialog("volunteer")} /> : <MyShifts events={mine} today={today} onOpen={onOpenDate} />}
        <EventList events={listed} today={today} q={q} onOpen={onOpenDate} />
        <ShiftGauge filled={filled} needed={needed} />
        <GiveBand role={role} />
      </div>
    </>
  );
}

/* ---------------------------------------------------------------- to-do view */

const NEXT_STEP: Record<Status, { to: Status; label: string; icon: LucideIcon; cls: string }> = {
  todo: { to: "doing", label: "Start This Job", icon: Play, cls: "mh-btn-secondary" },
  doing: { to: "done", label: "Mark as Done", icon: Check, cls: "mh-btn-primary" },
  done: { to: "todo", label: "Move Back to To Do", icon: RotateCcw, cls: "mh-btn-quiet" },
};

function TaskCard({ t, q, onMove }: { t: Task; q: string; onMove: (s: Status) => void }) {
  const due = dueLabel(t);
  const step = NEXT_STEP[t.status];
  const Icon = step.icon;
  const names = t.who.map((id) => PEOPLE.find((p) => p.id === id)?.name ?? "").filter(Boolean);
  return (
    <motion.li layout transition={{ layout: { type: "spring", bounce: 0, duration: 0.4 } }} className="mh-card !rounded-[18px] !p-5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="mh-pill mh-info">{t.cat}</span>
        {t.urgent && t.status !== "done" ? <span className="mh-pill mh-bad">Urgent</span> : null}
      </div>
      <p className={`t-label mt-3 ${t.status === "done" ? "t-sec line-through decoration-2" : ""}`}>
        <Highlight text={t.title} q={q} />
      </p>
      <p className={`t-small mt-2 flex items-center gap-2 ${due.late ? "font-semibold text-[var(--mh-red)]" : "t-sec"}`}>
        <Clock className="h-[1.1em] w-[1.1em] flex-none" aria-hidden="true" />
        {due.text}
      </p>
      <p className="t-small t-sec mt-1 flex items-center gap-2">
        <UserRound className="h-[1.1em] w-[1.1em] flex-none" aria-hidden="true" />
        {names.join(", ")}
      </p>
      <button type="button" className={`mh-btn ${step.cls} mt-4 w-full`} onClick={() => onMove(step.to)}>
        <Icon aria-hidden="true" />
        {step.label}
        <span className="sr-only">: {t.title}</span>
      </button>
    </motion.li>
  );
}

type TaskFilter = "all" | "mine" | "urgent";

function Segmented<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { id: T; label: string }[]; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex max-w-full flex-wrap gap-1 rounded-[20px] bg-[var(--card)] p-1.5 shadow-[var(--mh-shadow)]">
      {options.map((o) => {
        const on = o.id === value;
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.id)}
            className={`t-label relative min-h-[48px] rounded-2xl px-5 transition-colors ${on ? "text-[var(--mh-on-accent)]" : "hover:bg-[var(--mh-accent-soft)]"}`}
          >
            {on ? <motion.span layoutId={`seg-${label}`} className="absolute inset-0 rounded-2xl bg-[var(--mh-accent)]" transition={{ type: "spring", bounce: 0, duration: 0.35 }} /> : null}
            <span className="relative inline-flex items-center gap-2">
              {on ? <Check className="h-[1.1em] w-[1.1em]" aria-hidden="true" /> : null}
              {o.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function TodoView({ q, tasks, onMove, onDialog }: { q: string; tasks: Task[]; onMove: (id: string, s: Status) => void; onDialog: (k: DialogKind) => void }) {
  const [filter, setFilter] = useState<TaskFilter>("all");
  const shown = tasks.filter((t) => {
    if (filter === "mine" && !t.who.includes(ME)) return false;
    if (filter === "urgent" && !(t.urgent && t.status !== "done")) return false;
    if (q && !`${t.title} ${t.cat}`.toLowerCase().includes(q)) return false;
    return true;
  });
  return (
    <>
      <ViewHead title="To-Do List" sub="Jobs that need doing before our next outreach. Press the button on a job to move it along." id="mh-h-todo">
        <button type="button" className="mh-btn mh-btn-primary" onClick={() => onDialog("task")}>
          <Plus aria-hidden="true" />
          Add a Job
        </button>
      </ViewHead>
      <motion.div variants={cardV} className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <Segmented<TaskFilter>
          label="Show"
          value={filter}
          onChange={setFilter}
          options={[
            { id: "all", label: "All Jobs" },
            { id: "mine", label: "My Jobs" },
            { id: "urgent", label: "Urgent" },
          ]}
        />
        <p className="t-body t-sec">
          Showing <b className="text-[var(--foreground)]">{shown.length}</b> {shown.length === 1 ? "job" : "jobs"}
        </p>
      </motion.div>
      <div className="mh-board">
        {STATUSES.map((s) => {
          const list = shown.filter((t) => t.status === s.id);
          return (
            <motion.section key={s.id} variants={cardV} aria-labelledby={`mh-col-${s.id}`} className="min-w-0 rounded-[24px] bg-[var(--muted)] p-3 shadow-[inset_0_0_0_1.5px_var(--border)] sm:p-4">
              <div className="flex items-center gap-3 px-1 pb-3 pt-1">
                <h2 id={`mh-col-${s.id}`} className="t-head">
                  {s.label}
                </h2>
                <span className="t-label ml-auto grid min-w-[2.2em] place-items-center rounded-full bg-[var(--card)] px-2 py-0.5 shadow-[inset_0_0_0_1.5px_var(--border)]" aria-label={`${list.length} jobs`}>
                  {list.length}
                </span>
              </div>
              <ul className="grid gap-3">
                <AnimatePresence initial={false}>
                  {list.map((t) => (
                    <TaskCard key={t.id} t={t} q={q} onMove={(to) => onMove(t.id, to)} />
                  ))}
                </AnimatePresence>
              </ul>
              {list.length === 0 ? <p className="t-body t-sec rounded-2xl px-3 py-6 text-center">{q ? "No jobs match your search." : s.empty}</p> : null}
            </motion.section>
          );
        })}
      </div>
    </>
  );
}

/* ------------------------------------------------------------- calendar view */

function CalendarView({ q, today, events, selected, setSelected, role }: { q: string; today: Date; events: CalEvent[]; selected: string; setSelected: (k: string) => void; role: DashboardRole }) {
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
      const k = iso(dayOffset(today, e.d));
      (m[k] = m[k] || []).push(e);
    });
    Object.keys(m).forEach((k) => m[k].sort((a, b) => a.from.localeCompare(b.from)));
    return m;
  }, [events, today]);

  const lead = month.getDay();
  const dim = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const total = Math.ceil((lead + dim) / 7) * 7;
  const cells = Array.from({ length: total }, (_, i) => new Date(month.getFullYear(), month.getMonth(), 1 - lead + i, 12));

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
  const upcoming = events
    .filter((e) => e.d >= 0 && (!q || e.title.toLowerCase().includes(q)))
    .sort((a, b) => a.d - b.d || a.from.localeCompare(b.from))
    .slice(0, 5);
  const dow = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  return (
    <>
      <ViewHead title="Calendar" sub="Outreach days, packing nights, trainings and deadlines. Choose a day to see what is happening." id="mh-h-calendar">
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
              <button type="button" onClick={() => step(-1)} className="mh-btn mh-btn-quiet !px-4" aria-label="Previous month">
                <ChevronLeft aria-hidden="true" />
                <span className="hidden sm:inline">Previous</span>
              </button>
              <button type="button" onClick={() => step(1)} className="mh-btn mh-btn-quiet !px-4" aria-label="Next month">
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
                    on ? "bg-[var(--mh-accent-soft)] shadow-[inset_0_0_0_3px_var(--mh-accent)]" : out ? "opacity-50 hover:bg-[var(--mh-accent-soft)]" : "bg-[var(--muted)] hover:bg-[var(--mh-accent-soft)]"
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
            <p className="t-label text-[var(--mh-accent)] dark:text-inherit">
              {fmtDow.format(selDate)}
              {sel === todayIso ? " · Today" : ""}
            </p>
            <h2 id="mh-agenda-h" className="t-title mt-1">
              {fmtDayLong.format(selDate)}
            </h2>
            {agenda.length ? (
              <ol className="mt-4 grid gap-3">
                {agenda.map((e) => (
                  <li key={e.id} className={`mh-bar rounded-2xl bg-[var(--muted)] p-4 pl-5 mh-k-${e.kind}`}>
                    <p className="t-small font-semibold text-[var(--c)]">{KINDS[e.kind]}</p>
                    <p className="t-label mt-0.5">{e.title}</p>
                    <p className="t-small t-sec mt-2 flex items-start gap-2">
                      <Clock className="mt-[0.15em] h-[1.1em] w-[1.1em] flex-none" aria-hidden="true" />
                      {time12(e.from)} to {time12(e.to)}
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
                    {role === "volunteer" && e.needed > e.filled && e.d >= 0 ? (
                      <Link href="/Events/Upcoming" className="mh-btn mh-btn-primary mt-3 w-full">
                        Sign Up on the Events Page
                      </Link>
                    ) : null}
                  </li>
                ))}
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
                      <span className="t-label w-[calc(92px*var(--s))] flex-none">{whenLabel(e.d, d) === fmtDow.format(d) ? `${fmtMon.format(d)} ${d.getDate()}` : whenLabel(e.d, d)}</span>
                      <span className="min-w-0 flex-1">
                        <span className="t-label block">
                          <Highlight text={e.title} q={q} />
                        </span>
                        <span className="t-small t-sec block">{time12(e.from)}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
              {upcoming.length === 0 ? <li className="t-body t-sec p-2">No events match your search.</li> : null}
            </ol>
          </Card>
        </div>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ dialog */

type DialogKind = "event" | "volunteer" | "task";

interface Field {
  name: string;
  label: string;
  type: "text" | "date" | "time" | "select";
  value: string;
  options?: string[];
  hint?: string;
  required?: boolean;
  min?: string;
}

function Dialog({ title, fields, submit, onClose, onSubmit }: { title: string; fields: Field[]; submit: string; onClose: () => void; onSubmit: (v: Record<string, string>) => void }) {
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
    <motion.div className="fixed inset-0 z-[60] grid place-items-center overflow-y-auto p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <button type="button" tabIndex={-1} aria-label="Close" className="fixed inset-0 cursor-default bg-[rgb(29_18_51/0.5)]" onClick={onClose} />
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
        className="relative my-6 grid w-full max-w-[520px] gap-5 rounded-[26px] bg-[var(--card)] p-6 text-[var(--foreground)] shadow-[var(--mh-pop)] sm:p-8"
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
              <select name={f.name} value={vals[f.name]} onChange={(e) => setVals((v) => ({ ...v, [f.name]: e.target.value }))} className="mh-input">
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
        <span className={`t-small absolute font-bold ${on ? "left-3 text-[var(--mh-on-accent)]" : "right-3 text-[var(--foreground)]"}`} aria-hidden="true">
          {on ? "On" : "Off"}
        </span>
        <motion.span aria-hidden="true" className="relative h-8 w-8 rounded-full bg-white shadow-[0_1px_3px_rgb(0_0_0/0.3)]" initial={false} animate={{ x: on ? 56 : 0 }} transition={{ duration: 0.25, ease: E_OUT }} />
      </button>
    </li>
  );
}

type SetTab = "display" | "notify" | "account";

function SettingsView({ role, size, onSize, userName, userEmail, onSignOut, onToast }: { role: DashboardRole; size: TextSize; onSize: (s: TextSize) => void; userName: string; userEmail?: string; onSignOut?: () => void; onToast: (m: string) => void }) {
  const [tab, setTab] = useState<SetTab>("display");
  const switches =
    role === "admin"
      ? [
          { t: "A new volunteer signs up", d: "Get an email when someone joins an event." },
          { t: "A donation comes in", d: "Get an email for each new donation." },
          { t: "Shifts need people", d: "A reminder three days before an event that is short of volunteers." },
          { t: "Weekly summary", d: "A short email every Monday morning." },
        ]
      : [
          { t: "Shift reminders", d: "An email the day before each of your shifts." },
          { t: "New events", d: "Hear about new outreach days when they are added." },
          { t: "Weekly summary", d: "A short email every Monday morning." },
        ];
  const [sw, setSw] = useState<boolean[]>(() => switches.map((_, i) => i < 2));
  const tabs: { id: SetTab; label: string; icon: LucideIcon }[] = [
    { id: "display", label: "Text Size", icon: Type },
    { id: "notify", label: "Emails", icon: Bell },
    { id: "account", label: "My Account", icon: UserRound },
  ];
  const sizes: { id: TextSize; label: string; sample: string }[] = [
    { id: 1, label: "Standard", sample: "18px" },
    { id: 2, label: "Large", sample: "22px" },
    { id: 3, label: "Largest", sample: "25px" },
  ];

  return (
    <>
      <ViewHead title="Settings" sub="Make the dashboard easier to read, and choose which emails you get." id="mh-h-settings" />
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
                  className={`t-label relative flex min-h-[56px] items-center gap-3 rounded-2xl px-4 text-left transition-colors ${on ? "text-[var(--mh-on-accent)]" : "hover:bg-[var(--mh-accent-soft)]"}`}
                >
                  {on ? <motion.span layoutId="mh-set-pill" className="absolute inset-0 rounded-2xl bg-[var(--mh-accent)]" transition={{ type: "spring", bounce: 0, duration: 0.35 }} /> : null}
                  <Icon className="relative h-[1.2em] w-[1.2em] flex-none" aria-hidden="true" />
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
                <p className="t-body t-sec mt-1">Choose the size that is most comfortable to read. The whole dashboard changes right away.</p>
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
                          on ? "bg-[var(--mh-accent-soft)] shadow-[inset_0_0_0_3px_var(--mh-accent)]" : "bg-[var(--muted)] shadow-[inset_0_0_0_2px_var(--border)] hover:bg-[var(--mh-accent-soft)]"
                        }`}
                      >
                        <span className="font-bold leading-none" style={{ fontSize: o.id === 1 ? 26 : o.id === 2 ? 32 : 38 }} aria-hidden="true">
                          Aa
                        </span>
                        <span className="t-label mt-3 flex w-full items-center justify-between gap-2">
                          {o.label}
                          {on ? <CircleCheck className="h-[1.2em] w-[1.2em] text-[var(--mh-accent)] dark:text-inherit" aria-hidden="true" /> : null}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <p className="t-small t-sec mt-6">
                  Tip: the dashboard follows your computer&rsquo;s light or dark setting. You can also press <b>Ctrl</b> and <b>+</b> (or <b>⌘</b> and <b>+</b> on a Mac) to zoom in.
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
                  <Avatar name={userName} tint="#ffe9ac" size={64} />
                  <div className="min-w-0">
                    <p className="t-head">{userName}</p>
                    {userEmail ? <p className="t-body t-sec break-all">{userEmail}</p> : null}
                    <p className="t-small t-sec">{role === "admin" ? "Administrator" : "Volunteer"}</p>
                  </div>
                </div>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link href={role === "admin" ? "/admin/profile" : "/Profile"} className="mh-btn mh-btn-secondary">
                    <UserRound aria-hidden="true" />
                    Edit My Profile
                  </Link>
                  {onSignOut ? (
                    <button type="button" onClick={onSignOut} className="mh-btn mh-btn-quiet">
                      <LogOut aria-hidden="true" />
                      Sign Out
                    </button>
                  ) : null}
                </div>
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

function navFor(role: DashboardRole): { label: string; items: NavLink[] }[] {
  const main: NavLink[] = [
    { label: "Home", icon: House, view: "home" },
    { label: "To-Do List", icon: ListChecks, view: "todo" },
    { label: "Calendar", icon: CalendarDays, view: "calendar" },
  ];
  const manage: NavLink[] =
    role === "admin"
      ? [
          { label: "Volunteers", icon: Users, href: "/admin/manage-users" },
          { label: "Events", icon: HeartHandshake, href: "/Events/Upcoming" },
          { label: "Donations", icon: HandHeart, href: "/admin/donations" },
        ]
      : [
          { label: "Find a Shift", icon: HeartHandshake, href: "/Events/Upcoming" },
          { label: "Donate", icon: HandHeart, href: "/Donate" },
        ];
  const account: NavLink[] = [
    { label: "My Profile", icon: UserRound, href: role === "admin" ? "/admin/profile" : "/Profile" },
    { label: "Settings", icon: Settings, view: "settings" },
    { label: "Public Website", icon: Globe, href: "/" },
  ];
  return [
    { label: "Dashboard", items: main },
    { label: role === "admin" ? "Manage" : "Get Involved", items: manage },
    { label: "Account", items: account },
  ];
}

function NavItem({ n, view, onGo, onDone, variant }: { n: NavLink; view: View; onGo: (v: View) => void; onDone?: () => void; variant: "side" | "sheet" }) {
  const on = !!n.view && n.view === view;
  const Icon = n.icon;
  const cls =
    variant === "side"
      ? `t-label relative flex min-h-[52px] w-full items-center gap-3.5 rounded-2xl px-4 text-left transition-colors ${on ? "bg-white/15 text-white" : "text-white/85 hover:bg-white/10 hover:text-white"}`
      : `t-label flex min-h-[56px] w-full items-center gap-3.5 rounded-2xl px-4 text-left transition-colors ${on ? "bg-[var(--mh-accent-soft)]" : "hover:bg-[var(--mh-accent-soft)]"}`;
  const inner = (
    <>
      {variant === "side" && on ? <span aria-hidden="true" className="absolute inset-y-2.5 left-0 w-[5px] rounded-r-md bg-[var(--mh-gold)]" /> : null}
      <Icon className={`h-[1.3em] w-[1.3em] flex-none ${variant === "side" && on ? "text-[var(--mh-gold)]" : ""}`} strokeWidth={2} aria-hidden="true" />
      <span className="min-w-0 flex-1">{n.label}</span>
      {variant === "sheet" && n.href ? <ChevronRight className="h-5 w-5 flex-none opacity-60" aria-hidden="true" /> : null}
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

function Sidebar({ role, view, onGo, onSignOut, nextEvent }: { role: DashboardRole; view: View; onGo: (v: View) => void; onSignOut?: () => void; nextEvent?: string }) {
  return (
    <aside aria-label="Main menu" className="mh-side mh-scroll hidden h-full w-[calc(272px+((var(--s)-1)*120px))] flex-none flex-col overflow-y-auto rounded-[28px] bg-[var(--mh-side)] px-3 pb-4 pt-6 text-white lg:flex">
      <div className="px-4">
        <img src="/white-logo.png" alt="Much Hope" className="h-[56px] w-auto" />
      </div>
      {nextEvent ? (
        <p className="t-small mx-1 mt-5 rounded-2xl bg-white/10 px-4 py-3 text-white/90">
          <span className="block font-semibold text-[var(--mh-cream)]">Next outreach</span>
          {nextEvent}
        </p>
      ) : null}
      <div className="mt-6 grid gap-6">
        {navFor(role).map((g) => (
          <nav key={g.label} aria-label={g.label}>
            <p className="t-small px-4 pb-2 font-semibold uppercase tracking-[0.06em] text-white/70">{g.label}</p>
            <ul className="grid gap-1">
              {g.items.map((n) => (
                <li key={n.label}>
                  <NavItem n={n} view={view} onGo={onGo} variant="side" />
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      {onSignOut ? (
        <button type="button" onClick={onSignOut} className="t-label mt-6 flex min-h-[52px] items-center gap-3.5 rounded-2xl px-4 text-white/85 transition-colors hover:bg-white/10 hover:text-white">
          <LogOut className="h-[1.3em] w-[1.3em]" aria-hidden="true" />
          Sign Out
        </button>
      ) : null}
    </aside>
  );
}

function TabBar({ role, view, onGo, onSignOut }: { role: DashboardRole; view: View; onGo: (v: View) => void; onSignOut?: () => void }) {
  const [open, setOpen] = useState(false);
  const moreRef = useRef<HTMLButtonElement | null>(null);
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const main: { v: View; label: string; icon: LucideIcon }[] = [
    { v: "home", label: "Home", icon: House },
    { v: "todo", label: "To-Do", icon: ListChecks },
    { v: "calendar", label: "Calendar", icon: CalendarDays },
  ];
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
    `relative flex min-h-[64px] w-full flex-col items-center justify-center gap-1 rounded-[20px] text-[calc(15px*var(--s))] font-semibold leading-none transition-colors ${on ? "text-[var(--mh-on-accent)]" : "hover:bg-[var(--mh-accent-soft)]"}`;
  const pill = <motion.span layoutId="mh-tab-pill" className="absolute inset-0 rounded-[20px] bg-[var(--mh-accent)]" transition={{ type: "spring", bounce: 0, duration: 0.35 }} />;

  return (
    <div className="lg:hidden">
      <AnimatePresence>
        {open ? (
          <>
            <motion.button key="scrim" type="button" tabIndex={-1} aria-label="Close menu" onClick={() => setOpen(false)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[39] cursor-default bg-[rgb(29_18_51/0.45)]" />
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
              className="mh-scroll fixed inset-x-3 bottom-[calc(96px+env(safe-area-inset-bottom))] z-[41] mx-auto max-h-[70vh] max-w-[440px] overflow-y-auto rounded-[26px] bg-[var(--card)] p-3 shadow-[var(--mh-pop)]"
            >
              <div className="flex items-center justify-between px-2 pb-1">
                <p className="t-head">Menu</p>
                <button type="button" onClick={() => setOpen(false)} className="mh-btn mh-btn-quiet !min-h-[48px] !px-4">
                  <X aria-hidden="true" />
                  Close
                </button>
              </div>
              {navFor(role)
                .slice(1)
                .map((g) => (
                  <nav key={g.label} aria-label={g.label} className="mt-2">
                    <p className="t-small t-sec px-4 pb-1 pt-2 font-semibold uppercase tracking-[0.06em]">{g.label}</p>
                    <ul className="grid gap-1">
                      {g.items.map((n) => (
                        <li key={n.label}>
                          <NavItem n={n} view={view} onGo={onGo} onDone={() => setOpen(false)} variant="sheet" />
                        </li>
                      ))}
                    </ul>
                  </nav>
                ))}
              {onSignOut ? (
                <button type="button" onClick={onSignOut} className="t-label mt-2 flex min-h-[56px] w-full items-center gap-3.5 rounded-2xl px-4 text-left hover:bg-[var(--mh-accent-soft)]">
                  <LogOut className="h-[1.3em] w-[1.3em]" aria-hidden="true" />
                  Sign Out
                </button>
              ) : null}
            </motion.div>
          </>
        ) : null}
      </AnimatePresence>
      <nav aria-label="Main menu" className="fixed inset-x-0 bottom-3 z-40 flex justify-center px-3 pb-[env(safe-area-inset-bottom)]">
        <ul className="grid w-full max-w-[520px] grid-cols-4 gap-1 rounded-[26px] bg-[var(--card)] p-1.5 shadow-[0_0_0_1px_var(--border),0_18px_40px_-14px_rgb(45_26_78/0.4)]">
          {main.map((n) => {
            const on = n.v === view;
            const Icon = n.icon;
            return (
              <li key={n.v}>
                <button type="button" aria-current={on ? "page" : undefined} onClick={() => onGo(n.v)} className={cell(on)}>
                  {on ? pill : null}
                  <Icon className="relative h-6 w-6" strokeWidth={2} aria-hidden="true" />
                  <span className="relative">{n.label}</span>
                </button>
              </li>
            );
          })}
          <li>
            <button ref={moreRef} type="button" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen((o) => !o)} className={cell(moreOn)}>
              {moreOn ? pill : null}
              <Menu className="relative h-6 w-6" strokeWidth={2} aria-hidden="true" />
              <span className="relative">Menu</span>
            </button>
          </li>
        </ul>
      </nav>
    </div>
  );
}

function UpdatesTray({ notes, onRead, onOpen, onClose, anchorRef }: { notes: Notice[]; onRead: () => void; onOpen: (n: Notice) => void; onClose: () => void; anchorRef: RefObject<HTMLButtonElement | null> }) {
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
        <button type="button" onClick={onRead} className="t-label min-h-[44px] rounded-xl px-2 underline underline-offset-4">
          Mark All as Read
        </button>
      </div>
      <ul className="grid gap-1">
        {notes.map((n) => (
          <li key={n.id}>
            <button type="button" onClick={() => onOpen(n)} className={`flex w-full items-start gap-3 rounded-2xl p-3 text-left transition-colors hover:bg-[var(--muted)] ${n.unread ? "bg-[var(--mh-accent-soft)]" : ""}`}>
              <span aria-hidden="true" className={`mt-[0.45em] h-3 w-3 flex-none rounded-full ${n.unread ? "bg-[var(--mh-accent)]" : "bg-transparent"}`} />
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

export default function MuchHopeDashboard({ userName = "Friend", userEmail, role = "volunteer", onSignOut, sampleData = true, className = "" }: MuchHopeDashboardProps) {
  const [today] = useState(noon);
  const [view, setView] = useState<View>("home");
  const [size, setSize] = useState<TextSize>(1);
  const [query, setQuery] = useState("");
  const [events, setEvents] = useState<CalEvent[]>(SEED_EVENTS);
  const [tasks, setTasks] = useState<Task[]>(SEED_TASKS);
  const [signups, setSignups] = useState<Signup[]>(SEED_SIGNUPS);
  const [selected, setSelected] = useState(() => iso(today));
  const [dialog, setDialog] = useState<DialogKind | null>(null);
  const [toast, setToast] = useState<{ id: number; msg: string } | null>(null);
  const [notes, setNotes] = useState<Notice[]>(NOTICES);
  const [tray, setTray] = useState(false);
  const bellRef = useRef<HTMLButtonElement | null>(null);
  const mainRef = useRef<HTMLElement | null>(null);
  const reduce = useReducedMotion();

  const firstName = userName.trim().split(/\s+/)[0] || "Friend";
  const q = query.trim().toLowerCase();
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
    mainRef.current?.scrollTo({ top: 0 });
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

  const moveTask = (id: string, to: Status) => {
    const t = tasks.find((x) => x.id === id);
    setTasks((ts) => ts.map((x) => (x.id === id ? { ...x, status: to } : x)));
    if (t) say(to === "done" ? `Well done! “${t.title}” is finished.` : to === "doing" ? `“${t.title}” moved to In Progress.` : `“${t.title}” moved back to To Do.`);
  };

  const upcomingTitles = events
    .filter((e) => e.d >= 0 && e.needed > 0)
    .sort((a, b) => a.d - b.d)
    .map((e) => e.title)
    .filter((t, i, a) => a.indexOf(t) === i);

  const dialogs: Record<DialogKind, { title: string; submit: string; fields: Field[] }> = {
    event: {
      title: "Add an Event",
      submit: "Add Event",
      fields: [
        { name: "title", label: "Event name", type: "text", value: "", required: true, hint: "For example: Saturday Food Outreach" },
        { name: "date", label: "Date", type: "date", value: iso(dayOffset(today, 7)), min: iso(today), required: true },
        { name: "from", label: "Start time", type: "time", value: "09:00", required: true },
        { name: "place", label: "Location", type: "text", value: "St. James Park, San Jose", required: true },
      ],
    },
    volunteer: {
      title: "Add a Volunteer",
      submit: "Add Volunteer",
      fields: [
        { name: "name", label: "Full name", type: "text", value: "", required: true },
        { name: "event", label: "Event they will help at", type: "select", value: "Not decided yet", options: ["Not decided yet", ...upcomingTitles] },
      ],
    },
    task: {
      title: "Add a Job",
      submit: "Add Job",
      fields: [
        { name: "title", label: "What needs doing?", type: "text", value: "", required: true, hint: "For example: Buy paper plates" },
        { name: "cat", label: "Type of job", type: "select", value: "Food", options: CATEGORIES },
        { name: "urgent", label: "How soon?", type: "select", value: "This week", options: ["This week", "Urgent (in the next day or two)"] },
      ],
    },
  };

  const submit = (kind: DialogKind, v: Record<string, string>) => {
    setDialog(null);
    if (kind === "event") {
      const title = v.title.trim().slice(0, 80);
      const d = Math.max(0, daysBetween(today, parseIso(v.date || iso(dayOffset(today, 7)))));
      const [h, m] = (v.from || "09:00").split(":").map(Number);
      const to = `${String(Math.min(23, h + 3)).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
      setEvents((es) => [...es, { id: `e${Date.now()}`, d, from: v.from || "09:00", to, title, kind: "outreach", place: v.place.trim() || "To be decided", filled: 0, needed: 20 }]);
      say(`“${title}” was added to the calendar.`);
    } else if (kind === "volunteer") {
      const name = v.name.trim().slice(0, 60);
      const ev = events.find((e) => e.title === v.event && e.d >= 0);
      setSignups((s) => [{ id: `s${Date.now()}`, name, tint: TINTS[s.length % TINTS.length], eventId: ev?.id ?? "", state: ev ? "signed" : "needs" }, ...s]);
      if (ev) setEvents((es) => es.map((e) => (e.id === ev.id ? { ...e, filled: e.filled + 1 } : e)));
      say(`${name} was added${ev ? ` to ${ev.title}` : ""}.`);
    } else {
      const title = v.title.trim().slice(0, 80);
      setTasks((ts) => [{ id: `t${Date.now()}`, title, cat: (CATEGORIES.indexOf(v.cat as Category) >= 0 ? v.cat : "Office") as Category, urgent: v.urgent.indexOf("Urgent") === 0, status: "todo", due: v.urgent.indexOf("Urgent") === 0 ? 2 : 7, who: [ME] }, ...ts]);
      say(`“${title}” was added to your to-do list.`);
      if (view !== "todo") go("todo");
    }
  };

  const nextOutreach = events.filter((e) => e.d >= 0 && e.kind === "outreach").sort((a, b) => a.d - b.d)[0];
  const nextLabel = nextOutreach ? `${whenLabel(nextOutreach.d, dayOffset(today, nextOutreach.d))} at ${time12(nextOutreach.from)}` : undefined;

  return (
    <MotionConfig reducedMotion="user">
      <div className={`mh-root w-full ${className}`} data-size={size}>
        <style>{STYLE}</style>
        <a href="#mh-main" className="t-label sr-only z-[80] rounded-xl bg-[var(--card)] px-4 py-3 focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
          Skip to main content
        </a>
        <div className="mx-auto flex min-h-[100dvh] w-full max-w-[1680px] gap-4 p-3 sm:p-4 lg:h-[100dvh] lg:min-h-0 lg:overflow-hidden">
          <Sidebar role={role} view={view} onGo={go} onSignOut={onSignOut} nextEvent={nextLabel} />

          <div className="flex min-w-0 flex-1 flex-col gap-3 sm:gap-4 lg:min-h-0">
            <header className="relative z-30 flex flex-wrap items-center gap-3 rounded-[24px] bg-[var(--card)] p-3 shadow-[var(--mh-shadow)] sm:px-4">
              <img src="/color-logo.png" alt="Much Hope" className="h-12 w-auto lg:hidden" />
              <form role="search" className="relative order-last w-full min-w-0 sm:order-none sm:w-auto sm:max-w-[420px] sm:flex-1" onSubmit={(e) => e.preventDefault()}>
                <label htmlFor="mh-search" className="sr-only">
                  Search events, jobs and volunteers
                </label>
                <Search className="pointer-events-none absolute left-4 top-1/2 h-6 w-6 -translate-y-1/2 text-[var(--muted-foreground)]" aria-hidden="true" />
                <input
                  id="mh-search"
                  type="search"
                  autoComplete="off"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setQuery("");
                  }}
                  placeholder="Search"
                  className="mh-input !rounded-full !pl-14 placeholder:text-[var(--muted-foreground)]"
                />
              </form>
              <p className="t-body t-sec hidden xl:block">{fmtToday.format(today)}</p>
              <div className="ml-auto flex items-center gap-2">
                <div className="sm:relative">
                  <button
                    ref={bellRef}
                    type="button"
                    onClick={() => setTray((o) => !o)}
                    aria-expanded={tray}
                    aria-haspopup="dialog"
                    className="mh-btn mh-btn-quiet relative !px-4"
                  >
                    <Bell aria-hidden="true" />
                    <span>Updates</span>
                    {unread ? (
                      <span className="grid min-w-[1.6em] place-items-center rounded-full bg-[var(--mh-gold)] px-1.5 text-[calc(15px*var(--s))] font-bold leading-[1.6em] text-[#212121]">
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
                <button type="button" onClick={() => go("settings")} className="hidden items-center gap-3 rounded-full py-1 pl-1 pr-3 hover:bg-[var(--mh-accent-soft)] sm:flex" aria-label={`Settings for ${userName}`}>
                  <Avatar name={userName} tint="#ffe9ac" size={46} />
                  <span className="t-label hidden max-w-[180px] truncate md:block">{firstName}</span>
                </button>
              </div>
            </header>

            <main
              id="mh-main"
              ref={(el) => {
                mainRef.current = el;
              }}
              tabIndex={-1}
              aria-labelledby={`mh-h-${view}`}
              className="mh-scroll min-w-0 flex-1 pb-32 outline-none lg:min-h-0 lg:overflow-y-auto lg:pb-6 lg:pr-1"
            >
              <AnimatePresence mode="wait" initial={!reduce}>
                <motion.div key={view} variants={viewV} initial="hidden" animate="show" exit="exit" className="px-1 pt-3 sm:px-2">
                  {view === "home" ? (
                    <HomeView role={role} firstName={firstName} q={q} today={today} events={events} signups={signups} tasks={tasks} sampleData={sampleData} onDialog={setDialog} onOpenDate={openDate} />
                  ) : view === "todo" ? (
                    <TodoView q={q} tasks={tasks} onMove={moveTask} onDialog={setDialog} />
                  ) : view === "calendar" ? (
                    <CalendarView q={q} today={today} events={events} selected={selected} setSelected={setSelected} role={role} />
                  ) : (
                    <SettingsView role={role} size={size} onSize={changeSize} userName={userName} userEmail={userEmail} onSignOut={onSignOut} onToast={say} />
                  )}
                </motion.div>
              </AnimatePresence>
            </main>
          </div>
        </div>

        <TabBar role={role} view={view} onGo={go} onSignOut={onSignOut} />

        <AnimatePresence>
          {dialog ? <Dialog key={dialog} title={dialogs[dialog].title} submit={dialogs[dialog].submit} fields={dialogs[dialog].fields} onClose={() => setDialog(null)} onSubmit={(v) => submit(dialog, v)} /> : null}
        </AnimatePresence>

        <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-[100px] z-[70] flex justify-center px-4 lg:bottom-8">
          <AnimatePresence>
            {toast ? (
              <motion.div
                key={toast.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8, transition: { duration: 0.2 } }}
                transition={{ type: "spring", bounce: 0, duration: 0.35 }}
                className="mh-on-purple pointer-events-auto flex max-w-[640px] items-center gap-3 rounded-[20px] bg-[#2d1a4e] py-2 pl-5 pr-2 text-white shadow-[0_18px_44px_-14px_rgb(29_18_51/0.7)]"
              >
                <CircleCheck className="h-6 w-6 flex-none text-[var(--mh-gold)]" aria-hidden="true" />
                <p className="t-body flex-1 py-2">{toast.msg}</p>
                <button type="button" onClick={() => setToast(null)} className="t-label min-h-[48px] flex-none rounded-2xl px-4 hover:bg-white/10">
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
