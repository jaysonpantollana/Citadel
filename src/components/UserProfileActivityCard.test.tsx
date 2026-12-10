import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import {
  UserProfileActivityCard,
  USER_PROFILE_ACTIVITY_MOCK,
  type UserProfileActivity,
} from "./UserProfileActivityCard";
import { AutoSkeleton } from "./skeleton/AutoSkeleton";

const user: UserProfileActivity = {
  name: "Maria Santos",
  role: "Tenant",
  location: "Iligan City",
  bio: "Graduate student looking for a quiet place near MSU-IIT with fast Wi-Fi and a study-friendly roommate.",
  tags: ["Non-smoker", "Early riser"],
  avatarUrl: "",
  activities: [
    { id: "a1", label: "Viewed a listing", meta: "2h ago" },
    { id: "a2", label: "Saved Palm Village boardwalk", meta: "1d ago" },
  ],
};

describe("UserProfileActivityCard (coupled-mode sample)", () => {
  it("loaded: renders real name, bio, tags, activities and actions", () => {
    render(<UserProfileActivityCard user={user} />);
    expect(screen.getByText("Maria Santos")).toBeInTheDocument();
    expect(screen.getByText(/Graduate student looking/)).toBeInTheDocument();
    expect(screen.getByText("Non-smoker")).toBeInTheDocument();
    expect(screen.getByText("Viewed a listing")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Follow" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Message" })).toBeInTheDocument();
    expect(screen.queryAllByTestId("auto-skeleton-overlay")).toHaveLength(0);
    expect(screen.getByTestId("upa-card")).not.toHaveAttribute("aria-busy");
  });

  it("loading: same root/avatar layout classes (CLS proxy), bars instead of content", () => {
    const loaded = render(<UserProfileActivityCard user={user} />);
    const loadedRootClass = screen.getByTestId("upa-card").className;
    const loadedAvatarClass =
      screen.getByTestId("upa-avatar").firstElementChild?.className;
    loaded.unmount();

    render(<UserProfileActivityCard isLoading />);
    const card = screen.getByTestId("upa-card");
    expect(card).toHaveAttribute("aria-busy", "true");
    expect(card.className).toBe(loadedRootClass);

    // Avatar slot occupies the exact same GEOMETRY in both states
    // (circle stays circle; color/flex classes legitimately differ by variant)
    const avatarSlot = screen.getByTestId("upa-avatar").firstElementChild;
    for (const cls of ["h-16", "w-16", "rounded-full"]) {
      expect(avatarSlot?.className).toContain(cls);
      expect(loadedAvatarClass).toContain(cls);
    }

    // No real copy leaks through while loading
    expect(screen.queryByText("Maria Santos")).toBeNull();
    expect(screen.queryByRole("button", { name: "Follow" })).toBeNull();

    // Shimmer bars present; bio reserves two lines matching the text block
    expect(screen.getAllByTestId("upa-skeleton-bar").length).toBeGreaterThan(3);
    expect(screen.getByTestId("upa-bio")).toHaveAttribute("data-lines", "2");
  });

  it("AutoSkeleton mode: real card with mock data drives overlays with zero duplicate markup", () => {
    render(
      <AutoSkeleton active label="user profile">
        <UserProfileActivityCard user={USER_PROFILE_ACTIVITY_MOCK} />
      </AutoSkeleton>,
    );
    expect(screen.getByLabelText("Loading user profile")).toBeInTheDocument();
    // jsdom rects are 0x0 and filtered, so we only assert the layer/wiring,
    // not overlay count (covered with mocked rects in AutoSkeleton.test).
    expect(screen.getByTestId("upa-card")).toBeInTheDocument();
  });
});
