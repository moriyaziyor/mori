import { ReaderSettings, ReadingProgress } from '../types/mori';

const MY_LIST_KEY = 'mori_my_list_v1';
const PROGRESS_KEY = 'mori_reading_progress_v1';
const READER_SETTINGS_KEY = 'mori_reader_settings_v1';
const AUTHOR_READER_MODE_KEY = 'mori_author_reader_mode_v1';
const ADMIN_PIN_KEY = 'mori_admin_pin_v2';
const VIEWED_SESSION_KEY = 'mori_viewed_books_session_v1';

export const DEFAULT_ADMIN_PIN = 'Day.2021';

export function getMyListIds(): string[] {
  try {
    const raw = localStorage.getItem(MY_LIST_KEY);
    if (!raw) return ['zilli-kizil', 'yabanci-siginak', 'son-anda'];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function saveMyListIds(ids: string[]): void {
  try {
    localStorage.setItem(MY_LIST_KEY, JSON.stringify(ids));
  } catch {
    // ignore storage quota errors
  }
}

export function getReadingProgressMap(): Record<string, ReadingProgress> {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveReadingProgressItem(progress: ReadingProgress): Record<string, ReadingProgress> {
  const map = getReadingProgressMap();
  map[progress.bookId] = progress;
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
  return map;
}

export function getReaderSettings(): ReaderSettings {
  try {
    const raw = localStorage.getItem(READER_SETTINGS_KEY);
    if (!raw) return { fontSize: 'medium', fontFamily: 'serif' };
    const parsed = JSON.parse(raw);
    return {
      fontSize:
        parsed?.fontSize === 'small' || parsed?.fontSize === 'large' ? parsed.fontSize : 'medium',
      fontFamily: parsed?.fontFamily === 'sans' ? 'sans' : 'serif',
    };
  } catch {
    return { fontSize: 'medium', fontFamily: 'serif' };
  }
}

export function saveReaderSettings(settings: ReaderSettings): void {
  try {
    localStorage.setItem(READER_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export function getStoredAuthorReaderMode(): boolean {
  try {
    return localStorage.getItem(AUTHOR_READER_MODE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setStoredAuthorReaderMode(active: boolean): void {
  try {
    if (active) {
      localStorage.setItem(AUTHOR_READER_MODE_KEY, 'true');
    } else {
      localStorage.removeItem(AUTHOR_READER_MODE_KEY);
    }
  } catch {
    // ignore
  }
}

export function getStoredAdminPin(): string {
  try {
    return localStorage.getItem(ADMIN_PIN_KEY) || DEFAULT_ADMIN_PIN;
  } catch {
    return DEFAULT_ADMIN_PIN;
  }
}

export function setStoredAdminPin(pin: string): void {
  try {
    localStorage.setItem(ADMIN_PIN_KEY, pin);
  } catch {
    // ignore
  }
}

export function hasViewedInSession(bookId: string): boolean {
  try {
    const raw = sessionStorage.getItem(VIEWED_SESSION_KEY);
    if (!raw) return false;
    const arr = JSON.parse(raw);
    return Array.isArray(arr) && arr.includes(bookId);
  } catch {
    return false;
  }
}

export function markViewedInSession(bookId: string): void {
  try {
    const raw = sessionStorage.getItem(VIEWED_SESSION_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    const next = Array.isArray(arr) ? Array.from(new Set([...arr, bookId])) : [bookId];
    sessionStorage.setItem(VIEWED_SESSION_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

export function formatTurkishDate(ms: number): string {
  const date = new Date(ms);
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `${dd}.${mm}.${yyyy}`;
}
