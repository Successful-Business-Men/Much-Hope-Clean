"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Lock, Mail } from "lucide-react";

/**
 * A pretend sign-in for showing the dashboard. Nothing is checked or sent
 * anywhere: any email and password work, and the dashboard shows sample data.
 */
export default function DemoSignIn() {
  const router = useRouter();
  const [role, setRole] = useState<"volunteer" | "admin">("volunteer");

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    router.push(`/demo-dashboard?role=${role}`);
  }

  return (
    <form className="contact-form" onSubmit={onSubmit}>
      <div className="f-field">
        <label htmlFor="demo-email" className="f-label">
          Email
        </label>
        <span className="f-wrap">
          <Mail className="f-icon" strokeWidth={1.6} aria-hidden="true" />
          <input
            id="demo-email"
            type="email"
            autoComplete="off"
            defaultValue="demo@example.org"
            className="f-control f-control-icon"
          />
        </span>
      </div>
      <div className="f-field">
        <label htmlFor="demo-password" className="f-label">
          Password
        </label>
        <span className="f-wrap">
          <Lock className="f-icon" strokeWidth={1.6} aria-hidden="true" />
          <input
            id="demo-password"
            type="password"
            autoComplete="off"
            defaultValue="demo"
            className="f-control f-control-icon"
          />
        </span>
      </div>
      <fieldset className="f-field demo-roles">
        <legend className="f-label">Show the Dashboard For</legend>
        <label className="demo-role">
          <input type="radio" name="role" checked={role === "volunteer"} onChange={() => setRole("volunteer")} />
          A Volunteer
        </label>
        <label className="demo-role">
          <input type="radio" name="role" checked={role === "admin"} onChange={() => setRole("admin")} />
          Much Hope Staff
        </label>
      </fieldset>
      <button type="submit" className="p-btn p-btn-primary w-full">
        Sign In
      </button>
    </form>
  );
}
