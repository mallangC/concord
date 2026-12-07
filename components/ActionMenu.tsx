"use client";

import { useEffect, useId, useRef, useState } from "react";

export type MenuItem = {
  label: string;
  onSelect: () => void;
  /** Destructive or hard-to-undo actions. */
  danger?: boolean;
};

type Props = {
  /** Read by screen readers, e.g. "Actions for Park Min-jun". */
  label: string;
  /** Groups are separated by a rule; put risky actions in the last group. */
  groups: MenuItem[][];
  disabled?: boolean;
};

/** A "⋯" button that opens a small menu of row actions. */
export function ActionMenu({ label, groups, disabled }: Props) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const items = groups.filter((g) => g.length > 0);

  function close(returnFocus = true) {
    setOpen(false);
    if (returnFocus) triggerRef.current?.focus();
  }

  // Close on outside click.
  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      if (!rootRef.current?.contains(e.target as Node)) close(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  // Focus the first item when the menu opens.
  useEffect(() => {
    if (open) rootRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
  }, [open]);

  function onMenuKeyDown(e: React.KeyboardEvent) {
    const buttons = Array.from(
      rootRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [],
    );
    const index = buttons.indexOf(document.activeElement as HTMLElement);
    const move = (i: number) => buttons[(i + buttons.length) % buttons.length]?.focus();
    if (e.key === "ArrowDown") move(index + 1);
    else if (e.key === "ArrowUp") move(index - 1);
    else if (e.key === "Home") move(0);
    else if (e.key === "End") move(buttons.length - 1);
    else if (e.key === "Escape" || e.key === "Tab") {
      if (e.key === "Escape") e.preventDefault();
      close(e.key === "Escape");
      return;
    } else return;
    e.preventDefault();
  }

  if (items.length === 0) return null;

  return (
    <div ref={rootRef} className="relative inline-block text-left">
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setOpen(true);
          }
        }}
        className={`flex h-9 w-9 items-center justify-center rounded-[2px] text-xl leading-none transition-colors disabled:opacity-50 ${
          open ? "bg-green text-paper" : "text-moss hover:bg-green/10 hover:text-ink"
        }`}
      >
        <span aria-hidden="true" className="-mt-2">
          ⋯
        </span>
      </button>

      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label={label}
          onKeyDown={onMenuKeyDown}
          className="absolute right-0 top-full z-20 mt-1 min-w-60 border border-brass/60 bg-paper py-1 shadow-[0_10px_30px_-12px_rgba(21,42,34,0.45)]"
        >
          {items.map((group, gi) => (
            <div key={gi} role="none" className={gi > 0 ? "mt-1 border-t border-rule pt-1" : ""}>
              {group.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  role="menuitem"
                  tabIndex={-1}
                  onClick={() => {
                    close();
                    item.onSelect();
                  }}
                  className={`block w-full whitespace-nowrap px-4 py-2 text-left text-[0.95rem] outline-none focus:bg-green/10 hover:bg-green/10 ${
                    item.danger ? "text-oxblood" : "text-ink"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
