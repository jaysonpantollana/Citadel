// @context: Centralised error/warning reporting — single entry point for
//           app-wide error reporting; call sites stay vendor-agnostic.
// @purpose: In development, log to the console; always (for errors) notify
//           listeners via a `citadel:error` CustomEvent on `window`. When
//           VITE_SENTRY_DSN is set, optionally forward to Sentry (errors
//           only, lazily loaded — see Sentry section below) without call
//           sites changing. Warnings are dropped entirely in prod.
// @behavior: reportError: dev console.error + dispatch in all envs.
//           reportWarning: dev console.warn + dispatch; no-op in prod.

export interface ErrorReportContext {
  [key: string]: unknown;
}

export interface ErrorReportDetail {
  /** Severity of the report: errors are always dispatched; warnings only in dev. */
  level: "error" | "warning";
  /** The reported value (usually an Error, but any thrown value is accepted). */
  error: unknown;
  /** Human-readable message derived from `error` when possible. */
  message: string;
  /** Optional structured context supplied by the caller. */
  context?: ErrorReportContext;
  /** ISO timestamp of when the report was made. */
  timestamp: string;
}

/** Window event name subscribers (e.g. the Sentry bridge below) should listen for. */
export const CITadel_ERROR_EVENT = "citadel:error";

// --- Optional Sentry bridge (errors only) --------------------------------
// Sentry is loaded lazily via dynamic import, and ONLY when
// VITE_SENTRY_DSN is set: the DSN guard runs BEFORE the import call, so
// with no DSN configured the `@sentry/react` chunk is never fetched and
// reportError/reportWarning behave exactly as they did pre-Sentry
// (console in dev + window event). Tracing/perf is disabled
// (tracesSampleRate: 0) — this is error reporting only.
//
// Init is triggered by the first report after page load and happens at
// most once: concurrent reports share the module-level `sentryPromise`.
// Reports dispatched while the import is still in flight predate the
// window listener registered on init, so they are forwarded directly
// once init resolves (`forwardDirectly`, captured synchronously at
// report time); reports after registration go through the listener
// exactly once. The flag check prevents both dropped and doubled events.

type SentryModule = typeof import("@sentry/react");

let sentryPromise: Promise<SentryModule> | null = null;
let sentryListenerRegistered = false;

function forwardToSentry(
  sentry: SentryModule,
  detail: ErrorReportDetail,
): void {
  if (detail.level === "error") {
    sentry.captureException(detail.error, { extra: detail.context });
  } else {
    sentry.captureMessage(detail.message, {
      level: "warning",
      extra: detail.context,
    });
  }
}

async function ensureSentry(detail: ErrorReportDetail): Promise<void> {
  const dsn = import.meta.env.VITE_SENTRY_DSN;
  if (!dsn) return;
  const forwardDirectly = !sentryListenerRegistered;
  if (!sentryPromise) {
    sentryPromise = (async (): Promise<SentryModule> => {
      const Sentry = await import("@sentry/react");
      Sentry.init({ dsn, tracesSampleRate: 0 });
      if (typeof window !== "undefined" && !sentryListenerRegistered) {
        sentryListenerRegistered = true;
        window.addEventListener(CITadel_ERROR_EVENT, (event) => {
          forwardToSentry(
            Sentry,
            (event as CustomEvent<ErrorReportDetail>).detail,
          );
        });
      }
      return Sentry;
    })();
  }
  try {
    const sentry = await sentryPromise;
    if (forwardDirectly) forwardToSentry(sentry, detail);
  } catch {
    // Chunk load/init failed: clear the cached promise so a later report
    // can retry. Reporting itself must never throw into app code.
    sentryPromise = null;
  }
}

function toMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  try {
    return String(error);
  } catch {
    return "Unknown error";
  }
}

function dispatch(detail: ErrorReportDetail): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(CITadel_ERROR_EVENT, { detail }));
}

/**
 * Report an error. Logs to the console in development, dispatches a
 * `citadel:error` CustomEvent (detail: ErrorReportDetail) in all
 * environments, and forwards to Sentry when VITE_SENTRY_DSN is set.
 */
export function reportError(
  error: unknown,
  context?: ErrorReportContext,
): void {
  const detail: ErrorReportDetail = {
    level: "error",
    error,
    message: toMessage(error),
    context,
    timestamp: new Date().toISOString(),
  };
  if (import.meta.env.DEV) {
    console.error("Citadel error:", error, context);
  }
  dispatch(detail);
  void ensureSentry(detail);
}

/**
 * Report a non-fatal warning. Logs and dispatches only in development;
 * a complete no-op in production.
 */
export function reportWarning(
  error: unknown,
  context?: ErrorReportContext,
): void {
  if (!import.meta.env.DEV) return;
  const detail: ErrorReportDetail = {
    level: "warning",
    error,
    message: toMessage(error),
    context,
    timestamp: new Date().toISOString(),
  };
  console.warn("Citadel warning:", error, context);
  dispatch(detail);
  void ensureSentry(detail);
}
