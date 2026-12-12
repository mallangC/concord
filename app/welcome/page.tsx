import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { DetailsForm } from "@/components/DetailsForm";
import { Monogram } from "@/components/Monogram";
import { getSignedInMember } from "@/lib/dal";

export const metadata: Metadata = { title: "Welcome" };

/** First sign-in: the member's details, before the club pages. */
export default async function WelcomePage() {
  const member = await getSignedInMember();
  if (member.detailsComplete) redirect("/members");

  return (
    <div className="on-green flex flex-1 flex-col items-center justify-center bg-green px-5 py-16">
      <Monogram size={72} className="mb-10 text-brass-light" />
      <main className="engraved w-full max-w-[40rem] px-6 py-12 sm:px-12">
        <h1 className="text-center font-display text-4xl">Welcome to the club</h1>
        <p className="mx-auto mt-4 max-w-[44ch] text-center text-moss">
          Before you begin, please give the committee a few details. Only the committee sees them.
        </p>
        <div className="mt-10">
          <DetailsForm email={member.email} details={member.details} first />
        </div>
      </main>
    </div>
  );
}
