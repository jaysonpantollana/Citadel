import { describe, expect, it } from "vitest";
import * as db from "./db";

describe("mock db sanity", () => {
  it("matches seed row counts", () => {
    expect(db.profiles.length).toBe(16);
    expect(db.amenities.length).toBe(14);
    expect(db.properties.length).toBe(12);
    expect(db.rooms.length).toBe(30);
    expect(db.property_images.length).toBe(36);
    expect(db.room_images.length).toBe(30);
    expect(db.property_amenities.length).toBeGreaterThan(0);
    expect(db.room_amenities.length).toBeGreaterThan(0);
    expect(db.house_rules.length).toBe(15);
    expect(db.favorites.length).toBe(10);
    expect(db.viewing_requests.length).toBe(5);
    expect(db.bookings.length).toBe(11);
    expect(db.payments.length).toBe(13);
    expect(db.reviews.length).toBe(3);
    expect(db.conversations.length).toBe(4);
    expect(db.conversation_participants.length).toBe(8);
    expect(db.messages.length).toBe(10);
    expect(db.notifications.length).toBe(10);
    expect(db.reports.length).toBe(3);
    expect(db.verification_documents.length).toBe(6);
    expect(db.property_cards.length).toBe(10);
  });

  it("has unique ids on every table with a surrogate id", () => {
    const lists = [
      db.profiles,
      db.properties,
      db.rooms,
      db.property_images,
      db.room_images,
      db.house_rules,
      db.viewing_requests,
      db.bookings,
      db.payments,
      db.reviews,
      db.conversations,
      db.messages,
      db.notifications,
      db.reports,
      db.verification_documents,
    ];
    for (const list of lists) {
      const ids = list.map((r) => (r as { id: string }).id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it("keeps occupied_count and room status consistent with bookings", () => {
    for (const room of db.rooms) {
      const held = db.bookings.filter(
        (b) =>
          b.room_id === room.id &&
          (b.status === "approved" || b.status === "active"),
      );
      expect(room.occupied_count).toBe(held.length);
      if (room.status !== "maintenance") {
        const reserved = held.length;
        expect(room.status).toBe(
          reserved >= room.capacity ? "full" : "available",
        );
      }
    }
  });

  it("keeps property_cards in sync with properties, rooms and images", () => {
    const published = db.properties.filter(
      (p) => p.status === "published" && p.deleted_at === null,
    );
    expect(db.property_cards.map((c) => c.id).sort()).toEqual(
      published.map((p) => p.id).sort(),
    );
    for (const card of db.property_cards) {
      const prop = db.properties.find((p) => p.id === card.id)!;
      const rooms = db.rooms.filter((r) => r.property_id === card.id);
      expect(card.rating_avg).toBe(prop.rating_avg);
      expect(card.review_count).toBe(prop.review_count);
      expect(card.min_monthly_price).toBe(
        Math.min(...rooms.map((r) => r.monthly_price)),
      );
      expect(card.available_room_count).toBe(
        rooms.filter((r) => r.status === "available").length,
      );
      const cover = db.property_images.find(
        (i) => i.property_id === card.id && i.is_cover,
      );
      expect(card.cover_image_path).toBe(cover?.storage_path ?? null);
    }
  });

  it("every foreign key resolves to a row that exists", () => {
    const profileIds = new Set(db.profiles.map((p) => p.id));
    const propertyIds = new Set(db.properties.map((p) => p.id));
    const roomIds = new Set(db.rooms.map((r) => r.id));
    const bookingIds = new Set(db.bookings.map((b) => b.id));
    const conversationIds = new Set(db.conversations.map((c) => c.id));

    for (const r of db.rooms) expect(propertyIds.has(r.property_id)).toBe(true);
    for (const r of db.property_images)
      expect(propertyIds.has(r.property_id)).toBe(true);
    for (const r of db.favorites) {
      expect(profileIds.has(r.user_id)).toBe(true);
      expect(propertyIds.has(r.property_id)).toBe(true);
    }
    for (const b of db.bookings) {
      expect(roomIds.has(b.room_id)).toBe(true);
      expect(profileIds.has(b.tenant_id)).toBe(true);
    }
    for (const p of db.payments)
      expect(bookingIds.has(p.booking_id)).toBe(true);
    for (const rev of db.reviews)
      expect(bookingIds.has(rev.booking_id)).toBe(true);
    for (const m of db.messages)
      expect(conversationIds.has(m.conversation_id)).toBe(true);
    for (const n of db.notifications)
      expect(profileIds.has(n.user_id)).toBe(true);
  });
});
