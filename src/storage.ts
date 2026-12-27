export const STORAGE_KEYS = {
  BOOKMARKS: 'moonboard-bookmarks',
  WEATHER: 'moonboard-weather',
  POMODORO: 'moonboard-pomodoro',
  SKY: 'moonboard-sky',
  SESSIONS: 'moonboard-sessions',
} as const;

type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];

export function load<T>(
  key: StorageKey,
  isValid: (data: unknown) => data is T,
  fallback: T,
): T {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(key) ?? 'null');
    return isValid(data) ? data : fallback;
  } catch {
    return fallback;
  }
}

export function save(key: StorageKey, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value));
}

export function isRecord(data: unknown): data is Record<string, unknown> {
  return typeof data === 'object' && data !== null;
}
