"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Gift, HandHeart, Mail, MessageCircle, School, User, type LucideIcon } from "lucide-react";
import SiteSelect from "@/components/site/SiteSelect";
import { contact } from "@/site/content/contact";

const copy = contact.form;

/* Each subject wears its own icon, in the field and in the list (Elia, 12/1). */
const subjectIcons: Record<string, LucideIcon> = {
  Volunteering: HandHeart,
  "Group or School Visit": School,
  Donations: Gift,
  "Something Else": MessageCircle,
};
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Status = { type: "success" | "error"; message: string } | null;
type FieldKey = "name" | "email" | "message";

/* Each missing or wrong field gets its own message under it, the way Astryx's
   Field shows status: the person sees exactly which box to fix. */
const fieldErrors = {
  name: "Please enter your name.",
  email: copy.errors.email,
  message: "Please write a short message.",
};

/**
 * Contact form: Name, Email, Subject, Message. Large labeled fields, errors
 * announced to screen readers, and the same /api/contact route as before.
 */
export default function ContactForm() {
  const [form, setForm] = useState({ name: "", email: "", subject: copy.subjects[0], message: "" });
  const [status, setStatus] = useState<Status>(null);
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [checks, setChecks] = useState(0);
  const firstInvalid = useRef<FieldKey | null>(null);

  /* Move focus only after the error text is on the page, so a screen reader
     reads the focused field together with its error. */
  useEffect(() => {
    if (firstInvalid.current) document.getElementById(`contact-${firstInvalid.current}`)?.focus();
  }, [checks]);
  const [sending, setSending] = useState(false);

  const update = (key: keyof typeof form) => (value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    if (status) setStatus(null);
    if (key in errors) setErrors((current) => ({ ...current, [key]: undefined }));
  };

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found: Partial<Record<FieldKey, string>> = {};
    if (!form.name.trim()) found.name = fieldErrors.name;
    if (!emailPattern.test(form.email.trim())) found.email = fieldErrors.email;
    if (!form.message.trim()) found.message = fieldErrors.message;
    setErrors(found);
    firstInvalid.current = (["name", "email", "message"] as FieldKey[]).find((key) => found[key]) ?? null;
    if (firstInvalid.current) {
      setChecks((n) => n + 1);
      return;
    }

    setSending(true);
    setStatus(null);
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          subject: form.subject,
          message: form.message.trim(),
        }),
      });
      if (response.ok) {
        setStatus({ type: "success", message: copy.success });
        setForm({ name: "", email: "", subject: copy.subjects[0], message: "" });
      } else {
        setStatus({ type: "error", message: copy.errors.failed });
      }
    } catch {
      setStatus({ type: "error", message: copy.errors.failed });
    } finally {
      setSending(false);
    }
  }

  const SubjectIcon = subjectIcons[form.subject] ?? MessageCircle;

  return (
    <form className="contact-form" onSubmit={onSubmit} noValidate>
      <div className="f-row">
        <div className="f-field">
          <label htmlFor="contact-name" className="f-label">
            {copy.fields.name}
          </label>
          <span className="f-wrap">
            <User className="f-icon" strokeWidth={1.6} aria-hidden="true" />
            <input
              id="contact-name"
              maxLength={100}
              className="f-control f-control-icon"
              type="text"
              autoComplete="name"
              placeholder="Your full name"
              value={form.name}
              onChange={(e) => update("name")(e.target.value)}
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={errors.name ? "contact-name-error" : undefined}
              required
            />
          </span>
          {errors.name ? (
            <p className="f-error" id="contact-name-error">
              {errors.name}
            </p>
          ) : null}
        </div>
        <div className="f-field">
          <label htmlFor="contact-email" className="f-label">
            {copy.fields.email}
          </label>
          <span className="f-wrap">
            <Mail className="f-icon" strokeWidth={1.6} aria-hidden="true" />
            <input
              id="contact-email"
              maxLength={254}
              className="f-control f-control-icon"
              type="email"
              autoComplete="email"
              placeholder="Where we can reach you"
              value={form.email}
              onChange={(e) => update("email")(e.target.value)}
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={errors.email ? "contact-email-error" : undefined}
              required
            />
          </span>
          {errors.email ? (
            <p className="f-error" id="contact-email-error">
              {errors.email}
            </p>
          ) : null}
        </div>
      </div>
      <div className="f-field">
        <label htmlFor="contact-subject" className="f-label">
          {copy.fields.subject}
        </label>
        <span className="f-wrap">
          <SubjectIcon className="f-icon" strokeWidth={1.6} aria-hidden="true" />
          <SiteSelect
            id="contact-subject"
            className="f-control-icon"
            value={form.subject}
            options={copy.subjects}
            icons={subjectIcons}
            onChange={update("subject")}
          />
        </span>
      </div>
      <div className="f-field">
        <label htmlFor="contact-message" className="f-label">
          {copy.fields.message}
        </label>
        <textarea
          id="contact-message"
          maxLength={5000}
          className="f-control f-area"
          rows={5}
          placeholder={copy.messagePlaceholder}
          value={form.message}
          onChange={(e) => update("message")(e.target.value)}
          aria-invalid={errors.message ? true : undefined}
          aria-describedby={errors.message ? "contact-message-error" : undefined}
          required
        />
        {errors.message ? (
          <p className="f-error" id="contact-message-error">
            {errors.message}
          </p>
        ) : null}
      </div>

      <div aria-live="polite">
        {status ? (
          <p className={`f-status f-status-${status.type}`} role={status.type === "error" ? "alert" : "status"}>
            {status.message}
          </p>
        ) : null}
      </div>

      <div>
        <button type="submit" className="p-btn p-btn-primary" disabled={sending}>
          {sending ? copy.sending : copy.submit}
        </button>
      </div>
    </form>
  );
}
