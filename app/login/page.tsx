import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Monogram } from "@/components/Monogram";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <div className="on-green flex flex-1 flex-col items-center justify-center bg-green px-5 py-16">
      <Link href="/" className="mb-10 text-brass-light" aria-label="Concord Club home">
        <Monogram size={72} />
      </Link>
      <main className="engraved w-full max-w-[26rem] px-8 py-12 sm:px-12">
        <Suspense>
          <LoginForm />
        </Suspense>
      </main>
      <p className="mt-10 max-w-[30ch] text-center text-sm text-paper/70">
        Membership is by invitation. If you have not received one, there is
        nothing to sign in to yet.
      </p>
    </div>
  );
}
