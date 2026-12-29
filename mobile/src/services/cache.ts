/*
 * Keeps an answer for a short time and shares it between screens that ask
 * at once. In memory only: closing the app clears it. Failures aren't kept.
 */
const entries = new Map<string, {expires: number; value: Promise<unknown>}>();

export function cached<T>(key: string, milliseconds: number, load: () => Promise<T>): Promise<T> {
  const entry = entries.get(key);
  if (entry && entry.expires > Date.now()) return entry.value as Promise<T>;
  const value = load();
  entries.set(key, {expires: Date.now() + milliseconds, value});
  value.catch(() => {
    if (entries.get(key)?.value === value) entries.delete(key);
  });
  return value;
}

export function forget(key: string): void {
  entries.delete(key);
}

export function forgetAll(prefix: string): void {
  for (const key of entries.keys()) if (key.startsWith(prefix)) entries.delete(key);
}
