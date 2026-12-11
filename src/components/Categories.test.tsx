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

  it("styles chips with solid black text and a pop shadow on a white chip", () => {
    const { container } = render(
      <Categories selectedCategory="Apartment" onSelect={vi.fn()} />,
    );
    // No dark: overrides — chips must stay white/black-text in dark mode too
    // (app surfaces stay light in both themes; see index.css skeleton tokens).
    expect(container.innerHTML).not.toContain("dark:bg-neutral-900");
    expect(container.innerHTML).not.toContain("dark:text-white");
    const chip = screen.getByRole("button", { name: "Boarding House" });
    expect(chip).toHaveClass("rounded-xl", "border-none", "h-9");
    expect(chip).not.toHaveClass("rounded-full");
    expect(chip).toHaveClass(
      "bg-white",
      "text-black",
      "shadow-md",
      "hover:bg-neutral-100",
    );
    expect(chip).not.toHaveClass("text-neutral-600");
  });

  it("styles a selected non-ALL chip in navy theme color with white text", () => {
    render(<Categories selectedCategory="Apartment" onSelect={vi.fn()} />);
    const active = screen.getByRole("button", { name: "Apartment" });
    expect(active).toHaveAttribute("aria-pressed", "true");
    expect(active).toHaveClass(
      "rounded-xl",
      "border-none",
      "bg-[#17294F]",
      "text-white",
      "shadow-lg",
    );
    expect(active).not.toHaveClass("bg-black", "bg-white", "text-black");
  });

  it("styles only the selected ALL chip solid dark", () => {
    render(<Categories selectedCategory="ALL" onSelect={vi.fn()} />);
    const all = screen.getByRole("button", { name: "ALL" });
    expect(all).toHaveAttribute("aria-pressed", "true");
    expect(all).toHaveClass("bg-black", "text-white", "shadow-lg");
    expect(all).not.toHaveClass("bg-[#17294F]", "bg-white");
    // Unselected chips next to it keep just the white + shadow look.
    const chip = screen.getByRole("button", { name: "Apartment" });
    expect(chip).toHaveClass("bg-white", "text-black", "shadow-md");
    expect(chip).not.toHaveClass("bg-black", "bg-[#17294F]");
  });

  it("styles scroll arrows as outline-only buttons, not filled", () => {
    render(<Categories selectedCategory="ALL" onSelect={vi.fn()} />);
    for (const name of ["Scroll left", "Scroll right"]) {
      const btn = screen.getByRole("button", { name });
      expect(btn).toHaveClass(
        "size-9",
        "rounded-xl",
        "border",
        "border-black/25",
        "bg-white",
        "text-black",
        "hover:bg-neutral-50",
        "active:scale-95",
      );
      expect(btn).not.toHaveClass("bg-black", "border-none");
      expect(btn.querySelector("svg")).toHaveClass("text-black");
      expect(btn.querySelector("svg")).not.toHaveClass("text-white");
    }
  });
});
