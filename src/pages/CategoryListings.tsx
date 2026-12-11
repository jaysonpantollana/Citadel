// @context: Category listings page — filtered listing grid
// @purpose: Displays listings filtered by category (recommended, top-listing, near-msu-iit, or exact match)
// @behavior: useMemo filters by categoryId param; loading skeleton while data loads; empty state fallback
// @consistency: Uses the shared PageHeader (same sticky glass bar + back pill as
//   every other page), the grouped page background and canonical listing grid
//   used on Home, and the same empty-state card pattern as Home's no-results.
// @dependencies: useListings, ListingCard, ListingCardSkeleton, Footer, react-router-dom

import { useParams, useNavigate } from "react-router-dom";
import { useListings } from "../hooks/useListings";
import ListingCard from "../components/ListingCard";
import ListingCardSkeleton from "../components/ListingCardSkeleton";
import Footer from "../components/Footer";
import PageHeader from "../components/ui/PageHeader";
import { Search } from "lucide-react";
import { SkeletonBox } from "../components/skeleton/SkeletonPrimitives";
import { useMemo, useEffect } from "react";

const GRID_CLASS =
  "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6";

export default function CategoryListings() {
  const { categoryId } = useParams<{ categoryId: string }>();
  const navigate = useNavigate();
  const { listings: LISTINGS, loading } = useListings();

  useEffect(() => {
    document.title = `${categoryId ? categoryId.charAt(0).toUpperCase() + categoryId.slice(1).replace("-", " ") : "Category"} | CITADEL`;
  }, [categoryId]);

  const filteredListings = useMemo(() => {
    if (!categoryId || !LISTINGS) return [];

    if (categoryId === "recommended") {
      return LISTINGS.slice(0, 21);
    }
    if (categoryId === "top-listing") {
      return LISTINGS.slice(7, 28);
    }
    if (categoryId === "near-msu-iit") {
      return LISTINGS.filter((l) => l.category === "Near MSU-IIT");
    }

    // Default: filter by exact category label if it matches
    return LISTINGS.filter(
      (l) => l.category.toLowerCase().replace(/\s+/g, "-") === categoryId,
    );
  }, [categoryId, LISTINGS]);

  const title = useMemo(() => {
    if (categoryId === "recommended") return "Recommended";
    if (categoryId === "top-listing") return "Top Listings";
    if (categoryId === "near-msu-iit") return "Near MSU-IIT";

    // Convert kebab-case back to Title Case if possible, or just the category name
    const listing = LISTINGS?.find(
      (l) => l.category.toLowerCase().replace(/\s+/g, "-") === categoryId,
    );
    return listing ? listing.category : "Listings";
  }, [categoryId, LISTINGS]);

  return (
    <div className="min-h-dvh bg-grouped">
      <PageHeader
        title={
          loading ? (
            <>
              <span className="sr-only">{title}</span>
              <SkeletonBox className="h-7 w-48 rounded-md animate-pulse" />
            </>
          ) : (
            title
          )
        }
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-16">
        {loading ? (
          <div
            role="status"
            aria-busy="true"
            aria-label="Loading listings"
            className={GRID_CLASS}
          >
            {Array.from({ length: 12 }).map((_, i) => (
              <ListingCardSkeleton key={`skeleton-${i}`} />
            ))}
          </div>
        ) : filteredListings.length > 0 ? (
          <div className={GRID_CLASS}>
            {filteredListings.map((listing) => (
              <ListingCard
                key={listing.id}
                listing={listing}
                onClick={() => {
                  navigate(`/listing/${listing.id}`);
                }}
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-16 px-6 text-center bg-white rounded-card shadow-card ring-1 ring-black/6 max-w-4xl mx-auto w-full mt-8 mb-8">
            <div className="bg-[#17294F]/10 p-6 rounded-full mb-4">
              <Search size={32} className="text-[#17294F]" />
            </div>
            <h2 className="text-xl sm:text-2xl leading-tight tracking-[-0.02em] text-balance font-bold font-display text-label mb-2">
              No listings found
            </h2>
            <p className="text-label-2 mb-6 text-base leading-relaxed text-balance max-w-md">
              Check back later for new arrivals.
            </p>
            <button
              onClick={() => navigate("/")}
              className="px-6 min-h-11 py-3 bg-[#17294F] hover:bg-[#1e3466] active:scale-[0.97] transition-[background-color,transform] text-white rounded-full text-[15px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#17294F] focus-visible:ring-offset-2"
            >
              Back to home
            </button>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
