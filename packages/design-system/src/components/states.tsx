import type { HTMLAttributes, ReactNode } from "react";

import { classNames } from "../lib/class-names";
import { Button, type ButtonProps } from "./button";

type StateTone = "empty" | "error" | "success";

interface StateDisplayProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  "title"
> {
  action?: ReactNode;
  description: ReactNode;
  icon?: ReactNode;
  title: ReactNode;
  tone: StateTone;
}

function StateDisplay({
  action,
  className,
  description,
  icon,
  title,
  tone,
  ...props
}: StateDisplayProps) {
  return (
    <div
      className={classNames("charto-state", `charto-state--${tone}`, className)}
      role={tone === "error" ? "alert" : "status"}
      {...props}
    >
      <span aria-hidden="true" className="charto-state__icon">
        {icon ?? (tone === "error" ? "!" : tone === "success" ? "✓" : "◇")}
      </span>
      <div>
        <h3 className="charto-state__title">{title}</h3>
        <p className="charto-state__description">{description}</p>
      </div>
      {action && <div className="charto-state__action">{action}</div>}
    </div>
  );
}

export interface EmptyStateProps extends Omit<
  StateDisplayProps,
  "tone" | "action"
> {
  action?: ButtonProps;
}

export function EmptyState({ action, ...props }: EmptyStateProps) {
  return (
    <StateDisplay
      action={action ? <Button {...action} /> : undefined}
      tone="empty"
      {...props}
    />
  );
}

export type ErrorStateProps = Omit<StateDisplayProps, "tone">;

export function ErrorState(props: ErrorStateProps) {
  return <StateDisplay tone="error" {...props} />;
}

export type SuccessStateProps = Omit<StateDisplayProps, "tone">;

export function SuccessState(props: SuccessStateProps) {
  return <StateDisplay tone="success" {...props} />;
}

export interface LoadingStateProps extends HTMLAttributes<HTMLDivElement> {
  label?: string;
  lines?: number;
}

export function LoadingState({
  className,
  label = "Loading",
  lines = 3,
  ...props
}: LoadingStateProps) {
  return (
    <div
      aria-label={label}
      className={classNames("charto-loading-state", className)}
      role="status"
      {...props}
    >
      <span className="charto-sr-only">{label}</span>
      <span aria-hidden="true" className="charto-loading-state__header" />
      {Array.from({ length: Math.max(1, lines) }, (_, index) => (
        <span
          aria-hidden="true"
          className="charto-loading-state__line"
          key={index}
          style={{ inlineSize: `${92 - index * 12}%` }}
        />
      ))}
    </div>
  );
}
