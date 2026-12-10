import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { WelcomeSplash } from "./WelcomeSplash";

describe("WelcomeSplash", () => {
  it("shows the logo and a skip button, and finishes when skipped", async () => {
    const onDone = vi.fn();
    render(<WelcomeSplash ready={false} onDone={onDone} />);

    expect(screen.getByAltText("CITADEL Logo")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /skip/i }));

    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1), {
      timeout: 4000,
    });
  });

  it("renders the first greeting as handwriting with its full text as the image label", async () => {
    render(<WelcomeSplash ready onDone={() => {}} />);
    expect(
      await screen.findByRole("img", { name: "Welcome to CITADEL" }),
    ).toBeInTheDocument();
  });
});
