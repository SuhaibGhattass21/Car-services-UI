const latin = (s: string) =>
  s
    .replaceAll(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660))
    .replaceAll(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x6f0));

/** Arabic-Indic digits to Latin, so an Arabic keyboard never produces a value the API rejects. */
export const toLatinDigits = latin;

/** "010 1234 5678", "+20 10 1234 5678", "0020…" -> "+201012345678". Null when it is not a number we can send. */
export function toE164(text: string): string | null {
  const s = latin(text).replaceAll(/[\s()-]/g, '');
  const egypt = s.match(/^(?:\+?20|0020|0)(1[0125]\d{8})$/);
  if (egypt) return `+20${egypt[1]}`;
  return /^\+[1-9]\d{7,14}$/.test(s) ? s : null;
}
