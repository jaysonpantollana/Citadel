// @context: App root — routing and global layout
// @purpose: HashRouter with lazy-loaded routes for all pages; wraps app in providers (Auth, Theme, Toast, ErrorBoundary)
// @behavior: Route definitions for /, /category/:categoryId, /listing/:id, /maps, /profile, /manage-listings
// @dependencies: react-router-dom, AuthProvider, ThemeProvider, ToastProvider, ErrorBoundary, ScrollToTop
//
// @adr: ADR-001 — HashRouter over BrowserRouter: chosen for static hosting without server URL rewriting
// @adr: ADR-003 — Context API over Redux: only 3 global concerns, no complex state interactions
// @adr: ADR-005 — Vite @ alias → project root: intentional but mismatches tsconfig @/* → src/*
// @dataflow: User Action → Route Match → Lazy Load Page → Hook Fetch → API Layer (Supabase) → Render
// @dataflow: Listing Search: Home.tsx → useListings({search, category}) → getListings() → Supabase property_cards → ListingCard[]
// @dataflow: Auth Flow: AuthModal → AuthContext.signIn(email, password) → Supabase session → Conditional UI render
// @dataflow: Map View: Maps.tsx → MapTilerView with markers from listing coordinates
// @dataflow: Booking: ListingCard → ListingModal → DateScrollPicker → Toast notification (no real booking)
//
// @events: Route change → ScrollToTop effect fires → window.scrollTo(0,0)
// @events: Theme toggle → ThemeContext → setTheme → classList.toggle('dark') on <html>
// @events: Auth signIn → AuthContext → setUser/setSession → all useAuth() consumers re-render
// @events: Toast → ToastProvider.showToast → createPortal → 3s auto-dismiss → AnimatePresence exit
// @events: Error → Component throw → ErrorBoundary.getDerivedStateFromError → ErrorScreen render
//
// @monitoring: All uncaught errors logged via ErrorBoundary.componentDidCatch → console.error
// @monitoring: No structured logging, no metrics, no APM integration
// @logging: No logging strategy defined; errors only surface via console.error and ErrorScreen UI
// @feature-flags: DARK_MODE — toggled via ThemeContext; no backend gating
// @feature-flags: SUPABASE — auth/data via VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY

import { HashRouter as Router, Routes, Route } from "react-router-dom";
import React, { Suspense, lazy, useEffect, useState } from "react";
import { ScrollToTop } from "./components/ScrollToTop";
import { ThemeProvider } from "./lib/ThemeContext";
import { AuthProvider } from "./lib/AuthContext";
import { LandlordProvider } from "./lib/LandlordContext";
import { ToastProvider } from "./components/ToastProvider";
import ErrorBoundary from "./components/errors/ErrorBoundary";
import PageError from "./components/ui/ErrorScreen";
import { AppLoader } from "./components/AppLoader";
import { WelcomeSplash } from "./components/welcome/WelcomeSplash";

// --- Lazy loaded pages (code-split at build time) ---
const Home = lazy(() => import("./pages/Home"));
const ListingDetail = lazy(() => import("./pages/ListingDetail"));
const CategoryListings = lazy(() => import("./pages/CategoryListings"));
const Maps = lazy(() => import("./pages/Maps"));
const Profile = lazy(() => import("./pages/Profile"));
const ManageListings = lazy(() => import("./pages/ManageListings"));
const TermsOfService = lazy(() => import("./pages/TermsOfService"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));
const LandlordProperties = lazy(() => import("./pages/LandlordProperties"));
const LandlordTenants = lazy(() => import("./pages/LandlordTenants"));
const LandlordReviews = lazy(() => import("./pages/LandlordReviews"));
const ToRate = lazy(() => import("./pages/ToRate"));
const LandlordProfile = lazy(() => import("./pages/LandlordProfile"));

// Suspense fallback while lazy chunks load: branded <AppLoader /> (mirrors index.html boot splash)
const WELCOMED_KEY = "citadel-welcomed";

function preloadImage(src: string): Promise<void> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve();
    img.onerror = () => resolve();
    img.src = src;
    img
      .decode?.()
      .then(resolve)
      .catch(() => resolve());
  });
}

function hasWelcomed(): boolean {
  try {
    return sessionStorage.getItem(WELCOMED_KEY) === "1";
  } catch {
    return false;
  }
}

function SkipLink() {
  return (
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-[9999] focus:px-4 focus:py-2 focus:bg-white focus:text-[#17294F] focus:rounded-full focus:shadow-lg focus:font-bold"
    >
      Skip to main content
    </a>
  );
}

export default function App() {
  // Welcome splash: shown once per browser session while the app warms up behind it.
  const [showSplash, setShowSplash] = useState(() => !hasWelcomed());
  const [appReady, setAppReady] = useState(false);

  useEffect(() => {
    if (!showSplash) {
      setAppReady(true);
      return;
    }
    let alive = true;
    // Warm up in parallel with the intro animation: Home chunk, webfonts, hero image.
    Promise.allSettled([
      import("./pages/Home"),
      document.fonts?.ready ?? Promise.resolve(),
      preloadImage("/bg_1.webp"),
    ]).then(() => {
      if (alive) setAppReady(true);
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleWelcomeDone = () => {
    try {
      sessionStorage.setItem(WELCOMED_KEY, "1");
    } catch {
      // Private mode etc. — splash simply shows again next load.
    }
    setShowSplash(false);
  };

  return (
    <ThemeProvider>
      <AuthProvider>
        <LandlordProvider>
          <ToastProvider>
            <Router>
              <SkipLink />
              <ScrollToTop />
              <ErrorBoundary fallback={<PageError />}>
                <Suspense fallback={<AppLoader />}>
                  <div id="main-content">
                    <Routes>
                      <Route path="/" element={<Home />} />
                      <Route path="/listing/:id" element={<ListingDetail />} />
                      <Route
                        path="/category/:categoryId"
                        element={<CategoryListings />}
                      />
                      <Route path="/maps" element={<Maps />} />
                      <Route path="/profile" element={<Profile />} />
                      <Route
                        path="/landlord/properties"
                        element={<LandlordProperties />}
                      />
                      <Route
                        path="/landlord/tenants"
                        element={<LandlordTenants />}
                      />
                      <Route
                        path="/landlord/reviews"
                        element={<LandlordReviews />}
                      />
                      <Route
                        path="/landlord/profile/:name"
                        element={<LandlordProfile />}
                      />
                      <Route path="/to-rate" element={<ToRate />} />
                      <Route
                        path="/manage-listings"
                        element={<ManageListings />}
                      />
                      <Route path="/terms" element={<TermsOfService />} />
                      <Route path="/privacy" element={<PrivacyPolicy />} />
                    </Routes>
                  </div>
                </Suspense>
              </ErrorBoundary>
            </Router>
            {showSplash && (
              <WelcomeSplash ready={appReady} onDone={handleWelcomeDone} />
            )}
          </ToastProvider>
        </LandlordProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
