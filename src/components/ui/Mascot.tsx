import { useId } from "react";
import { BUBBLE, EYES, STOPS } from "./mascot-shape";

/** The app's face: a speech bubble with eyes. */
export function Mascot({ className = "size-8" }: { className?: string }) {
  const id = useId();
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={`shrink-0 ${className}`}>
      <defs>
        <linearGradient id={id} x1="6" y1="8" x2="58" y2="56" gradientUnits="userSpaceOnUse">
          {STOPS.map(({ offset, color }) => (
            <stop key={offset} offset={offset} stopColor={color} />
          ))}
        </linearGradient>
      </defs>
      <path fill={`url(#${id})`} d={BUBBLE} />
      {EYES.map((x) => (
        <rect key={x} x={x} y="21" width="7" height="15" rx="3.500" fill="#fff" />
      ))}
    </svg>
  );
}
