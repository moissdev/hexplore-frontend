import { describe, expect, it } from "vitest";

import {
  BASE_RATE,
  bestAtGeneration,
  initialPlayback,
  initialPlayer,
  MAX_FRAME_MS,
  playbackReducer,
  playerReducer,
  type PlaybackAction,
  type PlaybackState,
  type PlayerAction,
  type PlayerState,
} from "@/lib/playback";
import type { BestChange, RunResponse } from "@/lib/types";

import runJson from "./fixtures/run-4821.json";

function run(state: PlaybackState, ...actions: PlaybackAction[]): PlaybackState {
  return actions.reduce(playbackReducer, state);
}

const loaded = run(initialPlayback, { type: "load", entries: 201 });

describe("playbackReducer (D43)", () => {
  it("loads at generation 0 and autoplays", () => {
    expect(loaded).toMatchObject({ index: 0, last: 200, playing: true, speed: 1 });
    expect(run(initialPlayback, { type: "load", entries: 201, autoplay: false }).playing).toBe(
      false,
    );
  });

  it("does not play a run with a single entry", () => {
    const single = run(initialPlayback, { type: "load", entries: 1 });
    expect(single.playing).toBe(false);
    expect(run(single, { type: "play" }).playing).toBe(false);
  });

  it("advances BASE_RATE generations per second at 1×, carrying fractions", () => {
    const afterHalf = run(loaded, { type: "tick", elapsedMs: 25 }); // 0.5 generation
    expect(afterHalf.index).toBe(0);
    const afterOne = run(afterHalf, { type: "tick", elapsedMs: 25 });
    expect(afterOne.index).toBe(1);

    let state = loaded;
    for (let i = 0; i < 20; i += 1) state = run(state, { type: "tick", elapsedMs: 50 });
    expect(state.index).toBe(BASE_RATE); // one second
  });

  it("scales with the speed", () => {
    const fast = run(loaded, { type: "speed", speed: 4 }, { type: "tick", elapsedMs: 100 });
    expect(fast.index).toBe(8); // 0.1 s × 20 × 4
  });

  it("caps long frames so a hidden tab does not jump ahead", () => {
    const state = run(loaded, { type: "tick", elapsedMs: 10_000 });
    expect(state.index).toBe(Math.floor((MAX_FRAME_MS / 1000) * BASE_RATE));
  });

  it("stops at the last generation and restarts from 0 on play", () => {
    const end = run(loaded, { type: "seek", index: 199 }, { type: "tick", elapsedMs: 200 });
    expect(end).toMatchObject({ index: 200, playing: false });
    expect(run(end, { type: "tick", elapsedMs: 100 }).index).toBe(200);
    expect(run(end, { type: "play" })).toMatchObject({ index: 0, playing: true });
  });

  it("pauses, toggles and ignores ticks while paused", () => {
    const paused = run(loaded, { type: "pause" });
    expect(paused.playing).toBe(false);
    expect(run(paused, { type: "tick", elapsedMs: 200 }).index).toBe(0);
    expect(run(paused, { type: "toggle" }).playing).toBe(true);
    expect(run(loaded, { type: "toggle" }).playing).toBe(false);
  });

  it("clamps seek and step to the run, and step pauses", () => {
    expect(run(loaded, { type: "seek", index: 500 }).index).toBe(200);
    expect(run(loaded, { type: "seek", index: -3 }).index).toBe(0);
    expect(run(loaded, { type: "seek", index: 12.6 }).index).toBe(13);
    expect(run(loaded, { type: "seek", index: Number.NaN }).index).toBe(0);
    const stepped = run(loaded, { type: "seek", index: 10 }, { type: "step", delta: -1 });
    expect(stepped).toMatchObject({ index: 9, playing: false });
    expect(run(loaded, { type: "step", delta: -1 }).index).toBe(0);
  });
});

describe("bestAtGeneration (D44)", () => {
  const changes: BestChange[] = [
    { generation: 0, apiaries: [{ x_m: 1, y_m: 1, hives: 10 }] },
    { generation: 4, apiaries: [{ x_m: 2, y_m: 2, hives: 20 }] },
    { generation: 9, apiaries: [] },
  ];

  it("returns the last change at or before the generation", () => {
    expect(bestAtGeneration(changes, 0)[0].hives).toBe(10);
    expect(bestAtGeneration(changes, 3)[0].hives).toBe(10);
    expect(bestAtGeneration(changes, 4)[0].hives).toBe(20);
    expect(bestAtGeneration(changes, 8)[0].hives).toBe(20);
    expect(bestAtGeneration(changes, 200)).toEqual([]);
  });

  it("returns nothing before the first change or without changes", () => {
    expect(bestAtGeneration(changes.slice(1), 2)).toEqual([]);
    expect(bestAtGeneration([], 5)).toEqual([]);
  });

  it("matches a linear search on the real run", () => {
    const { history } = runJson as RunResponse;
    for (const generation of history.generation) {
      const expected = [...history.best_changes]
        .reverse()
        .find((change) => change.generation <= generation);
      expect(bestAtGeneration(history.best_changes, generation)).toBe(expected?.apiaries);
    }
  });
});

describe("playerReducer (D50, D51)", () => {
  function player(...actions: PlayerAction[]): PlayerState {
    return actions.reduce(playerReducer, initialPlayer);
  }

  it("selects «Mejor 1» when the playback reaches the end", () => {
    const state = player(
      { type: "load", entries: 5 },
      { type: "tick", elapsedMs: 100 },
      { type: "tick", elapsedMs: 200 },
    );
    expect(state.playback).toMatchObject({ index: 4, playing: false });
    expect(state.view).toBe(0);
  });

  it("keeps «Gen. g» when paused halfway", () => {
    const state = player({ type: "load", entries: 201 }, { type: "tick", elapsedMs: 100 }, {
      type: "pause",
    });
    expect(state.view).toBe("generation");
  });

  it("goes back to «Gen. g» and zones on play, step, seek and load", () => {
    const onBest = player(
      { type: "load", entries: 5 },
      { type: "tick", elapsedMs: 250 },
      { type: "view", view: 2 },
      { type: "layer", layer: "heat" },
    );
    expect(onBest).toMatchObject({ view: 2, layer: "heat" });
    for (const action of [
      { type: "play" },
      { type: "toggle" },
      { type: "step", delta: -1 },
      { type: "seek", index: 1 },
      { type: "load", entries: 9 },
    ] as PlayerAction[]) {
      expect(playerReducer(onBest, action)).toMatchObject({ view: "generation", layer: "zones" });
    }
  });

  it("keeps the view on speed changes and pauses", () => {
    const onBest = player({ type: "load", entries: 5, autoplay: false }, { type: "view", view: 1 });
    expect(playerReducer(onBest, { type: "speed", speed: 4 }).view).toBe(1);
    expect(playerReducer(onBest, { type: "pause" }).view).toBe(1);
  });

  it("only allows the heat layer on a best solution", () => {
    expect(player({ type: "layer", layer: "heat" }).layer).toBe("zones");
    expect(player({ type: "view", view: 0 }, { type: "layer", layer: "heat" }).layer).toBe("heat");
    expect(
      player({ type: "view", view: 0 }, { type: "layer", layer: "heat" }, { type: "view", view: "generation" })
        .layer,
    ).toBe("zones");
  });
});

describe("reduced motion (D56)", () => {
  it("loads at the last generation, paused, with «Mejor 1»", () => {
    const state = playerReducer(initialPlayer, { type: "load", entries: 127, reducedMotion: true });
    expect(state.playback).toMatchObject({ index: 126, last: 126, playing: false });
    expect(state.view).toBe(0);
    expect(state.layer).toBe("zones");
  });

  it("still lets the user play from generation 0", () => {
    const loaded = playerReducer(initialPlayer, { type: "load", entries: 127, reducedMotion: true });
    const playing = playerReducer(loaded, { type: "play" });
    expect(playing.playback).toMatchObject({ index: 0, playing: true });
    expect(playing.view).toBe("generation");
  });

  it("keeps «Gen. g» for a single-entry run", () => {
    const state = playerReducer(initialPlayer, { type: "load", entries: 1, reducedMotion: true });
    expect(state.view).toBe("generation");
  });
});
