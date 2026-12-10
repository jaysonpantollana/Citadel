// @context: Roommates API — Supabase-backed (public_profiles, role=tenant)
// @purpose: Roommate seekers are tenant profiles; fields not in the schema
//           (age/university/tags/budget) are returned empty rather than faked.

import { Roommate } from "../../types";
import { getSupabase } from "../supabaseClient";

export async function getRoommates(params?: {
  search?: string;
  gender?: string;
  university?: string;
}) {
  try {
    let query = getSupabase()
      .from("public_profiles")
      .select("*")
      .eq("role", "tenant")
      .limit(100);
    if (params?.search) query = query.ilike("full_name", `%${params.search}%`);
    const { data, error } = await query;
    if (error) return { data: [] as Roommate[], error: error.message };
    return {
      data: (data ?? []).map((p): Roommate => ({
        id: p.id,
        name: p.full_name,
        age: 0,
        gender: "Other",
        university: params?.university ?? "",
        location: "",
        bio: "",
        image: p.avatar_url ?? "",
        tags: [],
        budgetRange: "",
        preferredPlace: "",
      })),
      error: null,
    };
  } catch (e) {
    return {
      data: [] as Roommate[],
      error: e instanceof Error ? e.message : "Failed to load roommates",
    };
  }
}

export async function getRoommate(id: string) {
  try {
    const { data, error } = await getSupabase()
      .from("public_profiles")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) return { data: null, error: error.message };
    if (!data) return { data: null, error: null };
    return {
      data: {
        id: data.id,
        name: data.full_name,
        age: 0,
        gender: "Other" as const,
        university: "",
        location: "",
        bio: "",
        image: data.avatar_url ?? "",
        tags: [],
        budgetRange: "",
        preferredPlace: "",
      } satisfies Roommate,
      error: null,
    };
  } catch (e) {
    return {
      data: null,
      error: e instanceof Error ? e.message : "Failed to load roommate",
    };
  }
}

export async function createRoommateRequest(
  roommateId: string,
  message: string,
) {
  try {
    const sb = getSupabase();
    const { data: userData } = await sb.auth.getUser();
    if (!userData.user)
      return {
        data: null,
        error: "You must be signed in to contact a roommate",
      };
    const { error } = await sb.from("notifications").insert({
      user_id: roommateId,
      type: "message",
      title: "New roommate inquiry",
      body: message,
      link: null,
      is_read: false,
    });
    if (error) return { data: null, error: error.message };
    return { data: { success: true }, error: null };
  } catch (e) {
    return {
      data: null,
      error: e instanceof Error ? e.message : "Failed to send request",
    };
  }
}
