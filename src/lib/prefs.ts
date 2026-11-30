// Native gets a SQLite-backed `localStorage` global; web uses the browser's.
import 'expo-sqlite/localStorage/install';

import { useSyncExternalStore } from 'react';

import type { Lang } from '@/i18n/locale';

/** Small device-only settings, separate from the person's answers. */
export type Prefs = {
  /** Tick-tock while the seconds count up in onboarding. On unless turned off. */
  tickOnboarding: boolean;
  /** Tick-tock with the Life screen countdown. Off unless turned on (CLAUDE.md). */
  tickLife: boolean;
  /** Short sounds for moments that matter: a reveal, "We talked", a saved plan (src/lib/sounds.ts). On unless turned off. */
  sounds: boolean;
  /** Quiet piano under the opening sequence. Off unless turned on. */
  music: boolean;
  /** Words instead of years, weeks, ages and counts on Life, Loves, Today and the reveal. Off unless turned on (CLAUDE.md). */
  hideNumbers: boolean;
  /** Language picked on the You screen; null follows the device. */
  language: Lang | null;
  /** Last time the Today screen was opened, to welcome people back after a while away. 0 = never. */
  lastSeen: number;
  /** When a suggested plan was waved off; no new suggestion for a week after (docs/nudges.md §2). */
  planNudgeDismissedAt: number;
  /** When today's fresh-start offer was waved off. */
  freshStartDismissedAt: number;
  /** Local date ("2026-10-15") of the wisdom entry picked for today, so every screen shows the same one. */
  wisdomDay: string;
  wisdomId: string;
  /** Wisdom entries already shown, most recent first, so they don't come back for a while. */
  wisdomSeen: string[];
  /** Which Terms/policies version they agreed to at the start of onboarding (LEGAL_VERSION), and when. */
  agreedVersion: string;
  agreedAt: number;
  /** When they acknowledged "not medical advice, not a prediction" before their first estimate. */
  disclaimerAt: number;
};

const KEY = 'mm.prefs.v1';
const DEFAULTS: Prefs = {
  tickOnboarding: true,
  tickLife: false,
  sounds: true,
  music: false,
  hideNumbers: false,
  language: null,
  lastSeen: 0,
  planNudgeDismissedAt: 0,
  freshStartDismissedAt: 0,
  wisdomDay: '',
  wisdomId: '',
  wisdomSeen: [],
  agreedVersion: '',
  agreedAt: 0,
  disclaimerAt: 0,
};
const listeners = new Set<() => void>();
let current: Prefs = read();

function read(): Prefs {
  try {
    const raw = typeof localStorage === 'undefined' ? null : localStorage.getItem(KEY);
    return { ...DEFAULTS, ...(raw ? (JSON.parse(raw) as Partial<Prefs>) : {}) };
  } catch {
    return DEFAULTS;
  }
}

export const getPrefs = () => current;

export function setPref<K extends keyof Prefs>(key: K, value: Prefs[K]) {
  setPrefs({ [key]: value } as Partial<Prefs>);
}

/** Several settings at once, with one save and one re-render. */
export function setPrefs(next: Partial<Prefs>) {
  current = { ...current, ...next };
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    // Storage unavailable; keep it for this session.
  }
  listeners.forEach((l) => l());
}

export function usePrefs() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
    () => current,
  );
}

/** Forgets every setting on this device (part of "Delete everything"). */
export function clearPrefs() {
  current = DEFAULTS;
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing stored, or storage unavailable.
  }
  listeners.forEach((l) => l());
}
