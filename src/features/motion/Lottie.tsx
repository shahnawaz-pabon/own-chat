"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useMotion, whenIdle } from "./motion";

interface LottieProps {
  /** One of the documents in `animations.ts`. */
  animation: object;
  loop?: boolean;
  className: string;
  /** Shown until the player has loaded, and always when animations are off. */
  children: ReactNode;
}

/** Plays a decorative Lottie animation. The player loads on demand and never delays the page. */
export function Lottie({ animation, loop = true, className, children }: LottieProps) {
  const container = useRef<HTMLSpanElement>(null);
  const [playing, setPlaying] = useState(false);
  const motion = useMotion();

  useEffect(() => {
    if (!motion) return;
    let stop: (() => void) | undefined;
    let current = true;
    const start = async () => {
      const { default: player } = await import("lottie-web/build/player/lottie_light");
      if (!current) return;
      stop = whenIdle(() => {
        if (!container.current) return;
        const item = player.loadAnimation({
          container: container.current,
          renderer: "svg",
          loop,
          // The player changes the document, so each use gets its own copy.
          animationData: structuredClone(animation),
        });
        // One step per frame of the document is enough, also on faster screens.
        item.setSubframe(false);
        stop = () => item.destroy();
        setPlaying(true);
      });
    };
    const cancel = whenIdle(() => {
      start().catch(() => undefined); // The still picture stays.
    });
    return () => {
      current = false;
      cancel();
      stop?.();
      setPlaying(false);
    };
  }, [animation, loop, motion]);

  return (
    <span
      aria-hidden
      className={`grid shrink-0 place-items-center *:col-start-1 *:row-start-1 ${className}`}
    >
      {!playing && children}
      {/* Its own layer, so that only this small area is painted again for each frame. */}
      <span ref={container} className="size-full will-change-transform contain-strict" />
    </span>
  );
}
