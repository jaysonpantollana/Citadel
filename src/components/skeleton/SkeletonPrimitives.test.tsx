import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import {
  SkeletonBox,
  SkeletonText,
  SkeletonCircle,
  SkeletonRegion,
} from "./SkeletonPrimitives";

describe("skeleton primitives", () => {
  it("SkeletonBox renders a themed block with caller size/radius classes", () => {
    const { container } = render(
      <SkeletonBox className="h-10 w-24 rounded-xl" />,
    );
    const box = container.firstChild as HTMLElement;
    expect(box).toHaveClass("h-10", "w-24", "rounded-xl");
    expect(box.className).toContain("--skeleton-bg");
  });

  it("SkeletonText renders the requested number of lines, last line shorter", () => {
    const { container } = render(<SkeletonText lines={3} />);
    const lines = container.querySelectorAll("[data-skeleton-line]");
    expect(lines).toHaveLength(3);
    expect(lines[2].className).not.toBe(lines[0].className);
  });

  it("SkeletonCircle renders a round themed block sized by caller class", () => {
    const { container } = render(<SkeletonCircle className="h-11 w-11" />);
    const c = container.firstChild as HTMLElement;
    expect(c).toHaveClass("rounded-full", "h-11", "w-11");
  });

  it("SkeletonRegion exposes aria-busy and a loading label", () => {
    render(
      <SkeletonRegion label="dashboard">
        <SkeletonBox className="h-4 w-4" />
      </SkeletonRegion>,
    );
    const region = screen.getByLabelText("Loading dashboard");
    expect(region).toHaveAttribute("aria-busy", "true");
  });
});
