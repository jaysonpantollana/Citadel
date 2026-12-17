import { describe, expect, it } from "vitest";

import { derivePaid, sortLandlordBookings } from "./bookings";

describe("derivePaid", () => {
  it("is paid only when a monthly_rent payment is marked paid", () => {
    expect(derivePaid([{ type: "monthly_rent", status: "paid" }])).toBe(true);
    expect(derivePaid([{ type: "monthly_rent", status: "pending" }])).toBe(
      false,
    );
    expect(derivePaid([{ type: "deposit", status: "paid" }])).toBe(false);
    expect(derivePaid([])).toBe(false);
    expect(derivePaid(undefined)).toBe(false);
  });
});

describe("sortLandlordBookings", () => {
  it("puts pending applications first so the landlord admits them", () => {
    const rows = [
      { status: "active" as const, created_at: "2026-01-03" },
      { status: "pending" as const, created_at: "2026-01-01" },
      { status: "pending" as const, created_at: "2026-01-02" },
      { status: "completed" as const, created_at: "2026-01-04" },
    ];
    expect(sortLandlordBookings(rows).map((r) => r.status)).toEqual([
      "pending",
      "pending",
      "active",
      "completed",
    ]);
  });
});
