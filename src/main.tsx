// @context: Application entry point — React DOM mount
// @purpose: Renders App inside StrictMode and ErrorBoundary
// @behavior: Creates root with createRoot; wraps in ErrorBoundary for global error catching
// @dependencies: App, ErrorBoundary, index.css

import "./lib/zodConfig";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import ErrorBoundary from "./components/errors/ErrorBoundary";

// BrowserRouter (see App.tsx): routes live in pathname+search, so there is
// deliberately no hash reset here. Leave location.hash untouched — Supabase
// auth callbacks may still arrive as fragments (#access_token=…, #error=…)
// and supabase-js parses those itself.

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
