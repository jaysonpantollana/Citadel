// @context: App root — routing and global layout
// @purpose: BrowserRouter with lazy-loaded routes for all pages; wraps app in providers (Auth, Theme, Toast, ErrorBoundary)
// @behavior: Route definitions for /, /category/:categoryId, /listing/:id, /maps, /profile, /manage-listings
// @dependencies: react-router-dom, AuthProvider, ThemeProvider, ToastProvider, ErrorBoundary, ScrollToTop
//
// @adr: ADR-001 (superseded) — BrowserRouter now that vercel.json rewrites /(.*) -> /index.html for SPA fallback
// @adr: ADR-003 — Context API over Redux: only 3 global concerns, no complex state interactions
// @adr: ADR-005 (superseded) — Vite @ alias → src/, matching tsconfig @/* → ./src/*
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

import {
  BrowserRouter as Router,
  Navigate,
  Routes,
  Route,
} from "react-router-dom";
import React, { Suspense, lazy } from "react";
import { ScrollToTop } from "./components/ScrollToTop";
import { ThemeProvider } from "./lib/ThemeContext";
import { AuthProvider } from "./lib/AuthContext";
import { AuthProvider as ServiceAuthProvider } from "./lib/auth/AuthContext";
import { LandlordProvider } from "./lib/LandlordContext";
import { ToastProvider } from "./components/ToastProvider";
import ErrorBoundary from "./components/errors/ErrorBoundary";
import PageError from "./components/ui/ErrorScreen";
import { MOCK_DATA_ENABLED, MOCK_FLAG_KEY } from "./lib/mockData";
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
const ForgotPasswordPage = lazy(
  () => import("./pages/auth/ForgotPasswordPage"),
);
const LoginPage = lazy(() => import("./pages/auth/LoginPage"));
const ResetPasswordPage = lazy(() => import("./pages/auth/ResetPasswordPage"));
const ToRate = lazy(() => import("./pages/ToRate"));
const LandlordProfile = lazy(() => import("./pages/LandlordProfile"));

function SkipLink() {
  return (
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-9999 focus:px-4 focus:py-2 focus:bg-white focus:text-[#17294F] focus:rounded-full focus:shadow-lg focus:font-bold"
    >
      Skip to main content
    </a>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <LandlordProvider>
          <ToastProvider>
            <Router>
              {MOCK_DATA_ENABLED && (
                <button
                  type="button"
                  onClick={() => {
                    localStorage.removeItem(MOCK_FLAG_KEY);
                    location.reload();
                  }}
                  title="Turn mock data off"
                  className="fixed bottom-24 left-3 z-9999 rounded-full bg-amber-400 px-3 py-1.5 text-xs font-bold text-neutral-900 shadow-lg cursor-pointer hover:bg-amber-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900"
                >
                  Mock ON · tap to off
                </button>
              )}
              <SkipLink />
              <ScrollToTop />
              <ErrorBoundary fallback={<PageError />}>
                <Suspense fallback={null}>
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
                      <Route
                        path="/auth/login"
                        element={
                          <ServiceAuthProvider>
                            <LoginPage mode="tenant" />
                          </ServiceAuthProvider>
                        }
                      />
                      <Route
                        path="/landlord/login"
                        element={
                          <ServiceAuthProvider>
                            <LoginPage mode="landlord" />
                          </ServiceAuthProvider>
                        }
                      />
                      <Route
                        path="/auth/register"
                        element={
                          <ServiceAuthProvider>
                            <LoginPage mode="tenant" tab="register" />
                          </ServiceAuthProvider>
                        }
                      />
                      <Route
                        path="/landlord/register"
                        element={
                          <ServiceAuthProvider>
                            <LoginPage mode="landlord" tab="register" />
                          </ServiceAuthProvider>
                        }
                      />
                      <Route
                        path="/auth/forgot-password"
                        element={<ForgotPasswordPage />}
                      />
                      <Route
                        path="/landlord/forgot-password"
                        element={<ForgotPasswordPage />}
                      />
                      <Route
                        path="/auth/reset-password"
                        element={<ResetPasswordPage />}
                      />
                      <Route path="*" element={<Navigate to="/" replace />} />
                      <Route path="/terms" element={<TermsOfService />} />
                      <Route path="/privacy" element={<PrivacyPolicy />} />
                    </Routes>
                  </div>
                </Suspense>
              </ErrorBoundary>
            </Router>
          </ToastProvider>
        </LandlordProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
