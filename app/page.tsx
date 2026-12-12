import Link from "next/link";
import { Monogram } from "@/components/Monogram";
import { getSiteText } from "@/lib/site";

// The introduction is edited from the admin page, so read it on every visit.
export const dynamic = "force-dynamic";

export default async function Home() {
  const tagline = await getSiteText("tagline");
  return (
    <>
      <header className="on-green bg-green text-paper min-h-svh flex flex-col">
        <div className="flex-1 flex flex-col items-center justify-center px-6 text-center">
          <Monogram size={112} animated className="text-brass-light" />
          <h1 className="settle mt-10 wordmark font-display text-[clamp(2.4rem,8vw,6.25rem)] leading-[1.05]">
            Concord Club
          </h1>
          <p className="settle mt-8 max-w-[32ch] text-balance text-lg text-paper/80 italic">
            {tagline}
          </p>
        </div>
        <div className="flex flex-col items-center">
          <Link
            href="/login"
            className="settle small-caps border-b border-brass-light/60 pb-1 text-lg text-paper hover:border-paper transition-colors"
          >
            Member sign in
          </Link>
          {/* A brass hairline running off the bottom edge: there is more below. */}
          <a
            href="#about"
            aria-label="Read about the club"
            className="group mt-10 flex h-20 w-10 justify-center"
          >
            <span className="scroll-cue block h-full w-px bg-brass-light/70 transition-colors group-hover:bg-paper" />
          </a>
        </div>
      </header>

      <main id="about" className="scroll-mt-0 px-6 py-24 md:py-32">
        <div className="mx-auto max-w-[34rem] space-y-16">
          <section>
            <h2 className="font-display text-3xl">The club</h2>
            <p className="mt-4">
              Concord was founded in Tokyo for a small circle of people who
              build and run companies across East Asia. It keeps to fewer than
              a dozen members, so that every dinner is a single conversation
              around one table.
            </p>
          </section>

          <section>
            <h2 className="font-display text-3xl">Gatherings</h2>
            <p className="mt-4">
              Members dine together once a month in Tokyo. Four times a year
              the club meets further afield, for a weekend in Kyoto, Seoul,
              Taipei or wherever a member offers to host.
            </p>
          </section>

          <section>
            <h2 className="font-display text-3xl">Membership</h2>
            <p className="mt-4">
              Membership is by invitation from an existing member. There is no
              application. If you have received an invitation, the secretary
              will have sent your sign-in details by email.
            </p>
            <p className="mt-6">
              <Link
                href="/login"
                className="small-caps border-b border-brass pb-0.5 text-lg hover:text-green"
              >
                Sign in as a member
              </Link>
            </p>
          </section>
        </div>
      </main>

      <footer className="border-t border-rule px-6 py-10">
        <div className="mx-auto flex max-w-[34rem] items-center justify-between gap-6 text-sm text-moss">
          <span className="small-caps flex items-center gap-3 leading-snug sm:text-base">
            <Monogram size={28} className="text-brass" />
            Concord Club, Tokyo
          </span>
          <span className="small-caps whitespace-nowrap sm:text-base">Est. 2026</span>
        </div>
      </footer>
    </>
  );
}
