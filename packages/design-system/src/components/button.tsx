import type { ButtonHTMLAttributes, ReactNode } from "react";

import { classNames } from "../lib/class-names";

export type ButtonVariant =
  "primary" | "secondary" | "ghost" | "danger" | "gold";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  endIcon?: ReactNode;
  loading?: boolean;
  startIcon?: ReactNode;
  variant?: ButtonVariant;
}

export function Button({
  children,
  className,
  disabled,
  endIcon,
  loading = false,
  startIcon,
  type = "button",
  variant = "primary",
  ...props
}: ButtonProps) {
  return (
    <button
      aria-busy={loading || undefined}
      className={classNames(
        "charto-button",
        `charto-button--${variant}`,
        loading && "is-loading",
        className,
      )}
      disabled={disabled || loading}
      type={type}
      {...props}
    >
      {loading ? (
        <span
          aria-hidden="true"
          className="charto-spinner charto-button__spinner"
        />
      ) : (
        startIcon && <span className="charto-button__icon">{startIcon}</span>
      )}
      <span>{children}</span>
      {endIcon && <span className="charto-button__icon">{endIcon}</span>}
    </button>
  );
}
