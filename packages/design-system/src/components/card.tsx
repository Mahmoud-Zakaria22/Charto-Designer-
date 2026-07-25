import type { HTMLAttributes, ReactNode } from "react";

import { classNames } from "../lib/class-names";

export type CardVariant = "surface" | "glass" | "outlined" | "navy";

export interface CardProps extends HTMLAttributes<HTMLElement> {
  accent?: "aqua" | "coral" | "gold" | "teal";
  as?: "article" | "div" | "section";
  variant?: CardVariant;
}

export function Card({
  accent,
  as: Component = "div",
  className,
  variant = "surface",
  ...props
}: CardProps) {
  return (
    <Component
      className={classNames(
        "charto-card",
        `charto-card--${variant}`,
        accent && `charto-card--accent-${accent}`,
        className,
      )}
      {...props}
    />
  );
}

export interface CardHeaderProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  "title"
> {
  action?: ReactNode;
  description?: ReactNode;
  eyebrow?: ReactNode;
  title: ReactNode;
}

export function CardHeader({
  action,
  className,
  description,
  eyebrow,
  title,
  ...props
}: CardHeaderProps) {
  return (
    <div className={classNames("charto-card-header", className)} {...props}>
      <div className="charto-card-header__copy">
        {eyebrow && <span className="charto-eyebrow">{eyebrow}</span>}
        <h3 className="charto-card-header__title">{title}</h3>
        {description && (
          <p className="charto-card-header__description">{description}</p>
        )}
      </div>
      {action && <div className="charto-card-header__action">{action}</div>}
    </div>
  );
}
