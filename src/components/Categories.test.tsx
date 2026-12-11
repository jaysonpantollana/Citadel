import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import Categories from "./Categories";
import { CATEGORIES } from "../lib/constants";

describe("Categories chips", () => {
  it("renders every category label unchanged", () => {
    render(<Categories selectedCategory="ALL" onSelect={vi.fn()} />);
    for (const { label } of CATEGORIES) {
      expect(screen.getByRole("button", { name: label })).toBeInTheDocument();
    }
  });

  it("styles chips like the pagination reference (rounded-xl, borderless, size-9 height)", () => {
    render(<Categories selectedCategory="Apartment" onSelect={vi.fn()} />);
    const chip = screen.getByRole("button", { name: "Boarding House" });
    expect(chip).toHaveClass("rounded-xl", "border-none", "h-9");
    expect(chip).not.toHaveClass("rounded-full");
    expect(chip).toHaveClass("hover:bg-neutral-50");
  });

  it("styles the selected chip as active pagination item (white, black text, shadow)", () => {
    render(<Categories selectedCategory="Apartment" onSelect={vi.fn()} />);
    const active = screen.getByRole("button", { name: "Apartment" });
    expect(active).toHaveAttribute("aria-pressed", "true");
    expect(active).toHaveClass(
      "rounded-xl",
      "border-none",
      "bg-white",
      "text-black",
      "shadow-sm",
    );
    expect(active).not.toHaveClass("bg-[#17294F]", "bg-black");
  });

  it("styles scroll arrows like the pagination prev/next buttons", () => {
    render(<Categories selectedCategory="ALL" onSelect={vi.fn()} />);
    for (const name of ["Scroll left", "Scroll right"]) {
      const btn = screen.getByRole("button", { name });
      expect(btn).toHaveClass(
        "size-9",
        "rounded-xl",
        "border-none",
        "bg-neutral-50",
        "hover:bg-neutral-100",
        "active:scale-95",
      );
    }
  });
});
