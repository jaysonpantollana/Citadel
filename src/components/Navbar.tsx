// @context: Top navigation bar — logo, search, user menu, notifications
// @purpose: Main navigation with logo link, "CITADEL your home" CTA, notifications bell, user profile menu
// @behavior: Click-outside to close user menu dropdown; AuthModal for unauthenticated users
// @behavior: Notifications bell shows unread count and opens NotificationDialog via ToastProvider
// @behavior: User menu shows profile link, notifications, and logout options
// @dependencies: useAuth, useToast, AuthModal, CreateListingModal, react-router-dom, motion, lucide-react

import { useState, useRef, useEffect, useCallback } from "react";
import { Search, Menu, User, LogOut, Bell } from "lucide-react";
import { getSupabase } from "../lib/supabaseClient";

import { useAuth } from "../lib/AuthContext";
import { AuthModal } from "./AuthModal";
import { OnboardingFlow } from "./OnboardingFlow";
import { CreateListingModal } from "./CreateListingModal";
import { useToast } from "./ToastProvider";
import { Link, useNavigate } from "react-router-dom";
import { ThemeToggle } from "./ThemeToggle";

export default function Navbar() {
  const { user, signOut } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [dbUnread, setDbUnread] = useState(0);
  const refreshUnread = useCallback(async () => {
    if (!user) {
      setDbUnread(0);
      return;
    }
    try {
      const { count } = await getSupabase()
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .eq("is_read", false);
      setDbUnread(count ?? 0);
    } catch {
      setDbUnread(0);
    }
  }, [user]);

  useEffect(() => {
    void refreshUnread();
  }, [refreshUnread]);

  const openNotifications = () => {
    setIsMenuOpen(false);
    if (!user) {
      setIsAuthModalOpen(true);
      return;
    }
    navigate("/profile");
  };
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isOnboardingOpen, setIsOnboardingOpen] = useState(false);
  const [isCreateListingOpen, setIsCreateListingOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: PointerEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    }
    document.addEventListener("pointerdown", handleClickOutside);
    return () =>
      document.removeEventListener("pointerdown", handleClickOutside);
  }, []);

  const handleCITADELYourHome = () => {
    if (!user) {
      setIsAuthModalOpen(true);
    } else {
      setIsCreateListingOpen(true);
    }
    setIsMenuOpen(false);
  };

  return (
    <header className="apple-glass sticky top-0 z-50 w-full border-b border-black/8 h-14 sm:h-16 md:h-20 flex items-center">
      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8">
        <div className="flex flex-row items-center justify-between">
          {/* Logo */}
          <Link
            to="/"
            aria-label="CITADEL Home"
            className="flex items-center gap-1 text-[#17294F] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#17294F] rounded-lg px-2"
          >
            <svg
              viewBox="0 0 32 32"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              role="presentation"
              focusable="false"
              className="block h-8 w-8 fill-current"
            >
              <path d="M16 1c2.008 0 3.463.963 4.751 3.269l.533 1.025c1.954 3.83 6.114 12.54 7.1 14.836l.145.353c.667 1.591.91 2.472.96 3.396l.01.415.001.228c0 4.062-2.877 6.478-6.357 6.478-2.224 0-4.556-1.258-6.709-3.386l-.257-.26-.172-.179h-.011l-.176.185c-2.044 2.1-4.392 3.42-6.72 3.42-3.481 0-6.358-2.416-6.358-6.478 0-4.062 2.877-6.478 6.358-6.478.435 0 .867.042 1.288.125l.443.096c1.378.328 2.628 1.157 3.593 2.139l.257.27.172.179c.143-.146.12-.132.176-.185 1.144-1.168 2.39-2.003 3.69-2.457l.519-.168c.452-.128.917-.193 1.393-.193.18 0 .363.01.547.03h.011c2.252 0 4.095 1.843 4.095 4.095 0 2.253-1.843 4.096-4.095 4.096.184 0 .367.01.551.03l.011.002.547.03c.476 0 .941-.065 1.393-.193l.519-.168c1.3-.454 2.546-1.29 3.69-2.457.054-.053.033-.039.176-.185l.172.179.257.27c.965.982 2.215 1.811 3.593 2.139l.443.096c.421.083.853.125 1.288.125 3.481 0 6.358-2.416 6.358-6.478 0-4.062-2.877-6.478-6.358-6.478-2.328 0-4.676 1.32-6.72 3.42l-.176.185h-.011l-.172-.179-.257-.26c-2.153-2.128-4.485-3.386-6.709-3.386-3.48 0-6.357-2.416-6.357-6.478l.001-.228c.005-.142.008-.283.01-.415.05-.924.293-1.805.96-3.396l.145-.353c.986-2.296 5.146-11.006 7.1-14.836l.533-1.025C12.537 1.963 13.992 1 16 1z" />
            </svg>
            <span className="hidden lg:block font-extrabold text-2xl tracking-tighter">
              CITADEL
            </span>
          </Link>

          {/* Search Bar → home (Hero search lives there) */}
          <Link
            to="/"
            aria-label="Open search menu"
            className="border border-black/8 bg-white/70 h-12 rounded-full shadow-card hover:shadow-card-hover transition-shadow cursor-pointer flex items-center px-2 pl-6 min-w-0 max-w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#17294F]"
          >
            <div className="flex flex-row items-center justify-between gap-4 min-w-0">
              <div className="text-sm font-semibold pr-4 border-r border-[#dddddd]">
                Anywhere
              </div>
              <div className="hidden sm:block text-sm font-semibold px-4 border-r border-[#dddddd]">
                Any week
              </div>
              <div className="text-sm pl-4 pr-1 text-[#717171] flex flex-row items-center gap-3">
                <div className="hidden sm:block">Add guests</div>
                <div className="w-8 h-8 bg-[#17294F] rounded-full text-white flex items-center justify-center">
                  <Search size={12} strokeWidth={4} />
                </div>
              </div>
            </div>
          </Link>

          {/* User Menu */}
          <div
            className="flex flex-row items-center gap-3 relative"
            ref={menuRef}
          >
            <button
              onClick={handleCITADELYourHome}
              className="hidden md:block text-sm font-semibold py-3 px-4 rounded-full bg-black/4 hover:bg-black/8 active:scale-[0.97] transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#17294F]"
            >
              CITADEL your home
            </button>
            <button
              onClick={openNotifications}
              aria-label="Notifications"
              className="hidden sm:flex relative p-3 bg-black/4 hover:bg-black/8 active:scale-[0.94] rounded-full transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#17294F]"
            >
              <Bell size={18} />
              {dbUnread > 0 && (
                <span className="absolute top-2 right-2 w-4 h-4 bg-red-500 text-white text-[9px] font-bold flex items-center justify-center rounded-full border border-white">
                  {dbUnread > 9 ? "9+" : dbUnread}
                </span>
              )}
            </button>
            <ThemeToggle />
            <button
              aria-label="User menu"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="p-1 pl-3 border border-black/8 bg-white/70 shadow-sm hover:shadow-card flex flex-row items-center gap-3 rounded-full cursor-pointer transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#17294F]"
            >
              <Menu size={18} />
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-white ${user ? "bg-[#17294F]" : "bg-[#717171]"}`}
              >
                <User size={18} />
              </div>
            </button>

            {/* Dropdown Menu */}
            {isMenuOpen && (
              <div className="absolute right-0 top-14 sm:top-16 md:top-20 w-64 bg-white rounded-card shadow-modal ring-1 ring-black/6 py-2 z-50 overflow-hidden">
                {user ? (
                  <>
                    <div className="px-4 py-3 border-b border-neutral-100">
                      <p className="text-sm font-semibold truncate text-neutral-800">
                        {user.email}
                      </p>
                      <p className="text-xs text-neutral-500 mt-0.5">
                        Signed in
                      </p>
                    </div>
                    <div className="py-2">
                      <Link
                        to="/profile"
                        onClick={() => setIsMenuOpen(false)}
                        className="block w-full text-left px-4 min-h-11 py-2.5 text-sm hover:bg-black/4 text-neutral-700 transition"
                      >
                        Profile
                      </Link>
                      <Link
                        to="/profile"
                        onClick={() => setIsMenuOpen(false)}
                        className="block w-full text-left px-4 min-h-11 py-2.5 text-sm hover:bg-black/4 text-neutral-700 transition"
                      >
                        Trips
                      </Link>
                      <Link
                        to="/profile"
                        onClick={() => setIsMenuOpen(false)}
                        className="block w-full text-left px-4 min-h-11 py-2.5 text-sm hover:bg-black/4 text-neutral-700 transition"
                      >
                        Wishlists
                      </Link>
                    </div>
                    <div className="py-2 border-t border-neutral-100">
                      <button
                        onClick={handleCITADELYourHome}
                        className="w-full text-left px-4 min-h-11 py-2.5 text-sm hover:bg-black/4 text-neutral-700 transition"
                      >
                        CITADEL your home
                      </button>
                      <Link
                        to="/manage-listings"
                        className="block w-full text-left px-4 min-h-11 py-2.5 text-sm hover:bg-black/4 text-neutral-700 transition"
                        onClick={() => setIsMenuOpen(false)}
                      >
                        Manage listings
                      </Link>
                    </div>
                    <div className="py-2 border-t border-neutral-100">
                      <button
                        onClick={() => {
                          signOut();
                          setIsMenuOpen(false);
                        }}
                        className="w-full flex items-center gap-2 text-left px-4 min-h-11 py-2.5 text-sm hover:bg-black/4 text-[#17294F] font-medium transition"
                      >
                        <LogOut size={16} />
                        Log out
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => {
                        setIsAuthModalOpen(true);
                        setIsMenuOpen(false);
                      }}
                      className="w-full text-left px-4 min-h-11 py-2.5 text-sm font-semibold hover:bg-black/4 text-neutral-800 transition"
                    >
                      Sign up
                    </button>
                    <button
                      onClick={() => {
                        setIsAuthModalOpen(true);
                        setIsMenuOpen(false);
                      }}
                      className="w-full text-left px-4 min-h-11 py-2.5 text-sm hover:bg-black/4 text-neutral-700 transition"
                    >
                      Log in
                    </button>
                    <div className="my-2 border-t border-neutral-100"></div>
                    <button
                      onClick={handleCITADELYourHome}
                      className="w-full text-left px-4 min-h-11 py-2.5 text-sm hover:bg-black/4 text-neutral-700 transition"
                    >
                      CITADEL your home
                    </button>
                    <a
                      href="mailto:support@citadel.com"
                      onClick={() => setIsMenuOpen(false)}
                      className="block w-full text-left px-4 min-h-11 py-2.5 text-sm hover:bg-black/4 text-neutral-700 transition"
                    >
                      Help
                    </a>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onSignUp={() => setIsOnboardingOpen(true)}
      />
      <OnboardingFlow
        isOpen={isOnboardingOpen}
        onClose={() => setIsOnboardingOpen(false)}
        onComplete={async (data) => {
          const { saveOnboardingProfile } = await import("./OnboardingFlow");
          const { error } = await saveOnboardingProfile(data);
          if (error) {
            showToast(error, "error");
          } else {
            showToast("Welcome to CITADEL! Your profile has been created.");
          }
        }}
      />
      <CreateListingModal
        isOpen={isCreateListingOpen}
        onClose={() => setIsCreateListingOpen(false)}
        onSuccess={() => {
          showToast("Listing created successfully!");
        }}
      />
    </header>
  );
}
