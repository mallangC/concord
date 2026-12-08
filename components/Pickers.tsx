"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { formatDate, formatTime } from "@/lib/format";

/* ------------------------------------------------------------------ shared */

const popoverClass =
  "absolute left-0 top-full z-30 mt-2 border border-brass/60 bg-paper shadow-[0_14px_34px_-14px_rgba(21,42,34,0.5)]";

/** A field-styled button that opens a popover. The value travels in a hidden input. */
function PickerShell({
  id,
  label,
  name,
  value,
  display,
  placeholder,
  open,
  setOpen,
  className,
  children,
}: {
  id: string;
  label: string;
  name: string;
  value: string;
  display: string;
  placeholder: string;
  open: boolean;
  setOpen: (open: boolean) => void;
  className?: string;
  children: ReactNode;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverId = useId();

  // Close on outside click.
  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open, setOpen]);

  return (
    <div
      ref={rootRef}
      className={`relative ${className ?? ""}`}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          e.preventDefault();
          e.stopPropagation();
          setOpen(false);
          triggerRef.current?.focus();
        }
      }}
    >
      <label htmlFor={id} className="block text-sm text-moss">
        {label}
      </label>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? popoverId : undefined}
        onClick={() => setOpen(!open)}
        className={`mt-1 flex w-full items-center justify-between gap-3 border-0 border-b bg-transparent py-2 text-left outline-none transition-colors focus-visible:outline-none ${
          open ? "border-brass" : "border-rule hover:border-moss focus:border-brass"
        }`}
      >
        <span className={value ? "text-ink" : "text-moss/70"}>{value ? display : placeholder}</span>
        <svg
          aria-hidden="true"
          viewBox="0 0 12 12"
          className={`h-3 w-3 shrink-0 text-brass transition-transform ${open ? "rotate-180" : ""}`}
        >
          <path d="M2 4.5 6 8.5 10 4.5" fill="none" stroke="currentColor" strokeWidth="1.2" />
        </svg>
      </button>
      <input type="hidden" name={name} value={value} />
      {open && (
        <div id={popoverId} role="dialog" aria-label={label} className={popoverClass}>
          {children}
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------- date */

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const pad = (n: number) => String(n).padStart(2, "0");
const toIso = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;
const daysIn = (y: number, m: number) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();

function parts(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return { y, m: m - 1, d };
}

/** Shift an ISO date by days, staying in calendar arithmetic (no time zones). */
function addDays(iso: string, days: number) {
  const { y, m, d } = parts(iso);
  const t = new Date(Date.UTC(y, m, d + days));
  return toIso(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate());
}

function addMonths(iso: string, months: number) {
  const { y, m, d } = parts(iso);
  const first = new Date(Date.UTC(y, m + months, 1));
  const ny = first.getUTCFullYear();
  const nm = first.getUTCMonth();
  return toIso(ny, nm, Math.min(d, daysIn(ny, nm)));
}

type DateProps = {
  id: string;
  name: string;
  label: string;
  value: string;
  onChange: (iso: string) => void;
  /** Today in the club's time zone, marked on the calendar. */
  today: string;
  min?: string;
  max?: string;
  className?: string;
};

export function DatePicker({ id, name, label, value, onChange, today, min, max, className }: DateProps) {
  const [open, setOpen] = useState(false);
  // The day that holds keyboard focus; its month is the one shown.
  const [cursor, setCursor] = useState(value || today);
  const gridRef = useRef<HTMLDivElement>(null);
  const focusOnRender = useRef(false);

  const outOfRange = (iso: string) => (min !== undefined && iso < min) || (max !== undefined && iso > max);

  function openWith(next: boolean) {
    if (next) {
      setCursor(value || (min && today < min ? min : today));
      focusOnRender.current = true;
    }
    setOpen(next);
  }

  useEffect(() => {
    if (open && focusOnRender.current) {
      focusOnRender.current = false;
      gridRef.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus();
    }
  });

  function pick(iso: string) {
    if (outOfRange(iso)) return;
    onChange(iso);
    setOpen(false);
    document.getElementById(id)?.focus();
  }

  function move(next: string) {
    setCursor(next);
    focusOnRender.current = true;
  }

  function onGridKeyDown(e: React.KeyboardEvent) {
    const step: Record<string, () => string> = {
      ArrowLeft: () => addDays(cursor, -1),
      ArrowRight: () => addDays(cursor, 1),
      ArrowUp: () => addDays(cursor, -7),
      ArrowDown: () => addDays(cursor, 7),
      PageUp: () => addMonths(cursor, -1),
      PageDown: () => addMonths(cursor, 1),
    };
    if (step[e.key]) {
      e.preventDefault();
      move(step[e.key]());
    }
  }

  const { y, m } = parts(cursor);
  const lead = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7; // Monday first
  const cells: (string | null)[] = [
    ...Array<null>(lead).fill(null),
    ...Array.from({ length: daysIn(y, m) }, (_, i) => toIso(y, m, i + 1)),
  ];
  const monthName = new Date(Date.UTC(y, m, 1)).toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  const canPrev = !min || toIso(y, m, 1) > min;
  const canNext = !max || toIso(y, m, daysIn(y, m)) < max;

  const navButton =
    "flex h-8 w-8 items-center justify-center rounded-[2px] text-brass transition-colors hover:bg-green/10 disabled:opacity-30 disabled:hover:bg-transparent";

  return (
    <PickerShell
      id={id}
      label={label}
      name={name}
      value={value}
      display={value ? formatDate(value, { weekday: "long" }) : ""}
      placeholder="Choose a date"
      open={open}
      setOpen={openWith}
      className={className}
    >
      <div className="w-[19rem] max-w-[calc(100vw-3rem)] px-4 pb-4 pt-3">
        <div className="flex items-center justify-between">
          <button
            type="button"
            className={navButton}
            disabled={!canPrev}
            aria-label="Previous month"
            onClick={() => setCursor(addMonths(cursor, -1))}
          >
            <svg aria-hidden="true" viewBox="0 0 12 12" className="h-3 w-3">
              <path d="M7.5 2 3.5 6l4 4" fill="none" stroke="currentColor" strokeWidth="1.2" />
            </svg>
          </button>
          <p aria-live="polite" className="font-display text-lg">
            {monthName}
          </p>
          <button
            type="button"
            className={navButton}
            disabled={!canNext}
            aria-label="Next month"
            onClick={() => setCursor(addMonths(cursor, 1))}
          >
            <svg aria-hidden="true" viewBox="0 0 12 12" className="h-3 w-3">
              <path d="M4.5 2l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.2" />
            </svg>
          </button>
        </div>

        <div className="mt-2 grid grid-cols-7 border-b border-rule pb-1 text-center text-xs uppercase tracking-[0.08em] text-moss">
          {WEEKDAYS.map((w) => (
            <span key={w} aria-hidden="true">
              {w.slice(0, 2)}
            </span>
          ))}
        </div>

        <div ref={gridRef} role="grid" onKeyDown={onGridKeyDown} className="mt-2 grid grid-cols-7 gap-y-1">
          {cells.map((iso, i) => {
            if (!iso) return <span key={`blank-${i}`} />;
            const disabled = outOfRange(iso);
            const selected = iso === value;
            const isToday = iso === today;
            return (
              <button
                key={iso}
                type="button"
                tabIndex={iso === cursor ? 0 : -1}
                disabled={disabled}
                aria-pressed={selected}
                aria-label={formatDate(iso, { weekday: "long" })}
                aria-current={isToday ? "date" : undefined}
                onClick={() => pick(iso)}
                onFocus={() => setCursor(iso)}
                className={`relative mx-auto flex h-9 w-9 items-center justify-center rounded-[2px] text-[0.95rem] tabular-nums transition-colors ${
                  selected
                    ? "bg-green text-paper"
                    : disabled
                      ? "text-moss/35"
                      : "text-ink hover:bg-green/10"
                }`}
              >
                {Number(iso.slice(8))}
                {isToday && (
                  <span
                    aria-hidden="true"
                    className={`absolute bottom-1 left-1/2 h-px w-3 -translate-x-1/2 ${
                      selected ? "bg-brass-light" : "bg-brass"
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </PickerShell>
  );
}

/* -------------------------------------------------------------------- time */

const HOURS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const MINUTES = Array.from({ length: 12 }, (_, i) => pad(i * 5));

function splitTime(hhmm: string) {
  const [h, min] = hhmm.split(":");
  const hour = Number(h);
  return { hour12: hour % 12 || 12, minute: min, pm: hour >= 12 };
}

function joinTime(hour12: number, minute: string, pm: boolean) {
  return `${pad((hour12 % 12) + (pm ? 12 : 0))}:${minute}`;
}

type TimeProps = {
  id: string;
  name: string;
  label: string;
  value: string;
  onChange: (hhmm: string) => void;
  className?: string;
};

export function TimePicker({ id, name, label, value, onChange, className }: TimeProps) {
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const { hour12, minute, pm } = splitTime(value || "19:00");

  // On open, scroll the chosen hour and minute into view and focus the hour.
  useEffect(() => {
    if (!open) return;
    const chosen = panelRef.current?.querySelectorAll<HTMLElement>('[aria-checked="true"]');
    chosen?.forEach((el) => el.scrollIntoView({ block: "center" }));
    chosen?.[0]?.focus();
  }, [open]);

  const cell = (on: boolean) =>
    `block w-full rounded-[2px] px-3 py-1.5 text-center text-[0.95rem] tabular-nums transition-colors ${
      on ? "bg-green text-paper" : "text-ink hover:bg-green/10"
    }`;

  /** Arrow keys move between options in a column, as in a radio group. */
  function onColumnKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (!["ArrowDown", "ArrowUp"].includes(e.key)) return;
    e.preventDefault();
    const options = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]'));
    const i = options.indexOf(document.activeElement as HTMLButtonElement);
    const next = options[(i + (e.key === "ArrowDown" ? 1 : -1) + options.length) % options.length];
    next?.focus();
    next?.click();
  }

  function column(labelText: string, children: ReactNode, showLabel = true) {
    return (
      <div className="flex min-w-0 flex-col">
        <p
          aria-hidden="true"
          className="h-[1.6rem] border-b border-rule pb-1 text-center text-xs uppercase tracking-[0.08em] text-moss"
        >
          {showLabel ? labelText : ""}
        </p>
        <div
          role="radiogroup"
          aria-label={labelText}
          onKeyDown={onColumnKeyDown}
          className="mt-2 grid max-h-52 gap-0.5 overflow-y-auto overscroll-contain pr-1"
        >
          {children}
        </div>
      </div>
    );
  }

  return (
    <PickerShell
      id={id}
      label={label}
      name={name}
      value={value}
      display={value ? (formatTime(value) ?? value) : ""}
      placeholder="Choose a time"
      open={open}
      setOpen={setOpen}
      className={className}
    >
      <div ref={panelRef} className="w-[17rem] max-w-[calc(100vw-3rem)] px-4 pb-4 pt-3">
        <div className="grid grid-cols-[1fr_1fr_auto] gap-3">
          {column(
            "Hour",
            HOURS.map((h) => (
              <button
                key={h}
                type="button"
                role="radio"
                aria-checked={h === hour12}
                tabIndex={h === hour12 ? 0 : -1}
                onClick={() => onChange(joinTime(h, minute, pm))}
                className={cell(h === hour12)}
              >
                {h}
              </button>
            )),
          )}
          {column(
            "Minute",
            MINUTES.map((mm) => (
              <button
                key={mm}
                type="button"
                role="radio"
                aria-checked={mm === minute}
                tabIndex={mm === minute ? 0 : -1}
                onClick={() => onChange(joinTime(hour12, mm, pm))}
                className={cell(mm === minute)}
              >
                {mm}
              </button>
            )),
          )}
          {column(
            "am or pm",
            [false, true].map((isPm) => (
              <button
                key={String(isPm)}
                type="button"
                role="radio"
                aria-checked={isPm === pm}
                aria-label={isPm ? "pm" : "am"}
                tabIndex={isPm === pm ? 0 : -1}
                onClick={() => onChange(joinTime(hour12, minute, isPm))}
                className={cell(isPm === pm)}
              >
                {isPm ? "pm" : "am"}
              </button>
            )),
            false,
          )}
        </div>
        <div className="mt-4 flex items-center justify-between border-t border-rule pt-3">
          <span className="font-display text-lg">{formatTime(joinTime(hour12, minute, pm))}</span>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              document.getElementById(id)?.focus();
            }}
            className="rounded-[2px] bg-green px-4 py-1.5 text-sm text-paper transition-colors hover:bg-green-deep"
          >
            Done
          </button>
        </div>
      </div>
    </PickerShell>
  );
}
