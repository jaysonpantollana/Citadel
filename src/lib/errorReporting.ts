// @context: Centralised error/warning reporting — single entry point for
//           app-wide error reporting, independent of any vendor SDK.
// @purpose: In development, log to the console; always (for errors) notify
//           listeners via a `citadel:error` CustomEvent on `window` so a
//           future Sentry/analytics integration can subscribe without
//           call sites changing. Warnings are dropped entirely in prod.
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

/** Window event name subscribers (e.g. a future Sentry bridge) should listen for. */
export const CITadel_ERROR_EVENT = "citadel:error";

// TODO(sentry): Wire to Sentry once the user provides a DSN and
// `@sentry/react` is installed (do not fake a DSN or add an uninstalled
// import here). Intended wiring, sketched for whoever does it:
//   import * as Sentry from "@sentry/react";
//   const dsn = import.meta.env.VITE_SENTRY_DSN;
//   if (dsn) Sentry.init({ dsn, ... });
//   window.addEventListener(CITadel_ERROR_EVENT, (event) => {
//     const { error, context, level } = (event as CustomEvent<ErrorReportDetail>).detail;
//     if (level === "error") Sentry.captureException(error, { extra: context });
//     else Sentry.captureMessage(message, { level: "warning", extra: context });
//   });
// Until then, errors are only observable via the console (dev) and via
// any `citadel:error` listeners registered by app code.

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
 * Report an error. Logs to the console in development and dispatches a
 * `citadel:error` CustomEvent (detail: ErrorReportDetail) in all
 * environments, so a future Sentry/analytics subscriber receives it.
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
}
