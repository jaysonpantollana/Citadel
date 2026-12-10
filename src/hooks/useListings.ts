// @context: Listing collection hook — fetches listings with optional filter params
// @purpose: Returns { listings, loading, error } from getListings API; re-fetches on param change
// @behavior: Uses JSON.stringify(params) as stable dependency key; cancellation flag to prevent stale updates
// @dependencies: getListings (api/listings), Listing type

import { useState, useEffect } from "react";
import { getListings } from "../lib/api/listings";
import { Listing } from "../types";
import { MOCK_DATA_ENABLED, filterMockListings } from "../lib/mockData";

export function useListings(params?: {
  category?: string;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
}) {
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const paramsKey = JSON.stringify(params);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    getListings(params).then(({ data, error: err }) => {
      if (cancelled) return;
      // Dev-only UI preview (?mock=1): fill empty/error results with mock data.
      if (MOCK_DATA_ENABLED && (err || data.length === 0)) {
        setListings(filterMockListings(params));
      } else if (err) {
        setError(err);
      } else {
        setListings(data);
      }
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paramsKey]);

  return { listings, loading, error };
}
