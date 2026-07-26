"use client";

import { useFormStatus } from "react-dom";

interface BrandSubmitButtonProps {
  disabled?: boolean;
}

export function BrandSubmitButton({ disabled }: BrandSubmitButtonProps) {
  const { pending } = useFormStatus();

  return (
    <button
      className="brand-save-button"
      disabled={disabled || pending}
      type="submit"
    >
      {pending ? "Saving version…" : "Save Brand Pack version"}
    </button>
  );
}
