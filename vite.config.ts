// @context: Vite build configuration — build + dev server config
// @purpose: Build tool config for React 19 SPA + TypeScript 5.8 + Tailwind CSS v4
// @purpose: Vite dev server (port 3002); static build output, no deployment manifests
// @config: @ alias → src/ (matches tsconfig @/* → ./src/*)
// @config: Dev server: port 3002, host 0.0.0.0 (accessible on LAN), HMR toggle via DISABLE_HMR env var
// @config: Manual chunk splitting strategy: maptiler (~1.3MB, lazy-loaded via dynamic import), lucide, motion, sentry, vendor (rest)
// @config: chunkSizeWarningLimit: 500KB — oversize chunks warn again (permissive 2000KB removed)
// @cicd: Build step: npm run build → vite build → outputs to dist/
// @cicd: Preview step: npm run preview → vite preview → serves dist/ locally
// @cicd: Deployment target: static hosting (Netlify/Vercel/GitHub Pages compatible)
// @capacity: Total bundle ~650KB gzipped (estimated, excluding lazy maptiler chunk), split across 5+ chunks
// @capacity: Largest chunk: maptiler (~1.3MB raw) — lazy-loaded only on map pages (Maps, ListingDetail) via dynamic import
// @security: VITE_* env vars exposed client-side; DISABLE_HMR controls file watching
// @dependencies: @vitejs/plugin-react, @tailwindcss/vite
// @owner: Core team

/// <reference types="vitest" />
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { defineConfig } from "vite";

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss()],
    test: {
      globals: true,
      // Auth modal suites drive many userEvent steps and exceed the 5s
      // default on slow machines/CI runners (also under full-suite
      // parallel load); 30s keeps them robust without masking real hangs.
      testTimeout: 30000,
      environment: "jsdom",
      setupFiles: ["./src/test/setup.ts"],
      // Scope to the app's tests only. The repo also nests independent
      // projects with their own package.json + vitest config
      // (codex-orchestrator/, .opencode/plugins/*) — the default glob would
      // run their tests with THIS config (jsdom, no env/DB) and fail.
      include: ["src/**/*.{test,spec}.?(c|m)[jt]s?(x)"],
    },
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "src"),
      },
    },
    build: {
      sourcemap: "hidden",
      chunkSizeWarningLimit: 500,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes("node_modules")) {
              if (id.includes("@maptiler") || id.includes("maplibre")) {
                // Lazy: Maps/MapTilerView now load the SDK via dynamic
                // import(), so Rollup emits this chunk as async — it is
                // fetched only when a map page mounts, never preloaded
                // from the entry (verified in build output/index.html).
                return "maptiler";
              }
              if (id.includes("lucide")) {
                return "lucide";
              }
              if (id.includes("motion")) {
                return "motion";
              }
              if (id.includes("@sentry")) {
                // Sentry is only reached via dynamic import (and only when
                // VITE_SENTRY_DSN is set); keep it out of the preloaded
                // vendor chunk.
                return "sentry";
              }
              return "vendor";
            }
          },
        },
      },
    },
    server: {
      port: 3002,
      strictPort: true,
      hmr: process.env.DISABLE_HMR !== "true",
    },
  };
});
