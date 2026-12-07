import { Suspense } from "react";
import { ClubNav } from "@/components/ClubNav";
import { getMember } from "@/lib/dal";
import { isAdmin } from "@/lib/types";

export default function ClubLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Suspense fallback={<ClubNav isAdmin={false} />}>
        <MemberNav />
      </Suspense>
      <div className="flex-1 px-5 py-12 md:px-8 md:py-16">
        <div className="mx-auto max-w-6xl">{children}</div>
      </div>
    </>
  );
}

async function MemberNav() {
  const member = await getMember();
  return <ClubNav isAdmin={isAdmin(member.role)} />;
}
