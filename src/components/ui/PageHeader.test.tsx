import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import PageHeader from "./PageHeader";

describe("PageHeader (shared sticky glass page header)", () => {
  it("renders the title in an h1 with the canonical sticky glass bar", () => {
    const { container } = render(
      <MemoryRouter>
        <PageHeader title="Recommended" onBack={vi.fn()} />
      </MemoryRouter>,
    );
    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading).toHaveTextContent("Recommended");
    expect(heading).toHaveClass("truncate", "min-w-0");
    const header = container.querySelector("header");
    expect(header).toHaveClass(
      "sticky",
      "top-0",
      "apple-glass",
      "border-black/8",
    );
  });

  it("wires the back button to onBack", () => {
    const onBack = vi.fn();
    render(
      <MemoryRouter>
        <PageHeader title="Maps" onBack={onBack} />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole("button", { name: /back/i }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it("renders right-slot children after the title", () => {
    render(
      <MemoryRouter>
        <PageHeader title="Reviews" onBack={vi.fn()}>
          <span>12 reviews</span>
        </PageHeader>
      </MemoryRouter>,
    );
    expect(screen.getByText("12 reviews")).toBeInTheDocument();
  });

  it("uses the shared 64px header row inside the 7xl container rhythm", () => {
    const { container } = render(
      <MemoryRouter>
        <PageHeader title="Properties" onBack={vi.fn()} />
      </MemoryRouter>,
    );
    const row = container.querySelector("header > div");
    expect(row).toHaveClass(
      "min-h-16",
      "max-w-7xl",
      "mx-auto",
      "px-4",
      "sm:px-6",
      "lg:px-8",
    );
  });
});
