// @context: Real-world integration example for the adaptive skeleton system
// @purpose: ONE component definition that switches between loaded and loading via
//   `isLoading` (coupled mode, Pattern 1 in docs/skeleton-system.md). The card's
//   container/layout JSX is written once; only leaf content swaps to
//   SkeletonPrimitive bars sized with the exact classes of the real leaves
//   (h-16 w-16 rounded-full avatar, h-7 name line, h-11 pill actions…), so the
//   swap is CLS = 0 with zero duplicate markup.
//   The same card also works through <AutoSkeleton> with mock data — see
//   USER_PROFILE_ACTIVITY_MOCK below and AutoSkeleton.test coverage.
// @behavior: While loading, no real copy/buttons render (nothing focusable or
//   announced); root carries aria-busy and every bar is aria-hidden.
// @dependencies: SkeletonPrimitive, SkeletonText (skeleton primitives), cn

import { SkeletonPrimitive, SkeletonText } from "./skeleton/SkeletonPrimitives";
import { cn } from "../lib/utils";

export interface UserProfileActivity {
  name: string;
  role: string;
  location: string;
  bio: string;
  tags: string[];
  avatarUrl?: string;
  activities: { id: string; label: string; meta: string }[];
}

/** Mock data for AutoSkeleton (overlay) mode: render the real card with this
 *  while loading and AutoSkeleton derives every placeholder from the DOM. */
export const USER_PROFILE_ACTIVITY_MOCK: UserProfileActivity = {
  name: "Alex Sample",
  role: "Tenant",
  location: "Iligan City",
  bio: "Sample bio used only to size the loading placeholders through the real layout.",
  tags: ["Sample tag"],
  activities: [
    { id: "m1", label: "Sample activity", meta: "now" },
    { id: "m2", label: "Sample activity", meta: "now" },
  ],
};

const AVATAR_CLASS = "h-16 w-16 rounded-full";
const ACTIVITY_SKELETON_ROWS = 3;

function Bar({ className }: { className?: string }) {
  return <SkeletonPrimitive testId="upa-skeleton-bar" className={className} />;
}

export function UserProfileActivityCard({
  user,
  isLoading = false,
  onFollow,
  onMessage,
}: {
  user?: UserProfileActivity | null;
  isLoading?: boolean;
  onFollow?: () => void;
  onMessage?: () => void;
}) {
  const tags = user?.tags ?? [];
  const activities = user?.activities ?? [];

  return (
    <article
      data-testid="upa-card"
      aria-busy={isLoading || undefined}
      className="bg-white rounded-3xl border border-neutral-100 shadow-[0_0_2px_rgb(0,0,0,0.04),0_0_30px_rgb(0,0,0,0.05)] p-5 md:p-6 flex flex-col gap-4"
    >
      {/* Header: avatar + name/meta — identical geometry in both states */}
      <div className="flex items-center gap-4">
        <div data-testid="upa-avatar" className="shrink-0">
          {isLoading ? (
            <SkeletonPrimitive className={AVATAR_CLASS} />
          ) : user?.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt=""
              className={cn(AVATAR_CLASS, "object-cover")}
            />
          ) : (
            <div
              aria-hidden="true"
              className={cn(
                AVATAR_CLASS,
                "bg-[#17294F] text-white flex items-center justify-center text-xl font-bold",
              )}
            >
              {(user?.name || "?").trim().charAt(0).toUpperCase()}
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <h3 className="text-lg font-bold leading-7 text-neutral-900 truncate">
            {isLoading ? (
              <Bar className="h-7 w-44 max-w-full rounded-md" />
            ) : (
              user?.name
            )}
          </h3>
          {/* div, not p: the loading <Bar> renders a <div>, which cannot nest in <p> */}
          <div className="flex h-5 items-center text-sm leading-5 text-neutral-500">
            {isLoading ? (
              <Bar className="h-4 w-40 max-w-full rounded-md" />
            ) : (
              <>
                {user?.role}
                {user?.role && user?.location ? " · " : ""}
                {user?.location}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Tags — pill bars at pill height while loading */}
      <ul className="flex min-h-7 flex-wrap items-center gap-2">
        {isLoading ? (
          <>
            <li>
              <Bar className="h-7 w-20 rounded-full" />
            </li>
            <li>
              <Bar className="h-7 w-24 rounded-full" />
            </li>
            <li>
              <Bar className="h-7 w-16 rounded-full" />
            </li>
          </>
        ) : (
          tags.map((tag) => (
            <li
              key={tag}
              className="rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1.5 text-xs font-medium leading-4 text-neutral-700"
            >
              {tag}
            </li>
          ))
        )}
      </ul>

      {/* Bio — reserves exactly two text lines (leading-6) in both states */}
      <div
        data-testid="upa-bio"
        data-lines={isLoading ? 2 : undefined}
        className="min-h-14"
      >
        {isLoading ? (
          <SkeletonText lines={2} lineClassName="h-5" />
        ) : (
          <p className="text-[15px] leading-6 text-neutral-600 line-clamp-2">
            {user?.bio}
          </p>
        )}
      </div>

      {/* Activity rows */}
      <ul className="flex flex-col gap-2 border-t border-neutral-100 pt-4">
        {isLoading
          ? Array.from({ length: ACTIVITY_SKELETON_ROWS }).map((_, i) => (
              <li
                key={i}
                className="flex h-6 items-center justify-between gap-3"
              >
                <Bar className="h-4 w-40 max-w-full rounded-md" />
                <Bar className="h-4 w-14 shrink-0 rounded-md" />
              </li>
            ))
          : activities.map((a) => (
              <li
                key={a.id}
                className="flex h-6 items-center justify-between gap-3"
              >
                <span className="truncate text-sm text-neutral-700">
                  {a.label}
                </span>
                <span className="shrink-0 text-xs text-neutral-400">
                  {a.meta}
                </span>
              </li>
            ))}
      </ul>

      {/* Actions — pill buttons swap to same-height pill bars */}
      <div data-testid="upa-actions" className="flex gap-3 pt-1">
        {isLoading ? (
          <>
            <Bar className="h-11 w-28 rounded-full" />
            <Bar className="h-11 w-24 rounded-full" />
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={onFollow}
              className="h-11 rounded-full bg-[#17294F] px-5 text-sm font-bold text-white transition-colors hover:bg-[#1e3466]"
            >
              Follow
            </button>
            <button
              type="button"
              onClick={onMessage}
              className="h-11 rounded-full border border-neutral-300 px-5 text-sm font-bold text-neutral-700 transition-colors hover:bg-neutral-50"
            >
              Message
            </button>
          </>
        )}
      </div>
    </article>
  );
}
