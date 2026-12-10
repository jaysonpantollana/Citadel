// @context: Branded loading screen used as the Suspense fallback for lazy route chunks
// @purpose: Quiet logo + indeterminate bar so chunk loads never show a bare spinner.
//   Mirrors the static boot splash in index.html.
// @behavior: Pure presentational; colors key off --splash-bg/--splash-ink (.dark aware)
// @dependencies: index.css splash-* keyframes

export function AppLoader() {
  return (
    <div
      role="status"
      aria-label="Loading CITADEL"
      className="min-h-dvh flex items-center justify-center px-6"
      style={{ background: "var(--splash-bg-grad, var(--splash-bg))" }}
    >
      <span className="sr-only">Loading…</span>
      <div className="flex flex-col items-center text-center animate-[splash-in_0.45s_ease-out_both]">
        <img
          src="/citadel Logo.png"
          alt="CITADEL Logo"
          fetchPriority="high"
          referrerPolicy="no-referrer"
          className="h-72 w-72 object-contain md:h-96 md:w-96"
        />

        <div
          aria-hidden="true"
          className="mt-12 w-40 h-1 rounded-full overflow-hidden"
          style={{
            background:
              "color-mix(in srgb, var(--splash-ink) 12%, transparent)",
          }}
        >
          <span
            className="block h-full w-10 rounded-full animate-[splash-bar_1.3s_ease-in-out_infinite]"
            style={{ background: "var(--splash-ink)" }}
          />
        </div>
      </div>
    </div>
  );
}
