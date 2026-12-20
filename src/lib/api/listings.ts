// @context: Listings API — Supabase-backed (property_cards / properties)
// @purpose: Maps DB rows onto the UI Listing shape; no local fallback data.

import { Listing } from "../../types";
import type { Property, PropertyCard, PropertyType } from "../../types/db";
import { getSupabase, storageUrl } from "../supabaseClient";
import { isSafeSocialUrl } from "../../components/tenantSchemas";

const socialUrl = (url?: string | null) =>
  url && isSafeSocialUrl(url) ? url : undefined;

/** "…/property-images/<path>" public URL → "<path>"; anything else unchanged. */
export function toStoragePath(p: string): string {
  const marker = "/property-images/";
  const i = p.indexOf(marker);
  return i >= 0 ? p.slice(i + marker.length) : p;
}

/** Ordered, deduped storage paths to persist for a listing's gallery. */
export function galleryStoragePaths(
  gallery?: string[],
  image?: string,
): string[] {
  const all = gallery?.length ? gallery : image ? [image] : [];
  return [...new Set(all.filter(Boolean).map(toStoragePath))];
}

const CATEGORY_LABEL: Record<PropertyType, string> = {
  boarding_house: "Boarding House",
  apartment: "Apartment",
  dormitory: "Dormitory",
  house: "House",
  studio: "Studio",
};

function cardToListing(c: PropertyCard): Listing {
  const image = storageUrl(c.cover_image_path);
  return {
    id: c.id,
    title: c.title,
    location: [c.address, c.barangay, c.city, c.province]
      .filter(Boolean)
      .join(", "),
    description: "",
    price: c.min_monthly_price ?? 0,
    rating: Number(c.rating_avg ?? 0),
    image,
    gallery: image ? [image] : [],
    category: CATEGORY_LABEL[c.property_type] ?? c.property_type,
    date: `${c.available_room_count} available`,
    amenities: [],
    lat: c.lat ?? undefined,
    lng: c.lng ?? undefined,
    reviews: [],
    isActive: true,
    reviewCount: c.review_count ?? 0,
  };
}

function hostingDuration(createdAt: string | null | undefined): string {
  if (!createdAt) return "";
  const months = Math.max(
    0,
    Math.floor(
      (Date.now() - new Date(createdAt).getTime()) / (1000 * 60 * 60 * 24 * 30),
    ),
  );
  if (months < 1) return "";
  if (months < 12) return `${months} month${months === 1 ? "" : "s"}`;
  const years = Math.floor(months / 12);
  return `${years} year${years === 1 ? "" : "s"}`;
}

export async function getListings(params?: {
  category?: string;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
}) {
  try {
    let query = getSupabase()
      .from("property_cards")
      .select("*")
      .order("created_at", { ascending: false });
    if (params?.category && params.category !== "ALL") {
      const type = (Object.entries(CATEGORY_LABEL).find(
        ([, v]) => v === params.category,
      )?.[0] ?? params.category) as PropertyType;
      query = query.eq("property_type", type);
    }
    if (params?.minPrice)
      query = query.gte("min_monthly_price", params.minPrice);
    if (params?.maxPrice)
      query = query.lte("min_monthly_price", params.maxPrice);
    const { data, error } = await query;
    if (error) return { data: [] as Listing[], error: error.message };
    let listings = (data ?? []).map(cardToListing);
    if (params?.search) {
      const q = params.search.toLowerCase();
      listings = listings.filter(
        (l) =>
          l.title.toLowerCase().includes(q) ||
          l.location.toLowerCase().includes(q) ||
          l.description.toLowerCase().includes(q),
      );
    }
    return { data: listings, error: null };
  } catch (e) {
    return {
      data: [] as Listing[],
      error: e instanceof Error ? e.message : "Failed to load listings",
    };
  }
}

export async function getListing(id: string) {
  try {
    const sb = getSupabase();
    const [propRes, imagesRes, roomsRes, reviewsRes, amenitiesRes] =
      await Promise.all([
        sb.from("properties").select("*").eq("id", id).maybeSingle(),
        sb
          .from("property_images")
          .select("*")
          .eq("property_id", id)
          .order("sort_order"),
        sb.from("rooms").select("*").eq("property_id", id),
        sb
          .from("reviews")
          .select("*, profiles:reviewer_id(full_name, avatar_url)")
          .eq("property_id", id)
          .order("created_at", { ascending: false }),
        sb
          .from("property_amenities")
          .select("amenities:amenity_id(name)")
          .eq("property_id", id),
      ]);
    const amenityNames = (
      (amenitiesRes.data ?? []) as Array<{
        amenities?: { name: string } | null;
      }>
    )
      .map((r) => r.amenities?.name)
      .filter((n): n is string => Boolean(n));
    if (propRes.error) return { data: null, error: propRes.error.message };
    if (!propRes.data) return { data: null, error: null };
    const p = propRes.data;
    const gallery = (imagesRes.data ?? []).map((i) =>
      storageUrl(i.storage_path),
    );
    const minPrice = (roomsRes.data ?? []).reduce<number>(
      (m, r) => Math.min(m, r.monthly_price),
      Infinity,
    );
    const available = (roomsRes.data ?? []).filter(
      (r) => r.status === "available",
    ).length;
    const roomIds = (roomsRes.data ?? []).map((r) => r.id);
    const [ownerRes, bookingsRes] = await Promise.all([
      // public_profiles, not profiles: profiles RLS is own-or-admin only, so
      // it returns no owner row for visitors. The view exposes landlord
      // phone/socials (null for tenants).
      sb
        .from("public_profiles")
        .select(
          "full_name, avatar_url, phone, created_at, facebook_url, instagram_url, x_url, tiktok_url",
        )
        .eq("id", p.owner_id)
        .maybeSingle(),
      roomIds.length
        ? sb
            .from("bookings")
            .select(
              "id, tenant_id, move_in_date, status, profiles:tenant_id(full_name, avatar_url, phone)",
            )
            .in("room_id", roomIds)
        : Promise.resolve({ data: [] as never[] }),
    ]);
    const owner = ownerRes.data;
    const tenantBookings = (
      (bookingsRes.data ?? []) as Array<{
        id: string;
        tenant_id: string;
        move_in_date: string;
        status: string;
        profiles?: {
          full_name?: string;
          avatar_url?: string | null;
          phone?: string | null;
        } | null;
      }>
    ).filter((b) => b.status !== "rejected" && b.status !== "cancelled");
    const listing: Listing = {
      id: p.id,
      title: p.title,
      location: [p.address, p.barangay, p.city, p.province]
        .filter(Boolean)
        .join(", "),
      description: p.description,
      price: Number.isFinite(minPrice) ? minPrice : 0,
      rating: Number(p.rating_avg ?? 0),
      image: gallery[0] ?? "",
      gallery,
      category:
        CATEGORY_LABEL[p.property_type as PropertyType] ??
        (p.property_type as string),
      date: `${available} available`,
      amenities: amenityNames,
      rooms: (roomsRes.data ?? []).map((r) => ({
        id: r.id,
        name: r.name,
        price: Number(r.monthly_price),
        capacity: r.capacity ?? 1,
        occupiedCount: r.occupied_count ?? 0,
        status: r.status,
      })),
      isActive: p.status === "published",
      lat: p.lat ?? undefined,
      lng: p.lng ?? undefined,
      reviews: (reviewsRes.data ?? []).map((r) => ({
        id: r.id,
        userName:
          (r as unknown as { profiles?: { full_name?: string } | null })
            .profiles?.full_name ?? "Resident",
        userImage:
          (r as unknown as { profiles?: { avatar_url?: string | null } | null })
            .profiles?.avatar_url ?? "",
        date: r.created_at,
        comment: r.comment,
        rating: r.rating_overall,
        landlordReply: r.landlord_reply ?? undefined,
      })),
      ownerId: p.owner_id,
      reviewCount: p.review_count ?? reviewsRes.data?.length ?? 0,
      host: owner
        ? {
            name: owner.full_name ?? "Landlord",
            image: owner.avatar_url ?? "",
            reviews: p.review_count ?? reviewsRes.data?.length ?? 0,
            rating: Number(p.rating_avg ?? 0),
            hostingDuration: hostingDuration(owner.created_at),
            work: "",
            location: "",
            tenantCount: tenantBookings.length,
            phone: owner.phone ?? undefined,
            socials: {
              facebook: socialUrl(owner.facebook_url),
              instagram: socialUrl(owner.instagram_url),
              x: socialUrl(owner.x_url),
              tiktok: socialUrl(owner.tiktok_url),
            },
          }
        : undefined,
      tenants: tenantBookings.map((b) => ({
        id: b.id,
        name: b.profiles?.full_name ?? "Tenant",
        image: b.profiles?.avatar_url ?? "",
        email: "",
        phone: b.profiles?.phone ?? undefined,
        moveInDate: b.move_in_date,
        status:
          b.status === "cancelled"
            ? ("moved_out" as const)
            : b.status === "active"
              ? ("active" as const)
              : ("leaving" as const),
        paymentStatus: "pending" as const,
        propertyId: p.id,
      })),
    };
    return { data: listing, error: null };
  } catch (e) {
    return {
      data: null,
      error: e instanceof Error ? e.message : "Failed to load listing",
    };
  }
}

/**
 * Replaces a property's amenity links with the given names. The
 * amenities table is admin-write reference data, and both listing
 * forms offer only real rows, so names resolve to slugs here;
 * unknown names are skipped rather than failing the save.
 */
async function syncPropertyAmenities(
  sb: ReturnType<typeof getSupabase>,
  propertyId: string,
  names: string[],
): Promise<{ error: string | null }> {
  const cleaned = names.map((n) => n.trim()).filter(Boolean);
  const slugify = (n: string) =>
    n
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  const { error: deleteError } = await sb
    .from("property_amenities")
    .delete()
    .eq("property_id", propertyId);
  if (deleteError) return { error: deleteError.message };
  if (cleaned.length === 0) return { error: null };
  const { data: existing, error: lookupError } = await sb
    .from("amenities")
    .select("id, slug")
    .in("slug", cleaned.map(slugify));
  if (lookupError) return { error: lookupError.message };
  const bySlug = new Map((existing ?? []).map((a) => [a.slug, a.id]));
  const links = cleaned
    .map((n) => bySlug.get(slugify(n)))
    .filter((id): id is string => Boolean(id))
    .map((amenity_id) => ({ property_id: propertyId, amenity_id }));
  if (links.length > 0) {
    const { error: insertError } = await sb
      .from("property_amenities")
      .insert(links);
    if (insertError) return { error: insertError.message };
  }
  return { error: null };
}

export async function createListing(
  listing: Omit<Listing, "id" | "date" | "reviews">,
) {
  try {
    const sb = getSupabase();
    const { data: userData } = await sb.auth.getUser();
    if (!userData.user)
      return { data: null, error: "You must be signed in to create a listing" };
    const propertyType = (Object.entries(CATEGORY_LABEL).find(
      ([, v]) => v === listing.category,
    )?.[0] ?? "boarding_house") as PropertyType;
    const parts = listing.location
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const { data, error } = await sb
      .from("properties")
      .insert({
        owner_id: userData.user.id,
        title: listing.title,
        description: listing.description,
        property_type: propertyType,
        address: parts[0] ?? listing.location,
        barangay: parts[1] ?? "",
        city: parts[2] ?? "Iligan City",
        province: parts[3] ?? "",
        lat: listing.lat ?? null,
        lng: listing.lng ?? null,
        // Landlord-created listings go live immediately; the owner can
        // hide them again with the profile visibility toggle (archived).
        status: "published",
      })
      .select("*")
      .single();
    if (error || !data)
      return {
        data: null,
        error: error?.message ?? "Failed to create listing",
      };
    // Price lives on rooms in the schema — create one room carrying it.
    const { error: roomError } = await sb.from("rooms").insert({
      property_id: data.id,
      name: listing.title,
      room_type: "private",
      capacity: Math.max(1, Math.floor(listing.capacity ?? 1)),
      monthly_price: listing.price,
      deposit_amount: Math.max(0, listing.depositAmount ?? 0),
      advance_months: listing.advancePaymentMonths ?? 0,
      status: "available",
    });
    if (roomError) {
      await sb.from("properties").delete().eq("id", data.id);
      return { data: null, error: roomError.message };
    }
    const { error: amenitiesError } = await syncPropertyAmenities(
      sb,
      data.id,
      listing.amenities ?? [],
    );
    if (amenitiesError) {
      await sb.from("properties").delete().eq("id", data.id);
      return { data: null, error: amenitiesError };
    }
    const paths = galleryStoragePaths(listing.gallery, listing.image);
    if (paths.length) {
      const { error: imagesError } = await sb.from("property_images").insert(
        paths.map((storage_path, i) => ({
          property_id: data.id,
          storage_path,
          sort_order: i,
          is_cover: i === 0,
        })),
      );
      if (imagesError) {
        await sb.from("properties").delete().eq("id", data.id);
        return { data: null, error: imagesError.message };
      }
    }
    const full = await getListing(data.id);
    return {
      data: full.data ?? { ...listing, id: data.id, date: "", reviews: [] },
      error: null,
    };
  } catch (e) {
    return {
      data: null,
      error: e instanceof Error ? e.message : "Failed to create listing",
    };
  }
}

export async function updateListing(id: string, updates: Partial<Listing>) {
  try {
    const sb = getSupabase();
    const patch: Partial<Property> = {};
    if (updates.title !== undefined) patch.title = updates.title;
    if (updates.description !== undefined)
      patch.description = updates.description;
    if (updates.location !== undefined) patch.address = updates.location;
    if (updates.lat !== undefined) patch.lat = updates.lat;
    if (updates.lng !== undefined) patch.lng = updates.lng;
    if (updates.category !== undefined) {
      patch.property_type =
        (Object.entries(CATEGORY_LABEL).find(
          ([, v]) => v === updates.category,
        )?.[0] as PropertyType | undefined) ?? "boarding_house";
    }
    if (updates.isActive !== undefined)
      patch.status = updates.isActive ? "published" : "archived";
    const paths = galleryStoragePaths(updates.gallery, updates.image);
    if (
      Object.keys(patch).length === 0 &&
      paths.length === 0 &&
      updates.amenities === undefined &&
      updates.price === undefined
    ) {
      const existing = await getListing(id);
      return existing.data
        ? { data: existing.data, error: null }
        : { data: null, error: "Listing not found" };
    }
    if (Object.keys(patch).length > 0) {
      const { data, error } = await sb
        .from("properties")
        .update(patch)
        .eq("id", id)
        .select("*")
        .single();
      if (error || !data)
        return { data: null, error: error?.message ?? "Listing not found" };
    }
    if (updates.price !== undefined) {
      const { error: priceError } = await sb
        .from("rooms")
        .update({ monthly_price: updates.price })
        .eq("property_id", id);
      if (priceError) return { data: null, error: priceError.message };
    }
    if (updates.amenities !== undefined) {
      const { error: amenitiesError } = await syncPropertyAmenities(
        sb,
        id,
        updates.amenities,
      );
      if (amenitiesError) return { data: null, error: amenitiesError };
    }
    if (paths.length) {
      const { error: deleteError } = await sb
        .from("property_images")
        .delete()
        .eq("property_id", id);
      if (deleteError) return { data: null, error: deleteError.message };
      const { error: insertError } = await sb.from("property_images").insert(
        paths.map((storage_path, i) => ({
          property_id: id,
          storage_path,
          sort_order: i,
          is_cover: i === 0,
        })),
      );
      if (insertError) return { data: null, error: insertError.message };
    }
    const full = await getListing(id);
    return { data: full.data, error: null };
  } catch (e) {
    return {
      data: null,
      error: e instanceof Error ? e.message : "Failed to update listing",
    };
  }
}

/**
 * Every listing the owner has — including drafts/archived ones that
 * property_cards (published-only) hides. Used by landlord management
 * pages so hidden listings stay editable and re-publishable.
 */
export async function getOwnerListings(ownerId: string) {
  try {
    const sb = getSupabase();
    const { data: props, error } = await sb
      .from("properties")
      .select("id, status")
      .eq("owner_id", ownerId)
      .is("deleted_at", null)
      .order("created_at", { ascending: false });
    if (error) return { data: [] as Listing[], error: error.message };
    const statusById = new Map((props ?? []).map((p) => [p.id, p.status]));
    const details = await Promise.all(
      (props ?? []).map((p) => getListing(p.id)),
    );
    const listings = details
      .map((d, i) => {
        const base = d.data;
        if (!base) return null;
        return {
          ...base,
          isActive: statusById.get((props ?? [])[i].id) === "published",
        };
      })
      .filter((l): l is Listing & { isActive: boolean } => l !== null);
    return { data: listings, error: null };
  } catch (e) {
    return {
      data: [] as Listing[],
      error: e instanceof Error ? e.message : "Failed to load your listings",
    };
  }
}

export async function deleteListing(id: string) {
  try {
    const { error } = await getSupabase()
      .from("properties")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", id);
    return error
      ? { data: null, error: error.message }
      : { data: null, error: null };
  } catch (e) {
    return {
      data: null,
      error: e instanceof Error ? e.message : "Failed to delete listing",
    };
  }
}
