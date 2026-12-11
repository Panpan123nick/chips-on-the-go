// Web preview uses localStorage. The phone build uses expo-sqlite (storage.ts).

export function loadJSON<T>(key: string): T | null {
  try {
    const raw = globalThis.localStorage?.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function saveJSON(key: string, value: unknown) {
  try {
    globalThis.localStorage?.setItem(key, JSON.stringify(value));
  } catch {}
}

export function removeKey(key: string) {
  try {
    globalThis.localStorage?.removeItem(key);
  } catch {}
}
