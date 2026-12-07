import { useId } from "react";

type Props = {
  size?: number;
  animated?: boolean;
  className?: string;
};

/*
 * Two Cs for Concord Club, both opening to the right and linked like rings:
 * the right C passes over the left at the top, under it at the bottom.
 * Each C is an outer circle minus an inner circle shifted right, which gives
 * the thick-left, thin-right stress of a Caslon C.
 */
const C_LEFT =
  "M7,20 a17,17 0 1,0 34,0 a17,17 0 1,0 -34,0 Z M9.5,20 a15.2,15.2 0 1,0 30.4,0 a15.2,15.2 0 1,0 -30.4,0 Z";
const C_RIGHT =
  "M23,20 a17,17 0 1,0 34,0 a17,17 0 1,0 -34,0 Z M25.5,20 a15.2,15.2 0 1,0 30.4,0 a15.2,15.2 0 1,0 -30.4,0 Z";
// Opening of each C: a wedge of +/-34 degrees from its centre.
const GAP_LEFT = "24,20 48.87,3.22 48.87,36.78";
const GAP_RIGHT = "40,20 64.87,3.22 64.87,36.78";
// Where the rings cross (mid radius 16.1): x = 32, y = 20 -/+ 14.0.
const CROSS_TOP = { cx: 32, cy: 5.98 };
const CROSS_BOTTOM = { cx: 32, cy: 34.02 };

export function Monogram({ size = 40, animated = false, className }: Props) {
  const id = useId().replace(/:/g, "");
  const ids = {
    top: `${id}-top`,
    bottom: `${id}-bottom`,
    left: `${id}-left`,
    right: `${id}-right`,
  };

  return (
    <svg
      width={size}
      height={size * 0.625}
      viewBox="0 0 64 40"
      fill="currentColor"
      aria-hidden="true"
      className={[animated ? "monogram-reveal" : "", className].filter(Boolean).join(" ")}
    >
      <defs>
        <clipPath id={ids.top}>
          <circle {...CROSS_TOP} r="4" />
        </clipPath>
        <clipPath id={ids.bottom}>
          <circle {...CROSS_BOTTOM} r="4" />
        </clipPath>
        <mask id={ids.left} maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="40">
          <rect width="64" height="40" fill="#fff" />
          <polygon points={GAP_LEFT} fill="#000" />
          {/* the right C passes over the left one at the top */}
          <circle cx="40" cy="20" r="16.1" fill="none" stroke="#000" strokeWidth="4.2" clipPath={`url(#${ids.top})`} />
        </mask>
        <mask id={ids.right} maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="40">
          <rect width="64" height="40" fill="#fff" />
          <polygon points={GAP_RIGHT} fill="#000" />
          {/* the left C passes over the right one at the bottom */}
          <circle cx="24" cy="20" r="16.1" fill="none" stroke="#000" strokeWidth="4.2" clipPath={`url(#${ids.bottom})`} />
        </mask>
      </defs>
      <path d={C_LEFT} fillRule="evenodd" mask={`url(#${ids.left})`} />
      <path d={C_RIGHT} fillRule="evenodd" mask={`url(#${ids.right})`} />
    </svg>
  );
}
