import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Welcome } from "../components/Welcome";
import { pickFile, pickFolder } from "../lib/filePicker";

vi.mock("../lib/filePicker", () => ({
  pickFile: vi.fn(),
  pickFolder: vi.fn(),
}));

describe("Welcome", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("offers the two real ways to start", () => {
    render(<Welcome />);

    expect(screen.getByRole("heading", { name: /write in markdown/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Open file" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Open folder" })).toBeInTheDocument();
    expect(screen.getByText(/no account\. no telemetry/i)).toBeInTheDocument();
  });

  it("calls the native pickers", async () => {
    const user = userEvent.setup();
    render(<Welcome />);

    await user.click(screen.getByRole("button", { name: "Open file" }));
    await user.click(screen.getByRole("button", { name: "Open folder" }));

    expect(pickFile).toHaveBeenCalledTimes(1);
    expect(pickFolder).toHaveBeenCalledTimes(1);
  });
});
