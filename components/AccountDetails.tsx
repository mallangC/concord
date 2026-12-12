"use client";

import { useState } from "react";
import { DetailsForm } from "@/components/DetailsForm";
import { Button } from "@/components/Field";
import type { MemberDetails } from "@/lib/types";

const ROWS: { key: keyof MemberDetails; label: string }[] = [
  { key: "familyName", label: "Family name" },
  { key: "givenName", label: "Given name" },
  { key: "country", label: "Country" },
  { key: "phone", label: "Phone" },
  { key: "company", label: "Company" },
  { key: "jobTitle", label: "Position" },
];

/** "My details": read as a card, and opened for editing only when asked. */
export function AccountDetails({ email, details }: { email: string; details: MemberDetails }) {
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);

  if (editing) {
    return (
      <section aria-label="Edit your details" className="engraved mt-10 px-6 py-10 sm:px-10">
        <DetailsForm
          email={email}
          details={details}
          onSaved={() => {
            setEditing(false);
            setSaved(true);
          }}
          onCancel={() => setEditing(false)}
        />
      </section>
    );
  }

  return (
    <section aria-label="Your details" className="engraved mt-10 px-6 py-10 sm:px-10">
      <dl className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
        {ROWS.map(({ key, label }) => (
          <div key={key}>
            <dt className="text-sm text-moss">{label}</dt>
            <dd className="mt-1 break-words border-b border-rule py-2">{details[key] || <span className="italic text-moss">Not given</span>}</dd>
          </div>
        ))}
        <div className="sm:col-span-2">
          <dt className="text-sm text-moss">Email</dt>
          <dd className="mt-1 break-all border-b border-rule py-2">{email}</dd>
        </div>
      </dl>
      <div className="mt-8 flex flex-wrap items-center gap-4">
        <Button
          type="button"
          onClick={() => {
            setSaved(false);
            setEditing(true);
          }}
        >
          Edit details
        </Button>
        <p className="text-sm text-green" aria-live="polite">
          {saved ? "Your details are saved." : ""}
        </p>
      </div>
    </section>
  );
}
