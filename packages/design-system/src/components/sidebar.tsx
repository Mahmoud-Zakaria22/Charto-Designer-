import type { HTMLAttributes, ReactNode } from "react";

import { classNames } from "../lib/class-names";

export interface SidebarProps extends HTMLAttributes<HTMLElement> {
  footer?: ReactNode;
  header?: ReactNode;
  position?: "left" | "right";
}

export function Sidebar({
  children,
  className,
  footer,
  header,
  position = "left",
  ...props
}: SidebarProps) {
  return (
    <aside
      className={classNames(
        "charto-sidebar",
        `charto-sidebar--${position}`,
        className,
      )}
      {...props}
    >
      {header && <div className="charto-sidebar__header">{header}</div>}
      <div className="charto-sidebar__body">{children}</div>
      {footer && <div className="charto-sidebar__footer">{footer}</div>}
    </aside>
  );
}

export interface SidebarSectionProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  "title"
> {
  action?: ReactNode;
  title: ReactNode;
}

export function SidebarSection({
  action,
  children,
  className,
  title,
  ...props
}: SidebarSectionProps) {
  return (
    <section
      className={classNames("charto-sidebar-section", className)}
      {...props}
    >
      <header className="charto-sidebar-section__header">
        <h3>{title}</h3>
        {action}
      </header>
      {children}
    </section>
  );
}
