'use client';

import { useEffect, useRef } from 'react';

const TIME = 700;
/** A number that counts up once when its card appears. A later poll changes it without a show. */
export function CountUp({ value, format }: { value: number; format: (n: number) => string }) {
  const shown = useRef<HTMLSpanElement>(null);
  const done = useRef(false);
  useEffect(() => {
    const el = shown.current;
    if (!el || done.current || value === 0) return;
    done.current = true;
    if (!window.matchMedia?.('(prefers-reduced-motion: no-preference)').matches) return;
    const whole = Number.isInteger(value);
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const part = Math.min((now - start) / TIME, 1);
      const eased = value * (1 - (1 - part) ** 3);
      el.textContent = format(part === 1 ? value : whole ? Math.round(eased) : Math.round(eased * 10) / 10);
      if (part < 1) frame = requestAnimationFrame(step);
    });
    return () => {
      cancelAnimationFrame(frame);
      el.textContent = format(value);
    };
  }, [value, format]);
  return <span ref={shown}>{format(value)}</span>;
}
