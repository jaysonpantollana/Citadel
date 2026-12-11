// @context: useCountUp hook
// @purpose: Pins the running-number animation — ease-out count-up to the
//           target, instant when reduced motion is preferred/unavailable.

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useCountUp } from "./useCountUp";

function stubMatchMedia(matches: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn().mockImplementation((query: string) => ({
      matches,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
}

describe("useCountUp", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns the target immediately when reduced motion is preferred", () => {
    stubMatchMedia(true);
    const { result } = renderHook(() => useCountUp(3800, 800));
    expect(result.current).toBe(3800);
  });

  it("returns the target immediately when matchMedia is unavailable", () => {
    vi.stubGlobal("matchMedia", undefined);
    const { result } = renderHook(() => useCountUp(3800, 800));
    expect(result.current).toBe(3800);
  });

  it("animates with ease-out and lands exactly on the target", () => {
    stubMatchMedia(false);

    const callbacks = new Map<number, FrameRequestCallback>();
    let nextId = 1;
    vi.stubGlobal(
      "requestAnimationFrame",
      vi.fn((cb: FrameRequestCallback) => {
        const id = nextId++;
        callbacks.set(id, cb);
        return id;
      }),
    );
    vi.stubGlobal(
      "cancelAnimationFrame",
      vi.fn((id: number) => callbacks.delete(id)),
    );

    const { result } = renderHook(() => useCountUp(3800, 800));
    expect(result.current).toBe(0);

    const runNextFrame = (time: number) => {
      const [id, cb] = [...callbacks.entries()][0]!;
      callbacks.delete(id);
      act(() => cb(time));
    };

    runNextFrame(1000); // start timestamp
    expect(result.current).toBe(0);

    runNextFrame(1400); // halfway in time; easeOutCubic(0.5) = 0.875
    expect(result.current).toBe(3325);

    runNextFrame(1800); // end
    expect(result.current).toBe(3800);
    expect(callbacks.size).toBe(0);
  });
});
