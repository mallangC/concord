import type { Metadata } from "next";
import { Suspense } from "react";
import { signOut } from "@/app/login/actions";
import { AccountDetails } from "@/components/AccountDetails";
import { SecretaryEmail } from "@/components/SecretaryEmail";
import { getMember } from "@/lib/dal";

export const metadata: Metadata = { title: "My details" };

export default function AccountPage() {
  return (
    <>
      <h1 className="font-display text-4xl md:text-5xl">My details</h1>
      <Suspense fallback={<p className="mt-12 text-moss">Loading your details</p>}>
        <Account />
      </Suspense>
    </>
  );
}

async function Account() {
  const member = await getMember();
  const clubAccount = member.email.toLowerCase().endsWith("@concordclub.jp");

  return (
    <div className="max-w-3xl">
      {clubAccount ? (
        <p className="mt-4 text-moss">This is the club&apos;s own account, signed in as {member.email}.</p>
      ) : (
        <>
          <AccountDetails email={member.email} details={member.details} />
          <SecretaryEmail current={member.secretaryEmail} />
        </>
      )}

      <section aria-labelledby="signout-heading" className="mt-16 border-t border-rule pt-10">
        <h2 id="signout-heading" className="text-moss">
          Signing out
        </h2>
        <p className="mt-2 text-sm text-moss">Signed in as {member.email}.</p>
        <form action={signOut} className="mt-5">
          <button className="rounded-[2px] border border-green/30 px-5 py-2.5 text-[1.1rem] text-green transition-colors hover:border-green">
            Sign out
          </button>
        </form>
      </section>
    </div>
  );
}
