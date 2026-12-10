// @context: Manage listings page — landlord's property dashboard
// @purpose: Shows user's listings with stats (rating, inquiries, tenants, revenue) and edit action
// @behavior: Filters Supabase listings by current user; opens EditListingModal for editing; tab/page navigation
// @dependencies: Navbar, Footer, useAuth, EditListingModal, Listing type, react-router-dom

import React, { useEffect, useState } from 'react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { useAuth } from '../lib/AuthContext';
import { Star, MapPin, Edit, Users } from 'lucide-react';
import { EditListingModal } from '../components/EditListingModal';
import { useNavigate } from 'react-router-dom';
import { Listing } from '../types';
import { getSupabase } from '../lib/supabaseClient';

export default function ManageListings() {
  const { user, isLoading: authLoading } = useAuth();
  const [listings, setListings] = useState<Listing[]>([]);

  useEffect(() => {
    document.title = "Manage Listings | CITADEL";
  }, []);
  const [loading, setLoading] = useState(true);
  const [editingListing, setEditingListing] = useState<Listing | null>(null);
  const navigate = useNavigate();

  const fetchMyListings = async () => {
    setLoading(true);
    try {
      const sb = getSupabase();
      const { data: myProps } = await sb.from('properties').select('id').eq('owner_id', user!.id);
      const myIds = new Set((myProps ?? []).map((x: any) => x.id));
      const { getListings } = await import('../lib/api/listings');
      const { data } = await getListings();
      setListings((data || []).filter((l) => myIds.has(l.id)));
    } catch { setListings([]); }
    setLoading(false);
  };

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/');
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (user) {
      fetchMyListings();
    }
  }, [user]);

  if (authLoading || loading) {
    return (
      <div className="min-h-dvh flex flex-col bg-[#F9F9F9]">
        <Navbar />
        <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-12 animate-pulse">
          <div className="h-10 bg-neutral-200 rounded w-64 mb-8"></div>
          <div className="flex flex-col gap-6">
            {[1, 2, 3].map(i => (
              <div key={i} className="bg-white rounded-3xl p-4 sm:p-6 shadow-sm border border-neutral-100 flex flex-col sm:flex-row gap-6">
                <div className="w-full sm:w-1/3 md:w-1/4 aspect-[4/3] rounded-2xl bg-neutral-200 shrink-0"></div>
                <div className="flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-4 mb-2">
                      <div className="h-8 bg-neutral-200 rounded w-1/2"></div>
                      <div className="h-6 bg-neutral-200 rounded-full w-24 shrink-0"></div>
                    </div>
                    <div className="h-5 bg-neutral-200 rounded w-1/3 mb-4"></div>
                    <div className="flex flex-wrap gap-2 mb-4">
                      <div className="h-6 bg-neutral-200 rounded-full w-16"></div>
                      <div className="h-6 bg-neutral-200 rounded-full w-20"></div>
                      <div className="h-6 bg-neutral-200 rounded-full w-24"></div>
                    </div>
                  </div>
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mt-4 pt-4 border-t border-neutral-100">
                    <div className="h-8 bg-neutral-200 rounded w-32"></div>
                    <div className="flex items-center gap-3 w-full sm:w-auto">
                      <div className="h-10 bg-neutral-200 rounded-full w-24"></div>
                      <div className="h-10 bg-neutral-200 rounded-full w-24"></div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-dvh flex flex-col bg-[#F9F9F9]">
      <Navbar />
      
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-12">
        <h1 className="text-3xl font-bold text-neutral-800 mb-8">Manage Listings</h1>
        
        {listings.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center border border-neutral-200">
            <h2 className="text-xl font-bold text-neutral-800 mb-2">No listings found</h2>
            <p className="text-neutral-500 mb-6">You haven't created any listings yet.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            {listings.map(listing => (
              <div key={listing.id} className="bg-white rounded-3xl p-4 sm:p-6 shadow-sm border border-neutral-100 flex flex-col sm:flex-row gap-6">
                <div className="w-full sm:w-1/3 md:w-1/4 aspect-[4/3] rounded-2xl overflow-hidden shrink-0">
                   {listing.image ? (
                     <img src={listing.image} loading="lazy" decoding="async" alt={listing.title} className="w-full h-full object-cover" />
                   ) : (
                     <div className="w-full h-full bg-neutral-100 flex items-center justify-center text-neutral-400 text-sm font-medium">No photo</div>
                   )}
                </div>
                
                <div className="flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-4 mb-2">
                      <h2 className="text-2xl font-bold text-neutral-800 line-clamp-1">{listing.title}</h2>
                      <span className="bg-neutral-800 text-white px-3 py-1 text-xs font-bold rounded-full uppercase tracking-wider shrink-0">
                        Active Listing
                      </span>
                    </div>
                    
                    <p className="text-neutral-500 mb-4 flex items-center gap-1">
                      <MapPin size={16} />
                      {listing.location}
                    </p>
                    
                    <div className="flex flex-wrap gap-2 mb-4">
                      {listing.rating > 0 && (
                        <div className="flex items-center gap-1 font-bold text-sm bg-neutral-100 px-3 py-1 rounded-full">
                          <Star size={14} className="fill-[#FFB340] text-[#FFB340]" />
                          {listing.rating.toFixed(2)}
                        </div>
                      )}
                      
                      {listing.amenities?.slice(0, 3).map((amenity: string, idx: number) => (
                        <span key={idx} className="bg-neutral-50 border border-neutral-200 text-neutral-600 px-3 py-1 text-sm rounded-full">
                          {amenity}
                        </span>
                      ))}
                    </div>
                  </div>
                  
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mt-4 pt-4 border-t border-neutral-100">
                    <div className="text-2xl font-bold text-[#17294F]">
                      ₱{listing.price.toLocaleString()} <span className="text-sm font-normal text-neutral-500">/month</span>
                    </div>
                    <div className="flex gap-3 w-full sm:w-auto">
                      <button 
                        onClick={() => setEditingListing(listing)}
                        className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-2.5 rounded-full border border-neutral-300 text-neutral-800 font-bold bg-neutral-50 transition"
                      >
                        <Edit size={18} />
                        Edit Listing
                      </button>
                      <button className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-[#4CB051] text-white font-bold hover:bg-[#3f9443] transition">
                        <Users size={18} />
                        Manage Tenants
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <Footer />

      {editingListing && (
        <EditListingModal 
          isOpen={true} 
          listing={editingListing}
          onClose={() => setEditingListing(null)}
          onSuccess={() => {
            fetchMyListings(); // Refetch after edit
            setEditingListing(null);
          }}
        />
      )}
    </div>
  );
}
