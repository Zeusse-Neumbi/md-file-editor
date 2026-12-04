import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";
import { FileConflict } from "../components/FileConflict";

function renderConflict(overrides: Partial<ComponentProps<typeof FileConflict>> = {}) {
  const props = {
    open: true,
    isResolving: false,
    error: null,
    onReload: vi.fn(),
    onOverwrite: vi.fn(),
    onCancel: vi.fn(),
    ...overrides,
  };
  render(<FileConflict {...props} />);
  return props;
}

describe("FileConflict", () => {
  it("renders the conflict explanation and focuses Cancel", () => {
    renderConflict();

    const dialog = screen.getByRole("dialog", { name: "File changed on disk" });
    expect(within(dialog).getByText(/modified outside the editor/i)).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Reload from disk" })).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Overwrite" })).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Cancel" })).toHaveFocus();
  });

  it("renders nothing when closed", () => {
    const { container } = render(
      <FileConflict
        open={false}
        isResolving={false}
        error={null}
        onReload={vi.fn()}
        onOverwrite={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("calls the action handlers", async () => {
    const user = userEvent.setup();
    const props = renderConflict();

    await user.click(screen.getByRole("button", { name: "Reload from disk" }));
    await user.click(screen.getByRole("button", { name: "Overwrite" }));
    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(props.onReload).toHaveBeenCalledTimes(1);
    expect(props.onOverwrite).toHaveBeenCalledTimes(1);
    expect(props.onCancel).toHaveBeenCalledTimes(1);
  });

  it("shows an error and disables actions while resolving", () => {
    renderConflict({ isResolving: true, error: "Permission denied" });

    expect(screen.getByRole("alert")).toHaveTextContent("Permission denied");
    expect(screen.getByRole("button", { name: "Reload from disk" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Overwrite" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
  });

  it("cancels with Escape", async () => {
    const user = userEvent.setup();
    const props = renderConflict();

    await user.keyboard("{Escape}");

    expect(props.onCancel).toHaveBeenCalledTimes(1);
  });

  it("ignores Escape while a resolution is in progress", async () => {
    const user = userEvent.setup();
    const props = renderConflict({ isResolving: true });

    await user.keyboard("{Escape}");

    expect(props.onCancel).not.toHaveBeenCalled();
  });
});
