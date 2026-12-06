/**
 * Playback of a finished run (docs/02-tecnico.md §10.1–10.2; D43, D44).
 * The reducer works on history indexes (0 … entries − 1); history.generation[i] gives
 * the generation number shown to the user.
 */
import type { ApiaryPlacement, BestChange } from "./types";

/** Generations per second at 1× (D43). */
export const BASE_RATE = 20;
export const SPEEDS = [1, 2, 4] as const;
export type Speed = (typeof SPEEDS)[number];

/** Longest frame step taken into account, so a hidden tab does not jump ahead. */
export const MAX_FRAME_MS = 250;

export interface PlaybackState {
  index: number;
  /** Last valid index (entries − 1). */
  last: number;
  playing: boolean;
  speed: Speed;
  /** Fraction of a generation accumulated between frames. */
  carry: number;
}

export type PlaybackAction =
  | { type: "load"; entries: number; autoplay?: boolean }
  | { type: "play" }
  | { type: "pause" }
  | { type: "toggle" }
  | { type: "seek"; index: number }
  | { type: "step"; delta: number }
  | { type: "speed"; speed: Speed }
  | { type: "tick"; elapsedMs: number };

export const initialPlayback: PlaybackState = {
  index: 0,
  last: 0,
  playing: false,
  speed: 1,
  carry: 0,
};

function clampIndex(state: PlaybackState, index: number): number {
  if (!Number.isFinite(index)) return state.index;
  return Math.min(state.last, Math.max(0, Math.round(index)));
}

export function playbackReducer(state: PlaybackState, action: PlaybackAction): PlaybackState {
  switch (action.type) {
    case "load": {
      const last = Math.max(0, Math.floor(action.entries) - 1);
      return {
        ...state,
        index: 0,
        last,
        carry: 0,
        playing: (action.autoplay ?? true) && last > 0,
      };
    }
    case "play":
      if (state.last === 0) return state;
      // From the end, play again from generation 0.
      return {
        ...state,
        playing: true,
        carry: 0,
        index: state.index >= state.last ? 0 : state.index,
      };
    case "pause":
      return { ...state, playing: false, carry: 0 };
    case "toggle":
      return playbackReducer(state, { type: state.playing ? "pause" : "play" });
    case "seek":
      return { ...state, index: clampIndex(state, action.index), carry: 0 };
    case "step":
      return {
        ...state,
        index: clampIndex(state, state.index + action.delta),
        playing: false,
        carry: 0,
      };
    case "speed":
      return { ...state, speed: action.speed };
    case "tick": {
      if (!state.playing) return state;
      const elapsed = Math.min(Math.max(action.elapsedMs, 0), MAX_FRAME_MS);
      const carry = state.carry + (elapsed / 1000) * BASE_RATE * state.speed;
      const advance = Math.floor(carry);
      const index = Math.min(state.last, state.index + advance);
      if (index >= state.last) {
        return { ...state, index: state.last, playing: false, carry: 0 };
      }
      return { ...state, index, carry: carry - advance };
    }
  }
}

/**
 * Apiaries of the best individual in force at `generation`: the last entry of
 * `best_changes` whose generation is ≤ the given one (D44).
 */
export function bestAtGeneration(changes: BestChange[], generation: number): ApiaryPlacement[] {
  let low = 0;
  let high = changes.length - 1;
  let found = -1;
  while (low <= high) {
    const middle = (low + high) >> 1;
    if (changes[middle].generation <= generation) {
      found = middle;
      low = middle + 1;
    } else {
      high = middle - 1;
    }
  }
  return found >= 0 ? changes[found].apiaries : [];
}
