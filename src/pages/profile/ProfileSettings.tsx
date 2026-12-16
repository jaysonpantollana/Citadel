// @context: Profile page settings & preferences section — extracted from Profile.tsx

import type { ElementType } from "react";
import { LogOut } from "lucide-react";
import { AuthProvider as LandlordAuthProvider } from "../../lib/auth/AuthContext";
import { LandlordModeToggle } from "../../components/auth/LandlordModeToggle";

interface ProfileSettingsProps {
  menuItems: { title: string; icon: ElementType; action: () => void }[];
  onOpenLogout: () => void;
}

export function ProfileSettings({
  menuItems,
  onOpenLogout,
}: ProfileSettingsProps) {
  return (
    <>
      {/* Settings & Preferences */}
      <div className="bg-white rounded-3xl md:rounded-4xl p-6 sm:p-8 md:p-10 shadow-[0_0_2px_rgb(0,0,0,0.03),0_0_30px_rgb(0,0,0,0.04)] border border-neutral-100 mb-16">
        <div className="flex flex-col gap-6 md:gap-7 my-2 pl-2">
          <LandlordAuthProvider>
            <LandlordModeToggle />
          </LandlordAuthProvider>

          {menuItems.map((item) => (
            <button
              key={item.title}
              onClick={item.action}
              className="flex items-center gap-5 text-left w-full group cursor-pointer"
            >
              <div className="text-neutral-800 group-hover:text-[#17294F] transition-colors duration-200">
                <item.icon className="w-6 h-6 stroke-[1.8]" />
              </div>
              <span className="text-lg font-medium text-neutral-800 group-hover:text-neutral-950 transition-colors duration-200">
                {item.title}
              </span>
            </button>
          ))}

          <div className="h-px bg-neutral-100 my-2" />

          <button
            onClick={() => onOpenLogout()}
            className="flex items-center gap-5 text-left w-full group cursor-pointer"
          >
            <div className="text-red-500 group-hover:text-red-600 transition-colors duration-200">
              <LogOut className="w-6 h-6 stroke-[1.8]" />
            </div>
            <span className="text-lg font-semibold text-red-500 group-hover:text-red-600 transition-colors duration-200">
              Log out
            </span>
          </button>
        </div>
      </div>
    </>
  );
}
