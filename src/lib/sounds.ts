import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { Platform } from 'react-native';

import { getPrefs } from './prefs';

/**
 * Every sound in the app, bundled (made once with ElevenLabs: assets/sounds/manifest.json, docs/sounds.md).
 * Nothing here reaches the network. Effects and music respect the phone's silent switch and mix with
 * whatever else is playing; only narration, which people start themselves, plays through it.
 */
const TICKS = [
  require('@/assets/sounds/tick-1.wav'),
  require('@/assets/sounds/tick-2.wav'),
  require('@/assets/sounds/tick-3.wav'),
];
const TOCKS = [require('@/assets/sounds/tock-1.wav'), require('@/assets/sounds/tock-2.wav')];

const EFFECTS = {
  /** A soft singing bowl when an onboarding chapter ends on what the answers mean. */
  reveal: { source: require('@/assets/sounds/reveal.mp3'), volume: 0.6 },
  /** Two rising wooden chime notes when they log that they talked to someone. */
  talked: { source: require('@/assets/sounds/talked.mp3'), volume: 0.5 },
  /** A soft knock on wood when a plan is saved. */
  plan: { source: require('@/assets/sounds/plan.wav'), volume: 0.45 },
};
export type Effect = keyof typeof EFFECTS;

const OPENING = require('@/assets/sounds/opening.mp3');
const MUSIC_VOLUME = 0.35;
/** Music under narration, so the voice stays clear. */
const MUSIC_DUCKED = 0.1;

let modeSet = false;
function quietMode() {
  if (modeSet) return;
  modeSet = true;
  setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' }).catch(() => {});
}

/**
 * One player per short clip, kept for the app's lifetime (created on first use) rather than per component:
 * they're small, and it avoids re-loading them on every screen.
 */
const players = new Map<number, AudioPlayer>();
function player(source: number, volume: number) {
  quietMode();
  let p = players.get(source);
  if (!p) {
    p = createAudioPlayer(source);
    players.set(source, p);
  }
  p.volume = volume;
  return p;
}

function restart(p: AudioPlayer) {
  p.seekTo(0).catch(() => {});
  p.play();
}

/** The nth beat of the clock: tick, tock, tick… rotating through a few takes so it never sounds looped. */
export function playClockBeat(n: number) {
  const beat = Math.floor(n / 2);
  restart(n % 2 ? player(TOCKS[beat % TOCKS.length], 0.5) : player(TICKS[beat % TICKS.length], 0.55));
}

/** A short sound for a moment that matters. Off with the "Sounds" switch on the You screen. */
export function playEffect(name: Effect) {
  if (!getPrefs().sounds) return;
  const e = EFFECTS[name];
  restart(player(e.source, e.volume));
}

let music: AudioPlayer | null = null;
let fadeTimer: ReturnType<typeof setInterval> | undefined;

function fadeTo(p: AudioPlayer, to: number, ms: number, then?: () => void) {
  clearInterval(fadeTimer);
  const from = p.volume;
  const steps = Math.max(1, Math.round(ms / 50));
  let i = 0;
  fadeTimer = setInterval(() => {
    i += 1;
    p.volume = from + ((to - from) * i) / steps;
    if (i >= steps) {
      clearInterval(fadeTimer);
      then?.();
    }
  }, 50);
}

let waitForTap: (() => void) | null = null;

/** Browsers refuse to play before the page's first tap or key press, which on web comes after the opening shows. */
function canPlayYet() {
  if (Platform.OS !== 'web') return true;
  const nav = globalThis.navigator as { userActivation?: { hasBeenActive: boolean } } | undefined;
  return nav?.userActivation?.hasBeenActive ?? true;
}

/** Quiet piano under the opening sequence, faded in. Off unless turned on (the "Music" switch). */
export function startOpeningMusic() {
  cancelWaitForTap();
  if (!getPrefs().music) return;
  if (!canPlayYet()) {
    // Start on the first tap instead (it also moves the opening on), rather than fail with an error.
    waitForTap = () => {
      cancelWaitForTap();
      startOpeningMusic();
    };
    window.addEventListener('click', waitForTap);
    window.addEventListener('keydown', waitForTap);
    return;
  }
  if (!music) {
    music = player(OPENING, 0);
    music.loop = true;
  }
  music.volume = 0;
  restart(music);
  fadeTo(music, MUSIC_VOLUME, 1500);
}

function cancelWaitForTap() {
  if (!waitForTap) return;
  window.removeEventListener('click', waitForTap);
  window.removeEventListener('keydown', waitForTap);
  waitForTap = null;
}

export function stopOpeningMusic() {
  cancelWaitForTap();
  const p = music;
  if (!p || !p.playing) return;
  fadeTo(p, 0, 600, () => p.pause());
}

/** Lowers the opening music while a passage is read aloud, and brings it back after. */
export function duckMusic(on: boolean) {
  if (!music?.playing) return;
  fadeTo(music, on ? MUSIC_DUCKED : MUSIC_VOLUME, 300);
}

/**
 * Narration is started by a tap, so it plays even with the silent switch on (like any audio people ask
 * for); effects go back to respecting it once it ends.
 */
export function narrationMode(on: boolean) {
  modeSet = true;
  setAudioModeAsync({ playsInSilentMode: on, interruptionMode: on ? 'duckOthers' : 'mixWithOthers' }).catch(() => {});
}
