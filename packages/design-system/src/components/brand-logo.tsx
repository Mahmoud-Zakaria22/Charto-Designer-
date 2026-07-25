import type { HTMLAttributes } from "react";

import { classNames } from "../lib/class-names";

export interface BrandLogoProps extends HTMLAttributes<HTMLDivElement> {
  compact?: boolean;
  size?: "sm" | "md" | "lg";
}

export function BrandLogo({
  className,
  compact = false,
  size = "md",
  ...props
}: BrandLogoProps) {
  return (
    <div
      aria-label="Charto Designer"
      className={classNames(
        "charto-logo",
        `charto-logo--${size}`,
        compact && "charto-logo--compact",
        className,
      )}
      role="img"
      {...props}
    >
      <svg aria-hidden="true" className="charto-logo__mark" viewBox="0 0 64 64">
        <path
          className="charto-logo__arc charto-logo__arc--navy"
          d="M46 13A24 24 0 1 0 46 51"
        />
        <path
          className="charto-logo__separator"
          d="M17 18 9 11M12 34H2M17 48l-8 7"
        />
        <path
          className="charto-logo__arc charto-logo__arc--aqua"
          d="M46 13a24 24 0 0 1 7 10"
        />
        <circle
          className="charto-logo__dot charto-logo__dot--gold"
          cx="49"
          cy="12"
          r="8"
        />
        <circle
          className="charto-logo__dot charto-logo__dot--teal"
          cx="50"
          cy="50"
          r="9"
        />
      </svg>
      {!compact && (
        <span aria-hidden="true" className="charto-logo__wordmark">
          <span className="charto-logo__name">Charto</span>
          <span className="charto-logo__descriptor">Designer</span>
        </span>
      )}
    </div>
  );
}
