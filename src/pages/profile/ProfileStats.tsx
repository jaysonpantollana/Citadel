// @context: Profile page stat cards — presentational extraction from Profile.tsx
// @behavior: Cards navigate or open stat modals via callbacks (unchanged markup).

import { ArrowUpRight } from "lucide-react";
import { SkeletonBox } from "../../components/skeleton/SkeletonPrimitives";

export interface ProfileStatCard {
  title: string;
  count: string;
  sub: string;
}

interface ProfileStatsProps {
  statCards: ProfileStatCard[];
  onStatClick: (title: string) => void;
  isLandlord: boolean;
  loadingListings: boolean;
  loadingProfileData: boolean;
}

export function ProfileStats({
  statCards,
  onStatClick: handleStatClick,
  isLandlord,
  loadingListings,
  loadingProfileData,
}: ProfileStatsProps) {
  return (
    <>
        {/* Stat Cards */}
        <div className="grid grid-cols-2 gap-4 md:gap-6 drop-shadow-[0_0_2px_rgba(0,0,0,0.06),0_0_12px_rgba(0,0,0,0.08)]">
          {statCards.map((stat) => (
            <div
              key={stat.title}
              onClick={() => handleStatClick(stat.title)}
              className="bg-white rounded-3xl p-5 md:p-6 shadow-[0_0_2px_rgb(0,0,0,0.04),0_0_30px_rgb(0,0,0,0.05)] border border-neutral-100 flex flex-col relative group cursor-pointer"
            >
              <div className="absolute top-5 right-5 md:top-6 md:right-6">
                <ArrowUpRight className="w-4 h-4 md:w-5 md:h-5 text-neutral-900" />
              </div>
              <h3 className="text-base md:text-lg font-bold text-neutral-900 mb-2 md:mb-4 pr-6">
                {stat.title}
              </h3>
              <div className="flex items-baseline gap-2 mt-auto">
                {isLandlord ? (
                  loadingListings
                ) : loadingProfileData ? (
                  <SkeletonBox className="h-8 md:h-10 w-14 rounded-md animate-pulse" />
                ) : (
                  <span className="text-3xl md:text-[40px] font-bold text-[#17294F] leading-none">
                    {stat.count}
                  </span>
                )}
                <span className="text-sm md:text-base text-neutral-500 font-medium">
                  {stat.sub}
                </span>
              </div>
            </div>
          ))}
        </div>
    </>
  );
}
