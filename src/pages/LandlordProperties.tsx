// @context: Landlord Properties page — full-page property management
// @purpose: Shows property statistics (status/occupancy) from Supabase rooms data for each listing
// @behavior: Occupancy is summed from rooms.capacity and rooms.occupied_count
// @behavior: Shows listing status badge (active/unlisted) and occupancy info
// @performance: useMemo ensures stats are computed only when listings change
// @dependencies: Listing type, lucide-react, useAuth, useNavigate

import React, { useMemo, useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Star, Plus, Pencil } from "lucide-react";
import { Listing } from "../types";
import { useAuth } from "../lib/AuthContext";
import { getSupabase } from "../lib/supabaseClient";
import { CreateListingModal } from "../components/CreateListingModal";
import { EditListingModal } from "../components/EditListingModal";
import { TableSkeleton } from "../components/skeleton/TableSkeleton";

export default function LandlordProperties() {
  const navigate = useNavigate();
  const { user, isLoading: authLoading } = useAuth();
  const [myListings, setMyListings] = useState<Listing[]>([]);
  const [loadingListings, setLoadingListings] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editListing, setEditListing] = useState<Listing | null>(null);

  useEffect(() => {
    document.title = "Properties | CITADEL";
  }, []);

  const [occupancy, setOccupancy] = useState<
    Record<string, { occupied: number; total: number }>
  >({});

  const fetchMyListings = useCallback(async () => {
    if (!user) return;
    setLoadingListings(true);
    try {
      const sb = getSupabase();
      const { data: myProps } = await sb
        .from("properties")
        .select("id")
        .eq("owner_id", user.id);
      const myIds = new Set((myProps ?? []).map((x: any) => x.id));
      const { getListings } = await import("../lib/api/listings");
      const { data } = await getListings();
      const mine = (data || []).filter((l) => myIds.has(l.id));
      setMyListings(mine);
      const { data: rooms } = await sb
        .from("rooms")
        .select("property_id, capacity, occupied_count")
        .in("property_id", [...myIds]);
      const occ: Record<string, { occupied: number; total: number }> = {};
      for (const r of rooms ?? []) {
        const cur = occ[r.property_id] ?? { occupied: 0, total: 0 };
        cur.occupied += r.occupied_count ?? 0;
        cur.total += r.capacity ?? 0;
        occ[r.property_id] = cur;
      }
      setOccupancy(occ);
    } catch {
      setMyListings([]);
    }
    setLoadingListings(false);
  }, [user]);

  useEffect(() => {
    if (user) {
      fetchMyListings();
    } else if (!authLoading) {
      setLoadingListings(false);
    }
  }, [user, authLoading, fetchMyListings]);

  const propertyStats = useMemo(
    () =>
      myListings.map((l) => ({
        status: l.isActive === false ? "unlisted" : "active",
        occupied: occupancy[l.id]?.occupied ?? 0,
        total: occupancy[l.id]?.total ?? 0,
      })),
    [myListings, occupancy],
  );

  return (
    <div className="h-dvh flex flex-col bg-[#F9F9F9]">
      <div className="bg-white border-b border-neutral-100 shrink-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center gap-4">
          <button
            onClick={() => navigate("/profile")}
            className="p-2 -m-1 min-h-11 min-w-11 flex items-center justify-center rounded-full hover:bg-neutral-100 transition-colors text-neutral-600 hover:text-neutral-900"
            aria-label="Back to profile"
          >
            <ArrowLeft size={20} />
          </button>
          <h1 className="text-xl font-bold text-neutral-900">Properties</h1>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex justify-end mb-4">
            <button
              onClick={() => setShowCreateModal(true)}
              className="flex items-center gap-2 bg-[#17294F] text-white px-5 py-2.5 rounded-xl font-bold hover:bg-[#1e3466] transition-colors text-sm"
            >
              <Plus size={18} />
              Add Listing
            </button>
          </div>
          {loadingListings ? (
            <TableSkeleton
              label="properties"
              headers={[
                "No.",
                "Property",
                "Location",
                "Category",
                "Price",
                "Rating",
                "Status",
                "Vacancy",
                "Edit",
              ]}
            />
          ) : (
            <div className="overflow-x-auto w-full">
              <table className="w-full text-left border-collapse border-spacing-y-2">
                <thead>
                  <tr className="border-b border-neutral-100 bg-neutral-50/50">
                    <th className="p-4 pl-6 w-12 text-neutral-500 font-bold text-sm">
                      No.
                    </th>
                    <th className="p-4 text-neutral-500 font-bold text-sm">
                      Property
                    </th>
                    <th className="p-4 text-neutral-500 font-bold text-sm">
                      Location
                    </th>
                    <th className="p-4 text-neutral-500 font-bold text-sm">
                      Category
                    </th>
                    <th className="p-4 text-neutral-500 font-bold text-sm">
                      Price
                    </th>
                    <th className="p-4 text-neutral-500 font-bold text-sm">
                      Rating
                    </th>
                    <th className="p-4 text-neutral-500 font-bold text-sm">
                      Status
                    </th>
                    <th className="p-4 text-neutral-500 font-bold text-sm">
                      Vacancy
                    </th>
                    <th className="p-4 text-neutral-500 font-bold text-sm">
                      Edit
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {myListings.length === 0 && (
                    <tr>
                      <td
                        colSpan={9}
                        className="p-8 text-center text-neutral-400 font-medium"
                      >
                        No properties yet. Use &ldquo;Add Listing&rdquo; to
                        create one.
                      </td>
                    </tr>
                  )}
                  {myListings.map((listing, index) => {
                    const { status, occupied, total } = propertyStats[index];

                    return (
                      <tr
                        key={listing.id}
                        className={`${index !== myListings.length - 1 ? "border-b border-neutral-50" : ""} bg-neutral-50/50 transition-colors`}
                      >
                        <td className="p-4 pl-6 text-neutral-500 font-medium">
                          {index + 1}
                        </td>
                        <td className="p-4 font-bold text-[#0A2B4E] whitespace-nowrap">
                          {listing.title}
                        </td>
                        <td className="p-4 text-neutral-500 font-medium whitespace-nowrap">
                          {listing.location}
                        </td>
                        <td className="p-4 text-neutral-500 font-medium whitespace-nowrap">
                          {listing.category}
                        </td>
                        <td className="p-4 font-medium text-neutral-600 whitespace-nowrap">
                          ₱{listing.price.toLocaleString()}
                        </td>
                        <td className="p-4 font-medium whitespace-nowrap">
                          <div className="flex items-center gap-1">
                            <Star
                              size={14}
                              className="text-yellow-500 fill-yellow-500"
                            />
                            <span className="text-sm font-bold text-neutral-700">
                              {listing.rating.toFixed(1)}
                            </span>
                          </div>
                        </td>
                        <td className="p-4 font-medium whitespace-nowrap">
                          <span
                            className={`px-2 py-1 rounded text-xs font-bold capitalize ${
                              status === "active"
                                ? "bg-green-100 text-green-700"
                                : "bg-red-100 text-red-700"
                            }`}
                          >
                            {status}
                          </span>
                        </td>
                        <td className="p-4 font-medium whitespace-nowrap">
                          <span
                            className={`px-2 py-1 rounded text-xs font-bold ${
                              occupied === total
                                ? "bg-red-100 text-red-700"
                                : "bg-green-100 text-green-700"
                            }`}
                          >
                            {occupied}/{total}
                          </span>
                        </td>
                        <td className="p-4 font-medium whitespace-nowrap">
                          <button
                            onClick={() => setEditListing(listing)}
                            className="p-2 text-neutral-400 hover:text-[#17294F] hover:bg-neutral-100 rounded-lg transition-colors"
                            title="Edit listing"
                          >
                            <Pencil size={16} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <CreateListingModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSuccess={fetchMyListings}
      />
      <EditListingModal
        isOpen={!!editListing}
        onClose={() => setEditListing(null)}
        onSuccess={fetchMyListings}
        listing={editListing!}
      />
    </div>
  );
}
