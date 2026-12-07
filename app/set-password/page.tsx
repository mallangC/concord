import type { Metadata } from "next";
import { Monogram } from "@/components/Monogram";
import { SetPasswordForm } from "./SetPasswordForm";

export const metadata: Metadata = { title: "Choose a password" };

export default function SetPasswordPage() {
  return (
    <div className="on-green flex flex-1 flex-col items-center justify-center bg-green px-5 py-16">
      <Monogram size={72} className="mb-10 text-brass-light" />
      <main className="engraved w-full max-w-[26rem] px-8 py-12 sm:px-12">
        <SetPasswordForm />
      </main>
    </div>
  );
}
