'use client';

import { CircleCheck, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from 'react';

const Toast = createContext<(message: string) => void>(() => {});

/** `const toast = useToast(); toast(t('accepted'))`. The message repeats the verb of the button: "Request accepted". */
export const useToast = () => useContext(Toast);

/** One polite live region for the whole portal. A new toast replaces the old one. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const t = useTranslations('page');
  const [shown, setShown] = useState<{ id: number; message: string } | null>(null);
  const toast = useCallback((message: string) => setShown((s) => ({ id: (s?.id ?? 0) + 1, message })), []);
  useEffect(() => {
    if (!shown) return;
    const timer = setTimeout(() => setShown(null), 6_000);
    return () => clearTimeout(timer);
  }, [shown]);
  return (
    <Toast.Provider value={toast}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex justify-center"
      >
        {shown && (
          <p
            key={shown.id}
            className="rise pointer-events-auto flex items-center gap-3 rounded-md bg-ink px-4 py-3 text-sm font-semibold text-canvas shadow-float"
          >
            <CircleCheck aria-hidden className="size-5 shrink-0" />
            {shown.message}
            <button
              type="button"
              aria-label={t('close')}
              className="rounded-sm p-1"
              onClick={() => setShown(null)}
            >
              <X aria-hidden className="size-4" />
            </button>
          </p>
        )}
      </div>
    </Toast.Provider>
  );
}
