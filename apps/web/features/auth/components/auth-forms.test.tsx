import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/features/auth/actions", () => ({
  loginAction: vi.fn(),
  resetPasswordAction: vi.fn(),
  updatePasswordAction: vi.fn(),
}));

import { LoginForm } from "./login-form";
import { ResetRequestForm } from "./reset-request-form";
import { UpdatePasswordForm } from "./update-password-form";

describe("authentication forms", () => {
  it("renders labelled login controls and recovery navigation", () => {
    render(<LoginForm nextPath="/workspace" />);

    expect(screen.getByLabelText("Email address")).toHaveAttribute(
      "autocomplete",
      "email",
    );
    expect(screen.getByLabelText("Password")).toHaveAttribute(
      "autocomplete",
      "current-password",
    );
    expect(
      screen.getByRole("link", { name: "Forgot password?" }),
    ).toHaveAttribute("href", "/forgot-password");
    expect(
      screen.getByRole("button", { name: "Sign in securely" }),
    ).toBeEnabled();
  });

  it("renders a non-enumerating reset request form", () => {
    render(<ResetRequestForm />);
    expect(screen.getByLabelText("Email address")).toBeRequired();
    expect(
      screen.getByRole("button", { name: "Send secure reset link" }),
    ).toBeEnabled();
  });

  it("renders matching new-password controls", () => {
    render(<UpdatePasswordForm />);
    expect(screen.getByLabelText("New password")).toHaveAttribute(
      "autocomplete",
      "new-password",
    );
    expect(screen.getByLabelText("Confirm password")).toHaveAttribute(
      "autocomplete",
      "new-password",
    );
  });
});
