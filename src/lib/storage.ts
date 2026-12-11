import Storage from 'expo-sqlite/kv-store';

// Everything is saved on the phone. No account or internet needed.

export function loadJSON<T>(key: string): T | null {
  try {
    const raw = Storage.getItemSync(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function saveJSON(key: string, value: unknown) {
  try {
    Storage.setItemSync(key, JSON.stringify(value));
  } catch {
    // Saving is best effort. The game keeps working in memory.
  }
}

export function removeKey(key: string) {
  try {
    Storage.removeItemSync(key);
  } catch {}
}
