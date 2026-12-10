import { useState, useEffect } from "react";
import { getListing } from "../lib/api/listings";
import { Listing } from "../types";
import { MOCK_DATA_ENABLED, MOCK_LISTINGS } from "../lib/mockData";

export function useListing(id: string | undefined) {
  const [listing, setListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) {
      setListing(null);
      setLoading(false);
      return;
    }

    let cancelled = false;

    async function fetchListing() {
      setLoading(true);
      const { data } = await getListing(id!);
      if (!cancelled) {
        // Dev-only preview: mock ids (mock-listing-*) resolve locally.
        setListing(
          data ??
            (MOCK_DATA_ENABLED
              ? (MOCK_LISTINGS.find((l) => l.id === id) ?? null)
              : null),
        );
        setLoading(false);
      }
    }

    fetchListing();
    return () => {
      cancelled = true;
    };
  }, [id]);

  return { listing, loading };
}
