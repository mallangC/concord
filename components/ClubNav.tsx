"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "@/app/login/actions";
import { Monogram } from "./Monogram";

const links = [
  { href: "/members", label: "Notices" },
  { href: "/events", label: "Events" },
  { href: "/admin", label: "Admin", adminOnly: true },
];

export function ClubNav({ isAdmin }: { isAdmin: boolean }) {
  const pathname = usePathname();
  return (
    <header className="on-green bg-green text-paper">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-3 px-5 py-4 md:px-8">
        <Link href="/members" className="flex items-center gap-3">
          <Monogram size={34} className="text-brass-light" />
          <span className="font-display text-xl tracking-[0.04em]">
            Concord Club
          </span>
        </Link>
        <nav aria-label="Main" className="flex items-center gap-6 text-[0.95rem]">
          {links
            .filter((l) => !l.adminOnly || isAdmin)
            .map((l) => {
              const active = pathname.startsWith(l.href);
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  aria-current={active ? "page" : undefined}
                  className={`border-b pb-0.5 transition-colors ${
                    active
                      ? "border-brass-light text-paper"
                      : "border-transparent text-paper/70 hover:text-paper"
                  }`}
                >
                  {l.label}
                </Link>
              );
            })}
          <form action={signOut}>
            <button className="border-b border-transparent pb-0.5 text-paper/70 hover:text-paper">
              Sign out
            </button>
          </form>
        </nav>
      </div>
    </header>
  );
}
