import { Fragment, type ReactNode } from "react";

/**
 * Turns plain notice text into text with links. Two forms are understood:
 *   [the words](https://example.com)   links the words
 *   https://example.com                links the address as written
 * Only http and https addresses become links; everything else stays text.
 */
const LINK = /\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<]+)/g;

/** Punctuation that usually ends a sentence rather than an address. */
const TRAILING = /[.,;:!?)\]'"]+$/;

const linkClass =
  "break-words border-b border-brass/60 text-green transition-colors hover:border-green hover:text-green-deep";

function Link({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>
      {children}
    </a>
  );
}

export function RichText({ text }: { text: string }) {
  const parts: ReactNode[] = [];
  let last = 0;

  for (const match of text.matchAll(LINK)) {
    const start = match.index;
    const [whole, label, labelled, bare] = match;
    parts.push(text.slice(last, start));

    if (label && labelled) {
      parts.push(<Link href={labelled}>{label}</Link>);
      last = start + whole.length;
    } else {
      const tail = bare.match(TRAILING)?.[0] ?? "";
      const href = tail ? bare.slice(0, -tail.length) : bare;
      parts.push(<Link href={href}>{href}</Link>);
      last = start + href.length;
    }
  }
  parts.push(text.slice(last));

  return (
    <>
      {parts.map((part, i) => (
        <Fragment key={i}>{part}</Fragment>
      ))}
    </>
  );
}
