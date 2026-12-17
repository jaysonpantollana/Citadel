// @context: Shared TypeScript type definitions
// @purpose: Defines Listing, Category, Review, Roommate, and HostInfo interfaces used across the app
// @behavior: Pure type exports — no runtime code; includes amenity label/icon mapping
// @dependencies: None
//
// @typeflow: UI (string input) → Validation (none) → Hook params → API layer → Supabase → Component state → Render
// @typeflow: SearchDropdown string → useSearchHistory.storeSearch() → localStorage (JSON.stringify)
// @typeflow: URL param ":id" → useListing(id) → getListing(id) → Listing | null → ListingCard
// @typeflow: API response (JSON) → ApiResponse<Listing> → {data, error} → component listings state → ListingCard[]
//
// @error-codes: ERR_LISTING_NOT_FOUND — listing ID not found in Supabase (useListing returns null)
// @error-codes: ERR_API_GENERIC — any API call failure (returned as error string in ApiResponse)
// @error-codes: ERR_AUTH_CREDENTIALS — invalid auth credentials
// @error-codes: ERR_AUTH_DUPLICATE — email already registered
// @error-codes: ERR_MAP_MISSING_KEY — MAPTILER_API_KEY not set (MapTilerView console.warn)
// @error-codes: ERR_MEMORY_LEAK — object URLs not revoked
// @error-codes: ERR_UPDATE_NOT_FOUND — listing to update not found (listings.ts returns 'Listing not found')
// @error-codes: ERR_RENDER_PURITY — non-deterministic render output
//
// @migration-history: v0.0.0 — Initial scaffold (Staybnb → CITADEL rename, Supabase, React 19, Vite 6)

export interface Listing {
  id: string;
  title: string;
  location: string;
  description: string;
  price: number;
  rating: number;
  image: string;
  gallery: string[];
  category: string;
  date: string;
  amenities: string[];
  advancePaymentMonths?: number;
  lat?: number;
  lng?: number;
  preContractualDoc?: string;
  reviews: Review[];
  host?: HostInfo;
  tenants?: TenantInfo[];
  isActive?: boolean;
  ownerId?: string;
  reviewCount?: number;
  /** Rooms of the listing (booking picker + vacancy). */
  rooms?: ListingRoom[];
  /** Create-listing only: beds in the single room created with the listing. */
  capacity?: number;
  /** Create-listing only: deposit charged on the room. */
  depositAmount?: number;
}

export interface ListingRoom {
  id: string;
  name: string;
  price: number;
  capacity: number;
  occupiedCount: number;
  status: string;
}

export interface Review {
  id: string;
  userName: string;
  userImage: string;
  date: string;
  comment: string;
  rating: number;
  landlordReply?: string;
}

export interface LandlordSocials {
  facebook?: string;
  instagram?: string;
  x?: string;
  tiktok?: string;
}

export interface HostInfo {
  name: string;
  image: string;
  reviews: number;
  rating: number;
  hostingDuration: string;
  work: string;
  location: string;
  tenantCount?: number;
  phone?: string;
  socials?: LandlordSocials;
}

export interface TenantInfo {
  id: string;
  name: string;
  image: string;
  email: string;
  phone?: string;
  moveInDate: string;
  status: "active" | "leaving" | "moved_out";
  paymentStatus: "paid" | "pending" | "overdue";
  propertyId?: string;
  /** Raw bookings.status (pending/approved/active/...) when known. */
  bookingStatus?: string;
}

// @context: Listing category
// @purpose: Browsing taxonomy for filtering listings by type (Boarding House, Solo Room, etc.)
// @behavior: "ALL" label is special-cased in Categories.tsx filtering logic
// @known-issues: "ALL" label is special-cased in filtering logic
export interface Category {
  label: string;
  icon: string;
  emoji: string;
}

// @context: Roommate seeker profile
// @purpose: Profiles for the roommate matching feature; used by RoommateCard, RoommateModal, and roommate search
// @dependencies: lib/api/roommates.ts (public_profiles, role=tenant)
// @known-issues: No compatibility score algorithm implemented; matching is manual/exact-filter only
export interface Roommate {
  id: string;
  name: string;
  age: number;
  gender: "Male" | "Female" | "Other";
  university: string;
  location: string;
  bio: string;
  image: string;
  tags: string[];
  budgetRange: string;
  preferredPlace: string;
  phone?: string;
  email?: string;
  hidePhone?: boolean;
  hideEmail?: boolean;
  hideSocialLinks?: boolean;
}

export interface FilterState {
  minPrice: number;
  maxPrice: number;
  minRating: number;
  sortBy: "relevance" | "price-low" | "price-high" | "rating";
}
