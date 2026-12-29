"use client";

import { useEffect } from "react";
import { BUBBLE, EYES, STOPS } from "@/components/ui/mascot-shape";
import { useMotion } from "./motion";

/** One pose: how long it lasts, how far the eyes are open, and where the mascot and eyes are. */
type Pose = [milliseconds: number, open: number, lift: number, look: number];

const POSES: Pose[] = [
  [900, 1, 0, 0],
  [70, 0.45, 0, 0],
  [90, 0.12, 0, 0],
  [70, 0.45, 0, 0],
  [500, 1, 0, 0],
  [140, 1, -1.5, 2],
  [800, 1, -3, 5],
  [140, 1, -1.5, 0],
  [800, 1, 0, -5],
  [70, 0.45, 0, -2],
  [90, 0.12, 0, 0],
  [70, 0.45, 0, 0],
];

const START_DELAY = 2500;

function picture([, open, lift, look]: Pose): string {
  const stops = STOPS.map(
    ({ offset, color }) => `<stop offset="${offset}" stop-color="${color}"/>`,
  );
  const height = 15 * open;
  const eyes = EYES.map(
    (x) =>
      `<rect x="${x + look}" y="${28.5 - height / 2}" width="7" height="${height}" rx="${Math.min(3.5, height / 2)}" fill="#fff"/>`,
  );
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="6" y1="8" x2="58" y2="56" gradientUnits="userSpaceOnUse">${stops.join("")}</linearGradient></defs><g transform="translate(0 ${lift})"><path fill="url(#g)" d="${BUBBLE}"/>${eyes.join("")}</g></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/** Browsers show only the first frame of an animated icon, so this one is replaced pose by pose. */
export function useAnimatedFavicon() {
  const motion = useMotion();

  useEffect(() => {
    if (!motion) return;
    let link: HTMLLinkElement | null = null;
    let original = "";
    let index = 0;
    const next = () => {
      const pose = POSES[index % POSES.length];
      if (!link || !pose) return;
      link.href = picture(pose);
      index += 1;
      timer = setTimeout(next, pose[0]);
    };
    // React adds its own link again when it finds this one changed while the page still starts.
    let timer = setTimeout(() => {
      link = document.querySelector('link[rel="icon"]');
      original = link?.href ?? "";
      next();
    }, START_DELAY);
    return () => {
      clearTimeout(timer);
      if (link) link.href = original;
    };
  }, [motion]);
}
