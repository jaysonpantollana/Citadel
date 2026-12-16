import type { MouseEvent as ReactMouseEvent } from "react";
import {
  BadgeCheck,
  Facebook,
  Instagram,
  MessageSquare,
  Music2,
  Phone,
  Star,
  Twitter,
} from "lucide-react";
import CopyConfirm from "../../components/CopyConfirm";
import { isSafeSocialUrl } from "../../components/tenantSchemas";
import type { Listing } from "../../types";

export const getInitials = (name: string) =>
  name
    .split(/\s+/)
    .map((word) => word.slice(0, 1))
    .join("")
    .toUpperCase();

export interface LandlordCardProps {
  listing: Listing;
  animatedPrice: number;
  brokenHostAvatar: boolean;
  brokenTenantAvatars: ReadonlySet<string>;
  onHostAvatarError: () => void;
  onTenantAvatarError: (tenantId: string) => void;
  onPhoneClick: (e: ReactMouseEvent<HTMLAnchorElement>, phone: string) => void;
  onMessageClick: (e: ReactMouseEvent<HTMLAnchorElement>) => void;
  onCopyPhoneClick: () => boolean;
  onHostProfileClick?: () => void;
}

export function LandlordCard({
  listing,
  animatedPrice,
  brokenHostAvatar,
  brokenTenantAvatars,
  onHostAvatarError,
  onTenantAvatarError,
  onPhoneClick: handlePhoneClick,
  onMessageClick: handleMessageClick,
  onCopyPhoneClick: handleCopyPhoneClick,
  onHostProfileClick: handleHostProfileClick,
}: LandlordCardProps) {
  // Each social keeps its own brand colour so it reads at a glance.
  const hostSocials = [
    {
      label: "Facebook",
      href: listing.host?.socials?.facebook,
      Icon: Facebook,
      iconClass: "text-[#1877F2]",
    },
    {
      label: "Instagram",
      href: listing.host?.socials?.instagram,
      Icon: Instagram,
      iconClass: "text-[#E4405F]",
    },
    {
      label: "X",
      href: listing.host?.socials?.x,
      Icon: Twitter,
      iconClass: "text-[#000000]",
    },
    {
      label: "TikTok",
      href: listing.host?.socials?.tiktok,
      Icon: Music2,
      iconClass: "text-[#161823]",
    },
  ];

  // Current tenants for the sidebar stack: still living here (not moved out)
  const currentTenants =
    listing.tenants?.filter((t) => t.status !== "moved_out") ?? [];

  return (
            <div className="lg:col-span-1">
              <div className="sticky top-14 lg:top-20 flex flex-col gap-4 max-h-[calc(100dvh-120px)]">
                <div
                  data-testid="landlord-card"
                  className="rounded-3xl p-6 border border-black/[0.06] shadow-card flex flex-col gap-5 bg-white overflow-y-auto min-h-0"
                >
                  <div className="flex items-center justify-between gap-3 shrink-0">
                    <div className="flex items-baseline gap-1 min-w-0">
                      <span className="text-[28px] leading-none font-bold tracking-[-0.02em] text-label tabular-nums">
                        ₱{animatedPrice.toLocaleString()}
                      </span>
                      <span className="text-[13px] font-medium text-label-2">
                        / month
                      </span>
                    </div>
                    <span
                      className="inline-flex items-center gap-1 rounded-full bg-grouped ring-1 ring-black/[0.04] px-2.5 py-1 text-[13px] font-semibold text-label tabular-nums whitespace-nowrap"
                      title={`${listing.rating.toFixed(2)} out of 5 stars`}
                    >
                      <Star
                        size={14}
                        className="fill-[#ff9500] text-[#ff9500]"
                        aria-hidden="true"
                      />
                      {listing.rating.toFixed(2)}
                    </span>
                  </div>

                  <div className="h-px bg-black/6 w-full shrink-0" />

                  {/* Landlord profile, contact details & actions */}
                  {listing.host && (
                    <div className="flex flex-col gap-5 shrink-0">
                      <div className="flex items-center gap-3.5">
                        <button
                          type="button"
                          onClick={handleHostProfileClick}
                          aria-label={`View landlord profile for ${listing.host.name}`}
                          className="shrink-0 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[#17294F] transition-transform duration-100 ease-out active:scale-95 motion-reduce:transition-none"
                        >
                          {listing.host.image && !brokenHostAvatar ? (
                            <img
                              src={listing.host.image}
                              alt={listing.host.name}
                              className="w-14 h-14 rounded-full object-cover ring-1 ring-black/6 shrink-0"
                              onError={onHostAvatarError}
                            />
                          ) : (
                            <span
                              className="flex w-14 h-14 rounded-full bg-label text-white text-[17px] font-semibold tracking-[0.01em] items-center justify-center shrink-0"
                              aria-hidden="true"
                            >
                              {getInitials(listing.host.name)}
                            </span>
                          )}
                        </button>
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <button
                            type="button"
                            onClick={handleHostProfileClick}
                            aria-label={`View landlord profile for ${listing.host.name}`}
                            className="flex items-center gap-1.5 min-w-0 text-left rounded-md outline-none focus-visible:ring-2 focus-visible:ring-[#17294F]"
                          >
                            <span className="text-[17px] leading-snug font-semibold tracking-[-0.02em] text-label truncate">
                              {listing.host.name}
                            </span>
                            <BadgeCheck
                              size={18}
                              className="fill-[#17294F] text-white shrink-0"
                              aria-hidden="true"
                            />
                          </button>
                          {listing.host.phone ? (
                            <div className="flex items-center gap-2">
                              <span className="text-[14px] font-medium text-label-2 tabular-nums truncate">
                                {listing.host.phone}
                              </span>
                              <CopyConfirm
                                text={listing.host!.phone as string}
                                aria-label="Copy phone number"
                                title="Copy phone number"
                                beforeCopy={handleCopyPhoneClick}
                              />
                            </div>
                          ) : (
                            <p className="text-[14px] font-medium text-label-2">
                              No contact number provided
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        {listing.host.phone ? (
                          <>
                            <a
                              href={`tel:${listing.host.phone.replace(/[^\d+]/g, "")}`}
                              onClick={(e) =>
                                handlePhoneClick(
                                  e,
                                  listing.host!.phone as string,
                                )
                              }
                              aria-label={`Call landlord ${listing.host.name} at ${listing.host.phone}`}
                              className="inline-flex items-center justify-center gap-1.5 h-11 rounded-full bg-[#17294F] text-white text-[15px] font-semibold shadow-sm transition-[transform,background-color] duration-100 ease-out hover:bg-[#17294F]/90 active:scale-[0.97] motion-reduce:transition-none outline-none focus-visible:ring-2 focus-visible:ring-[#17294F] focus-visible:ring-offset-2"
                            >
                              <Phone size={15} aria-hidden="true" />
                              Call
                            </a>
                            <a
                              href={`sms:${listing.host.phone.replace(/[^\d+]/g, "")}`}
                              onClick={handleMessageClick}
                              aria-label={`Message landlord ${listing.host.name}`}
                              className="inline-flex items-center justify-center gap-1.5 h-11 rounded-full bg-white border border-black/10 text-label text-[15px] font-semibold shadow-sm transition-[transform,background-color,box-shadow] duration-100 ease-out hover:bg-grouped active:scale-[0.97] motion-reduce:transition-none outline-none focus-visible:ring-2 focus-visible:ring-[#17294F] focus-visible:ring-offset-2"
                            >
                              <MessageSquare size={15} aria-hidden="true" />
                              Message
                            </a>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              disabled
                              aria-label="Call unavailable — no contact number provided"
                              className="inline-flex items-center justify-center gap-1.5 h-11 rounded-full bg-[#17294F] text-white text-[15px] font-semibold shadow-sm opacity-40 cursor-not-allowed"
                            >
                              <Phone size={15} aria-hidden="true" />
                              Call
                            </button>
                            <button
                              type="button"
                              disabled
                              aria-label="Message unavailable — no contact number provided"
                              className="inline-flex items-center justify-center gap-1.5 h-11 rounded-full bg-white border border-black/10 text-label text-[15px] font-semibold shadow-sm opacity-40 cursor-not-allowed"
                            >
                              <MessageSquare size={15} aria-hidden="true" />
                              Message
                            </button>
                          </>
                        )}
                      </div>

                      <div className="flex items-center justify-center gap-1">
                        {hostSocials.map(({ label, href, Icon, iconClass }) => {
                          const safeHref =
                            href && isSafeSocialUrl(href) ? href : null;
                          return safeHref ? (
                            <a
                              key={label}
                              href={safeHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Landlord on ${label}`}
                              title={label}
                              className="flex w-11 h-11 items-center justify-center rounded-full transition-[transform,background-color] duration-100 ease-out hover:bg-grouped motion-safe:hover:-translate-y-0.5 active:scale-95 motion-reduce:transition-none outline-none focus-visible:ring-2 focus-visible:ring-[#17294F]"
                            >
                              <Icon
                                size={22}
                                className={iconClass}
                                aria-hidden="true"
                              />
                            </a>
                          ) : (
                            <span
                              key={label}
                              aria-label={`${label} not provided`}
                              aria-disabled="true"
                              title={`${label} not provided by landlord`}
                              className="flex w-11 h-11 items-center justify-center cursor-not-allowed"
                            >
                              <Icon
                                size={22}
                                className={iconClass}
                                aria-hidden="true"
                              />
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Current tenants: overlapping avatar stack that fans out on hover */}
                  {currentTenants.length > 0 && (
                    <div
                      data-testid="current-tenants"
                      className="flex items-center gap-3 bg-slate-50 px-3 py-2.5 rounded-xl border border-slate-200 shrink-0"
                    >
                      <div
                        className="flex -space-x-2 hover:space-x-1 transition-all duration-300 ease-in-out shrink-0"
                        role="group"
                        aria-label={`Current tenants: ${currentTenants.map((t) => t.name).join(", ")}`}
                      >
                        {currentTenants.slice(0, 4).map((t) => (
                          <span
                            key={t.id}
                            title={t.name}
                            className="flex w-10 h-10 rounded-full overflow-hidden bg-[#17294F]/10 ring-2 ring-white transition-all duration-300 ease-in-out items-center justify-center text-xs font-bold text-[#17294F]"
                          >
                            {t.image && !brokenTenantAvatars.has(t.id) ? (
                              <img
                                src={t.image}
                                alt={t.name}
                                loading="lazy"
                                decoding="async"
                                className="w-full h-full object-cover"
                                onError={() => onTenantAvatarError(t.id)}
                              />
                            ) : (
                              getInitials(t.name)
                            )}
                          </span>
                        ))}
                        {currentTenants.length > 4 && (
                          <span
                            aria-label={`${currentTenants.length - 4} more tenants`}
                            className="flex w-10 h-10 rounded-full bg-neutral-800 text-white text-xs font-bold items-center justify-center ring-2 ring-white transition-all duration-300 ease-in-out"
                          >
                            +{currentTenants.length - 4}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#17294F]">
                          Current tenants
                        </p>
                        <p className="text-[11px] font-medium text-neutral-500">
                          {currentTenants.length}{" "}
                          {currentTenants.length === 1 ? "tenant" : "tenants"}{" "}
                          staying here
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
  );
}
