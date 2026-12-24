/** A preference cookie the server also reads (theme, language, menu). A year, this site only, never a secret. */
export const setCookie = (name: string, value: string) => {
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=31536000; samesite=lax`;
};
