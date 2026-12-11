// @context: ListingDetail landlord contact row (price section)
// @purpose: Pins the contract that the booking/price card shows the landlord's
//           avatar and a native tel: link, and that tapping it copies the
//           number while still opening the dialer (auth-gated when signed out).

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import type { Listing } from "../types";

const hoisted = vi.hoisted(() => ({
  user: null as { id: string; email?: string } | null,
  listing: null as Listing | null,
}));

vi.mock("../hooks/useListing", () => ({
  useListing: () => ({ listing: hoisted.listing, loading: false }),
}));

vi.mock("../components/ToastProvider", () => ({
  useToast: () => ({ showToast: vi.fn() }),
}));

vi.mock("../lib/AuthContext", () => ({
  useAuth: () => ({ user: hoisted.user }),
}));

vi.mock("../lib/LandlordContext", () => ({
  useLandlord: () => ({ isLandlord: false }),
}));

vi.mock("../components/ListingModal", async () => {
  const React = await import("react");
  return { ListingModal: () => React.createElement(React.Fragment) };
});

vi.mock("../components/LandlordListingsModal", async () => {
  const React = await import("react");
  return { LandlordListingsModal: () => React.createElement(React.Fragment) };
});

vi.mock("../components/AuthModal", async () => {
  const React = await import("react");
  return {
    AuthModal: ({ isOpen }: { isOpen: boolean }) =>
      isOpen
        ? React.createElement("div", { "data-testid": "auth-modal" })
        : null,
  };
});

vi.mock("../components/Footer", async () => {
  const React = await import("react");
  return { default: () => React.createElement(React.Fragment) };
});

import ListingDetail from "./ListingDetail";

const PHONE = "+63 917-123-4567";

const listing: Listing = {
  id: "l1",
  title: "Cozy Room",
  location: "Iligan City",
  description: "Nice place",
  price: 3800,
  rating: 4.0,
  image: "https://example.com/room.jpg",
  gallery: ["https://example.com/room.jpg"],
  category: "Room",
  date: "Available now",
  amenities: ["Wifi"],
  reviews: [],
  host: {
    name: "Juan Dela Cruz",
    image: "https://example.com/juan.jpg",
    reviews: 12,
    rating: 4.5,
    hostingDuration: "2 years",
    work: "Teacher",
    location: "Iligan City",
    phone: PHONE,
  },
};

function renderPage() {
  window.scrollTo = vi.fn();
  return render(
    <MemoryRouter initialEntries={["/listing/l1"]}>
      <Routes>
        <Route path="/listing/:id" element={<ListingDetail />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("ListingDetail landlord contact in price section", () => {
  const writeText = vi.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    hoisted.listing = listing;
    hoisted.user = { id: "u1", email: "tenant@example.com" };
    writeText.mockClear();
    Object.assign(navigator, { clipboard: { writeText } });
  });

  it("does not show the 'Meet your landlord' section", () => {
    renderPage();
    expect(screen.queryByText(/meet your landlord/i)).toBeNull();
  });

  it("shows landlord avatar, phone number, and a native tel: Call link", () => {
    renderPage();
    expect(screen.getAllByText(PHONE).length).toBeGreaterThan(0);
    const link = screen.getByRole("link", { name: /call landlord/i });
    expect(link.getAttribute("href")).toBe("tel:+639171234567");
    // One prominent primary action: Call is filled navy with white text.
    expect(link.className).toContain("bg-[#17294F]");
    expect(link.className).toContain("text-white");
    const message = screen.getByRole("link", { name: /message landlord/i });
    expect(message.getAttribute("href")).toBe("sms:+639171234567");
    // Message is the quiet secondary: white, hairline border (Apple pressed
    // states handled by active:scale + explicit transition properties).
    expect(message.className).toContain("bg-white");
    expect(message.className).toContain("border-black/10");
    expect(message.className).toContain("shadow-sm");
    expect(message.className).toContain("active:scale-[0.97]");
    expect(screen.getAllByAltText("Juan Dela Cruz").length).toBeGreaterThan(0);
  });

  it("copies the number when Call is clicked, without blocking the native dialer", () => {
    renderPage();
    const link = screen.getByRole("link", { name: /call landlord/i });
    const notPrevented = fireEvent.click(link);
    expect(writeText).toHaveBeenCalledWith(PHONE);
    expect(notPrevented).toBe(true);
  });

  it("copies the phone number from the copy button", () => {
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: /copy phone number/i }));
    expect(writeText).toHaveBeenCalledWith(PHONE);
  });

  it("only the copy icon shows the copied confirmation, not the Call button", async () => {
    renderPage();

    fireEvent.click(screen.getByRole("link", { name: /call landlord/i }));
    expect(screen.queryByText("Copied")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /copy phone number/i }));
    expect(await screen.findByText("Copied")).toBeInTheDocument();
  });

  it("shows landlord social icons for provided profiles and drops unsafe URLs", () => {
    hoisted.listing = {
      ...listing,
      host: {
        ...listing.host!,
        socials: {
          facebook: "https://facebook.com/juandelacruz",
          instagram: "https://instagram.com/juan.ph",
          x: "javascript:alert(1)",
          tiktok: "https://tiktok.com/@juan.ph",
        },
      },
    };
    renderPage();

    const facebook = screen.getByRole("link", {
      name: /landlord on facebook/i,
    });
    expect(facebook.getAttribute("href")).toBe(
      "https://facebook.com/juandelacruz",
    );
    expect(facebook.getAttribute("target")).toBe("_blank");
    // Brand colours, not a monochrome grey ink.
    expect(facebook.querySelector("svg")?.getAttribute("class")).toContain(
      "text-[#1877F2]",
    );
    const instagram = screen.getByRole("link", {
      name: /landlord on instagram/i,
    });
    expect(instagram.querySelector("svg")?.getAttribute("class")).toContain(
      "text-[#E4405F]",
    );
    const tiktok = screen.getByRole("link", { name: /landlord on tiktok/i });
    expect(tiktok.querySelector("svg")?.getAttribute("class")).toContain(
      "text-[#161823]",
    );
    expect(screen.queryByRole("link", { name: /landlord on x/i })).toBeNull();
    // X keeps its black brand colour even as a disabled placeholder.
    const xPlaceholder = screen.getByLabelText(/x not provided/i);
    expect(xPlaceholder.querySelector("svg")?.getAttribute("class")).toContain(
      "text-[#000000]",
    );
  });

  it("shows landlord initials in the avatar when no photo is provided", () => {
    hoisted.listing = {
      ...listing,
      host: { ...listing.host!, name: "Rosario Lim", image: "" },
    };
    renderPage();
    expect(screen.getByText("RL")).toBeInTheDocument();
  });

  it("falls back to landlord initials when the avatar photo fails to load", () => {
    hoisted.listing = {
      ...listing,
      host: {
        ...listing.host!,
        name: "Rosario Lim",
        image: "https://example.com/rosario.jpg",
      },
    };
    renderPage();
    fireEvent.error(screen.getByAltText("Rosario Lim"));
    expect(screen.getByText("RL")).toBeInTheDocument();
  });

  it("shows the price pill and right-aligned listing rating in the landlord card", async () => {
    renderPage();
    const card = screen.getByTestId("landlord-card");
    // Price counts up to its final value, so await the settled text.
    expect(
      await within(card).findByText(/₱3,800/, undefined, { timeout: 3000 }),
    ).toBeInTheDocument();
    expect(within(card).getByText(/\/\s*month/i)).toBeInTheDocument();
    expect(within(card).getByText("4.00")).toBeInTheDocument();
    expect(
      within(card).getByRole("link", { name: /call landlord/i }),
    ).toBeInTheDocument();
    expect(
      within(card).getByRole("link", { name: /message landlord/i }),
    ).toBeInTheDocument();
  });

  it("always shows social icons, disabled (not links) when the landlord provided none", () => {
    renderPage();
    const card = screen.getByTestId("landlord-card");
    for (const label of ["Facebook", "Instagram", "X", "TikTok"]) {
      const el = within(card).getByLabelText(
        new RegExp(`${label} not provided`, "i"),
      );
      expect(el.tagName).not.toBe("A");
      // No opacity fade: it turns black-brand icons (X, TikTok) grey
      // while merely tinting the coloured ones, so the row looks broken.
      expect(el).not.toHaveClass("opacity-50");
    }
    expect(
      screen.queryByRole("link", { name: /landlord on facebook/i }),
    ).toBeNull();
  });

  it("always shows landlord profile and name in the price section, with a placeholder when no contact number is provided", () => {
    hoisted.listing = {
      ...listing,
      host: { ...listing.host!, phone: undefined },
    };
    renderPage();
    expect(screen.getAllByText("Juan Dela Cruz").length).toBeGreaterThan(0);
    expect(screen.getByAltText("Juan Dela Cruz")).toBeInTheDocument();
    expect(screen.getByText(/no contact number provided/i)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /call landlord/i })).toBeNull();
  });

  it("shows current tenants as an overlapping avatar stack in the price section, with initials fallback and +N overflow", () => {
    const tenant = (
      id: string,
      name: string,
      image: string,
      status: "active" | "leaving" | "moved_out",
    ) => ({
      id,
      name,
      image,
      email: "",
      moveInDate: "2026-01-01",
      status,
      paymentStatus: "paid" as const,
    });
    hoisted.listing = {
      ...listing,
      tenants: [
        tenant("t1", "Ana Reyes", "https://example.com/ana.jpg", "active"),
        tenant("t2", "Juan Dela Torre", "", "active"),
        tenant("t3", "Maria Clara", "https://example.com/maria.jpg", "leaving"),
        tenant("t4", "Jose Rizal", "https://example.com/jose.jpg", "active"),
        tenant(
          "t5",
          "Andres Bonifacio",
          "https://example.com/andres.jpg",
          "active",
        ),
        tenant(
          "t6",
          "Gabriela Silang",
          "https://example.com/gabriela.jpg",
          "active",
        ),
        tenant(
          "t7",
          "Moved Out Manny",
          "https://example.com/manny.jpg",
          "moved_out",
        ),
      ],
    };
    renderPage();

    const section = screen.getByTestId("current-tenants");
    expect(within(section).getByText(/current tenants/i)).toBeInTheDocument();
    expect(within(section).getByAltText("Ana Reyes")).toBeInTheDocument();
    // No photo -> initials fallback like the reference avatar stack
    expect(within(section).getByText("JDT")).toBeInTheDocument();
    // 6 current (moved-out excluded) -> first 4 shown, +2 overflow
    expect(within(section).getByText("+2")).toBeInTheDocument();
    expect(within(section).queryByText(/moved out manny/i)).toBeNull();
  });

  it("always shows the pre-contractual document section, with an empty state when no document is provided", () => {
    renderPage();
    expect(
      screen.getByRole("heading", { name: /pre-contractual document/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/no pre-contractual document provided/i),
    ).toBeInTheDocument();
  });

  it("shows the lease document card when a pre-contractual document is provided", () => {
    hoisted.listing = {
      ...listing,
      preContractualDoc: "https://example.com/lease.pdf",
    };
    renderPage();
    expect(
      screen.getByRole("heading", { name: /pre-contractual document/i }),
    ).toBeInTheDocument();
    expect(screen.getByText("Standard Lease Agreement")).toBeInTheDocument();
    expect(
      screen.queryByText(/no pre-contractual document provided/i),
    ).toBeNull();
  });

  it("renders About, Amenities, and Pre-contractual Document as an accordion", () => {
    renderPage();

    const about = screen
      .getByRole("heading", { name: /about this place/i })
      .closest("details");
    const amenities = screen
      .getByRole("heading", { name: /^amenities$/i })
      .closest("details");
    const preContractual = screen
      .getByRole("heading", { name: /pre-contractual document/i })
      .closest("details");

    // One exclusive accordion group; all sections are closed by default.
    expect(about).not.toBeNull();
    expect(amenities).not.toBeNull();
    expect(preContractual).not.toBeNull();
    expect(about).not.toHaveAttribute("open");
    expect(amenities).not.toHaveAttribute("open");
    expect(preContractual).not.toHaveAttribute("open");
    expect(about).toHaveAttribute("name", "listing-info");
    expect(amenities).toHaveAttribute("name", "listing-info");
    expect(preContractual).toHaveAttribute("name", "listing-info");
    // Headings stay inside the clickable summary of each section.
    expect(about!.querySelector("summary")).not.toBeNull();
    expect(amenities!.querySelector("summary")).not.toBeNull();
    expect(preContractual!.querySelector("summary")).not.toBeNull();
    expect(screen.getByText("Nice place")).toBeInTheDocument();
  });

  it("renders the reviews section as a closed-by-default accordion", () => {
    hoisted.listing = {
      ...listing,
      reviews: [
        {
          id: "r1",
          userName: "Ana Reyes",
          userImage: "https://example.com/ana.jpg",
          comment: "Great stay",
          date: "Dec 2026",
          rating: 5,
        },
      ],
    };
    renderPage();

    const reviews = screen
      .getByRole("heading", { name: /\d+\.\d+ · 1 reviews/i })
      .closest("details");

    expect(reviews).not.toBeNull();
    expect(reviews).not.toHaveAttribute("open");
    expect(reviews).toHaveAttribute("name", "listing-info");
    expect(reviews!.querySelector("summary")).not.toBeNull();
    expect(screen.getByText("Great stay")).toBeInTheDocument();
  });

  it("uses an Apple-style type hierarchy (size-specific tracking, tight display leading)", () => {
    renderPage();

    // Display: large title, bold, negative tracking, tight leading.
    const title = screen.getByRole("heading", { name: "Cozy Room" });
    expect(title.className).toContain("text-[34px]");
    expect(title.className).toContain("font-bold");
    expect(title.className).toContain("tracking-[-0.02em]");
    expect(title.className).toContain("leading-[1.1]");

    // Section headings: Title2-scale, medium weight (not bold), tight leading/tracking.
    const aboutHeading = screen.getByRole("heading", {
      name: /about this place/i,
    });
    expect(aboutHeading.className).toContain("text-[22px]");
    expect(aboutHeading.className).toContain("font-medium");
    expect(aboutHeading.className).not.toContain("font-bold");
    expect(aboutHeading.className).toContain("tracking-[-0.015em]");
    expect(aboutHeading.className).toContain("leading-[1.15]");

    // Body: SF body size with comfortable (not loose) leading.
    const description = screen.getByText("Nice place");
    expect(description.className).toContain("text-[17px]");
    expect(description.className).toContain("leading-[1.45]");
  });

  it("requires auth before dialling or copying when signed out", () => {
    hoisted.user = null;
    renderPage();
    const link = screen.getByRole("link", { name: /call landlord/i });
    const notPrevented = fireEvent.click(link);
    expect(notPrevented).toBe(false);
    expect(writeText).not.toHaveBeenCalled();
    expect(screen.getByTestId("auth-modal")).toBeInTheDocument();
  });
});
