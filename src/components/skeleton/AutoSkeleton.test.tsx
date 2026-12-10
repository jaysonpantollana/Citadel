import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { AutoSkeleton } from "./AutoSkeleton";

const originalRect = HTMLElement.prototype.getBoundingClientRect;

function mockRectsFromDataAttributes() {
  HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
    const width = Number(this.dataset?.w ?? 0);
    const height = Number(this.dataset?.h ?? 0);
    const left = Number(this.dataset?.x ?? 0);
    const top = Number(this.dataset?.y ?? 0);
    return {
      x: left,
      y: top,
      left,
      top,
      right: left + width,
      bottom: top + height,
      width,
      height,
      toJSON: () => ({}),
    } as DOMRect;
  };
}

describe("AutoSkeleton", () => {
  beforeEach(() => {
    mockRectsFromDataAttributes();
  });

  afterEach(() => {
    HTMLElement.prototype.getBoundingClientRect = originalRect;
    vi.restoreAllMocks();
  });

  const tree = (
    <div data-w="200" data-h="120">
      <button
        type="button"
        data-w="80"
        data-h="32"
        style={{ borderRadius: "9999px" }}
      >
        Follow
      </button>
      <span data-w="60" data-h="20">
        Hello
      </span>
      <div>
        <span data-w="50" data-h="16" />
      </div>
    </div>
  );

  it("inactive: renders children normally with no overlays or aria-busy", () => {
    render(<AutoSkeleton active={false}>{tree}</AutoSkeleton>);
    expect(screen.getByText("Follow")).toBeVisible();
    expect(screen.queryAllByTestId("auto-skeleton-overlay")).toHaveLength(0);
    expect(screen.queryByLabelText("Loading content")).toBeNull();
  });

  it("active: hides real tree (visibility+aria-hidden) and overlays every leaf", () => {
    const { container } = render(
      <AutoSkeleton active label="profile card">
        {tree}
      </AutoSkeleton>,
    );

    const status = screen.getByLabelText("Loading profile card");
    expect(status).toHaveAttribute("aria-busy", "true");
    expect(status).toHaveAttribute("role", "status");

    // Real tree retained for layout (CLS=0) but invisible + hidden from AT
    const content = status.firstElementChild as HTMLElement;
    expect(content.style.visibility).toBe("hidden");
    expect(content).toHaveAttribute("aria-hidden", "true");

    // One overlay per leaf element (button, span, nested span)
    const overlays = screen.getAllByTestId("auto-skeleton-overlay");
    expect(overlays).toHaveLength(3);

    // Exact measured geometry
    expect(overlays[0]).toHaveStyle({ width: "80px", height: "32px" });
    expect(overlays[1]).toHaveStyle({ width: "60px", height: "20px" });

    // Border-radius inherited from the real element (pill stays pill)
    expect((overlays[0] as HTMLElement).style.borderRadius).toContain("9999px");

    // Overlay layer itself is hidden from AT and non-interactive
    const layer = container.querySelector(
      "[data-auto-skeleton-layer]",
    ) as HTMLElement;
    expect(layer).toHaveAttribute("aria-hidden", "true");
    expect(layer.className).toContain("pointer-events-none");
    expect(overlays[0]).toHaveClass("skeleton-shimmer");
  });

  it("active: skips subtrees marked data-skeleton-skip", () => {
    render(
      <AutoSkeleton active>
        <div data-w="200" data-h="80">
          <span data-w="40" data-h="16" />
          <div data-skeleton-skip="true">
            <span data-w="40" data-h="16" />
          </div>
        </div>
      </AutoSkeleton>,
    );
    expect(screen.getAllByTestId("auto-skeleton-overlay")).toHaveLength(1);
  });
});
