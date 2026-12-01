"use client";

import { useEffect, useRef, useState } from "react";
import { useUser } from "@clerk/nextjs";
import { SHIFTS } from "@/components/ShiftSelectionPopUp";
import { events as copy } from "@/site/content/events";
import { longDate, parseDay, type SiteEvent } from "@/site/events-data";

const c = copy.shift;

/**
 * "Choose your shift": the existing shift sign-up (same shifts, same
 * /api/shifts request) in the redesigned style. A native <dialog> keeps
 * keyboard focus inside it and closes on Escape.
 */
export default function ShiftDialog({
  event,
  accountsEnabled,
  onClose,
}: {
  event: SiteEvent;
  accountsEnabled: boolean;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const { user } = useUser();
  const [selected, setSelected] = useState("");
  const [state, setState] = useState<"idle" | "saving" | "done" | "error">("idle");

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  const day = parseDay(event.date);
  const dateText = day ? longDate(day) : event.date;

  async function save() {
    const shift = SHIFTS.find((s) => s.type === selected);
    if (!shift || !user) return;
    setState("saving");
    try {
      const res = await fetch("/api/shifts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId: event.id,
          volunteerId: user.id,
          volunteerEmail: user.primaryEmailAddress?.emailAddress ?? "",
          shiftType: shift.type,
          shiftTime: shift.time,
          date: event.date,
        }),
      });
      setState(res.ok ? "done" : "error");
    } catch {
      setState("error");
    }
  }

  return (
    <dialog ref={ref} className="mh mh-dialog" aria-labelledby="shift-title" onClose={onClose}>
      <h2 id="shift-title" style={{ fontSize: "var(--fs-h3)" }}>
        {c.title}
      </h2>
      <p style={{ marginTop: "0.4rem" }}>
        {event.title} on {dateText}
      </p>

      {!accountsEnabled ? (
        <>
          <p className="e-note">{c.accountsOff}</p>
          <div className="i-actions" style={{ marginTop: "1.5rem" }}>
            <button type="button" className="p-btn p-btn-primary" onClick={() => ref.current?.close()}>
              {c.close}
            </button>
          </div>
        </>
      ) : state === "done" ? (
        <>
          <p className="f-status f-status-success" role="status" style={{ marginTop: "1.25rem" }}>
            {c.success} {c.seeYou} {dateText}.
          </p>
          <div className="i-actions" style={{ marginTop: "1.5rem" }}>
            <button type="button" className="p-btn p-btn-primary" onClick={() => ref.current?.close()}>
              {c.close}
            </button>
          </div>
        </>
      ) : (
        <>
          <fieldset className="e-shifts" style={{ border: 0, padding: 0, marginInline: 0 }}>
            <legend className="sr-only">{c.title}</legend>
            {SHIFTS.map((shift) => (
              <label key={shift.type} className="e-shift">
                <input
                  type="radio"
                  name="shift"
                  value={shift.type}
                  checked={selected === shift.type}
                  onChange={() => setSelected(shift.type)}
                />
                <span>
                  <b>{shift.type}</b>
                  {shift.time}
                </span>
              </label>
            ))}
          </fieldset>
          {state === "error" ? (
            <p className="f-status f-status-error" role="alert" style={{ marginTop: "1rem" }}>
              {c.failed}
            </p>
          ) : null}
          <div className="i-actions" style={{ marginTop: "1.5rem" }}>
            <button
              type="button"
              className="p-btn p-btn-primary"
              onClick={save}
              disabled={!selected || state === "saving"}
            >
              {state === "saving" ? c.saving : c.confirm}
            </button>
            <button type="button" className="p-btn p-btn-outline" onClick={() => ref.current?.close()}>
              {c.cancel}
            </button>
          </div>
        </>
      )}
    </dialog>
  );
}
