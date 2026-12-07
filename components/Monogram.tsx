type Props = {
  size?: number;
  animated?: boolean;
  className?: string;
};

/** Two joined rings: con + cor, "with one heart". */
export function Monogram({ size = 40, animated = false, className }: Props) {
  const ring = animated ? "ring" : undefined;
  return (
    <svg
      width={size}
      height={size * 0.62}
      viewBox="0 0 64 40"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.25}
      aria-hidden="true"
      className={className}
    >
      <circle className={ring} cx="24" cy="20" r="17" pathLength={200} />
      <circle className={ring} cx="40" cy="20" r="17" pathLength={200} />
    </svg>
  );
}
