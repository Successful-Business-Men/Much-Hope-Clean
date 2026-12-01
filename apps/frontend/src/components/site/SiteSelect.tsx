"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Check, ChevronDown, type LucideIcon } from "lucide-react";

/**
 * The site's dropdown, in place of a native <select>: the OS list cannot be
 * styled and opened as a grey system menu. A button trigger wearing the field recipe and a rounded cream
 * panel with a check on the picked item, built without extra packages.
 *
 * Keyboard: Enter, Space or the arrow keys open it; arrows, Home and End move;
 * Enter or Space picks; Escape or Tab closes. Typing a letter jumps to the
 * first option that starts with it.
 */
export default function SiteSelect({
  id,
  value,
  options,
  onChange,
  icons,
  className = "",
}: {
  id: string;
  value: string;
  options: readonly string[];
  onChange: (value: string) => void;
  /** Optional icon per option, shown beside it in the list. */
  icons?: Partial<Record<string, LucideIcon>>;
  className?: string;
}) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(() => Math.max(0, options.indexOf(value)));
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  // Close when the pointer goes down anywhere outside.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  // Focus the list once it opens, so arrow keys and screen readers land there.
  useEffect(() => {
    if (open) listRef.current?.focus();
  }, [open]);

  const show = (index = Math.max(0, options.indexOf(value))) => {
    setActive(index);
    setOpen(true);
  };
  const close = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };
  const pick = (index: number) => {
    onChange(options[index]);
    close();
  };

  const onTriggerKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
      e.preventDefault();
      show();
    }
  };

  const onListKey = (e: KeyboardEvent<HTMLUListElement>) => {
    const last = options.length - 1;
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setActive((i) => Math.min(last, i + 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        setActive((i) => Math.max(0, i - 1));
        break;
      case "Home":
        e.preventDefault();
        setActive(0);
        break;
      case "End":
        e.preventDefault();
        setActive(last);
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        pick(active);
        break;
      case "Escape":
        e.preventDefault();
        close();
        break;
      case "Tab":
        setOpen(false);
        break;
      default:
        if (e.key.length === 1) {
          const found = options.findIndex((o) => o.toLowerCase().startsWith(e.key.toLowerCase()));
          if (found >= 0) setActive(found);
        }
    }
  };

  return (
    <div className="s-select" ref={rootRef}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        className={`f-control s-select-trigger ${className}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onTriggerKey}
      >
        <span className="s-select-value">{value}</span>
        <ChevronDown className="s-select-chevron" strokeWidth={1.8} aria-hidden="true" />
      </button>

      {open ? (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          tabIndex={-1}
          aria-labelledby={id}
          aria-activedescendant={`${listId}-${active}`}
          className="s-select-list"
          onKeyDown={onListKey}
        >
          {options.map((option, index) => (
            <li
              key={option}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={option === value}
              data-active={index === active || undefined}
              className="s-select-option"
              onPointerEnter={() => setActive(index)}
              onClick={() => pick(index)}
            >
              <span className="s-select-check" aria-hidden="true">
                {option === value ? <Check strokeWidth={2} /> : null}
              </span>
              {(() => {
                const Icon = icons?.[option];
                return Icon ? <Icon className="s-select-icon" strokeWidth={1.6} aria-hidden="true" /> : null;
              })()}
              {option}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
