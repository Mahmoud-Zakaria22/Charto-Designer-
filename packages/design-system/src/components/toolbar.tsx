import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from "react";

import { classNames } from "../lib/class-names";

export interface ToolbarProps extends HTMLAttributes<HTMLDivElement> {
  "aria-label": string;
  orientation?: "horizontal" | "vertical";
}

export function Toolbar({
  "aria-label": ariaLabel,
  children,
  className,
  orientation = "horizontal",
  ...props
}: ToolbarProps) {
  return (
    <div
      aria-label={ariaLabel}
      aria-orientation={orientation}
      className={classNames(
        "charto-toolbar",
        `charto-toolbar--${orientation}`,
        className,
      )}
      role="toolbar"
      {...props}
    >
      {children}
    </div>
  );
}

export interface ToolbarGroupProps extends HTMLAttributes<HTMLDivElement> {
  label?: string;
}

export function ToolbarGroup({
  children,
  className,
  label,
  ...props
}: ToolbarGroupProps) {
  return (
    <div
      aria-label={label}
      className={classNames("charto-toolbar__group", className)}
      role={label ? "group" : undefined}
      {...props}
    >
      {children}
    </div>
  );
}

export interface ToolbarButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon?: ReactNode;
  pressed?: boolean;
}

export function ToolbarButton({
  children,
  className,
  icon,
  pressed,
  type = "button",
  ...props
}: ToolbarButtonProps) {
  return (
    <button
      aria-pressed={pressed}
      className={classNames(
        "charto-toolbar-button",
        pressed && "is-pressed",
        className,
      )}
      type={type}
      {...props}
    >
      {icon && <span className="charto-toolbar-button__icon">{icon}</span>}
      {children && <span>{children}</span>}
    </button>
  );
}
