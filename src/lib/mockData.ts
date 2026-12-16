// Dev-only mock data for UI review. On: ?mock=1 in location.search
// (BrowserRouter), persisted in localStorage so navigation keeps it.
// Legacy HashRouter links carried the flag inside the hash (#/path?mock=1);
// parse() still checks the hash as a fallback so old links keep working —
// it only reads `mock`, never touches auth fragments (#access_token=…,
// #error=…) that may also live in the hash. Off: ?mock=0 or the badge in App.
// Never enabled in production (import.meta.env.DEV gate below).
import type { Listing, TenantInfo } from "../types";

export const MOCK_FLAG_KEY = "citadel_mock_data";

const parse = (s: string): boolean | null => {
  const q = s.includes("?") ? s.slice(s.indexOf("?")) : s;
  const v = new URLSearchParams(q.replace(/^[?#]/, "")).get("mock");
  return v === null ? null : v !== "0" && v !== "off" && v !== "false";
};

/**
 * Pure resolver (unit-tested): location.search param wins, then legacy
 * hash param (#…?mock=…), else stored flag.
 */
export function resolveMockFlag(
  search: string,
  hash: string,
  stored: string | null,
): boolean {
  return parse(search) ?? parse(hash) ?? stored === "1";
}

function compute(): boolean {
  if (!import.meta.env.DEV) return false;
  let stored: string | null = null;
  try {
    stored = localStorage.getItem(MOCK_FLAG_KEY);
  } catch {
    /* param-only */
  }
  // Canonical source is location.search; location.hash is legacy-only.
  const on = resolveMockFlag(
    window.location.search,
    window.location.hash,
    stored,
  );
  try {
    if (on) localStorage.setItem(MOCK_FLAG_KEY, "1");
    else localStorage.removeItem(MOCK_FLAG_KEY);
  } catch {
    /* ignore */
  }
  return on;
}

export const MOCK_DATA_ENABLED = typeof window !== "undefined" && compute();

export const MOCK_PROFILE = {
  name: "Micheal B. Jordan",
  details: "BS Computer Science · Junior",
  location: "Tibanga, Iligan City, Lanao del Norte",
  occupation: "student",
  bio: "Graduate student at MSU-IIT looking for a quiet, friendly place near campus. I keep a tidy room, enjoy cooking on weekends, and value a calm, study-friendly home.",
  tags: ["Introvert", "Night owl", "Non-smoker", "Pet-friendly", "Studious"],
};

const HOST = {
  name: "Ramon Villanueva",
  image: "/bg_2.webp",
  reviews: 23,
  rating: 4.8,
  hostingDuration: "3 years",
  work: "Boarding house owner",
  location: "Tibanga, Iligan City, Lanao del Norte",
};

/** Factory so each mock listing is one line; defaults fill the required fields. */
const L = (
  p: Partial<Listing> & Pick<Listing, "id" | "title" | "category" | "price">,
): Listing => ({
  location: "Tibanga, Iligan City, Lanao del Norte",
  description:
    "Quiet place near MSU-IIT with fast Wi-Fi, own CR, and a study desk. Mock listing for UI review.",
  rating: 4.8,
  image: "/bg_1.webp",
  gallery: ["/bg_1.webp", "/bg_2.webp", "/bg_3.webp"],
  date: "Available now",
  amenities: ["Free Wi-Fi", "Own CR", "Study area", "Aircon"],
  lat: 8.2285,
  lng: 124.2452,
  reviews: [
    {
      id: "mock-r1",
      userName: "Ana Marie D.",
      userImage: "",
      date: "2026-09-18",
      comment: "Very clean, owner responds fast, walking distance to campus.",
      rating: 5,
    },
  ],
  host: HOST,
  ...p,
});

export const MOCK_LISTINGS: Listing[] = [
  L({
    id: "mock-listing-1",
    title: "Sunny Solo Room near MSU-IIT Gate",
    category: "Room 4 rent",
    price: 4500,
  }),
  L({
    id: "mock-listing-2",
    title: "Spacious Apartment with Balcony",
    category: "Apartment",
    price: 9500,
    image: "/bg_2.webp",
    location: "Palao, Iligan City, Lanao del Norte",
    lat: 8.2341,
    lng: 124.2567,
  }),
  L({
    id: "mock-listing-3",
    title: "Bed Spacer for Female Students",
    category: "Bed Spacer",
    price: 1800,
    image: "/bg_3.webp",
    location: "Hinaplanon, Iligan City, Lanao del Norte",
    lat: 8.2219,
    lng: 124.2388,
    amenities: ["All females", "Free water", "Free electricity", "Study area"],
  }),
];

export const MOCK_TENANTS: TenantInfo[] = [
  "Ana Marie D.",
  "Joshua R.",
  "Kristine S.",
  "Bea L.",
  "Mark T.",
].map((name, i) => ({
  id: `mock-tenant-${i}`,
  name,
  image: "/bg_1.webp",
  email: "",
  moveInDate: "2026-08-01",
  status: "active",
  paymentStatus: "paid",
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
];

/** Category + search only — enough for the mock fallback in useListings. */
export function filterMockListings(params?: {
  category?: string;
  search?: string;
}): Listing[] {
  if (!params) return MOCK_LISTINGS;
  const q = params.search?.trim().toLowerCase();
  return MOCK_LISTINGS.filter(
    (l) =>
      (!params.category ||
        params.category === "ALL" ||
        l.category === params.category) &&
      (!q || `${l.title} ${l.location}`.toLowerCase().includes(q)),
  );
}
