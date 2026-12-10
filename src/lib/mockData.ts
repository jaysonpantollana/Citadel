// @context: Dev-only mock dataset for UI/UX review
// @purpose: Fill every screen with realistic data so empty states don't hide features
// @behavior: Enabled only in dev (`import.meta.env.DEV`) when ?mock=1 / ?mock=profile
//   is present (in search OR hash — app uses HashRouter); persisted to localStorage
//   so client-side navigation keeps it; ?mock=0 turns it off. Never enabled in prod.
// @dependencies: types (Listing, TenantInfo)

import type { Listing, TenantInfo } from "../types";

export const MOCK_FLAG_KEY = "citadel_mock_data";

function mockParamFromQ(qs: string): boolean | null {
  const v = new URLSearchParams(qs.startsWith("?") ? qs.slice(1) : qs).get(
    "mock",
  );
  if (v === null) return null;
  if (v === "0" || v === "off" || v === "false") return false;
  return true; // "1", "profile", or any other non-empty value
}

/** Pure resolver (unit-tested): explicit param wins, else stored flag. */
export function resolveMockFlag(
  search: string,
  hash: string,
  stored: string | null,
): boolean {
  const fromSearch = mockParamFromQ(search);
  if (fromSearch !== null) return fromSearch;
  const hashQuery = hash.includes("?") ? hash.slice(hash.indexOf("?")) : "";
  const fromHash = mockParamFromQ(hashQuery);
  if (fromHash !== null) return fromHash;
  return stored === "1";
}

function computeEnabled(): boolean {
  if (!import.meta.env.DEV) return false;
  let stored: string | null = null;
  try {
    stored = localStorage.getItem(MOCK_FLAG_KEY);
  } catch {
    /* storage unavailable — param-only */
  }
  const enabled = resolveMockFlag(
    window.location.search,
    window.location.hash,
    stored,
  );
  try {
    if (enabled) localStorage.setItem(MOCK_FLAG_KEY, "1");
    else localStorage.removeItem(MOCK_FLAG_KEY);
  } catch {
    /* ignore */
  }
  return enabled;
}

/** True in dev when mock mode was requested (?mock=1) or previously persisted. */
export const MOCK_DATA_ENABLED: boolean =
  typeof window !== "undefined" ? computeEnabled() : false;

export function disableMockData(): void {
  try {
    localStorage.removeItem(MOCK_FLAG_KEY);
  } catch {
    /* ignore */
  }
  window.location.reload();
}

export const MOCK_PROFILE = {
  name: "Micheal B. Jordan",
  details: "BS Computer Science · Junior",
  location: "Tibanga, Iligan City",
  occupation: "student",
  bio: "Graduate student at MSU-IIT looking for a quiet, friendly place near campus. I keep a tidy room, enjoy cooking on weekends, and value a calm, study-friendly home. Weekdays I'm usually out by 7 AM and back by 6 PM.",
  // Mixed lengths on purpose: exercises tag wrap on the profile card.
  tags: [
    "Introvert",
    "Night owl",
    "Non-smoker",
    "Pet-friendly",
    "Studious",
    "Early riser on weekdays",
  ],
};

const review = (
  id: string,
  userName: string,
  rating: number,
  comment: string,
) => ({
  id,
  userName,
  userImage: "",
  date: "2026-09-18",
  comment,
  rating,
});

export const MOCK_LISTINGS: Listing[] = [
  {
    id: "mock-listing-1",
    title: "Sunny Solo Room near MSU-IIT Gate",
    location: "Tibanga, Iligan City",
    description:
      "Quiet solo room a 3-minute walk from the MSU-IIT gate. Own CR, study desk, and fast Wi-Fi. Ideal for students who want focus and convenience in one place.",
    price: 4500,
    rating: 4.8,
    image: "/bg_1.webp",
    gallery: ["/bg_1.webp", "/bg_2.webp", "/bg_3.webp"],
    category: "Room 4 rent",
    date: "Available now",
    amenities: [
      "Free Wi-Fi",
      "Own CR",
      "Study area",
      "Aircon",
      "Laundry area",
      "CCTV",
    ],
    lat: 8.2285,
    lng: 124.2452,
    reviews: [
      review(
        "mock-r1",
        "Ana Marie D.",
        5,
        "Very clean and the owner responds fast. Walking distance to campus — perfect.",
      ),
      review(
        "mock-r2",
        "Joshua R.",
        4.5,
        "Quiet neighborhood, water pressure is great. Wi-Fi dips during peak hours but usable.",
      ),
    ],
    host: {
      name: "Ramon Villanueva",
      image: "/bg_2.webp",
      reviews: 23,
      rating: 4.8,
      hostingDuration: "3 years",
      work: "Boarding house owner",
      location: "Tibanga, Iligan City",
      tenantCount: 12,
      phone: "0917 000 0000",
    },
    reviewCount: 2,
  },
  {
    id: "mock-listing-2",
    title: "Spacious Apartment with Balcony",
    location: "Pala-o, Iligan City",
    description:
      "Two-bedroom apartment with balcony overlooking the city. Sub-metered utilities, gated compound, and parking for one motorcycle.",
    price: 9500,
    rating: 4.6,
    image: "/bg_2.webp",
    gallery: ["/bg_2.webp", "/bg_3.webp"],
    category: "Apartment",
    date: "Available Dec 15",
    amenities: ["Balcony", "Gated", "Parking", "Aircon", "Kitchen"],
    lat: 8.2341,
    lng: 124.2567,
    reviews: [
      review(
        "mock-r3",
        "Kristine S.",
        4.5,
        "Spacious and breezy. Neighbors are friendly.",
      ),
    ],
    reviewCount: 1,
  },
  {
    id: "mock-listing-3",
    title: "Bed Spacer for Female Students",
    location: "Hinaplanon, Iligan City",
    description:
      "Safe, all-female bed spacer with curfew-friendly streets and a shared study hall. Includes water and electricity in the rent.",
    price: 1800,
    rating: 4.9,
    image: "/bg_3.webp",
    gallery: ["/bg_3.webp", "/bg_1.webp"],
    category: "Bed Spacer",
    date: "Available now",
    amenities: [
      "All females",
      "Free water",
      "Free electricity",
      "Study area",
      "Near MSU-IIT",
    ],
    lat: 8.2219,
    lng: 124.2388,
    reviews: [
      review(
        "mock-r4",
        "Bea L.",
        5,
        "Felt safe from day one. Ate owner is very approachable.",
      ),
    ],
    reviewCount: 1,
  },
  {
    id: "mock-listing-4",
    title: "Budget Boarding House — Room 4 Rent",
    location: "Santiago, Iligan City",
    description:
      "Simple, budget-friendly rooms near jeepney routes. Common kitchen and laundry areas, no curfew for working students.",
    price: 2500,
    rating: 4.2,
    image: "/bg_1.webp",
    gallery: ["/bg_1.webp"],
    category: "Boarding House",
    date: "Available Jan 1",
    amenities: ["No curfew", "Common kitchen", "Laundry area"],
    lat: 8.2412,
    lng: 124.2661,
    reviews: [
      review(
        "mock-r5",
        "Mark T.",
        4,
        "You get what you pay for — clean enough and very affordable.",
      ),
    ],
    reviewCount: 1,
  },
];

export const MOCK_TENANTS: TenantInfo[] = [
  ["mock-tenant-1", "Ana Marie D.", "active", "paid"],
  ["mock-tenant-2", "Joshua R.", "active", "paid"],
  ["mock-tenant-3", "Kristine S.", "active", "pending"],
  ["mock-tenant-4", "Bea L.", "leaving", "overdue"],
  ["mock-tenant-5", "Mark T.", "moved_out", "paid"],
  ["mock-tenant-6", "Rhea P.", "active", "pending"],
].map(([id, name, status, paymentStatus], i) => ({
  id: id as string,
  name: name as string,
  image: `/bg_${(i % 3) + 1}.webp`,
  email: "",
  phone: "0917 000 0000",
  moveInDate: "2026-08-01",
  status: status as TenantInfo["status"],
  paymentStatus: paymentStatus as TenantInfo["paymentStatus"],
  propertyId: MOCK_LISTINGS[0].id,
}));

export const MOCK_SAVED_LANDLORDS = [
  {
    id: "mock-landlord-1",
    name: "Ramon Villanueva",
    image: "/bg_2.webp",
    listings: 4,
    rating: 4.8,
  },
  {
    id: "mock-landlord-2",
    name: "Maria Clara Santos",
    image: "/bg_3.webp",
    listings: 2,
    rating: 4.9,
  },
  {
    id: "mock-landlord-3",
    name: "Jose Rizal Reyes",
    image: "/bg_1.webp",
    listings: 7,
    rating: 4.5,
  },
];

/** Client-side mirror of getListings params, for the mock fallback only. */
export function filterMockListings(params?: {
  category?: string;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
}): Listing[] {
  if (!params) return MOCK_LISTINGS;
  const q = params.search?.trim().toLowerCase();
  return MOCK_LISTINGS.filter((l) => {
    if (
      params.category &&
      params.category !== "ALL" &&
      l.category !== params.category
    )
      return false;
    if (params.minPrice != null && l.price < params.minPrice) return false;
    if (params.maxPrice != null && l.price > params.maxPrice) return false;
    if (
      q &&
      !`${l.title} ${l.location} ${l.description}`.toLowerCase().includes(q)
    )
      return false;
    return true;
  });
}
