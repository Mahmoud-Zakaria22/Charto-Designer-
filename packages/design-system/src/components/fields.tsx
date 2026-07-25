import {
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";

import { classNames } from "../lib/class-names";

interface FieldFrameProps {
  children: ReactNode;
  className?: string;
  error?: string;
  hint?: string;
  id: string;
  label: ReactNode;
  optional?: boolean;
}

function FieldFrame({
  children,
  className,
  error,
  hint,
  id,
  label,
  optional,
}: FieldFrameProps) {
  return (
    <div
      className={classNames("charto-field", error && "has-error", className)}
    >
      <div className="charto-field__label-row">
        <label className="charto-field__label" htmlFor={id}>
          {label}
        </label>
        {optional && <span className="charto-field__optional">Optional</span>}
      </div>
      {children}
      {error ? (
        <p
          className="charto-field__message charto-field__message--error"
          id={`${id}-error`}
        >
          {error}
        </p>
      ) : (
        hint && (
          <p className="charto-field__message" id={`${id}-hint`}>
            {hint}
          </p>
        )
      )}
    </div>
  );
}

export interface TextInputProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "size"
> {
  error?: string;
  fieldClassName?: string;
  hint?: string;
  label: ReactNode;
  optional?: boolean;
}

export function TextInput({
  className,
  error,
  fieldClassName,
  hint,
  id: suppliedId,
  label,
  optional,
  ...props
}: TextInputProps) {
  const generatedId = useId();
  const id = suppliedId ?? generatedId;
  const descriptionId = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <FieldFrame
      className={fieldClassName}
      error={error}
      hint={hint}
      id={id}
      label={label}
      optional={optional}
    >
      <input
        aria-describedby={descriptionId}
        aria-invalid={Boolean(error)}
        className={classNames("charto-control", className)}
        id={id}
        {...props}
      />
    </FieldFrame>
  );
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  error?: string;
  fieldClassName?: string;
  hint?: string;
  label: ReactNode;
  optional?: boolean;
}

export function Select({
  children,
  className,
  error,
  fieldClassName,
  hint,
  id: suppliedId,
  label,
  optional,
  ...props
}: SelectProps) {
  const generatedId = useId();
  const id = suppliedId ?? generatedId;
  const descriptionId = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <FieldFrame
      className={fieldClassName}
      error={error}
      hint={hint}
      id={id}
      label={label}
      optional={optional}
    >
      <select
        aria-describedby={descriptionId}
        aria-invalid={Boolean(error)}
        className={classNames("charto-control", "charto-select", className)}
        id={id}
        {...props}
      >
        {children}
      </select>
    </FieldFrame>
  );
}

export interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: string;
  fieldClassName?: string;
  hint?: string;
  label: ReactNode;
  optional?: boolean;
}

export function TextArea({
  className,
  error,
  fieldClassName,
  hint,
  id: suppliedId,
  label,
  optional,
  ...props
}: TextAreaProps) {
  const generatedId = useId();
  const id = suppliedId ?? generatedId;
  const descriptionId = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <FieldFrame
      className={fieldClassName}
      error={error}
      hint={hint}
      id={id}
      label={label}
      optional={optional}
    >
      <textarea
        aria-describedby={descriptionId}
        aria-invalid={Boolean(error)}
        className={classNames("charto-control", "charto-textarea", className)}
        id={id}
        {...props}
      />
    </FieldFrame>
  );
}
