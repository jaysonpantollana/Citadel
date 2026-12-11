import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import Categories from "./Categories";
import { CATEGORIES } from "../lib/constants";

describe("Categories chips", () => {
  it("renders every category label unchanged", () => {
    render(<Categories selectedCategory="ALL" onSelect={vi.fn()} />);
    for (const { label } of CATEGORIES) {
      expect(screen.getByRole("button", { name: label })).toBeInTheDocument();
    }
  });

  it("keeps chips in fixed CATEGORIES order on every mount (no shuffle on refresh)", () => {
    const labels = () =>
      screen
        .getAllByRole("button")
        .filter((b) => b.hasAttribute("aria-pressed"))
        .map((b) => b.textContent?.trim());
    const expected = CATEGORIES.map((c) => c.label);
    const first = render(
      <Categories selectedCategory="ALL" onSelect={vi.fn()} />,
    );
    expect(labels()).toEqual(expected);
    first.unmount();
    // A refresh remounts the component: order must be identical.
    render(<Categories selectedCategory="ALL" onSelect={vi.fn()} />);
    expect(labels()).toEqual(expected);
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
    expect(chip).toHaveClass("rounded-xl", "border-none", "h-11", "min-h-11");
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
    expect(active).toHaveClass("rounded-xl", "border-none", "text-white");
    // Background now comes from the shared sliding pill inside the chip.
    expect(active).not.toHaveClass("bg-black", "bg-white", "text-black");
    const pill = screen.getByTestId("category-pill");
    expect(active).toContainElement(pill);
    expect(pill).toHaveClass(
      "absolute",
      "inset-0",
      "rounded-xl",
      "bg-[#17294F]",
      "shadow-lg",
    );
    expect(pill).not.toHaveClass("bg-black", "bg-white");
  });

  it("styles only the selected ALL chip solid dark", () => {
    render(<Categories selectedCategory="ALL" onSelect={vi.fn()} />);
    const all = screen.getByRole("button", { name: "ALL" });
    expect(all).toHaveAttribute("aria-pressed", "true");
    expect(all).toHaveClass("text-white");
    expect(all).not.toHaveClass("bg-[#17294F]", "bg-white", "bg-black");
    const pill = screen.getByTestId("category-pill");
    expect(all).toContainElement(pill);
    expect(pill).toHaveClass("bg-black", "shadow-lg");
    expect(pill).not.toHaveClass("bg-[#17294F]", "bg-white");
    // Unselected chips next to it keep just the white + shadow look.
    const chip = screen.getByRole("button", { name: "Apartment" });
    expect(chip).toHaveClass("bg-white", "text-black", "shadow-md");
    expect(chip).not.toHaveClass("bg-black", "bg-[#17294F]");
    expect(chip).not.toContainElement(pill);
  });

  it("never reorders chips for any click combination (far, re-click, adjacent, ALL)", () => {
    const onSelect = vi.fn();
    const { rerender } = render(
      <Categories selectedCategory="ALL" onSelect={onSelect} />,
    );
    const labels = () =>
      screen
        .getAllByRole("button")
        .filter((b) => b.hasAttribute("aria-pressed"))
        .map((b) => b.textContent?.trim());
    const initial = labels();
    const far = initial[initial.length - 1]!;
    const second = initial[1]!;
    const third = initial[2]!;
    // Every combination class: far jump, re-click same chip, adjacent,
    // skip-adjacent, back to ALL, far again. Order must never change —
    // no chip (selected or deselected) may teleport, or neighbours
    // appear to "switch" and the pill targets move mid-animation.
    for (const label of [far, far, second, third, "ALL", far]) {
      fireEvent.click(screen.getByRole("button", { name: label }));
      rerender(<Categories selectedCategory={label} onSelect={onSelect} />);
      expect(labels(), `order after clicking ${label}`).toEqual(initial);
    }
  });

  it("moves the single sliding pill into the newly selected chip on click", () => {
    const onSelect = vi.fn();
    const { rerender } = render(
      <Categories selectedCategory="ALL" onSelect={onSelect} />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Apartment" }));
    expect(onSelect).toHaveBeenCalledWith("Apartment");
    // Parent echoes the new selection back in: the one shared pill now
    // renders inside Apartment (and no longer inside ALL).
    rerender(<Categories selectedCategory="Apartment" onSelect={onSelect} />);
    expect(screen.getAllByTestId("category-pill")).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Apartment" })).toContainElement(
      screen.getByTestId("category-pill"),
    );
    expect(screen.getByRole("button", { name: "ALL" })).not.toContainElement(
      screen.getByTestId("category-pill"),
    );
  });

  it("styles scroll arrows as outline-only buttons, not filled", () => {
    render(<Categories selectedCategory="ALL" onSelect={vi.fn()} />);
    for (const name of ["Scroll left", "Scroll right"]) {
      const btn = screen.getByRole("button", { name });
      expect(btn).toHaveClass(
        "size-11",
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
