import type { InputHTMLAttributes } from "react";

type Props = InputHTMLAttributes<HTMLInputElement> & { label: string };

export function Field({ label, id, className, ...rest }: Props) {
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-sm text-moss">
        {label}
      </label>
      <input
        id={id}
        className="mt-1 w-full border-0 border-b border-rule bg-transparent py-2 text-ink outline-none transition-colors focus:border-brass focus-visible:outline-none"
        {...rest}
      />
    </div>
  );
}

export function Button({
  className = "",
  variant = "solid",
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "solid" | "quiet" | "danger";
}) {
  const look = {
    solid: "bg-green text-paper hover:bg-green-deep",
    quiet: "border border-green/30 text-green hover:border-green",
    danger: "bg-oxblood text-paper hover:bg-[#5e2222]",
  }[variant];
  return (
    <button
      className={`rounded-[2px] px-5 py-2.5 text-[1.1rem] transition-colors disabled:opacity-50 ${look} ${className}`}
      {...rest}
    />
  );
}

/** "Email this to members": off unless ticked, offered only when something is first posted. */
export function NotifyCheckbox({ id, label }: { id: string; label: string }) {
  return (
    <div className="flex items-center gap-3">
      <input id={id} name="notify" type="checkbox" className="h-4 w-4 shrink-0 accent-green" />
      <label htmlFor={id} className="text-ink">
        {label}
      </label>
    </div>
  );
}
