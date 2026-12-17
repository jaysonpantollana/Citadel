// @context: Bookings API — tenant applications, landlord admission, payments
// @purpose: Single Supabase layer for the booking lifecycle the UI drives:
//           tenant applies (create_booking RPC) -> landlord admits/rejects
//           (set_booking_status RPC, capacity-checked in Postgres) ->
//           landlord marks rent paid (payments row). Status-change
//           notifications are sent by the notify_booking_change trigger,
//           so this layer never inserts notifications for other users.

import { getSupabase } from "../supabaseClient";
import type { BookingStatus, PaymentStatus, PaymentType } from "../../types/db";

export interface LandlordBookingRow {
  bookingId: string;
  tenantId: string;
  client: string;
  phone: string;
  roomId: string;
  room: string;
  propertyId: string;
  property: string;
  status: BookingStatus;
  moveInDate: string;
  durationMonths: number;
  monthlyPrice: number;
  /** Latest monthly_rent payment, when one exists. */
  latestPaymentId?: string;
  paid: boolean;
  created_at: string;
}

type PaymentLite = { type: string; status: string } | undefined;

/** Paid = at least one monthly_rent payment settled; deposits don't count. */
export function derivePaid(
  payments:
    | Array<{ type: PaymentType | string; status: PaymentStatus | string }>
    | undefined,
): boolean {
  return (payments ?? []).some(
    (p) => p.type === "monthly_rent" && p.status === "paid",
  );
}

/** Pending applications float to the top so landlords admit them first. */
export function sortLandlordBookings<
  T extends { status: string; created_at: string },
>(rows: T[]): T[] {
  const rank = (s: string) =>
    s === "pending" ? 0 : s === "approved" ? 1 : s === "active" ? 2 : 3;
  return [...rows].sort(
    (a, b) =>
      rank(a.status) - rank(b.status) ||
      b.created_at.localeCompare(a.created_at),
  );
}

interface BookingJoinRow {
  id: string;
  tenant_id: string;
  room_id: string;
  status: BookingStatus;
  move_in_date: string;
  duration_months: number;
  monthly_price_snapshot: number | string;
  created_at: string;
  profiles?: { full_name: string | null; phone: string | null } | null;
  rooms?: {
    name: string | null;
    property_id?: string | null;
    properties?: {
      id?: string | null;
      title: string | null;
      owner_id?: string | null;
    } | null;
  } | null;
  payments?: Array<{
    id: string;
    type: PaymentType;
    status: PaymentStatus;
    created_at: string;
  }> | null;
}

function toLandlordRow(b: BookingJoinRow): LandlordBookingRow {
  const payments = b.payments ?? [];
  const rents = payments.filter((p) => p.type === "monthly_rent");
  const latest = [...rents].sort((x, y) =>
    y.created_at.localeCompare(x.created_at),
  )[0];
  return {
    bookingId: b.id,
    tenantId: b.tenant_id,
    client: b.profiles?.full_name ?? "Tenant",
    phone: b.profiles?.phone ?? "",
    roomId: b.room_id,
    room: b.rooms?.name ?? "",
    propertyId: b.rooms?.properties?.id ?? b.rooms?.property_id ?? "",
    property: b.rooms?.properties?.title ?? "",
    status: b.status,
    moveInDate: b.move_in_date,
    durationMonths: b.duration_months,
    monthlyPrice: Number(b.monthly_price_snapshot ?? 0),
    latestPaymentId: latest?.id,
    paid: derivePaid(payments as PaymentLite[] & typeof payments),
    created_at: b.created_at,
  };
}

const BOOKING_SELECT =
  "id, tenant_id, room_id, status, move_in_date, duration_months, monthly_price_snapshot, created_at, profiles:tenant_id(full_name, phone), rooms:room_id(name, property_id, properties:property_id(id, title, owner_id)), payments(id, type, status, created_at)";

/** All bookings for rooms in the signed-in landlord's properties. */
export async function fetchLandlordBookings() {
  try {
    const sb = getSupabase();
    const {
      data: { user },
    } = await sb.auth.getUser();
    if (!user)
      return { data: [] as LandlordBookingRow[], error: "Not signed in" };
    const { data, error } = await sb
      .from("bookings")
      .select(BOOKING_SELECT)
      .order("created_at", { ascending: false });
    if (error)
      return { data: [] as LandlordBookingRow[], error: error.message };
    const rows = ((data ?? []) as unknown as BookingJoinRow[])
      .filter((b) => b.rooms?.properties?.owner_id === user.id)
      .map(toLandlordRow);
    return { data: sortLandlordBookings(rows), error: null };
  } catch (e) {
    return {
      data: [] as LandlordBookingRow[],
      error: e instanceof Error ? e.message : "Failed to load tenants",
    };
  }
}

/** Landlord admits (approved/active), rejects or completes a booking. */
export async function setBookingStatus(
  bookingId: string,
  status: "approved" | "active" | "rejected" | "completed" | "cancelled",
) {
  const sb = getSupabase();
  const { data, error } = await sb.rpc("set_booking_status", {
    p_booking_id: bookingId,
    p_status: status,
  });
  if (error) return { data: null, error: error.message };
  return { data, error: null };
}

/**
 * Mark this month's rent paid/unpaid. Paid settles the latest rent
 * payment (creating one at the snapshot price when none exists);
 * unpaid flips the latest paid rent back to pending. The payments
 * guard trigger forbids landlords from changing amounts, so only
 * status/paid_at are touched here.
 */
export async function setBookingPaid(
  row: Pick<
    LandlordBookingRow,
    "bookingId" | "latestPaymentId" | "monthlyPrice"
  >,
  paid: boolean,
) {
  const sb = getSupabase();
  if (row.latestPaymentId) {
    const { error } = await sb
      .from("payments")
      .update({
        status: paid ? "paid" : "pending",
        paid_at: paid ? new Date().toISOString() : null,
      })
      .eq("id", row.latestPaymentId);
    if (error) return { error: error.message };
    return { error: null };
  }
  const { error } = await sb.from("payments").insert({
    booking_id: row.bookingId,
    amount: row.monthlyPrice,
    type: "monthly_rent",
    method: "cash",
    status: paid ? "paid" : "pending",
    paid_at: paid ? new Date().toISOString() : null,
  });
  if (error) return { error: error.message };
  return { error: null };
}

/** Find a registered tenant account by email (landlord-only RPC). */
export async function findTenantByEmail(email: string) {
  const sb = getSupabase();
  const { data, error } = await sb.rpc("landlord_find_tenant", {
    p_email: email.trim(),
  });
  if (error) return { data: null, error: error.message };
  return { data: data?.[0] ?? null, error: null };
}

/** Landlord admits a registered tenant straight into one of their rooms. */
export async function addTenantToRoom(input: {
  roomId: string;
  tenantId: string;
  moveInDate: string;
  durationMonths: number;
}) {
  const sb = getSupabase();
  const { data, error } = await sb.rpc("landlord_add_tenant", {
    p_room_id: input.roomId,
    p_tenant_id: input.tenantId,
    p_move_in_date: input.moveInDate,
    p_duration_months: input.durationMonths,
  });
  if (error) return { data: null, error: error.message };
  return { data, error: null };
}

/** Tenant applies to rent a room (create_booking RPC, capacity-checked). */
export async function applyForRoom(input: {
  roomId: string;
  moveInDate: string;
  durationMonths: number;
  note?: string;
}) {
  const sb = getSupabase();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return { data: null, error: "You must be signed in to apply" };
  const { data, error } = await sb.rpc("create_booking", {
    p_room_id: input.roomId,
    p_tenant_id: user.id,
    p_move_in_date: input.moveInDate,
    p_duration_months: input.durationMonths,
    p_note: input.note ?? null,
  });
  if (error) return { data: null, error: error.message };
  return { data, error: null };
}

/** The signed-in tenant's own bookings, newest decision first. */
export async function fetchMyBookings() {
  try {
    const sb = getSupabase();
    const { data, error } = await sb
      .from("bookings")
      .select(BOOKING_SELECT)
      .order("created_at", { ascending: false });
    if (error)
      return { data: [] as LandlordBookingRow[], error: error.message };
    return {
      data: ((data ?? []) as unknown as BookingJoinRow[]).map(toLandlordRow),
      error: null,
    };
  } catch (e) {
    return {
      data: [] as LandlordBookingRow[],
      error: e instanceof Error ? e.message : "Failed to load bookings",
    };
  }
}

export interface LandlordRoomOption {
  roomId: string;
  roomName: string;
  propertyId: string;
  propertyTitle: string;
  monthlyPrice: number;
  capacity: number;
  occupiedCount: number;
}

/** Rooms across the signed-in landlord's properties (Add Tenant picker). */
export async function fetchLandlordRooms(): Promise<{
  data: LandlordRoomOption[];
  error: string | null;
}> {
  try {
    const sb = getSupabase();
    const {
      data: { user },
    } = await sb.auth.getUser();
    if (!user) return { data: [], error: "Not signed in" };
    const { data: props, error } = await sb
      .from("properties")
      .select("id, title")
      .eq("owner_id", user.id);
    if (error) return { data: [], error: error.message };
    const propMap = new Map((props ?? []).map((p) => [p.id, p.title]));
    if (propMap.size === 0) return { data: [], error: null };
    const { data: rooms, error: roomError } = await sb
      .from("rooms")
      .select("id, name, property_id, monthly_price, capacity, occupied_count")
      .in("property_id", [...propMap.keys()])
      .order("name");
    if (roomError) return { data: [], error: roomError.message };
    return {
      data: (rooms ?? []).map((r) => ({
        roomId: r.id,
        roomName: r.name,
        propertyId: r.property_id,
        propertyTitle: propMap.get(r.property_id) ?? "",
        monthlyPrice: Number(r.monthly_price),
        capacity: r.capacity,
        occupiedCount: r.occupied_count ?? 0,
      })),
      error: null,
    };
  } catch (e) {
    return {
      data: [],
      error: e instanceof Error ? e.message : "Failed to load rooms",
    };
  }
}

export async function markNotificationRead(id: string) {
  const { error } = await getSupabase()
    .from("notifications")
    .update({ is_read: true })
    .eq("id", id);
  return { error: error?.message ?? null };
}

export async function markAllNotificationsRead(userId: string) {
  const { error } = await getSupabase()
    .from("notifications")
    .update({ is_read: true })
    .eq("user_id", userId)
    .eq("is_read", false);
  return { error: error?.message ?? null };
}
