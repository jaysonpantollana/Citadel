// @context: Branded loading screen used as the Suspense fallback for lazy route chunks
// @purpose: Logo-centered splash (breathe + wordmark + indeterminate bar) so chunk loads never
//   show a bare spinner. Mirrors the static boot splash in index.html.
// @behavior: Pure presentational; colors key off --splash-bg/--splash-ink (.dark aware)
// @dependencies: index.css splash-* keyframes

export function AppLoader() {
  return (
    <div
      role="status"
      aria-label="Loading CITADEL"
      className="min-h-dvh flex items-center justify-center px-6"
      style={{ background: "var(--splash-bg)" }}
    >
      <span className="sr-only">Loading…</span>
      <div className="flex flex-col items-center text-center animate-[splash-in_0.45s_ease-out_both]">
        <div className="relative grid place-items-center">
          <span
            aria-hidden="true"
            className="absolute w-40 h-40 rounded-full bg-[#2252D6]/10 blur-2xl animate-[splash-breathe_2.2s_ease-in-out_infinite]"
          />
          <img
            src="/citadel Logo.png"
            alt="CITADEL Logo"
            fetchPriority="high"
            referrerPolicy="no-referrer"
            className="relative w-24 h-24 object-contain animate-[splash-breathe_2.2s_ease-in-out_infinite]"
          />
        </div>

        <p
          className="mt-7 text-xl font-extrabold tracking-[0.28em] indent-[0.28em]"
          style={{ color: "var(--splash-ink)" }}
        >
          CITADEL
        </p>
        <p
          className="mt-2 text-sm font-medium"
          style={{
            color: "color-mix(in srgb, var(--splash-ink) 55%, transparent)",
          }}
        >
          Find your home in Iligan City
        </p>

        <div
          aria-hidden="true"
          className="mt-9 w-40 h-1 rounded-full overflow-hidden"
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
