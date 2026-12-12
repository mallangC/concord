"use client";

import { useState, useTransition } from "react";
import { saveMyDetails } from "@/app/(club)/actions";
import { Button, Field } from "@/components/Field";
import type { MemberDetails } from "@/lib/types";

/**
 * The member's own details. On first sign-in (`first`) it also offers a secretary's
 * address, optional and set apart, and goes on to the club pages once saved.
 */
export function DetailsForm({
  email,
  details,
  first = false,
  onSaved,
  onCancel,
}: {
  email: string;
  details: MemberDetails;
  first?: boolean;
  onSaved?: () => void;
  onCancel?: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<{ text: string; error: boolean } | null>(null);

  return (
    <form
      action={(form) =>
        startTransition(async () => {
          const result = await saveMyDetails(form);
          setStatus(result.ok ? { text: result.message ?? "Saved.", error: false } : { text: result.error, error: true });
          if (result.ok) onSaved?.();
        })
      }
      className="grid gap-x-8 gap-y-6 sm:grid-cols-2"
    >
      {first && <input type="hidden" name="first" value="1" />}
      <Field id="d-family" name="familyName" label="Family name" required autoComplete="family-name" maxLength={100} defaultValue={details.familyName} />
      <Field id="d-given" name="givenName" label="Given name" required autoComplete="given-name" maxLength={100} defaultValue={details.givenName} />
      <Field id="d-country" name="country" label="Country" required autoComplete="country-name" maxLength={100} defaultValue={details.country} />
      <Field id="d-phone" name="phone" label="Phone" type="tel" required autoComplete="tel" maxLength={40} placeholder="+81 90 1234 5678" defaultValue={details.phone} />
      <Field id="d-company" name="company" label="Company" required autoComplete="organization" maxLength={200} defaultValue={details.company} />
      <Field id="d-title" name="jobTitle" label="Position" required autoComplete="organization-title" maxLength={200} defaultValue={details.jobTitle} />

      <div className="sm:col-span-2">
        <Field id="d-email" label="Email" type="email" value={email} readOnly aria-describedby="d-email-hint" className="[&_input]:text-moss" />
        <p id="d-email-hint" className="mt-2 text-sm text-moss">
          The address you sign in with. To change it, write to the secretary.
        </p>
      </div>

      {first && (
        <fieldset className="mt-4 border-t border-rule pt-6 sm:col-span-2">
          <legend className="pr-3 text-moss">
            Your secretary <span className="italic">(optional)</span>
          </legend>
          <p className="mt-2 text-sm text-moss">
            Invitations and notices emailed by the club can be copied to your secretary.
            You can add or change this later under My details.
          </p>
          <Field id="d-secretary" name="secretary" label="Secretary's email" type="email" autoComplete="off" className="mt-4" />
        </fieldset>
      )}

      <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
        <Button type="submit" disabled={pending}>
          {first ? "Continue to the club" : "Save changes"}
        </Button>
        {onCancel && (
          <Button type="button" variant="quiet" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <p className={`text-sm ${status?.error ? "text-oxblood" : "text-green"}`} aria-live="polite">
          {status?.text}
        </p>
      </div>
    </form>
  );
}
