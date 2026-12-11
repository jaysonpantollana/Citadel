// @context: CopyConfirm button
// @purpose: Pins the copy→check confirmation interaction — only pressing this
//           button copies + morphs the icon, and it reverts after a timeout.

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import CopyConfirm from "./CopyConfirm";

const writeText = vi.fn().mockResolvedValue(undefined);

beforeEach(() => {
  writeText.mockClear();
  writeText.mockResolvedValue(undefined);
  Object.assign(navigator, { clipboard: { writeText } });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("CopyConfirm", () => {
  it("copies the text and shows the check confirmation when pressed", async () => {
    render(<CopyConfirm text="0918 555 0188" aria-label="Copy phone number" />);

    fireEvent.click(screen.getByRole("button", { name: /copy phone number/i }));

    expect(writeText).toHaveBeenCalledWith("0918 555 0188");
    expect(await screen.findByText("Copied")).toBeInTheDocument();
  });

  it("reverts to the copy icon after the confirmation timeout", async () => {
    vi.useFakeTimers();
    render(<CopyConfirm text="0918 555 0188" aria-label="Copy phone number" />);

    fireEvent.click(screen.getByRole("button", { name: /copy phone number/i }));
    await act(async () => {});
    expect(screen.getByText("Copied")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(1600);
    });
    expect(screen.queryByText("Copied")).toBeNull();
  });

  it("does not copy or confirm when beforeCopy returns false", async () => {
    render(
      <CopyConfirm
        text="0918 555 0188"
        aria-label="Copy phone number"
        beforeCopy={() => false}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /copy phone number/i }));
    await act(async () => {});

    expect(writeText).not.toHaveBeenCalled();
    expect(screen.queryByText("Copied")).toBeNull();
  });

  it("shows no confirmation when the clipboard write fails", async () => {
    writeText.mockRejectedValue(new Error("denied"));
    render(<CopyConfirm text="0918 555 0188" aria-label="Copy phone number" />);

    fireEvent.click(screen.getByRole("button", { name: /copy phone number/i }));
    await act(async () => {});

    expect(screen.queryByText("Copied")).toBeNull();
  });
});
