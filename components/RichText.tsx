import { splitLinks } from "@/lib/links";

const linkClass =
  "break-words border-b border-brass/60 text-green transition-colors hover:border-green hover:text-green-deep";

/** Notice text with its links made live. See lib/links.ts for what counts as a link. */
export function RichText({ text }: { text: string }) {
  return (
    <>
      {splitLinks(text).map((part, i) =>
        "href" in part ? (
          <a key={i} href={part.href} target="_blank" rel="noopener noreferrer" className={linkClass}>
            {part.label}
          </a>
        ) : (
          <span key={i}>{part.text}</span>
        ),
      )}
    </>
  );
}
