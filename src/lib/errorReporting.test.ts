import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Hoisted so the mock functions keep a stable identity across
// vi.resetModules() + dynamic re-imports of the module under test.
const sentryMocks = vi.hoisted(() => ({
  init: vi.fn(),
  captureException: vi.fn(),
  captureMessage: vi.fn(),
}));

vi.mock("@sentry/react", () => sentryMocks);

// Order matters: the DSN-set case (last) registers a real window listener
// inside the module instance it imports, and listeners cannot be removed
// from here. Running the no-DSN case first avoids listener accumulation
// across resetModules() re-imports within this file.
describe("errorReporting Sentry wiring", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
    vi.restoreAllMocks();
  });

  it("without VITE_SENTRY_DSN dispatches the window event and never calls Sentry.init", async () => {
    vi.stubEnv("VITE_SENTRY_DSN", "");
    vi.resetModules();
    const { reportError, CITadel_ERROR_EVENT } =
      await import("./errorReporting");

    const onError = vi.fn();
    window.addEventListener(CITadel_ERROR_EVENT, onError);
    try {
      const err = new Error("boom");
      reportError(err, { source: "test" });

      expect(onError).toHaveBeenCalledTimes(1);
      const event = onError.mock.calls[0][0] as CustomEvent;
      expect(event.detail.level).toBe("error");
      expect(event.detail.error).toBe(err);
      expect(event.detail.message).toBe("boom");
      expect(sentryMocks.init).not.toHaveBeenCalled();
      expect(sentryMocks.captureException).not.toHaveBeenCalled();
    } finally {
      window.removeEventListener(CITadel_ERROR_EVENT, onError);
    }
  });

  it("with VITE_SENTRY_DSN inits Sentry once across reports and forwards errors/warnings", async () => {
    const dsn = "https://test@example.invalid/1";
    vi.stubEnv("VITE_SENTRY_DSN", dsn);
    vi.resetModules();
    const { reportError, reportWarning } = await import("./errorReporting");

    const first = new Error("boom");
    const second = new Error("boom again");
    // Two synchronous reports: both land before the dynamic import resolves,
    // exercising the at-most-once init promise and pre-init forwarding.
    reportError(first, { source: "test" });
    reportError(second);

    await vi.waitFor(() => {
      expect(sentryMocks.captureException).toHaveBeenCalledTimes(2);
    });
    expect(sentryMocks.init).toHaveBeenCalledTimes(1);
    expect(sentryMocks.init).toHaveBeenCalledWith({
      dsn,
      tracesSampleRate: 0,
    });
    expect(sentryMocks.captureException).toHaveBeenCalledWith(first, {
      extra: { source: "test" },
    });
    expect(sentryMocks.captureException).toHaveBeenCalledWith(second, {
      extra: undefined,
    });

    // Post-init report goes through the window listener exactly once.
    const third = new Error("after init");
    reportError(third);
    expect(sentryMocks.captureException).toHaveBeenCalledTimes(3);
    expect(sentryMocks.captureException).toHaveBeenLastCalledWith(third, {
      extra: undefined,
    });

    reportWarning("careful", { source: "test" });
    expect(sentryMocks.captureMessage).toHaveBeenCalledTimes(1);
    expect(sentryMocks.captureMessage).toHaveBeenCalledWith("careful", {
      level: "warning",
      extra: { source: "test" },
    });
    expect(sentryMocks.init).toHaveBeenCalledTimes(1);
  });
});
