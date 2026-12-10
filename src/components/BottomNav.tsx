// @context: Bottom navigation bar — fixed mobile navigation
// @purpose: Three-tab bottom nav (Home, Maps, Profile) with active state
// @dependencies: react-router-dom, lucide-react, useAuth

import { Home, Map, User } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { useIsAnyModalOpen } from "../hooks/useIsAnyModalOpen";

export default function BottomNav() {
  const location = useLocation();
  const navigate = useNavigate();
  const isModalOpen = useIsAnyModalOpen();

  const items = [
    { icon: Home, label: "Home", path: "/" },
    { icon: Map, label: "Maps", path: "/maps" },
    { icon: User, label: "Profile", path: "/profile" },
  ];

  if (isModalOpen) return null;

  return (
    <div className="fixed bottom-[calc(12px+env(safe-area-inset-bottom,0px))] left-1/2 -translate-x-1/2 z-50 pointer-events-none">
      <nav
        aria-label="Primary"
        className="apple-glass-dark inline-flex items-center rounded-full px-5 py-2 sm:px-7 sm:py-2.5 gap-x-5 sm:gap-x-8 ring-1 ring-white/15 pointer-events-auto"
      >
        {items.map((item, idx) => {
          const isActive =
            location.pathname === item.path ||
            (item.path === "/" && location.pathname === "") ||
            (item.path !== "/" && location.pathname.startsWith(item.path));

          return (
            <button
              key={idx}
              onClick={() => navigate(item.path)}
              aria-current={isActive ? "page" : undefined}
              className="flex flex-col items-center justify-center min-h-11 min-w-11 px-1.5 py-1 group transition-transform duration-200 active:scale-[0.94] relative rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
            >
              <div
                className={`p-1 rounded-xl transition-colors duration-300 relative ${isActive ? "text-[#409CFF]" : "text-white/85 group-hover:text-white"}`}
              >
                <item.icon
                  className="w-5 h-5 sm:w-6 sm:h-6"
                  strokeWidth={isActive ? 2.4 : 1.9}
                  aria-hidden="true"
                />
              </div>
              <span
                className={`text-[11px] sm:text-xs font-medium tracking-tight text-center transition-colors duration-200 mt-px leading-tight whitespace-nowrap ${isActive ? "text-[#409CFF]" : "text-white/85 group-hover:text-white"}`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
