import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter, Route, Routes, Link } from "react-router-dom";
import BackButton from "./BackButton";

describe("BackButton (canonical back control for every page)", () => {
  it("pill variant shows an icon + Back label at 44px with press feedback", () => {
    render(
      <MemoryRouter>
        <BackButton onClick={vi.fn()} />
      </MemoryRouter>,
    );
    const btn = screen.getByRole("button", { name: /back/i });
    expect(btn).toHaveTextContent("Back");
    expect(btn).toHaveClass("min-h-11", "rounded-full", "active:scale-[0.97]");
    expect(btn.querySelector("svg")).toBeTruthy();
  });

  it("pill variant calls the provided onClick", () => {
    const onClick = vi.fn();
    render(
      <MemoryRouter>
        <BackButton onClick={onClick} />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole("button", { name: /back/i }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("defaults to navigate(-1) (browser-history back)", () => {
    render(
      <MemoryRouter initialEntries={["/", "/category/recommended"]}>
        <Routes>
          <Route path="/" element={<p>home-screen</p>} />
          <Route
            path="/category/recommended"
            element={
              <>
                <BackButton />
                <Link to="/category/recommended">stay</Link>
              </>
            }
          />
        </Routes>
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole("button", { name: /back/i }));
    expect(screen.getByText("home-screen")).toBeInTheDocument();
  });

  it("icon variant is a labelled 44px circle with no visible text", () => {
    const onClick = vi.fn();
    render(
      <MemoryRouter>
        <BackButton variant="icon" onClick={onClick} ariaLabel="Close map" />
      </MemoryRouter>,
    );
    const btn = screen.getByRole("button", { name: "Close map" });
    expect(btn).toHaveClass("h-11", "w-11", "rounded-full", "apple-glass");
    expect(btn).toHaveTextContent("");
    fireEvent.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("icon variant defaults its accessible name to Go back", () => {
    render(
      <MemoryRouter>
        <BackButton variant="icon" onClick={vi.fn()} />
      </MemoryRouter>,
    );
    expect(screen.getByRole("button", { name: "Go back" })).toBeInTheDocument();
  });

  it("pill variant uses the same Citadel focus ring as other controls", () => {
    render(
      <MemoryRouter>
        <BackButton onClick={vi.fn()} />
      </MemoryRouter>,
    );
    expect(screen.getByRole("button", { name: /back/i })).toHaveClass(
      "focus-visible:ring-2",
      "focus-visible:ring-[#17294F]",
    );
  });
});
