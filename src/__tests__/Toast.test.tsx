import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { Toast } from "../components/Toast";
import { useEditorStore } from "../stores/useEditorStore";

describe("Toast", () => {
  beforeEach(() => {
    useEditorStore.setState({ toastMessage: null, toastType: "info" });
  });

  it("renders nothing without a message", () => {
    const { container } = render(<Toast />);
    expect(container).toBeEmptyDOMElement();
  });

  it("renders the message as an alert", () => {
    useEditorStore.setState({ toastMessage: "Could not open file", toastType: "error" });
    render(<Toast />);
    expect(screen.getByRole("alert")).toHaveTextContent("Could not open file");
  });

  it("dismisses from the close button", async () => {
    const user = userEvent.setup();
    useEditorStore.setState({ toastMessage: "Saved", toastType: "success" });
    render(<Toast />);

    await user.click(screen.getByRole("button", { name: "Dismiss notification" }));

    expect(useEditorStore.getState().toastMessage).toBeNull();
  });
});
