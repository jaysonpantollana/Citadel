// @context: Profile page properties/living-space section — extracted from Profile.tsx
// @behavior: Landlord sees own listings (edit/visibility); tenant sees bookings. Markup unchanged, actions via callbacks.

import { MapPin, Star, Users, Edit2 } from "lucide-react";
import type { Listing, TenantInfo } from "../../types";
import { ProfilePropertyCardSkeleton } from "../../components/skeleton/ProfilePropertyCardSkeleton";

interface ProfilePropertiesProps {
  isLandlord: boolean;
  loadingListings: boolean;
  loadingProfileData: boolean;
  myListings: Listing[];
  listingVisibility: Record<string, boolean>;
  showAllProperties: boolean;
  effectiveBookingListings: Listing[];
  getTenantsForListing: (listingId: string) => TenantInfo[];
  handleToggleListing: (listingId: string) => void;
  handleOpenGallery: (listing: Listing | null, fallbackSrc?: string) => void;
  onOpenListingDetail: (listing: Listing) => void;
  onEditListing: (listing: Listing) => void;
  onSelectTenants: (tenants: TenantInfo[]) => void;
  onToggleShowAllProperties: () => void;
  onAddListing: () => void;
  /** Tenant cancels own pending/approved application. */
  onCancelBooking?: (bookingId: string) => void;
}

export function ProfileProperties({
  isLandlord,
  loadingListings,
  loadingProfileData,
  myListings,
  listingVisibility,
  showAllProperties,
  effectiveBookingListings,
  getTenantsForListing,
  handleToggleListing,
  handleOpenGallery,
  onOpenListingDetail,
  onEditListing,
  onSelectTenants,
  onToggleShowAllProperties,
  onAddListing,
  onCancelBooking,
}: ProfilePropertiesProps) {
  return (
    <>
      {/* Properties Section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mt-12 mb-6 px-1 gap-4">
        <h2 className="text-2xl md:text-3xl font-bold text-black">
          {isLandlord ? "My Properties" : "My Living Space"}
        </h2>
      </div>

      {isLandlord ? (
        loadingListings ? (
          <ProfilePropertyCardSkeleton withActions />
        ) : myListings.length === 0 ? (
          <div className="bg-white rounded-3xl md:rounded-4xl p-10 md:p-14 text-center border border-neutral-100 shadow-[0_0_2px_rgb(0,0,0,0.04),0_0_30px_rgb(0,0,0,0.05)] mb-16">
            <h3 className="text-xl font-bold text-neutral-900 mb-2">
              No properties yet
            </h3>
            <p className="text-neutral-500 mb-6">
              You haven&rsquo;t listed any properties. Add your first listing to
              start receiving tenants.
            </p>
            <button
              onClick={() => onAddListing()}
              className="px-6 py-3 bg-[#17294F] text-white rounded-full font-bold text-sm hover:bg-[#1e3466] transition-colors"
            >
              Add a listing
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-6 mb-6">
            {(showAllProperties ? myListings : myListings.slice(0, 1)).map(
              (listing) => {
                const isListed = listingVisibility[listing.id] ?? true;
                return (
                  <div
                    key={listing.id}
                    onClick={() => onOpenListingDetail(listing)}
                    className={`bg-white rounded-3xl md:rounded-4xl p-3 md:p-4 flex flex-col lg:flex-row gap-4 md:gap-6 shadow-[0_0_2px_rgb(0,0,0,0.04),0_0_30px_rgb(0,0,0,0.05)] border border-neutral-100 mx-auto max-w-85 md:max-w-none w-full cursor-pointer ${!isListed ? "opacity-60" : ""}`}
                  >
                    <div className="w-full lg:w-95 aspect-4/3 lg:aspect-auto h-auto lg:h-65 shrink-0 relative overflow-hidden rounded-2xl md:rounded-3xl group">
                      {listing.image ? (
                        <img
                          src={listing.image}
                          alt={listing.title}
                          className="w-full h-full object-cover shrink-0"
                        />
                      ) : (
                        <div className="w-full h-full bg-neutral-100 flex items-center justify-center text-neutral-400 text-sm font-medium">
                          No photo
                        </div>
                      )}
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors pointer-events-none" />
                    </div>
                    <div className="flex-1 flex flex-col justify-between py-1 px-1 md:py-2 md:px-2 md:pr-4">
                      <div>
                        <div className="flex flex-col sm:flex-row justify-between items-start gap-2 md:gap-4 mb-2">
                          <h3 className="text-lg md:text-2xl font-bold text-neutral-900 tracking-tight leading-tight line-clamp-1">
                            {listing.title}
                          </h3>
                          <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
                            {listing.date && (
                              <span className="bg-[#4E4F50] text-white text-[9px] md:text-xs font-bold px-2.5 py-1 md:px-3 md:py-1.5 rounded-full uppercase tracking-wider whitespace-nowrap">
                                {listing.date}
                              </span>
                            )}
                          </div>
                        </div>
                        <p className="text-neutral-500 text-xs md:text-base mb-3 md:mb-4 flex items-center gap-1">
                          <MapPin size={16} className="shrink-0" />{" "}
                          {listing.location}
                        </p>
                        <p className="text-neutral-500 text-xs md:text-sm mb-3 line-clamp-2 leading-relaxed">
                          {listing.description}
                        </p>
                        <div className="flex flex-wrap items-center gap-3 mb-3">
                          <span className="px-3 py-1 bg-neutral-50 border border-neutral-100 rounded-full text-xs font-bold text-neutral-600">
                            {listing.category}
                          </span>
                          <span className="px-3 py-1 bg-neutral-50 border border-neutral-100 rounded-full text-xs font-bold text-neutral-600">
                            {listing.date}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-4">
                          {listing.rating > 0 && (
                            <div className="flex items-center gap-1 bg-white border border-neutral-100 px-3 py-1 rounded-full shadow-sm">
                              <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                              <span className="text-sm font-bold text-neutral-800">
                                {listing.rating.toFixed(1)}
                              </span>
                              <span className="text-xs text-neutral-400">
                                ({listing.reviews.length})
                              </span>
                            </div>
                          )}
                          <div className="flex flex-wrap gap-2">
                            {listing.amenities
                              ?.slice(0, 4)
                              .map((amenity: string, idx: number) => (
                                <span
                                  key={idx}
                                  className="px-3 py-1 border border-neutral-200 rounded-full text-xs font-bold text-neutral-700"
                                >
                                  {amenity}
                                </span>
                              ))}
                            {listing.amenities &&
                              listing.amenities.length > 4 && (
                                <span className="px-3 py-1 border border-neutral-200 rounded-full text-xs font-bold text-neutral-400">
                                  +{listing.amenities.length - 4}
                                </span>
                              )}
                          </div>
                        </div>
                        <div className="mt-4 pt-3 border-t border-neutral-100">
                          <div className="flex items-center gap-2 mb-2">
                            <Users size={16} className="text-neutral-600" />
                            <span className="text-xs font-bold text-neutral-800 uppercase tracking-wider">
                              Tenants
                            </span>
                          </div>
                          {(() => {
                            const listingTenants = getTenantsForListing(
                              listing.id,
                            );
                            const visible = listingTenants.slice(0, 4);
                            const remaining = listingTenants.length - 4;
                            return (
                              <div className="flex items-center">
                                {visible.map((tenant, i) => (
                                  <div
                                    key={tenant.id}
                                    className="w-7 h-7 rounded-full bg-[#17294F]/10 flex items-center justify-center border-2 border-white shadow-sm cursor-pointer hover:ring-2 hover:ring-[#17294F] hover:ring-offset-1 transition-all overflow-hidden"
                                    style={{
                                      marginLeft: i > 0 ? "-6px" : "0",
                                      zIndex: listingTenants.length - i,
                                    }}
                                    title={tenant.name}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onSelectTenants(listingTenants);
                                    }}
                                  >
                                    <img
                                      src={tenant.image}
                                      alt={tenant.name}
                                      className="w-full h-full object-cover"
                                    />
                                  </div>
                                ))}
                                {remaining > 0 && (
                                  <span
                                    className="w-7 h-7 rounded-full bg-[#4E4F50] text-white text-[10px] font-bold flex items-center justify-center border-2 border-white shadow-sm cursor-pointer hover:bg-[#3a3b3c] transition-colors"
                                    style={{ marginLeft: "-6px", zIndex: 0 }}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onSelectTenants(listingTenants);
                                    }}
                                  >
                                    +{remaining}
                                  </span>
                                )}
                              </div>
                            );
                          })()}
                        </div>
                      </div>
                      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mt-8 md:mt-0 pt-4 border-t border-neutral-50 lg:border-none lg:pt-0">
                        <div className="flex items-baseline gap-1">
                          <span className="text-2xl md:text-[28px] font-black text-black">
                            ₱{listing.price.toLocaleString()}
                          </span>
                          <span className="text-sm md:text-base font-medium text-neutral-500">
                            /month
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center justify-end gap-3 w-full md:w-auto">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onEditListing(listing);
                            }}
                            className="flex-1 md:flex-none px-6 py-3 border-[1.5px] border-neutral-600 text-neutral-700 rounded-full font-bold bg-neutral-50 transition text-sm md:text-base whitespace-nowrap flex items-center justify-center gap-2"
                          >
                            <Edit2 size={16} className="text-neutral-600" />{" "}
                            Edit
                          </button>
                          <div
                            className="relative flex items-center"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              role="switch"
                              aria-checked={isListed}
                              aria-label="Toggle listing visibility"
                              onClick={() => handleToggleListing(listing.id)}
                              className={`relative w-11 h-6 rounded-full transition-colors duration-300 cursor-pointer ${isListed ? "bg-[#4CAF50]" : "bg-neutral-300"}`}
                            >
                              <div
                                className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow-sm transition-all duration-300 ${isListed ? "left-6" : "left-1"}`}
                              />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              },
            )}
            {myListings.length > 1 && (
              <div className="flex justify-center mb-8">
                <button
                  onClick={() => onToggleShowAllProperties()}
                  className="px-6 py-2.5 border-[1.5px] border-neutral-300 text-neutral-600 rounded-full font-bold bg-neutral-100 transition text-sm"
                >
                  {showAllProperties ? "Show Less" : "Show All"}
                </button>
              </div>
            )}
          </div>
        )
      ) : loadingProfileData ? (
        <ProfilePropertyCardSkeleton />
      ) : effectiveBookingListings.length === 0 ? (
        <div className="bg-white rounded-3xl md:rounded-4xl p-10 md:p-14 text-center border border-neutral-100 shadow-[0_0_2px_rgb(0,0,0,0.04),0_0_30px_rgb(0,0,0,0.05)] mb-16">
          <h3 className="text-xl font-bold text-neutral-900 mb-2">
            No living space yet
          </h3>
          <p className="text-neutral-500">
            Properties you book will appear here.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-6 mb-6">
          {(showAllProperties
            ? effectiveBookingListings
            : effectiveBookingListings.slice(0, 1)
          ).map((res) => {
            const resTenants = getTenantsForListing(res.id);
            return (
              <div
                key={res.id}
                className="bg-white rounded-3xl md:rounded-4xl p-3 md:p-4 flex flex-col lg:flex-row gap-4 md:gap-6 shadow-[0_0_2px_rgb(0,0,0,0.04),0_0_30px_rgb(0,0,0,0.05)] border border-neutral-100 mx-auto max-w-85 md:max-w-none w-full"
              >
                <div
                  className="w-full lg:w-95 aspect-4/3 lg:aspect-auto h-auto lg:h-65 relative overflow-hidden rounded-2xl md:rounded-3xl group cursor-zoom-in shrink-0"
                  onClick={() => handleOpenGallery(null, res.image)}
                >
                  {res.image ? (
                    <img
                      src={res.image}
                      alt={res.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-neutral-100 flex items-center justify-center text-neutral-400 text-sm font-medium">
                      No photo
                    </div>
                  )}
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors pointer-events-none" />
                </div>
                <div className="flex-1 flex flex-col justify-between py-1 px-1 md:py-2 md:px-2 md:pr-4">
                  <div>
                    <div className="flex flex-col sm:flex-row justify-between items-start gap-2 md:gap-4 mb-2">
                      <h3 className="text-lg md:text-2xl font-bold text-neutral-900 tracking-tight leading-tight">
                        {res.title}
                      </h3>
                      {res.date && (
                        <span className="bg-[#4E4F50] text-white text-[9px] md:text-xs font-bold px-2.5 py-1 md:px-3 md:py-1.5 rounded-full uppercase tracking-wider whitespace-nowrap self-start sm:self-auto">
                          {res.date}
                        </span>
                      )}
                    </div>
                    <p className="text-neutral-500 text-xs md:text-base mb-3 md:mb-4 flex items-center gap-1">
                      <MapPin size={16} className="shrink-0" /> {res.location}
                    </p>
                    <div className="flex flex-wrap items-center gap-4">
                      {res.rating > 0 && (
                        <div className="flex items-center gap-1 bg-white border border-neutral-100 px-3 py-1 rounded-full shadow-sm">
                          <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                          <span className="text-sm font-bold text-neutral-800">
                            {res.rating.toFixed(2)}
                          </span>
                          <span className="text-sm text-neutral-400">
                            ({res.reviewCount ?? res.reviews.length})
                          </span>
                        </div>
                      )}
                      <div className="flex gap-2">
                        {res.amenities.map((amenity) => (
                          <span
                            key={amenity}
                            className="px-4 py-1.5 border border-neutral-200 rounded-full text-xs font-bold text-neutral-700"
                          >
                            {amenity}
                          </span>
                        ))}
                      </div>
                    </div>
                    {resTenants.length > 0 && (
                      <div className="mt-4 pt-3 border-t border-neutral-100">
                        <div className="flex items-center gap-2 mb-2">
                          <Users size={16} className="text-neutral-600" />
                          <span className="text-xs font-bold text-neutral-800 uppercase tracking-wider">
                            Tenants
                          </span>
                        </div>
                        <div className="flex items-center">
                          {resTenants.slice(0, 4).map((t, i) => (
                            <div
                              key={t.id}
                              className="w-7 h-7 rounded-full bg-[#17294F]/10 flex items-center justify-center border-2 border-white shadow-sm cursor-pointer hover:ring-2 hover:ring-[#17294F] hover:ring-offset-1 transition-all overflow-hidden"
                              style={{
                                marginLeft: i > 0 ? "-6px" : "0",
                                zIndex: resTenants.length - i,
                              }}
                              title={t.name}
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelectTenants(resTenants);
                              }}
                            >
                              {t.image && (
                                <img
                                  src={t.image}
                                  alt={t.name}
                                  className="w-full h-full object-cover"
                                />
                              )}
                            </div>
                          ))}
                          {resTenants.length > 4 && (
                            <span
                              className="w-7 h-7 rounded-full bg-[#4E4F50] text-white text-[10px] font-bold flex items-center justify-center border-2 border-white shadow-sm cursor-pointer hover:bg-[#3a3b3c] transition-colors"
                              style={{ marginLeft: "-6px", zIndex: 0 }}
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelectTenants(resTenants);
                              }}
                            >
                              +{resTenants.length - 4}
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mt-8 md:mt-0 pt-4 border-t border-neutral-50 lg:border-none lg:pt-0">
                    <div className="flex items-baseline gap-1">
                      <span className="text-2xl md:text-[28px] font-black text-black">
                        ₱{res.price.toLocaleString()}
                      </span>
                      <span className="text-sm md:text-base font-medium text-neutral-500">
                        /month
                      </span>
                    </div>
                    {(() => {
                      const mine = resTenants.find((t) => t.bookingStatus);
                      if (!mine?.bookingStatus) return null;
                      const canCancel =
                        mine.bookingStatus === "pending" ||
                        mine.bookingStatus === "approved";
                      return (
                        <div className="flex items-center gap-3">
                          <span
                            className={`px-3 py-1.5 rounded-full text-xs font-bold capitalize ${
                              mine.bookingStatus === "active"
                                ? "bg-green-100 text-green-700"
                                : mine.bookingStatus === "pending"
                                  ? "bg-amber-100 text-amber-700"
                                  : mine.bookingStatus === "cancelled" ||
                                      mine.bookingStatus === "rejected"
                                    ? "bg-red-100 text-red-700"
                                    : "bg-neutral-100 text-neutral-600"
                            }`}
                          >
                            {mine.bookingStatus}
                          </span>
                          {canCancel && onCancelBooking && (
                            <button
                              type="button"
                              onClick={() => onCancelBooking(mine.id)}
                              className="px-4 py-2 border-[1.5px] border-red-300 text-red-600 rounded-full font-bold text-sm hover:bg-red-50 transition"
                            >
                              Cancel application
                            </button>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                </div>
              </div>
            );
          })}
          {effectiveBookingListings.length > 1 && (
            <div className="flex justify-center mb-8">
              <button
                onClick={() => onToggleShowAllProperties()}
                className="px-6 py-2.5 border-[1.5px] border-neutral-300 text-neutral-600 rounded-full font-bold bg-neutral-100 transition text-sm"
                type="button"
              >
                {showAllProperties ? "Show Less" : "Show All"}
              </button>
            </div>
          )}
        </div>
      )}
    </>
  );
}
