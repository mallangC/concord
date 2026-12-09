import type { ClubEvent } from "./types";

/** The admin's own map link, or a Google Maps search for the place and city. */
export function mapHref(event: Pick<ClubEvent, "mapUrl" | "place" | "city">) {
  if (event.mapUrl) return event.mapUrl;
  const query = [event.place, event.city].filter(Boolean).join(", ");
  return query ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}` : undefined;
}

/**
 * Splits notice text into plain runs and links. Two forms are understood:
 *   [the words](https://example.com)   links the words
 *   https://example.com                links the address as written
 * Only http and https addresses become links; everything else stays text.
 * Shared by the site (RichText) and the notice email, so both read text the same way.
 */
export type TextPart = { text: string } | { href: string; label: string };

const LINK = /\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<]+)/g;

/** Punctuation that usually ends a sentence rather than an address. */
const TRAILING = /[.,;:!?)\]'"]+$/;

export function splitLinks(text: string): TextPart[] {
  const parts: TextPart[] = [];
  let last = 0;
  for (const match of text.matchAll(LINK)) {
    const start = match.index;
    const [whole, label, labelled, bare] = match;
    if (start > last) parts.push({ text: text.slice(last, start) });
    if (label && labelled) {
      parts.push({ href: labelled, label });
      last = start + whole.length;
    } else {
      const tail = bare.match(TRAILING)?.[0] ?? "";
      const href = tail ? bare.slice(0, -tail.length) : bare;
      parts.push({ href, label: href });
      last = start + href.length;
    }
  }
  if (last < text.length) parts.push({ text: text.slice(last) });
  return parts;
}
