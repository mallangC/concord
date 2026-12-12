"use client";

import { useState } from "react";
import { Button } from "@/components/Field";
import { saveSiteText } from "./actions";
import { Status, useAction } from "./useAction";

const ORIGINAL = "A private society for business leaders of Tokyo, Seoul and Taipei.";
const MAX = 200;

/** Wording on the public site that the owner and admins can change. */
export function AdminSiteText({ tagline }: { tagline: string }) {
  const { pending, status, run } = useAction();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(tagline);

  return (
    <section aria-labelledby="site-heading">
      <h2 id="site-heading" className="font-display text-3xl">
        Home page
      </h2>
      <p className="mt-2 max-w-[56ch] text-moss">
        The introduction under the club&apos;s name on the home page, seen by everyone who visits.
      </p>

      {editing ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            run(() => saveSiteText("tagline", value), () => setEditing(false));
          }}
          className="engraved mt-6 px-6 py-8 sm:px-8"
        >
          <label htmlFor="site-tagline" className="block text-sm text-moss">
            Introduction
          </label>
          <textarea
            id="site-tagline"
            rows={2}
            maxLength={MAX}
            autoFocus
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") setEditing(false);
              // One line of text: Enter saves rather than breaking the line.
              if (e.key === "Enter") {
                e.preventDefault();
                e.currentTarget.form?.requestSubmit();
              }
            }}
            aria-describedby="site-tagline-hint"
            className="mt-1 w-full resize-none border-0 border-b border-rule bg-transparent py-2 text-lg italic leading-relaxed outline-none focus:border-brass"
          />
          <p id="site-tagline-hint" className="mt-2 text-sm text-moss">
            {value.length} of {MAX} characters. Leave it empty to go back to the original wording.
          </p>

          {/* How it will sit on the green, at the same width as the home page. */}
          <div className="on-green mt-6 bg-green px-6 py-10 text-center text-paper">
            <p className="wordmark font-display text-2xl">Concord Club</p>
            <p className="mx-auto mt-4 max-w-[32ch] text-balance text-lg italic text-paper/80">
              {value.trim() || ORIGINAL}
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <Button type="submit" disabled={pending}>
              Save introduction
            </Button>
            <Button type="button" variant="quiet" onClick={() => setEditing(false)}>
              Cancel
            </Button>
            {value.trim() !== ORIGINAL && (
              <button
                type="button"
                onClick={() => setValue(ORIGINAL)}
                className="text-sm text-moss hover:text-ink"
              >
                Use the original wording
              </button>
            )}
          </div>
        </form>
      ) : (
        <div className="mt-6 border-y border-rule py-6">
          <p className="text-lg italic">{tagline}</p>
          <Button
            type="button"
            onClick={() => {
              setValue(tagline);
              setEditing(true);
            }}
            className="mt-5"
          >
            Edit introduction
          </Button>
        </div>
      )}

      <Status status={status} />
    </section>
  );
}
