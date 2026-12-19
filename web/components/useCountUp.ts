"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Smoothly animates a numeric value over `durationMs` (default 600ms).
 */
export function useCountUp(target: number, durationMs = 600): number {
  const [displayValue, setDisplayValue] = useState<number>(target);
  const previousRef = useRef<number>(target);

  useEffect(() => {
    const startValue = previousRef.current;
    if (startValue === target) return;

    let frameId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      // Ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = Math.round((startValue + (target - startValue) * eased) * 100) / 100;
      setDisplayValue(next);

      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        previousRef.current = target;
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frameId);
      previousRef.current = target;
    };
  }, [target, durationMs]);

  return displayValue;
}
