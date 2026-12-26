'use client';

import { type ReactNode, useLayoutEffect, useRef } from 'react';

const ease = 'cubic-bezier(0.2, 0.8, 0.2, 1)';

/**
 * A list whose rows glide to their new place when one leaves, and slide in from the start edge when one arrives. The
 * browser does the moving. The first rows, and people who asked for less motion, get no animation.
 */
export function Sliding<T extends { id: string }>({
  items,
  children,
}: {
  items: T[];
  children: (item: T) => ReactNode;
}) {
  const list = useRef<HTMLUListElement>(null);
  const places = useRef<Map<string, number> | null>(null);
  const ids = items.map((i) => i.id).join();
  useLayoutEffect(() => {
    const ul = list.current!;
    const before = places.current;
    const now = new Map([...ul.children].map((li) => [li.id, (li as HTMLElement).offsetTop]));
    places.current = now;
    if (!before || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const from = getComputedStyle(ul).direction === 'rtl' ? 32 : -32;
    for (const li of ul.children) {
      const was = before.get(li.id);
      const moved = was === undefined ? 0 : was - now.get(li.id)!;
      if (was !== undefined && !moved) continue;
      const start =
        was === undefined
          ? { opacity: 0, transform: `translateX(${from}px)` }
          : { transform: `translateY(${moved}px)` };
      li.animate?.([start, { opacity: 1, transform: 'none' }], { duration: 220, easing: ease });
    }
  }, [ids]);
  return (
    <ul ref={list} className="relative grid gap-2">
      {items.map((item) => (
        <li key={item.id} id={`row-${item.id}`}>
          {children(item)}
        </li>
      ))}
    </ul>
  );
}
