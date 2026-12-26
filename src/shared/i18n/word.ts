'use client';

import { useTranslations } from 'next-intl';
import { useCallback } from 'react';

/** "part_request.approve" -> "Part request approve": a code nobody translated yet still reads as words. */
const plain = (code: string) => {
  // Words from a person or an already translated name stay exactly as they are.
  if (!/^[a-z0-9]+([._-][a-z0-9]+)*$/i.test(code)) return code;
  const words = code.replaceAll(/[._-]+/g, ' ').trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
};

/** A code of the server in the page's language: `word('page_on')`. The list is messages/<locale>/codes.json. */
export function useWord() {
  const t = useTranslations('codes');
  return useCallback(
    (code: string) => {
      // A dot separates levels in next-intl, so the file writes "access.page_on" as "access-page_on".
      const key = code.replaceAll('.', '-') as never;
      return t.has(key) ? t(key) : plain(code);
    },
    [t],
  );
}

/** The same as text, where a hook cannot be called: inside a list of facts. */
export const Word = ({ code }: { code: string }) => useWord()(code);
